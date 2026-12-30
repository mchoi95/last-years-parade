// A year: the walk from nine o'clock to midnight.
import { CARDS, STARTER, FOES, CHAPTERS, TRINKETS, EVENTS, FIRST_POOL, FIRST_TRINKETS, UNLOCKS, UNLOCK_AT, PATHS } from './data.js';
import { march, learn, placeOf, ghostPlan, needFor, front } from './engine.js';
const WORDS = 'None One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty'.split(' '); // the small caps have old-style figures, and a 4 looks like a plus
export const yearWord = n => WORDS[n] || n;
export const rnd = r => { r.rs = (r.rs + 0x6D2B79F5) | 0; let t = Math.imul(r.rs ^ (r.rs >>> 15), 1 | r.rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const ri = (r, n) => Math.floor(rnd(r) * n);
export const pick = (r, a) => a[ri(r, a.length)];
export const shuffle = (r, a) => { for (let i = a.length - 1; i > 0; i--) { const j = ri(r, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const mk = (r, id, g = []) => ({ u: r.uid++, id, g: [...g], m: {}, b: 0, ch: 0, h: [0, 0, 0, 0] });
export const T = { light: 62, bossK: 1.5, bossA: 1.2 }; // tunables shared with the simulator

export const FOUNDERS = { year: 0, deck: [['hare', ['horn', 'horn']], ['hare', ['wing', 'horn']], ['sparrow', ['bloom', 'wing']], ['sparrow', ['horn']], ['cockerel', ['horn', 'eye']], ['wolf', ['horn', 'wing']], ['frogs', ['eye', 'wing']], ['raven', ['wing', 'eye']], ['goose', ['wing', 'wing']], ['hornet', ['eye', 'horn']], ['fox', ['eye', 'eye']], ['beetle', ['bloom']], ['spaniel', ['horn']]].map(([id, g]) => ({ id, g, b: 0, h: [1, 1, 1, 1] })) };
export const newMeta = () => ({ v: 1, year: 1, bells: 0, wins: 0, points: 0, unlocked: 0, last: null, heir: null, seen: {}, best: 0, bestActs: 0, history: [], tips: {} });
export const pool = M => [...FIRST_POOL, ...UNLOCKS.slice(0, M.unlocked).filter(u => u[0] === 'c').map(u => u.slice(2))];
export const tPool = M => [...FIRST_TRINKETS, ...UNLOCKS.slice(0, M.unlocked).filter(u => u[0] === 't').map(u => u.slice(2))];

export function newRun(M, seed) {
  const r = { v: 1, year: M.year, bells: Math.min(6, M.bells), rs: (seed ?? (Math.random() * 2 ** 31)) | 0, uid: 1, ch: 0, stop: 0, light: T.light, max: T.light, coins: 12, deck: [], trinkets: [], map: [], phase: 'path', candle: false, shake: false,
    pool: pool(M), tp: tPool(M), last: JSON.parse(JSON.stringify(M.last || FOUNDERS)), stats: { best: 0, acts: 0, meets: 0, grown: 0, line: null, marches: 0, stops: 0 } };
  r.seed = r.rs; r.deck = STARTER.map(id => mk(r, id));
  if (M.heir) { const h = mk(r, M.heir.id, M.heir.g); h.b = M.heir.b || 0; h.heir = true; r.deck.push(h); }
  r.map = CHAPTERS.map((_, c) => makeMap(r, c)); return r;
}
function makeMap(r, c) {
  const foes = shuffle(r, Object.keys(FOES).filter(k => FOES[k].ch === c && !FOES[k].elite && !FOES[k].boss)), el = Object.keys(FOES).find(k => FOES[k].ch === c && FOES[k].elite), evs = shuffle(r, Object.keys(EVENTS)); let fi = 0;
  const m = () => ({ k: 'meet', foe: foes[fi++ % foes.length] }), e = () => ({ k: 'event', ev: evs.pop() }), x = () => ({ k: 'elite', foe: el }), s = () => ({ k: 'stall' }), b = () => ({ k: 'fire' });
  const A = [[[m(), m()], [m(), e()], [s(), x(), e()], [m(), m()], [b(), s(), e()]], [[m(), m()], [e(), m()], [m(), x()], [s(), e()], [b(), m()]], [[m(), m()], [s(), m()], [e(), x()], [m(), e()], [b(), s()]]];
  return pick(r, A);
}
export const options = r => r.stop < 5 ? r.map[r.ch][r.stop] : [{ k: 'boss', foe: CHAPTERS[r.ch].boss }];
export const clock = r => (r.ch * 6 + r.stop) / 18; // 0 = nine o'clock, 1 = midnight

// ---------- meetings ----------
export function startMeet(r, node) {
  const B = { node, turn: 0, guard: r.trinkets.includes('pot') ? 10 : 0, trinkets: r.trinkets, coins: r.coins, draw: [], hand: [], disc: [], extra: 0, foe: null, places: 0, hits: 0 };
  const F = node.foe === 'lastyear' ? null : FOES[node.foe], kn = (1 + .035 * r.stop) * (1 + .14 * r.bells), ka = 1 + .07 * r.bells;
  if (F) B.foe = { id: node.foe, name: F.name, nerve: Math.round(F.nerve * (F.boss ? 1 + .14 * r.bells : kn)), guard: F.g0 || 0, dread: 0, tr: F.tr, ka, swell: 0, bruised: 0 };
  else {
    const L = r.last, gh = L.deck.map((c, i) => ({ ...c, u: 'g' + i, g: [...c.g] })), st = gh.reduce((a, c) => a + c.g.length, 0);
    const per = (c) => T.bossK * (70 + 48 * c.g.length + CARDS[c.id].rar * 26 + Math.min(60, (c.b || 0) * 3)) * (1 + .12 * r.bells) * (gh.length > 14 ? 14 / gh.length : 1);
    gh.forEach(c => { c.nerve = c.max = Math.round(per(c) * (r.shake ? .82 : 1)); c.out = false; });
    B.foe = { id: 'lastyear', name: L.year ? `The Parade of Year ${yearWord(L.year)}` : 'The Very First Parade', ghosts: gh, queue: shuffle(r, gh.map((_, i) => i)), line: [], guard: 0, dread: 0, tr: {}, ka, stages: st };
    B.foe.nerve = gh.reduce((a, g) => a + g.nerve, 0);
  }
  if (r.trinkets.includes('snuff')) B.foe.dread = [6, 16, 40][r.ch];
  B.foe.max = B.foe.nerve; B.draw = shuffle(r, r.deck.map(c => c.u)); r.deck.forEach(c => { c.ch = 0; c.waited = false; }); r.B = B; r.phase = 'battle'; beginTurn(r); return B;
}
export const card = (r, u) => (r.B && r.B.blots && r.B.blots[u]) || r.deck.find(c => c.u === u);
function drawN(r, n) { const B = r.B; while (n-- > 0) { if (!B.draw.length) { if (!B.disc.length) return; B.draw = shuffle(r, B.disc); B.disc = []; B.reshuffled = true; } B.hand.push(B.draw.pop()); } }
export function beginTurn(r) {
  const B = r.B, C = CHAPTERS[r.ch], f = B.foe, tr = f.tr; B.turn++; B.places = C.places + (r.trinkets.includes('chandelier') ? 1 : 0); B.lock = -1; B.ice = -1; B.netted = null; f.extra = 0;
  const n = Math.min(9, C.hand + (r.trinkets.includes('pack') ? 1 : 0) + (B.turn === 1 && r.trinkets.includes('boot') ? 2 : 0) + B.extra); B.extra = 0; B.reshuffled = false; drawN(r, n);
  if (tr.lock && B.turn % 2 === 0) { B.lock = ri(r, B.places); }
  if (tr.ice) B.ice = ri(r, B.places);
  if (tr.net && B.hand.length > 2) B.netted = pick(r, B.hand);
  if (f.ghosts) { const k = Math.min(5, f.ghosts.filter(g => !g.out).length), L = []; f.queue = f.queue.filter(i => !f.ghosts[i].out); while (L.length < k) { const i = f.queue.shift(); L.push(i); } f.queue.push(...L);
    const hab = g => { const h = g.h || [1, 1, 1, 1], t = h[0] + h[1] + h[2] || 1; return (h[2] - h[0]) / t; }; f.line = L.sort((a, b) => hab(f.ghosts[a]) - hab(f.ghosts[b])); }
}
export function intent(r, foe = r.B.foe, extra = 0) {
  const B = r.B;
  if (foe.ghosts) { const p = ghostPlan(foe, foe.ka * T.bossA * (1 + .13 * (B.turn - 1))); return { a: p.atk, x: 1, g: p.guard, c: p.chill, h: p.mend, plan: p }; }
  const F = FOES[foe.id], s = F.seq[(B.turn - 1) % F.seq.length], tr = foe.tr; if (s.wait) return { a: 0, x: 1, wait: s.wait };
  let a = s.a || 0, x = s.x || 1; if (a) { a += (tr.swell || 0) * (B.turn - 1) + (foe.bruised || 0) + extra + (foe.extra || 0); } if (tr.spread) x += B.turn - 1;
  return { a: Math.round(a * foe.ka), x, g: s.g || 0 };
}
export const capacity = B => B.places - (B.lock >= 0 ? 1 : 0);
export const forecast = (r, line) => march(r.B, line.map(u => card(r, u)), r.B.hand.filter(u => !line.includes(u)).map(u => card(r, u)));
// Play the turn. Returns everything the UI needs to show it.
export function playMarch(r, line) {
  const B = r.B, held = B.hand.filter(u => !line.includes(u)), L = line.map(u => card(r, u)), H = held.map(u => card(r, u)), R = march(B, L, H), n = L.length;
  const res = { R, line, held, grew: [], foeActs: null };
  B.foe = R.foe; B.guard = R.guard; const k = r.trinkets.includes('purse') ? 1.5 : 1; r.coins += Math.round(R.coins * k); B.coins = r.coins; r.light = Math.min(r.max, r.light + R.heal);
  for (const [u, v] of R.train) card(r, u).b += v; L.forEach(c => { c.ch = 0; c.waited = false; }); H.forEach(c => { c.waited = true; }); for (const [u, v] of R.charge) card(r, u).ch += v;
  L.forEach((c, i) => { const p = placeOf(i, n); if (c.h) c.h[p === 'horn' ? 0 : p === 'eye' ? 1 : 2]++; const g = learn(c, p, p === 'wing' && r.trinkets.includes('net') ? 2 : 1, r.trinkets); if (g) res.grew.push([c.u, g]); });
  H.forEach(c => { if (c.h) c.h[3]++; const g = learn(c, 'bloom', 1, r.trinkets); if (g) res.grew.push([c.u, g]); });
  r.stats.grown += res.grew.length; r.stats.marches++; if (R.total > r.stats.best) { r.stats.best = R.total; r.stats.line = L.map(c => ({ id: c.id, g: [...c.g] })); } r.stats.acts = Math.max(r.stats.acts, R.acts);
  B.extra += R.draw; B.disc.push(...B.hand.filter(u => !(B.blots && B.blots[u] && line.includes(u)))); B.hand = []; B.keep = R.keep; res.extra = R.extra;
  if (B.foe.nerve <= 0) { res.win = true; return res; }
  res.foeActs = foeTurn(r, R); if (r.light <= 0) res.lose = true; else if (B.foe.nerve <= 0) res.win = true; else { beginTurn(r); }
  return res;
}
function foeTurn(r, R) {
  const B = r.B, f = B.foe, out = { dread: 0, hits: [], took: 0 };
  if (f.dread > 0) { out.dread = f.dread; let left = f.dread; if (f.ghosts) { out.gone = []; while (left > 0) { const gi = front(f); if (gi < 0) break; const g = f.ghosts[gi], d = Math.min(g.nerve, left); g.nerve -= d; left -= d; if (g.nerve <= 0) { g.out = true; out.gone.push(gi); } } f.nerve = f.ghosts.reduce((a, g) => a + Math.max(0, g.nerve), 0); } else { f.nerve -= left; if (f.nerve <= 0 && f.tr.again && !f.returned) { f.returned = true; f.nerve = Math.round(f.max / 2); out.again = true; } }
    if (!R.steady) f.dread = Math.floor(f.dread / 2); if (f.nerve <= 0) { f.nerve = 0; out.dead = true; return out; } }
  const I = intent(r, f, R.extra); out.intent = I; f.guard = f.ghosts ? 0 : Math.min(f.guard, FOES[f.id].g0 ? f.guard : 0);
  let g = B.guard;
  for (let h = 0; h < I.x && I.a > 0; h++) { let a = I.a; const b = Math.min(g, a); g -= b; a -= b; if (a > 0 && !B.hits && r.trinkets.includes('crumple')) { a = Math.ceil(a / 2); } if (a > 0) B.hits++; r.light -= a; out.took += a; out.hits.push({ a: I.a, b, d: a }); }
  if (I.c) { r.light -= I.c; out.chill = I.c; out.took += I.c; }
  if (I.g) f.guard += I.g; if (I.h && f.ghosts) { const gi = front(f); if (gi >= 0) { const q = f.ghosts[gi]; q.nerve = Math.min(q.max, q.nerve + I.h); f.nerve = f.ghosts.reduce((a, x) => a + Math.max(0, x.nerve), 0); out.mend = I.h; } }
  if (f.tr.regen) { const v = Math.min(f.max - f.nerve, f.tr.regen); f.nerve += v; out.regen = v; }
  if (f.tr.thief && out.took > 0) { const v = Math.min(r.coins, f.tr.thief); r.coins -= v; B.coins = r.coins; out.stole = v; }
  if (f.tr.blot) { const u = 'b' + B.turn; (B.blots ||= {})[u] = { u, id: 'blot', g: [], m: {}, b: 0 }; B.draw.splice(ri(r, B.draw.length + 1), 0, u); out.blot = true; }
  f.bruised = 0; const spare = g; B.guard = Math.min(spare, (B.keep || 0) + (r.trinkets.includes('urn') ? Math.floor(spare / 2) : 0)); out.kept = B.guard; B.keep = 0;
  if (r.light <= 0 && r.trinkets.includes('candle') && !r.candle) { r.candle = true; r.light = 20; out.candle = true; }
  return out;
}
export function finishMeet(r, R) {
  const B = r.B, k = B.node.k, ch = r.ch, big = k === 'elite' || k === 'boss'; const over = R ? Math.min(12 + 6 * ch, Math.floor(Math.sqrt(R.over || 0) * .8)) : 0;
  let base = (k === 'boss' ? 26 : k === 'elite' ? 18 : 9) + ri(r, 5) + ch * 3; if (r.trinkets.includes('purse')) base = Math.round(base * 1.5); r.coins += base + over; r.stats.meets++; const healed = Math.min(r.max - r.light, (r.trinkets.includes('chair') ? 5 : 0)); r.light += healed;
  r.reward = { coins: base, over, healed, cards: null, trinkets: null }; const last = k === 'boss' && r.ch === 2; r.B = null;
  if (last) { r.phase = 'won'; return; }
  r.reward.cards = offer(r, 3, k === 'boss' ? 2 : k === 'elite' ? 1 : 0); if (big) r.reward.trinkets = offerT(r, k === 'boss' ? 3 : 2); r.phase = 'reward';
}
export function offer(r, n, luck = 0) {
  const out = [], seen = new Set(), own = id => r.deck.filter(c => c.id === id).length; let guard = 0, known = 0; // mostly strangers: at most one animal you already have, and never a third of the same
  while (out.length < n && guard++ < 200) { const q = rnd(r), first = r.stats.meets <= 1 && !luck && !out.length, rar = first ? 1 : q < [.06, .16, .4][luck] + r.ch * .04 ? 2 : q < [.4, .6, .8][luck] + r.ch * .06 ? 1 : 0; const c = r.pool.filter(id => CARDS[id].rar === rar && !seen.has(id) && (guard > 60 || (own(id) < 2 && (!known || !own(id))))); if (!c.length) continue; const id = pick(r, c); seen.add(id); if (own(id)) known++; out.push(fresh(r, id)); }
  return shuffle(r, out);
}
export function fresh(r, id) { const g = [], q = rnd(r); const a = r.ch === 0 ? 0 : r.ch === 1 ? (q < .55 ? 1 : 0) : (q < .35 ? 2 : 1); for (let i = 0; i < a; i++) g.push(pick(r, PATHS)); return mk(r, id, g); }
export function stranger(r) { const L = r.pool.filter(id => CARDS[id].rar), id = pick(r, L.filter(id => !r.deck.some(c => c.id === id)).length ? L.filter(id => !r.deck.some(c => c.id === id)) : L); return mk(r, id, Array.from({ length: Math.min(2, r.ch + 1) }, () => pick(r, PATHS))); } // uncommon or rare, and already grown
export const offerT = (r, n) => shuffle(r, r.tp.filter(t => !r.trinkets.includes(t))).slice(0, n);
export function gainT(r, t) { r.trinkets.push(t); }
export function advance(r) { r.reward = null; r.shop = null; r.event = null; r.stats.stops++; if (r.stop >= 5) { r.ch++; r.stop = 0; r.light = Math.min(r.max, r.light + Math.round(r.max * .45)); } else r.stop++; r.phase = 'path'; }
export function openStall(r) { r.phase = 'shop'; const cs = offer(r, 3, 1); r.shop = { cards: cs.map(c => ({ c, cost: [14, 22, 36][CARDS[c.id].rar] + c.g.length * 8 })), tr: offerT(r, 2).map(t => ({ t, cost: 34 + ri(r, 9) })), warm: 12, part: 18 }; }
export const leading = c => PATHS.reduce((a, p) => ((c.m[p] || 0) > (c.m[a] || 0) ? p : a), 'horn');
export function endRun(M, r, won) { // the year is over: this parade becomes last year's
  const pts = r.stats.stops + r.ch * 3 + (won ? 12 : 0), before = M.points; M.points += pts; const news = []; while (M.unlocked < UNLOCKS.length && M.points >= UNLOCK_AT[M.unlocked]) news.push(UNLOCKS[M.unlocked++]);
  const snap = r.deck.map(c => ({ id: c.id, g: [...c.g], b: c.b, h: c.h })); M.best = Math.max(M.best, r.stats.best); M.bestActs = Math.max(M.bestActs, r.stats.acts); if (won) { M.wins++; M.bells++; }
  M.history.push({ y: r.year, won, ch: r.ch, stop: r.stop, best: r.stats.best, line: r.stats.line, by: r.B ? r.B.foe.name : null }); if (M.history.length > 40) M.history.shift();
  M.last = { year: r.year, deck: snap, won }; M.heir = null; M.year++; r.phase = 'over'; r.end = { won, pts, before, news }; return r.end;
}
export function keepsake(M, i) { const c = M.last.deck.splice(i, 1)[0]; M.heir = c; return c; }
// Light lost to an answer, hit by hit: the same sum foeTurn does, so the number on screen is always the number you get.
export function taken(r, I, guard) { let g = guard, hits = r.B.hits || 0, t = 0; for (let h = 0; h < (I.x || 1) && I.a > 0; h++) { const b = Math.min(g, I.a); let a = I.a - b; g -= b; if (a > 0 && !hits && r.trinkets.includes('crumple')) a = Math.ceil(a / 2); if (a > 0) hits++; t += a; } return t + (I.c || 0); }
