// Где лежат данные: записи в localStorage, фото в IndexedDB. Наружу ничего не уходит.
import { empty, normalize } from './logic.js';
const KEY = 'sila-data', DB = 'sila-photos';
export let state = empty();
export let problem = '';
let before = null;
export function load() {
  let raw = null; try { raw = localStorage.getItem(KEY); } catch { problem = 'Браузер не даёт сохранять данные. Открой приложение не в приватном режиме.'; }
  if (!raw) return; let ok = null; try { ok = normalize(JSON.parse(raw)); } catch { /* битый JSON */ }
  if (ok) state = ok; else { try { localStorage.setItem(KEY + '-broken', raw); } catch { /* места нет */ } problem = 'Данные не прочитались. Восстанови их из копии в настройках.'; }
}
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); problem = ''; return true; } catch { problem = 'Не получилось сохранить: нет места или включён приватный режим.'; return false; } };
export const change = (fn) => { before = JSON.stringify(state); fn(state); return write(); };
export const quiet = (fn) => { fn(state); write(); }; // служебное: «Отменить» этого не касается
export const undo = () => { if (before) { state = JSON.parse(before); before = null; write(); } };
export const replace = (s) => { before = JSON.stringify(state); state = s; return write(); };

let dbp; const db = () => (dbp ||= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); }; }));
const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('p', mode), r = fn(t.objectStore('p')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
export const putPhoto = (p) => tx('readwrite', (s) => s.put(p));
export const getPhoto = (id) => tx('readonly', (s) => s.get(id));
export async function sweep() { // удалённые фото стираются при следующем запуске, чтобы работала отмена
  if (problem || !state.profile) return;
  try { const keep = new Set(state.photos.map((p) => p.id)), old = (await tx('readonly', (s) => s.getAllKeys())).filter((k) => !keep.has(k)); if (old.length) await tx('readwrite', (s) => { old.forEach((k) => s.delete(k)); }); } catch { /* базы нет */ }
}
export async function backup() { const photos = []; for (const { id } of state.photos) { const p = await getPhoto(id).catch(() => null); if (p) photos.push(p); } return JSON.stringify({ ...state, photoData: photos }); }
export async function restore(text) {
  let raw; try { raw = JSON.parse(text.trim()); } catch { return false; }
  const s = normalize(raw); if (!s || !s.profile) return false;
  const good = (Array.isArray(raw.photoData) ? raw.photoData : []).filter((p) => p && s.photos.some((x) => x.id === p.id) && typeof p.src === 'string' && /^data:image\/jpeg;base64,[\w+/=]+$/.test(p.src));
  for (const p of good) await putPhoto({ id: p.id, src: p.src });
  s.photos = s.photos.filter((x) => good.some((p) => p.id === x.id));
  return replace(s);
}
