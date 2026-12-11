import dataset from "../evals/questions.json" with { type: "json" };
import type { Passage } from "../lib/citations.ts";

const keysByFile = new Map(dataset.documents.map((doc) => [doc.file, doc.key]));
const normalize = (text: string) => text.toLowerCase().replace(/\s+/g, " ").trim();

export function findEvidence(passages: Passage[], expected: string[]) {
  return dataset.evidence.filter((item) => expected.includes(item.key) && passages.some((p) =>
    keysByFile.get(p.fileName) === item.document && normalize(p.text).includes(normalize(item.quote))
  )).map((item) => item.key);
}
