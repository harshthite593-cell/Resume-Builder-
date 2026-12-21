import { isSafePhotoDataUrl } from '../utils/image';
import { cn } from '../utils/cn';
import { DOC_STYLES, type DocStyle } from './docStyles';
import { SECTION_META } from './schema';
import { DEFAULT_TEMPLATE } from './templates';
import { isSectionNonEmpty } from './validation';
import type { AnyItem } from './state';
import type { CSSProperties, ReactNode } from 'react';
import type { Resume, Section } from './types';

function DateLine({ s, start, end, current, location }: { s: DocStyle; start: string; end: string; current?: boolean; location?: string }) {
  const range = [start.trim(), current ? 'Present' : end.trim()].filter(Boolean).join(' – ');
  const text = [range, location?.trim()].filter(Boolean).join('  |  ');
  return text
    ? <p style={{ fontSize: s.metaSize, color: s.metaColor, lineHeight: 1.4, marginTop: 1 }}>{text}</p>
    : null;
}

function EntryHeading({ s, children }: { s: DocStyle; children: ReactNode }) {
  return <p style={{ fontSize: s.entryHeadingSize, fontWeight: 700, color: s.entryHeadingColor, lineHeight: 1.35 }}>{children}</p>;
}

function EntryBody({ s, section, item }: { s: DocStyle; section: Section; item: AnyItem }) {
  switch (section.type) {
    case 'experience': {
      if (!('bullets' in item)) return null;
      const heading = [item.title.trim(), item.company.trim()].filter(Boolean).join(' — ');
      const bullets = item.bullets.filter(b => b.text.trim());
      if (!heading && !bullets.length) return null;
      return <div>
        {heading && <EntryHeading s={s}>{heading}</EntryHeading>}
        <DateLine s={s} start={item.startDate} end={item.endDate} current={item.current} location={item.location} />
        {bullets.length > 0 && <ul style={{ marginTop: 4, paddingLeft: 18, listStyleType: 'disc', fontSize: s.bodySize, color: s.bodyColor, lineHeight: s.lineHeight }}>
          {bullets.map(b => <li key={b.id} style={{ marginBottom: 2 }}>{b.text}</li>)}
        </ul>}
      </div>;
    }
    case 'education': {
      if (!('institution' in item)) return null;
      const heading = [item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' — ');
      if (!heading) return null;
      return <div>
        <EntryHeading s={s}>{heading}</EntryHeading>
        <DateLine s={s} start={item.startDate} end={item.endDate} />
      </div>;
    }
    case 'skills':
      return 'name' in item && item.name.trim()
        ? <span style={{ display: 'inline-block', marginRight: 6, fontSize: s.bodySize, color: s.bodyColor }}>
            {item.name}{section.items[section.items.length - 1]?.id !== item.id ? ' •' : ''}
          </span>
        : null;
    case 'projects': {
      if (!('technologies' in item && 'link' in item && 'description' in item)) return null;
      if (!item.name.trim() && !item.description.trim() && !item.technologies.length) return null;
      const head = [item.name.trim(), item.link.trim()].filter(Boolean).join(' — ');
      return <div>
        {head && <EntryHeading s={s}>{head}</EntryHeading>}
        {item.description.trim() && <p style={{ fontSize: s.bodySize, color: s.bodyColor, lineHeight: s.lineHeight, marginTop: 2 }}>{item.description}</p>}
        {item.technologies.some(t => t.trim()) && <p style={{ fontSize: s.metaSize, color: s.metaColor, marginTop: 2 }}>Technologies: {item.technologies.filter(Boolean).join(', ')}</p>}
      </div>;
    }
    case 'certifications': {
      if (!('credentialLink' in item && 'issuer' in item && 'date' in item)) return null;
      const head = [item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — ');
      if (!head && !item.credentialLink.trim()) return null;
      return <div>
        {head && <EntryHeading s={s}>{head}</EntryHeading>}
        {item.credentialLink.trim() && <p style={{ fontSize: s.metaSize, color: s.metaColor }}>{item.credentialLink}</p>}
      </div>;
    }
    case 'languages':
      return 'name' in item && item.name.trim()
        ? <p style={{ fontSize: s.bodySize, color: s.bodyColor, lineHeight: s.lineHeight }}>
            {item.name}{'proficiency' in item && item.proficiency ? ` — ${item.proficiency}` : ''}
          </p>
        : null;
    case 'awards': {
      if (!('issuer' in item && 'date' in item && 'description' in item)) return null;
      const head = [item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — ');
      return <div>
        {head && <EntryHeading s={s}>{head}</EntryHeading>}
        {item.description.trim() && <p style={{ fontSize: s.bodySize, color: s.bodyColor, lineHeight: s.lineHeight }}>{item.description}</p>}
      </div>;
    }
    case 'volunteering': {
      if (!('organization' in item && 'role' in item && 'description' in item)) return null;
      const head = [item.role.trim(), item.organization.trim()].filter(Boolean).join(' — ');
      return <div>
        {head && <EntryHeading s={s}>{head}</EntryHeading>}
        <DateLine s={s} start={item.startDate} end={item.endDate} />
        {item.description.trim() && <p style={{ fontSize: s.bodySize, color: s.bodyColor, lineHeight: s.lineHeight, marginTop: 2 }}>{item.description}</p>}
      </div>;
    }
    default:
      return null;
  }
}

/**
 * Reusable template-aware rendering component.
 * Renders React text nodes only — never unsanitized HTML.
 */
export function ResumeDocument({ resume, printMode = false }: { resume: Resume; printMode?: boolean }) {
  const s = DOC_STYLES[resume.template] ?? DOC_STYLES[DEFAULT_TEMPLATE];
  const p = resume.personal;
  const contact = [
    p.email.trim(),
    p.phone.trim(),
    [p.city.trim(), p.country.trim()].filter(Boolean).join(', '),
  ].filter(Boolean);
  const linkTexts = p.links.filter(l => l.url.trim() || l.label.trim())
    .map(l => [l.label.trim(), l.url.trim()].filter(Boolean).join(': '));
  const visibleSections = resume.sections.filter(isSectionNonEmpty);
  const hasAnything = Boolean(p.fullName.trim() || contact.length || visibleSections.length);
  const photo = isSafePhotoDataUrl(p.photo) ? p.photo : '';
  const centered = s.headerAlign === 'center';
  const photoStyle: CSSProperties = {
    width: s.photoSize,
    height: s.photoSize,
    objectFit: 'cover',
    flexShrink: 0,
    borderRadius: centered ? '9999px' : 8,
    border: '1px solid #cbd5e1',
  };

  const headerText = <>
    <h2 style={{
      fontSize: s.nameSize, fontWeight: s.nameWeight, letterSpacing: s.nameSpacing,
      textTransform: s.nameTransform, color: s.nameColor, lineHeight: 1.15, margin: 0,
    }}>
      {p.fullName.trim() || 'Your Name'}
    </h2>
    {contact.length > 0 && (
      <p style={{ marginTop: 6, fontSize: s.contactSize, color: s.contactColor, fontFamily: s.sans }}>
        {contact.join('  |  ')}
      </p>
    )}
    {linkTexts.length > 0 && (
      <p style={{ marginTop: 2, fontSize: s.contactSize, color: s.linkColor, fontFamily: s.sans, wordBreak: 'break-word' }}>
        {linkTexts.join('  |  ')}
      </p>
    )}
  </>;

  return <article
    aria-label="Resume preview"
    className={cn('w-full bg-white text-slate-900', printMode ? 'rounded-none border-0' : 'rounded-sm border border-slate-200')}
    style={{ fontFamily: s.fontFamily, padding: printMode ? 0 : s.padding }}
  >
    {resume.isFictionalSample && !printMode && (
      <div className="mb-5 border border-amber-300 bg-amber-50 px-3 py-1.5 font-sans text-[10px] font-bold uppercase tracking-wider text-amber-900">
        Fictional sample data — replace with your own details
      </div>
    )}
    <header style={{ borderBottom: s.headerBorder, paddingBottom: s.headerPaddingBottom, marginBottom: s.headerMarginBottom }}>
      {photo ? (
        centered ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <img src={photo} alt="Profile photo" style={photoStyle} />
            <div style={{ textAlign: 'center' }}>{headerText}</div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 18 }}>
            <div style={{ minWidth: 0, flex: '1 1 auto', textAlign: 'left' }}>{headerText}</div>
            <img src={photo} alt="Profile photo" style={photoStyle} />
          </div>
        )
      ) : (
        <div style={{ textAlign: s.headerAlign }}>{headerText}</div>
      )}
    </header>

    {!hasAnything ? (
      <div className="py-12 text-center font-sans">
        <p className="text-sm font-semibold text-slate-700">Your preview is empty</p>
        <p className="mt-1 text-xs text-slate-500">Fill in your details on the left and they will appear here instantly.</p>
      </div>
    ) : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: s.sectionGap }}>
        {visibleSections.map(section => (
          <section key={section.id}>
            <h3 style={{
              fontFamily: s.headingFont, fontSize: s.headingSize, fontWeight: 700, letterSpacing: s.headingSpacing,
              textTransform: 'uppercase', color: s.headingColor, borderBottom: s.headingBorder,
              paddingBottom: s.headingPaddingBottom, marginBottom: s.headingMarginBottom, lineHeight: 1.3,
            }}>
              {section.title || SECTION_META[section.type].label}
            </h3>
            {section.type === 'summary' ? (
              <p style={{ fontSize: s.bodySize, color: s.bodyColor, lineHeight: s.lineHeight, whiteSpace: 'pre-wrap' }}>{section.body}</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: s.entryGap }}>
                {section.items.map(item => <EntryBody key={item.id} s={s} section={section} item={item} />)}
              </div>
            )}
          </section>
        ))}
      </div>
    )}
  </article>;
}
