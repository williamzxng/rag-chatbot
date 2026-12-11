import { useEffect, useRef, useState, type ChangeEvent, type Dispatch, type SetStateAction } from "react";
import { chunkText, defaultChunkSettings, maxChunkCharacters, maxFileSize, minChunkCharacters, supportedDocumentName, validChunkSettings, type ChunkSettings } from "../lib/chunk-text";
import { embeddingBatchSize, requestEmbeddings, saveDocument } from "../lib/embeddings";
import { readPdf } from "../lib/read-pdf";
import ChunkPreview from "./chunk-preview";
import { formatUsd } from "../lib/api-cost";
import { sumReported } from "../lib/request-metrics";

const stageLabels = {
  queued: "Queued",
  reading: "Reading text",
  waiting: "Waiting for embeddings",
  embedding: "Generating embeddings",
  saving: "Saving to Supabase",
  ready: "Ready to chat",
  failed: "Failed",
} as const;

export type UploadedDocument = {
  key: string;
  name: string;
  text: string;
  chunks: string[];
  vectors: Float32Array[];
  embeddingTokens: number | null;
  embeddingCostUsd: number | null;
  embeddingMs: number;
  stage: keyof typeof stageLabels;
  documentId?: string;
  error?: string;
};

async function readDocument(file: File, settings: ChunkSettings, signal: AbortSignal) {
  if (!supportedDocumentName.test(file.name)) throw new Error("Choose a TXT or PDF file.");
  if (file.size > maxFileSize) throw new Error("Choose a file of 5 MiB or less.");
  let text: string;
  if (file.name.toLowerCase().endsWith(".pdf")) {
    text = await readPdf(file, signal);
  } else {
    const bytes = await file.arrayBuffer();
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw new Error("Save this file as UTF-8 plain text and choose it again.");
    }
  }
  if (text.includes("\u0000")) throw new Error("The text could not be decoded. Export a fresh copy.");
  const chunks = chunkText(text, settings);
  if (!chunks.length) throw new Error("This file has no text to split.");
  return { text, chunks };
}

type UploadProps = {
  documents: UploadedDocument[];
  setDocuments: Dispatch<SetStateAction<UploadedDocument[]>>;
  disabled: boolean;
  onBusy: (busy: boolean) => void;
};

export default function TextUpload({ documents, setDocuments, disabled, onBusy }: UploadProps) {
  const [notices, setNotices] = useState<string[]>([]);
  const [settings, setSettings] = useState(defaultChunkSettings);
  const [sizeInput, setSizeInput] = useState(String(settings.size));
  const [overlapInput, setOverlapInput] = useState(String(settings.overlap));
  const draftSettings = { size: Number(sizeInput), overlap: overlapInput === "" ? NaN : Number(overlapInput) };
  const changed = draftSettings.size !== settings.size || draftSettings.overlap !== settings.overlap;
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function readFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    onBusy(true);
    const rows: UploadedDocument[] = files.map((file) => ({
      key: crypto.randomUUID(), name: file.name, stage: "queued", text: "", chunks: [], vectors: [], embeddingTokens: 0, embeddingCostUsd: 0, embeddingMs: 0,
    }));
    setDocuments((previous) => [...previous, ...rows]);
    setNotices([]);
    const known = documents.filter((file) => file.chunks.length > 0);
    const messages: string[] = [];
    try {
      for (const [index, file] of files.entries()) {
        const row = rows[index];
        updateDocument(row.key, { stage: "reading" });
        try {
          const contents = await readDocument(file, settings, controller.signal);
          if (controller.signal.aborted) return;
          if (known.some((other) => other.name === file.name && other.text === contents.text)) {
            setDocuments((previous) => previous.filter((item) => item.key !== row.key));
            messages.push(`${file.name} is already in this chat.`);
          } else {
            known.push({ ...row, ...contents });
            updateDocument(row.key, { ...contents, stage: "waiting" });
          }
        } catch (error) {
          if (controller.signal.aborted) return;
          updateDocument(row.key, { stage: "failed", error: error instanceof Error ? error.message : "Could not read the file." });
        }
      }
      setNotices(messages);
    } finally {
      active.current = null;
      if (!controller.signal.aborted) {
        onBusy(false);
      }
    }
  }

  function updateDocument(key: string, changes: Partial<UploadedDocument>) {
    setDocuments((previous) => previous.map((file) => file.key === key ? { ...file, ...changes } : file));
  }

  function applySettings() {
    if (active.current || !changed || !validChunkSettings(draftSettings)) return;
    setSettings(draftSettings);
    setDocuments((files) => files.map((file) => file.chunks.length ? {
      ...file, chunks: chunkText(file.text, draftSettings), vectors: [], stage: "waiting",
      documentId: undefined, error: undefined, embeddingTokens: 0, embeddingCostUsd: 0, embeddingMs: 0,
    } : file));
  }

  const unsaved = documents.filter((file) => !file.documentId && file.chunks.length > 0);
  async function generateEmbeddings() {
    if (active.current || !unsaved.length) return;
    const controller = new AbortController();
    active.current = controller;
    onBusy(true);
    const queued = new Set(unsaved.map((file) => file.key));
    setDocuments((previous) => previous.map((file) => queued.has(file.key) ? { ...file, stage: "queued", error: undefined } : file));
    try {
      for (const file of unsaved) {
        try {
          // Keep completed batches so a retry can pick up where this file stopped.
          let vectors = file.vectors;
          let { embeddingTokens, embeddingCostUsd, embeddingMs } = file;
          if (vectors.length < file.chunks.length) updateDocument(file.key, { stage: "embedding" });
          for (let start = vectors.length; start < file.chunks.length; start += embeddingBatchSize) {
            const chunks = file.chunks.slice(start, start + embeddingBatchSize);
            const batch = await requestEmbeddings({ chunks }, controller.signal);
            controller.signal.throwIfAborted();
            vectors = [...vectors, ...batch.vectors];
            embeddingTokens = sumReported([embeddingTokens, batch.tokens]);
            embeddingCostUsd = sumReported([embeddingCostUsd, batch.costUsd]);
            embeddingMs += batch.latencyMs;
            updateDocument(file.key, { vectors, embeddingTokens, embeddingCostUsd, embeddingMs });
          }
          updateDocument(file.key, { stage: "saving" });
          const documentId = await saveDocument(file.name, file.text, vectors, settings, controller.signal);
          controller.signal.throwIfAborted();
          updateDocument(file.key, { documentId, stage: "ready" });
        } catch (error) {
          if (controller.signal.aborted) return;
          updateDocument(file.key, { stage: "failed", error: error instanceof Error ? error.message : "Could not prepare this file." });
        }
      }
    } finally {
      active.current = null;
      if (!controller.signal.aborted) {
        onBusy(false);
      }
    }
  }

  return (
    <>
      <header className="pane-heading"><h2 id="document-title">Document search</h2></header>
      <div className="space-y-2 pt-4 pb-1">
        <div className="upload-surface">
          <div className="min-w-0 sm:flex-auto sm:basis-36">
            <p className="font-semibold">{documents.length ? "Documents in this chat" : "Upload documents"}</p>
            <p id="file-help" className="mt-1 text-sm text-muted">UTF-8 TXT or a PDF with selectable text · 5 MiB per file</p>
          </div>
          <label className="relative inline-flex cursor-pointer items-center rounded-lg border border-accent/35 bg-white px-4 py-2 text-sm font-semibold text-accent hover:border-accent focus-within:outline-2 focus-within:outline-offset-2">
            {documents.length ? "Add files" : "Choose files"}
            <input type="file" accept=".txt,.pdf" multiple aria-describedby="file-help" onChange={readFiles} disabled={disabled}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
          </label>
        </div>
        <details className="document-detail">
          <summary>Chunk settings <small className="ml-1 font-normal text-muted">{settings.size} characters · {settings.overlap} overlap</small></summary>
          <form onSubmit={(event) => { event.preventDefault(); applySettings(); }} className="space-y-2 text-sm">
            <fieldset disabled={disabled} className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1">Chunk size (characters)
                <input type="number" required min={minChunkCharacters} max={maxChunkCharacters} value={sizeInput}
                  onChange={(event) => setSizeInput(event.target.value)} className="w-28 rounded-lg border border-rule bg-white px-2 py-1.5" />
              </label>
              <label className="grid gap-1">Overlap (characters)
                <input type="number" required min={0} max={Math.floor(draftSettings.size / 2)} value={overlapInput}
                  onChange={(event) => setOverlapInput(event.target.value)} className="w-28 rounded-lg border border-rule bg-white px-2 py-1.5" />
              </label>
              <button type="submit" disabled={!changed} className="py-1.5 text-accent underline disabled:opacity-50">Apply to preview</button>
            </fieldset>
            <p className="text-muted">Size can be 32–2,000 characters. Overlap repeats up to half a chunk. Generate embeddings to save the new split for the files in this chat.</p>
          </form>
        </details>
        {notices.length > 0 && <p role="status" className="text-sm text-muted whitespace-pre-line wrap-anywhere">{notices.join("\n")}</p>}
        {documents.map((file) => (
          <div key={file.key} className="space-y-1 border-b border-rule pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold wrap-anywhere">{file.name}</span>
              <span role="status" aria-label={`Status for ${file.name}`} className="file-status" data-stage={file.stage}>
                {stageLabels[file.stage]}
              </span>
            </div>
            {file.chunks.length > 0 && <details className="document-detail" open={documents.length === 1}>
              <summary>Preview · {file.vectors.length} of {file.chunks.length} chunks embedded</summary>
              {file.vectors.length > 0 && <p className="mb-2 text-xs text-muted">
                Embedding requests · {(file.embeddingMs / 1000).toFixed(2)} s · {file.embeddingTokens ?? "Unreported"} tokens · Est. USD {formatUsd(file.embeddingCostUsd)}
              </p>}
              <ChunkPreview key={`${settings.size}-${settings.overlap}`} text={file.text} chunks={file.chunks} vectors={file.vectors} />
            </details>}
            {file.error && <p role="alert" className="text-sm text-red-800">{file.error}</p>}
            {file.stage === "failed" && <button type="button" disabled={disabled}
              onClick={() => setDocuments((previous) => previous.filter((item) => item.key !== file.key))}
              className="text-sm text-muted underline">Dismiss failed upload</button>}
          </div>
        ))}
        {unsaved.length > 0 && (
          <button type="button" onClick={generateEmbeddings} disabled={disabled || changed} className="primary-button">
            {unsaved.some((file) => file.error) ? "Retry unsaved files" : "Generate embeddings"}
          </button>
        )}
      </div>
    </>
  );
}
