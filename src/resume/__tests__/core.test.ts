import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDocxParagraphs, downloadDocx, suggestDocxFilename } from '../exportDocx';
import { downloadTxt, buildTxt, suggestTxtFilename } from '../exportTxt';
import {
  DRAFT_STORAGE_KEY, createBlankResume, createFictionalSampleResume, createStarterResume,
  createStudentSampleResume, deserializeResume, serializeResume, validateResume,
} from '../schema';
import {
  addBullet, addItem, addLink, addSection, createEditorState, editorReducer,
  moveBullet, moveItem, moveLink, moveSection, removeItem, removeSection,
  setSummaryBody, setTemplate, updateBullet, updateItem, updatePersonal,
} from '../state';
import { deleteDraft, loadDraft, saveDraft, type DraftStore } from '../storage';
import { validateForDownload, getGuidance } from '../validation';
import { DOC_STYLES } from '../docStyles';
import { buildHtml } from '../exportExtras';
import { formatDateRange, nameInitials, splitSections } from '../layout';
import { DEFAULT_TEMPLATE, TEMPLATE_IDS, TEMPLATES, matchesTemplateFilter } from '../templates';
import type { Resume } from '../types';

function memoryStore(initial: Record<string, string> = {}): DraftStore {
  const data = { ...initial };
  return {
    getItem: key => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = value; },
    removeItem: key => { delete data[key]; },
  };
}

function allIds(resume: Resume): string[] {
  const ids = [resume.id, ...resume.personal.links.map(l => l.id)];
  resume.sections.forEach(s => {
    ids.push(s.id);
    if (s.type !== 'summary') {
      s.items.forEach(item => {
        ids.push(item.id);
        if ('bullets' in item) ids.push(...item.bullets.map(b => b.id));
      });
    }
  });
  return ids;
}

test('blank and fictional sample initialization', () => {
  const blank = createBlankResume();
  assert.equal(blank.version, 1);
  assert.equal(blank.isFictionalSample, false);
  assert.equal(blank.personal.fullName, '');
  assert.equal(blank.personal.links.length, 0);
  assert.deepEqual(blank.sections.map(s => s.type), ['summary', 'experience', 'education', 'skills']);
  assert.equal(new Set(allIds(blank)).size, allIds(blank).length, 'blank IDs must be unique');
  assert.ok(validateResume(blank).ok);
  assert.ok(validateForDownload(blank).length > 0, 'blank resume must not be downloadable');

  const sample = createFictionalSampleResume();
  assert.equal(sample.isFictionalSample, true);
  assert.match(sample.personal.fullName, /Fictional/);
  assert.match(sample.personal.email, /@example\.com$/);
  assert.equal(sample.sections.length, 9);
  assert.equal(new Set(allIds(sample)).size, allIds(sample).length, 'sample IDs must be unique');
  assert.deepEqual(validateForDownload(sample), []);
  assert.equal(validateResume(sample).ok, true);
  assert.ok(getGuidance(sample).filter(g => g.passed).length >= 8);
});

test('resume state updates, ordering and partial input tolerance', () => {
  let r = createBlankResume();
  r = updatePersonal(r, { fullName: 'A', email: 'j@' });
  assert.equal(r.personal.fullName, 'A');
  assert.equal(r.personal.email, 'j@');
  assert.ok(validateResume(r).ok, 'partially typed email stays valid in schema');

  r = addLink(r);
  const linkId = r.personal.links[0].id;
  r = updatePersonal(r, { fullName: 'Ada' });
  r = addLink(r);
  const secondLinkId = r.personal.links[1].id;
  assert.notEqual(linkId, secondLinkId);
  const firstBefore = r.personal.links[0].id;
  r = moveLink(r, secondLinkId, -1);
  assert.equal(r.personal.links[0].id, secondLinkId);
  assert.equal(r.personal.links[1].id, firstBefore);
  assert.equal(moveLink(r, secondLinkId, -1), r, 'moving past top is a no-op');

  r = addSection(r, 'awards');
  assert.equal(r.sections.at(-1)?.type, 'awards');
  assert.equal(addSection(r, 'awards'), r, 'cannot add duplicate section type');
  const awards = r.sections.at(-1)!;
  r = moveSection(r, awards.id, -1);
  assert.equal(r.sections.at(-2)?.id, awards.id);
  r = removeSection(r, awards.id);
  assert.equal(r.sections.some(s => s.id === awards.id), false);

  const summary = r.sections.find(s => s.type === 'summary')!;
  r = setSummaryBody(r, summary.id, 'Short summary');
  assert.equal(r.sections.find(s => s.type === 'summary')?.type === 'summary' && (r.sections.find(s => s.type === 'summary') as { body: string }).body, 'Short summary');

  const exp = r.sections.find(s => s.type === 'experience')!;
  const initialItems = exp.type === 'experience' ? exp.items : [];
  assert.equal(initialItems.length, 1, 'new sections start with one editable entry');
  r = addItem(r, exp.id);
  r = addItem(r, exp.id);
  let expSection = r.sections.find(s => s.type === 'experience')!;
  assert.equal(expSection.type === 'experience' && expSection.items.length, 3);
  const [first, second, third] = expSection.type === 'experience' ? expSection.items : [];
  r = updateItem(r, exp.id, first.id, { title: 'First', startDate: '2023-0' });
  r = updateItem(r, exp.id, second.id, { title: 'Second' });
  r = moveItem(r, exp.id, second.id, -1);
  expSection = r.sections.find(s => s.type === 'experience')!;
  assert.equal(expSection.type === 'experience' && expSection.items[0].id, second.id);
  r = removeItem(r, exp.id, third.id);
  expSection = r.sections.find(s => s.type === 'experience')!;
  assert.equal(expSection.type === 'experience' && expSection.items.length, 2);

  const remainingId = expSection.type === 'experience' ? expSection.items[0].id : '';
  r = addBullet(r, exp.id, remainingId);
  r = addBullet(r, exp.id, remainingId);
  expSection = r.sections.find(s => s.type === 'experience')!;
  const bullets = expSection.type === 'experience' ? expSection.items[0].bullets : [];
  assert.equal(bullets.length, 3);
  r = updateBullet(r, exp.id, remainingId, bullets[0].id, 'Bullet A');
  r = updateBullet(r, exp.id, remainingId, bullets[1].id, 'Bullet B');
  r = moveBullet(r, exp.id, remainingId, bullets[1].id, -1);
  expSection = r.sections.find(s => s.type === 'experience')!;
  const reordered = expSection.type === 'experience' ? expSection.items[0].bullets : [];
  assert.equal(reordered[0].text, 'Bullet B');
  assert.ok(validateResume(r).ok, 'partial dates and half-filled entries remain editable');
});

test('undo / redo without history entries for autosave', () => {
  const blank = createBlankResume();
  let state = createEditorState(blank);
  assert.equal(state.past.length, 0);

  state = editorReducer(state, { type: 'edit', at: 1000, key: 'name', apply: r => updatePersonal(r, { fullName: 'Ana' }) });
  assert.equal(state.present.personal.fullName, 'Ana');
  assert.equal(state.past.length, 1);

  // Simulated autosave: serialize and persist, then load back — no reducer action dispatched.
  const serialized = serializeResume(state.present);
  assert.equal(deserializeResume(serialized).ok, true);
  assert.equal(state.past.length, 1, 'autosave must not add undo entries');

  state = editorReducer(state, { type: 'edit', at: 1200, key: 'name', apply: r => updatePersonal(r, { fullName: 'Anabela' }) });
  assert.equal(state.past.length, 1, 'rapid edits with same key coalesce');

  state = editorReducer(state, { type: 'edit', at: 3000, key: 'city', apply: r => updatePersonal(r, { city: 'Lima' }) });
  assert.equal(state.past.length, 2);

  state = editorReducer(state, { type: 'undo' });
  assert.equal(state.present.personal.city, '');
  assert.equal(state.present.personal.fullName, 'Anabela');
  assert.equal(state.future.length, 1);

  state = editorReducer(state, { type: 'redo' });
  assert.equal(state.present.personal.city, 'Lima');
  assert.equal(state.future.length, 0);

  state = editorReducer(state, { type: 'undo' });
  state = editorReducer(state, { type: 'edit', at: 5000, key: 'other', apply: r => updatePersonal(r, { phone: '123' }) });
  assert.equal(state.future.length, 0, 'new edit clears redo stack');
  assert.equal(state.present.personal.phone, '123');

  state = editorReducer(state, { type: 'reset', resume: blank });
  assert.equal(state.past.length, 0);
  assert.equal(state.future.length, 0);
});

test('draft serialization and malformed local storage handling', () => {
  const sample = createFictionalSampleResume();
  const store = memoryStore();
  assert.equal(loadDraft(store).status, 'empty');
  assert.equal(saveDraft(sample, store).status, 'saved');
  const loaded = loadDraft(store);
  assert.equal(loaded.status, 'ok');
  if (loaded.status === 'ok') assert.deepEqual(loaded.resume, sample);

  assert.equal(deleteDraft(store).status, 'saved');
  assert.equal(loadDraft(store).status, 'empty');

  assert.equal(loadDraft(memoryStore({ [DRAFT_STORAGE_KEY]: '{bad json' })).status, 'malformed');
  assert.equal(deserializeResume('[]').ok, false);
  const wrongVersion = { ...sample, version: 99 };
  assert.equal(validateResume(wrongVersion).ok, false);
  const badTypes = { ...sample, personal: { ...sample.personal, fullName: 42 } };
  assert.equal(validateResume(badTypes).ok, false);
  const duplicateSection = { ...sample, sections: [sample.sections[0], sample.sections[0]] };
  assert.equal(validateResume(duplicateSection).ok, false);
  const badBullet = JSON.parse(serializeResume(sample));
  badBullet.sections[1].items[0].bullets[0] = 'plain string instead of bullet object';
  assert.equal(validateResume(badBullet).ok, false);

  assert.equal(loadDraft(null).status, 'unavailable');
  assert.equal(saveDraft(sample, null).status, 'error');
  const throwingStore: DraftStore = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('quota'); },
    removeItem: () => { throw new Error('blocked'); },
  };
  assert.equal(loadDraft(throwingStore).status, 'unavailable');
  assert.equal(saveDraft(sample, throwingStore).status, 'error');
  assert.equal(deleteDraft(throwingStore).status, 'error');
});

test('UTF-8 TXT export and sensible filename', () => {
  const sample = createFictionalSampleResume();
  const text = buildTxt(sample);
  assert.ok(text.startsWith('Jordan Avery (Fictional Sample)\n'));
  assert.match(text, /jordan\.avery@example\.com/);
  assert.match(text, /WORK EXPERIENCE/);
  assert.match(text, /  - Built 3 weekly dashboards/);
  assert.match(text, /Present/);
  assert.match(text, /Technologies: CSV, Leaflet, HTML/);
  assert.ok(text.indexOf('WORK EXPERIENCE') < text.indexOf('EDUCATION'), 'section order respected');
  assert.ok(text.endsWith('\n'));
  assert.equal(suggestTxtFilename(sample), 'Jordan_Avery_Resume.txt');
  assert.equal(suggestTxtFilename(createBlankResume()), 'Resume.txt');

  // Empty sections are omitted.
  const blank = createBlankResume();
  assert.equal(buildTxt(blank), 'Your Name\n');

  // Download path creates a UTF-8 blob and clicks an anchor with the filename.
  const originalDocument = (globalThis as { document?: unknown }).document;
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const captured: { name?: string; blob?: Blob; clicked?: boolean } = {};
  (globalThis as { document?: unknown }).document = {
    createElement: () => ({
      href: '',
      set download(value: string) { captured.name = value; },
      style: {},
      click() { captured.clicked = true; },
    }),
    body: { appendChild() {}, removeChild() {} },
  };
  URL.createObjectURL = (obj: Blob | MediaSource) => {
    captured.blob = obj as Blob;
    return 'blob:test';
  };
  URL.revokeObjectURL = () => {};
  try {
    downloadTxt(sample);
  } finally {
    (globalThis as { document?: unknown }).document = originalDocument;
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  }
  assert.equal(captured.name, 'Jordan_Avery_Resume.txt');
  assert.equal(captured.clicked, true);
  assert.ok(captured.blob instanceof Blob);
  assert.match(captured.blob.type, /text\/plain;charset=utf-8/i);
});

test('template selection, starter examples, and legacy draft compatibility', () => {
  assert.equal(createBlankResume().template, 'classic');
  assert.equal(createBlankResume(undefined, 'modern').template, 'modern');

  // Drafts saved before templates existed (or with an unknown id) fall back to the default template.
  const legacy = JSON.parse(serializeResume(createFictionalSampleResume()));
  delete legacy.template;
  const legacyResult = validateResume(legacy);
  assert.equal(legacyResult.ok, true);
  if (legacyResult.ok) assert.equal(legacyResult.data.template, 'classic');
  const unknown = validateResume({ ...createFictionalSampleResume(), template: 'neon' });
  assert.equal(unknown.ok, true);
  if (unknown.ok) assert.equal(unknown.data.template, 'classic');
  const chosen = validateResume({ ...createFictionalSampleResume(), template: 'compact' });
  assert.equal(chosen.ok, true);
  if (chosen.ok) assert.equal(chosen.data.template, 'compact');

  let r = createBlankResume();
  r = setTemplate(r, 'executive');
  assert.equal(r.template, 'executive');
  assert.equal(setTemplate(r, 'executive'), r, 'selecting the same template is a no-op');

  const student = createStudentSampleResume('compact');
  assert.equal(student.isFictionalSample, true);
  assert.equal(student.template, 'compact');
  assert.equal(new Set(allIds(student)).size, allIds(student).length, 'student IDs must be unique');
  assert.ok(validateResume(student).ok);
  assert.deepEqual(validateForDownload(student), []);
  assert.equal(getGuidance(student).filter(g => g.passed).length, getGuidance(student).length, 'student example passes every check');
  assert.deepEqual(student.sections.slice(0, 2).map(s => s.type), ['summary', 'education']);

  assert.equal(createStarterResume('student', 'modern').template, 'modern');
  const proStarter = createStarterResume('professional', 'modern');
  assert.equal(proStarter.template, 'modern');
  assert.equal(proStarter.sections.length, 9);
  assert.equal(proStarter.isFictionalSample, true);
});

test('Word (DOCX) export builds paragraphs and a downloadable file', async () => {
  const sample = createFictionalSampleResume();
  const paragraphs = buildDocxParagraphs(sample);
  assert.ok(paragraphs.length > 15, 'expected headings, entries, and bullets');
  assert.equal(suggestDocxFilename(sample), 'Jordan_Avery_Resume.docx');
  assert.equal(suggestDocxFilename(createBlankResume()), 'Resume.docx');

  const student = createStudentSampleResume('modern');
  assert.ok(buildDocxParagraphs(student).length > 5);
  assert.equal(await downloadDocx(sample), 'Jordan_Avery_Resume.docx');
});

test('designed templates: layouts, photo slots, filters, and HTML export', () => {
  assert.equal(TEMPLATE_IDS.length, 8);
  assert.equal(DEFAULT_TEMPLATE, 'classic');
  for (const id of TEMPLATE_IDS) {
    assert.ok(DOC_STYLES[id], `missing doc style for ${id}`);
    assert.equal(TEMPLATES[id].id, id);
    assert.ok(matchesTemplateFilter(id, 'all'));
    const styled = validateResume({ ...createFictionalSampleResume(), template: id });
    assert.equal(styled.ok, true);
    if (styled.ok) assert.equal(styled.data.template, id);
  }
  assert.deepEqual(TEMPLATE_IDS.filter(id => matchesTemplateFilter(id, 'photo')), ['sidebar', 'split', 'photo']);
  assert.deepEqual(TEMPLATE_IDS.filter(id => matchesTemplateFilter(id, 'ats')), ['classic', 'modern', 'executive', 'compact']);
  assert.deepEqual(TEMPLATE_IDS.filter(id => matchesTemplateFilter(id, 'two-column')), ['sidebar', 'split', 'timeline']);

  assert.equal(nameInitials('Jordan Avery (Fictional Sample)'), 'JA');
  assert.equal(nameInitials('  ada  lovelace '), 'AL');
  assert.equal(nameInitials('Cher'), 'C');
  assert.equal(nameInitials(''), 'YN');
  assert.equal(formatDateRange('2024', '', true), '2024 – Present');
  assert.equal(formatDateRange('Jan 2023', 'Mar 2024'), 'Jan 2023 – Mar 2024');

  const sample = createFictionalSampleResume();
  const split = splitSections(sample.sections, ['skills', 'languages']);
  assert.ok(split.main.some(s => s.type === 'summary'));
  assert.ok(split.aside.every(s => s.type === 'skills' || s.type === 'languages'));
  assert.equal(split.main.length + split.aside.length, sample.sections.length);

  // HTML export mirrors each layout and shows initials avatars for photo templates.
  const sidebarHtml = buildHtml({ ...sample, template: 'sidebar' });
  assert.ok(sidebarHtml.includes('layout-sidebar') && sidebarHtml.includes('class="sidebar"'));
  assert.ok(sidebarHtml.includes('class="photo-ph"') && sidebarHtml.includes('>JA<'));
  assert.ok(sidebarHtml.includes('class="contact-list"'));

  const splitHtml = buildHtml({ ...sample, template: 'split' });
  assert.ok(splitHtml.includes('layout-split') && splitHtml.includes('class="aside-col"'));
  assert.ok(splitHtml.includes('class="photo-ph"'));

  const photoHtml = buildHtml({ ...sample, template: 'photo' });
  assert.ok(photoHtml.includes('layout-photo') && photoHtml.includes('class="band"'));
  assert.ok(photoHtml.includes('class="photo-ph"'));

  const timelineHtml = buildHtml({ ...sample, template: 'timeline' });
  assert.ok(timelineHtml.includes('layout-timeline') && timelineHtml.includes('class="tl-row"'));
  assert.ok(!timelineHtml.includes('class="photo-ph"'), 'timeline template has no photo slot');

  const classicHtml = buildHtml({ ...sample, template: 'classic' });
  assert.ok(!classicHtml.includes('class="photo-ph"'), 'ATS templates never show a photo placeholder');
});
