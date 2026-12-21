import { DRAFT_STORAGE_KEY, deserializeResume, serializeResume } from './schema';
import type { Resume } from './types';

export interface DraftStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type LoadDraftResult =
  | { status: 'ok'; resume: Resume }
  | { status: 'empty' }
  | { status: 'malformed'; errors: string[] }
  | { status: 'unavailable'; reason: string };

export type SaveDraftResult =
  | { status: 'saved' }
  | { status: 'error'; reason: string };

const PROBE_KEY = '__resume_builder_storage_probe__';

/** Checks availability without throwing in restricted/private browsing modes. */
export function getBrowserStorage(): DraftStore | null {
  if (typeof window === 'undefined') return null;
  try {
    const storage = window.localStorage;
    if (!storage) return null;
    storage.setItem(PROBE_KEY, '1');
    storage.removeItem(PROBE_KEY);
    return storage;
  } catch {
    return null;
  }
}

export function loadDraft(store?: DraftStore | null): LoadDraftResult {
  const target = store === undefined ? getBrowserStorage() : store;
  if (!target) return { status: 'unavailable', reason: 'Local storage is not available in this browser.' };
  let raw: string | null;
  try {
    raw = target.getItem(DRAFT_STORAGE_KEY);
  } catch {
    return { status: 'unavailable', reason: 'Could not read local storage.' };
  }
  if (raw === null || raw.trim() === '') return { status: 'empty' };
  const result = deserializeResume(raw);
  if (!result.ok) return { status: 'malformed', errors: result.errors };
  return { status: 'ok', resume: result.data };
}

export function saveDraft(resume: Resume, store?: DraftStore | null): SaveDraftResult {
  const target = store === undefined ? getBrowserStorage() : store;
  if (!target) return { status: 'error', reason: 'Local storage is not available; download a TXT copy to keep your work.' };
  try {
    target.setItem(DRAFT_STORAGE_KEY, serializeResume(resume));
    return { status: 'saved' };
  } catch {
    return { status: 'error', reason: 'Could not save to local storage (it may be full or blocked).' };
  }
}

export function deleteDraft(store?: DraftStore | null): SaveDraftResult {
  const target = store === undefined ? getBrowserStorage() : store;
  if (!target) return { status: 'error', reason: 'Local storage is not available.' };
  try {
    target.removeItem(DRAFT_STORAGE_KEY);
    return { status: 'saved' };
  } catch {
    return { status: 'error', reason: 'Could not delete the local draft.' };
  }
}
