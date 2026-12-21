import { useState } from 'react';
import { AlertCircle, CheckCircle2, Lightbulb, Loader2, ShieldCheck, Sparkles, Tags, Target, Wand2 } from 'lucide-react';
import { chatCompletion, extractJson, isAiConfigured, type AiSettings } from '../ai/aiClient';
import { buildReviewMessages } from '../ai/prompts';
import {
  isRewriteApplied, isRewriteOutdated, sanitizeReview,
  type AiReview, type AiRewrite, type SuggestionPriority,
} from '../ai/review';
import { isSectionNonEmpty } from '../resume/validation';
import type { Resume } from '../resume/types';
import { cn } from '../utils/cn';
import { Btn } from './ui';

const PRIORITY_STYLE: Record<SuggestionPriority, string> = {
  high: 'border-red-200 bg-red-50 text-red-800',
  medium: 'border-amber-200 bg-amber-50 text-amber-800',
  low: 'border-slate-200 bg-slate-100 text-slate-700',
};

function scoreTone(score: number): { text: string; ring: string; label: string } {
  if (score >= 80) return { text: 'text-emerald-700', ring: 'border-emerald-400 bg-emerald-50', label: 'Strong' };
  if (score >= 60) return { text: 'text-amber-700', ring: 'border-amber-400 bg-amber-50', label: 'Good, room to grow' };
  return { text: 'text-red-700', ring: 'border-red-400 bg-red-50', label: 'Needs work' };
}

export function AiReviewPanel({ resume, settings, onApplyRewrite, onOpenSettings }: {
  resume: Resume;
  settings: AiSettings;
  onApplyRewrite: (rewrite: AiRewrite) => void;
  onOpenSettings: () => void;
}) {
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<AiReview | null>(null);
  const configured = isAiConfigured(settings);
  const hasContent = Boolean(resume.personal.fullName.trim() || resume.personal.email.trim() || resume.sections.some(isSectionNonEmpty));

  const analyze = async () => {
    if (!configured) {
      onOpenSettings();
      return;
    }
    if (!hasContent) {
      setError('Add your name and some resume details first, then run the AI review.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const reply = await chatCompletion({
        settings,
        messages: buildReviewMessages(resume, jobDescription),
        temperature: 0.3,
        maxTokens: 2600,
      });
      const parsed = extractJson(reply);
      const cleaned = sanitizeReview(parsed, resume);
      if (!cleaned) throw new Error('The AI reply did not contain a usable review. Please try again.');
      setReview(cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The AI review failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return <section aria-labelledby="ai-review-heading" className="rounded-2xl border border-violet-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><Sparkles size={18} aria-hidden="true" /></span>
        <div>
          <h2 id="ai-review-heading" className="text-base font-bold text-slate-900">AI resume review</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            Expert feedback, tailored keywords, and ready-to-use rewrites. Optional — powered by your own AI provider.
          </p>
        </div>
      </div>
      <span className={cn('rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
        configured ? 'border-violet-200 bg-violet-50 text-violet-800' : 'border-slate-200 bg-slate-50 text-slate-600')}>
        {configured ? `Model: ${settings.model}` : 'Not set up'}
      </span>
    </div>

    {!configured ? (
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-xs leading-relaxed text-slate-600">
          Add an API key from OpenAI, OpenRouter, Groq, or any OpenAI-compatible service to unlock AI analysis, rewriting, and resume import from PDF/Word. Your key stays in this browser.
        </p>
        <Btn size="sm" className="mt-3" onClick={onOpenSettings}><Sparkles size={14} aria-hidden="true" /> Set up AI</Btn>
      </div>
    ) : (
      <div className="mt-4 space-y-3">
        <div>
          <label htmlFor="ai-job-description" className="mb-1 block text-xs font-semibold text-slate-700">
            Job description <span className="font-normal text-slate-500">(optional — paste one to tailor the review)</span>
          </label>
          <textarea id="ai-job-description" rows={3} value={jobDescription}
            onChange={e => setJobDescription(e.target.value)}
            placeholder="Paste the job posting here to get keyword matching and role-specific advice…"
            className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-1" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn onClick={() => { void analyze(); }} disabled={loading}>
            {loading ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
            {loading ? 'Analyzing your resume…' : review ? 'Re-analyze my resume' : 'Analyze my resume'}
          </Btn>
          {review && !loading && <span className="text-[11px] text-slate-500">Review reflects your resume when you clicked Analyze.</span>}
        </div>
      </div>
    )}

    {error && <div role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs font-semibold text-red-900">
      <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span className="break-words">{error}</span>
    </div>}

    {review && <div className="mt-5 space-y-5">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className={cn('flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full border-2', scoreTone(review.score).ring)}>
          <span className={cn('text-xl font-extrabold leading-none', scoreTone(review.score).text)}>{review.score}</span>
          <span className="text-[9px] font-bold uppercase tracking-wide text-slate-500">/ 100</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className={cn('text-xs font-bold uppercase tracking-wide', scoreTone(review.score).text)}>{scoreTone(review.score).label}</p>
          {review.verdict && <p className="mt-1 text-sm leading-relaxed text-slate-700">{review.verdict}</p>}
        </div>
      </div>

      {review.strengths.length > 0 && <div>
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700"><CheckCircle2 size={14} className="text-emerald-700" aria-hidden="true" /> What is working well</h3>
        <ul className="mt-2 space-y-1.5">
          {review.strengths.map((item, i) => <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" aria-hidden="true" />
            <span>{item}</span>
          </li>)}
        </ul>
      </div>}

      {review.suggestions.length > 0 && <div>
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700"><Lightbulb size={14} className="text-amber-600" aria-hidden="true" /> Suggestions</h3>
        <ul className="mt-2 space-y-2">
          {review.suggestions.map(s => <li key={s.id} className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide', PRIORITY_STYLE[s.priority])}>{s.priority} priority</span>
              {s.section && <span className="text-[11px] font-semibold text-slate-500">{s.section}</span>}
            </div>
            <p className="mt-1.5 text-xs font-bold text-slate-900">{s.title}</p>
            {s.detail && <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{s.detail}</p>}
          </li>)}
        </ul>
      </div>}

      {review.rewrites.length > 0 && <div>
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700"><Wand2 size={14} className="text-violet-700" aria-hidden="true" /> Ready-to-use rewrites</h3>
        <p className="mt-1 text-[11px] text-slate-500">Apply a rewrite to update your resume instantly — you can undo it with Ctrl/Cmd+Z or the Undo button.</p>
        <ul className="mt-2 space-y-2.5">
          {review.rewrites.map(rw => {
            const applied = isRewriteApplied(resume, rw);
            const outdated = isRewriteOutdated(resume, rw);
            return <li key={rw.id} className={cn('rounded-xl border p-3', applied ? 'border-emerald-300 bg-emerald-50/50' : 'border-slate-200 bg-white')}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900">{rw.label}</p>
                {applied
                  ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"><CheckCircle2 size={11} aria-hidden="true" /> Applied</span>
                  : <button type="button" onClick={() => onApplyRewrite(rw)}
                    className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-800 hover:bg-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">
                    <Wand2 size={12} aria-hidden="true" /> Apply rewrite
                  </button>}
              </div>
              {rw.reason && <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{rw.reason}</p>}
              {outdated && <p className="mt-1.5 text-[11px] font-semibold text-amber-800">You edited this text after the review — applying will replace your current version.</p>}
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Before</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">{rw.original || '(empty)'}</p>
                </div>
                <div className="rounded-lg border border-violet-200 bg-violet-50/50 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-violet-700">After</p>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-900">{rw.improved}</p>
                </div>
              </div>
            </li>;
          })}
        </ul>
      </div>}

      {review.missingKeywords.length > 0 && <div>
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700"><Tags size={14} className="text-sky-700" aria-hidden="true" /> Keywords to consider adding</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {review.missingKeywords.map((kw, i) => <span key={i} className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-900">{kw}</span>)}
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500">Only add skills you genuinely have — and use the exact wording from the job post where it is truthful.</p>
      </div>}

      {review.atsNotes.length > 0 && <div>
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700"><ShieldCheck size={14} className="text-emerald-700" aria-hidden="true" /> ATS &amp; formatting notes</h3>
        <ul className="mt-2 space-y-1.5">
          {review.atsNotes.map((note, i) => <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-700">
            <Target size={12} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{note}</span>
          </li>)}
        </ul>
      </div>}

      <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
        AI can make mistakes. Check every rewrite for accuracy (especially placeholders like [X%]) before downloading.
      </p>
    </div>}
  </section>;
}
