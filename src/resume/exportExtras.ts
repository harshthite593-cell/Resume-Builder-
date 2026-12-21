import { DOC_STYLES, type DocStyle } from './docStyles';
import { suggestTxtFilename } from './exportTxt';
import { SECTION_META } from './schema';
import { DEFAULT_TEMPLATE } from './templates';
import { isSectionNonEmpty } from './validation';
import { isSafePhotoDataUrl } from '../utils/image';
import type { AnyItem } from './state';
import type { Resume, Section } from './types';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (value: string) => value.replace(/[&<>"']/g, ch => ESCAPES[ch]);

function range(start: string, end: string, current?: boolean): string {
  return [start.trim(), current ? 'Present' : end.trim()].filter(Boolean).join(' – ');
}

function metaLine(parts: string[]): string {
  const text = parts.map(p => p.trim()).filter(Boolean).join('  |  ');
  return text ? `<p class="meta">${esc(text)}</p>` : '';
}

function itemHtml(section: Section, item: AnyItem): string {
  switch (section.type) {
    case 'experience': {
      if (!('bullets' in item)) return '';
      const head = [item.title.trim(), item.company.trim()].filter(Boolean).join(' — ');
      const bullets = item.bullets.map(b => b.text.trim()).filter(Boolean);
      if (!head && !bullets.length) return '';
      const list = bullets.length
        ? `<ul>${bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`
        : '';
      return `<div class="entry">${head ? `<p class="entry-head">${esc(head)}</p>` : ''}${metaLine([range(item.startDate, item.endDate, item.current), item.location])}${list}</div>`;
    }
    case 'education': {
      if (!('institution' in item)) return '';
      const head = [item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' — ');
      if (!head) return '';
      return `<div class="entry"><p class="entry-head">${esc(head)}</p>${metaLine([range(item.startDate, item.endDate)])}</div>`;
    }
    case 'skills':
      return 'name' in item && item.name.trim() ? `<span class="skill">${esc(item.name.trim())}</span>` : '';
    case 'projects': {
      if (!('technologies' in item && 'link' in item && 'description' in item)) return '';
      const head = [item.name.trim(), item.link.trim()].filter(Boolean).join(' — ');
      const tech = item.technologies.map(t => t.trim()).filter(Boolean).join(', ');
      if (!head && !item.description.trim() && !tech) return '';
      return `<div class="entry">${head ? `<p class="entry-head">${esc(head)}</p>` : ''}${item.description.trim() ? `<p class="body">${esc(item.description.trim())}</p>` : ''}${tech ? `<p class="meta">Technologies: ${esc(tech)}</p>` : ''}</div>`;
    }
    case 'certifications': {
      if (!('credentialLink' in item && 'issuer' in item && 'date' in item)) return '';
      const head = [item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — ');
      if (!head && !item.credentialLink.trim()) return '';
      return `<div class="entry">${head ? `<p class="entry-head">${esc(head)}</p>` : ''}${item.credentialLink.trim() ? `<p class="meta">${esc(item.credentialLink.trim())}</p>` : ''}</div>`;
    }
    case 'languages':
      return 'name' in item && item.name.trim()
        ? `<div class="entry"><p class="body">${esc(item.name.trim())}${'proficiency' in item && item.proficiency ? ` — ${esc(item.proficiency)}` : ''}</p></div>`
        : '';
    case 'awards': {
      if (!('issuer' in item && 'date' in item && 'description' in item)) return '';
      const head = [item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — ');
      if (!head && !item.description.trim()) return '';
      return `<div class="entry">${head ? `<p class="entry-head">${esc(head)}</p>` : ''}${item.description.trim() ? `<p class="body">${esc(item.description.trim())}</p>` : ''}</div>`;
    }
    case 'volunteering': {
      if (!('organization' in item && 'role' in item && 'description' in item)) return '';
      const head = [item.role.trim(), item.organization.trim()].filter(Boolean).join(' — ');
      if (!head && !item.description.trim()) return '';
      return `<div class="entry">${head ? `<p class="entry-head">${esc(head)}</p>` : ''}${metaLine([range(item.startDate, item.endDate)])}${item.description.trim() ? `<p class="body">${esc(item.description.trim())}</p>` : ''}</div>`;
    }
    default:
      return '';
  }
}

function buildCss(s: DocStyle): string {
  return `
  * { box-sizing: border-box; }
  body { margin: 0; background: #e2e8f0; color: ${s.bodyColor}; font-family: ${s.fontFamily}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { max-width: 820px; margin: 24px auto; background: #ffffff; padding: ${s.padding}; box-shadow: 0 2px 12px rgba(15, 23, 42, 0.12); }
  header { border-bottom: ${s.headerBorder}; padding-bottom: ${s.headerPaddingBottom}px; margin-bottom: ${s.headerMarginBottom}px; }
  .head-row { display: flex; align-items: center; justify-content: space-between; gap: 18px; }
  .head-row .head-text { text-align: left; min-width: 0; flex: 1 1 auto; }
  .head-center { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
  .head-text { text-align: ${s.headerAlign}; }
  .name { margin: 0; font-size: ${s.nameSize}px; font-weight: ${s.nameWeight}; letter-spacing: ${s.nameSpacing}; text-transform: ${s.nameTransform}; color: ${s.nameColor}; line-height: 1.15; }
  .contact { margin: 6px 0 0; font-size: ${s.contactSize}px; color: ${s.contactColor}; font-family: ${s.sans}; line-height: 1.45; }
  .links { margin: 2px 0 0; font-size: ${s.contactSize}px; color: ${s.linkColor}; font-family: ${s.sans}; line-height: 1.45; word-break: break-word; }
  .photo { width: ${s.photoSize}px; height: ${s.photoSize}px; object-fit: cover; flex-shrink: 0; border: 1px solid #cbd5e1; border-radius: ${s.headerAlign === 'center' ? '9999px' : '8px'}; }
  section { margin-top: ${s.sectionGap}px; }
  h2 { margin: 0 0 ${s.headingMarginBottom}px; padding-bottom: ${s.headingPaddingBottom}px; font-family: ${s.headingFont}; font-size: ${s.headingSize}px; font-weight: 700; letter-spacing: ${s.headingSpacing}; text-transform: uppercase; color: ${s.headingColor}; border-bottom: ${s.headingBorder}; line-height: 1.3; }
  p { margin: 0; }
  .body { font-size: ${s.bodySize}px; color: ${s.bodyColor}; line-height: ${s.lineHeight}; }
  .meta { font-size: ${s.metaSize}px; color: ${s.metaColor}; line-height: 1.4; margin-top: 1px; }
  .entry { margin-top: ${s.entryGap}px; }
  .entry:first-child { margin-top: 0; }
  .entry-head { font-size: ${s.entryHeadingSize}px; font-weight: 700; color: ${s.entryHeadingColor}; line-height: 1.35; }
  ul { margin: 4px 0 0; padding-left: 18px; font-size: ${s.bodySize}px; color: ${s.bodyColor}; line-height: ${s.lineHeight}; }
  li { margin-bottom: 2px; }
  .skill { display: inline-block; margin-right: 6px; font-size: ${s.bodySize}px; color: ${s.bodyColor}; line-height: ${s.lineHeight}; }
  @media print {
    @page { margin: 14mm; }
    body { background: #ffffff; }
    .page { margin: 0; max-width: none; padding: 0; box-shadow: none; }
  }`;
}

/** Builds a standalone, self-contained HTML resume that prints cleanly to PDF. */
export function buildHtml(resume: Resume): string {
  const s = DOC_STYLES[resume.template] ?? DOC_STYLES[DEFAULT_TEMPLATE];
  const p = resume.personal;
  const name = p.fullName.trim() || 'Your Name';
  const contact = [p.email.trim(), p.phone.trim(), [p.city.trim(), p.country.trim()].filter(Boolean).join(', ')].filter(Boolean);
  const links = p.links
    .map(l => [l.label.trim(), l.url.trim()].filter(Boolean).join(': '))
    .filter(Boolean);
  const photo = isSafePhotoDataUrl(p.photo) ? p.photo : '';
  const headText = `<div class="head-text">
        <h1 class="name">${esc(name)}</h1>
        ${contact.length ? `<p class="contact">${esc(contact.join('  |  '))}</p>` : ''}
        ${links.length ? `<p class="links">${esc(links.join('  |  '))}</p>` : ''}
      </div>`;
  const header = photo
    ? (s.headerAlign === 'center'
      ? `<div class="head-center"><img class="photo" src="${photo}" alt="Profile photo" />${headText}</div>`
      : `<div class="head-row">${headText}<img class="photo" src="${photo}" alt="Profile photo" /></div>`)
    : headText;

  const sections = resume.sections.filter(isSectionNonEmpty).map(section => {
    const title = section.title || SECTION_META[section.type].label;
    const content = section.type === 'summary'
      ? `<p class="body" style="white-space: pre-wrap">${esc(section.body.trim())}</p>`
      : `<div>${section.items.map(item => itemHtml(section, item)).join('')}</div>`;
    return `    <section>\n      <h2>${esc(title)}</h2>\n      ${content}\n    </section>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(name)} — Resume</title>
  <style>${buildCss(s)}</style>
</head>
<body>
  <article class="page">
    <header>${header}</header>
${sections}
  </article>
</body>
</html>
`;
}

function mdItem(section: Section, item: AnyItem): string[] {
  const out: string[] = [];
  const head = (text: string) => { if (text) out.push(`**${text}**`); };
  switch (section.type) {
    case 'experience': {
      if (!('bullets' in item)) break;
      const title = [item.title.trim(), item.company.trim()].filter(Boolean).join(' — ');
      const bullets = item.bullets.map(b => b.text.trim()).filter(Boolean);
      if (!title && !bullets.length) break;
      head(title);
      const meta = [range(item.startDate, item.endDate, item.current), item.location.trim()].filter(Boolean).join('  |  ');
      if (meta) out.push(meta);
      if (bullets.length) out.push('', ...bullets.map(b => `- ${b}`));
      break;
    }
    case 'education': {
      if (!('institution' in item)) break;
      head([item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' — '));
      const meta = range(item.startDate, item.endDate);
      if (meta) out.push(meta);
      break;
    }
    case 'skills':
      if ('name' in item && item.name.trim()) out.push(`- ${item.name.trim()}`);
      break;
    case 'projects': {
      if (!('technologies' in item && 'link' in item && 'description' in item)) break;
      const title = [item.name.trim(), item.link.trim()].filter(Boolean).join(' — ');
      const tech = item.technologies.map(t => t.trim()).filter(Boolean).join(', ');
      head(title);
      if (item.description.trim()) out.push(item.description.trim());
      if (tech) out.push(`*Technologies: ${tech}*`);
      break;
    }
    case 'certifications': {
      if (!('credentialLink' in item && 'issuer' in item && 'date' in item)) break;
      head([item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — '));
      if (item.credentialLink.trim()) out.push(item.credentialLink.trim());
      break;
    }
    case 'languages':
      if ('name' in item && item.name.trim()) out.push(`- ${[item.name.trim(), 'proficiency' in item ? item.proficiency : ''].filter(Boolean).join(' — ')}`);
      break;
    case 'awards': {
      if (!('issuer' in item && 'date' in item && 'description' in item)) break;
      head([item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — '));
      if (item.description.trim()) out.push(item.description.trim());
      break;
    }
    case 'volunteering': {
      if (!('organization' in item && 'role' in item && 'description' in item)) break;
      head([item.role.trim(), item.organization.trim()].filter(Boolean).join(' — '));
      const meta = range(item.startDate, item.endDate);
      if (meta) out.push(meta);
      if (item.description.trim()) out.push(item.description.trim());
      break;
    }
  }
  return out;
}

export function buildMarkdown(resume: Resume): string {
  const p = resume.personal;
  const lines: string[] = [`# ${p.fullName.trim() || 'Your Name'}`, ''];
  const contact = [p.email.trim(), p.phone.trim(), [p.city.trim(), p.country.trim()].filter(Boolean).join(', ')].filter(Boolean);
  if (contact.length) lines.push(contact.join(' | '));
  const links = p.links.map(l => [l.label.trim(), l.url.trim()].filter(Boolean).join(': ')).filter(Boolean);
  if (links.length) lines.push(links.join(' | '));

  resume.sections.filter(isSectionNonEmpty).forEach(section => {
    lines.push('', `## ${section.title || SECTION_META[section.type].label}`, '');
    if (section.type === 'summary') {
      lines.push(section.body.trim());
      return;
    }
    section.items.forEach((item, index) => {
      const entry = mdItem(section, item);
      if (!entry.length) return;
      if (index > 0) lines.push('');
      lines.push(...entry);
    });
  });

  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

export function buildResumeJson(resume: Resume): string {
  return `${JSON.stringify(resume, null, 2)}\n`;
}

export function suggestExportFilename(resume: Resume, extension: string): string {
  return suggestTxtFilename(resume).replace(/\.txt$/i, extension);
}

function downloadContent(content: string, filename: string, mime: string): string {
  if (typeof document === 'undefined') return filename;
  const blob = new Blob([content], { type: mime });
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

export function downloadHtml(resume: Resume): string {
  return downloadContent(buildHtml(resume), suggestExportFilename(resume, '.html'), 'text/html;charset=utf-8');
}

export function downloadMarkdown(resume: Resume): string {
  return downloadContent(buildMarkdown(resume), suggestExportFilename(resume, '.md'), 'text/markdown;charset=utf-8');
}

export function downloadJson(resume: Resume): string {
  return downloadContent(buildResumeJson(resume), suggestExportFilename(resume, '.json'), 'application/json;charset=utf-8');
}
