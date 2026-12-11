import { formatUsd } from "../lib/api-cost.ts";
import { sumReported } from "../lib/request-metrics.ts";
import OpenAI from "openai";
import dataset from "../evals/questions.json" with { type: "json" };
import { createEmbeddings } from "../lib/create-embeddings.ts";
import { getDatabase } from "../lib/database.ts";
import { embeddingBatchSize, embeddingModel } from "../lib/embeddings.ts";
import { defaultTopK, maxTopK, minSimilarity } from "../lib/retrieval.ts";
import { searchChunks } from "../lib/search-chunks.ts";
import { findEvidence } from "./eval-evidence.mts";

const { documents, cases, evidence } = dataset;
const documentIds = documents.map((doc) => doc.id);
const keysByFile = new Map(documents.map((doc) => [doc.file, doc.key]));

function validateCases() {
  const labels = new Set(evidence.map((item) => item.key));
  if (labels.size !== evidence.length || evidence.some((item) =>
    !item.quote.trim() || !documents.some((doc) => doc.key === item.document))) {
    throw new Error("Each evidence label needs a unique key, a source file and a quote.");
  }
  const ids = new Set<string>();
  for (const test of cases) {
    if (!test.id || ids.has(test.id) || !test.question.trim() || !test.answer.trim() ||
        new Set(test.evidence).size !== test.evidence.length || test.evidence.some((label) => !labels.has(label))) {
      throw new Error(`Check the ID, question, answer and source labels for case "${test.id}".`);
    }
    ids.add(test.id);
  }
  if (!cases.some((test) => test.evidence.length)) throw new Error("Add an answerable question to the dataset.");
}

async function evaluate(topK: number) {
  validateCases();
  const sql = getDatabase();
  try {
    // Keep one consistent view of the files even if someone re-indexes during a run.
    return await sql.begin("isolation level repeatable read read only", async (tx) => {
      const saved = await tx`
        select replace(id::text, '-', '') as id, filename, chunk_size, chunk_overlap
        from public.documents where id = any(${documentIds}::uuid[])
      `;
      for (const doc of documents) {
        const row = saved.find((item) => item.id === doc.id && item.filename === doc.file);
        if (!row) {
          throw new Error(`Choose the bundled "${doc.file}" in the app and generate embeddings before running the eval.`);
        }
      }
      const client = new OpenAI({ timeout: 45_000, maxRetries: 0 });
      const results = [];
      const embeddingCosts: (number | null)[] = [];
      for (let start = 0; start < cases.length; start += embeddingBatchSize) {
        const batch = cases.slice(start, start + embeddingBatchSize);
        const embedding = await createEmbeddings(client, batch.map((test) => test.question), AbortSignal.timeout(45_000));
        const vectors = embedding?.vectors;
        if (!vectors || vectors.some((vector) => vector.every((v) => v === 0))) throw new Error("Could not embed every question.");
        embeddingCosts.push(embedding?.costUsd ?? null);
        for (const [index, test] of batch.entries()) {
          const { ranked: passages, context } = await searchChunks(tx, vectors[index], documentIds, topK);
          results.push({
            test,
            firstHit: findEvidence(passages.slice(0, 1), test.evidence).length > 0,
            ranked: findEvidence(passages, test.evidence),
            kept: findEvidence(context, test.evidence),
            contextCount: context.length,
            scores: passages.map((p) => `${keysByFile.get(p.fileName)}#${p.chunkNumber} (${p.score?.toFixed(3) ?? "unavailable"}${!p.included ? ", excluded" : ""})`),
          });
        }
      }
      return { results, saved, costUsd: sumReported(embeddingCosts) };
    });
  } finally {
    await sql.end();
  }
}

function ratio(count: number, total: number) {
  return total ? `${count}/${total} (${(100 * count / total).toFixed(1)}%)` : "No cases";
}

function printReport({ results, saved, costUsd }: Awaited<ReturnType<typeof evaluate>>, topK: number) {
  const answerable = results.filter(({ test }) => test.evidence.length > 0);
  const unsupported = results.filter(({ test }) => test.evidence.length === 0);
  const firstHits = answerable.filter((row) => row.firstHit).length;
  const rankedComplete = answerable.filter(({ test, ranked }) => ranked.length === test.evidence.length).length;
  const keptComplete = answerable.filter(({ test, kept }) => kept.length === test.evidence.length).length;
  const expectedCount = answerable.reduce((sum, { test }) => sum + test.evidence.length, 0);
  const foundCount = answerable.reduce((sum, { kept }) => sum + kept.length, 0);

  console.log("# Retrieval evaluation\n");
  console.log(`${results.length} questions · ${embeddingModel} · top-K ${topK} · cosine cutoff ${minSimilarity.toFixed(2)}\n`);
  console.log(`- Estimated OpenAI embedding cost (USD) — ${formatUsd(costUsd)}`);
  console.log(`- First result contains expected evidence — ${ratio(firstHits, answerable.length)}`);
  console.log(`- All required evidence in the top ${topK} — ${ratio(rankedComplete, answerable.length)}`);
  console.log(`- All required evidence available to chat with neighbouring chunks — ${ratio(keptComplete, answerable.length)}`);
  console.log(`- Required facts retained (evidence recall) — ${ratio(foundCount, expectedCount)}`);
  console.log(`- Unsupported questions with empty context — ${ratio(unsupported.filter(({ contextCount }) => contextCount === 0).length, unsupported.length)}\n`);
  for (const row of saved) {
    console.log(`- **${keysByFile.get(row.filename)}** — ${row.filename}, size ${row.chunk_size}, overlap ${row.chunk_overlap}`);
  }
  console.log("\n| Case | Expected evidence | Ranked chunks and cosine scores | Evidence available to chat |");
  console.log("| --- | --- | --- | --- |");
  for (const { test, kept, contextCount, scores } of results) {
    const result = test.evidence.length ? kept.join(", ") || "Missing" : contextCount ? "Context passed" : "Empty context";
    console.log(`| ${test.id} | ${test.evidence.join(", ") || "None"} | ${scores.join(", ") || "None"} | ${result} |`);
  }
}

try {
  const topK = process.argv[2] === undefined ? defaultTopK : Number(process.argv[2]);
  if (process.argv.length > 3 || !Number.isInteger(topK) || topK < 1 || topK > maxTopK) {
    throw new Error(`Usage: npm run eval:retrieval -- <K from 1 to ${maxTopK}>`);
  }
  printReport(await evaluate(topK), topK);
} catch (error) {
  console.error(error instanceof OpenAI.APIError ? `OpenAI embedding request failed (HTTP ${error.status ?? "unavailable"}).` :
    error instanceof Error ? error.message : "Retrieval evaluation failed.");
  process.exitCode = 1;
}
