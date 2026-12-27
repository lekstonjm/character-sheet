import { normalize } from './model.js';
const KEY = 'fiches-dnd/v1';

export function loadAll() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return [];
  return JSON.parse(raw).map(normalize);
}
export const saveAll = chars => localStorage.setItem(KEY, JSON.stringify(chars));

// Le PDF modèle fourni par l'utilisateur est gardé dans IndexedDB.
function db() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('fiches-dnd', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}
async function kv(mode, fn) {
  const d = await db();
  try {
    return await new Promise((ok, ko) => {
      const tx = d.transaction('kv', mode);
      const r = fn(tx.objectStore('kv'));
      tx.oncomplete = () => ok(r.result);
      tx.onerror = tx.onabort = () => ko(tx.error);
    });
  } finally { d.close(); }
}
export const getTemplate = () => kv('readonly', s => s.get('template'));
export const setTemplate = bytes => kv('readwrite', s => s.put(bytes, 'template'));
