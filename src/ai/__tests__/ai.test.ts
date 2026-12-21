import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AI_SETTINGS_KEY, clearAiSettings, createDefaultAiSettings, extractJson, isAiConfigured,
  loadAiSettings, saveAiSettings,
} from '../aiClient';
import { buildImportMessages, buildReviewMessages, resumeForPrompt } from '../prompts';
import { applyRewrite, isRewriteApplied, isRewriteOutdated, sanitizeReview, type AiRewrite } from '../review';
import { buildHtml, buildMarkdown, buildResumeJson, suggestExportFilename } from '../../resume/exportExtras';
import { coerceImportedResume } from '../../resume/importResume';
import { createBlankResume, createFictionalSampleResume } from '../../resume/schema';
import type { DraftStore } from '../../resume/storage';

function memoryStore(initial: Record<string, string> = {}): DraftStore {
  const data = { ...initial };
  return {
    getItem: key => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = value; },
    removeItem: key => { delete data[key]; },
  };
}

test('AI settings persist in the provided store and validate configuration', () => {
  const store = memoryStore();
  assert.deepEqual(loadAiSettings(store), createDefaultAiSettings());
  assert.equal(isAiConfigured(createDefaultAiSettings()), false);

  const settings = { apiKey: '  test-key  ', baseUrl: 'https://api.example.com/v1///', model: 'test-model' };
  assert.equal(isAiConfigured(settings), true);
  assert.equal(saveAiSettings(settings, store), true);
  assert.deepEqual(loadAiSettings(store), { apiKey: 'test-key', baseUrl: 'https://api.example.com/v1', model: 'test-model' });

  // Corrupt or partial storage falls back gracefully.
  store.setItem(AI_SETTINGS_KEY, '{bad json');
  assert.deepEqual(loadAiSettings(store), createDefaultAiSettings());
  store.setItem(AI_SETTINGS_KEY, JSON.stringify({ apiKey: 42, baseUrl: 'https://x.test' }));
  const partial = loadAiSettings(store);
  assert.equal(partial.apiKey, '');
  assert.equal(partial.baseUrl, 'https://x.test');
  assert.equal(partial.model, createDefaultAiSettings().model);

  clearAiSettings(store);
  assert.deepEqual(loadAiSettings(store), createDefaultAiSettings());
  assert.equal(loadAiSettings(null).apiKey, '');
});

test('extractJson tolerates code fences and surrounding prose', () => {
  assert.deepEqual(extractJson('{"a":1}'), { a: 1 });
  assert.deepEqual(extractJson('```json\n{"a":2}\n```'), { a: 2 });
  assert.deepEqual(extractJson('Here is the review:\n{"score": 80, "strengths": ["x"]}\nThanks!'), { score: 80, strengths: ['x'] });
  assert.throws(() => extractJson('no json here'), /did not contain JSON/i);
  assert.throws(() => extractJson('{"broken": '), /JSON/i);
});

test('AI review sanitization, rewrite application, and outdated detection', () => {
  const sample = createFictionalSampleResume();
  const summary = sample.sections.find(s => s.type === 'summary');
  const exp = sample.sections.find(s => s.type === 'experience');
  assert.ok(summary && exp && exp.type === 'experience');
  const expItem = exp.items[0];
  const bullet = expItem.bullets[0];

  const raw = {
    score: 123.6,
    verdict: '  Solid resume with room for sharper metrics. ',
    strengths: ['Clear structure', '', 42],
    suggestions: [
      { priority: 'HIGH', title: 'Add numbers', detail: 'Quantify impact.', section: 'Experience' },
      { priority: 'nonsense', title: '', detail: '' },
    ],
    rewrites: [
      { kind: 'summary', sectionId: summary.id, improved: 'Sharper summary text.', reason: 'Tighter.' },
      { kind: 'bullet', sectionId: exp.id, itemId: expItem.id, bulletId: bullet.id, improved: 'Led X dashboards, cutting report time by [X%].', reason: 'Action verb.' },
      { kind: 'bullet', sectionId: exp.id, itemId: 'missing', bulletId: bullet.id, improved: 'Should be dropped.' },
      { kind: 'unknown', sectionId: exp.id, improved: 'Should be dropped.' },
      { kind: 'summary', sectionId: summary.id, improved: '' },
    ],
    missingKeywords: ['SQL', 'SQL', ''],
    atsNotes: ['Single column layout is ATS-friendly.'],
  };

  const review = sanitizeReview(raw, sample);
  assert.ok(review);
  assert.equal(review.score, 100);
  assert.equal(review.verdict, 'Solid resume with room for sharper metrics.');
  assert.deepEqual(review.strengths, ['Clear structure', '42']);
  assert.equal(review.suggestions.length, 1);
  assert.equal(review.suggestions[0].priority, 'high');
  assert.equal(review.rewrites.length, 2, 'only rewrites targeting existing content survive');
  assert.equal(review.rewrites[0].original, summary.body);
  assert.equal(review.rewrites[1].original, bullet.text);
  assert.equal(sanitizeReview(null, sample), null);
  assert.equal(sanitizeReview({ unrelated: true }, sample), null);

  const [summaryRewrite, bulletRewrite] = review.rewrites;
  assert.equal(isRewriteApplied(sample, summaryRewrite), false);
  const afterSummary = applyRewrite(sample, summaryRewrite);
  assert.equal(isRewriteApplied(afterSummary, summaryRewrite), true);
  assert.ok(afterSummary.sections.some(s => s.type === 'summary' && s.body === 'Sharper summary text.'));
  assert.equal(isRewriteApplied(afterSummary, bulletRewrite), false);

  const afterBullet = applyRewrite(afterSummary, bulletRewrite);
  const updatedExp = afterBullet.sections.find(s => s.type === 'experience');
  assert.ok(updatedExp && updatedExp.type === 'experience');
  assert.equal(updatedExp.items[0].bullets[0].text, 'Led X dashboards, cutting report time by [X%].');
  assert.equal(isRewriteApplied(afterBullet, bulletRewrite), true);
  assert.equal(isRewriteOutdated(afterBullet, bulletRewrite), false);

  // Editing the text after a review marks the rewrite outdated rather than applied.
  const rewrittenAgain = applyRewrite(afterBullet, { ...bulletRewrite, improved: 'A different draft.' });
  assert.equal(isRewriteOutdated(rewrittenAgain, bulletRewrite), true);
  assert.equal(isRewriteApplied(rewrittenAgain, bulletRewrite), false);

  // Applying a stale rewrite with missing targets leaves content unchanged.
  const ghost: AiRewrite = { ...bulletRewrite, bulletId: 'missing' };
  assert.deepEqual(applyRewrite(sample, ghost), sample);
});

test('resume import coercion accepts loose AI JSON and backup files', () => {
  const aiOutput = {
    personal: {
      fullName: '  Taylor Morgan ',
      email: 'taylor@example.com',
      phone: '555-0100',
      city: 'Austin',
      country: 'USA',
      links: [{ label: 'LinkedIn', url: 'https://linkedin.com/in/taylor' }, 'https://github.com/taylor'],
    },
    sections: [
      { type: 'summary', title: '', body: 'Analyst who likes clean data.' },
      {
        type: 'experience',
        title: 'Work Experience',
        items: [
          { title: 'Analyst', company: 'Acme Corp', startDate: '2022', endDate: 'Present', bullets: ['Built reports', { text: 'Saved 3 hours' }, ''] },
          { title: '', company: '', bullets: [] },
        ],
      },
      { type: 'experience', items: [{ title: 'Duplicate section is ignored', company: 'X' }] },
      { type: 'skills', items: [{ name: 'Excel' }, { skill: 'SQL' }, { name: '' }] },
      { type: 'languages', items: [{ name: 'Spanish', proficiency: 'fluently' }, { name: 'French', proficiency: 'conversational' }] },
      { type: 'projects', items: [{ name: 'Budget App', description: 'Tracks spending', technologies: 'React, Node', link: 'https://example.com/app' }] },
      { type: 'mystery', items: [{ name: 'ignored' }] },
      { type: 'education', items: [{ institution: '', degree: '', field: '' }] },
    ],
  };

  const resume = coerceImportedResume(aiOutput, 'modern');
  assert.ok(resume);
  assert.equal(resume.template, 'modern');
  assert.equal(resume.isFictionalSample, false);
  assert.equal(resume.personal.fullName, 'Taylor Morgan');
  assert.equal(resume.personal.links.length, 2);
  assert.equal(resume.personal.links[1].url, 'https://github.com/taylor');
  assert.deepEqual(resume.sections.map(s => s.type), ['summary', 'experience', 'skills', 'languages', 'projects']);

  const exp = resume.sections.find(s => s.type === 'experience');
  assert.ok(exp && exp.type === 'experience');
  assert.equal(exp.items.length, 1);
  assert.equal(exp.items[0].current, true);
  assert.equal(exp.items[0].endDate, '');
  assert.deepEqual(exp.items[0].bullets.map(b => b.text), ['Built reports', 'Saved 3 hours']);

  const skills = resume.sections.find(s => s.type === 'skills');
  assert.ok(skills && skills.type === 'skills');
  assert.deepEqual(skills.items.map(i => i.name), ['Excel', 'SQL']);

  const languages = resume.sections.find(s => s.type === 'languages');
  assert.ok(languages && languages.type === 'languages');
  assert.deepEqual(languages.items.map(i => i.proficiency), ['Fluent', 'Conversational']);

  const projects = resume.sections.find(s => s.type === 'projects');
  assert.ok(projects && projects.type === 'projects');
  assert.deepEqual(projects.items[0].technologies, ['React', 'Node']);

  assert.equal(coerceImportedResume(null, 'classic'), null);
  assert.equal(coerceImportedResume({ personal: {}, sections: [] }, 'classic'), null);
  assert.equal(coerceImportedResume('not json', 'classic'), null);

  // Backup files (valid Resume JSON) restore fully and adopt the selected template.
  const sample = createFictionalSampleResume('classic');
  const backup = coerceImportedResume(JSON.parse(buildResumeJson(sample)), 'compact');
  assert.ok(backup);
  assert.equal(backup.template, 'compact');
  assert.deepEqual(backup.sections, sample.sections);
  assert.equal(backup.personal.fullName, sample.personal.fullName);
});

test('HTML, Markdown, and JSON exports are well-formed and escape user text', () => {
  const resume = createBlankResume(undefined, 'executive');
  resume.personal.fullName = 'Ada <script>alert(1)</script> Lovelace';
  resume.personal.email = 'ada@example.com';
  resume.sections[0].type === 'summary' && (resume.sections[0].body = 'Line one\nLine two & <b>bold</b>');
  const exp = resume.sections.find(s => s.type === 'experience');
  assert.ok(exp && exp.type === 'experience');
  exp.items[0].title = 'Engineer';
  exp.items[0].company = 'Analytical & Co';
  exp.items[0].bullets[0].text = 'Built <thing> safely';

  const html = buildHtml(resume);
  assert.match(html, /^<!doctype html>/i);
  assert.ok(html.includes('Ada &lt;script&gt;alert(1)&lt;\/script&gt; Lovelace'));
  assert.equal(html.includes('<script>alert(1)</script>'), false, 'user text must be escaped');
  assert.ok(html.includes('Line two &amp; &lt;b&gt;bold&lt;/b&gt;'));
  assert.ok(html.includes('Built &lt;thing&gt; safely'));
  assert.ok(html.includes('@media print'));
  assert.ok(html.includes('font-family: Georgia'));
  assert.ok(html.includes('text-align: center'), 'executive template centers the header');

  const withUnsafePhoto = createFictionalSampleResume();
  withUnsafePhoto.personal.photo = 'javascript:alert(1)';
  assert.equal(buildHtml(withUnsafePhoto).includes('javascript:alert(1)'), false);
  withUnsafePhoto.personal.photo = 'data:image/png;base64,iVBORw0KGgo=';
  assert.ok(buildHtml(withUnsafePhoto).includes('class="photo"'));

  const markdown = buildMarkdown(resume);
  assert.ok(markdown.startsWith('# Ada <script>alert(1)</script> Lovelace\n'));
  assert.ok(markdown.includes('## Summary') || markdown.includes('## Professional Summary'));
  assert.ok(markdown.includes('- Built <thing> safely'));
  assert.ok(markdown.includes('Engineer — Analytical & Co'));

  const json = JSON.parse(buildResumeJson(resume));
  assert.equal(json.personal.fullName, resume.personal.fullName);
  assert.equal(suggestExportFilename(resume, '.html'), 'Ada_scriptalert1script_Lovelace_Resume.html');
  assert.equal(suggestExportFilename(createBlankResume(), '.md'), 'Resume.md');
});

test('prompt builders include resume IDs, job description, and import text', () => {
  const sample = createFictionalSampleResume();
  const promptData = resumeForPrompt(sample) as { sections: { id: string; type: string }[] };
  assert.equal(promptData.sections.length, sample.sections.length);
  assert.equal(promptData.sections[0].id, sample.sections[0].id);

  const messages = buildReviewMessages(sample, 'Senior Analyst role needing SQL and Tableau.');
  assert.equal(messages.length, 2);
  assert.ok(messages[1].content.includes('SQL and Tableau'));
  assert.ok(messages[1].content.includes(sample.sections[0].id));
  assert.ok(messages[0].content.includes('Return ONLY valid JSON'));

  const importMessages = buildImportMessages('Jane Doe\njane@example.com\nExperience\n- Did things');
  assert.equal(importMessages.length, 2);
  assert.ok(importMessages[1].content.includes('Jane Doe'));
  assert.ok(importMessages[0].content.includes('do not invent') || importMessages[0].content.includes('Do not invent'));
});
