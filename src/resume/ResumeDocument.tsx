import type { CSSProperties, ReactNode } from 'react';
import { isSafePhotoDataUrl } from '../utils/image';
import { cn } from '../utils/cn';
import { DOC_STYLES, type DocStyle } from './docStyles';
import {
  SIDEBAR_SECTION_TYPES, SPLIT_ASIDE_SECTION_TYPES, TIMELINE_SECTION_TYPES,
  formatDateRange, nameInitials, splitSections,
} from './layout';
import { SECTION_META } from './schema';
import { DEFAULT_TEMPLATE } from './templates';
import { isSectionNonEmpty } from './validation';
import type { AnyItem } from './state';
import type { PersonalInfo, Resume, Section } from './types';

type Tone = 'main' | 'aside' | 'sidebar';

interface Palette {
  heading: string;
  meta: string;
  body: string;
}

function paletteFor(s: DocStyle, tone: Tone): Palette {
  if (tone === 'sidebar' && s.sidebar) {
    return { heading: '#ffffff', meta: s.sidebar.muted, body: s.sidebar.text };
  }
  return { heading: s.entryHeadingColor, meta: s.metaColor, body: s.bodyColor };
}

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

function PhotoAvatar({ s, photo, name, variant }: {
  s: DocStyle; photo: string; name: string; variant: 'header' | 'sidebar' | 'band';
}) {
  const size = s.photoSize;
  const centered = s.headerAlign === 'center' && variant === 'header';
  const circle = variant !== 'header' || centered;
  const border = variant === 'sidebar' && s.sidebar ? s.sidebar.photoBorder
    : variant === 'band' && s.band ? s.band.photoBorder
      : '1px solid #cbd5e1';
  const base: CSSProperties = {
    width: size,
    height: size,
    flexShrink: 0,
    borderRadius: circle ? 9999 : 10,
    border,
    objectFit: 'cover',
  };
  if (photo) return <img src={photo} alt="Profile photo" style={base} />;
  if (!s.photoSlot) return null;
  const placeholder: CSSProperties = {
    ...base,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 800,
    fontSize: Math.round(size * 0.34),
    letterSpacing: '0.03em',
    lineHeight: 1,
    userSelect: 'none',
    background: variant === 'sidebar' && s.sidebar ? 'rgba(255, 255, 255, 0.16)'
      : variant === 'band' && s.band ? s.band.placeholderBackground
        : '#ccfbf1',
    color: variant === 'sidebar' || variant === 'band' ? '#ffffff' : '#0f766e',
  };
  return <div role="img" aria-label="Profile photo placeholder" style={placeholder}>{nameInitials(name)}</div>;
}

function DateLine({ s, start, end, current, location, color }: {
  s: DocStyle; start: string; end: string; current?: boolean; location?: string; color?: string;
}) {
  const range = formatDateRange(start, end, current);
  const text = [range, location?.trim()].filter(Boolean).join('  |  ');
  return text
    ? <p style={{ fontSize: s.metaSize, color: color ?? s.metaColor, lineHeight: 1.4, marginTop: 1 }}>{text}</p>
    : null;
}

function EntryHeading({ s, color, children }: { s: DocStyle; color?: string; children: ReactNode }) {
  return <p style={{ fontSize: s.entryHeadingSize, fontWeight: 700, color: color ?? s.entryHeadingColor, lineHeight: 1.35 }}>{children}</p>;
}

function EntryBody({ s, section, item, palette }: { s: DocStyle; section: Section; item: AnyItem; palette: Palette }) {
  switch (section.type) {
    case 'experience': {
      if (!('bullets' in item)) return null;
      const heading = [item.title.trim(), item.company.trim()].filter(Boolean).join(' — ');
      const bullets = item.bullets.filter(b => b.text.trim());
      if (!heading && !bullets.length) return null;
      return <div className="pdf-avoid-break">
        {heading && <EntryHeading s={s} color={palette.heading}>{heading}</EntryHeading>}
        <DateLine s={s} start={item.startDate} end={item.endDate} current={item.current} location={item.location} color={palette.meta} />
        {bullets.length > 0 && <ul style={{ marginTop: 4, paddingLeft: 18, listStyleType: 'disc', fontSize: s.bodySize, color: palette.body, lineHeight: s.lineHeight }}>
          {bullets.map(b => <li key={b.id} style={{ marginBottom: 2 }}>{b.text}</li>)}
        </ul>}
      </div>;
    }
    case 'education': {
      if (!('institution' in item)) return null;
      const heading = [item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' — ');
      if (!heading) return null;
      return <div className="pdf-avoid-break">
        <EntryHeading s={s} color={palette.heading}>{heading}</EntryHeading>
        <DateLine s={s} start={item.startDate} end={item.endDate} color={palette.meta} />
      </div>;
    }
    case 'skills':
      return 'name' in item && item.name.trim()
        ? <span style={{ display: 'inline-block', marginRight: 6, fontSize: s.bodySize, color: palette.body }}>
            {item.name}{section.items[section.items.length - 1]?.id !== item.id ? ' •' : ''}
          </span>
        : null;
    case 'projects': {
      if (!('technologies' in item && 'link' in item && 'description' in item)) return null;
      if (!item.name.trim() && !item.description.trim() && !item.technologies.length) return null;
      const head = [item.name.trim(), item.link.trim()].filter(Boolean).join(' — ');
      return <div className="pdf-avoid-break">
        {head && <EntryHeading s={s} color={palette.heading}>{head}</EntryHeading>}
        {item.description.trim() && <p style={{ fontSize: s.bodySize, color: palette.body, lineHeight: s.lineHeight, marginTop: 2 }}>{item.description}</p>}
        {item.technologies.some(t => t.trim()) && <p style={{ fontSize: s.metaSize, color: palette.meta, marginTop: 2 }}>Technologies: {item.technologies.filter(Boolean).join(', ')}</p>}
      </div>;
    }
    case 'certifications': {
      if (!('credentialLink' in item && 'issuer' in item && 'date' in item)) return null;
      const head = [item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — ');
      if (!head && !item.credentialLink.trim()) return null;
      return <div className="pdf-avoid-break">
        {head && <EntryHeading s={s} color={palette.heading}>{head}</EntryHeading>}
        {item.credentialLink.trim() && <p style={{ fontSize: s.metaSize, color: palette.meta, wordBreak: 'break-word' }}>{item.credentialLink}</p>}
      </div>;
    }
    case 'languages':
      return 'name' in item && item.name.trim()
        ? <p style={{ fontSize: s.bodySize, color: palette.body, lineHeight: s.lineHeight }}>
            {item.name}{'proficiency' in item && item.proficiency ? ` — ${item.proficiency}` : ''}
          </p>
        : null;
    case 'awards': {
      if (!('issuer' in item && 'date' in item && 'description' in item)) return null;
      const head = [item.name.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' — ');
      return <div className="pdf-avoid-break">
        {head && <EntryHeading s={s} color={palette.heading}>{head}</EntryHeading>}
        {item.description.trim() && <p style={{ fontSize: s.bodySize, color: palette.body, lineHeight: s.lineHeight }}>{item.description}</p>}
      </div>;
    }
    case 'volunteering': {
      if (!('organization' in item && 'role' in item && 'description' in item)) return null;
      const head = [item.role.trim(), item.organization.trim()].filter(Boolean).join(' — ');
      return <div className="pdf-avoid-break">
        {head && <EntryHeading s={s} color={palette.heading}>{head}</EntryHeading>}
        <DateLine s={s} start={item.startDate} end={item.endDate} color={palette.meta} />
        {item.description.trim() && <p style={{ fontSize: s.bodySize, color: palette.body, lineHeight: s.lineHeight, marginTop: 2 }}>{item.description}</p>}
      </div>;
    }
    default:
      return null;
  }
}

function headingStyle(s: DocStyle, tone: Tone): CSSProperties {
  if (tone === 'sidebar' && s.sidebar) {
    return {
      fontFamily: s.headingFont, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.14em',
      textTransform: 'uppercase', color: s.sidebar.heading, borderBottom: s.sidebar.headingBorder,
      paddingBottom: 4, marginBottom: 8, lineHeight: 1.3,
    };
  }
  return {
    fontFamily: s.headingFont,
    fontSize: tone === 'aside' ? s.headingSize - 0.5 : s.headingSize,
    fontWeight: 700, letterSpacing: s.headingSpacing, textTransform: 'uppercase',
    color: s.headingColor, borderBottom: s.headingBorder,
    borderLeft: s.headingBorderLeft, paddingLeft: s.headingPaddingLeft,
    paddingBottom: s.headingPaddingBottom, marginBottom: s.headingMarginBottom, lineHeight: 1.3,
  };
}

function chipStyle(s: DocStyle, tone: Tone): CSSProperties {
  if (tone === 'sidebar' && s.sidebar) {
    return {
      display: 'inline-block', padding: '2px 8px', borderRadius: 9999,
      fontSize: s.bodySize - 0.5, lineHeight: 1.45, fontWeight: 500,
      background: s.sidebar.chipBackground, color: s.sidebar.chipText,
    };
  }
  const chip = s.chip ?? { background: '#e2e8f0', text: '#334155' };
  return {
    display: 'inline-block', padding: '2px 8px', borderRadius: 9999,
    fontSize: s.bodySize - 0.5, lineHeight: 1.45, fontWeight: 500,
    background: chip.background, color: chip.text,
  };
}

function TimelineEntry({ s, section, item }: { s: DocStyle; section: Section; item: AnyItem }) {
  const tl = s.timeline;
  if (!tl) return null;
  let left: ReactNode = null;
  let right: ReactNode = null;

  if (section.type === 'experience' && 'bullets' in item) {
    const range = formatDateRange(item.startDate, item.endDate, item.current);
    const heading = [item.title.trim(), item.company.trim()].filter(Boolean).join(' — ');
    const bullets = item.bullets.filter(b => b.text.trim());
    if (!range && !item.location.trim() && !heading && !bullets.length) return null;
    left = <>
      {range && <p style={{ fontWeight: 700 }}>{range}</p>}
      {item.location.trim() && <p style={{ color: tl.placeColor, marginTop: 2, fontWeight: 400 }}>{item.location.trim()}</p>}
    </>;
    right = <>
      {heading && <EntryHeading s={s}>{heading}</EntryHeading>}
      {bullets.length > 0 && <ul style={{ marginTop: 4, paddingLeft: 16, listStyleType: 'disc', fontSize: s.bodySize, color: s.bodyColor, lineHeight: s.lineHeight }}>
        {bullets.map(b => <li key={b.id} style={{ marginBottom: 2 }}>{b.text}</li>)}
      </ul>}
    </>;
  } else if (section.type === 'education' && 'institution' in item) {
    const range = formatDateRange(item.startDate, item.endDate);
    const heading = [item.degree.trim(), item.field.trim(), item.institution.trim()].filter(Boolean).join(' — ');
    if (!heading && !range) return null;
    left = range ? <p style={{ fontWeight: 700 }}>{range}</p> : null;
    right = heading ? <EntryHeading s={s}>{heading}</EntryHeading> : null;
  } else if (section.type === 'volunteering' && 'organization' in item) {
    const range = formatDateRange(item.startDate, item.endDate);
    const heading = [item.role.trim(), item.organization.trim()].filter(Boolean).join(' — ');
    if (!heading && !item.description.trim() && !range) return null;
    left = range ? <p style={{ fontWeight: 700 }}>{range}</p> : null;
    right = <>
      {heading && <EntryHeading s={s}>{heading}</EntryHeading>}
      {item.description.trim() && <p style={{ fontSize: s.bodySize, color: s.bodyColor, lineHeight: s.lineHeight, marginTop: 2 }}>{item.description}</p>}
    </>;
  }

  return <div className="pdf-avoid-break" style={{ display: 'grid', gridTemplateColumns: tl.cols, columnGap: 14, alignItems: 'start' }}>
    <div style={{ fontSize: s.metaSize, color: tl.dateColor, lineHeight: 1.5, fontWeight: 600 }}>{left}</div>
    <div style={{ borderLeft: `2px solid ${tl.lineColor}`, paddingLeft: 14, minWidth: 0 }}>{right}</div>
  </div>;
}

function SectionBlock({ s, section, tone }: { s: DocStyle; section: Section; tone: Tone }) {
  const palette = paletteFor(s, tone);
  const title = section.title || SECTION_META[section.type].label;

  let content: ReactNode;
  if (section.type === 'summary') {
    content = <p style={{ fontSize: s.bodySize, color: palette.body, lineHeight: s.lineHeight, whiteSpace: 'pre-wrap' }}>{section.body}</p>;
  } else if (section.type === 'skills') {
    const names = section.items.map(i => ('name' in i ? i.name.trim() : '')).filter(Boolean);
    const useChips = tone !== 'main' || Boolean(s.chip);
    content = useChips
      ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {names.map((name, index) => <span key={index} style={chipStyle(s, tone)}>{name}</span>)}
        </div>
      : <div>
          {names.map((name, index) => <span key={index} style={{ display: 'inline-block', marginRight: 6, fontSize: s.bodySize, color: palette.body, lineHeight: s.lineHeight }}>
            {name}{index < names.length - 1 ? ' •' : ''}
          </span>)}
        </div>;
  } else if (section.type === 'languages') {
    content = <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {section.items.map(item => 'name' in item && item.name.trim()
        ? <p key={item.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: s.bodySize, color: palette.body, lineHeight: s.lineHeight }}>
            <span>{item.name.trim()}</span>
            {'proficiency' in item && item.proficiency && <span style={{ color: palette.meta, fontSize: s.metaSize }}>{item.proficiency}</span>}
          </p>
        : null)}
    </div>;
  } else if (s.layout === 'timeline' && tone === 'main' && TIMELINE_SECTION_TYPES.includes(section.type)) {
    content = <div style={{ display: 'flex', flexDirection: 'column', gap: s.entryGap }}>
      {section.items.map(item => <TimelineEntry key={item.id} s={s} section={section} item={item} />)}
    </div>;
  } else {
    content = <div style={{ display: 'flex', flexDirection: 'column', gap: s.entryGap }}>
      {section.items.map(item => <EntryBody key={item.id} s={s} section={section} item={item} palette={palette} />)}
    </div>;
  }

  return <section>
    <h3 style={headingStyle(s, tone)}>{title}</h3>
    {content}
  </section>;
}

function HeaderText({ s, resume, light }: { s: DocStyle; resume: Resume; light?: boolean }) {
  const p = resume.personal;
  const { contact, links } = contactParts(p);
  const nameColor = light && s.band ? s.band.nameColor : s.nameColor;
  const contactColor = light && s.band ? s.band.textColor : s.contactColor;
  const linkColor = light && s.band ? s.band.linkColor : s.linkColor;
  return <>
    <h2 style={{
      fontSize: s.nameSize, fontWeight: s.nameWeight, letterSpacing: s.nameSpacing,
      textTransform: s.nameTransform, color: nameColor, lineHeight: 1.15, margin: 0,
    }}>
      {p.fullName.trim() || 'Your Name'}
    </h2>
    {contact.length > 0 && (
      <p style={{ marginTop: 6, fontSize: s.contactSize, color: contactColor, fontFamily: s.sans, lineHeight: 1.45 }}>
        {contact.join('  |  ')}
      </p>
    )}
    {links.length > 0 && (
      <p style={{ marginTop: 2, fontSize: s.contactSize, color: linkColor, fontFamily: s.sans, lineHeight: 1.45, wordBreak: 'break-word' }}>
        {links.join('  |  ')}
      </p>
    )}
  </>;
}

function StandardHeader({ s, resume, photo }: { s: DocStyle; resume: Resume; photo: string }) {
  const name = resume.personal.fullName.trim() || 'Your Name';
  const centered = s.headerAlign === 'center';
  const showVisual = Boolean(photo) || s.photoSlot;
  return <header style={{ borderBottom: s.headerBorder, paddingBottom: s.headerPaddingBottom, marginBottom: s.headerMarginBottom }}>
    {showVisual ? (
      centered ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <PhotoAvatar s={s} photo={photo} name={name} variant="header" />
          <div style={{ textAlign: 'center' }}><HeaderText s={s} resume={resume} /></div>
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 18 }}>
          <div style={{ minWidth: 0, flex: '1 1 auto', textAlign: 'left' }}><HeaderText s={s} resume={resume} /></div>
          <PhotoAvatar s={s} photo={photo} name={name} variant="header" />
        </div>
      )
    ) : (
      <div style={{ textAlign: s.headerAlign }}><HeaderText s={s} resume={resume} /></div>
    )}
  </header>;
}

function EmptyPreview() {
  return <div className="py-12 text-center font-sans">
    <p className="text-sm font-semibold text-slate-700">Your preview is empty</p>
    <p className="mt-1 text-xs text-slate-500">Fill in your details on the left and they will appear here instantly.</p>
  </div>;
}

function SidebarContact({ s, p }: { s: DocStyle; p: PersonalInfo }) {
  const sb = s.sidebar;
  if (!sb) return null;
  const { contact, links } = contactParts(p);
  const rows = [...contact, ...links];
  if (!rows.length) return null;
  return <div>
    <h3 style={headingStyle(s, 'sidebar')}>Contact</h3>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {rows.map((row, index) => <p key={index} style={{ fontSize: s.metaSize, color: sb.text, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{row}</p>)}
    </div>
  </div>;
}

/**
 * Reusable template-aware rendering component.
 * Renders React text nodes only — never unsanitized HTML.
 */
export function ResumeDocument({ resume, printMode = false }: { resume: Resume; printMode?: boolean }) {
  const s = DOC_STYLES[resume.template] ?? DOC_STYLES[DEFAULT_TEMPLATE];
  const p = resume.personal;
  const { contact, links } = contactParts(p);
  const name = p.fullName.trim() || 'Your Name';
  const photo = isSafePhotoDataUrl(p.photo) ? p.photo : '';
  const visibleSections = resume.sections.filter(isSectionNonEmpty);
  const hasAnything = Boolean(p.fullName.trim() || contact.length || links.length || visibleSections.length);

  const articleStyle: CSSProperties = {
    fontFamily: s.fontFamily,
    backgroundColor: '#ffffff',
    color: '#0f172a',
    printColorAdjust: 'exact',
    WebkitPrintColorAdjust: 'exact',
  };

  const banner = resume.isFictionalSample && !printMode ? (
    <div className="mx-3 mt-3 border border-amber-300 bg-amber-50 px-3 py-1.5 font-sans text-[10px] font-bold uppercase tracking-wider text-amber-900">
      Fictional sample data — replace with your own details
    </div>
  ) : null;

  const commonClass = cn('w-full bg-white text-slate-900', printMode ? 'rounded-none border-0' : 'rounded-sm border border-slate-200');

  // ---- Sidebar layout: full-bleed dark aside + main column -----------------
  if (s.layout === 'sidebar' && s.sidebar) {
    const sb = s.sidebar;
    const { main, aside } = splitSections(visibleSections, SIDEBAR_SECTION_TYPES);
    return <article aria-label="Resume preview" className={commonClass} style={{ ...articleStyle, padding: 0 }}>
      {banner}
      <div style={{ display: 'flex', alignItems: 'stretch', minHeight: printMode ? '296mm' : 1000 }}>
        <aside style={{ width: sb.width, flexShrink: 0, background: sb.background, color: sb.text, padding: sb.padding, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <PhotoAvatar s={s} photo={photo} name={name} variant="sidebar" />
          </div>
          <SidebarContact s={s} p={p} />
          {aside.map(section => <SectionBlock key={section.id} s={s} section={section} tone="sidebar" />)}
        </aside>
        <div style={{ flex: '1 1 auto', minWidth: 0, padding: '28px 26px', display: 'flex', flexDirection: 'column', gap: s.sectionGap }}>
          <header style={{ borderBottom: s.headerBorder, paddingBottom: s.headerPaddingBottom, marginBottom: 2 }}>
            <h2 style={{
              fontSize: s.nameSize, fontWeight: s.nameWeight, letterSpacing: s.nameSpacing,
              textTransform: s.nameTransform, color: s.nameColor, lineHeight: 1.15, margin: 0,
            }}>
              {name}
            </h2>
          </header>
          {!hasAnything
            ? <EmptyPreview />
            : main.map(section => <SectionBlock key={section.id} s={s} section={section} tone="main" />)}
        </div>
      </div>
    </article>;
  }

  // ---- Photo header band layout -------------------------------------------
  if (s.band) {
    const { band } = s;
    return <article aria-label="Resume preview" className={commonClass} style={{ ...articleStyle, padding: 0, overflow: 'hidden' }}>
      {banner}
      <header style={{ background: band.background, padding: band.padding, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20 }}>
        <div style={{ minWidth: 0, flex: '1 1 auto', textAlign: 'left' }}>
          <HeaderText s={s} resume={resume} light />
        </div>
        <PhotoAvatar s={s} photo={photo} name={name} variant="band" />
      </header>
      <div style={{ padding: s.contentPadding ?? s.padding, display: 'flex', flexDirection: 'column', gap: s.sectionGap }}>
        {!hasAnything
          ? <EmptyPreview />
          : visibleSections.map(section => <SectionBlock key={section.id} s={s} section={section} tone="main" />)}
      </div>
    </article>;
  }

  // ---- Two-column split layout --------------------------------------------
  if (s.layout === 'two-column' && s.aside) {
    const { aside: asideStyle } = s;
    const { main, aside } = splitSections(visibleSections, SPLIT_ASIDE_SECTION_TYPES);
    return <article aria-label="Resume preview" className={commonClass} style={{ ...articleStyle, padding: printMode ? s.printPadding : s.padding }}>
      {banner}
      <StandardHeader s={s} resume={resume} photo={photo} />
      {!hasAnything ? <EmptyPreview /> : (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20 }}>
          <div style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: s.sectionGap }}>
            {main.map(section => <SectionBlock key={section.id} s={s} section={section} tone="main" />)}
          </div>
          {aside.length > 0 && (
            <aside style={{
              width: asideStyle.width, flexShrink: 0, background: asideStyle.background,
              border: asideStyle.border, borderRadius: asideStyle.radius, padding: asideStyle.padding,
              display: 'flex', flexDirection: 'column', gap: s.sectionGap - 2,
            }}>
              {aside.map(section => <SectionBlock key={section.id} s={s} section={section} tone="aside" />)}
            </aside>
          )}
        </div>
      )}
    </article>;
  }

  // ---- Single column & timeline layouts -----------------------------------
  return <article aria-label="Resume preview" className={commonClass} style={{ ...articleStyle, padding: printMode ? s.printPadding : s.padding }}>
    {banner}
    <StandardHeader s={s} resume={resume} photo={photo} />
    {!hasAnything ? <EmptyPreview /> : (
      <div style={{ display: 'flex', flexDirection: 'column', gap: s.sectionGap }}>
        {visibleSections.map(section => <SectionBlock key={section.id} s={s} section={section} tone="main" />)}
      </div>
    )}
  </article>;
}
