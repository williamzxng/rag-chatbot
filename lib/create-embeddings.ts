import { embeddingCostUsd } from "./api-cost.ts";
import type OpenAI from "openai";
import { embeddingDimensions, embeddingModel } from "./embeddings.ts";

export async function createEmbeddings(client: OpenAI, texts: string[], signal: AbortSignal) {
  const start = performance.now();
  // With the default encoding the SDK transfers compact float32 bytes and decodes them to numbers.
  const result = await client.embeddings.create({
    model: embeddingModel,
    input: texts,
    dimensions: embeddingDimensions,
  }, { signal });

  const ordered = result.data.sort((a, b) => a.index - b.index);
  if (ordered.length !== texts.length || !ordered.every(({ index, embedding }, i) =>
    index === i && embedding.length === embeddingDimensions && embedding.every(Number.isFinite)
  )) return null;
  const tokens = result.usage?.prompt_tokens ?? null;
  return {
    vectors: ordered.map((item) => item.embedding),
    tokens,
    costUsd: embeddingCostUsd(result.model, tokens),
    latencyMs: Math.round(performance.now() - start),
  };
}
