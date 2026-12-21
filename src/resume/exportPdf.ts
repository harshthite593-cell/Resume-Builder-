import html2pdf from 'html2pdf.js';

type PdfOptions = {
  margin: number;
  filename: string;
  image: { type: 'jpeg' | 'png' | 'webp'; quality: number };
  html2canvas: Record<string, unknown>;
  jsPDF: { unit: string; format: string; orientation: 'portrait' | 'landscape'; compress: boolean };
  pagebreak: { mode: string[]; avoid: string[] };
};

type PdfRunner = (element: HTMLElement, options: PdfOptions) => Promise<void>;

/** Renders a print-mode resume element to an A4 PDF and saves it directly. */
export async function downloadPdf(element: HTMLElement, filename: string): Promise<string> {
  if (document.fonts?.ready) await document.fonts.ready;
  const run = html2pdf as unknown as PdfRunner;
  await run(element, {
    margin: 0,
    filename,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: 900,
      scrollX: 0,
      scrollY: 0,
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
    pagebreak: { mode: ['css', 'legacy'], avoid: ['.pdf-avoid-break'] },
  });
  return filename;
}
