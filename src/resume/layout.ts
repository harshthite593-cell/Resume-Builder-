import type { Section, SectionType } from './types';

export const SIDEBAR_SECTION_TYPES: SectionType[] = ['skills', 'languages', 'certifications'];
export const SPLIT_ASIDE_SECTION_TYPES: SectionType[] = ['skills', 'education', 'certifications', 'languages'];
export const TIMELINE_SECTION_TYPES: SectionType[] = ['experience', 'education', 'volunteering'];

export function splitSections(sections: Section[], asideTypes: SectionType[]): { main: Section[]; aside: Section[] } {
  const main: Section[] = [];
  const aside: Section[] = [];
  sections.forEach(section => (asideTypes.includes(section.type) ? aside : main).push(section));
  return { main, aside };
}

/** Initials for the avatar placeholder shown by photo-based templates. */
export function nameInitials(name: string): string {
  const words = name
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return 'YN';
  const first = Array.from(words[0])[0] ?? '';
  const last = words.length > 1 ? Array.from(words[words.length - 1])[0] ?? '' : '';
  return `${first}${last}`.toUpperCase() || 'YN';
}

export function formatDateRange(start: string, end: string, current?: boolean): string {
  return [start.trim(), current ? 'Present' : end.trim()].filter(Boolean).join(' – ');
}
