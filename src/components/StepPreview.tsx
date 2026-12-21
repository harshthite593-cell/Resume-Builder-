import { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, ListChecks, X } from 'lucide-react';
import type { AiRewrite } from '../ai/review';
import type { AiSettings } from '../ai/aiClient';
import { ResumePreview } from './ResumePreview';
import { createFictionalSampleResume } from '../resume/schema';
import { TEMPLATES } from '../resume/templates';
import { getGuidance } from '../resume/validation';
import type { Resume, SectionType, TemplateId } from '../resume/types';
import { AiReviewPanel } from './AiReviewPanel';
import { TemplateSwitcher } from './TemplatePicker';
import { Btn } from './ui';

export function StepPreview({ resume, onFix, onBack, onSelectTemplate, aiSettings, onApplyRewrite, onOpenAiSettings }: {
  resume: Resume;
  onFix: (target: SectionType | 'personal') => void;
  onBack: () => void;
  onSelectTemplate: (template: TemplateId) => void;
  aiSettings: AiSettings;
  onApplyRewrite: (rewrite: AiRewrite) => void;
  onOpenAiSettings: () => void;
}) {
  const guidance = getGuidance(resume);
  const passed = guidance.filter(g => g.passed).length;
  const allPassed = passed === guidance.length;
  const sampleResume = useMemo(() => createFictionalSampleResume(resume.template), [resume.template]);
  const templateName = TEMPLATES[resume.template]?.name ?? TEMPLATES.classic.name;
  const [showSample, setShowSample] = useState(false);
  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          <Eye size={13} aria-hidden="true" /> Step 3 · Preview &amp; Improve
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Preview your resume</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
          Choose from ATS-friendly single-column looks or modern two-column layouts with a photo area. Try them below — your content stays the same, only the design changes.
        </p>
      </div>
      <Btn variant="secondary" onClick={onBack}>Edit my details</Btn>
    </div>

    {resume.isFictionalSample && (
      <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-950">
        You are viewing fictional example data. Replace the details with your own in “Add Information” before downloading.
      </div>
    )}

    <div className="grid gap-6 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-bold text-slate-800">Template</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Click to preview a different look instantly.</p>
          <div className="mt-2.5"><TemplateSwitcher value={resume.template} onChange={onSelectTemplate} /></div>
          <Btn size="sm" variant="secondary" className="mt-3 w-full" onClick={() => setShowSample(true)}>
            <Eye size={14} aria-hidden="true" /> View full sample for {templateName}
          </Btn>
        </section>

        <section aria-labelledby="guidance-heading" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 id="guidance-heading" className="flex items-center gap-2 text-base font-bold text-slate-900">
              <ListChecks size={18} className="text-emerald-700" aria-hidden="true" /> Resume checklist
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">{passed}/{guidance.length} passed</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">Simple rule-based checks that work instantly — no AI required. Want deeper feedback? Use the AI review below.</p>
          {allPassed && <p className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-900">
            <CheckCircle2 size={15} aria-hidden="true" /> All checks passed — your resume is ready to download.
          </p>}
          <ul className="mt-4 space-y-2.5">
            {guidance.map(item => <li key={item.id}
              className={`rounded-xl border p-3 ${item.passed ? 'border-emerald-200 bg-emerald-50/40' : 'border-amber-200 bg-amber-50/40'}`}>
              <div className="flex items-start gap-2">
                {item.passed
                  ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden="true" />
                  : <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900">{item.label}</p>
                  {!item.passed && <>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.tip}</p>
                    <button type="button" onClick={() => onFix(item.target)}
                      className="mt-2 text-xs font-bold text-emerald-800 underline underline-offset-2 hover:text-emerald-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
                      Take me there
                    </button>
                  </>}
                </div>
              </div>
            </li>)}
          </ul>
        </section>

        <AiReviewPanel resume={resume} settings={aiSettings} onApplyRewrite={onApplyRewrite} onOpenSettings={onOpenAiSettings} />
      </div>

      <section aria-label="Resume preview" className="min-w-0 rounded-2xl border border-slate-200 bg-slate-100 p-3 sm:p-6">
        <div className="mx-auto max-w-[794px]">
          <ResumePreview resume={resume} />
        </div>
      </section>
    </div>

    {showSample && <div role="dialog" aria-modal="true" aria-label={`Full sample for ${templateName}`}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 p-3 sm:p-6">
      <div className="mx-auto max-w-[820px] rounded-2xl border border-slate-200 bg-slate-100 p-3 shadow-xl sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-800">
            <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-950">Demo data · Fictional</span>
            Full sample — {templateName}
          </p>
          <button type="button" onClick={() => setShowSample(false)} aria-label="Close sample preview"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
            <X size={14} aria-hidden="true" /> Close
          </button>
        </div>
        <div className="rounded-xl bg-white p-2 sm:p-4">
          <div className="mx-auto max-w-[794px]"><ResumePreview resume={sampleResume} /></div>
        </div>
      </div>
    </div>}
  </div>;
}
