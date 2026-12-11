export type Passage = {
  documentId: string;
  fileName: string;
  chunkNumber: number;
  text: string;
  score: number | null;
  matchRank: number | null;
  included: boolean;
  chunkSize: number;
  chunkOverlap: number;
};
export type EvidenceQuote = { sourceId: number; quote: string };
export type AnswerPart = { text: string; sourceIds: number[]; evidence?: EvidenceQuote[] };

// Source IDs index the included passages in document order.
export function citationFormat(sourceCount: number) {
  const sourceIds = Array.from({ length: sourceCount }, (_, index) => index + 1);
  return {
    type: "json_schema" as const,
    name: "cited_answer",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      required: ["claims", "missingDetail"],
      properties: {
        claims: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            required: ["text", "evidence"],
            properties: {
              text: { type: "string" },
              evidence: { type: "array", minItems: 1, items: {
                type: "object", additionalProperties: false, required: ["sourceId", "quote"],
                properties: { sourceId: { type: "integer", enum: sourceIds }, quote: { type: "string" } },
              } },
            },
          },
        },
        missingDetail: { type: ["string", "null"] },
      },
    },
  };
}

const normalizeQuote = (value: string) => value.replace(/\s+/gu, " ").trim();

function quotesFromSource(items: unknown, context: Passage[]): EvidenceQuote[] | null {
  if (!Array.isArray(items) || !items.length) return null;
  const evidence: EvidenceQuote[] = [];
  for (const item of items) {
    if (!item || !Number.isInteger(item.sourceId) || typeof item.quote !== "string") return null;
    const passage = context[item.sourceId - 1];
    const quote = normalizeQuote(item.quote);
    if (!passage || !quote || !normalizeQuote(passage.text).includes(quote)) return null;
    evidence.push({ sourceId: item.sourceId, quote });
  }
  // Each atomic claim needs one continuous stretch of evidence.
  // Independent facts from other passages can be returned as separate claims.
  const cited = [...new Set(evidence.map((item) => item.sourceId))]
    .map((id) => context[id - 1]).sort((a, b) => a.chunkNumber - b.chunkNumber);
  if (cited.some((p, i) => i > 0 && (p.documentId !== cited[0].documentId ||
      p.chunkNumber !== cited[i - 1].chunkNumber + 1))) return null;
  return evidence;
}

export function readAnswerParts(output: string, context: Passage[], question: string): AnswerPart[] | null {
  let answer;
  try {
    answer = JSON.parse(output);
  } catch {
    return null;
  }
  if (!Array.isArray(answer?.claims) ||
      (answer.missingDetail !== null && typeof answer.missingDetail !== "string")) return null;

  const parts: AnswerPart[] = [];
  let unverified = false;
  for (const claim of answer.claims) {
    if (typeof claim?.text !== "string" || !claim.text.trim()) return null;
    const evidence = quotesFromSource(claim.evidence, context);
    if (!evidence) {
      unverified = true;
      continue;
    }
    parts.push({ text: claim.text.trim(), evidence, sourceIds: [...new Set(evidence.map((item) => item.sourceId))] });
  }
  // The model can flag a missing detail, but only the user's own words may be
  // repeated here. Free-form factual statements must go through quote checks.
  if (answer.missingDetail !== null) {
    const requested = normalizeQuote(answer.missingDetail);
    const userQuestion = normalizeQuote(question);
    const start = userQuestion.indexOf(requested);
    let text = parts.length ? "The passages don’t answer the rest of your question." : "The passages don’t answer that question.";
    if (requested && start >= 0 && requested !== userQuestion) {
      text = `I couldn’t find an answer to “${requested}” in the passages.`;
    }
    parts.push({ text, sourceIds: [] });
  }
  if (unverified) parts.push({ text: "I couldn’t verify part of the answer against the source text.", sourceIds: [] });
  return parts.length ? parts : null;
}
