import * as mammoth from 'mammoth';
import * as pdfjs from 'pdfjs-dist';
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?worker&inline';

const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
let pdfWorkerReady = false;

function ensurePdfWorker() {
  if (pdfWorkerReady) return;
  pdfjs.GlobalWorkerOptions.workerPort = new PdfWorker();
  pdfWorkerReady = true;
}

function cleanText(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

async function extractPdfText(buffer: ArrayBuffer): Promise<string> {
  ensurePdfWorker();
  const loadingTask = pdfjs.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  try {
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let line = '';
      for (const item of content.items) {
        if (!('str' in item)) continue;
        line += item.str;
        if (item.hasEOL) {
          lines.push(line);
          line = '';
        } else {
          line += ' ';
        }
      }
      if (line.trim()) lines.push(line);
      pages.push(lines.join('\n').replace(/[ \t]+\n/g, '\n').trim());
      page.cleanup();
    }
    return cleanText(pages.filter(Boolean).join('\n\n'));
  } finally {
    void loadingTask.destroy();
  }
}

/** Extracts readable plain text from TXT, Markdown, DOCX, or PDF resume files. */
export async function extractTextFromFile(file: File): Promise<string> {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new Error('That file is larger than 10 MB. Please upload a smaller resume file.');
  }
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();

  if (name.endsWith('.doc') || type === 'application/msword') {
    throw new Error('Older Word .doc files are not supported. Save the file as .docx or PDF and try again.');
  }

  if (name.endsWith('.docx') || type.includes('wordprocessingml')) {
    try {
      const buffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer: buffer });
      return cleanText(result.value);
    } catch {
      throw new Error('Could not read that Word file. It may be damaged or password-protected.');
    }
  }

  if (name.endsWith('.pdf') || type === 'application/pdf') {
    try {
      const buffer = await file.arrayBuffer();
      return await extractPdfText(buffer);
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Could not read')) throw err;
      throw new Error('Could not read that PDF. It may be damaged, password-protected, or a scanned image without selectable text.');
    }
  }

  if (name.endsWith('.json') || type.includes('json')) {
    return file.text();
  }

  const isPlainText = name.endsWith('.txt') || name.endsWith('.md') || name.endsWith('.markdown')
    || type.startsWith('text/');
  if (isPlainText) {
    return cleanText(await file.text());
  }

  throw new Error('Unsupported file type. Please upload a PDF, Word (.docx), TXT, Markdown, or JSON file.');
}
