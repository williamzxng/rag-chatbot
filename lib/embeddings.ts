import type { ChunkSettings } from "./chunk-text";

export const embeddingModel = "text-embedding-3-small";
export const embeddingDimensions = 1536;
export const embeddingBatchSize = 32;
export const maxQuestionLength = 4000;

// The upload preview requests document embeddings in batches.
export async function requestEmbeddings(input: { chunks: string[] } | { question: string }, signal?: AbortSignal): Promise<{
  vectors: Float32Array[]; tokens: number | null; costUsd: number | null; latencyMs: number;
}> {
  const response = await fetch("/api/embeddings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not generate embeddings.");
  return {
    vectors: data.vectors.map((values: number[]) => new Float32Array(values)),
    tokens: data.tokens ?? null,
    costUsd: data.costUsd ?? null,
    latencyMs: data.latencyMs,
  };
}


export async function saveDocument(name: string, text: string, vectors: Float32Array[], settings: ChunkSettings, signal: AbortSignal): Promise<string> {
  // Send binary floats to keep the save request smaller than a JSON array.
  const data = new FormData();
  data.set("file", new Blob([text], { type: "text/plain" }), name);
  data.set("chunkSize", String(settings.size));
  data.set("chunkOverlap", String(settings.overlap));
  data.set("embeddings", new Blob(vectors.map((vector) => new Float32Array(vector))), "embeddings.f32");
  const response = await fetch("/api/documents", { method: "POST", body: data, signal });
  const result = await response.json().catch(() => null);
  if (!response.ok || typeof result?.id !== "string" || !result.id) {
    throw new Error(result?.error || "Could not confirm the save. Retry this file.");
  }
  return result.id;
}
