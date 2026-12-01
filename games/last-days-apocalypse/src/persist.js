/** Dual-tier persistence — localStorage meta + IndexedDB chunk deltas — GDD §9.3 */

import { createCreationMemory } from './creation.js';

const META_KEY = 'lda-newhaven-v1-meta';
const DB_NAME = 'lda-newhaven-v1';
const DB_STORE = 'saves';

export function saveMeta(meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify({
      ...meta,
      savedAt: Date.now(),
    }));
  } catch {
    // Quota / private mode — game remains playable.
  }
}

export function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!indexedDB) {
      reject(new Error('no idb'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveWorldState(slot, state) {
  saveMeta({
    slot,
    day: state.character?.daySurvived,
    discoveries: state.creationMemory?.discoveries,
    calories: Math.round(state.phys?.caloriesBalanceKcal),
  });
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(state, slot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fall back to localStorage compressed-ish JSON for small slices
    try {
      localStorage.setItem(`${META_KEY}-slot-${slot}`, JSON.stringify(state));
    } catch { /* ignore */ }
  }
}

export async function loadWorldState(slot = 'slot1') {
  try {
    const db = await openDb();
    const state = await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get(slot);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (state) return state;
  } catch { /* fall through */ }
  try {
    const raw = localStorage.getItem(`${META_KEY}-slot-${slot}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function exportSaveBlob(state) {
  // Chunk-delta JSON; browsers may still gzip via Content-Encoding on upload hosts.
  const json = JSON.stringify(state);
  return new Blob([json], { type: 'application/json' });
}

export function downloadSave(state, filename = 'survivor.lda-save') {
  const blob = exportSaveBlob(state);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importSaveFile(file) {
  const text = await file.text();
  return JSON.parse(text);
}

export function defaultCreationMemory() {
  return createCreationMemory();
}
