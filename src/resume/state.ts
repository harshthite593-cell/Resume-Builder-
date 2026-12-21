import { createBullet, createItem, createLink, createSection } from './schema';
import type {
  AwardItem,
  CertificationItem,
  Direction,
  EducationItem,
  ExperienceItem,
  LanguageItem,
  PersonalInfo,
  ProfessionalLink,
  ProjectItem,
  Resume,
  Section,
  SectionType,
  SkillItem,
  TemplateId,
  VolunteeringItem,
} from './types';

export interface EditorState {
  present: Resume;
  past: Resume[];
  future: Resume[];
  lastEdit: { key: string; at: number } | null;
}

export type EditorAction =
  | { type: 'reset'; resume: Resume }
  | { type: 'edit'; at: number; key?: string; apply: (current: Resume) => Resume }
  | { type: 'undo' }
  | { type: 'redo' };

export const HISTORY_LIMIT = 60;
export const COALESCE_WINDOW_MS = 700;

export function createEditorState(resume: Resume): EditorState {
  return { present: resume, past: [], future: [], lastEdit: null };
}

/**
 * Pure reducer. Autosave lives in a React effect watching `present`, so it never
 * dispatches an action and therefore never creates undo history entries.
 */
export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'reset':
      return createEditorState(action.resume);
    case 'edit': {
      const next = action.apply(state.present);
      if (next === state.present) return state;
      const coalesce =
        Boolean(action.key) &&
        state.lastEdit !== null &&
        state.lastEdit.key === action.key &&
        action.at - state.lastEdit.at < COALESCE_WINDOW_MS;
      const past = coalesce
        ? state.past
        : [...state.past, state.present].slice(-HISTORY_LIMIT);
      return {
        present: next,
        past,
        future: [],
        lastEdit: action.key ? { key: action.key, at: action.at } : null,
      };
    }
    case 'undo': {
      if (!state.past.length) return state;
      const previous = state.past[state.past.length - 1];
      return {
        present: previous,
        past: state.past.slice(0, -1),
        future: [state.present, ...state.future].slice(0, HISTORY_LIMIT),
        lastEdit: null,
      };
    }
    case 'redo': {
      if (!state.future.length) return state;
      const [next, ...rest] = state.future;
      return {
        present: next,
        past: [...state.past, state.present].slice(-HISTORY_LIMIT),
        future: rest,
        lastEdit: null,
      };
    }
  }
}

export function moveInArray<T>(items: T[], index: number, direction: Direction): T[] {
  const target = index + direction;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return items;
  const copy = [...items];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
}

export function mapSections(resume: Resume, fn: (section: Section) => Section): Resume {
  return { ...resume, sections: resume.sections.map(fn) };
}

export type AnyItem =
  | ExperienceItem
  | EducationItem
  | SkillItem
  | ProjectItem
  | CertificationItem
  | LanguageItem
  | AwardItem
  | VolunteeringItem;

export type ItemPatch = Partial<
  Omit<ExperienceItem, 'id'> &
  Omit<EducationItem, 'id'> &
  Omit<SkillItem, 'id'> &
  Omit<ProjectItem, 'id'> &
  Omit<CertificationItem, 'id'> &
  Omit<LanguageItem, 'id'> &
  Omit<AwardItem, 'id'> &
  Omit<VolunteeringItem, 'id'>
>;

function updateSectionItems(
  resume: Resume,
  sectionId: string,
  fn: (items: AnyItem[]) => AnyItem[],
): Resume {
  return mapSections(resume, s =>
    s.id === sectionId && s.type !== 'summary' ? ({ ...s, items: fn(s.items) } as Section) : s,
  );
}

export function updatePersonal(resume: Resume, patch: Partial<Omit<PersonalInfo, 'links'>>): Resume {
  return { ...resume, personal: { ...resume.personal, ...patch } };
}

export function setTemplate(resume: Resume, template: TemplateId): Resume {
  return resume.template === template ? resume : { ...resume, template };
}

export function addLink(resume: Resume): Resume {
  const link: ProfessionalLink = createLink('', '');
  return { ...resume, personal: { ...resume.personal, links: [...resume.personal.links, link] } };
}

export function updateLink(resume: Resume, linkId: string, patch: Partial<Omit<ProfessionalLink, 'id'>>): Resume {
  return {
    ...resume,
    personal: {
      ...resume.personal,
      links: resume.personal.links.map(l => (l.id === linkId ? { ...l, ...patch } : l)),
    },
  };
}

export function removeLink(resume: Resume, linkId: string): Resume {
  return {
    ...resume,
    personal: { ...resume.personal, links: resume.personal.links.filter(l => l.id !== linkId) },
  };
}

export function moveLink(resume: Resume, linkId: string, direction: Direction): Resume {
  const index = resume.personal.links.findIndex(l => l.id === linkId);
  const links = moveInArray(resume.personal.links, index, direction);
  return links === resume.personal.links ? resume : { ...resume, personal: { ...resume.personal, links } };
}

export function setSummaryBody(resume: Resume, sectionId: string, body: string): Resume {
  return mapSections(resume, s => (s.id === sectionId && s.type === 'summary' ? { ...s, body } : s));
}

export function renameSection(resume: Resume, sectionId: string, title: string): Resume {
  return mapSections(resume, s => (s.id === sectionId ? { ...s, title } : s));
}

export function addSection(resume: Resume, type: SectionType): Resume {
  if (resume.sections.some(s => s.type === type)) return resume;
  return { ...resume, sections: [...resume.sections, createSection(type)] };
}

export function removeSection(resume: Resume, sectionId: string): Resume {
  const sections = resume.sections.filter(s => s.id !== sectionId);
  return sections.length === resume.sections.length ? resume : { ...resume, sections };
}

export function moveSection(resume: Resume, sectionId: string, direction: Direction): Resume {
  const index = resume.sections.findIndex(s => s.id === sectionId);
  const sections = moveInArray(resume.sections, index, direction);
  return sections === resume.sections ? resume : { ...resume, sections };
}

export function addItem(resume: Resume, sectionId: string): Resume {
  return updateSectionItems(resume, sectionId, items => {
    const section = resume.sections.find(s => s.id === sectionId);
    if (!section || section.type === 'summary') return items;
    return [...items, createItem(section.type)];
  });
}

export function updateItem(resume: Resume, sectionId: string, itemId: string, patch: ItemPatch): Resume {
  return updateSectionItems(resume, sectionId, items =>
    items.map(item => (item.id === itemId ? ({ ...item, ...patch } as AnyItem) : item)),
  );
}

export function removeItem(resume: Resume, sectionId: string, itemId: string): Resume {
  return updateSectionItems(resume, sectionId, items => items.filter(item => item.id !== itemId));
}

export function moveItem(resume: Resume, sectionId: string, itemId: string, direction: Direction): Resume {
  return updateSectionItems(resume, sectionId, items => {
    const index = items.findIndex(item => item.id === itemId);
    return moveInArray(items, index, direction);
  });
}

export function addBullet(resume: Resume, sectionId: string, itemId: string): Resume {
  return updateSectionItems(resume, sectionId, items =>
    items.map(item =>
      item.id === itemId && 'bullets' in item
        ? { ...item, bullets: [...item.bullets, createBullet()] }
        : item,
    ),
  );
}

export function updateBullet(resume: Resume, sectionId: string, itemId: string, bulletId: string, value: string): Resume {
  return updateSectionItems(resume, sectionId, items =>
    items.map(item =>
      item.id === itemId && 'bullets' in item
        ? { ...item, bullets: item.bullets.map(b => (b.id === bulletId ? { ...b, text: value } : b)) }
        : item,
    ),
  );
}

export function removeBullet(resume: Resume, sectionId: string, itemId: string, bulletId: string): Resume {
  return updateSectionItems(resume, sectionId, items =>
    items.map(item =>
      item.id === itemId && 'bullets' in item
        ? { ...item, bullets: item.bullets.filter(b => b.id !== bulletId) }
        : item,
    ),
  );
}

export function moveBullet(resume: Resume, sectionId: string, itemId: string, bulletId: string, direction: Direction): Resume {
  return updateSectionItems(resume, sectionId, items =>
    items.map(item => {
      if (item.id !== itemId || !('bullets' in item)) return item;
      const index = item.bullets.findIndex(b => b.id === bulletId);
      return { ...item, bullets: moveInArray(item.bullets, index, direction) };
    }),
  );
}

export function addTechnology(resume: Resume, sectionId: string, itemId: string, value: string): Resume {
  const clean = value.trim();
  if (!clean) return resume;
  return updateSectionItems(resume, sectionId, items =>
    items.map(item =>
      item.id === itemId && 'technologies' in item
        ? { ...item, technologies: [...item.technologies, clean] }
        : item,
    ),
  );
}

export function removeTechnology(resume: Resume, sectionId: string, itemId: string, techIndex: number): Resume {
  return updateSectionItems(resume, sectionId, items =>
    items.map(item =>
      item.id === itemId && 'technologies' in item
        ? { ...item, technologies: item.technologies.filter((_, i) => i !== techIndex) }
        : item,
    ),
  );
}
