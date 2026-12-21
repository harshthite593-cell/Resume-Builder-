import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, Sparkles, Trash2, X } from 'lucide-react';
import {
  AI_PRESETS, clearAiSettings, createDefaultAiSettings, isAiConfigured, testAiConnection,
  type AiPresetId, type AiSettings,
} from '../ai/aiClient';
import { Btn } from './ui';

export function AiSettingsDialog({ open, settings, onSave, onClose }: {
  open: boolean;
  settings: AiSettings;
  onSave: (settings: AiSettings) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<AiSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setTestResult(null);
      setShowKey(false);
    }
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const pickPreset = (preset: (typeof AI_PRESETS)[number]) => {
    setTestResult(null);
    setDraft(prev => ({
      apiKey: prev.apiKey,
      baseUrl: preset.baseUrl || prev.baseUrl,
      model: preset.model || prev.model,
    }));
  };

  const activePreset: AiPresetId | null = (() => {
    const normalized = draft.baseUrl.trim().replace(/\/+$/, '');
    const match = AI_PRESETS.find(p => p.id !== 'custom' && p.baseUrl === normalized);
    return match ? match.id : 'custom';
  })();

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const reply = await testAiConnection(draft);
      setTestResult({ ok: true, text: `Connected — the model replied “${reply}”.` });
    } catch (err) {
      setTestResult({ ok: false, text: err instanceof Error ? err.message : 'Connection test failed.' });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    onSave({ apiKey: draft.apiKey.trim(), baseUrl: draft.baseUrl.trim().replace(/\/+$/, ''), model: draft.model.trim() });
  };

  const handleClear = () => {
    clearAiSettings();
    setDraft(createDefaultAiSettings());
    setTestResult(null);
    onSave(createDefaultAiSettings());
  };

  const configured = isAiConfigured(draft);
  const baseUrlInvalid = draft.baseUrl.trim() !== '' && !/^https?:\/\//i.test(draft.baseUrl.trim());

  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div role="dialog" aria-modal="true" aria-labelledby="ai-settings-title"
      className="my-8 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700"><Sparkles size={18} aria-hidden="true" /></span>
          <div>
            <h2 id="ai-settings-title" className="text-base font-bold text-slate-900">AI settings</h2>
            <p className="text-[11px] text-slate-500">Optional — powers resume review, rewriting, and import from PDF/Word.</p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close AI settings"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600"><X size={17} /></button>
      </div>

      <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50/60 p-3 text-[11px] leading-relaxed text-violet-950">
        Bring your own API key from any OpenAI-compatible provider. Your key is stored <strong>only in this browser</strong> (local storage) and is sent directly to the endpoint you choose — never to us.
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <p className="mb-1.5 text-xs font-semibold text-slate-700">Provider</p>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="AI provider preset">
            {AI_PRESETS.map(preset => <button key={preset.id} type="button" onClick={() => pickPreset(preset)}
              aria-pressed={activePreset === preset.id}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 ${
                activePreset === preset.id
                  ? 'border-violet-700 bg-violet-700 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50'
              }`}>
              {preset.label}
            </button>)}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">{AI_PRESETS.find(p => p.id === activePreset)?.hint}</p>
        </div>

        <div>
          <label htmlFor="ai-api-key" className="mb-1 block text-xs font-semibold text-slate-700">API key</label>
          <div className="flex gap-1.5">
            <input id="ai-api-key" type={showKey ? 'text' : 'password'} value={draft.apiKey} autoComplete="off" spellCheck={false}
              onChange={e => { setDraft(d => ({ ...d, apiKey: e.target.value })); setTestResult(null); }}
              placeholder="Paste your provider API key"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-violet-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-1" />
            <button type="button" onClick={() => setShowKey(v => !v)} aria-label={showKey ? 'Hide API key' : 'Show API key'}
              className="shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600">
              {showKey ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="ai-base-url" className="mb-1 block text-xs font-semibold text-slate-700">Base URL</label>
          <input id="ai-base-url" type="url" value={draft.baseUrl} spellCheck={false}
            onChange={e => { setDraft(d => ({ ...d, baseUrl: e.target.value })); setTestResult(null); }}
            placeholder="https://api.openai.com/v1"
            aria-invalid={baseUrlInvalid}
            className={`w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
              baseUrlInvalid ? 'border-red-400 focus-visible:ring-red-500' : 'border-slate-300 focus:border-violet-600 focus-visible:ring-violet-600'
            }`} />
          <p className="mt-1 text-[11px] text-slate-500">Requests go to <span className="font-mono">BASE_URL/chat/completions</span> — the OpenAI-compatible format used by most AI providers.</p>
        </div>

        <div>
          <label htmlFor="ai-model" className="mb-1 block text-xs font-semibold text-slate-700">Model</label>
          <input id="ai-model" type="text" value={draft.model} spellCheck={false}
            onChange={e => { setDraft(d => ({ ...d, model: e.target.value })); setTestResult(null); }}
            placeholder="e.g. gpt-4o-mini"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-violet-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 focus-visible:ring-offset-1" />
        </div>

        {baseUrlInvalid && <p role="alert" className="text-xs text-red-700">Base URL must start with https:// (or http://localhost for a local model server).</p>}
        {!configured && !baseUrlInvalid && <p className="text-[11px] text-amber-800">Enter an API key, base URL, and model to enable AI features.</p>}

        {testResult && <div role="status" className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
          testResult.ok ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-red-300 bg-red-50 text-red-900'
        }`}>
          {testResult.ok ? <CheckCircle2 size={15} className="mt-0.5 shrink-0" aria-hidden="true" /> : <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />}
          <span className="break-words">{testResult.text}</span>
        </div>}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2">
          <Btn size="sm" variant="secondary" disabled={!configured || testing} onClick={() => { void handleTest(); }}>
            {testing ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Sparkles size={14} aria-hidden="true" />}
            {testing ? 'Testing…' : 'Test connection'}
          </Btn>
          {settings.apiKey && <Btn size="sm" variant="ghost" onClick={handleClear} title="Remove saved AI settings from this browser">
            <Trash2 size={14} aria-hidden="true" /> Clear
          </Btn>}
        </div>
        <div className="flex items-center gap-2">
          <Btn size="sm" variant="secondary" onClick={onClose}>Cancel</Btn>
          <Btn size="sm" onClick={handleSave} disabled={baseUrlInvalid}>Save settings</Btn>
        </div>
      </div>
    </div>
  </div>;
}
