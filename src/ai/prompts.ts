import { SECTION_META } from '../resume/schema';
import { isSectionNonEmpty } from '../resume/validation';
import type { Resume } from '../resume/types';
import type { ChatMessage } from './aiClient';

export const MAX_PROMPT_CHARS = 18_000;

/** Compact, ID-preserving resume representation so the AI can target rewrites safely. */
export function resumeForPrompt(resume: Resume): unknown {
  const p = resume.personal;
  return {
    personal: {
      fullName: p.fullName,
      email: p.email,
      phone: p.phone,
      city: p.city,
      country: p.country,
      links: p.links.map(l => ({ label: l.label, url: l.url })),
    },
    sections: resume.sections.filter(isSectionNonEmpty).map(section => {
      const title = section.title || SECTION_META[section.type].label;
      if (section.type === 'summary') return { id: section.id, type: 'summary', title, body: section.body };
      return { id: section.id, type: section.type, title, items: section.items };
    }),
  };
}

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max)}\n...[truncated]`;
}

function reviewSystemPrompt(): string {
  return [
    'You are an expert resume writer, technical recruiter, and ATS (applicant tracking system) specialist.',
    'You review resumes honestly, specifically, and constructively. Point out what works and exactly how to improve it.',
    'Never invent employers, job titles, dates, degrees, certifications, or achievements that are not supported by the resume.',
    'When a rewrite would benefit from a number the candidate has not provided, insert a clear placeholder like [X%] or [N] so the candidate can replace it with a real value.',
    'Keep rewrites truthful, concise, and rich in relevant keywords. Do not use first-person pronouns or clichés.',
    'Return ONLY valid JSON with no markdown fences and no commentary.',
  ].join(' ');
}

export function buildReviewMessages(resume: Resume, jobDescription = ''): ChatMessage[] {
  const resumeJson = truncate(JSON.stringify(resumeForPrompt(resume)), MAX_PROMPT_CHARS - 4_000);
  const job = jobDescription.trim();
  const user = [
    'Review the resume below and respond with a single JSON object in exactly this shape:',
    '{',
    '  "score": <integer 0-100>,',
    '  "verdict": "<one or two sentence overall verdict>",',
    '  "strengths": ["<3-5 specific things done well>"],',
    '  "suggestions": [{"priority": "high" | "medium" | "low", "title": "<short action>", "detail": "<why and how>", "section": "<section name or empty>"}],',
    '  "rewrites": [',
    '    {"kind": "summary", "sectionId": "<summary section id>", "improved": "<rewritten summary>", "reason": "<why>"},',
    '    {"kind": "bullet", "sectionId": "<experience section id>", "itemId": "<experience item id>", "bulletId": "<bullet id>", "improved": "<rewritten bullet>", "reason": "<why>"},',
    '    {"kind": "projectDescription", "sectionId": "<projects section id>", "itemId": "<project item id>", "improved": "<rewritten description>", "reason": "<why>"}',
    '  ],',
    '  "missingKeywords": ["<important keywords missing from the resume>"],',
    '  "atsNotes": ["<formatting or ATS observations>"]',
    '}',
    '',
    'Rules:',
    '- Use ONLY ids that appear in the resume JSON. Skip a rewrite if you cannot find the matching id.',
    '- Provide 2-6 rewrites. Only rewrite an existing summary, existing experience bullets, or existing project descriptions. Omit items that are already strong.',
    '- Each rewritten bullet should start with a strong action verb, stay under 30 words, and avoid fabricating facts; use [X%]/[N] placeholders when a number would strengthen it.',
    '- Base missingKeywords on the job description when provided; otherwise infer typical keywords for the candidate\'s apparent target role.',
    '- Give 3-6 suggestions sorted by impact, with concrete advice rather than generic tips.',
    '- Score generously for strong resumes and rigorously for weak ones; score reflects overall impact, clarity, ATS readiness, and evidence of results.',
    '',
    `RESUME JSON:\n${resumeJson}`,
    job ? `\nTARGET JOB DESCRIPTION (tailor the review to this role):\n${truncate(job, 8_000)}` : '\nNo job description provided — evaluate as a general resume and suggest missing keywords for the likely target role.',
  ].join('\n');
  return [
    { role: 'system', content: reviewSystemPrompt() },
    { role: 'user', content: user },
  ];
}

export function buildImportMessages(rawText: string): ChatMessage[] {
  const system = [
    'You convert plain-text resumes into structured JSON for a resume builder.',
    'Extract only information present in the text. Do not invent employers, dates, degrees, metrics, or links.',
    'Keep the candidate\'s own wording as much as possible. If a field is unknown, use an empty string.',
    'Split achievement sentences into individual bullet strings. Normalize nothing else.',
    'Return ONLY valid JSON with no markdown fences and no commentary.',
  ].join(' ');
  const user = [
    'Convert the resume text below into exactly this JSON shape:',
    '{',
    '  "personal": {"fullName": "", "email": "", "phone": "", "city": "", "country": "", "links": [{"label": "", "url": ""}]},',
    '  "sections": [',
    '    {"type": "summary", "title": "Professional Summary", "body": ""},',
    '    {"type": "experience", "title": "Work Experience", "items": [{"title": "", "company": "", "location": "", "startDate": "", "endDate": "", "current": false, "bullets": ["..."]}]},',
    '    {"type": "education", "title": "Education", "items": [{"institution": "", "degree": "", "field": "", "startDate": "", "endDate": ""}]},',
    '    {"type": "skills", "title": "Skills", "items": [{"name": ""}]},',
    '    {"type": "projects", "title": "Projects", "items": [{"name": "", "description": "", "technologies": [], "link": ""}]},',
    '    {"type": "certifications", "title": "Certifications", "items": [{"name": "", "issuer": "", "date": "", "credentialLink": ""}]},',
    '    {"type": "languages", "title": "Languages", "items": [{"name": "", "proficiency": ""}]},',
    '    {"type": "awards", "title": "Awards", "items": [{"name": "", "issuer": "", "date": "", "description": ""}]},',
    '    {"type": "volunteering", "title": "Volunteering", "items": [{"organization": "", "role": "", "startDate": "", "endDate": "", "description": ""}]}',
    '  ]',
    '}',
    '',
    'Rules:',
    '- Only include section types that actually appear in the text, in the same order.',
    '- For experience/education/volunteering dates, use the original wording (e.g. "Jan 2022" or "2022") or "Present" via "current": true.',
    '- For links, create one entry per URL with a sensible short label (LinkedIn, GitHub, Portfolio, Website).',
    '- For skills, list each skill as its own item. Split comma-separated skill lists into separate items.',
    '- For languages, proficiency must be one of: "", "Native", "Fluent", "Professional", "Conversational", "Basic".',
    '- If the text is not a resume or contains no usable information, return {"personal":{"fullName":"","email":"","phone":"","city":"","country":"","links":[]},"sections":[]}.',
    '',
    `RESUME TEXT:\n${truncate(rawText, MAX_PROMPT_CHARS)}`,
  ].join('\n');
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}
