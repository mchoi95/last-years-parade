// One clock for everything, so the whole game can be paused, sped up, or stepped a frame at a time.
export const clock = { now: 0, dt: 0, speed: 1, manual: false };
let waits = [], tweens = [], fns = [];
export const wait = ms => new Promise(r => { if (ms <= 0) return r(); waits.push({ t: clock.now + ms, r }); });
export const until = t => wait(t - clock.now);
const E = { lin: t => t, out: t => 1 - (1 - t) ** 3, in: t => t * t * t, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, elastic: t => t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-9 * t) * Math.sin((t * 8 - .75) * 2.094) + 1, bounce: t => { const n = 7.56, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .94 : n * (t -= 2.625 / d) * t + .984; } };
export const ease = E;
export function tween(o, to, ms, e = 'out', delay = 0) {
  for (const w of tweens) if (w.o === o) for (const k in to) delete w.to[k];
  return new Promise(r => { tweens.push({ o, to: { ...to }, from: null, t0: clock.now + delay, ms: Math.max(1, ms), e: E[e] || E.out, r }); });
}
export const kill = o => { tweens = tweens.filter(w => { if (w.o === o) { w.r(); return false; } return true; }); };
export const every = f => { fns.push(f); return () => { fns = fns.filter(x => x !== f); }; };
export function tick(ms) {
  const dt = ms * clock.speed; clock.dt = dt; clock.now += dt;
  for (const w of tweens) { if (clock.now < w.t0) continue; if (!w.from) { w.from = {}; for (const k in w.to) w.from[k] = w.o[k] ?? 0; } const t = Math.min(1, (clock.now - w.t0) / w.ms), v = w.e(t); for (const k in w.to) w.o[k] = w.from[k] + (w.to[k] - w.from[k]) * v; if (t >= 1) w.done = true; }
  const d = tweens.filter(w => w.done); if (d.length) { tweens = tweens.filter(w => !w.done); for (const w of d) w.r(); }
  const due = waits.filter(w => w.t <= clock.now); if (due.length) { waits = waits.filter(w => w.t > clock.now); due.sort((a, b) => a.t - b.t); for (const w of due) w.r(); }
  for (const f of fns) f(dt / 1000, clock.now / 1000);
}
export function run() { let last = performance.now(); const loop = t => { if (!clock.manual) { const d = Math.min(50, t - last); last = t; tick(d); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
