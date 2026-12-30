// Loads pictures once, hands them to whoever asks.
const I = {}, base = new URL('../assets/art/', import.meta.url).href; export const made = {};
export function img(n) { if (made[n]) return Promise.resolve(made[n]); return I[n] ||= new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.src = base + n + '.webp'; const go = () => { made[n] = i; ok(i); }; i.onload = () => (i.decode ? i.decode().then(go, go) : go()); i.onerror = () => { delete I[n]; no(new Error('art ' + n)); }; }); }
export const got = n => made[n];
