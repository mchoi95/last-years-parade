// One save, kept on this device. It can be carried to another one as text.
import { G } from './ui.js'; const K = 'last-years-parade.v1'; let bad = false;
const pack = () => ({ v: 1, M: G.M, r: G.r, set: G.set });
export function save() { if (G.noSave) return; try { localStorage.setItem(K, JSON.stringify(pack())); } catch { bad = true; } } export const broken = () => bad;
export function load() { try { const d = JSON.parse(localStorage.getItem(K) || 'null'); return d && d.v === 1 ? d : null; } catch { return null; } }
export const code = () => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(pack()))));
export function read(t) { const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.trim().replace(/\s+/g, '')), c => c.charCodeAt(0)))); if (!d || d.v !== 1 || !d.M || typeof d.M.year !== 'number' || !d.M.tips) throw new Error('not a save'); (function safe(o) { if (typeof o === 'string') { if (/[<>&"`]/.test(o) || o.length > 200) throw new Error('not a save'); } else if (o && typeof o === 'object') for (const k in o) { safe(k); safe(o[k]); } })(d); return d; }
export const wipe = () => { G.noSave = true; localStorage.removeItem(K); };
export const keep = () => { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { } };
