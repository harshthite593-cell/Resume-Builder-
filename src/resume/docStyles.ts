import type { CSSProperties } from 'react';
import type { TemplateId } from './types';
import type { TemplateLayout } from './templates';

export const SANS_FONT = 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const SERIF_FONT = 'Georgia, "Times New Roman", serif';

export interface SidebarStyle {
  background: string;
  text: string;
  muted: string;
  heading: string;
  headingBorder: string;
  width: string;
  padding: string;
  chipBackground: string;
  chipText: string;
  photoBorder: string;
}

export interface AsideStyle {
  background: string;
  border: string;
  padding: string;
  width: string;
  radius: number;
}

export interface BandStyle {
  background: string;
  nameColor: string;
  textColor: string;
  linkColor: string;
  padding: string;
  photoBorder: string;
  placeholderBackground: string;
}

export interface TimelineStyle {
  cols: string;
  dateColor: string;
  placeColor: string;
  lineColor: string;
}

export interface ChipStyle {
  background: string;
  text: string;
}

export interface DocStyle {
  layout: TemplateLayout;
  /** Render an initials avatar when the template is designed for a photo and none is uploaded. */
  photoSlot: boolean;
  fontFamily: string;
  sans: string;
  headerAlign: 'left' | 'center';
  headerBorder: string;
  headerPaddingBottom: number;
  headerMarginBottom: number;
  nameSize: number;
  nameWeight: number;
  nameSpacing: string;
  nameTransform: CSSProperties['textTransform'];
  nameColor: string;
  contactSize: number;
  contactColor: string;
  linkColor: string;
  headingFont: string;
  headingSize: number;
  headingSpacing: string;
  headingColor: string;
  headingBorder: string;
  headingBorderLeft?: string;
  headingPaddingLeft?: number;
  headingPaddingBottom: number;
  headingMarginBottom: number;
  bodySize: number;
  metaSize: number;
  entryHeadingSize: number;
  entryHeadingColor: string;
  metaColor: string;
  bodyColor: string;
  lineHeight: number;
  sectionGap: number;
  entryGap: number;
  padding: string;
  printPadding: string;
  contentPadding?: string;
  photoSize: number;
  sidebar?: SidebarStyle;
  aside?: AsideStyle;
  band?: BandStyle;
  timeline?: TimelineStyle;
  chip?: ChipStyle;
}

export const DOC_STYLES: Record<TemplateId, DocStyle> = {
  classic: {
    layout: 'single',
    photoSlot: false,
    fontFamily: SERIF_FONT,
    sans: SANS_FONT,
    headerAlign: 'left',
    headerBorder: '2px solid #0f172a',
    headerPaddingBottom: 12,
    headerMarginBottom: 18,
    nameSize: 23,
    nameWeight: 700,
    nameSpacing: '0.025em',
    nameTransform: 'uppercase',
    nameColor: '#0f172a',
    contactSize: 11,
    contactColor: '#334155',
    linkColor: '#334155',
    headingFont: SANS_FONT,
    headingSize: 12,
    headingSpacing: '0.1em',
    headingColor: '#0f172a',
    headingBorder: '1px solid #94a3b8',
    headingPaddingBottom: 4,
    headingMarginBottom: 8,
    bodySize: 11.5,
    metaSize: 11,
    entryHeadingSize: 12,
    entryHeadingColor: '#0f172a',
    metaColor: '#475569',
    bodyColor: '#1e293b',
    lineHeight: 1.45,
    sectionGap: 20,
    entryGap: 12,
    padding: '36px 40px',
    printPadding: '14mm 15mm',
    photoSize: 76,
  },
  modern: {
    layout: 'single',
    photoSlot: false,
    fontFamily: SANS_FONT,
    sans: SANS_FONT,
    headerAlign: 'left',
    headerBorder: '2px solid #047857',
    headerPaddingBottom: 12,
    headerMarginBottom: 18,
    nameSize: 26,
    nameWeight: 800,
    nameSpacing: '-0.015em',
    nameTransform: 'none',
    nameColor: '#0f172a',
    contactSize: 11,
    contactColor: '#475569',
    linkColor: '#047857',
    headingFont: SANS_FONT,
    headingSize: 11,
    headingSpacing: '0.12em',
    headingColor: '#047857',
    headingBorder: '1px solid #d1fae5',
    headingPaddingBottom: 4,
    headingMarginBottom: 8,
    bodySize: 11.5,
    metaSize: 11,
    entryHeadingSize: 12,
    entryHeadingColor: '#0f172a',
    metaColor: '#64748b',
    bodyColor: '#334155',
    lineHeight: 1.5,
    sectionGap: 20,
    entryGap: 12,
    padding: '36px 40px',
    printPadding: '14mm 15mm',
    photoSize: 76,
  },
  executive: {
    layout: 'single',
    photoSlot: false,
    fontFamily: SERIF_FONT,
    sans: SANS_FONT,
    headerAlign: 'center',
    headerBorder: '3px double #334155',
    headerPaddingBottom: 12,
    headerMarginBottom: 18,
    nameSize: 24,
    nameWeight: 700,
    nameSpacing: '0.14em',
    nameTransform: 'uppercase',
    nameColor: '#1e293b',
    contactSize: 11,
    contactColor: '#475569',
    linkColor: '#475569',
    headingFont: SERIF_FONT,
    headingSize: 11.5,
    headingSpacing: '0.18em',
    headingColor: '#1e293b',
    headingBorder: '1px solid #cbd5e1',
    headingPaddingBottom: 4,
    headingMarginBottom: 8,
    bodySize: 11.5,
    metaSize: 11,
    entryHeadingSize: 12,
    entryHeadingColor: '#1e293b',
    metaColor: '#64748b',
    bodyColor: '#334155',
    lineHeight: 1.5,
    sectionGap: 22,
    entryGap: 12,
    padding: '40px 44px',
    printPadding: '14mm 15mm',
    photoSize: 78,
  },
  compact: {
    layout: 'single',
    photoSlot: false,
    fontFamily: SANS_FONT,
    sans: SANS_FONT,
    headerAlign: 'left',
    headerBorder: '1px solid #cbd5e1',
    headerPaddingBottom: 8,
    headerMarginBottom: 14,
    nameSize: 20,
    nameWeight: 800,
    nameSpacing: '-0.01em',
    nameTransform: 'none',
    nameColor: '#0f172a',
    contactSize: 10,
    contactColor: '#475569',
    linkColor: '#1d4ed8',
    headingFont: SANS_FONT,
    headingSize: 10.5,
    headingSpacing: '0.08em',
    headingColor: '#1d4ed8',
    headingBorder: '1px solid #cbd5e1',
    headingPaddingBottom: 3,
    headingMarginBottom: 6,
    bodySize: 10.5,
    metaSize: 10,
    entryHeadingSize: 11,
    entryHeadingColor: '#0f172a',
    metaColor: '#64748b',
    bodyColor: '#334155',
    lineHeight: 1.4,
    sectionGap: 14,
    entryGap: 8,
    padding: '28px 32px',
    printPadding: '13mm 14mm',
    photoSize: 54,
  },
  sidebar: {
    layout: 'sidebar',
    photoSlot: true,
    fontFamily: SANS_FONT,
    sans: SANS_FONT,
    headerAlign: 'left',
    headerBorder: '3px solid #1e3a5f',
    headerPaddingBottom: 10,
    headerMarginBottom: 16,
    nameSize: 26,
    nameWeight: 800,
    nameSpacing: '-0.02em',
    nameTransform: 'none',
    nameColor: '#0f172a',
    contactSize: 10.5,
    contactColor: '#475569',
    linkColor: '#1e3a5f',
    headingFont: SANS_FONT,
    headingSize: 11,
    headingSpacing: '0.12em',
    headingColor: '#1e3a5f',
    headingBorder: '1px solid #cbd5e1',
    headingPaddingBottom: 4,
    headingMarginBottom: 8,
    bodySize: 11,
    metaSize: 10,
    entryHeadingSize: 11.5,
    entryHeadingColor: '#0f172a',
    metaColor: '#64748b',
    bodyColor: '#334155',
    lineHeight: 1.5,
    sectionGap: 16,
    entryGap: 10,
    padding: '0',
    printPadding: '0',
    photoSize: 92,
    sidebar: {
      background: '#1e3a5f',
      text: '#e2e8f0',
      muted: '#bfdbfe',
      heading: '#ffffff',
      headingBorder: '1px solid rgba(147, 197, 253, 0.45)',
      width: '32%',
      padding: '26px 20px',
      chipBackground: 'rgba(255, 255, 255, 0.14)',
      chipText: '#f8fafc',
      photoBorder: '3px solid rgba(255, 255, 255, 0.42)',
    },
  },
  split: {
    layout: 'two-column',
    photoSlot: true,
    fontFamily: SANS_FONT,
    sans: SANS_FONT,
    headerAlign: 'left',
    headerBorder: '2px solid #0f766e',
    headerPaddingBottom: 12,
    headerMarginBottom: 18,
    nameSize: 27,
    nameWeight: 800,
    nameSpacing: '-0.02em',
    nameTransform: 'none',
    nameColor: '#0f172a',
    contactSize: 10.5,
    contactColor: '#475569',
    linkColor: '#0f766e',
    headingFont: SANS_FONT,
    headingSize: 11.5,
    headingSpacing: '0.1em',
    headingColor: '#0f766e',
    headingBorder: '1px solid #99f6e4',
    headingPaddingBottom: 4,
    headingMarginBottom: 8,
    bodySize: 11,
    metaSize: 10,
    entryHeadingSize: 11.5,
    entryHeadingColor: '#0f172a',
    metaColor: '#64748b',
    bodyColor: '#334155',
    lineHeight: 1.5,
    sectionGap: 18,
    entryGap: 11,
    padding: '28px 30px',
    printPadding: '12mm 13mm',
    photoSize: 72,
    aside: {
      background: '#f0fdfa',
      border: '1px solid #ccfbf1',
      padding: '16px 16px',
      width: '34%',
      radius: 10,
    },
    chip: { background: '#ccfbf1', text: '#115e59' },
  },
  photo: {
    layout: 'single',
    photoSlot: true,
    fontFamily: SANS_FONT,
    sans: SANS_FONT,
    headerAlign: 'left',
    headerBorder: 'none',
    headerPaddingBottom: 0,
    headerMarginBottom: 0,
    nameSize: 27,
    nameWeight: 800,
    nameSpacing: '-0.02em',
    nameTransform: 'none',
    nameColor: '#ffffff',
    contactSize: 10.5,
    contactColor: '#ede9fe',
    linkColor: '#f5f3ff',
    headingFont: SANS_FONT,
    headingSize: 11.5,
    headingSpacing: '0.12em',
    headingColor: '#5b21b6',
    headingBorder: 'none',
    headingBorderLeft: '4px solid #7c3aed',
    headingPaddingLeft: 9,
    headingPaddingBottom: 0,
    headingMarginBottom: 8,
    bodySize: 11.5,
    metaSize: 10.5,
    entryHeadingSize: 12,
    entryHeadingColor: '#0f172a',
    metaColor: '#6b7280',
    bodyColor: '#374151',
    lineHeight: 1.5,
    sectionGap: 18,
    entryGap: 12,
    padding: '0',
    printPadding: '0',
    contentPadding: '24px 34px 32px',
    photoSize: 100,
    band: {
      background: '#6d28d9',
      nameColor: '#ffffff',
      textColor: '#ede9fe',
      linkColor: '#f5f3ff',
      padding: '28px 34px',
      photoBorder: '4px solid rgba(255, 255, 255, 0.4)',
      placeholderBackground: 'rgba(255, 255, 255, 0.2)',
    },
  },
  timeline: {
    layout: 'timeline',
    photoSlot: false,
    fontFamily: SANS_FONT,
    sans: SANS_FONT,
    headerAlign: 'left',
    headerBorder: '2px solid #b45309',
    headerPaddingBottom: 12,
    headerMarginBottom: 18,
    nameSize: 25,
    nameWeight: 800,
    nameSpacing: '-0.015em',
    nameTransform: 'none',
    nameColor: '#0f172a',
    contactSize: 10.5,
    contactColor: '#57534e',
    linkColor: '#b45309',
    headingFont: SANS_FONT,
    headingSize: 11.5,
    headingSpacing: '0.12em',
    headingColor: '#b45309',
    headingBorder: '1px solid #fde68a',
    headingPaddingBottom: 4,
    headingMarginBottom: 8,
    bodySize: 11.5,
    metaSize: 10.5,
    entryHeadingSize: 12,
    entryHeadingColor: '#1c1917',
    metaColor: '#78716c',
    bodyColor: '#44403c',
    lineHeight: 1.5,
    sectionGap: 20,
    entryGap: 14,
    padding: '34px 38px',
    printPadding: '14mm 15mm',
    photoSize: 64,
    timeline: {
      cols: '88px minmax(0, 1fr)',
      dateColor: '#b45309',
      placeColor: '#78716c',
      lineColor: '#fde68a',
    },
    chip: { background: '#fef3c7', text: '#92400e' },
  },
};
