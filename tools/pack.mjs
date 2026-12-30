// Writes sw.js: a list of every file the game needs with a fingerprint each, so it works offline and updates fetch only what changed.
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto'; const root = new URL('..', import.meta.url).pathname, out = {};
const add = f => { out[f] = createHash('sha256').update(fs.readFileSync(root + f)).digest('hex').slice(0, 10); }; const walk = d => fs.readdirSync(root + d).sort().forEach(n => { const f = path.posix.join(d, n); fs.statSync(root + f).isDirectory() ? walk(f) : add(f); });
['index.html', 'style.css', 'manifest.webmanifest'].forEach(add); ['src', 'assets'].forEach(walk); delete out['assets/icons/share.jpg'];
fs.writeFileSync(root + 'sw.js', fs.readFileSync(root + 'tools/sw.template.js', 'utf8').replace('/*FILES*/{}', JSON.stringify(out, null, 0))); console.log(Object.keys(out).length, 'files,', (Object.keys(out).reduce((a, f) => a + fs.statSync(root + f).size, 0) / 1e6).toFixed(1), 'MB');
