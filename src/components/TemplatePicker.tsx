import { useState } from 'react';
import { Check } from 'lucide-react';
import { DOC_STYLES } from '../resume/docStyles';
import {
  TEMPLATE_FILTERS, TEMPLATE_IDS, TEMPLATES, matchesTemplateFilter, type TemplateFilter,
} from '../resume/templates';
import type { TemplateId } from '../resume/types';
import { cn } from '../utils/cn';

/** Miniature paper mock-up that mirrors each template's real layout without rendering data. */
export function TemplateThumb({ id }: { id: TemplateId }) {
  const t = TEMPLATES[id];
  const s = DOC_STYLES[id];
  const sb = s.sidebar;
  const band = s.band;
  const aside = s.aside;
  const tl = s.timeline;
  const shell = 'pointer-events-none flex h-full w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-inner';

  if (s.layout === 'sidebar' && sb) {
    return <div aria-hidden="true" className={shell}>
      <div className="flex w-[34%] flex-col items-center gap-1.5 p-2" style={{ background: sb.background }}>
        <div className="h-7 w-7 rounded-full border-2" style={{ borderColor: 'rgba(255,255,255,.5)', background: 'rgba(255,255,255,.2)' }} />
        {[0, 1, 2].map(i => <div key={i} className="flex w-full flex-col gap-1">
          <div className="h-1 w-1/2 rounded-sm" style={{ background: 'rgba(255,255,255,.75)' }} />
          <div className="h-1 w-full rounded-sm" style={{ background: 'rgba(255,255,255,.3)' }} />
          {i === 0 && <div className="flex flex-wrap gap-0.5">{[0, 1, 2, 3].map(j => <span key={j} className="h-1.5 w-4 rounded-full" style={{ background: 'rgba(255,255,255,.35)' }} />)}</div>}
          {i === 0 && <div className="h-1 w-5/6 rounded-sm" style={{ background: 'rgba(255,255,255,.3)' }} />}
        </div>)}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-2">
        <div>
          <div className="h-2 w-2/3 rounded-sm bg-slate-900" />
          <div className="mt-1 h-1 w-1/2 rounded-sm bg-slate-300" />
        </div>
        <div className="h-[2px] w-full rounded-sm" style={{ background: t.swatch }} />
        {[0, 1, 2].map(i => <div key={i} className="flex flex-col gap-1">
          <div className="h-1.5 w-1/3 rounded-sm" style={{ background: t.swatch }} />
          <div className="h-1 w-full rounded-sm bg-slate-200" />
          <div className="h-1 w-5/6 rounded-sm bg-slate-200" />
        </div>)}
      </div>
    </div>;
  }

  if (band) {
    return <div aria-hidden="true" className={cn(shell, 'flex-col')}>
      <div className="flex items-center justify-between gap-2 p-2.5" style={{ background: band.background }}>
        <div className="flex-1 space-y-1">
          <div className="h-2 w-2/3 rounded-sm bg-white" />
          <div className="h-1 w-1/2 rounded-sm" style={{ background: 'rgba(255,255,255,.55)' }} />
        </div>
        <div className="h-8 w-8 rounded-full border-2" style={{ borderColor: 'rgba(255,255,255,.55)', background: 'rgba(255,255,255,.25)' }} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-2.5">
        {[0, 1, 2].map(i => <div key={i} className="flex flex-col gap-1">
          <div className="flex items-center gap-1">
            <div className="h-2 w-[3px] rounded-sm" style={{ background: s.headingColor }} />
            <div className="h-1.5 w-1/3 rounded-sm" style={{ background: s.headingColor }} />
          </div>
          <div className="h-1 w-full rounded-sm bg-slate-200" />
          {i !== 2 && <div className="h-1 w-5/6 rounded-sm bg-slate-200" />}
        </div>)}
      </div>
    </div>;
  }

  if (s.layout === 'two-column' && aside) {
    return <div aria-hidden="true" className={cn(shell, 'flex-col p-2.5')}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1 space-y-1">
          <div className="h-2 w-1/2 rounded-sm bg-slate-900" />
          <div className="h-1 w-2/3 rounded-sm bg-slate-300" />
        </div>
        <div className="h-5 w-5 rounded-md" style={{ background: s.chip?.background ?? '#ccfbf1' }} />
      </div>
      <div className="mt-1.5 h-[2px] w-full" style={{ background: t.swatch }} />
      <div className="mt-2 flex flex-1 gap-2">
        <div className="flex flex-1 flex-col gap-1.5">
          {[0, 1, 2].map(i => <div key={i} className="flex flex-col gap-1">
            <div className="h-1.5 w-1/2 rounded-sm" style={{ background: t.swatch }} />
            <div className="h-1 w-full rounded-sm bg-slate-200" />
            <div className="h-1 w-4/5 rounded-sm bg-slate-200" />
          </div>)}
        </div>
        <div className="flex w-[36%] flex-col gap-1.5 rounded p-1.5" style={{ background: aside.background, border: `1px solid ${aside.border}` }}>
          {[0, 1].map(i => <div key={i} className="flex flex-col gap-1">
            <div className="h-1.5 w-2/3 rounded-sm" style={{ background: t.swatch }} />
            <div className="flex flex-wrap gap-0.5">{[0, 1, 2].map(j => <span key={j} className="h-1.5 w-4 rounded-full" style={{ background: s.chip?.background ?? '#ccfbf1' }} />)}</div>
            {i === 1 && <div className="h-1 w-full rounded-sm bg-slate-200" />}
          </div>)}
        </div>
      </div>
    </div>;
  }

  if (s.layout === 'timeline' && tl) {
    return <div aria-hidden="true" className={cn(shell, 'flex-col p-2.5')}>
      <div className="space-y-1">
        <div className="h-2 w-1/2 rounded-sm bg-slate-900" />
        <div className="h-1 w-2/3 rounded-sm bg-slate-300" />
      </div>
      <div className="mt-1.5 h-[2px] w-full" style={{ background: t.swatch }} />
      <div className="mt-2 flex flex-1 flex-col gap-2">
        {[0, 1, 2].map(i => <div key={i} className="flex gap-2">
          <div className="w-1/4 space-y-1 pt-0.5">
            <div className="h-1.5 w-full rounded-sm" style={{ background: tl.dateColor }} />
            <div className="h-1 w-2/3 rounded-sm bg-slate-300" />
          </div>
          <div className="flex flex-1 flex-col gap-1 border-l-2 pl-1.5" style={{ borderColor: tl.lineColor }}>
            <div className="h-1.5 w-1/2 rounded-sm bg-slate-800" />
            <div className="h-1 w-full rounded-sm bg-slate-200" />
            {i < 2 && <div className="h-1 w-4/5 rounded-sm bg-slate-200" />}
          </div>
        </div>)}
      </div>
    </div>;
  }

  const centered = s.headerAlign === 'center';
  const dense = id === 'compact';
  return <div aria-hidden="true" className={cn(shell, 'flex-col p-2.5')}>
    <div className={cn('flex flex-col gap-1', centered && 'items-center')}>
      <div className="h-2 w-1/2 rounded-sm bg-slate-900" />
      <div className="h-1 w-2/3 rounded-sm bg-slate-300" />
    </div>
    <div className="mt-1.5 w-full" style={{ height: dense ? 1 : 2, background: t.swatch }} />
    <div className={cn('mt-2 flex flex-1 flex-col', dense ? 'gap-1' : 'gap-2')}>
      {[0, 1, 2].map(i => <div key={i} className="flex flex-col gap-1">
        <div className="h-1.5 rounded-sm" style={{ width: i === 1 ? '34%' : '44%', background: t.swatch }} />
        <div className="h-1 w-full rounded-sm bg-slate-200" />
        <div className="h-1 w-5/6 rounded-sm bg-slate-200" />
        {!dense && i < 2 && <div className="h-1 w-2/3 rounded-sm bg-slate-200" />}
      </div>)}
    </div>
  </div>;
}

function tagTone(tag: string): string {
  if (tag.startsWith('With photo')) return 'bg-violet-100 text-violet-800';
  if (tag.startsWith('2 column')) return 'bg-sky-100 text-sky-800';
  if (tag === 'No photo') return 'bg-slate-100 text-slate-700';
  return 'bg-emerald-50 text-emerald-800';
}

export function TemplateGallery({ value, onChange }: {
  value: TemplateId;
  onChange: (id: TemplateId) => void;
}) {
  const [filter, setFilter] = useState<TemplateFilter>('all');
  const ids = TEMPLATE_IDS.filter(id => matchesTemplateFilter(id, filter));

  return <div>
    <div role="group" aria-label="Filter templates" className="flex flex-wrap gap-1.5">
      {TEMPLATE_FILTERS.map(f => {
        const active = filter === f.id;
        const count = TEMPLATE_IDS.filter(id => matchesTemplateFilter(id, f.id)).length;
        return <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={active}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600',
            active ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
          )}>
          {f.label}
          <span className={cn('rounded-full px-1.5 text-[10px] font-bold', active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500')}>{count}</span>
        </button>;
      })}
    </div>

    <div role="radiogroup" aria-label="Resume template" className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {ids.map(id => {
        const t = TEMPLATES[id];
        const selected = value === id;
        return <button key={id} type="button" role="radio" aria-checked={selected} onClick={() => onChange(id)}
          className={cn(
            'flex flex-col rounded-2xl border bg-white p-3 text-left transition-all',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2',
            selected ? 'border-emerald-600 shadow-md ring-2 ring-emerald-500/30' : 'border-slate-200 hover:border-slate-300 hover:shadow-sm',
          )}>
          <div className="h-40 w-full"><TemplateThumb id={id} /></div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-900">{t.name}</span>
            {selected && <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white"><Check size={12} aria-hidden="true" /></span>}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {t.tags.map(tag => <span key={tag} className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold', tagTone(tag))}>{tag}</span>)}
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">{t.tagline}</p>
          <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Best for: {t.bestFor}</p>
        </button>;
      })}
    </div>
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
