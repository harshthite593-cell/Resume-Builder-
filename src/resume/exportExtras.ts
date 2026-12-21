import { DOC_STYLES, type DocStyle } from './docStyles';
import { suggestTxtFilename } from './exportTxt';
import {
  SIDEBAR_SECTION_TYPES, SPLIT_ASIDE_SECTION_TYPES, TIMELINE_SECTION_TYPES,
  formatDateRange, nameInitials, splitSections,
} from './layout';
import { SECTION_META } from './schema';
import { DEFAULT_TEMPLATE } from './templates';
import { isSectionNonEmpty } from './validation';
import { isSafePhotoDataUrl } from '../utils/image';
import type { AnyItem } from './state';
import type { PersonalInfo, Resume, Section } from './types';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (value: string) => value.replace(/[&<>"']/g, ch => ESCAPES[ch]);

function contactParts(p: PersonalInfo) {
  const contact = [
    p.email.trim(),
    p.phone.trim(),
    [p.city.trim(), p.country.trim()].filter(Boolean).join(', '),
  ].filter(Boolean);
  const links = p.links
    .filter(l => l.url.trim() || l.label.trim())
    .map(l => [l.label.trim(), l.url.trim()].filter(Boolean).join(': '));
  return { contact, links };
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
      return `<div class="entry">${head ? `<p class="entry-head">${esc(head)}</p>` : ''}${metaLine([formatDateRange(item.startDate, item.endDate, item.current), item.location])}${list}</div>`;
    }
    case 'education': {
      if (!('institution' in item)) return '';
      const head = [item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' — ');
      if (!head) return '';
      return `<div class="entry"><p class="entry-head">${esc(head)}</p>${metaLine([formatDateRange(item.startDate, item.endDate)])}</div>`;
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
      return `<div class="entry">${head ? `<p class="entry-head">${esc(head)}</p>` : ''}${metaLine([formatDateRange(item.startDate, item.endDate)])}${item.description.trim() ? `<p class="body">${esc(item.description.trim())}</p>` : ''}</div>`;
    }
    default:
      return '';
  }
}

function skillsHtml(section: Section, chips: boolean): string {
  if (section.type !== 'skills') return '';
  const names = section.items.map(i => ('name' in i ? i.name.trim() : '')).filter(Boolean);
  if (!names.length) return '';
  if (chips) return `<div class="chips">${names.map(n => `<span class="chip">${esc(n)}</span>`).join('')}</div>`;
  return `<p class="skills-line">${names.map(esc).join(' <span class="dot">•</span> ')}</p>`;
}

function languagesHtml(section: Section): string {
  if (section.type !== 'languages') return '';
  const rows = section.items.map(item => {
    if (!('name' in item) || !item.name.trim()) return '';
    const level = 'proficiency' in item && item.proficiency ? esc(item.proficiency) : '';
    return `<p class="lang-row"><span>${esc(item.name.trim())}</span>${level ? `<span class="lang-level">${level}</span>` : ''}</p>`;
  }).filter(Boolean);
  if (!rows.length) return '';
  return `<div class="lang-list">${rows.join('')}</div>`;
}

function timelineRow(left: string, right: string): string {
  return `<div class="tl-row"><div class="tl-left">${left}</div><div class="tl-right">${right}</div></div>`;
}

function timelineSectionHtml(section: Section): string {
  if (section.type === 'summary') return '';
  const rows = section.items.map(item => {
    if (section.type === 'experience' && 'bullets' in item) {
      const range = formatDateRange(item.startDate, item.endDate, item.current);
      const heading = [item.title.trim(), item.company.trim()].filter(Boolean).join(' — ');
      const bullets = item.bullets.map(b => b.text.trim()).filter(Boolean);
      if (!range && !item.location.trim() && !heading && !bullets.length) return '';
      const left = `${range ? `<p>${esc(range)}</p>` : ''}${item.location.trim() ? `<p class="tl-loc">${esc(item.location.trim())}</p>` : ''}`;
      const right = `${heading ? `<p class="entry-head">${esc(heading)}</p>` : ''}${bullets.length ? `<ul>${bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}`;
      return timelineRow(left, right);
    }
    if (section.type === 'education' && 'institution' in item) {
      const range = formatDateRange(item.startDate, item.endDate);
      const heading = [item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' — ');
      if (!heading && !range) return '';
      return timelineRow(range ? `<p>${esc(range)}</p>` : '', heading ? `<p class="entry-head">${esc(heading)}</p>` : '');
    }
    if (section.type === 'volunteering' && 'organization' in item) {
      const range = formatDateRange(item.startDate, item.endDate);
      const heading = [item.role.trim(), item.organization.trim()].filter(Boolean).join(' — ');
      if (!heading && !item.description.trim() && !range) return '';
      const right = `${heading ? `<p class="entry-head">${esc(heading)}</p>` : ''}${item.description.trim() ? `<p class="body">${esc(item.description.trim())}</p>` : ''}`;
      return timelineRow(range ? `<p>${esc(range)}</p>` : '', right);
    }
    return '';
  }).filter(Boolean);
  return `<div class="entries">${rows.join('')}</div>`;
}

function sectionHtml(s: DocStyle, section: Section, tone: 'main' | 'aside' | 'sidebar'): string {
  const title = section.title || SECTION_META[section.type].label;
  let content = '';
  if (section.type === 'summary') {
    content = `<p class="body" style="white-space: pre-wrap">${esc(section.body.trim())}</p>`;
  } else if (section.type === 'skills') {
    content = skillsHtml(section, tone !== 'main' || Boolean(s.chip));
  } else if (section.type === 'languages') {
    content = languagesHtml(section);
  } else if (s.layout === 'timeline' && tone === 'main' && TIMELINE_SECTION_TYPES.includes(section.type)) {
    content = timelineSectionHtml(section);
  } else {
    content = `<div class="entries">${section.items.map(item => itemHtml(section, item)).join('')}</div>`;
  }
  if (!content) return '';
  return `<section>
      <h2>${esc(title)}</h2>
      ${content}
    </section>`;
}

function avatarHtml(s: DocStyle, photo: string, name: string): string {
  if (photo) return `<img class="photo" src="${photo}" alt="Profile photo" />`;
  if (!s.photoSlot) return '';
  return `<div class="photo-ph" role="img" aria-label="Profile photo placeholder">${esc(nameInitials(name))}</div>`;
}

function buildCss(s: DocStyle): string {
  const sb = s.sidebar;
  const aside = s.aside;
  const band = s.band;
  const tl = s.timeline;
  const chip = s.chip ?? { background: '#e2e8f0', text: '#334155' };
  const avatarSize = Math.round(s.photoSize * 0.34);

  const sidebarCss = sb ? `
  .page.layout-sidebar { padding: 0; display: flex; align-items: stretch; min-height: 1000px; overflow: hidden; }
  .sidebar { width: ${sb.width}; flex-shrink: 0; background: ${sb.background}; color: ${sb.text}; padding: ${sb.padding}; display: flex; flex-direction: column; gap: 18px; }
  .side-avatar { display: flex; justify-content: center; }
  .sidebar .photo, .sidebar .photo-ph { width: ${s.photoSize}px; height: ${s.photoSize}px; border-radius: 9999px; border: ${sb.photoBorder}; }
  .sidebar .photo { object-fit: cover; flex-shrink: 0; }
  .sidebar .photo-ph { font-size: ${avatarSize}px; background: rgba(255, 255, 255, 0.16); color: #ffffff; }
  .sidebar h2 { margin: 0 0 8px; padding-bottom: 4px; font-family: ${s.headingFont}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: ${sb.heading}; border-bottom: ${sb.headingBorder}; line-height: 1.3; }
  .sidebar .contact-list { display: flex; flex-direction: column; gap: 2px; }
  .sidebar .contact-list p { margin: 0; font-size: ${s.metaSize}px; line-height: 1.5; color: ${sb.text}; overflow-wrap: anywhere; }
  .sidebar .entry-head { color: #ffffff; }
  .sidebar .body, .sidebar .lang-row, .sidebar li { color: ${sb.text}; }
  .sidebar .meta, .sidebar .lang-level, .sidebar .tl-loc { color: ${sb.muted}; }
  .sidebar ul { color: ${sb.text}; }
  .sidebar .chip { background: ${sb.chipBackground}; color: ${sb.chipText}; }
  .page.layout-sidebar .main-col { flex: 1 1 auto; min-width: 0; padding: 28px 26px; display: flex; flex-direction: column; gap: ${s.sectionGap}px; }
  .page.layout-sidebar .main-col > header { margin-bottom: 0; }` : '';

  const splitCss = aside ? `
  .page.layout-split .cols { display: flex; align-items: flex-start; gap: 20px; }
  .page.layout-split .main-col { flex: 1 1 auto; min-width: 0; }
  .aside-col { width: ${aside.width}; flex-shrink: 0; background: ${aside.background}; border: ${aside.border}; border-radius: ${aside.radius}px; padding: ${aside.padding}; display: flex; flex-direction: column; gap: ${Math.max(8, s.sectionGap - 2)}px; }
  .aside-col h2 { font-size: ${s.headingSize - 0.5}px; }` : '';

  const bandCss = band ? `
  .page.layout-photo { padding: 0; overflow: hidden; }
  .band { background: ${band.background}; padding: ${band.padding}; display: flex; align-items: center; justify-content: space-between; gap: 20px; border-bottom: none; margin-bottom: 0; }
  .band-text { min-width: 0; flex: 1 1 auto; }
  .band .name { color: ${band.nameColor}; }
  .band .contact { color: ${band.textColor}; }
  .band .links { color: ${band.linkColor}; }
  .band .photo, .band .photo-ph { width: ${s.photoSize}px; height: ${s.photoSize}px; border-radius: 9999px; border: ${band.photoBorder}; }
  .band .photo { object-fit: cover; flex-shrink: 0; }
  .band .photo-ph { font-size: ${avatarSize}px; background: ${band.placeholderBackground}; color: #ffffff; }
  .page.layout-photo .content { padding: ${s.contentPadding ?? s.padding}; }` : '';

  const timelineCss = tl ? `
  .tl-row { display: grid; grid-template-columns: ${tl.cols}; column-gap: 14px; align-items: start; }
  .tl-left { font-size: ${s.metaSize}px; line-height: 1.5; font-weight: 600; color: ${tl.dateColor}; }
  .tl-left p { margin: 0; }
  .tl-left .tl-loc { color: ${tl.placeColor}; font-weight: 400; margin-top: 2px; }
  .tl-right { border-left: 2px solid ${tl.lineColor}; padding-left: 14px; min-width: 0; }
  .tl-right .entry-head { margin: 0; }` : '';

  return `
  * { box-sizing: border-box; }
  body { margin: 0; background: #e2e8f0; color: ${s.bodyColor}; font-family: ${s.fontFamily}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { max-width: 820px; margin: 24px auto; background: #ffffff; padding: ${s.padding}; box-shadow: 0 2px 12px rgba(15, 23, 42, 0.12); }
  header { border-bottom: ${s.headerBorder}; padding-bottom: ${s.headerPaddingBottom}px; margin-bottom: ${s.headerMarginBottom}px; }
  .head-row { display: flex; align-items: center; justify-content: space-between; gap: 18px; }
  .head-row .head-text { text-align: left; min-width: 0; flex: 1 1 auto; }
  .head-center { display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .head-center .head-text { text-align: center; }
  .head-text { text-align: ${s.headerAlign}; }
  .name { margin: 0; font-size: ${s.nameSize}px; font-weight: ${s.nameWeight}; letter-spacing: ${s.nameSpacing}; text-transform: ${s.nameTransform}; color: ${s.nameColor}; line-height: 1.15; }
  .contact { margin: 6px 0 0; font-size: ${s.contactSize}px; color: ${s.contactColor}; font-family: ${s.sans}; line-height: 1.45; }
  .links { margin: 2px 0 0; font-size: ${s.contactSize}px; color: ${s.linkColor}; font-family: ${s.sans}; line-height: 1.45; word-break: break-word; }
  .photo { width: ${s.photoSize}px; height: ${s.photoSize}px; object-fit: cover; flex-shrink: 0; border-radius: 10px; border: 1px solid #cbd5e1; }
  .head-center .photo { border-radius: 9999px; }
  .photo-ph { display: flex; align-items: center; justify-content: center; font-weight: 800; letter-spacing: 0.03em; flex-shrink: 0; user-select: none; width: ${s.photoSize}px; height: ${s.photoSize}px; border-radius: 10px; border: 1px solid #99f6e4; background: #ccfbf1; color: #0f766e; font-size: ${avatarSize}px; }
  .head-center .photo-ph { border-radius: 9999px; }
  .sections { display: flex; flex-direction: column; gap: ${s.sectionGap}px; }
  section { margin: 0; }
  h2 { margin: 0 0 ${s.headingMarginBottom}px; padding-bottom: ${s.headingPaddingBottom}px; font-family: ${s.headingFont}; font-size: ${s.headingSize}px; font-weight: 700; letter-spacing: ${s.headingSpacing}; text-transform: uppercase; color: ${s.headingColor}; border-bottom: ${s.headingBorder}; ${s.headingBorderLeft ? `border-left: ${s.headingBorderLeft}; padding-left: ${s.headingPaddingLeft ?? 0}px;` : ''} line-height: 1.3; }
  p { margin: 0; }
  .body { font-size: ${s.bodySize}px; color: ${s.bodyColor}; line-height: ${s.lineHeight}; }
  .meta { font-size: ${s.metaSize}px; color: ${s.metaColor}; line-height: 1.4; margin-top: 1px; }
  .entries { display: flex; flex-direction: column; gap: ${s.entryGap}px; }
  .entry-head { font-size: ${s.entryHeadingSize}px; font-weight: 700; color: ${s.entryHeadingColor}; line-height: 1.35; }
  ul { margin: 4px 0 0; padding-left: 18px; font-size: ${s.bodySize}px; color: ${s.bodyColor}; line-height: ${s.lineHeight}; }
  li { margin-bottom: 2px; }
  .skills-line { font-size: ${s.bodySize}px; color: ${s.bodyColor}; line-height: ${s.lineHeight}; }
  .skills-line .dot { color: #94a3b8; }
  .chips { display: flex; flex-wrap: wrap; gap: 5px; }
  .chip { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: ${s.bodySize - 0.5}px; line-height: 1.45; font-weight: 500; background: ${chip.background}; color: ${chip.text}; }
  .lang-list { display: flex; flex-direction: column; gap: 2px; }
  .lang-row { display: flex; justify-content: space-between; gap: 8px; font-size: ${s.bodySize}px; color: ${s.bodyColor}; line-height: ${s.lineHeight}; }
  .lang-level { color: ${s.metaColor}; font-size: ${s.metaSize}px; }${sidebarCss}${splitCss}${bandCss}${timelineCss}
  @media print {
    @page { margin: 0; }
    html, body { background: #ffffff; }
    .page { margin: 0; max-width: none; width: 100%; padding: ${s.printPadding}; box-shadow: none; }
    .page.layout-sidebar { min-height: 270mm; }
  }`;
}

/** Builds a standalone, self-contained HTML resume that prints cleanly to PDF. */
export function buildHtml(resume: Resume): string {
  const s = DOC_STYLES[resume.template] ?? DOC_STYLES[DEFAULT_TEMPLATE];
  const p = resume.personal;
  const name = p.fullName.trim() || 'Your Name';
  const { contact, links } = contactParts(p);
  const photo = isSafePhotoDataUrl(p.photo) ? p.photo : '';
  const visibleSections = resume.sections.filter(isSectionNonEmpty);

  const headText = `<div class="head-text">
        <h1 class="name">${esc(name)}</h1>
        ${contact.length ? `<p class="contact">${esc(contact.join('  |  '))}</p>` : ''}
        ${links.length ? `<p class="links">${esc(links.join('  |  '))}</p>` : ''}
      </div>`;

  let body = '';
  if (s.layout === 'sidebar' && s.sidebar) {
    const { main, aside } = splitSections(visibleSections, SIDEBAR_SECTION_TYPES);
    const rows = [...contact, ...links];
    const contactHtml = rows.length
      ? `<h2>Contact</h2>\n      <div class="contact-list">${rows.map(r => `<p>${esc(r)}</p>`).join('')}</div>`
      : '';
    body = `<article class="page layout-sidebar">
    <aside class="sidebar">
      <div class="side-avatar">${avatarHtml(s, photo, name)}</div>
      ${contactHtml}
      ${aside.map(section => sectionHtml(s, section, 'sidebar')).join('\n      ')}
    </aside>
    <div class="main-col">
      <header><h1 class="name">${esc(name)}</h1></header>
      <div class="sections">
      ${main.map(section => sectionHtml(s, section, 'main')).join('\n      ')}
      </div>
    </div>
  </article>`;
  } else if (s.band) {
    body = `<article class="page layout-photo">
    <header class="band">
      <div class="band-text">${headText}</div>
      ${avatarHtml(s, photo, name)}
    </header>
    <div class="content sections">
      ${visibleSections.map(section => sectionHtml(s, section, 'main')).join('\n      ')}
    </div>
  </article>`;
  } else {
    const showVisual = Boolean(photo) || s.photoSlot;
    const avatar = showVisual ? avatarHtml(s, photo, name) : '';
    const headerInner = showVisual
      ? (s.headerAlign === 'center'
        ? `<div class="head-center">${avatar}${headText}</div>`
        : `<div class="head-row">${headText}${avatar}</div>`)
      : headText;

    if (s.layout === 'two-column' && s.aside) {
      const { main, aside } = splitSections(visibleSections, SPLIT_ASIDE_SECTION_TYPES);
      body = `<article class="page layout-split">
    <header>${headerInner}</header>
    <div class="cols">
      <div class="main-col sections">
      ${main.map(section => sectionHtml(s, section, 'main')).join('\n      ')}
      </div>
      ${aside.length ? `<aside class="aside-col">
      ${aside.map(section => sectionHtml(s, section, 'aside')).join('\n      ')}
      </aside>` : ''}
    </div>
  </article>`;
    } else {
      body = `<article class="page layout-${s.layout}">
    <header>${headerInner}</header>
    <div class="sections">
      ${visibleSections.map(section => sectionHtml(s, section, 'main')).join('\n      ')}
    </div>
  </article>`;
    }
  }

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(name)} — Resume</title>
  <style>${buildCss(s)}</style>
</head>
<body>
  ${body}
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
      const meta = [formatDateRange(item.startDate, item.endDate, item.current), item.location.trim()].filter(Boolean).join('  |  ');
      if (meta) out.push(meta);
      if (bullets.length) out.push('', ...bullets.map(b => `- ${b}`));
      break;
    }
    case 'education': {
      if (!('institution' in item)) break;
      head([item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' — '));
      const meta = formatDateRange(item.startDate, item.endDate);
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
      const meta = formatDateRange(item.startDate, item.endDate);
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
  const { contact, links } = contactParts(p);
  if (contact.length) lines.push(contact.join(' | '));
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
