// The march: a pure, deterministic resolver. Same line in, same noise out.
import { CARDS, MARKS } from './data.js';
export const CAP = 100, ENC_NOISE = .25;
export const lvl = (c, p) => { let n = 0; for (const g of c.g) if (g === p) n++; return n; };
const isWild = c => c.id !== 'blot' && c.g.some(p => CARDS[c.id].grow[p].wild);
const fam = c => c.id === 'blot' ? null : CARDS[c.id].fam;
const isFam = (c, f) => c && c.id !== 'blot' && (fam(c) === f || isWild(c));
export const kin = (a, b) => !!(a && b && a.id !== 'blot' && b.id !== 'blot' && (fam(a) === fam(b) || isWild(a) || isWild(b)));
export const placeOf = (i, n) => i === 0 ? 'horn' : i === n - 1 ? 'wing' : 'eye';

export function march(B, line, held) {
  const T = B.trinkets, n = line.length, has = t => T.includes(t), f0 = B.foe, tr = f0.tr || {};
  const foe = { ...f0, ghosts: f0.ghosts && f0.ghosts.map(g => ({ ...g })) };
  const R = { ev: [], acts: 0, encores: 0, noise: 1, peak: 1, total: 0, guard: B.guard, heal: 0, coins: 0, draw: 0, keep: 0, train: [], charge: [], over: 0, foe, steady: false, shell: !!tr.shell, extra: 0, best: 0 };
  const ev = R.ev, boosts = line.map(() => ({ scare: 0, guard: 0 })), aura = {}; let encBonus = 0, dead = false, deathAct = 0, complained = false;
  const kinds = (() => { const s = new Set(); let w = 0; for (const c of line) { if (c.id === 'blot') continue; s.add(fam(c)); if (isWild(c)) w++; } return Math.min(3, s.size + w); })();
  const slow = tr.hush ? .5 : 1;
  const addNoise = (d, i, why) => { d *= slow; if (!d) return; R.noise = Math.max(1, Math.round((R.noise + d) * 1000) / 1000); after(i); ev.push({ k: 'noise', i, d, n: R.noise, why }); };
  const after = i => { R.peak = Math.max(R.peak, R.noise); if (tr.bluff && foe.guard > 0 && R.noise >= tr.bluff) { foe.guard = 0; ev.push({ k: 'crumble', i }); } if (tr.complain && !complained && R.noise > tr.complain) { complained = true; R.extra += 10; ev.push({ k: 'complain', i }); } };
  const hurt = (amt, i, src) => { // amt already multiplied by noise
    amt = Math.round(amt); if (amt <= 0) return; R.total += amt; R.best = Math.max(R.best, amt); let ab = 0, left = amt; const e = { k: 'scare', i, amt, src, out: [] };
    if (R.shell && src !== 'dread') { R.shell = false; ev.push({ k: 'shrug', i, amt }); R.total -= amt; return; }
    if (foe.guard > 0 && !has('drill') && src !== 'dread') { ab = Math.min(foe.guard, left); foe.guard -= ab; left -= ab; }
    e.ab = ab; e.fg = foe.guard;
    if (tr.bruise && left > 0) foe.bruised = (foe.bruised || 0) + tr.bruise;
    if (foe.ghosts) {
      while (left > 0) { const gi = front(foe); if (gi < 0) break; const g = foe.ghosts[gi], d = Math.min(g.nerve, left); g.nerve -= d; left -= d; if (g.nerve <= 0) { g.out = true; e.out.push(gi); } }
      foe.nerve = foe.ghosts.reduce((a, g) => a + Math.max(0, g.nerve), 0);
    } else {
      foe.nerve -= left; left = 0;
      if (foe.nerve <= 0) { if (tr.again && !foe.returned) { foe.returned = true; foe.nerve = Math.round(foe.max / 2); e.again = true; } else { left = -foe.nerve; foe.nerve = 0; } }
    }
    if (foe.nerve <= 0) { if (!dead) { dead = true; deathAct = R.acts; e.dead = true; } R.over += left; e.over = R.over; }
    e.nerve = foe.nerve; ev.push(e);
  };
  const guard = (g, i, why) => { g = Math.round(g); if (g > 0) { R.guard += g; ev.push({ k: 'guard', i, amt: g, n: R.guard, why }); } };
  const dread = (d, i, why) => { d = Math.round(d); if (d > 0) { foe.dread = (foe.dread || 0) + d; ev.push({ k: 'dread', i, amt: d, n: foe.dread, why }); } };
  const heal = (h, i, why) => { h = Math.round(h); if (h > 0) { R.heal += h; ev.push({ k: 'heal', i, amt: h, why }); } };
  const coin = (c, i, why) => { c = Math.round(c); if (c > 0) { R.coins += c; ev.push({ k: 'coin', i, amt: c, why }); } };

  const ctx = (i, enc, u) => { const card = line[i]; return {
    i, n, enc, card, line, first: i === 0, last: i === n - 1 && n > 1, mid: i > 0 && i < n - 1, kinds, held: held.length, encores: 0, purse: B.coins + R.coins,
    get nextTo() { return (i > 0) + (i < n - 1); }, get totalGuard() { return R.guard; }, get foeDread() { return foe.dread || 0; },
    count: f => line.reduce((a, c) => a + (isFam(c, f) ? 1 : 0), 0), is: (j, f) => isFam(line[j], f), beside: f => (isFam(line[i - 1], f) ? 1 : 0) + (isFam(line[i + 1], f) ? 1 : 0),
    each: fn => line.forEach(fn), encore: j => act(j, true), boost: (j, k, v) => { if (boosts[j]) { boosts[j][k] += v; ev.push({ k: 'boost', i, j, amt: v, u }); } }, aura: (f, k, v) => { aura[f] = (aura[f] || 0) + v; ev.push({ k: 'aura', i, f, amt: v, u }); },
    guard: g => guard(g, i, u), dread: d => dread(d, i, u), heal: h => heal(h, i, u), coin: c => coin(c, i, u), noise: d => addNoise(d, i, u ? 'held' : ''), draw: d => { R.draw += d; }, encNoise: v => { encBonus += v; },
    train: v => { R.train.push([u ?? card.u, v]); ev.push({ k: 'train', u, amt: v }); }, charge: v => { R.charge.push([u ?? card.u, v]); ev.push({ k: 'train', u, amt: v }); }, steady: () => { R.steady = true; },
    rawScare: v => hurt(v, i, 'raw'), bite: () => { if (foe.dread > 0) hurt(foe.dread, i, 'dread'); } }; };

  const busy = [];
  function act(i, enc) { // nobody can be called back in the middle of their own turn: chains end, however long they get
    if (R.acts >= CAP || i < 0 || i >= n || busy[i]) return; busy[i] = 1;
    R.acts++; const card = line[i]; ev.push({ k: 'act', i, enc, a: R.acts });
    if (enc) { R.encores++; addNoise(ENC_NOISE + encBonus, i, 'encore'); if (has('horn') && R.encores % 3 === 0) addNoise(1, i, 'horn'); if (has('hive')) hurt(3 * R.noise, i, 'hive'); }
    else if (i > 0 && kin(line[i - 1], card)) addNoise(has('sheet') ? .75 : .5, i, 'kin');
    if (card.id !== 'blot') perform(i, enc, 0);
    busy[i] = 0;
  }
  function perform(i, enc, d) {
    const card = line[i], D = CARDS[card.id], c = ctx(i, enc); c.encores = R.encores;
    const s = { scare: 0, hits: 1, guard: 0, noise: 0, mul: 1, dread: 0, heal: 0, coin: 0, draw: 0, dbl: D.dbl || 1, ...D.s };
    if (D.mod) D.mod(c, s);
    const gs = []; for (const p of new Set(card.g)) gs.push([D.grow[p], lvl(card, p)]);
    for (const [g, p] of gs) if (g.mod) g.mod(c, s, p);
    s.scare += (card.b || 0) + (card.ch || 0) + boosts[i].scare; for (const f in aura) if (isFam(card, f)) s.scare += aura[f];
    if (i === 0 && has('plume')) s.scare += 7; if (c.mid && has('bicorne')) s.scare += 4;
    for (const [g, p] of gs) if (g.late) g.late(c, s, p);
    if (B.ice === i) { s.scare /= 2; s.guard /= 2; s.noise /= 2; s.dread /= 2; s.mul = 1 + (s.mul - 1) / 2; }
    if (s.noise) addNoise(s.noise, i);
    if (s.mul !== 1) { const x = 1 + (s.mul - 1) * slow; R.noise = Math.round(R.noise * x * 1000) / 1000; after(i); ev.push({ k: 'noise', i, x, n: R.noise }); }
    if (s.crack && foe.guard > 0) { foe.guard = 0; ev.push({ k: 'crumble', i }); }
    if (D.mimic) {
      let t = i - 1, k = 1; if (c.first) { const h = lvl(card, 'horn'); t = h ? i + 1 : -1; k = Math.max(1, h); } if (c.last && lvl(card, 'wing')) k = 1 + lvl(card, 'wing');
      if (s.scare > 0) hurt(s.scare * R.noise, i);
      if (line[t] && line[t].id !== 'blot' && d < 6) for (let q = 0; q < k; q++) { ev.push({ k: 'mimic', i, t }); perform(t, enc, d + 1); }
    } else if (s.scare > 0) for (let h = 0; h < Math.min(40, s.hits); h++) { if (s.perHit) addNoise(s.perHit, i, 'hit'); hurt(s.scare * R.noise, i); }
    guard(s.guard, i); dread(s.dread * R.noise, i);
    if (s.dbl > 1 && foe.dread > 0) { foe.dread = Math.min(99999, foe.dread * s.dbl); ev.push({ k: 'dread', i, x: s.dbl, n: foe.dread }); }
    for (const [g, p] of gs) if (g.afterDread) g.afterDread(c, p);
    heal(s.heal, i); coin(s.coin, i); R.draw += s.draw; R.keep += s.keep || 0;
    for (const [g, p] of gs) if (g.early) g.after(c, p);
    if (D.after) D.after(c);
    for (const [g, p] of gs) if (g.after && !g.early) g.after(c, p);
  }
  // cards held back go first, quietly
  if (has('hat')) addNoise(.5, 0, 'hat');
  for (const h of held) { if (h.id === 'blot') continue; for (const p of new Set(h.g)) { const g = CARDS[h.id].grow[p]; if (g.hold) { ev.push({ k: 'hold', u: h.u }); const c = ctx(0, false, h.u); c.card = h; g.hold(c, lvl(h, p)); } } }
  if (has('vase') && held.length) guard(2 * held.length, 0, 'vase');
  for (let i = 0; i < n; i++) act(i, false);
  for (const h of held) for (const p of new Set(h.g)) { const g = h.id !== 'blot' && CARDS[h.id].grow[p]; if (g && g.tail && n) { ev.push({ k: 'hold', u: h.u }); g.tail(ctx(0, false, h.u), lvl(h, p)); } }
  R.dead = dead; R.deathAct = deathAct; R.guard = Math.round(R.guard); return R;
}
export const front = f => { for (const i of f.line || []) if (!f.ghosts[i].out) return i; for (const i of f.queue || []) if (!f.ghosts[i].out) return i; return f.ghosts.findIndex(g => !g.out); };

// marks -> growth
export const needFor = (c, p, trinkets = []) => MARKS[Math.min(1, c.g.length)] + (p === 'bloom' ? 1 : 0) - (trinkets.includes('book') ? 1 : 0);
export function learn(c, p, k = 1, trinkets = []) {
  if (c.id === 'blot' || c.g.length >= 2) return null; c.m[p] = (c.m[p] || 0) + k;
  if (c.m[p] >= needFor(c, p, trinkets)) { c.g.push(p); c.m = {}; return p; } return null;
}

// ---------- last year's parade ----------
const ROLE_SAY = { scare: 'frightens you', noise: 'makes the rest louder', guard: 'shields the rest', encore: 'sends the one ahead again', dread: 'chills you through guard', heal: 'steadies the others' };
export const ghostSay = g => ROLE_SAY[CARDS[g.id].role];
export function ghostPlan(foe, k = 1) { // what the ghosts in line will do, front to back
  const L = (foe.line || []).filter(i => !foe.ghosts[i].out); let loud = 1; const out = []; let atk = 0, chill = 0, gd = 0, mend = 0;
  L.forEach((gi, j) => { const g = foe.ghosts[gi], D = CARDS[g.id], st = g.g.length, q = (3 + 2.2 * st + D.rar * 1.2 + Math.min(6, (g.b || 0) / 4)) * k; const e = { gi, role: D.role, a: 0 };
    if (D.role === 'scare') e.a = q * 1.25 * loud; else if (D.role === 'noise') { loud += .2 + .12 * st; e.up = loud; e.a = q * .3 * loud; } else if (D.role === 'guard') { e.g = Math.round((9 + 9 * st) * k); gd += e.g; }
    else if (D.role === 'encore') { const p = out[j - 1]; e.a = q * .4 * loud + (p ? p.a * .6 : 0); } else if (D.role === 'dread') { e.c = Math.round(q * .5); chill += e.c; } else if (D.role === 'heal') { e.h = Math.round((10 + 10 * st) * k); mend += e.h; }
    e.a = Math.round(e.a); atk += e.a; out.push(e); });
  return { list: out, atk, chill, guard: gd, mend };
}
