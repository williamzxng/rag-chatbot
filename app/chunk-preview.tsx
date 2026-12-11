import { useState } from "react";

const chunksPerPage = 8;

type PreviewProps = {
  text: string;
  chunks: string[];
  vectors: Float32Array[];
};

export default function ChunkPreview({ text, chunks, vectors }: PreviewProps) {
  const [page, setPage] = useState(0);
  const firstChunk = page * chunksPerPage;
  const ready = chunks.length > 0 && vectors.length === chunks.length;

  return (
    <div className="divide-y divide-rule border-y border-rule">
      <details className="document-detail" open={!ready}>
        <summary>Full text</summary>
        <pre aria-label="File contents" tabIndex={0}
          className="mb-4 max-h-72 overflow-auto rounded-lg bg-paper p-3 text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">
          {text}
        </pre>
      </details>
      <details className="document-detail" open={!ready}>
        <summary>Chunks ({chunks.length})</summary>
        {chunks.length === 0 && <p className="mb-4 text-sm text-muted">This file has no text to split.</p>}
        <ol start={firstChunk + 1} className="mb-4 space-y-2">
          {chunks.slice(firstChunk, firstChunk + chunksPerPage).map((chunk, offset) => {
            const index = firstChunk + offset;
            const vector = vectors[index];
            return (
              <li key={index} className="rounded-lg border border-rule bg-white p-3">
                <h4 className="mb-1 text-xs font-semibold text-accent">Chunk {index + 1}</h4>
                <p className="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">{chunk}</p>
                {vector && (
                  <div className="mt-2 border-t border-rule pt-2">
                    <p className="text-xs text-muted">Embedding · {vector.length.toLocaleString("en-US")} dimensions · first 4 values</p>
                    <code className="text-xs wrap-anywhere">[{Array.from(vector.subarray(0, 4), (n) => n.toFixed(5)).join(", ")}, …]</code>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {chunks.length > chunksPerPage && (
          <nav aria-label="Chunk pages" className="mb-3 flex items-center justify-between gap-2 text-sm">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}
              className="rounded px-2 py-1 text-accent underline disabled:opacity-40">Previous</button>
            <span>{page + 1} / {Math.ceil(chunks.length / chunksPerPage)}</span>
            <button type="button" disabled={firstChunk + chunksPerPage >= chunks.length} onClick={() => setPage(page + 1)}
              className="rounded px-2 py-1 text-accent underline disabled:opacity-40">Next</button>
          </nav>
        )}
      </details>
    </div>
  );
}
