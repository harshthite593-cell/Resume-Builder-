import { SECTION_META } from './schema';
import { isSectionNonEmpty } from './validation';
import type { AnyItem } from './state';
import type { Resume, Section } from './types';

function dateRange(start: string, end: string, current?: boolean): string {
  const second = current ? 'Present' : end.trim();
  return [start.trim(), second].filter(Boolean).join(' – ');
}

function itemLines(section: Section, item: AnyItem): string[] {
  switch (section.type) {
    case 'experience': {
      if (!('bullets' in item)) return [];
      const head = [item.title.trim(), item.company.trim()].filter(Boolean).join(' | ');
      const meta = [dateRange(item.startDate, item.endDate, item.current), item.location.trim()].filter(Boolean).join(' | ');
      const bullets = item.bullets.map(b => b.text.trim()).filter(Boolean).map(b => `  - ${b}`);
      return [head, meta, ...bullets].filter(Boolean);
    }
    case 'education': {
      if (!('institution' in item)) return [];
      const head = [item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' | ');
      return [head, dateRange(item.startDate, item.endDate)].filter(Boolean);
    }
    case 'skills':
      return 'name' in item && item.name.trim() ? [item.name.trim()] : [];
    case 'projects': {
      if (!('technologies' in item && 'link' in item && 'description' in item)) return [];
      const head = [item.name.trim(), item.link.trim()].filter(Boolean).join(' | ');
      const tech = item.technologies.map(t => t.trim()).filter(Boolean).join(', ');
      return [head, item.description.trim(), tech ? `Technologies: ${tech}` : ''].filter(Boolean);
    }
    case 'certifications': {
      if (!('credentialLink' in item && 'issuer' in item && 'date' in item)) return [];
      const head = [item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' | ');
      return [head, item.credentialLink.trim()].filter(Boolean);
    }
    case 'languages':
      return 'name' in item && item.name.trim()
        ? [[item.name.trim(), 'proficiency' in item ? item.proficiency : ''].filter(Boolean).join(' — ')]
        : [];
    case 'awards': {
      if (!('issuer' in item && 'date' in item && 'description' in item)) return [];
      return [[item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' | '), item.description.trim()].filter(Boolean);
    }
    case 'volunteering': {
      if (!('organization' in item && 'role' in item && 'description' in item)) return [];
      const head = [item.role.trim(), item.organization.trim()].filter(Boolean).join(' | ');
      return [head, dateRange(item.startDate, item.endDate), item.description.trim()].filter(Boolean);
    }
    default:
      return [];
  }
}

export function buildTxt(resume: Resume): string {
  const p = resume.personal;
  const lines: string[] = [p.fullName.trim() || 'Your Name'];
  const contact = [p.email.trim(), p.phone.trim(), [p.city.trim(), p.country.trim()].filter(Boolean).join(', ')].filter(Boolean);
  if (contact.length) lines.push(contact.join(' | '));
  p.links.forEach(link => {
    const value = [link.label.trim(), link.url.trim()].filter(Boolean).join(': ');
    if (value) lines.push(value);
  });

  resume.sections.forEach(section => {
    if (!isSectionNonEmpty(section)) return;
    lines.push('', SECTION_META[section.type].label.toUpperCase(), '-'.repeat(SECTION_META[section.type].label.length));
    if (section.type === 'summary') {
      lines.push(section.body.trim());
      return;
    }
    section.items.forEach(item => {
      const entry = itemLines(section, item);
      if (entry.length) lines.push(...entry, '');
    });
    while (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  });

  return `${lines.join('\n').replace(/\s+$/, '')}\n`;
}

export function suggestTxtFilename(resume: Resume): string {
  const clean = resume.personal.fullName
    .replace(/\(fictional[^)]*\)/gi, '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return `${clean ? `${clean}_` : ''}Resume.txt`;
}

export function downloadTxt(resume: Resume): string {
  const filename = suggestTxtFilename(resume);
  if (typeof document === 'undefined') return filename;
  const blob = new Blob([buildTxt(resume)], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
