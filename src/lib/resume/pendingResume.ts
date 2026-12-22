import type { ParsedResumeData } from './types';

const DATA_KEY = 'cleverjobs_pending_resume';
const DB_NAME = 'cleverjobs';
const STORE = 'pending_resume';
const FILE_KEY = 'file';
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredPending {
  parsed: ParsedResumeData;
  fileName: string;
  savedAt: number;
}

export interface PendingResume {
  parsed: ParsedResumeData;
  file: File | null;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = run(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function savePendingResume(file: File, parsed: ParsedResumeData): Promise<void> {
  const meta: StoredPending = { parsed, fileName: file.name, savedAt: Date.now() };
  localStorage.setItem(DATA_KEY, JSON.stringify(meta));
  try {
    await withStore('readwrite', s => s.put(file, FILE_KEY));
  } catch (err) {
    console.warn('Could not keep the resume file; keeping parsed data only.', err);
  }
}

export async function loadPendingResume(): Promise<PendingResume | null> {
  const raw = localStorage.getItem(DATA_KEY);
  if (!raw) return null;

  let meta: StoredPending;
  try {
    meta = JSON.parse(raw) as StoredPending;
  } catch {
    await clearPendingResume();
    return null;
  }
  if (!meta?.parsed || Date.now() - meta.savedAt > MAX_AGE_MS) {
    await clearPendingResume();
    return null;
  }

  let file: File | null = null;
  try {
    const stored = await withStore<Blob | undefined>('readonly', s => s.get(FILE_KEY));
    if (stored) file = new File([stored], meta.fileName, { type: stored.type });
  } catch {
    file = null;
  }
  return { parsed: meta.parsed, file };
}

export async function clearPendingResume(): Promise<void> {
  localStorage.removeItem(DATA_KEY);
  try {
    await withStore('readwrite', s => s.delete(FILE_KEY));
  } catch {
    // nothing stored or IndexedDB unavailable
  }
}
