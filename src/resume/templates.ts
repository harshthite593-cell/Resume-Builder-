import type { TemplateId } from './types';

export const TEMPLATE_IDS: TemplateId[] = [
  'classic', 'modern', 'executive', 'compact',
  'sidebar', 'split', 'photo', 'timeline',
];
export const DEFAULT_TEMPLATE: TemplateId = 'classic';

export type TemplateLayout = 'single' | 'sidebar' | 'two-column' | 'timeline';
export type TemplateFilter = 'all' | 'ats' | 'photo' | 'two-column';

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
  layout: TemplateLayout;
  /** Shows a circular initials avatar when no photo has been uploaded yet. */
  photoSlot: boolean;
  tags: string[];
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
    layout: 'single',
    photoSlot: false,
    tags: ['No photo', 'ATS-friendly'],
  },
  modern: {
    id: 'modern',
    name: 'Modern',
    tagline: 'Crisp sans-serif type with a calm green accent that makes each section heading stand out.',
    bestFor: 'Tech, business, and startup roles',
    swatch: '#047857',
    docFont: 'Calibri',
    docHeadingColor: '047857',
    layout: 'single',
    photoSlot: false,
    tags: ['No photo', 'ATS-friendly'],
  },
  executive: {
    id: 'executive',
    name: 'Executive Serif',
    tagline: 'Centered header and a refined double rule for a polished, senior look.',
    bestFor: 'Senior, management, and consulting roles',
    swatch: '#334155',
    docFont: 'Georgia',
    docHeadingColor: '1E293B',
    layout: 'single',
    photoSlot: false,
    tags: ['No photo', 'Centered'],
  },
  compact: {
    id: 'compact',
    name: 'Compact One-Page',
    tagline: 'Tighter spacing and smaller type so more of your experience fits on a single page.',
    bestFor: 'Students and freshers with lots to show',
    swatch: '#1d4ed8',
    docFont: 'Calibri',
    docHeadingColor: '1D4ED8',
    layout: 'single',
    photoSlot: false,
    tags: ['No photo', 'One page'],
  },
  sidebar: {
    id: 'sidebar',
    name: 'Navy Sidebar',
    tagline: 'Two-column layout with a deep navy side panel for your photo, contact details, skills, and languages.',
    bestFor: 'Design, marketing, operations, and modern roles',
    swatch: '#1e3a5f',
    docFont: 'Calibri',
    docHeadingColor: '1E3A5F',
    layout: 'sidebar',
    photoSlot: true,
    tags: ['With photo', '2 columns'],
  },
  split: {
    id: 'split',
    name: 'Teal Two-Column',
    tagline: 'Full-width header above a roomy main column and a soft tinted side column for skills and education.',
    bestFor: 'Business, analyst, and healthcare roles',
    swatch: '#0f766e',
    docFont: 'Calibri',
    docHeadingColor: '0F766E',
    layout: 'two-column',
    photoSlot: true,
    tags: ['With photo', '2 columns'],
  },
  photo: {
    id: 'photo',
    name: 'Violet Photo Header',
    tagline: 'Bold violet header band with a large round photo beside your name, followed by crisp single-column sections.',
    bestFor: 'Creative, customer-facing, and portfolio roles',
    swatch: '#6d28d9',
    docFont: 'Calibri',
    docHeadingColor: '5B21B6',
    layout: 'single',
    photoSlot: true,
    tags: ['With photo', 'Header band'],
  },
  timeline: {
    id: 'timeline',
    name: 'Bronze Timeline',
    tagline: 'Dates sit in their own left column beside each role, giving a clean scannable two-column rhythm.',
    bestFor: 'Experienced hires and career changers',
    swatch: '#b45309',
    docFont: 'Calibri',
    docHeadingColor: 'B45309',
    layout: 'timeline',
    photoSlot: false,
    tags: ['2 columns', 'Dates left'],
  },
};

export const TEMPLATE_FILTERS: { id: TemplateFilter; label: string }[] = [
  { id: 'all', label: 'All templates' },
  { id: 'ats', label: 'ATS · No photo' },
  { id: 'photo', label: 'With photo' },
  { id: 'two-column', label: 'Two-column' },
];

export function matchesTemplateFilter(id: TemplateId, filter: TemplateFilter): boolean {
  const t = TEMPLATES[id];
  if (filter === 'all') return true;
  if (filter === 'photo') return t.photoSlot;
  if (filter === 'two-column') return t.layout === 'sidebar' || t.layout === 'two-column' || t.layout === 'timeline';
  return t.layout === 'single' && !t.photoSlot;
}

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
