export type ChunkSettings = { size: number; overlap: number };
export const defaultChunkSettings: ChunkSettings = { size: 50, overlap: 20 };
export const minChunkCharacters = 32;
export const maxChunkCharacters = 2000;
export const maxFileSize = 5 * 1024 * 1024;
export const supportedDocumentName = /\.(txt|pdf)$/i;
const whitespace = /\s/u;

export function validChunkSettings({ size, overlap }: ChunkSettings) {
  return Number.isInteger(size) && size >= minChunkCharacters && size <= maxChunkCharacters &&
    Number.isInteger(overlap) && overlap >= 0 && overlap <= size / 2;
}

export function chunkText(text: string, settings = defaultChunkSettings): string[] {
  if (!validChunkSettings(settings)) throw new Error("Invalid chunk size or overlap.");
  const chunks: string[] = [];
  let tail: string[] = [];
  const paragraphs = text.replace(/\r\n?/g, "\n").split(/\n(?:[^\S\n]*\n)+/u);

  for (const paragraph of paragraphs) {
    // Iterate Unicode characters so a cut never splits a surrogate pair.
    const characters = Array.from(paragraph.trim());
    let start = 0;
    let separator = "\n\n";
    while (start < characters.length) {
      const prefix = tail.length ? [...tail, ...separator] : [];
      let end = Math.min(start + settings.size - prefix.length, characters.length);
      if (end < characters.length && !whitespace.test(characters[end])) {
        // Prefer a word boundary. A word longer than the limit gets a hard cut.
        let boundary = end;
        while (boundary > start && !whitespace.test(characters[boundary - 1])) {
          boundary--;
        }
        if (boundary > start) end = boundary;
      }

      const chunk = (prefix.join("") + characters.slice(start, end).join("")).trim();
      chunks.push(chunk);
      if (settings.overlap > 0) {
        const points = Array.from(chunk);
        let from = Math.max(0, points.length - settings.overlap);
        if (from > 0 && !whitespace.test(points[from - 1]) && !whitespace.test(points[from])) {
          const nextSpace = points.slice(from).findIndex((point) => whitespace.test(point));
          if (nextSpace >= 0) from += nextSpace + 1;
        }
        tail = points.slice(from);
      }
      separator = end < characters.length && (whitespace.test(characters[end - 1]) || whitespace.test(characters[end])) ? " " : "";
      start = end;
      while (start < characters.length && whitespace.test(characters[start])) start++;
    }
  }

  return chunks;
}
