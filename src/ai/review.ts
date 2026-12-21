import { setSummaryBody, updateBullet, updateItem } from '../resume/state';
import type { Resume, Section } from '../resume/types';

export type RewriteKind = 'summary' | 'bullet' | 'projectDescription';
export type SuggestionPriority = 'high' | 'medium' | 'low';

export interface AiSuggestion {
  id: string;
  priority: SuggestionPriority;
  title: string;
  detail: string;
  section: string;
}

export interface AiRewrite {
  id: string;
  kind: RewriteKind;
  sectionId: string;
  itemId?: string;
  bulletId?: string;
  label: string;
  original: string;
  improved: string;
  reason: string;
}

export interface AiReview {
  score: number;
  verdict: string;
  strengths: string[];
  suggestions: AiSuggestion[];
  rewrites: AiRewrite[];
  missingKeywords: string[];
  atsNotes: string[];
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function text(value: unknown, maxLength: number): string {
  if (typeof value === 'string') return value.trim().slice(0, maxLength);
  if (typeof value === 'number') return String(value).slice(0, maxLength);
  return '';
}

function stringList(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.map(v => text(v, maxLength)).filter(Boolean).slice(0, maxItems);
}

function normalizePriority(value: unknown): SuggestionPriority {
  const v = typeof value === 'string' ? value.toLowerCase() : '';
  return v === 'high' || v === 'critical' || v === 'urgent' ? 'high'
    : v === 'low' || v === 'minor' ? 'low'
      : 'medium';
}

function normalizeKind(value: unknown): RewriteKind | null {
  const v = typeof value === 'string' ? value.toLowerCase().replace(/[\s_-]/g, '') : '';
  if (v === 'summary') return 'summary';
  if (v === 'bullet' || v === 'experiencebullet') return 'bullet';
  if (v === 'projectdescription' || v === 'project') return 'projectDescription';
  return null;
}

function findSummary(resume: Resume, sectionId: string): Extract<Section, { type: 'summary' }> | undefined {
  const byId = resume.sections.find(s => s.id === sectionId && s.type === 'summary');
  if (byId && byId.type === 'summary') return byId;
  const first = resume.sections.find(s => s.type === 'summary');
  return first && first.type === 'summary' ? first : undefined;
}

export function getRewriteCurrentText(resume: Resume, rewrite: AiRewrite): string | null {
  if (rewrite.kind === 'summary') {
    return findSummary(resume, rewrite.sectionId)?.body ?? null;
  }
  if (rewrite.kind === 'bullet' && rewrite.itemId && rewrite.bulletId) {
    const section = resume.sections.find(s => s.id === rewrite.sectionId);
    if (!section || section.type !== 'experience') return null;
    const item = section.items.find(i => i.id === rewrite.itemId);
    if (!item) return null;
    return item.bullets.find(b => b.id === rewrite.bulletId)?.text ?? null;
  }
  if (rewrite.kind === 'projectDescription' && rewrite.itemId) {
    const section = resume.sections.find(s => s.id === rewrite.sectionId);
    if (!section || section.type !== 'projects') return null;
    const item = section.items.find(i => i.id === rewrite.itemId);
    return item ? item.description : null;
  }
  return null;
}

export function isRewriteApplied(resume: Resume, rewrite: AiRewrite): boolean {
  const current = getRewriteCurrentText(resume, rewrite);
  return current !== null && current.trim() === rewrite.improved.trim();
}

/** True when the user edited the target text after the review was generated. */
export function isRewriteOutdated(resume: Resume, rewrite: AiRewrite): boolean {
  const current = getRewriteCurrentText(resume, rewrite);
  if (current === null) return true;
  const trimmed = current.trim();
  return trimmed !== rewrite.original.trim() && trimmed !== rewrite.improved.trim();
}

export function applyRewrite(resume: Resume, rewrite: AiRewrite): Resume {
  if (rewrite.kind === 'summary') return setSummaryBody(resume, rewrite.sectionId, rewrite.improved);
  if (rewrite.kind === 'bullet' && rewrite.itemId && rewrite.bulletId) {
    return updateBullet(resume, rewrite.sectionId, rewrite.itemId, rewrite.bulletId, rewrite.improved);
  }
  if (rewrite.kind === 'projectDescription' && rewrite.itemId) {
    return updateItem(resume, rewrite.sectionId, rewrite.itemId, { description: rewrite.improved });
  }
  return resume;
}

/** Validates untrusted AI JSON against the current resume and keeps only rewrites that still apply. */
export function sanitizeReview(raw: unknown, resume: Resume): AiReview | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const data = record(raw);
  const rawScore = typeof data.score === 'number' ? data.score : Number(data.score);
  const score = Number.isFinite(rawScore) ? Math.min(100, Math.max(0, Math.round(rawScore))) : 0;
  const verdict = text(data.verdict ?? data.summary, 320);

  const strengths = stringList(data.strengths, 6, 260);

  const rawSuggestions = Array.isArray(data.suggestions) ? data.suggestions : [];
  const suggestions: AiSuggestion[] = rawSuggestions.map((s, i) => {
    const item = record(s);
    const title = text(item.title, 140);
    const detail = text(item.detail ?? item.description ?? item.advice, 500);
    if (!title && !detail) return null;
    return {
      id: `sug-${i}`,
      priority: normalizePriority(item.priority),
      title: title || 'Suggestion',
      detail,
      section: text(item.section, 80),
    };
  }).filter((s): s is AiSuggestion => s !== null).slice(0, 8);

  const rewrites: AiRewrite[] = [];
  const rawRewrites = Array.isArray(data.rewrites) ? data.rewrites : [];
  for (const entry of rawRewrites) {
    if (rewrites.length >= 8) break;
    const item = record(entry);
    const kind = normalizeKind(item.kind ?? item.type ?? item.target);
    const improved = text(item.improved ?? item.rewrite ?? item.text ?? item.suggestion, 1200);
    if (!kind || !improved) continue;
    const reason = text(item.reason ?? item.why, 300);
    const sectionId = text(item.sectionId, 120);
    const itemId = text(item.itemId, 120);
    const bulletId = text(item.bulletId, 120);

    if (kind === 'summary') {
      const section = findSummary(resume, sectionId);
      if (!section) continue;
      const original = section.body;
      if (original.trim() === improved) continue;
      rewrites.push({ id: `rw-${rewrites.length}`, kind, sectionId: section.id, label: 'Professional summary', original, improved, reason });
      continue;
    }

    if (kind === 'bullet') {
      const section = resume.sections.find(s => s.id === sectionId);
      if (!section || section.type !== 'experience') continue;
      const expItem = section.items.find(i => i.id === itemId);
      if (!expItem) continue;
      const bullet = expItem.bullets.find(b => b.id === bulletId);
      if (!bullet || bullet.text.trim() === improved) continue;
      const role = [expItem.title.trim(), expItem.company.trim()].filter(Boolean).join(' at ') || 'Experience';
      rewrites.push({
        id: `rw-${rewrites.length}`, kind, sectionId: section.id, itemId: expItem.id, bulletId: bullet.id,
        label: `${role} · achievement`, original: bullet.text, improved, reason,
      });
      continue;
    }

    const section = resume.sections.find(s => s.id === sectionId);
    if (!section || section.type !== 'projects') continue;
    const project = section.items.find(i => i.id === itemId);
    if (!project || project.description.trim() === improved) continue;
    rewrites.push({
      id: `rw-${rewrites.length}`, kind, sectionId: section.id, itemId: project.id,
      label: project.name.trim() || 'Project description', original: project.description, improved, reason,
    });
  }

  const missingKeywords = stringList(data.missingKeywords ?? data.keywords, 15, 60);
  const atsNotes = stringList(data.atsNotes ?? data.ats, 6, 260);

  if (!verdict && !strengths.length && !suggestions.length && !rewrites.length && !missingKeywords.length && !atsNotes.length) {
    return null;
  }
  return { score, verdict, strengths, suggestions, rewrites, missingKeywords, atsNotes };
}
