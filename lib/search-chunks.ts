import type { ISql } from "postgres";
import type { Passage } from "./citations";
import { minSimilarity } from "./retrieval.ts";

// Built-in PostgreSQL wire types. Supplying them skips a round trip to discover parameter types.
const pgType = { text: 25, uuidArray: 2951, integer: 23, double: 701 } as const;

// Shared by chat and its evaluation so both rank and filter evidence the same way.
export async function searchChunks(sql: ISql, vector: number[], documentIds: string[] | undefined, topK: number) {
  // Nine significant digits round-trip every pgvector float32 component.
  const vectorText = "[" + vector.map(value => Number(Math.fround(value).toPrecision(9))).join(",") + "]";
  const passages = await sql<Passage[]>`
    select document_id as "documentId", filename as "fileName", chunk_number as "chunkNumber",
           content as text, similarity as score, match_rank as "matchRank", included,
           chunk_size as "chunkSize", chunk_overlap as "chunkOverlap"
    from rag_private.match_chunk_windows(
      ${sql.typed(vectorText, pgType.text)}::extensions.vector,
      ${sql.typed(documentIds ?? null, pgType.uuidArray)},
      ${sql.typed(topK, pgType.integer)}, ${sql.typed(minSimilarity, pgType.double)}
    )
    order by included desc, document_id, chunk_number
  `;
  const context = passages.filter((passage) => passage.included);
  const ranked = passages
    .filter((p): p is Passage & { matchRank: number } => p.matchRank !== null)
    .sort((a, b) => a.matchRank - b.matchRank);
  return { passages, context, ranked };
}
