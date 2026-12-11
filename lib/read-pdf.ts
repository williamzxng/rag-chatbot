import { maxFileSize } from "./chunk-text";

export async function readPdf(file: File, signal: AbortSignal): Promise<string> {
  const { getDocument, GlobalWorkerOptions, PasswordException } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // Bundle the worker with the app so the user's PDF stays in the browser.
  GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const data = new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const task = getDocument({
    data,
    cMapUrl: "/pdf-assets/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdf-assets/standard_fonts/",
  });
  const pages: string[] = [];
  const encoder = new TextEncoder();
  let textBytes = 0;
  try {
    const pdf = await task.promise;
    for (let number = 1; number <= pdf.numPages; number++) {
      signal.throwIfAborted();
      const page = await pdf.getPage(number);
      const { items } = await page.getTextContent();
      const text = items.map((item) => "str" in item ? item.str + (item.hasEOL ? "\n" : "") : "").join("").trim();
      page.cleanup();
      if (!text) continue;
      textBytes += encoder.encode(text).length + (pages.length ? 2 : 0);
      if (textBytes > maxFileSize) throw new Error("The extracted text exceeds 5 MiB. Choose a shorter PDF.");
      pages.push(text);
    }
    if (!pages.length) throw new Error("No selectable text found. Run OCR on this PDF and upload it again.");
    return pages.join("\n\n");
  } catch (error) {
    if (error instanceof PasswordException) throw new Error("This PDF is password-protected. Upload an unlocked copy.");
    throw error;
  } finally {
    await task.destroy();
  }
}
