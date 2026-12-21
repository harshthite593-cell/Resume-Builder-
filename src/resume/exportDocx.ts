import { AlignmentType, BorderStyle, Document, Packer, Paragraph, TextRun } from 'docx';
import { suggestTxtFilename } from './exportTxt';
import { SECTION_META } from './schema';
import { getTemplateMeta, type TemplateMeta } from './templates';
import { isSectionNonEmpty } from './validation';
import type { AnyItem } from './state';
import type { Resume, Section } from './types';

export function suggestDocxFilename(resume: Resume): string {
  return suggestTxtFilename(resume).replace(/\.txt$/i, '.docx');
}

function dateRange(start: string, end: string, current?: boolean): string {
  return [start.trim(), current ? 'Present' : end.trim()].filter(Boolean).join(' – ');
}

function itemParagraphs(section: Section, item: AnyItem, font: string): Paragraph[] {
  const out: Paragraph[] = [];
  const text = (t: string, o: { bold?: boolean; size?: number; color?: string } = {}) =>
    new TextRun({ text: t, font, size: o.size ?? 21, color: o.color ?? '1E293B', bold: o.bold });
  const heading = (t: string) => new Paragraph({ spacing: { before: 120, after: 20 }, keepNext: true, children: [text(t, { bold: true, size: 22, color: '0F172A' })] });
  const metaLine = (t: string) => new Paragraph({ spacing: { after: 40 }, children: [text(t, { size: 19, color: '64748B' })] });
  const para = (t: string) => new Paragraph({ spacing: { after: 40 }, children: [text(t)] });

  switch (section.type) {
    case 'experience': {
      if (!('bullets' in item)) return [];
      const head = [item.title.trim(), item.company.trim()].filter(Boolean).join(' — ');
      const meta = [dateRange(item.startDate, item.endDate, item.current), item.location.trim()].filter(Boolean).join('  |  ');
      if (head) out.push(heading(head));
      if (meta) out.push(metaLine(meta));
      item.bullets.filter(b => b.text.trim()).forEach(b => out.push(new Paragraph({
        bullet: { level: 0 }, spacing: { after: 30 }, children: [text(b.text.trim())],
      })));
      return out;
    }
    case 'education': {
      if (!('institution' in item)) return [];
      const head = [item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' — ');
      if (head) out.push(heading(head));
      const range = dateRange(item.startDate, item.endDate);
      if (range) out.push(metaLine(range));
      return out;
    }
    case 'projects': {
      if (!('technologies' in item && 'link' in item && 'description' in item)) return [];
      const head = [item.name.trim(), item.link.trim()].filter(Boolean).join(' — ');
      if (head) out.push(heading(head));
      if (item.description.trim()) out.push(para(item.description.trim()));
      const tech = item.technologies.map(t => t.trim()).filter(Boolean).join(', ');
      if (tech) out.push(metaLine(`Technologies: ${tech}`));
      return out;
    }
    case 'certifications': {
      if (!('credentialLink' in item && 'issuer' in item && 'date' in item)) return [];
      const head = [item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — ');
      if (head) out.push(heading(head));
      if (item.credentialLink.trim()) out.push(metaLine(item.credentialLink.trim()));
      return out;
    }
    case 'awards': {
      if (!('issuer' in item && 'date' in item && 'description' in item)) return [];
      const head = [item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — ');
      if (head) out.push(heading(head));
      if (item.description.trim()) out.push(para(item.description.trim()));
      return out;
    }
    case 'volunteering': {
      if (!('organization' in item && 'role' in item && 'description' in item)) return [];
      const head = [item.role.trim(), item.organization.trim()].filter(Boolean).join(' — ');
      if (head) out.push(heading(head));
      const range = dateRange(item.startDate, item.endDate);
      if (range) out.push(metaLine(range));
      if (item.description.trim()) out.push(para(item.description.trim()));
      return out;
    }
    default:
      return [];
  }
}

export function buildDocxParagraphs(resume: Resume): Paragraph[] {
  const meta: TemplateMeta = getTemplateMeta(resume.template);
  const p = resume.personal;
  const font = meta.docFont;
  const align = resume.template === 'executive' ? AlignmentType.CENTER : AlignmentType.LEFT;
  const upperName = resume.template === 'classic' || resume.template === 'executive';
  const run = (text: string, o: { bold?: boolean; size?: number; color?: string } = {}) =>
    new TextRun({ text, font, size: o.size ?? 21, color: o.color ?? '1E293B', bold: o.bold });

  const children: Paragraph[] = [];
  const name = p.fullName.trim() || 'Your Name';
  children.push(new Paragraph({
    alignment: align,
    spacing: { after: 80 },
    children: [new TextRun({ text: upperName ? name.toUpperCase() : name, bold: true, size: 44, color: '0F172A', font })],
  }));

  const contact = [p.email.trim(), p.phone.trim(), [p.city.trim(), p.country.trim()].filter(Boolean).join(', ')].filter(Boolean);
  if (contact.length) {
    children.push(new Paragraph({
      alignment: align,
      spacing: { after: 40 },
      border: { bottom: { color: '94A3B8', style: BorderStyle.SINGLE, size: 6, space: 8 } },
      children: [new TextRun({ text: contact.join('  |  '), size: 19, color: '475569', font })],
    }));
  }
  p.links.forEach(link => {
    const value = [link.label.trim(), link.url.trim()].filter(Boolean).join(': ');
    if (!value) return;
    children.push(new Paragraph({ alignment: align, spacing: { after: 20 }, children: [new TextRun({ text: value, size: 19, color: '475569', font })] }));
  });

  resume.sections.filter(isSectionNonEmpty).forEach(section => {
    children.push(new Paragraph({
      spacing: { before: 260, after: 100 },
      border: { bottom: { color: '94A3B8', style: BorderStyle.SINGLE, size: 4, space: 4 } },
      children: [new TextRun({
        text: (section.title || SECTION_META[section.type].label).toUpperCase(),
        bold: true, size: 23, color: meta.docHeadingColor, font,
      })],
    }));

    if (section.type === 'summary') {
      const body = section.body.trim();
      if (body) children.push(new Paragraph({ spacing: { after: 80 }, children: [run(body)] }));
      return;
    }
    if (section.type === 'skills') {
      const names = section.items.map(i => ('name' in i ? i.name.trim() : '')).filter(Boolean);
      if (names.length) children.push(new Paragraph({ spacing: { after: 80 }, children: [run(names.join('   •   '))] }));
      return;
    }
    if (section.type === 'languages') {
      section.items.forEach(item => {
        if (!('name' in item) || !item.name.trim()) return;
        const level = 'proficiency' in item && item.proficiency ? ` — ${item.proficiency}` : '';
        children.push(new Paragraph({ spacing: { after: 40 }, children: [run(`${item.name.trim()}${level}`)] }));
      });
      return;
    }
    section.items.forEach(item => children.push(...itemParagraphs(section, item, font)));
  });

  return children;
}

export async function downloadDocx(resume: Resume): Promise<string> {
  const doc = new Document({
    sections: [{
      properties: { page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } } },
      children: buildDocxParagraphs(resume),
    }],
  });
  const filename = suggestDocxFilename(resume);
  const blob = await Packer.toBlob(doc);
  if (typeof document === 'undefined') return filename;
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
