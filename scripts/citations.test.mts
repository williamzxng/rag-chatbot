import assert from "node:assert/strict";
import test from "node:test";
import { readAnswerParts, type Passage } from "../lib/citations.ts";

const source = (documentId: string, chunkNumber: number, text: string): Passage => ({
  documentId, fileName: "notes.txt", chunkNumber, text, included: true, matchRank: null,
  score: 0.4, chunkSize: 50, chunkOverlap: 20,
});
const context = [
  source("a", 6, "the courtyard."),
  source("a", 8, "The handoff takes place in"),
  source("a", 9, "takes place in Screening\nRoom Cedar."),
  source("b", 10, "a different building."),
];
const claim = (text: string, ...items: [number, string][]) => ({
  text, evidence: items.map(([sourceId, quote]) => ({ sourceId, quote })),
});

test("accepts exact quotes from consecutive chunks across a PDF line break", () => {
  const answer = { claims: [claim("Go to Screening Room Cedar.", [2, "The handoff takes place in"],
    [3, "Screening Room Cedar"])], missingDetail: null };
  const parts = readAnswerParts(JSON.stringify(answer), context, "Where is the handoff?");
  assert.deepEqual(parts?.[0].sourceIds, [2, 3]);
  assert.deepEqual(parts?.[0].evidence, answer.claims[0].evidence);
});

test("rejects fabricated quotes, unknown IDs and bridges across gaps or same-named files", () => {
  for (const invalid of [
    claim("Wrong.", [1, "Screening Room Cedar"]), claim("Wrong.", [5, "the courtyard."]),
    claim("Wrong.", [2, "The handoff takes place in"], [1, "the courtyard."]),
    claim("Wrong.", [3, "takes place in"], [4, "a different building."]),
  ]) {
    const answer = { claims: [claim("Screening Room Cedar.", [3, "Screening Room Cedar"]), invalid], missingDetail: null };
    const parts = readAnswerParts(JSON.stringify(answer), context, "Where is the handoff?");
    assert.equal(parts?.length, 2);
    assert.deepEqual(parts[0].sourceIds, [3]);
    assert.deepEqual(parts[1].sourceIds, []);
    assert.doesNotMatch(parts[1].text, /Wrong/);
  }
});

test("accepts missing information and rejects malformed model output", () => {
  assert.deepEqual(readAnswerParts('{"claims":[],"missingDetail":"what date"}', context, "Where and on what date?"),
    [{ text: "I couldn’t find an answer to “what date” in the passages.", sourceIds: [] }]);
  assert.equal(readAnswerParts("invalid", context, "When?"), null);
});

test("an invented fact in the missing detail cannot bypass quote validation", () => {
  const answer = { claims: [], missingDetail: "The booking was paid for by Robin." };
  assert.deepEqual(readAnswerParts(JSON.stringify(answer), context, "Who paid for the booking?"),
    [{ text: "The passages don’t answer that question.", sourceIds: [] }]);
});
