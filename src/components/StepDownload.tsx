import { useState, type RefObject } from 'react';
import { AlertCircle, CheckCircle2, Download, FileCode2, FileDown, FileJson, FileText, Loader2 } from 'lucide-react';
import { downloadDocx, suggestDocxFilename } from '../resume/exportDocx';
import { downloadHtml, downloadJson, downloadMarkdown, suggestExportFilename } from '../resume/exportExtras';
import { downloadPdf } from '../resume/exportPdf';
import { downloadTxt, suggestTxtFilename } from '../resume/exportTxt';
import { ResumePreview } from './ResumePreview';
import { TEMPLATES } from '../resume/templates';
import { validateForDownload } from '../resume/validation';
import type { Resume } from '../resume/types';
import { Btn } from './ui';

type DownloadKind = 'pdf' | 'docx' | 'html' | 'md' | 'txt' | 'json';
type Downloaded = { kind: DownloadKind; filename: string };

const KIND_LABEL: Record<DownloadKind, string> = {
  pdf: 'PDF', docx: 'Word', html: 'HTML', md: 'Markdown', txt: 'plain text', json: 'JSON',
};

export function StepDownload({ resume, onFix, pdfCaptureRef }: {
  resume: Resume;
  onFix: () => void;
  pdfCaptureRef: RefObject<HTMLDivElement | null>;
}) {
  const [downloaded, setDownloaded] = useState<Downloaded | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [docxBusy, setDocxBusy] = useState(false);
  const [docxError, setDocxError] = useState<string | null>(null);
  const errors = validateForDownload(resume);
  const txtFilename = suggestTxtFilename(resume);
  const docxFilename = suggestDocxFilename(resume);
  const htmlFilename = suggestExportFilename(resume, '.html');
  const mdFilename = suggestExportFilename(resume, '.md');
  const jsonFilename = suggestExportFilename(resume, '.json');
  const pdfFilename = txtFilename.replace(/\.txt$/i, '.pdf');
  const templateName = TEMPLATES[resume.template]?.name ?? TEMPLATES.classic.name;

  const handlePdf = async () => {
    if (errors.length) return;
    const target = pdfCaptureRef.current;
    if (!target) {
      setPdfError('Could not prepare the PDF. Please try again or use another format.');
      return;
    }
    setPdfBusy(true);
    setPdfError(null);
    try {
      const saved = await downloadPdf(target, pdfFilename);
      setDownloaded({ kind: 'pdf', filename: saved });
    } catch {
      setPdfError('Could not create the PDF file. Please try again or use Word, HTML, or TXT instead.');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleDocx = async () => {
    if (errors.length) return;
    setDocxBusy(true);
    setDocxError(null);
    try {
      const saved = await downloadDocx(resume);
      setDownloaded({ kind: 'docx', filename: saved });
    } catch {
      setDocxError('Could not create the Word file. Please try PDF or TXT instead.');
    } finally {
      setDocxBusy(false);
    }
  };

  const handleTxt = () => {
    if (errors.length) return;
    setDownloaded({ kind: 'txt', filename: downloadTxt(resume) });
  };
  const handleHtml = () => {
    if (errors.length) return;
    setDownloaded({ kind: 'html', filename: downloadHtml(resume) });
  };
  const handleMd = () => {
    if (errors.length) return;
    setDownloaded({ kind: 'md', filename: downloadMarkdown(resume) });
  };
  const handleJson = () => {
    if (errors.length) return;
    setDownloaded({ kind: 'json', filename: downloadJson(resume) });
  };

  return <div className="mx-auto max-w-3xl space-y-5">
    <div>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
        <Download size={13} aria-hidden="true" /> Step 4 · Download
      </span>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Download your resume</h1>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        Pick any format — all are free. <strong>PDF</strong> is best for email and online portals, <strong>Word</strong> is easy to edit later, and <strong>HTML, Markdown, TXT, or JSON</strong> keep your resume portable across tools and websites.
      </p>
      <p className="mt-2 text-xs text-slate-500">
        Template: <span className="font-semibold text-slate-700">{templateName}</span> · You can switch templates on the Preview step.
      </p>
    </div>

    {errors.length > 0 && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4">
      <p className="flex items-center gap-2 text-sm font-bold text-red-900"><AlertCircle size={16} aria-hidden="true" /> Fix these before downloading</p>
      <ul className="mt-2 list-disc space-y-1 pl-6 text-xs text-red-800">
        {errors.map(e => <li key={e}>{e}</li>)}
      </ul>
      <Btn size="sm" variant="secondary" className="mt-3" onClick={onFix}>Go to your details</Btn>
    </div>}

    {downloaded && errors.length === 0 && (
      <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
        <CheckCircle2 size={16} aria-hidden="true" />
        <>Downloaded {KIND_LABEL[downloaded.kind]} file <span className="break-all font-mono">{downloaded.filename}</span></>
      </div>
    )}

    {pdfError && <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-900">
      <AlertCircle size={16} aria-hidden="true" /> {pdfError}
    </div>}

    {docxError && <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-900">
      <AlertCircle size={16} aria-hidden="true" /> {docxError}
    </div>}

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="sr-only">Download options</h2>
      <ul className="space-y-3">
        <li className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white"><FileDown size={18} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900">
                PDF <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Recommended</span>
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Downloads a ready-to-send A4 PDF that keeps your exact template layout and is readable by applicant tracking systems — no print window needed.
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Suggested filename: <span className="inline-block max-w-full break-all align-bottom font-mono font-semibold text-slate-700">{pdfFilename}</span></p>
            </div>
          </div>
          <Btn className="w-full justify-center sm:w-auto" disabled={errors.length > 0 || pdfBusy} onClick={() => { void handlePdf(); }}>
            {pdfBusy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <FileDown size={15} aria-hidden="true" />}
            {pdfBusy ? 'Preparing…' : 'Download PDF'}
          </Btn>
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-700 text-white"><FileText size={18} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">Word document (.docx)</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Opens in Microsoft Word, Google Docs, or LibreOffice so you can edit and fine-tune it later.
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Suggested filename: <span className="inline-block max-w-full break-all align-bottom font-mono font-semibold text-slate-700">{docxFilename}</span></p>
            </div>
          </div>
          <Btn variant="secondary" className="w-full justify-center sm:w-auto" disabled={errors.length > 0 || docxBusy} onClick={handleDocx}>
            {docxBusy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
            {docxBusy ? 'Preparing…' : 'Download Word'}
          </Btn>
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white"><FileCode2 size={18} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">Web page (.html)</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                A single self-contained page with your {templateName} styling — open it in any browser, publish it as an online resume, or print it to PDF anywhere.
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Suggested filename: <span className="inline-block max-w-full break-all align-bottom font-mono font-semibold text-slate-700">{htmlFilename}</span></p>
            </div>
          </div>
          <Btn variant="secondary" className="w-full justify-center sm:w-auto" disabled={errors.length > 0} onClick={handleHtml}><Download size={15} aria-hidden="true" /> Download HTML</Btn>
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-700 text-white"><FileText size={18} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">Markdown (.md)</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Great for GitHub profiles, developer portfolios, Notion, and plain-text editing.
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Suggested filename: <span className="inline-block max-w-full break-all align-bottom font-mono font-semibold text-slate-700">{mdFilename}</span></p>
            </div>
          </div>
          <Btn variant="secondary" className="w-full justify-center sm:w-auto" disabled={errors.length > 0} onClick={handleMd}><Download size={15} aria-hidden="true" /> Download Markdown</Btn>
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-700 text-white"><FileText size={18} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">Plain text (.txt)</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                A simple UTF-8 text file you can open anywhere or paste into online application forms.
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Suggested filename: <span className="inline-block max-w-full break-all align-bottom font-mono font-semibold text-slate-700">{txtFilename}</span></p>
            </div>
          </div>
          <Btn variant="secondary" className="w-full justify-center sm:w-auto" disabled={errors.length > 0} onClick={handleTxt}><Download size={15} aria-hidden="true" /> Download TXT</Btn>
        </li>

        <li className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-600 text-white"><FileJson size={18} aria-hidden="true" /></span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">Backup data (.json)</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Saves all your resume content so you can import it again later or move it to another device — upload this file on the Start step.
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Suggested filename: <span className="inline-block max-w-full break-all align-bottom font-mono font-semibold text-slate-700">{jsonFilename}</span></p>
            </div>
          </div>
          <Btn variant="secondary" className="w-full justify-center sm:w-auto" disabled={errors.length > 0} onClick={handleJson}><Download size={15} aria-hidden="true" /> Download JSON</Btn>
        </li>
      </ul>
    </section>

    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer rounded text-sm font-bold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
        Review the document before downloading
      </summary>
      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-100 p-2 sm:p-4">
        <div className="mx-auto max-w-[794px]"><ResumePreview resume={resume} /></div>
      </div>
    </details>
  </div>;
}
