import {
  PROFICIENCY_LEVELS, SECTION_META, SECTION_TYPES, createBlankPersonal, createId,
  validateResume,
} from './schema';
import type {
  CertificationItem, EducationItem, ExperienceItem, LanguageItem, Proficiency, ProjectItem,
  Resume, Section, SectionType, SkillItem, TemplateId, VolunteeringItem, AwardItem,
} from './types';
import { DEFAULT_TEMPLATE } from './templates';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const str = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';

const firstStr = (record: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const value = str(record[key]);
    if (value) return value;
  }
  return '';
};

function isCurrentRole(record: Record<string, unknown>): boolean {
  if (record.current === true) return true;
  const end = str(record.endDate ?? record.end ?? record.to).toLowerCase();
  return end === 'present' || end === 'current' || end === 'now' || end === 'ongoing';
}

function strList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(v => str(v)).filter(Boolean);
  if (typeof value === 'string') return value.split(/[,\n]/).map(v => v.trim()).filter(Boolean);
  return [];
}

function coerceBullets(value: unknown): string[] {
  const clean = (text: string) => text.replace(/^[-•*–]\s*/, '').trim();
  if (typeof value === 'string') return value.split(/\r?\n/).map(clean).filter(Boolean);
  if (!Array.isArray(value)) return [];
  return value.flatMap(entry => {
    if (typeof entry === 'string') {
      const cleaned = clean(entry);
      return cleaned ? [cleaned] : [];
    }
    if (isRecord(entry)) {
      const t = str(entry.text ?? entry.value ?? entry.content);
      return t ? [clean(t)] : [];
    }
    return [];
  });
}

const PROFICIENCY_SYNONYMS: Record<string, Proficiency> = {
  native: 'Native', mother: 'Native',
  fluent: 'Fluent', advanced: 'Fluent', full: 'Fluent',
  professional: 'Professional', working: 'Professional',
  conversational: 'Conversational', intermediate: 'Conversational',
  basic: 'Basic', beginner: 'Basic', elementary: 'Basic', limited: 'Basic',
};

function coerceProficiency(value: unknown): Proficiency {
  const raw = str(value).toLowerCase();
  if (!raw) return '';
  const exact = PROFICIENCY_LEVELS.find(level => level.toLowerCase() === raw);
  if (exact) return exact;
  const match = Object.keys(PROFICIENCY_SYNONYMS).find(key => raw.includes(key));
  return match ? PROFICIENCY_SYNONYMS[match] : '';
}

type ImportedItem = ExperienceItem | EducationItem | SkillItem | ProjectItem | CertificationItem | LanguageItem | AwardItem | VolunteeringItem;

function coerceItem(type: Exclude<SectionType, 'summary'>, raw: unknown): ImportedItem | null {
  if (!isRecord(raw)) return null;
  switch (type) {
    case 'experience': {
      const title = firstStr(raw, ['title', 'role', 'position', 'jobTitle']);
      const company = firstStr(raw, ['company', 'employer', 'organization', 'organisation']);
      const bullets = coerceBullets(raw.bullets ?? raw.achievements ?? raw.highlights);
      if (!title && !company && !bullets.length) return null;
      const current = isCurrentRole(raw);
      const item: ExperienceItem = {
        id: createId('exp'),
        title, company,
        location: firstStr(raw, ['location', 'city']),
        startDate: firstStr(raw, ['startDate', 'start', 'from']),
        endDate: current ? '' : firstStr(raw, ['endDate', 'end', 'to']),
        current,
        bullets: bullets.map(text => ({ id: createId('bullet'), text })),
      };
      return item;
    }
    case 'education': {
      const institution = firstStr(raw, ['institution', 'school', 'university', 'college']);
      const degree = firstStr(raw, ['degree', 'qualification', 'award']);
      const field = firstStr(raw, ['field', 'major', 'subject', 'area']);
      if (!institution && !degree && !field) return null;
      const item: EducationItem = {
        id: createId('edu'), institution, degree, field,
        startDate: firstStr(raw, ['startDate', 'start', 'from']),
        endDate: firstStr(raw, ['endDate', 'end', 'to']),
      };
      return item;
    }
    case 'skills': {
      const name = firstStr(raw, ['name', 'skill', 'title']);
      if (!name) return null;
      const item: SkillItem = { id: createId('skill'), name };
      return item;
    }
    case 'projects': {
      const name = firstStr(raw, ['name', 'title']);
      const description = firstStr(raw, ['description', 'summary', 'details']);
      const technologies = strList(raw.technologies ?? raw.tools ?? raw.tech);
      const link = firstStr(raw, ['link', 'url']);
      if (!name && !description && !technologies.length) return null;
      const item: ProjectItem = { id: createId('proj'), name, description, technologies, link };
      return item;
    }
    case 'certifications': {
      const name = firstStr(raw, ['name', 'title', 'certificate']);
      const issuer = firstStr(raw, ['issuer', 'organization', 'organisation', 'provider']);
      const date = firstStr(raw, ['date', 'year']);
      const credentialLink = firstStr(raw, ['credentialLink', 'link', 'url']);
      if (!name && !issuer && !credentialLink) return null;
      const item: CertificationItem = { id: createId('cert'), name, issuer, date, credentialLink };
      return item;
    }
    case 'languages': {
      const name = firstStr(raw, ['name', 'language']);
      if (!name) return null;
      const item: LanguageItem = { id: createId('lang'), name, proficiency: coerceProficiency(raw.proficiency ?? raw.level) };
      return item;
    }
    case 'awards': {
      const name = firstStr(raw, ['name', 'title', 'award']);
      const description = firstStr(raw, ['description', 'details']);
      if (!name && !description) return null;
      const item: AwardItem = {
        id: createId('award'), name,
        issuer: firstStr(raw, ['issuer', 'organization', 'organisation', 'givenBy']),
        date: firstStr(raw, ['date', 'year']),
        description,
      };
      return item;
    }
    case 'volunteering': {
      const organization = firstStr(raw, ['organization', 'organisation', 'company']);
      const role = firstStr(raw, ['role', 'title', 'position']);
      const description = firstStr(raw, ['description', 'details']);
      if (!organization && !role && !description) return null;
      const current = isCurrentRole(raw);
      const item: VolunteeringItem = {
        id: createId('vol'), organization, role,
        startDate: firstStr(raw, ['startDate', 'start', 'from']),
        endDate: current ? '' : firstStr(raw, ['endDate', 'end', 'to']),
        description,
      };
      return item;
    }
  }
}

function coerceSections(rawSections: unknown): Section[] {
  if (!Array.isArray(rawSections)) return [];
  const sections: Section[] = [];
  const seen = new Set<SectionType>();
  for (const entry of rawSections) {
    if (!isRecord(entry)) continue;
    const type = str(entry.type).toLowerCase() as SectionType;
    if (!SECTION_TYPES.includes(type) || seen.has(type)) continue;
    const title = str(entry.title) || SECTION_META[type].label;
    if (type === 'summary') {
      const body = firstStr(entry, ['body', 'text', 'summary', 'content']);
      if (!body) continue;
      sections.push({ id: createId('sec'), type: 'summary', title, body });
      seen.add(type);
      continue;
    }
    const rawItems = Array.isArray(entry.items) ? entry.items : [];
    const items = rawItems
      .map(item => coerceItem(type, item))
      .filter((item): item is NonNullable<typeof item> => item !== null);
    if (!items.length) continue;
    if (type === 'experience') {
      sections.push({ id: createId('sec'), type, title, items: items as ExperienceItem[] });
    } else if (type === 'education') {
      sections.push({ id: createId('sec'), type, title, items: items as EducationItem[] });
    } else if (type === 'skills') {
      sections.push({ id: createId('sec'), type, title, items: items as SkillItem[] });
    } else if (type === 'projects') {
      sections.push({ id: createId('sec'), type, title, items: items as ProjectItem[] });
    } else if (type === 'certifications') {
      sections.push({ id: createId('sec'), type, title, items: items as CertificationItem[] });
    } else if (type === 'languages') {
      sections.push({ id: createId('sec'), type, title, items: items as LanguageItem[] });
    } else if (type === 'awards') {
      sections.push({ id: createId('sec'), type, title, items: items as AwardItem[] });
    } else if (type === 'volunteering') {
      sections.push({ id: createId('sec'), type, title, items: items as VolunteeringItem[] });
    }
    seen.add(type);
  }
  return sections;
}

function coerceLinks(value: unknown): { id: string; label: string; url: string }[] {
  if (typeof value === 'string') {
    const url = value.trim();
    return url ? [{ id: createId('link'), label: 'Link', url }] : [];
  }
  if (!Array.isArray(value)) return [];
  return value.flatMap(entry => {
    if (typeof entry === 'string') {
      const url = entry.trim();
      return url ? [{ id: createId('link'), label: '', url }] : [];
    }
    if (!isRecord(entry)) return [];
    const url = firstStr(entry, ['url', 'link', 'href']);
    const label = firstStr(entry, ['label', 'name', 'type']);
    return url || label ? [{ id: createId('link'), label, url }] : [];
  });
}

/**
 * Turns loose JSON (AI output or a backup file) into a valid Resume, ignoring unusable pieces.
 * Returns null when nothing recognizable was found.
 */
export function coerceImportedResume(raw: unknown, template: TemplateId = DEFAULT_TEMPLATE): Resume | null {
  const backup = validateResume(raw);
  if (backup.ok) return { ...backup.data, template };
  if (!isRecord(raw)) return null;

  const personalRaw = isRecord(raw.personal) ? raw.personal : raw;
  const personal = {
    ...createBlankPersonal(),
    fullName: firstStr(personalRaw, ['fullName', 'name', 'full_name']),
    email: firstStr(personalRaw, ['email', 'e-mail']),
    phone: firstStr(personalRaw, ['phone', 'telephone', 'mobile', 'phoneNumber']),
    city: firstStr(personalRaw, ['city', 'town']),
    country: firstStr(personalRaw, ['country']),
    links: coerceLinks(personalRaw.links),
  };
  const sections = coerceSections(raw.sections);
  const hasContact = Boolean(personal.fullName || personal.email || personal.phone || personal.links.length);
  if (!hasContact && !sections.length) return null;

  return {
    version: 1,
    id: createId('resume'),
    isFictionalSample: false,
    template,
    personal,
    sections,
  };
}
