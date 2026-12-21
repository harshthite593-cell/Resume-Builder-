import { Check } from 'lucide-react';
import { TEMPLATE_IDS, TEMPLATES } from '../resume/templates';
import type { TemplateId } from '../resume/types';
import { cn } from '../utils/cn';

/** Miniature paper mock-up that hints at each template's look without rendering real data. */
export function TemplateThumb({ id }: { id: TemplateId }) {
  const t = TEMPLATES[id];
  const centered = id === 'executive';
  const dense = id === 'compact';
  return <div aria-hidden="true" className="flex h-full w-full flex-col overflow-hidden rounded-md border border-slate-200 bg-white p-2.5 shadow-inner">
    <div className={cn('flex flex-col gap-1', centered && 'items-center')}>
      <div className="h-2 w-1/2 rounded-sm bg-slate-900" />
      <div className="h-1 w-2/3 rounded-sm bg-slate-300" />
    </div>
    <div className="mt-1.5 h-[2px] w-full" style={{ background: t.swatch }} />
    <div className={cn('mt-2 flex flex-1 flex-col', dense ? 'gap-1' : 'gap-2')}>
      {[0, 1, 2].map(i => <div key={i} className="flex flex-col gap-1">
        <div className="h-1.5 rounded-sm" style={{ width: i === 1 ? '34%' : '44%', background: t.swatch }} />
        <div className="h-1 w-full rounded-sm bg-slate-200" />
        <div className="h-1 rounded-sm bg-slate-200" style={{ width: '86%' }} />
        {!dense && <div className="h-1 rounded-sm bg-slate-200" style={{ width: '68%' }} />}
      </div>)}
    </div>
  </div>;
}

export function TemplateGallery({ value, onChange }: {
  value: TemplateId;
  onChange: (id: TemplateId) => void;
}) {
  return <div role="radiogroup" aria-label="Resume template" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {TEMPLATE_IDS.map(id => {
      const t = TEMPLATES[id];
      const selected = value === id;
      return <button key={id} type="button" role="radio" aria-checked={selected} onClick={() => onChange(id)}
        className={cn(
          'flex flex-col rounded-2xl border bg-white p-3 text-left transition-all',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2',
          selected ? 'border-emerald-600 shadow-md ring-2 ring-emerald-500/30' : 'border-slate-200 hover:border-slate-300 hover:shadow-sm',
        )}>
        <div className="h-36 w-full"><TemplateThumb id={id} /></div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-900">{t.name}</span>
          {selected && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white"><Check size={12} aria-hidden="true" /></span>}
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{t.tagline}</p>
        <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Best for: {t.bestFor}</p>
      </button>;
    })}
  </div>;
}

export function TemplateSwitcher({ value, onChange }: {
  value: TemplateId;
  onChange: (id: TemplateId) => void;
}) {
  return <div role="radiogroup" aria-label="Resume template" className="flex flex-wrap gap-1.5">
    {TEMPLATE_IDS.map(id => {
      const selected = value === id;
      return <button key={id} type="button" role="radio" aria-checked={selected} onClick={() => onChange(id)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600',
          selected ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
        )}>
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: TEMPLATES[id].swatch }} aria-hidden="true" />
        {TEMPLATES[id].name}
      </button>;
    })}
  </div>;
}
