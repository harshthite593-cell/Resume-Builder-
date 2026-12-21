import type { TemplateId } from './types';

export const TEMPLATE_IDS: TemplateId[] = ['classic', 'modern', 'executive', 'compact'];
export const DEFAULT_TEMPLATE: TemplateId = 'classic';

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  tagline: string;
  bestFor: string;
  /** Accent color used in pickers, thumbnails, and Word headings. */
  swatch: string;
  /** Font family name for Word export. */
  docFont: string;
  /** Hex color (no #) for Word section headings. */
  docHeadingColor: string;
}

export const TEMPLATES: Record<TemplateId, TemplateMeta> = {
  classic: {
    id: 'classic',
    name: 'ATS Classic',
    tagline: 'Clean black-and-white serif layout that applicant tracking systems read perfectly.',
    bestFor: 'Most roles and traditional industries',
    swatch: '#0f172a',
    docFont: 'Georgia',
    docHeadingColor: '0F172A',
  },
  modern: {
    id: 'modern',
    name: 'Modern',
    tagline: 'Crisp sans-serif type with a calm green accent that makes each section heading stand out.',
    bestFor: 'Tech, business, and startup roles',
    swatch: '#047857',
    docFont: 'Calibri',
    docHeadingColor: '047857',
  },
  executive: {
    id: 'executive',
    name: 'Executive Serif',
    tagline: 'Centered header and a refined double rule for a polished, senior look.',
    bestFor: 'Senior, management, and consulting roles',
    swatch: '#334155',
    docFont: 'Georgia',
    docHeadingColor: '1E293B',
  },
  compact: {
    id: 'compact',
    name: 'Compact One-Page',
    tagline: 'Tighter spacing and smaller type so more of your experience fits on a single page.',
    bestFor: 'Students and freshers with lots to show',
    swatch: '#1d4ed8',
    docFont: 'Calibri',
    docHeadingColor: '1D4ED8',
  },
};

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === 'string' && (TEMPLATE_IDS as string[]).includes(value);
}

export function getTemplateMeta(id: unknown): TemplateMeta {
  return isTemplateId(id) ? TEMPLATES[id] : TEMPLATES[DEFAULT_TEMPLATE];
}

export type StarterId = 'student' | 'professional';

export interface StarterMeta {
  id: StarterId;
  name: string;
  description: string;
  highlights: string[];
}

/** Fictional example resumes first-time users can explore and adapt. */
export const STARTERS: StarterMeta[] = [
  {
    id: 'student',
    name: 'Student / First Job',
    description: 'A fictional final-year student example with education first, plus projects, skills, and a part-time role.',
    highlights: ['Education first', 'Projects & skills highlighted'],
  },
  {
    id: 'professional',
    name: 'Early-Career Professional',
    description: 'A fictional working professional example that demonstrates every section type, from experience to volunteering.',
    highlights: ['Experience first', 'Shows all section types'],
  },
];
