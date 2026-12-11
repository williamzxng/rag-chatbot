"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import TextUpload, { type UploadedDocument } from "./text-upload";
import SavedDocuments from "./saved-documents";
import { maxQuestionLength } from "../lib/embeddings";
import { emptyFilters, filterSavedFiles, type SavedFile } from "../lib/document-filters";
import type { AnswerPart, Passage } from "../lib/citations";
import { defaultTopK, maxTopK } from "../lib/retrieval";
import type { ChatMetrics } from "../lib/request-metrics";

type Exchange = { question: string; reply: string; parts?: AnswerPart[]; passages: Passage[]; topK: number; metrics?: ChatMetrics };
const ChatReply = dynamic(() => import("./chat-reply"));

export default function ChatPage() {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [preparingFiles, setPreparingFiles] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [library, setLibrary] = useState<SavedFile[] | null>(null);
  const [filters, setFilters] = useState(emptyFilters);
  const filtering = Boolean(filters.type || filters.date);
  const matches = filterSavedFiles(library ?? [], filters);
  const savedIds = documents.flatMap((file) => file.documentId ? [file.documentId] : []);
  // Active library filters take precedence over files selected in the uploader.
  const documentIds = filtering ? matches.map((file) => file.id) : documents.length ? savedIds : undefined;
  const noSearchableFiles = documentIds?.length === 0;
  const filterLabel = [filters.type, filters.date].filter(Boolean).join(" · ");
  const [draft, setDraft] = useState("");
  const [topK, setTopK] = useState(defaultTopK);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const transcript = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = transcript.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [exchanges, pending]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || pending || deleting || noSearchableFiles) return;

    setPending(question);
    setDraft("");
    setError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, documentIds, topK }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Please try again.");
      setExchanges((previous) => [...previous, { question, reply: data.reply, parts: data.parts, passages: data.passages, topK, metrics: data.metrics }]);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not send your question.");
      setDraft(question);
    } finally {
      setPending("");
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-[52rem] px-4 pb-8 sm:px-8">
      <header className="app-header">
        <div className="flex items-center gap-3">
          <span className="book-mark" aria-hidden="true"><i /><i /><i /></span>
          <h1 className="font-serif text-[clamp(1.8rem,4vw,2.5rem)] leading-none tracking-tight whitespace-nowrap">RAG Chatbot</h1>
        </div>
        <a className="hidden text-sm font-medium text-accent sm:inline" href="#document-panel">Documents</a>
      </header>

      <div className="space-y-5 py-5 sm:space-y-6 sm:py-7">
        <section id="document-panel" aria-labelledby="document-title" className="workspace-panel">
          <TextUpload documents={documents} setDocuments={setDocuments} disabled={Boolean(pending) || preparingFiles || deleting}
            onBusy={setPreparingFiles} />
          <SavedDocuments savedIds={savedIds.join(",")} disabled={Boolean(pending) || preparingFiles || deleting}
            files={matches} setLibrary={setLibrary} filters={filters} onFilters={setFilters}
            onDeleting={setDeleting} onDeleted={(id) => setDocuments((files) => files.filter((file) => file.documentId !== id))} />
        </section>

        <section id="chat-panel" aria-labelledby="chat-title" className="workspace-panel">
          <header className="pane-heading">
            <h2 id="chat-title">Chat</h2>
            {filtering ? <p role="status">
              {library === null ? "Check Saved documents for the filtered list" : `${matches.length} matching saved ${matches.length === 1 ? "file" : "files"}`}
              {" · "}{filterLabel}
            </p> : <p>{documents.length ? `${savedIds.length} of ${documents.length} selected ${documents.length === 1 ? "file" : "files"} ready to chat` : "Searching your saved documents"}</p>}
          </header>
          <div ref={transcript} role="log" aria-label="Messages"
            className="transcript max-h-[65dvh] space-y-7 overflow-y-auto py-5 empty:py-0">
            {exchanges.map(({ question, reply, parts, passages, topK, metrics }, index) => (
              <article key={index} className="space-y-4">
                <p className="chat-question"><span className="sr-only">You: </span>{question}</p>
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-accent">RAG Chatbot</h3>
                  <ChatReply text={reply} parts={parts} passages={passages} topK={topK} metrics={metrics} />
                </div>
              </article>
            ))}
            {pending && (
              <div className="space-y-4">
                <p className="chat-question"><span className="sr-only">You: </span>{pending}</p>
                <p role="status" className="text-sm text-muted">Reading the matching passages…</p>
              </div>
            )}
          </div>

          <form onSubmit={send} className="chat-composer">
            {error && <p role="alert" className="mb-3 text-sm text-red-800">{error}</p>}
            <div className="composer-field">
              <label htmlFor="question" className="sr-only">Your question</label>
              <input id="question" value={draft} onChange={(event) => setDraft(event.target.value)}
                placeholder="Ask a question…" autoComplete="off" maxLength={maxQuestionLength} readOnly={Boolean(pending)}
                className="min-w-0 flex-1 px-2 py-2 outline-none placeholder:text-muted" />
              <button type="submit" disabled={!draft.trim() || Boolean(pending) || deleting || noSearchableFiles} className="primary-button">
                Send <span aria-hidden="true">↑</span>
              </button>
            </div>
            <details className="search-options document-detail">
              <summary>Search settings</summary>
              <label className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">Top-K (direct matches)
                <select value={topK} onChange={(event) => setTopK(Number(event.target.value))} disabled={Boolean(pending)}
                  className="rounded-md border border-rule bg-white px-2 py-1 text-ink">
                  {Array.from({ length: maxTopK }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
                </select>
              </label>
              <p className="mb-3 text-xs text-muted">Each qualifying match also brings in the chunk on either side.</p>
            </details>
          </form>
        </section>
      </div>
    </main>
  );
}
