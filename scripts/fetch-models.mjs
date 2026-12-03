// Downloads the site's Sketchfab models as .glb into public/models.
// Usage: put SKETCHFAB_TOKEN=... in .env.local (sketchfab.com → Settings → Password & API), then `npm run models`.
import fs from 'node:fs';
import path from 'node:path';

const MODELS = {
  'macintosh.glb': 'c79a2a52d85a4c359c1944f6c638cf11',
  'hand.glb': '793cce8e3ffa4aa393f6ad0143ddffd9',
  'phone.glb': '99ab173c6c864f35bd15496f710bdfa5',
  'bag.glb': '20f0356e4ff148d687fd7574cc441664',
  'keycap.glb': '8624b8b2f9144e4e937ae262cc4b62cd',
  'handheld.glb': 'e8eb84e323194acfab4cdc6f2402a4e6',
  'chip-src.glb': '7d00abe914664a17b4bf18c6e851e7eb',
  'megaphone.glb': 'c7852e2237f24728b45ef842b078ec1b',   // Megáfono / Megaphone by cuadot, CC-BY
  'pen.glb': '48de5fd3726d4792a474cb9781549155',         // Fountain Pens by kirikom9000, CC-BY
  'crane.glb': '38fe6bfec0664af3b7660b2d18cfaf94',
  'laptop.glb': 'fddc4e68cc6c498b88b19af1a05bd420',
};

const envFile = path.resolve('.env.local');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const token = process.env.SKETCHFAB_TOKEN;
if (!token) { console.error('Missing SKETCHFAB_TOKEN in .env.local'); process.exit(1); }

const out = path.resolve('public/models');
fs.mkdirSync(out, { recursive: true });

for (const [file, uid] of Object.entries(MODELS)) {
  const dest = path.join(out, file);
  if (fs.existsSync(dest)) { console.log(`✓ ${file} already present`); continue; }
  const meta = await fetch(`https://api.sketchfab.com/v3/models/${uid}/download`, { headers: { Authorization: `Token ${token}` } });
  if (!meta.ok) { console.error(`✗ ${file}: Sketchfab answered ${meta.status}`); continue; }
  const { glb } = await meta.json();
  if (!glb?.url) { console.error(`✗ ${file}: no .glb export offered for this model`); continue; }
  const res = await fetch(glb.url);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  console.log(`✓ ${file} (${(fs.statSync(dest).size / 1e6).toFixed(1)} MB)`);
}
