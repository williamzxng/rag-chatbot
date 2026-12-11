import { memo, useId, useRef } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { AnswerPart, Passage } from "../lib/citations";
import { minSimilarity } from "../lib/retrieval";
import { formatUsd } from "../lib/api-cost";
import { sumReported, type ChatMetrics } from "../lib/request-metrics";

const components: Components = {
  img: ({ alt }) => <span>{alt}</span>,
  table: ({ children }) => <div className="overflow-x-auto"><table>{children}</table></div>,
};

type ReplyProps = { text: string; parts?: AnswerPart[]; passages: Passage[]; topK: number; metrics?: ChatMetrics };

export default memo(function ChatReply({ text, parts, passages, topK, metrics }: ReplyProps) {
  const details = useRef<HTMLDetailsElement>(null);
  const replyId = useId();
  const chunkId = (sourceId: number) => `${replyId}-source-${sourceId}`;

  function showChunk(sourceId: number) {
    if (!details.current) return;
    details.current.open = true;
    document.getElementById(chunkId(sourceId))?.focus();
  }

  return (
    <>
      <div className="chat-markdown">
        {parts ? parts.map((part, index) => (
          <div key={index} className="cited-claim">
            {part.sourceIds.length
              ? <Markdown skipHtml remarkPlugins={[remarkGfm]} components={components}>{part.text}</Markdown>
              : <p>{part.text}</p>}
            {part.sourceIds.map((sourceId) => {
              const passage = passages[sourceId - 1];
              if (!passage) return null;
              return (
                <button key={sourceId} type="button" className="source-citation"
                  aria-controls={chunkId(sourceId)} onClick={() => showChunk(sourceId)}>
                  {passage.fileName} · Chunk {passage.chunkNumber}
                </button>
              );
            })}
          </div>
        )) : <Markdown skipHtml remarkPlugins={[remarkGfm]} components={components}>{text}</Markdown>}
      </div>
      {passages.length > 0 && (
        <details ref={details} className="document-detail mt-3 border-t border-rule text-sm">
          <summary>Retrieved chunks ({passages.length})</summary>
          <p className="mb-3 text-muted">Top-K {topK}. Direct matches scoring at least {minSimilarity.toFixed(2)} also bring in their neighbouring chunks.</p>
          <ol className="space-y-2">
            {passages.map((passage, index) => (
              <li key={index} id={chunkId(index + 1)} tabIndex={-1} className="retrieved-chunk">
                <p className="font-semibold wrap-anywhere">{passage.fileName} · Chunk {passage.chunkNumber}</p>
                <p className="mt-0.5 text-xs text-muted">{passage.matchRank ? `Search match #${passage.matchRank}` : "Neighbouring chunk"} · Similarity {passage.score?.toFixed(3) ?? "unavailable"}
                  {!passage.included && " · Excluded"}
                  {passage.chunkSize != null && ` · Size ${passage.chunkSize} · Overlap ${passage.chunkOverlap}`}</p>
                <blockquote className="mt-2 whitespace-pre-wrap wrap-anywhere">{passage.text}</blockquote>
                {[...new Set(parts?.flatMap(part => (part.evidence ?? []).filter(e => e.sourceId === index + 1).map(e => e.quote)))].map(quote =>
                  <p key={quote} className="evidence-quote"><span>Quoted in answer</span> “{quote}”</p>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
      {metrics && <details className="document-detail mt-2 border-t border-rule text-sm">
        <summary>Request details · {(metrics.latencyMs.total / 1000).toFixed(2)} s · {sumReported(Object.values(metrics.tokens)) ?? "Unreported"} tokens · Est. USD {formatUsd(metrics.costUsd?.total)}</summary>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-muted">
          <dt>Question embedding</dt><dd>{metrics.latencyMs.embedding} ms · {metrics.tokens.embedding ?? "Unreported"} tokens · {formatUsd(metrics.costUsd?.embedding)}</dd>
          <dt>Database search</dt><dd>{metrics.latencyMs.retrieval} ms</dd>
          <dt>Answer generation</dt><dd>{metrics.answerModel ? `${metrics.latencyMs.generation} ms · ${metrics.tokens.input ?? "Unreported"} input / ${metrics.tokens.output ?? "Unreported"} output tokens` : "Skipped · 0 tokens"} · {formatUsd(metrics.costUsd?.generation)}</dd>
          {Boolean(metrics.cachedInputTokens) && <><dt>Cached input</dt><dd>{metrics.cachedInputTokens} tokens included in input</dd></>}
        </dl>
      </details>}
    </>
  );
});
