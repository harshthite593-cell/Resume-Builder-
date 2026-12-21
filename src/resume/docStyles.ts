import type { CSSProperties } from 'react';
import type { TemplateId } from './types';

export const SANS_FONT = 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const SERIF_FONT = 'Georgia, "Times New Roman", serif';

export interface DocStyle {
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
  photoSize: number;
}

export const DOC_STYLES: Record<TemplateId, DocStyle> = {
  classic: {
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
    photoSize: 76,
  },
  modern: {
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
    photoSize: 76,
  },
  executive: {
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
    photoSize: 78,
  },
  compact: {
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
    photoSize: 54,
  },
};
