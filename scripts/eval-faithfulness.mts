import { formatUsd } from "../lib/api-cost.ts";
import OpenAI from "openai";
import dataset from "../evals/questions.json" with { type: "json" };
import type { AnswerPart, Passage } from "../lib/citations.ts";
import { defaultTopK, maxTopK, minSimilarity } from "../lib/retrieval.ts";
import { sumReported, type ChatMetrics } from "../lib/request-metrics.ts";
import { judgeAnswer, type Grade } from "./faithfulness-judge.mts";
import { findEvidence } from "./eval-evidence.mts";

const base = `http://127.0.0.1:${process.env.PORT || 3000}`;
type ChatAnswer = { reply: string; parts?: AnswerPart[]; passages: Passage[]; metrics: ChatMetrics };
type Row = {
  id: string; question: string; answer: ChatAnswer; context: Passage[]; grades: Grade[];
  judgeTokens: number | null; judgeCostUsd: number | null; judgeModel?: string;
  missingEvidence: string[];
};

async function localRequest(path: string, body?: object) {
  const response = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(120_000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `HTTP ${response.status} from ${path}`);
  return result;
}

async function evaluate(topK: number) {
  const client = new OpenAI({ timeout: 45_000, maxRetries: 0 });
  const model = process.env.OPENAI_MODEL || "gpt-5.4-mini";
  const { files } = await localRequest("/api/documents");
  const documentIds = dataset.documents.map((doc) => {
    if (!files.some((f: { id: string; name: string }) => f.id === doc.id && f.name === doc.file)) {
      throw new Error(`Upload the bundled "${doc.file}" and generate its embeddings first.`);
    }
    return doc.id;
  });
  const rows: Row[] = [];
  for (const { id, question, evidence } of dataset.cases) {
    console.error(`Evaluating ${id} (${rows.length + 1}/${dataset.cases.length})`);
    const answer: ChatAnswer = await localRequest("/api/chat", { message: question, documentIds, topK });
    if (!answer.metrics) throw new Error("Restart the updated chatbot to include request metrics.");
    const context = answer.passages.filter((p) => p.included);
    // A skipped generation or an API refusal has no generated document claims to grade.
    const judge = answer.parts?.length ? await judgeAnswer(client, model, question, answer.parts, context) : null;
    // Flag incomplete retrieval for review. Reference labels never go to either model.
    const found = findEvidence(context, evidence);
    rows.push({ id, question, answer, context, grades: judge?.grades ?? [],
      judgeModel: judge?.model, judgeCostUsd: judge ? judge.costUsd : 0, judgeTokens: judge ? judge.tokens : 0,
      missingEvidence: evidence.filter((key) => !found.includes(key)) });
  }
  return rows;
}

function ratio(count: number, total: number) {
  return total ? `${count}/${total} (${(100 * count / total).toFixed(1)}%)` : "No eligible parts";
}

function printReport(rows: Row[], topK: number) {
  const grades = rows.flatMap((r) => r.grades);
  const count = (verdict: Grade["verdict"]) => grades.filter((g) => g.verdict === verdict).length;
  const times = rows.map((r) => r.answer.metrics.latencyMs.total).sort((a, b) => a - b);
  const median = (times[Math.floor((times.length - 1) / 2)] + times[Math.floor(times.length / 2)]) / 2;
  const p95 = times[Math.ceil(times.length * 0.95) - 1];
  const tokens = rows.map((r) => r.answer.metrics.tokens);
  const total = (counts: (number | null)[]) => sumReported(counts) ?? "unreported";
  const judgeModels = new Set(rows.flatMap((r) => r.judgeModel ? [r.judgeModel] : []));
  const answerModels = new Set(rows.flatMap((r) => r.answer.metrics.answerModel ? [r.answer.metrics.answerModel] : []));
  const chatCost = sumReported(rows.map((r) => r.answer.metrics.costUsd?.total));
  const graderCost = sumReported(rows.map((r) => r.judgeCostUsd));
  console.log("# Answer faithfulness evaluation\n");
  console.log(`${rows.length} questions · top-K ${topK} · cosine cutoff ${minSimilarity} · answer model ${[...answerModels].join(", ") || "unused"} · grader ${[...judgeModels].join(", ") || "unused"}\n`);
  console.log("## Automated grades\n");
  console.log(`- Factual answer parts supported by retrieved context — ${ratio(count("supported"), count("supported") + count("unsupported"))}`);
  console.log(`- Generated abstentions justified by retrieved context — ${ratio(count("justified_abstention"), count("justified_abstention") + count("unjustified_abstention"))}`);
  console.log(`- Replies that skipped generation for lack of context — ${rows.filter((r) => !r.answer.metrics.answerModel).length}`);
  console.log(`- Model refusals excluded from grading — ${rows.filter((r) => r.answer.metrics.answerModel && !r.answer.parts).length}`);
  console.log(`- Chat server latency — median ${median} ms, p95 (nearest rank) ${p95} ms`);
  console.log(`- Chat tokens — ${total(tokens.map((t) => t.embedding))} question embedding, ${total(tokens.map((t) => t.input))} answer input, ${total(tokens.map((t) => t.output))} answer output`);
  console.log(`- Separate grader usage — ${total(rows.map((r) => r.judgeTokens))} tokens`);
  console.log(`- Estimated OpenAI cost (USD) — chat ${formatUsd(chatCost)}, grader ${formatUsd(graderCost)}, total ${formatUsd(sumReported([chatCost, graderCost]))}\n`);
  console.log("| Case | Server ms | Embed ms | Search ms | Generate ms | Embedding tokens | Input tokens | Output tokens |");
  console.log("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const { id, answer: { metrics: { latencyMs: ms, tokens: t } } } of rows) {
    console.log(`| ${id} | ${ms.total} | ${ms.embedding} | ${ms.retrieval} | ${ms.generation} | ${t.embedding ?? "?"} | ${t.input ?? "?"} | ${t.output ?? "?"} |`);
  }
  for (const { id, question, answer, context, grades, missingEvidence } of rows) {
    console.log(`\n## ${id}\n\n${question}\n`);
    if (missingEvidence.length) console.log(`Review the grading against the excerpts. Missing reference evidence — ${missingEvidence.join(", ")}.\n`);
    if (!answer.parts) console.log(answer.reply);
    for (const [i, part] of (answer.parts ?? []).entries()) {
      const sources = part.sourceIds.map((n) => `[${n}]`).join(" ");
      console.log(`- ${part.text}${sources ? " " + sources : ""}\n  - **${grades[i].verdict.replaceAll("_", " ")}** — ${grades[i].reason}`);
      for (const e of part.evidence ?? []) console.log(`  - Quote [${e.sourceId}] — ${e.quote}`);
    }
    if (context.length) {
      console.log("\nPassages available to the answer model\n");
      for (const [i, p] of context.entries()) {
        console.log(`- [${i + 1}] ${p.fileName} · chunk ${p.chunkNumber} · size ${p.chunkSize} · overlap ${p.chunkOverlap} — ${p.text.replace(/\s+/g, " ")}`);
      }
    }
  }
}

try {
  const topK = process.argv[2] === undefined ? defaultTopK : Number(process.argv[2]);
  if (process.argv.length > 3 || !Number.isInteger(topK) || topK < 1 || topK > maxTopK) {
    throw new Error(`Usage: npm run eval:faithfulness -- <K from 1 to ${maxTopK}>`);
  }
  printReport(await evaluate(topK), topK);
} catch (error) {
  console.error(error instanceof OpenAI.APIError ? `OpenAI grader request failed (HTTP ${error.status ?? "unavailable"}).` :
    error instanceof TypeError && error.message === "fetch failed" ? `Could not reach ${base}. Start npm run dev first.` :
    error instanceof Error ? error.message : "Evaluation failed.");
  process.exitCode = 1;
}
