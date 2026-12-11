export type ChunkMatch = { index: number; score: number };

export function findBestChunk(question: Float32Array, vectors: Float32Array[]): ChunkMatch | null {
  const questionLength = Math.hypot(...question);
  if (!Number.isFinite(questionLength) || questionLength === 0) {
    throw new Error("The question embedding could not be compared. Try the search again.");
  }

  let best: ChunkMatch | null = null;
  for (const [index, chunk] of vectors.entries()) {
    if (chunk.length !== question.length) {
      throw new Error("The embedding sizes differ. Generate the document embeddings again.");
    }
    let dotProduct = 0;
    let chunkLengthSquared = 0;
    for (let i = 0; i < chunk.length; i++) {
      dotProduct += question[i] * chunk[i];
      chunkLengthSquared += chunk[i] * chunk[i];
    }

    // Cosine similarity is the dot product divided by both vector lengths.
    const cosine = dotProduct / (questionLength * Math.sqrt(chunkLengthSquared));
    if (!Number.isFinite(cosine)) continue;
    const score = Math.max(-1, Math.min(1, cosine));
    if (!best || score > best.score) best = { index, score };
  }
  return best;
}
