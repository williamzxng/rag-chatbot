import { cpSync, mkdirSync } from "node:fs";

// Some PDFs refer to standard fonts and character maps by name.
// Serve the matching PDF.js copies locally when the parser asks for them.
const destination = new URL("../public/pdf-assets/", import.meta.url);
mkdirSync(destination, { recursive: true });
for (const directory of ["cmaps", "standard_fonts"]) {
  cpSync(new URL(`../node_modules/pdfjs-dist/${directory}/`, import.meta.url),
    new URL(directory, destination), { recursive: true });
}
