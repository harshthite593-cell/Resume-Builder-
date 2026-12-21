import { useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, FileText, Info, Loader2, Sparkles, Upload } from 'lucide-react';
import { isAiConfigured, type AiSettings } from '../ai/aiClient';
import { ResumeDocument } from '../resume/ResumeDocument';
import { createFictionalSampleResume } from '../resume/schema';
import { STARTERS, TEMPLATES, type StarterId } from '../resume/templates';
import type { TemplateId } from '../resume/types';
import { TemplateGallery } from './TemplatePicker';
import { Btn } from './ui';

export function StepStart({
  template, onSelectTemplate, hasSavedDraft, storageWarning, malformedErrors,
  onBlank, onStarter, onContinue, onDiscardMalformed,
  aiSettings, onImportFile, onOpenAiSettings,
}: {
  template: TemplateId;
  onSelectTemplate: (template: TemplateId) => void;
  hasSavedDraft: boolean;
  storageWarning: string | null;
  malformedErrors: string[] | null;
  onBlank: (template: TemplateId) => void;
  onStarter: (starter: StarterId, template: TemplateId) => void;
  onContinue: () => void;
  onDiscardMalformed: () => void;
  aiSettings: AiSettings;
  onImportFile: (file: File) => Promise<void>;
  onOpenAiSettings: () => void;
}) {
  const selected = TEMPLATES[template];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importBusy, setImportBusy] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [showSample, setShowSample] = useState(false);
  const aiReady = isAiConfigured(aiSettings);
  const sampleResume = useMemo(() => createFictionalSampleResume(template), [template]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setImportBusy(true);
    setImportError(null);
    try {
      await onImportFile(file);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not import that file. Please try another format.');
    } finally {
      setImportBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return <div className="space-y-7">
    <div>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
        Step 1 of 4 · Start
      </span>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Build your resume in 3 easy steps</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
        Pick a template, fill in your details with friendly tips at every step — or upload your existing resume and convert it — then download as PDF, Word, HTML, Markdown, or text.
        Everything saves automatically in this browser — no account needed.
      </p>
      <ol className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs font-semibold text-slate-600">
        <li><span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-700 text-[10px] text-white">1</span>Choose a template</li>
        <li><span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[10px] text-slate-700">2</span>Fill in your details</li>
        <li><span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[10px] text-slate-700">3</span>Preview, check &amp; download</li>
      </ol>
    </div>

    {malformedErrors && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4">
      <div className="flex items-start gap-2.5">
        <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
        <div className="flex-1">
          <p className="text-sm font-bold text-red-900">A malformed local draft was found and ignored</p>
          <p className="mt-1 text-xs text-red-800">Details: {malformedErrors.slice(0, 3).join('; ')}</p>
          <Btn size="sm" variant="danger" className="mt-3" onClick={onDiscardMalformed}>Discard malformed draft</Btn>
        </div>
      </div>
    </div>}

    {storageWarning && <div role="status" className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4">
      <Info size={18} className="mt-0.5 shrink-0 text-amber-800" aria-hidden="true" />
      <p className="text-xs leading-relaxed text-amber-900">{storageWarning} You can still build and download your resume during this session; keep the tab open.</p>
    </div>}

    {hasSavedDraft && !malformedErrors && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
      <div>
        <p className="text-sm font-bold text-emerald-950">Welcome back — you have a saved draft</p>
        <p className="text-xs text-emerald-800">Pick up right where you left off. Starting a new resume below will replace it.</p>
      </div>
      <Btn onClick={onContinue}>Continue Draft <ArrowRight size={15} aria-hidden="true" /></Btn>
    </div>}

    <section aria-labelledby="template-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="template-heading" className="text-lg font-bold text-slate-900">1. Choose your template</h2>
        <p className="text-xs text-slate-500">ATS-friendly single-column and modern two-column designs — photo or no photo. Switch anytime without losing content.</p>
      </div>
      <div className="mt-3">
        <TemplateGallery value={template} onChange={onSelectTemplate} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-slate-600">
          <span className="font-bold text-slate-900">{selected.name}</span> — {selected.tagline}
          {selected.photoSlot && ' A round initials avatar appears until you upload a photo.'}
        </p>
        <Btn size="sm" variant="secondary" onClick={() => setShowSample(v => !v)} aria-expanded={showSample}>
          {showSample ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
          {showSample ? 'Hide full sample' : 'Preview full sample'}
        </Btn>
      </div>
      {showSample && <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-100 p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] leading-relaxed text-slate-600">
          <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-950">Demo data · Fictional</span>
          <span>This is the prebuilt structure for <strong className="text-slate-800">{selected.name}</strong> with every section filled in. Pick “Start fresh” or “Use this example” below and just replace the sample text with your own.</span>
        </div>
        <div className="mx-auto max-w-[760px]"><ResumeDocument resume={sampleResume} /></div>
      </div>}
    </section>

    <section aria-labelledby="start-heading">
      <h2 id="start-heading" className="text-lg font-bold text-slate-900">2. How would you like to start?</h2>
      <p className="mt-1 text-xs text-slate-500">Your chosen template, <span className="font-semibold text-slate-700">{selected.name}</span>, will be used either way.</p>

      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white"><FileText size={20} aria-hidden="true" /></span>
          <h3 className="mt-4 text-base font-bold text-slate-900">Start fresh</h3>
          <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">
            An empty resume with Summary, Work Experience, Education, and Skills ready to fill in. Add or remove sections anytime — we guide you through each one.
          </p>
          <div className="mt-5 border-t border-slate-100 pt-4">
            <Btn onClick={() => onBlank(template)} className="w-full">Start fresh resume <ArrowRight size={15} aria-hidden="true" /></Btn>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-300 bg-amber-50/40 p-6 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-600 text-white"><Sparkles size={20} aria-hidden="true" /></span>
            <div>
              <h3 className="text-base font-bold text-slate-900">Not sure what to write? Start from an example</h3>
              <span className="mt-0.5 inline-block rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-950">Fictional · Demo only</span>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-700">
            Each example uses invented names, companies, and achievements. Use it as a model, then replace every detail with your own.
          </p>
          <ul className="mt-4 space-y-3">
            {STARTERS.map(starter => <li key={starter.id} className="rounded-xl border border-amber-200/80 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900">{starter.name}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{starter.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {starter.highlights.map(h => <span key={h} className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">{h}</span>)}
                  </div>
                </div>
                <Btn size="sm" variant="secondary" onClick={() => onStarter(starter.id, template)}>
                  Use this example <ArrowRight size={13} aria-hidden="true" />
                </Btn>
              </div>
            </li>)}
          </ul>
        </div>
      </div>
    </section>

    <section aria-labelledby="upload-heading" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-700 text-white"><Upload size={20} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h2 id="upload-heading" className="text-base font-bold text-slate-900">3. Already have a resume? Upload it</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Upload your existing resume (PDF, Word .docx, TXT, Markdown, or a .json backup) and we’ll convert it into the <span className="font-semibold text-slate-800">{selected.name}</span> template — ready to edit and download.
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
              {aiReady
                ? <>AI import is on with model <span className="font-mono font-semibold text-slate-700">{aiSettings.model}</span>. JSON backups convert instantly without AI.</>
                : <>JSON backups convert instantly. PDF, Word, and text import uses AI — add your own API key in AI settings first.</>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileInputRef} type="file" className="hidden" aria-label="Upload existing resume file"
            accept=".pdf,.docx,.txt,.md,.markdown,.json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,application/json"
            onChange={e => { void handleFile(e.target.files?.[0]); }} />
          <Btn variant="secondary" disabled={importBusy} onClick={() => { setImportError(null); fileInputRef.current?.click(); }}>
            {importBusy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Upload size={15} aria-hidden="true" />}
            {importBusy ? 'Reading your resume…' : 'Upload resume'}
          </Btn>
          {!aiReady && <Btn size="sm" variant="ghost" onClick={onOpenAiSettings}><Sparkles size={14} aria-hidden="true" /> Set up AI</Btn>}
        </div>
      </div>
      {importBusy && <p role="status" className="mt-3 text-[11px] font-semibold text-slate-600">
        {aiReady ? 'AI is reading your file — this can take 10–30 seconds.' : 'Reading your file…'}
      </p>}
      {importError && <div role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-900">
        <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" /><span className="break-words">{importError}</span>
      </div>}
    </section>

    <p className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs leading-relaxed text-slate-600">
      <Info size={15} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
      <span><strong className="text-slate-800">Private by design:</strong> your resume is stored only in this browser. Nothing is sent to a server, and you can delete the draft at any time from the top bar.</span>
    </p>
  </div>;
}
