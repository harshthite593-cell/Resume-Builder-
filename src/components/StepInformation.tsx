import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, ImagePlus, Lightbulb, Plus } from 'lucide-react';
import { PROFICIENCY_LEVELS, SECTION_META, SECTION_TYPES } from '../resume/schema';
import { ResumePreview } from './ResumePreview';
import { fileToResizedPhoto } from '../utils/image';
import {
  addBullet, addItem, addLink, addSection, moveBullet, moveItem,
  moveLink, moveSection, removeBullet, removeItem, removeLink, removeSection,
  renameSection, setSummaryBody, setTemplate, updateBullet, updateItem,
  updateLink, updatePersonal,
} from '../resume/state';
import { compareSimpleDates, isSectionNonEmpty, isValidEmail, isValidUrl } from '../resume/validation';
import type { AnyItem } from '../resume/state';
import type { Direction, Resume, Section, SectionType } from '../resume/types';
import { cn } from '../utils/cn';
import { TemplateSwitcher } from './TemplatePicker';
import {
  Btn, CheckboxField, EmptyState, OrderControls, SectionHeader, SelectField,
  TextField, TextAreaField,
} from './ui';

type EditFn = (apply: (r: Resume) => Resume, key?: string) => void;
type StepKey = SectionType | 'personal';

const SINGULAR: Record<SectionType, string> = {
  summary: 'summary', experience: 'role', education: 'education entry', skills: 'skill',
  projects: 'project', certifications: 'certification', languages: 'language',
  awards: 'award', volunteering: 'volunteering entry',
};

const SECTION_TIPS: Record<SectionType, string> = {
  summary: 'Write 2–3 sentences: who you are, what you do best, and the role you want. Example: “Detail-oriented analyst with 2 years of experience turning data into clear decisions, seeking a junior product role.”',
  experience: 'Start each bullet with an action verb and add a number when you can (e.g. “Reduced report time by 4 hours/week”). No work experience yet? Skip this section and highlight Education or Projects instead.',
  education: 'List your most recent qualification first. Students can put their expected graduation date as the end date.',
  skills: 'List 5–10 skills and tools that appear in the job descriptions you are targeting. Short names work best (e.g. Excel, Figma, Python).',
  projects: 'Describe what you built, the tools you used, and the result. Class projects, hobbies, and open-source work all count.',
  certifications: 'Add the certificate name, who issued it, and the year. A link to verify the credential is a nice bonus.',
  languages: 'Add languages you speak and your level. This is optional but helpful for international roles.',
  awards: 'Honours, scholarships, or recognition that show your strengths. One short line on why you received it is enough.',
  volunteering: 'Community work, clubs, or unpaid roles that show your skills and character.',
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function ItemFrame({ label, index, total, onMove, onRemove, children }: {
  label: string; index: number; total: number; onMove: (d: Direction) => void; onRemove: () => void; children: ReactNode;
}) {
  return <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 sm:p-4">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
      <span className="text-xs font-bold text-slate-800">{label} {index + 1}</span>
      <div className="flex items-center gap-1.5">
        <OrderControls label={`${label} ${index + 1}`} index={index} total={total} onMove={onMove} />
        <button type="button" onClick={onRemove} aria-label={`Remove ${label} ${index + 1}`}
          title={`Remove ${label} ${index + 1}`}
          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
          Remove
        </button>
      </div>
    </div>
    {children}
  </div>;
}

export function StepInformation({ resume, onEdit, focusTarget, onClearFocus, onFinish }: {
  resume: Resume;
  onEdit: EditFn;
  focusTarget: StepKey | null;
  onClearFocus: () => void;
  onFinish: () => void;
}) {
  const [activeKey, setActiveKey] = useState<StepKey>(focusTarget ?? 'personal');
  const [highlight, setHighlight] = useState<StepKey | null>(null);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const sectionNavRef = useRef<HTMLElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const dataUrl = await fileToResizedPhoto(file, 240, 0.82);
      onEdit(r => updatePersonal(r, { photo: dataUrl }));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not use that image. Please try a JPG or PNG.');
    } finally {
      setPhotoBusy(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const activeSection = resume.sections.find(s => s.type === activeKey) ?? null;
  const effectiveKey: StepKey = activeKey === 'personal' || activeSection ? activeKey : 'personal';

  // Keep the active section chip visible when the navigator scrolls horizontally on phones.
  useEffect(() => {
    const activeChip = sectionNavRef.current?.querySelector('[aria-current="step"]');
    activeChip?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [effectiveKey]);

  // Jump to and briefly highlight the section requested from the preview page.
  useEffect(() => {
    if (!focusTarget) return;
    setActiveKey(focusTarget);
    setHighlight(focusTarget);
    const scrollTimer = setTimeout(() => cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    const clearTimer = setTimeout(() => { setHighlight(null); onClearFocus(); }, 2400);
    return () => { clearTimeout(scrollTimer); clearTimeout(clearTimer); };
  }, [focusTarget, onClearFocus]);

  const emailError = resume.personal.email.trim() && !isValidEmail(resume.personal.email)
    ? 'Enter a valid email, e.g. name@example.com (you can keep typing).' : undefined;

  const steps: { key: StepKey; label: string; done: boolean }[] = [
    {
      key: 'personal',
      label: 'Personal details',
      done: Boolean(resume.personal.fullName.trim() && resume.personal.email.trim()),
    },
    ...resume.sections.map(section => ({
      key: section.type as StepKey,
      label: section.title || SECTION_META[section.type].label,
      done: isSectionNonEmpty(section),
    })),
  ];
  const stepIndex = steps.findIndex(s => s.key === effectiveKey);
  const prevStep = steps[stepIndex - 1];
  const nextStep = steps[stepIndex + 1];
  const doneCount = steps.filter(s => s.done).length;

  const renderItemFields = (section: Section, item: AnyItem) => {
    const upd = (patch: Parameters<typeof updateItem>[3], field: string) =>
      onEdit(r => updateItem(r, section.id, item.id, patch), `item-${item.id}-${field}`);
    const id = item.id;

    switch (section.type) {
      case 'experience': {
        if (!('bullets' in item)) return null;
        const dateError = !item.current && compareSimpleDates(item.startDate, item.endDate) === 1
          ? 'End date is before the start date.' : undefined;
        return <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField id={`exp-title-${id}`} label="Job title" value={item.title} onChange={v => upd({ title: v }, 'title')} placeholder="e.g. Junior Analyst" />
            <TextField id={`exp-company-${id}`} label="Company" value={item.company} onChange={v => upd({ company: v }, 'company')} placeholder="e.g. Example Co." />
            <TextField id={`exp-location-${id}`} label="Location" value={item.location} onChange={v => upd({ location: v }, 'location')} placeholder="City, Country or Remote" />
            <div className="grid grid-cols-2 gap-2">
              <TextField id={`exp-start-${id}`} label="Start date" value={item.startDate} onChange={v => upd({ startDate: v }, 'startDate')} placeholder="e.g. 2023-06" />
              <TextField id={`exp-end-${id}`} label="End date" value={item.endDate} error={dateError}
                onChange={v => upd({ endDate: v }, 'endDate')} placeholder={item.current ? 'Current' : 'e.g. 2025-01'} />
            </div>
          </div>
          <CheckboxField id={`exp-current-${id}`} label="I currently work here"
            checked={item.current}
            onChange={v => onEdit(r => updateItem(r, section.id, item.id, { current: v, endDate: v ? '' : item.endDate }), `item-${id}-current`)} />
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">What did you achieve? (one achievement per line)</p>
            {item.bullets.length === 0 && <EmptyState message="No achievements yet. Add one to describe your impact." />}
            {item.bullets.map((bullet, bi) => <div key={bullet.id} className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-1.5">
              <div className="w-full sm:min-w-[180px] sm:flex-1">
                <TextField id={`bullet-${bullet.id}`} label={`Achievement ${bi + 1}`} value={bullet.text}
                  onChange={v => onEdit(r => updateBullet(r, section.id, item.id, bullet.id, v), `bullet-${bullet.id}`)}
                  placeholder="e.g. Cut weekly report time by 4 hours with a reusable template" />
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <OrderControls label={`achievement ${bi + 1}`} index={bi} total={item.bullets.length}
                  onMove={d => onEdit(r => moveBullet(r, section.id, item.id, bullet.id, d))} />
                <button type="button" onClick={() => onEdit(r => removeBullet(r, section.id, item.id, bullet.id))}
                  aria-label={`Remove achievement ${bi + 1}`} title={`Remove achievement ${bi + 1}`}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
                  Remove
                </button>
              </div>
            </div>)}
            <Btn size="sm" variant="secondary" onClick={() => onEdit(r => addBullet(r, section.id, item.id))}>
              <Plus size={13} aria-hidden="true" /> Add achievement
            </Btn>
          </div>
        </div>;
      }
      case 'education': {
        if (!('institution' in item)) return null;
        const dateError = compareSimpleDates(item.startDate, item.endDate) === 1 ? 'End date is before the start date.' : undefined;
        return <div className="grid gap-3 sm:grid-cols-2">
          <TextField id={`edu-institution-${id}`} label="School / university" value={item.institution} onChange={v => upd({ institution: v }, 'institution')} placeholder="e.g. Example University" />
          <TextField id={`edu-degree-${id}`} label="Degree" value={item.degree} onChange={v => upd({ degree: v }, 'degree')} placeholder="e.g. BSc / BA / Diploma" />
          <TextField id={`edu-field-${id}`} label="Field of study" value={item.field} onChange={v => upd({ field: v }, 'field')} placeholder="e.g. Computer Science" />
          <div className="grid grid-cols-2 gap-2">
            <TextField id={`edu-start-${id}`} label="Start year" value={item.startDate} onChange={v => upd({ startDate: v }, 'startDate')} placeholder="e.g. 2022" />
            <TextField id={`edu-end-${id}`} label="End year" value={item.endDate} error={dateError} onChange={v => upd({ endDate: v }, 'endDate')} placeholder="e.g. 2026" />
          </div>
        </div>;
      }
      case 'skills':
        return 'name' in item
          ? <TextField id={`skill-${id}`} label="Skill or tool" value={item.name} onChange={v => upd({ name: v }, 'name')} placeholder="e.g. Excel, Figma, Python" />
          : null;
      case 'projects': {
        if (!('technologies' in item)) return null;
        const urlError = item.link.trim() && !isValidUrl(item.link) ? 'Use a valid URL, e.g. https://example.com/project' : undefined;
        return <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField id={`proj-name-${id}`} label="Project name" value={item.name} onChange={v => upd({ name: v }, 'name')} placeholder="e.g. Personal Budget Tracker" />
            <TextField id={`proj-link-${id}`} label="Project link (optional)" value={item.link} error={urlError}
              onChange={v => upd({ link: v }, 'link')} placeholder="https://example.com/project" />
          </div>
          <TextAreaField id={`proj-desc-${id}`} label="Description" value={item.description} onChange={v => upd({ description: v }, 'description')}
            placeholder="What did you build and what was the outcome?" rows={2} />
          <TextField id={`proj-tech-${id}`} label="Tools used (comma-separated)" value={item.technologies.join(', ')}
            onChange={v => onEdit(r => updateSectionTechnologies(r, section.id, item.id, v), `proj-tech-${id}`)}
            placeholder="e.g. HTML, CSS, JavaScript" hint="Separate each tool with a comma." />
        </div>;
      }
      case 'certifications': {
        if (!('credentialLink' in item)) return null;
        const urlError = item.credentialLink.trim() && !isValidUrl(item.credentialLink)
          ? 'Use a valid credential URL, e.g. https://example.com/certificate' : undefined;
        return <div className="grid gap-3 sm:grid-cols-2">
          <TextField id={`cert-name-${id}`} label="Certificate name" value={item.name} onChange={v => upd({ name: v }, 'name')} placeholder="e.g. Google Data Analytics" />
          <TextField id={`cert-issuer-${id}`} label="Issued by" value={item.issuer} onChange={v => upd({ issuer: v }, 'issuer')} placeholder="e.g. Coursera" />
          <TextField id={`cert-date-${id}`} label="Year awarded" value={item.date} onChange={v => upd({ date: v }, 'date')} placeholder="e.g. 2024" />
          <TextField id={`cert-link-${id}`} label="Credential link (optional)" value={item.credentialLink} error={urlError}
            onChange={v => upd({ credentialLink: v }, 'credentialLink')} placeholder="https://example.com/credential" />
        </div>;
      }
      case 'languages': {
        if (!('proficiency' in item)) return null;
        return <div className="grid gap-3 sm:grid-cols-2">
          <TextField id={`lang-name-${id}`} label="Language" value={item.name} onChange={v => upd({ name: v }, 'name')} placeholder="e.g. English" />
          <SelectField id={`lang-level-${id}`} label="Proficiency" value={item.proficiency}
            onChange={v => upd({ proficiency: v as typeof item.proficiency }, 'proficiency')} options={PROFICIENCY_LEVELS} />
        </div>;
      }
      case 'awards': {
        if (!('issuer' in item && 'description' in item)) return null;
        return <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <TextField id={`award-name-${id}`} label="Award name" value={item.name} onChange={v => upd({ name: v }, 'name')} placeholder="e.g. Dean’s List" />
            <TextField id={`award-issuer-${id}`} label="Given by" value={item.issuer} onChange={v => upd({ issuer: v }, 'issuer')} placeholder="e.g. Example University" />
            <TextField id={`award-date-${id}`} label="Year" value={item.date} onChange={v => upd({ date: v }, 'date')} placeholder="e.g. 2024" />
          </div>
          <TextAreaField id={`award-desc-${id}`} label="Details (optional)" value={item.description} onChange={v => upd({ description: v }, 'description')} rows={2} />
        </div>;
      }
      case 'volunteering': {
        if (!('organization' in item)) return null;
        const dateError = compareSimpleDates(item.startDate, item.endDate) === 1 ? 'End date is before the start date.' : undefined;
        return <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField id={`vol-org-${id}`} label="Organisation" value={item.organization} onChange={v => upd({ organization: v }, 'organization')} placeholder="e.g. Community Food Bank" />
            <TextField id={`vol-role-${id}`} label="Your role" value={item.role} onChange={v => upd({ role: v }, 'role')} placeholder="e.g. Volunteer" />
            <TextField id={`vol-start-${id}`} label="Start date" value={item.startDate} onChange={v => upd({ startDate: v }, 'startDate')} placeholder="e.g. 2023-01" />
            <TextField id={`vol-end-${id}`} label="End date" value={item.endDate} error={dateError} onChange={v => upd({ endDate: v }, 'endDate')} placeholder="e.g. 2023-12" />
          </div>
          <TextAreaField id={`vol-desc-${id}`} label="Description (optional)" value={item.description} onChange={v => upd({ description: v }, 'description')} rows={2} />
        </div>;
      }
      default:
        return null;
    }
  };

  const handleRemoveSection = (section: Section) => {
    if (effectiveKey === section.type) {
      const idx = resume.sections.findIndex(s => s.id === section.id);
      const fallback: StepKey = idx > 0 ? resume.sections[idx - 1].type : 'personal';
      setActiveKey(fallback);
    }
    onEdit(r => removeSection(r, section.id));
  };

  const availableTypes = SECTION_TYPES.filter(type => !resume.sections.some(s => s.type === type));

  const previewPanel = <div className="rounded-2xl border border-slate-200 bg-slate-100 p-3">
    <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wide text-slate-500">Live preview · updates as you type</p>
    <div className="max-h-[68vh] overflow-y-auto rounded-lg shadow-sm">
      <ResumePreview resume={resume} />
    </div>
  </div>;

  return <div className="space-y-5">
    {/* Step-by-step section navigator */}
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2.5">
        <p className="text-sm font-bold text-slate-900">Fill in your resume one section at a time</p>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">{doneCount} of {steps.length} sections done</span>
      </div>
      <nav ref={sectionNavRef} aria-label="Resume sections" className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
        {steps.map((st, i) => {
          const active = st.key === effectiveKey;
          return <button key={st.key} type="button" onClick={() => setActiveKey(st.key)}
            aria-current={active ? 'step' : undefined}
            className={cn(
              'inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1',
              active ? 'border-emerald-700 bg-emerald-700 text-white'
                : st.done ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
            )}>
            <span className={cn(
              'flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
              active ? 'bg-white/20 text-white' : st.done ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-500',
            )}>
              {st.done ? <Check size={10} aria-hidden="true" /> : i + 1}
            </span>
            {st.label}
          </button>;
        })}
      </nav>
    </div>

    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,430px)]">
      <div className="min-w-0 space-y-4">
        {/* Mobile / tablet preview toggle */}
        <div className="xl:hidden">
          <Btn size="sm" variant="secondary" onClick={() => setShowMobilePreview(v => !v)}>
            {showMobilePreview ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
            {showMobilePreview ? 'Hide preview' : 'Preview my resume'}
          </Btn>
        </div>
        {showMobilePreview && <div className="xl:hidden">{previewPanel}</div>}

        <div ref={cardRef} className="scroll-mt-36">
          {effectiveKey === 'personal' ? (
            /* PERSONAL DETAILS */
            <section id="personal-details" aria-labelledby="personal-heading" tabIndex={-1}
              className={cn('rounded-2xl border bg-white p-4 shadow-sm sm:p-6 focus:outline-none', highlight === 'personal' ? 'border-emerald-600 ring-2 ring-emerald-500/30' : 'border-slate-200')}>
              <h2 id="personal-heading" className="text-base font-bold text-slate-900">Personal details</h2>
              <p className="mt-0.5 text-xs text-slate-500">Start with how employers can reach you. Fields marked * are needed before you can download.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <TextField id="personal-fullName" label="Full name" required value={resume.personal.fullName}
                  onChange={v => onEdit(r => updatePersonal(r, { fullName: v }), 'personal-fullName')} placeholder="e.g. Alex Johnson" autoComplete="name" />
                <TextField id="personal-email" label="Email" required value={resume.personal.email} error={emailError}
                  onChange={v => onEdit(r => updatePersonal(r, { email: v }), 'personal-email')} placeholder="name@example.com" autoComplete="email" />
                <TextField id="personal-phone" label="Phone" value={resume.personal.phone}
                  onChange={v => onEdit(r => updatePersonal(r, { phone: v }), 'personal-phone')} placeholder="+1 (555) 010-1234" autoComplete="tel" />
                <div className="grid grid-cols-2 gap-2">
                  <TextField id="personal-city" label="City" value={resume.personal.city}
                    onChange={v => onEdit(r => updatePersonal(r, { city: v }), 'personal-city')} placeholder="e.g. Austin" autoComplete="address-level2" />
                  <TextField id="personal-country" label="Country" value={resume.personal.country}
                    onChange={v => onEdit(r => updatePersonal(r, { country: v }), 'personal-country')} placeholder="e.g. United States" autoComplete="country-name" />
                </div>
              </div>
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-sm font-bold text-slate-900">Profile photo <span className="font-normal text-slate-500">(optional)</span></h3>
                <p className="mt-0.5 text-xs text-slate-500">Many employers in the US, UK, and Canada prefer resumes without a photo. Photo-ready templates (Navy Sidebar, Teal Two-Column, Violet Photo Header) show your initials until you upload one.</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {resume.personal.photo
                    ? <img src={resume.personal.photo} alt="Your profile photo" className="h-16 w-16 rounded-full border border-slate-200 object-cover" />
                    : <span className="flex h-16 w-16 items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-50 text-slate-400"><ImagePlus size={22} aria-hidden="true" /></span>}
                  <div className="flex flex-wrap items-center gap-2">
                    <Btn size="sm" variant="secondary" disabled={photoBusy} onClick={() => photoInputRef.current?.click()}>
                      <ImagePlus size={14} aria-hidden="true" />
                      {photoBusy ? 'Processing…' : resume.personal.photo ? 'Change photo' : 'Upload photo'}
                    </Btn>
                    {resume.personal.photo && <Btn size="sm" variant="ghost" onClick={() => onEdit(r => updatePersonal(r, { photo: '' }), 'personal-photo')}>Remove photo</Btn>}
                  </div>
                  <input ref={photoInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" aria-label="Upload profile photo"
                    onChange={e => { void handlePhotoFile(e.target.files?.[0]); }} />
                </div>
                {photoError && <p role="alert" className="mt-2 text-xs text-red-700">{photoError}</p>}
                <p className="mt-2 text-[11px] text-slate-500">Your photo stays in this browser and is only included when you download your resume.</p>
              </div>
              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Professional links <span className="font-normal text-slate-500">(optional)</span></h3>
                    <p className="text-xs text-slate-500">LinkedIn, GitHub, portfolio, or personal website.</p>
                  </div>
                  <Btn size="sm" variant="secondary" onClick={() => onEdit(r => addLink(r))}><Plus size={13} aria-hidden="true" /> Add link</Btn>
                </div>
                {resume.personal.links.length === 0 && <div className="mt-3"><EmptyState message="No professional links added yet — add one if you have a LinkedIn or portfolio." /></div>}
                <div className="mt-3 space-y-3">
                  {resume.personal.links.map((link, index) => {
                    const urlError = link.url.trim() && !isValidUrl(link.url) ? 'Enter a valid URL, e.g. https://example.com' : undefined;
                    return <div key={link.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-700">Link {index + 1}</span>
                        <div className="flex items-center gap-1.5">
                          <OrderControls label={`link ${index + 1}`} index={index} total={resume.personal.links.length}
                            onMove={d => onEdit(r => moveLink(r, link.id, d))} />
                          <button type="button" onClick={() => onEdit(r => removeLink(r, link.id))}
                            aria-label={`Remove link ${index + 1}`} title={`Remove link ${index + 1}`}
                            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">
                            Remove
                          </button>
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)]">
                        <TextField id={`link-label-${link.id}`} label="Label" value={link.label}
                          onChange={v => onEdit(r => updateLink(r, link.id, { label: v }), `link-label-${link.id}`)} placeholder="LinkedIn" />
                        <TextField id={`link-url-${link.id}`} label="URL" value={link.url} error={urlError}
                          onChange={v => onEdit(r => updateLink(r, link.id, { url: v }), `link-url-${link.id}`)} placeholder="https://www.linkedin.com/in/yourname" />
                      </div>
                    </div>;
                  })}
                </div>
              </div>
            </section>
          ) : activeSection && (
            /* ACTIVE RESUME SECTION */
            <section id={`section-${activeSection.type}`} aria-labelledby={`section-heading-${activeSection.type}`} tabIndex={-1}
              className={cn('rounded-2xl border bg-white p-4 shadow-sm sm:p-6 focus:outline-none', highlight === activeSection.type ? 'border-emerald-600 ring-2 ring-emerald-500/30' : 'border-slate-200')}>
              <div id={`section-heading-${activeSection.type}`}>
                <SectionHeader title={activeSection.title || SECTION_META[activeSection.type].label} index={resume.sections.indexOf(activeSection)} total={resume.sections.length}
                  onMove={d => onEdit(r => moveSection(r, activeSection.id, d))}
                  onRemove={() => handleRemoveSection(activeSection)}
                  removeLabel={`Remove ${SECTION_META[activeSection.type].label} section`} />
              </div>

              <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5">
                <Lightbulb size={15} className="mt-0.5 shrink-0 text-sky-700" aria-hidden="true" />
                <p className="text-xs leading-relaxed text-sky-950"><span className="font-bold">Tip:</span> {SECTION_TIPS[activeSection.type]}</p>
              </div>

              <div className="mb-4 max-w-sm">
                <TextField id={`section-title-${activeSection.id}`} label="Section heading" value={activeSection.title}
                  onChange={v => onEdit(r => renameSection(r, activeSection.id, v), `section-title-${activeSection.id}`)}
                  placeholder={SECTION_META[activeSection.type].label} hint="Rename it if you like, e.g. “Relevant Experience”." />
              </div>

              {activeSection.type === 'summary' ? (
                <div>
                  <TextAreaField id={`summary-${activeSection.id}`} label="Your summary" value={activeSection.body} rows={4}
                    onChange={v => onEdit(r => setSummaryBody(r, activeSection.id, v), `summary-${activeSection.id}`)}
                    placeholder="2–3 sentences about your background, strengths, and the role you want."
                    hint={`${activeSection.body.trim().length} characters · aim for 40–320`} />
                </div>
              ) : (
                <div className="space-y-3">
                  {activeSection.items.length === 0 && <EmptyState message={`No ${SINGULAR[activeSection.type]} added yet.`} actionLabel={`Add ${SINGULAR[activeSection.type]}`}
                    onAction={() => onEdit(r => addItem(r, activeSection.id))} />}
                  {activeSection.items.map((item, itemIndex) => (
                    <ItemFrame key={item.id} label={capitalize(SINGULAR[activeSection.type])} index={itemIndex} total={activeSection.items.length}
                      onMove={d => onEdit(r => moveItem(r, activeSection.id, item.id, d))}
                      onRemove={() => onEdit(r => removeItem(r, activeSection.id, item.id))}>
                      {renderItemFields(activeSection, item)}
                    </ItemFrame>
                  ))}
                  <Btn size="sm" variant="secondary" onClick={() => onEdit(r => addItem(r, activeSection.id))}>
                    <Plus size={13} aria-hidden="true" /> Add another {SINGULAR[activeSection.type]}
                  </Btn>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Previous / next section */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Btn variant="secondary" className="w-full justify-center sm:w-auto" onClick={() => prevStep && setActiveKey(prevStep.key)} disabled={!prevStep}>
            <ArrowLeft size={15} aria-hidden="true" /> {prevStep ? `Previous: ${prevStep.label}` : 'Previous'}
          </Btn>
          {nextStep
            ? <Btn className="w-full justify-center sm:w-auto" onClick={() => setActiveKey(nextStep.key)}>Next: {nextStep.label} <ArrowRight size={15} aria-hidden="true" /></Btn>
            : <Btn className="w-full justify-center sm:w-auto" onClick={onFinish}>Continue to Preview <ArrowRight size={15} aria-hidden="true" /></Btn>}
        </div>

        {/* ADD SECTIONS */}
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 sm:p-6" aria-label="Add optional sections">
          <h2 className="text-sm font-bold text-slate-900">Need another section?</h2>
          <p className="mt-0.5 text-xs text-slate-500">Optional sections you can add, reorder, or remove at any time.</p>
          {availableTypes.length === 0 ? (
            <p className="mt-3 text-xs text-emerald-800">All available sections are already in your resume.</p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {availableTypes.map(type => <Btn key={type} size="sm" variant="secondary"
                onClick={() => { setActiveKey(type); onEdit(r => addSection(r, type)); }}>
                <Plus size={13} aria-hidden="true" /> {SECTION_META[type].label}
              </Btn>)}
            </div>
          )}
        </section>
      </div>

      {/* Live preview sidebar (desktop) */}
      <aside className="hidden xl:block" aria-label="Live preview">
        <div className="sticky top-32 space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <p className="px-1 text-xs font-bold text-slate-800">Template</p>
            <div className="mt-2"><TemplateSwitcher value={resume.template} onChange={t => onEdit(r => setTemplate(r, t))} /></div>
          </div>
          {previewPanel}
        </div>
      </aside>
    </div>
  </div>;
}

/** Splits comma-separated technologies while keeping the input editable mid-typing. */
function updateSectionTechnologies(resume: Resume, sectionId: string, itemId: string, value: string): Resume {
  const technologies = value.split(',').map(t => t.trimEnd());
  return updateItem(resume, sectionId, itemId, { technologies });
}
