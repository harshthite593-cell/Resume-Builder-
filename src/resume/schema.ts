import { DEFAULT_TEMPLATE, isTemplateId, type StarterId } from './templates';
import type {
  AwardItem,
  BulletItem,
  CertificationItem,
  EducationItem,
  ExperienceItem,
  LanguageItem,
  PersonalInfo,
  Proficiency,
  ProfessionalLink,
  ProjectItem,
  Resume,
  Section,
  SectionType,
  SkillItem,
  TemplateId,
  VolunteeringItem,
} from './types';

export const RESUME_VERSION = 1 as const;
export const DRAFT_STORAGE_KEY = 'guest-resume-builder:draft:v1';

export interface SectionMeta {
  type: SectionType;
  label: string;
  description: string;
  repeatable: boolean;
}

export const SECTION_META: Record<SectionType, SectionMeta> = {
  summary: { type: 'summary', label: 'Professional Summary', description: 'A short paragraph about your background and goals.', repeatable: false },
  experience: { type: 'experience', label: 'Work Experience', description: 'Roles, dates, and achievement bullets.', repeatable: true },
  education: { type: 'education', label: 'Education', description: 'Institutions, degrees, and fields of study.', repeatable: true },
  skills: { type: 'skills', label: 'Skills & Tools', description: 'Relevant skills, tools, and technologies.', repeatable: true },
  projects: { type: 'projects', label: 'Projects', description: 'Personal, academic, or open-source work.', repeatable: true },
  certifications: { type: 'certifications', label: 'Certifications', description: 'Credentials with issuer and link.', repeatable: true },
  languages: { type: 'languages', label: 'Languages', description: 'Languages and proficiency levels.', repeatable: true },
  awards: { type: 'awards', label: 'Awards', description: 'Honours, scholarships, and recognition.', repeatable: true },
  volunteering: { type: 'volunteering', label: 'Volunteering', description: 'Community and volunteer experience.', repeatable: true },
};

export const SECTION_TYPES = Object.keys(SECTION_META) as SectionType[];
export const DEFAULT_SECTION_TYPES: SectionType[] = ['summary', 'experience', 'education', 'skills'];
export const PROFICIENCY_LEVELS: Proficiency[] = ['', 'Native', 'Fluent', 'Professional', 'Conversational', 'Basic'];

/** Stable unique IDs; no browser-only APIs required. */
export function createId(prefix = 'id'): string {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return `${prefix}_${cryptoObj.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createLink(label = '', url = ''): ProfessionalLink {
  return { id: createId('link'), label, url };
}

export function createBullet(text = ''): BulletItem {
  return { id: createId('bullet'), text };
}

export function createBlankPersonal(): PersonalInfo {
  return { fullName: '', email: '', phone: '', city: '', country: '', photo: '', links: [] };
}

export function createItem(type: Exclude<SectionType, 'summary'>):
  | ExperienceItem
  | EducationItem
  | SkillItem
  | ProjectItem
  | CertificationItem
  | LanguageItem
  | AwardItem
  | VolunteeringItem {
  switch (type) {
    case 'experience':
      return { id: createId('exp'), title: '', company: '', location: '', startDate: '', endDate: '', current: false, bullets: [createBullet()] };
    case 'education':
      return { id: createId('edu'), institution: '', degree: '', field: '', startDate: '', endDate: '' };
    case 'skills':
      return { id: createId('skill'), name: '' };
    case 'projects':
      return { id: createId('proj'), name: '', description: '', technologies: [], link: '' };
    case 'certifications':
      return { id: createId('cert'), name: '', issuer: '', date: '', credentialLink: '' };
    case 'languages':
      return { id: createId('lang'), name: '', proficiency: '' };
    case 'awards':
      return { id: createId('award'), name: '', issuer: '', date: '', description: '' };
    case 'volunteering':
      return { id: createId('vol'), organization: '', role: '', startDate: '', endDate: '', description: '' };
  }
}

export function createSection(type: SectionType, title = SECTION_META[type].label): Section {
  if (type === 'summary') return { id: createId('sec'), type: 'summary', title, body: '' };
  return { id: createId('sec'), type, title, items: [createItem(type)] } as Section;
}

export function createBlankResume(
  types: SectionType[] = DEFAULT_SECTION_TYPES,
  template: TemplateId = DEFAULT_TEMPLATE,
): Resume {
  return {
    version: RESUME_VERSION,
    id: createId('resume'),
    isFictionalSample: false,
    template,
    personal: createBlankPersonal(),
    sections: types.map(type => createSection(type)),
  };
}

/** Clearly fictional demonstration data for first-time users. */
export function createFictionalSampleResume(template: TemplateId = DEFAULT_TEMPLATE): Resume {
  const section = (type: SectionType) => createSection(type);
  const summary = section('summary');
  const experience = section('experience');
  const education = section('education');
  const skills = section('skills');
  const projects = section('projects');
  const certifications = section('certifications');
  const languages = section('languages');
  const awards = section('awards');
  const volunteering = section('volunteering');

  if (summary.type === 'summary') {
    summary.body =
      'Fictional sample summary: junior product analyst with a love for clear data and practical problem solving. This text demonstrates how a short summary appears in the ATS Minimal preview — replace it with your own story.';
  }
  if (experience.type === 'experience') {
    experience.items = [
      {
        id: createId('exp'),
        title: 'Junior Product Analyst (Fictional)',
        company: 'Northwind Example Co.',
        location: 'Portland, Canada',
        startDate: '2023-06',
        endDate: '',
        current: true,
        bullets: [
          createBullet('Built 3 weekly dashboards used by a 12-person example team to track onboarding drop-off.'),
          createBullet('Reduced sample report preparation time by 4 hours per week with a reusable spreadsheet template.'),
          createBullet('Interviewed 8 fictional customers and summarised recurring requests for the product backlog.'),
        ],
      },
      {
        id: createId('exp'),
        title: 'Data Intern (Fictional)',
        company: 'Cedar & Pine Demo Ltd.',
        location: 'Remote',
        startDate: '2022-05',
        endDate: '2023-05',
        current: false,
        bullets: [
          createBullet('Cleaned 5 sample datasets and documented column definitions for future analysts.'),
          createBullet('Presented a short finding on sample survey response rates to 4 teammates.'),
        ],
      },
    ];
  }
  if (education.type === 'education') {
    education.items = [
      {
        id: createId('edu'),
        institution: 'Example University (Fictional)',
        degree: 'BSc',
        field: 'Information Systems',
        startDate: '2018',
        endDate: '2022',
      },
    ];
  }
  if (skills.type === 'skills') {
    skills.items = ['SQL', 'Excel', 'Looker Studio', 'Python (basics)', 'Survey design', 'Technical writing']
      .map(name => ({ id: createId('skill'), name }));
  }
  if (projects.type === 'projects') {
    projects.items = [
      {
        id: createId('proj'),
        name: 'Sample Neighbourhood Library Map',
        description: 'Fictional project: mapped 20 example library branches and opening hours for a community demo.',
        technologies: ['CSV', 'Leaflet', 'HTML'],
        link: 'https://example.com/sample-library-map',
      },
    ];
  }
  if (certifications.type === 'certifications') {
    certifications.items = [
      {
        id: createId('cert'),
        name: 'Example Spreadsheet Fundamentals',
        issuer: 'Demo Learning Institute (Fictional)',
        date: '2023',
        credentialLink: 'https://example.com/sample-credential',
      },
    ];
  }
  if (languages.type === 'languages') {
    languages.items = [
      { id: createId('lang'), name: 'English', proficiency: 'Native' },
      { id: createId('lang'), name: 'French', proficiency: 'Conversational' },
    ];
  }
  if (awards.type === 'awards') {
    awards.items = [
      {
        id: createId('award'),
        name: 'Fictional Dean’s List Award',
        issuer: 'Example University',
        date: '2021',
        description: 'Sample entry showing how honours and recognitions are formatted.',
      },
    ];
  }
  if (volunteering.type === 'volunteering') {
    volunteering.items = [
      {
        id: createId('vol'),
        organization: 'Sample Community Food Bank (Fictional)',
        role: 'Saturday Volunteer',
        startDate: '2022-01',
        endDate: '2022-12',
        description: 'Sorted donations and helped prepare weekly example distribution lists.',
      },
    ];
  }

  return {
    version: RESUME_VERSION,
    id: createId('resume'),
    isFictionalSample: true,
    template,
    personal: {
      fullName: 'Jordan Avery (Fictional Sample)',
      email: 'jordan.avery@example.com',
      phone: '+1 (555) 010-2478',
      city: 'Portland',
      country: 'Canada',
      photo: '',
      links: [
        createLink('LinkedIn', 'https://www.linkedin.com/in/example-jordan-avery'),
        createLink('Portfolio', 'https://example.com/jordan-avery'),
      ],
    },
    sections: [summary, experience, education, skills, projects, certifications, languages, awards, volunteering],
  };
}

/** Clearly fictional student example: education first, then projects, skills, and a part-time role. */
export function createStudentSampleResume(template: TemplateId = DEFAULT_TEMPLATE): Resume {
  const summary = createSection('summary');
  if (summary.type === 'summary') {
    summary.body =
      'Fictional sample summary: final-year computer science student who enjoys building practical web apps and turning messy data into clear dashboards. Looking for a junior software or data role where I can keep learning.';
  }

  const education = createSection('education');
  if (education.type === 'education') {
    education.items = [
      {
        id: createId('edu'),
        institution: 'Example State University (Fictional)',
        degree: 'BSc',
        field: 'Computer Science',
        startDate: '2022-09',
        endDate: '2026-05',
      },
    ];
  }

  const projects = createSection('projects');
  if (projects.type === 'projects') {
    projects.items = [
      {
        id: createId('proj'),
        name: 'Campus Course Planner (Fictional)',
        description: 'Fictional class project: a web app that helps 200+ example students plan their semester and check prerequisites.',
        technologies: ['React', 'TypeScript', 'Python'],
        link: 'https://example.com/campus-planner',
      },
      {
        id: createId('proj'),
        name: 'Sample Budget Tracker',
        description: 'Fictional hackathon project: a small tool that turns exported bank rows into a simple spending dashboard.',
        technologies: ['Python', 'Pandas', 'Streamlit'],
        link: 'https://example.com/sample-budget-tracker',
      },
    ];
  }

  const skills = createSection('skills');
  if (skills.type === 'skills') {
    skills.items = ['JavaScript', 'TypeScript', 'Python', 'React', 'SQL', 'Git'].map(name => ({ id: createId('skill'), name }));
  }

  const experience = createSection('experience');
  if (experience.type === 'experience') {
    experience.items = [
      {
        id: createId('exp'),
        title: 'Junior Web Developer (Part-time, Fictional)',
        company: 'Bluebird Demo Studio',
        location: 'Austin, United States',
        startDate: '2024-06',
        endDate: '',
        current: true,
        bullets: [
          createBullet('Rebuilt 3 example landing pages with React, cutting sample page load time by 35%.'),
          createBullet('Wrote 12 reusable sample components used across a fictional team of 4 developers.'),
          createBullet('Reviewed 40+ fictional pull requests and documented setup steps for new interns.'),
        ],
      },
      {
        id: createId('exp'),
        title: 'Library Assistant (Fictional)',
        company: 'Example State University Library',
        location: 'Austin, United States',
        startDate: '2023-01',
        endDate: '2023-12',
        current: false,
        bullets: [
          createBullet('Organised 500+ example book returns per month and trained 2 new student volunteers.'),
        ],
      },
    ];
  }

  const certifications = createSection('certifications');
  if (certifications.type === 'certifications') {
    certifications.items = [
      {
        id: createId('cert'),
        name: 'Example Web Foundations Certificate',
        issuer: 'Demo Learning Institute (Fictional)',
        date: '2024',
        credentialLink: 'https://example.com/sample-web-certificate',
      },
    ];
  }

  return {
    version: RESUME_VERSION,
    id: createId('resume'),
    isFictionalSample: true,
    template,
    personal: {
      fullName: 'Sam Rivera (Fictional Sample)',
      email: 'sam.rivera@example.com',
      phone: '+1 (555) 010-3341',
      city: 'Austin',
      country: 'United States',
      photo: '',
      links: [
        createLink('LinkedIn', 'https://www.linkedin.com/in/example-sam-rivera'),
        createLink('GitHub', 'https://github.com/example-sam-rivera'),
      ],
    },
    sections: [summary, education, projects, skills, experience, certifications],
  };
}

export function createStarterResume(starter: StarterId, template: TemplateId = DEFAULT_TEMPLATE): Resume {
  return starter === 'student'
    ? createStudentSampleResume(template)
    : createFictionalSampleResume(template);
}

/* ---------------------------------------------------------------------------
   Runtime schema validation
   Validates structure and types only. Partially filled strings (e.g. "j@",
   "2023-0") are intentionally accepted so editing is never blocked.
   --------------------------------------------------------------------------- */
export type ValidationResult = { ok: true; data: Resume } | { ok: false; errors: string[] };

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function readString(obj: Record<string, unknown>, key: string, path: string, errors: string[]): string {
  const value = obj[key];
  if (typeof value !== 'string') {
    errors.push(`${path}.${key} must be text`);
    return '';
  }
  return value;
}

function readStringArray(obj: Record<string, unknown>, key: string, path: string, errors: string[]): string[] {
  const value = obj[key];
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) {
    errors.push(`${path}.${key} must be a list of text entries`);
    return [];
  }
  return [...value];
}

function readBullets(obj: Record<string, unknown>, path: string, errors: string[], seen: Set<string>): BulletItem[] {
  const value = obj.bullets;
  if (!Array.isArray(value)) {
    errors.push(`${path}.bullets must be a list`);
    return [];
  }
  const bullets: BulletItem[] = [];
  value.forEach((raw, index) => {
    const bulletPath = `${path}.bullets[${index}]`;
    if (!isRecord(raw)) { errors.push(`${bulletPath} must be an object`); return; }
    bullets.push({
      id: readId(raw, bulletPath, errors, seen),
      text: readString(raw, 'text', bulletPath, errors),
    });
  });
  return bullets;
}

function readId(obj: Record<string, unknown>, path: string, errors: string[], seen: Set<string>): string {
  const id = obj.id;
  if (typeof id !== 'string' || id.trim() === '') {
    errors.push(`${path}.id must be a non-empty string`);
    return '';
  }
  if (seen.has(id)) errors.push(`Duplicate id "${id}" at ${path}`);
  seen.add(id);
  return id;
}

const PROFICIENCY_SET = new Set<string>(PROFICIENCY_LEVELS);

function validateItems(type: SectionType, raw: unknown, path: string, errors: string[], seen: Set<string>): unknown[] {
  if (type === 'summary' || !Array.isArray(raw)) {
    errors.push(`${path}.items must be a list`);
    return [];
  }
  const result: unknown[] = [];
  raw.forEach((entry, index) => {
    const itemPath = `${path}.items[${index}]`;
    if (!isRecord(entry)) {
      errors.push(`${itemPath} must be an object`);
      return;
    }
    const id = readId(entry, itemPath, errors, seen);
    switch (type) {
      case 'experience': {
        if (typeof entry.current !== 'boolean') errors.push(`${itemPath}.current must be true or false`);
        result.push({
          id,
          title: readString(entry, 'title', itemPath, errors),
          company: readString(entry, 'company', itemPath, errors),
          location: readString(entry, 'location', itemPath, errors),
          startDate: readString(entry, 'startDate', itemPath, errors),
          endDate: readString(entry, 'endDate', itemPath, errors),
          current: entry.current === true,
          bullets: readBullets(entry, itemPath, errors, seen),
        } satisfies ExperienceItem);
        break;
      }
      case 'education':
        result.push({
          id,
          institution: readString(entry, 'institution', itemPath, errors),
          degree: readString(entry, 'degree', itemPath, errors),
          field: readString(entry, 'field', itemPath, errors),
          startDate: readString(entry, 'startDate', itemPath, errors),
          endDate: readString(entry, 'endDate', itemPath, errors),
        } satisfies EducationItem);
        break;
      case 'skills':
        result.push({ id, name: readString(entry, 'name', itemPath, errors) } satisfies SkillItem);
        break;
      case 'projects':
        result.push({
          id,
          name: readString(entry, 'name', itemPath, errors),
          description: readString(entry, 'description', itemPath, errors),
          technologies: readStringArray(entry, 'technologies', itemPath, errors),
          link: readString(entry, 'link', itemPath, errors),
        } satisfies ProjectItem);
        break;
      case 'certifications':
        result.push({
          id,
          name: readString(entry, 'name', itemPath, errors),
          issuer: readString(entry, 'issuer', itemPath, errors),
          date: readString(entry, 'date', itemPath, errors),
          credentialLink: readString(entry, 'credentialLink', itemPath, errors),
        } satisfies CertificationItem);
        break;
      case 'languages': {
        const proficiency = readString(entry, 'proficiency', itemPath, errors);
        if (!PROFICIENCY_SET.has(proficiency)) errors.push(`${itemPath}.proficiency is not a supported level`);
        result.push({
          id,
          name: readString(entry, 'name', itemPath, errors),
          proficiency: (PROFICIENCY_SET.has(proficiency) ? proficiency : '') as Proficiency,
        } satisfies LanguageItem);
        break;
      }
      case 'awards':
        result.push({
          id,
          name: readString(entry, 'name', itemPath, errors),
          issuer: readString(entry, 'issuer', itemPath, errors),
          date: readString(entry, 'date', itemPath, errors),
          description: readString(entry, 'description', itemPath, errors),
        } satisfies AwardItem);
        break;
      case 'volunteering':
        result.push({
          id,
          organization: readString(entry, 'organization', itemPath, errors),
          role: readString(entry, 'role', itemPath, errors),
          startDate: readString(entry, 'startDate', itemPath, errors),
          endDate: readString(entry, 'endDate', itemPath, errors),
          description: readString(entry, 'description', itemPath, errors),
        } satisfies VolunteeringItem);
        break;
      default:
        errors.push(`${itemPath} has an unknown section type`);
    }
  });
  return result;
}

export function validateResume(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(input)) return { ok: false, errors: ['Draft must be an object'] };
  if (input.version !== RESUME_VERSION) errors.push(`Unsupported resume version (expected ${RESUME_VERSION})`);
  if (typeof input.id !== 'string' || input.id.trim() === '') errors.push('Resume id must be a non-empty string');
  if (typeof input.isFictionalSample !== 'boolean') errors.push('isFictionalSample must be true or false');

  const seen = new Set<string>();
  if (typeof input.id === 'string' && input.id.trim() !== '') seen.add(input.id);

  let personal: PersonalInfo = createBlankPersonal();
  if (!isRecord(input.personal)) {
    errors.push('personal must be an object');
  } else {
    if (!Array.isArray(input.personal.links)) {
      errors.push('personal.links must be a list');
    } else {
      const links: ProfessionalLink[] = [];
      input.personal.links.forEach((link, index) => {
        const linkPath = `personal.links[${index}]`;
        if (!isRecord(link)) { errors.push(`${linkPath} must be an object`); return; }
        links.push({
          id: readId(link, linkPath, errors, seen),
          label: readString(link, 'label', linkPath, errors),
          url: readString(link, 'url', linkPath, errors),
        });
      });
      personal = {
        fullName: readString(input.personal, 'fullName', 'personal', errors),
        email: readString(input.personal, 'email', 'personal', errors),
        phone: readString(input.personal, 'phone', 'personal', errors),
        city: readString(input.personal, 'city', 'personal', errors),
        country: readString(input.personal, 'country', 'personal', errors),
        // Drafts saved before photos existed simply have no photo.
        photo: typeof input.personal.photo === 'string' ? input.personal.photo : '',
        links,
      };
    }
  }

  const sections: Section[] = [];
  if (!Array.isArray(input.sections)) {
    errors.push('sections must be a list');
  } else {
    const typeSeen = new Set<string>();
    input.sections.forEach((raw, index) => {
      const path = `sections[${index}]`;
      if (!isRecord(raw)) { errors.push(`${path} must be an object`); return; }
      const maybeType = raw.type;
      if (typeof maybeType !== 'string' || !SECTION_TYPES.includes(maybeType as SectionType)) {
        errors.push(`${path}.type is not a known section type`);
        return;
      }
      const type = maybeType as SectionType;
      if (typeSeen.has(type)) errors.push(`Duplicate section type "${type}"`);
      typeSeen.add(type);
      const id = readId(raw, path, errors, seen);
      const title = readString(raw, 'title', path, errors);
      if (type === 'summary') {
        const body = readString(raw, 'body', path, errors);
        sections.push({ id, type, title, body });
      } else {
        const items = validateItems(type, raw.items, path, errors, seen);
        sections.push({ id, type, title, items } as Section);
      }
    });
  }

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    data: {
      version: RESUME_VERSION,
      id: input.id as string,
      isFictionalSample: input.isFictionalSample as boolean,
      // Drafts saved before templates existed (or with an unknown template) fall back to the default.
      template: isTemplateId(input.template) ? input.template : DEFAULT_TEMPLATE,
      personal,
      sections,
    },
  };
}

export function serializeResume(resume: Resume): string {
  return JSON.stringify(resume);
}

export function deserializeResume(text: string): ValidationResult {
  try {
    return validateResume(JSON.parse(text));
  } catch {
    return { ok: false, errors: ['Draft is not valid JSON'] };
  }
}
