import { createHash } from "node:crypto";
import { documentIdPattern, getDatabase } from "../../../lib/database";
import { chunkText, defaultChunkSettings, maxFileSize, supportedDocumentName, validChunkSettings } from "../../../lib/chunk-text";
import { embeddingBatchSize, embeddingDimensions, embeddingModel } from "../../../lib/embeddings";

class InvalidEmbedding extends Error {}

export async function GET() {
  try {
    const files = await getDatabase()`
      select replace(id::text, '-', '') as id, filename as name,
             upper(substring(filename from '[.]([^.]+)$')) as type, created_at as "uploadedAt",
             chunk_size as "chunkSize", chunk_overlap as "chunkOverlap"
      from public.documents order by filename, id`;
    return Response.json({ files }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not load saved documents. Try again." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || URL.parse(origin)?.host !== request.headers.get("host") ||
      request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Delete documents from the chatbot." }, { status: 403 });
  }
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !documentIdPattern.test(id)) {
    return Response.json({ error: "Choose one saved document to delete." }, { status: 400 });
  }
  try {
    // Repeating a delete after a lost response leaves the same document absent.
    await getDatabase()`select rag_private.delete_document(${id}::uuid)`;
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Could not confirm deletion. Retry to finish deleting this file." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Save the file from the chatbot." }, { status: 403 });
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const embeddings = form?.get("embeddings");
  // The upload preview sends extracted UTF-8 text under the original filename.
  if (!(file instanceof File) || !supportedDocumentName.test(file.name) ||
      file.name.length > 255 || file.size > maxFileSize || !(embeddings instanceof Blob)) {
    return Response.json({ error: "Send the extracted text (up to 5 MiB) of a TXT or PDF and its embeddings." }, { status: 400 });
  }
  if (file.name.toLowerCase().endsWith(".pdf") && file.type !== "text/plain") {
    return Response.json({ error: "Extract the PDF text before saving it." }, { status: 400 });
  }

  const text = await file.text();
  const size = form?.get("chunkSize");
  const overlap = form?.get("chunkOverlap");
  const settings = size == null && overlap == null ? defaultChunkSettings : {
    size: typeof size === "string" && size.trim() ? Number(size) : NaN,
    overlap: typeof overlap === "string" && overlap.trim() ? Number(overlap) : NaN,
  };
  if (!validChunkSettings(settings)) return Response.json({ error: "Invalid chunk size or overlap." }, { status: 400 });
  const chunks = chunkText(text, settings);
  const vectorBytes = embeddingDimensions * Float32Array.BYTES_PER_ELEMENT;
  if (!chunks.length || text.includes("\u0000") || embeddings.size !== chunks.length * vectorBytes) {
    return Response.json({ error: "Each text chunk needs one complete embedding." }, { status: 400 });
  }
  if (!process.env.SUPABASE_DATABASE_URL) {
    return Response.json({ error: "Set SUPABASE_DATABASE_URL on the server to save this file." }, { status: 503 });
  }

  // Postgres accepts 32 hex digits as a UUID. Identical uploads share an ID,
  // including when a save succeeded but the browser lost the response.
  const id = createHash("sha256").update(JSON.stringify([embeddingModel, file.name, text])).digest("hex").slice(0, 32);
  try {
    await getDatabase().begin(async (sql) => {
      const inserted = await sql`insert into public.documents (id, filename) values (${id}, ${file.name})
        on conflict (id) do nothing returning id`;
      // Lock this file until the new split and all of its vectors commit together.
      const [split] = await sql`select rag_private.prepare_chunks(${id}::uuid, ${settings.size}, ${settings.overlap}) as changed`;
      if (!inserted.length && !split.changed) return;

      for (let start = 0; start < chunks.length; start += embeddingBatchSize) {
        request.signal.throwIfAborted();
        const batch = chunks.slice(start, start + embeddingBatchSize);
        const bytes = embeddings.slice(start * vectorBytes, (start + batch.length) * vectorBytes);
        const values = new Float32Array(await bytes.arrayBuffer());
        if (!values.every(Number.isFinite)) throw new InvalidEmbedding();
        const rows = batch.map((content, offset) => {
          const first = offset * embeddingDimensions;
          const vector = values.subarray(first, first + embeddingDimensions);
          return { document_id: id, chunk_number: start + offset + 1, content, embedding: `[${vector.join(",")}]` };
        });
        await sql`insert into public.chunks ${sql(rows, "document_id", "chunk_number", "content", "embedding")}`;
      }
    });
    return Response.json({ id, chunkCount: chunks.length });
  } catch (error) {
    if (error instanceof InvalidEmbedding) return Response.json({ error: "The embedding contains an invalid number." }, { status: 400 });
    if (error instanceof Error && "code" in error) console.error("Document save failed:", error.code);
    return Response.json({ error: "Supabase could not confirm the save. Check the database connection and retry." }, { status: 503 });
  }
}
