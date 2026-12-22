import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

async function parsePdf(file) {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => item.str).join(" "));
  }
  return pages.join("\n\n");
}

/** Extract plain text from a PDF, .txt or .md file. */
export async function extractText(file) {
  const name = file.name.toLowerCase();
  let text;
  if (file.type === "application/pdf" || name.endsWith(".pdf")) {
    text = await parsePdf(file);
  } else {
    text = await file.text();
  }
  text = text.replace(/\s+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
  if (text.length < 100) {
    throw new Error(
      "I couldn't find enough text in that file. Scanned PDFs (images) need OCR first."
    );
  }
  return text;
}