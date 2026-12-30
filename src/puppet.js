// A marcher is one engraving plus whatever it has grown. Same layers feed the WebGL stage and the printed cards.
import { ART } from './art.js'; import { CARDS } from './data.js'; import { FX } from './paint.js';
export const mm = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
export const trs = (x, y, r, sx, sy, ax = 0, ay = 0) => { const c = Math.cos(r), s = Math.sin(r), a = c * sx, b = s * sx, d = -s * sy, e = c * sy; return [a, b, d, e, x - a * ax - d * ay, y - b * ax - e * ay]; };
const ONE = [1, 1, 1, 1], U = [0, 0, 1, 1], TIPS = [[.03, .3], [.22, .07], [.36, .1], [.6, .02], [.71, .02], [.95, .3], [.05, .64], [.96, .62]];
export const WING = { fur: 'p_wingF', feather: 'p_wingB', crawl: 'p_wingC' }, IRIS = { fur: 'eyeg', feather: 'eyeb', crawl: 'eyer' };
const cnt = (g, p) => g.reduce((a, x) => a + (x === p), 0);
// t: seconds, flap: 0..1 how hard wings beat, k: scale-in of the newest part
export function layers(card, t = 0, o = {}) {
  const L = []; if (card.id === 'blot') { L.push({ t: 'fx', u: FX.blot, m: trs(0, -.3, 0, .7, .7, .5, .5), c: [.09, .07, .16, 1], lit: 1 }); return L; }
  const A = ART.m[card.id], D = CARDS[card.id], W = A.w / A.h, X = f => (f - .5) * W, Y = f => f - 1, sd = o.seed || 0, n = p => cnt(card.g, p), last = card.g[card.g.length - 1], nk = p => (last === p ? (o.k ?? 1) : 1), wx = X(A.wx), wy = Y(A.wy);
  const wing = n('wing'); for (let q = wing; q-- > 0;) { const k = q === wing - 1 ? nk('wing') : 1, w = WING[D.fam], P = ART.p[w.slice(2)], span = (q ? 1.62 : 1.22) * k, h = span * P.h / P.w, sp = 2.2 + (o.flap || 0) * 11, fl = .80 + .2 * Math.sin(t * sp + sd + q * 1.4) - (o.flap || 0) * .15, tl = .2 + q * .16 + .05 * Math.sin(t * sp + sd + 1), y = wy + (q ? .12 : 0), c = q ? [.86, .9, 1, 1] : ONE;
    L.push({ t: w, u: [P.ax, 0, 1, 1], m: trs(wx, y, tl, span * (1 - P.ax) * fl, h, 0, .42), c, lit: 1, rim: 3 }, { t: w, u: [0, 0, P.ax, 1], m: trs(wx, y, tl, span * P.ax * fl, h, 1, .42), c, lit: 1, rim: 3 }); }
  const bl = n('bloom'), sway = Math.sin(t * 1.3 + sd) * .05; if (bl) { const k = nk('bloom'), kk = bl > 1 ? 1 : k; L.push({ t: 'p_poppy', u: U, m: trs(wx + .05, wy + .34, .3 + sway, .56 * kk, .79 * kk, .42, .98), c: ONE, lit: .85, rim: 2 }); if (bl > 1) L.push({ t: 'p_gloriosa', u: U, m: trs(wx - .12, wy + .36, -.32 - sway, .58 * k, .84 * k, .4, 1), c: ONE, lit: .85, rim: 2 }); }
  const hn = n('horn'), hx = X(A.hx), hy = Y(A.hy), hw = Math.min(.66, Math.max(.42, A.hw * W * 2.3)); const ant = (w, r, k, c) => { const h = w * 620 / 879, m = trs(hx, hy + .035, r, w * k, h * k, .5, .97); L.push({ t: 'p_antlers', u: U, m, c, lit: 1, rim: 3 }); return m; };
  if (hn > 1) ant(hw * 1.42, .1, nk('horn'), [.8, .62, .72, 1]);
  L.push({ t: 'm_' + card.id, u: U, m: [W, 0, 0, 1, -W / 2, -1], c: ONE, lit: 1, rim: 3.2, body: 1 });
  const ey = n('eye'); if (ey) { const E = A.eyes.slice(0, ey > 1 ? 6 : 3), ir = IRIS[D.fam]; E.forEach(([x, y, s, r], i) => { const bt = (t * .37 + i * .31 + sd * .17) % 1, st = bt < .035 ? 1 : bt < .07 ? 0 : bt < .1 ? 1 : 2, k = i > 2 || ey === 1 ? nk('eye') : 1; L.push({ t: 'fx', u: FX[ir + st], m: trs(X(x), Y(y), r / 57, s * 1.28 * k, s * 1.28 * k, .5, .5), c: ONE, lit: .72 }); }); }
  if (bl) { const k = nk('bloom'); A.fl.slice(0, bl > 1 ? 4 : 2).forEach(([x, y, s], i) => { const f = i % 2 ? 'p_lily' : 'p_bloom', P = ART.p[f.slice(2)], sz = (i % 2 ? .24 : .2) * (i > 1 || bl === 1 ? k : 1); L.push({ t: f, u: U, m: trs(X(x), Y(y), (s ? .35 : -.4) + sway * 2, sz * P.w / P.h, sz, .5, .5), c: ONE, lit: .85 }); }); }
  if (hn) { const k = nk('horn'), ms = [ant(hw, -.04, hn > 1 ? 1 : k, ONE)]; if (!o.plain) for (const m of ms) TIPS.slice(0, hn > 1 ? 8 : 5).forEach(([x, y], i) => { const px = m[0] * x + m[2] * y + m[4], py = m[1] * x + m[3] * y + m[5], f = .9 + .1 * Math.sin(t * 17 + i * 2 + sd) + .08 * Math.sin(t * 29 + i); L.push({ t: 'fx', u: FX.flame, m: trs(px, py + .012, Math.sin(t * 7 + i) * .08, .05 * k, .085 * f * k, .5, .92), c: [1.5, 1.25, .95, 1], add: .5 }, { t: 'fx', u: FX.glow, m: trs(px, py - .03, 0, .24 * k, .24 * k, .5, .5), c: [1, .62, .25, .3 * f], add: 1 }); }); }
  return L;
}
export const texNames = c => { if (c.id === 'blot') return ['fx']; const s = ['m_' + c.id], D = CARDS[c.id]; for (const p of c.g) s.push(...{ horn: ['p_antlers'], eye: [], wing: [WING[D.fam]], bloom: ['p_poppy', 'p_gloriosa', 'p_bloom', 'p_lily'] }[p]); return s; };
