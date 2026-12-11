export type ChatMetrics = {
  answerModel: string | null;
  cachedInputTokens: number | null;
  costUsd: { embedding: number | null; generation: number | null; total: number | null };
  latencyMs: { total: number; embedding: number; retrieval: number; generation: number };
  tokens: { embedding: number | null; input: number | null; output: number | null };
};

// Keep totals unknown when any component is unreported.
export function sumReported(counts: (number | null | undefined)[]): number | null {
  let sum = 0;
  for (const count of counts) {
    if (count == null) return null;
    sum += count;
  }
  return sum;
}
