import type { Resume, Section, SectionType } from './types';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

/** Parses URLs locally only — never fetches anything. */
export function isValidUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(candidate);
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.');
  } catch {
    return false;
  }
}

/** Compares YYYY or YYYY-MM dates; returns null for free-text dates so we don't nag. */
export function compareSimpleDates(start: string, end: string): number | null {
  const parse = (value: string): number | null => {
    const trimmed = value.trim();
    if (/^\d{4}$/.test(trimmed)) return Number(trimmed) * 100;
    const match = /^(\d{4})-(\d{2})$/.exec(trimmed);
    if (match) {
      const month = Number(match[2]);
      return month >= 1 && month <= 12 ? Number(match[1]) * 100 + month : null;
    }
    return null;
  };
  const a = parse(start), b = parse(end);
  if (a === null || b === null) return null;
  return a - b;
}

export function isSectionNonEmpty(section: Section): boolean {
  if (section.type === 'summary') return section.body.trim().length > 0;
  return section.items.some(item => {
    if ('name' in item && item.name.trim()) return true;
    if ('title' in item && item.title.trim()) return true;
    if ('company' in item && item.company.trim()) return true;
    if ('institution' in item && item.institution.trim()) return true;
    if ('organization' in item && item.organization.trim()) return true;
    if ('issuer' in item && item.issuer.trim()) return true;
    if ('description' in item && item.description.trim()) return true;
    if ('bullets' in item && item.bullets.some(b => b.text.trim())) return true;
    if ('technologies' in item && item.technologies.some(t => t.trim())) return true;
    return Boolean('startDate' in item && item.startDate.trim());
  });
}

export function hasQuantifiedBullet(resume: Resume): boolean {
  return resume.sections.some(s =>
    s.type === 'experience' &&
    s.items.some(e => e.bullets.some(b => /\d|%/.test(b.text))),
  );
}

export function countFilledSkills(resume: Resume): number {
  const section = resume.sections.find(s => s.type === 'skills');
  if (!section || section.type !== 'skills') return 0;
  return section.items.filter(i => i.name.trim()).length;
}

export interface GuidanceItem {
  id: string;
  label: string;
  passed: boolean;
  tip: string;
  target: SectionType | 'personal';
}

/** Plain, deterministic guidance. No AI, no network calls. */
export function getGuidance(resume: Resume): GuidanceItem[] {
  const p = resume.personal;
  const summary = resume.sections.find(s => s.type === 'summary');
  const summaryLength = summary?.type === 'summary' ? summary.body.trim().length : 0;
  const experience = resume.sections.find(s => s.type === 'experience');
  const education = resume.sections.find(s => s.type === 'education');
  const hasExperience = Boolean(
    experience?.type === 'experience' &&
    experience.items.some(e => e.title.trim() && e.company.trim()),
  );
  const eduComplete = Boolean(
    education?.type === 'education' &&
    education.items.some(e => e.institution.trim() && e.degree.trim() && e.field.trim()),
  );
  const datesValid = resume.sections.every(s => {
    if (s.type === 'summary' || s.items.length === 0 || !('startDate' in s.items[0])) return true;
    return s.items.every(item =>
      'startDate' in item && 'endDate' in item && !('current' in item && item.current)
        ? compareSimpleDates(item.startDate, item.endDate) !== 1
        : true,
    );
  });
  const linksValid = p.links.some(l => isValidUrl(l.url));
  const contentSections = resume.sections.filter(isSectionNonEmpty).length;

  return [
    {
      id: 'contact',
      label: 'Basic contact details',
      passed: Boolean(p.fullName.trim() && p.email.trim() && p.phone.trim() && p.city.trim() && p.country.trim()),
      tip: 'Add your name, email, phone, city, and country so recruiters can reach you.',
      target: 'personal',
    },
    {
      id: 'email',
      label: 'Valid email format',
      passed: isValidEmail(p.email),
      tip: 'Use a standard email format such as name@example.com.',
      target: 'personal',
    },
    {
      id: 'summary',
      label: 'Focused summary (40–320 characters)',
      passed: summaryLength >= 40 && summaryLength <= 320,
      tip: 'Write 2–3 sentences (40–320 characters) describing your experience and target role.',
      target: 'summary',
    },
    {
      id: 'experience',
      label: 'At least one complete role',
      passed: hasExperience,
      tip: 'Add a job title and company under Work Experience.',
      target: 'experience',
    },
    {
      id: 'metrics',
      label: 'Quantified achievement bullet',
      passed: hasQuantifiedBullet(resume),
      tip: 'Include a number or percentage in at least one bullet, e.g. "Cut reporting time by 4 hours/week".',
      target: 'experience',
    },
    {
      id: 'education',
      label: 'Complete education entry',
      passed: eduComplete,
      tip: 'Fill in institution, degree, and field of study.',
      target: 'education',
    },
    {
      id: 'skills',
      label: '5 or more skills / tools',
      passed: countFilledSkills(resume) >= 5,
      tip: 'List at least 5 concrete skills or tools relevant to your target role.',
      target: 'skills',
    },
    {
      id: 'links',
      label: 'Professional link',
      passed: linksValid,
      tip: 'Add a LinkedIn, GitHub, or portfolio link starting with https:// or a domain name.',
      target: 'personal',
    },
    {
      id: 'dates',
      label: 'Chronological dates',
      passed: datesValid,
      tip: 'Check start and end dates: the start date should not be after the end date.',
      target: 'experience',
    },
    {
      id: 'content',
      label: 'At least 2 populated sections',
      passed: contentSections >= 2,
      tip: 'A strong resume usually includes experience, education, and skills.',
      target: 'experience',
    },
  ];
}

/** Errors that must be resolved before exporting a TXT file. */
export function validateForDownload(resume: Resume): string[] {
  const errors: string[] = [];
  const p = resume.personal;
  if (!p.fullName.trim()) errors.push('Enter your full name in Add Information.');
  if (!p.email.trim()) errors.push('Enter your email address in Add Information.');
  else if (!isValidEmail(p.email)) errors.push('Fix your email address format (for example, name@example.com).');

  if (resume.sections.filter(isSectionNonEmpty).length === 0) {
    errors.push('Add at least one populated section before downloading.');
  }

  const badDateSummary = resume.sections.some(s =>
    s.type !== 'summary' && s.items.some(item =>
      'startDate' in item && 'endDate' in item &&
      !('current' in item && item.current) &&
      compareSimpleDates(item.startDate, item.endDate) === 1,
    ),
  );
  if (badDateSummary) {
    errors.push('Fix date ranges where the start date is after the end date.');
  }
  return errors;
}
