# TuTu Resume Builders

A free, private, beginner-friendly resume builder built with React, TypeScript, Vite, and Tailwind CSS.

Pick a template, fill in your details one guided section at a time — or upload an existing resume and convert it — then download in any common format. Everything autosaves in your browser with no account required.

## Features

- **8 designed resume templates** — 4 ATS-friendly single-column looks (ATS Classic, Modern, Executive Serif, Compact One-Page) plus 4 layout-driven designs: Navy Sidebar (two-column with photo), Teal Two-Column, Violet Photo Header (header band with large round photo), and Bronze Timeline (dates in a left column). Photo-ready templates show an initials avatar until you upload a photo. Switch instantly; your content stays the same.
- **Guided, beginner-friendly editor** — one section at a time with writing tips, live preview, reorder/remove controls, undo/redo, and autosave to local storage.
- **Starter examples** — fictional student and early-career sample resumes (clearly labelled as demo data).
- **Profile photo (optional)** — upload a photo, automatically resized to a small JPEG for the resume header. US/UK/Canada guidance included.
- **Download in multiple formats**
  - PDF (direct A4 file download matching the chosen template)
  - Word `.docx`
  - Self-contained `.html` web page
  - Markdown `.md`
  - Plain text `.txt`
  - JSON backup (`.json`) for re-importing or moving devices
- **Upload & convert an existing resume** — supports `.pdf`, `.docx`, `.txt`, `.md`, and `.json` backups; converts into your chosen template.
- **Optional AI assistant (bring your own key)** — provider-agnostic OpenAI-compatible client that adds:
  - Resume review with score, strengths, prioritized suggestions, ATS notes, and keyword gaps
  - Optional job-description tailoring
  - Ready-to-use rewrites for summaries, experience bullets, and project descriptions — apply with one click (undoable)
  - Resume import/parsing from PDF, Word, and text
- **Built-in resume checklist** — 10 instant rule-based checks; no AI required.
- **Private by design** — drafts and AI settings live only in your browser's local storage.

## Getting Started

```bash
npm install
npm run dev
```

Open the printed local URL (default `http://localhost:5173`).

```bash
npm run build      # production build (single-file dist/index.html)
npm run preview    # preview the production build
npm test           # run unit tests (14 tests)
npm run typecheck  # TypeScript check
```

## Using AI Features

AI is optional and works with any OpenAI-compatible chat completions API (OpenAI, OpenRouter, Groq, local servers, etc.).

1. Click **AI** in the header (or **Set up AI** on the relevant card).
2. Choose a provider preset or enter a custom base URL.
3. Paste your API key and model name, optionally **Test connection**, then **Save settings**.

Notes:

- Your API key is stored **only in this browser's `localStorage`** and is sent directly to the endpoint you configure. It is never sent anywhere else and should never be committed to source control.
- Requests go to `BASE_URL/chat/completions` with `Authorization: Bearer <key>`.
- Prompts instruct the model to avoid inventing facts and to use placeholders like `[X%]` when a real metric is needed. Always review AI output for accuracy before downloading.

## Project Structure

```
src/
  ai/
    aiClient.ts       # OpenAI-compatible client, settings persistence, JSON extraction
    prompts.ts        # Review and import prompts (JSON-only, ID-targeted)
    review.ts         # Review sanitization, rewrite application, stale detection
    importFlow.ts     # File -> text -> AI -> Resume pipeline
    __tests__/ai.test.ts
  components/
    AiSettingsDialog.tsx
    AiReviewPanel.tsx
    StepStart.tsx     # Template choice, starters, upload/import
    StepInformation.tsx # Guided section editor + live preview + photo upload
    StepPreview.tsx   # Template switcher, checklist, AI review
    StepDownload.tsx  # PDF, Word, HTML, Markdown, TXT, JSON
    ...
  resume/
    types.ts, schema.ts, templates.ts, docStyles.ts, layout.ts
    layout.ts         # Two-column section splits, date ranges, initials
    state.ts          # Pure reducer with undo/redo history
    validation.ts     # Schema + download + guidance checks
    ResumeDocument.tsx # Layout-aware template renderer (React text nodes only)
    exportTxt.ts, exportDocx.ts, exportExtras.ts, exportPdf.ts
    importResume.ts   # Loose JSON -> Resume coercion
    fileText.ts       # PDF (pdfjs-dist) and DOCX (mammoth) text extraction
    __tests__/core.test.ts
  utils/
    image.ts          # Safe photo data URL + resize helper
```

## Privacy & Security

- Resume data, photos, and AI settings are stored only in the browser (`localStorage`).
- Exported HTML escapes all user text; no raw HTML is rendered.
- Photo uploads are validated (type, size, safe data URL pattern) and downscaled locally.
- No API keys or secrets are bundled in the app.
