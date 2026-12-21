export type Step = 1 | 2 | 3 | 4;

export type TemplateId =
  | 'classic'
  | 'modern'
  | 'executive'
  | 'compact'
  | 'sidebar'
  | 'split'
  | 'photo'
  | 'timeline';

export type SectionType =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages'
  | 'awards'
  | 'volunteering';

export type Proficiency =
  | ''
  | 'Native'
  | 'Fluent'
  | 'Professional'
  | 'Conversational'
  | 'Basic';

export interface ProfessionalLink {
  id: string;
  label: string;
  url: string;
}

export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  /** Optional profile photo stored as a small resized image data URL. */
  photo: string;
  links: ProfessionalLink[];
}

export interface BulletItem {
  id: string;
  text: string;
}

export interface ExperienceItem {
  id: string;
  title: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: BulletItem[];
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate: string;
}

export interface SkillItem {
  id: string;
  name: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  link: string;
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialLink: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  proficiency: Proficiency;
}

export interface AwardItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  description: string;
}

export interface VolunteeringItem {
  id: string;
  organization: string;
  role: string;
  startDate: string;
  endDate: string;
  description: string;
}

interface SectionBase {
  id: string;
  title: string;
}

export type Section =
  | (SectionBase & { type: 'summary'; body: string })
  | (SectionBase & { type: 'experience'; items: ExperienceItem[] })
  | (SectionBase & { type: 'education'; items: EducationItem[] })
  | (SectionBase & { type: 'skills'; items: SkillItem[] })
  | (SectionBase & { type: 'projects'; items: ProjectItem[] })
  | (SectionBase & { type: 'certifications'; items: CertificationItem[] })
  | (SectionBase & { type: 'languages'; items: LanguageItem[] })
  | (SectionBase & { type: 'awards'; items: AwardItem[] })
  | (SectionBase & { type: 'volunteering'; items: VolunteeringItem[] });

export interface Resume {
  version: 1;
  id: string;
  /** True only for the clearly labelled fictional demonstration resume. */
  isFictionalSample: boolean;
  template: TemplateId;
  personal: PersonalInfo;
  sections: Section[];
}

export type Direction = -1 | 1;
