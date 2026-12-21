import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Loader2, Redo2, Sparkles, Trash2, Undo2, AlertCircle } from 'lucide-react';
import { isAiConfigured, loadAiSettings, saveAiSettings, type AiSettings } from './ai/aiClient';
import { importResumeFromFile } from './ai/importFlow';
import { applyRewrite } from './ai/review';
import { AiSettingsDialog } from './components/AiSettingsDialog';
import { ConfirmDialog } from './components/ConfirmDialog';
import { StepDownload } from './components/StepDownload';
import { StepInformation } from './components/StepInformation';
import { StepPreview } from './components/StepPreview';
import { StepStart } from './components/StepStart';
import { Stepper } from './components/Stepper';
import { Btn } from './components/ui';
import { ResumeDocument } from './resume/ResumeDocument';
import { createBlankResume, createStarterResume } from './resume/schema';
import { createEditorState, editorReducer, setTemplate } from './resume/state';
import { deleteDraft, loadDraft, saveDraft } from './resume/storage';
import { DEFAULT_TEMPLATE, type StarterId } from './resume/templates';
import { isSectionNonEmpty } from './resume/validation';
import type { Resume, SectionType, Step, TemplateId } from './resume/types';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'unavailable';
const NEXT_LABEL: Record<Step, string> = {
  1: 'Continue to Add Details',
  2: 'Go to Preview & Check',
  3: 'Go to Download',
  4: '',
};
const STARTER_MESSAGES: Record<StarterId, string> = {
  student: 'Fictional student example loaded — replace every invented detail with your own.',
  professional: 'Fictional sample loaded — replace every invented detail with your own.',
};

export default function App() {
  const [editor, dispatch] = useReducer(editorReducer, undefined, () => createEditorState(createBlankResume(undefined, DEFAULT_TEMPLATE)));
  const [step, setStep] = useState<Step>(1);
  const [startTemplate, setStartTemplate] = useState<TemplateId>(DEFAULT_TEMPLATE);
  const [hydrated, setHydrated] = useState(false);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [malformedErrors, setMalformedErrors] = useState<string[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<SectionType | 'personal' | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingReplace, setPendingReplace] = useState<{ resume: Resume; message: string } | null>(null);
  const [aiSettings, setAiSettings] = useState<AiSettings>(() => loadAiSettings());
  const [aiDialogOpen, setAiDialogOpen] = useState(false);
  const pauseAutosave = useRef(false);
  const pdfCaptureRef = useRef<HTMLDivElement | null>(null);

  // Hydrate from local storage only on the client, after first render.
  useEffect(() => {
    const result = loadDraft();
    if (result.status === 'ok') {
      dispatch({ type: 'reset', resume: result.resume });
      setHasSavedDraft(true);
      setSaveStatus('saved');
    } else if (result.status === 'malformed') {
      setMalformedErrors(result.errors);
      setSaveStatus('error');
    } else if (result.status === 'unavailable') {
      setStorageWarning(result.reason);
      setSaveStatus('unavailable');
    }
    setHydrated(true);
  }, []);

  // Autosave watches present state only — never dispatches, so it never adds undo history.
  useEffect(() => {
    if (!hydrated || malformedErrors || storageWarning) return;
    if (pauseAutosave.current) {
      pauseAutosave.current = false;
      return;
    }
    setSaveStatus('saving');
    const timer = setTimeout(() => {
      const result = saveDraft(editor.present);
      if (result.status === 'saved') {
        setSaveStatus('saved');
        setLastSavedAt(Date.now());
        setHasSavedDraft(true);
      } else {
        setSaveStatus('error');
        setStorageWarning(result.reason);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [editor.present, hydrated, malformedErrors, storageWarning]);

  const onEdit = useCallback((apply: (current: Resume) => Resume, key?: string) => {
    setNotice(null);
    dispatch({ type: 'edit', at: Date.now(), key, apply });
  }, []);

  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);
  const clearFocusTarget = useCallback(() => setFocusTarget(null), []);

  // Keyboard shortcuts only when focus is not inside a form control (preserves native text undo).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField = target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable);
      if (inField || !(e.ctrlKey || e.metaKey)) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  const hasDraftContent = Boolean(
    editor.present.personal.fullName.trim()
    || editor.present.personal.email.trim()
    || editor.present.sections.some(isSectionNonEmpty),
  );

  const replaceResume = (resume: Resume, message: string) => {
    dispatch({ type: 'reset', resume });
    setNotice(message);
    setMalformedErrors(null);
    setStep(2);
  };

  // Ask before replacing an existing saved draft that actually has content.
  const requestReplace = (resume: Resume, message: string) => {
    if (hasSavedDraft && hasDraftContent && !malformedErrors) setPendingReplace({ resume, message });
    else replaceResume(resume, message);
  };

  const handleConfirmReplace = () => {
    if (!pendingReplace) return;
    replaceResume(pendingReplace.resume, pendingReplace.message);
    setPendingReplace(null);
  };

  const handleDeleteDraft = () => {
    const result = deleteDraft();
    setConfirmDelete(false);
    if (result.status === 'saved') {
      pauseAutosave.current = true;
      dispatch({ type: 'reset', resume: createBlankResume(undefined, startTemplate) });
      setHasSavedDraft(false);
      setMalformedErrors(null);
      setLastSavedAt(null);
      setSaveStatus('idle');
      setStep(1);
      setNotice('Local draft deleted. Pick a template to start again.');
    } else {
      setStorageWarning(result.reason);
    }
  };

  const goToFix = (target: SectionType | 'personal') => {
    setStep(2);
    setFocusTarget(target);
  };

  const handleSaveAiSettings = (next: AiSettings) => {
    const hadKey = Boolean(aiSettings.apiKey.trim());
    setAiSettings(next);
    saveAiSettings(next);
    setAiDialogOpen(false);
    if (isAiConfigured(next)) setNotice('AI settings saved in this browser.');
    else if (hadKey) setNotice('AI settings cleared from this browser.');
  };

  const handleImportFile = async (file: File) => {
    const result = await importResumeFromFile(file, startTemplate, aiSettings);
    const message = result.method === 'backup'
      ? `Backup restored from ${result.sourceName} — keep editing or pick a different template.`
      : `Converted ${result.sourceName} into your resume — check every detail is accurate before downloading.`;
    requestReplace(result.resume, message);
  };

  const statusText = (() => {
    if (malformedErrors) return 'Malformed draft ignored';
    if (saveStatus === 'saving') return 'Saving locally...';
    if (saveStatus === 'saved' && lastSavedAt) {
      return `Saved locally at ${new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    if (saveStatus === 'unavailable' || saveStatus === 'error') return 'Local save unavailable';
    if (hasSavedDraft) return 'Saved locally';
    return 'Not saved yet';
  })();

  return <>
    <div className="min-h-screen bg-slate-50 text-slate-900 print:hidden">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white"><FileText size={18} aria-hidden="true" /></span>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">TuTu Resume Builders</p>
              <p className="text-[11px] text-slate-500">Free templates · ATS-friendly · Saves in your browser</p>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
              {saveStatus === 'saving' ? <Loader2 size={12} className="animate-spin text-emerald-700" aria-hidden="true" />
                : malformedErrors || saveStatus === 'error' || saveStatus === 'unavailable'
                  ? <AlertCircle size={12} className="text-amber-700" aria-hidden="true" />
                  : <CheckCircle2 size={12} className="text-emerald-700" aria-hidden="true" />}
              {statusText}
            </span>
            <div className="flex items-center gap-1">
              <Btn size="sm" variant="secondary" onClick={() => setAiDialogOpen(true)} ariaLabel="AI settings" title="AI settings">
                <Sparkles size={14} className={isAiConfigured(aiSettings) ? 'text-violet-700' : ''} aria-hidden="true" />
                <span className="hidden sm:inline">AI</span>
              </Btn>
              <Btn size="sm" variant="secondary" onClick={undo} disabled={!editor.past.length} ariaLabel="Undo last change" title="Undo (Ctrl/Cmd+Z)">
                <Undo2 size={14} aria-hidden="true" /><span className="hidden sm:inline">Undo</span>
              </Btn>
              <Btn size="sm" variant="secondary" onClick={redo} disabled={!editor.future.length} ariaLabel="Redo last change" title="Redo (Ctrl/Cmd+Shift+Z)">
                <Redo2 size={14} aria-hidden="true" /><span className="hidden sm:inline">Redo</span>
              </Btn>
              <Btn size="sm" variant="ghost" onClick={() => setConfirmDelete(true)}
                disabled={!hasSavedDraft && !malformedErrors} ariaLabel="Delete saved draft" title="Delete saved draft">
                <Trash2 size={14} aria-hidden="true" /><span className="hidden sm:inline">Delete draft</span>
              </Btn>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-100 bg-slate-50/70">
          <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6">
            <Stepper current={step} onSelect={setStep} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {notice && <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="rounded px-1 text-emerald-700 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600">Dismiss</button>
        </div>}

        {step === 1 && <StepStart
          template={startTemplate}
          onSelectTemplate={setStartTemplate}
          hasSavedDraft={hasSavedDraft && hasDraftContent}
          storageWarning={storageWarning}
          malformedErrors={malformedErrors}
          onBlank={tpl => requestReplace(createBlankResume(undefined, tpl), 'Blank resume ready. Fill in your details step by step — tips are shown along the way.')}
          onStarter={(starter, tpl) => requestReplace(createStarterResume(starter, tpl), STARTER_MESSAGES[starter])}
          onContinue={() => setStep(2)}
          onDiscardMalformed={handleDeleteDraft}
          aiSettings={aiSettings}
          onImportFile={handleImportFile}
          onOpenAiSettings={() => setAiDialogOpen(true)}
        />}

        {step === 2 && <StepInformation
          resume={editor.present}
          onEdit={onEdit}
          focusTarget={focusTarget}
          onClearFocus={clearFocusTarget}
          onFinish={() => setStep(3)}
        />}

        {step === 3 && <StepPreview
          resume={editor.present}
          onFix={goToFix}
          onBack={() => setStep(2)}
          onSelectTemplate={tpl => onEdit(r => setTemplate(r, tpl))}
          aiSettings={aiSettings}
          onApplyRewrite={rewrite => onEdit(r => applyRewrite(r, rewrite))}
          onOpenAiSettings={() => setAiDialogOpen(true)}
        />}

        {step === 4 && <StepDownload
          resume={editor.present}
          onFix={() => setStep(2)}
          pdfCaptureRef={pdfCaptureRef}
        />}

        {/* Four-step navigation footer */}
        <nav aria-label="Step navigation" className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <Btn variant="secondary" className="w-full justify-center sm:w-auto" onClick={() => setStep(s => Math.max(1, s - 1) as Step)} disabled={step === 1}>
            <ArrowLeft size={15} aria-hidden="true" /> Back
          </Btn>
          {step < 4 && <Btn className="w-full justify-center sm:w-auto" onClick={() => setStep(s => Math.min(4, s + 1) as Step)}>
            {NEXT_LABEL[step]} <ArrowRight size={15} aria-hidden="true" />
          </Btn>}
        </nav>
      </main>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete your local draft?"
        description="This permanently removes the saved draft from this browser’s local storage and clears the editor to a blank resume. This cannot be undone."
        confirmLabel="Yes, delete draft"
        onConfirm={handleDeleteDraft}
        onCancel={() => setConfirmDelete(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingReplace)}
        title="Start a new resume?"
        description="Your current saved draft in this browser will be replaced by the new resume. This cannot be undone."
        confirmLabel="Yes, start new"
        onConfirm={handleConfirmReplace}
        onCancel={() => setPendingReplace(null)}
      />

      <AiSettingsDialog
        open={aiDialogOpen}
        settings={aiSettings}
        onSave={handleSaveAiSettings}
        onClose={() => setAiDialogOpen(false)}
      />
    </div>

    {/* Off-screen copy used for direct PDF download; becomes the print layout during Ctrl+P. */}
    <div className="pdf-stage" aria-hidden="true">
      <div ref={pdfCaptureRef} className="pdf-capture">
        <ResumeDocument resume={editor.present} printMode />
      </div>
    </div>
  </>;
}
