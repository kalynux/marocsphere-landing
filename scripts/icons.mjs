// The icons the site shows, shipped in the app (src/app/core/icons/icons.json): the security policy lets
// no page ask Iconify's server for one (docs/client/security-headers.md).
//
//   npm run check:icons   every icon named in the code is in the file, and nothing else (CI, no network)
//   npm run icons         writes the file again, from Iconify's public API: run it after naming a new icon
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const FILE = join(ROOT, 'src/app/core/icons/icons.json');
/** The sets in use. A new set goes here first. */
const SETS = ['lucide', 'mdi', 'simple-icons'];

function files(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files(path, out);
    else if (/\.(html|ts)$/.test(name) && !name.endsWith('.spec.ts')) out.push(path);
  }
  return out;
}

const used = Object.fromEntries(SETS.map((s) => [s, new Set()]));
for (const path of files(join(ROOT, 'src/app'))) {
  for (const [, set, name] of readFileSync(path, 'utf8').matchAll(new RegExp(`\\b(${SETS.join('|')}):([a-z0-9-]+)`, 'g'))) used[set].add(name);
}

if (process.argv.includes('--write')) {
  const collections = [];
  for (const set of SETS) {
    const response = await fetch(`https://api.iconify.design/${set}.json?icons=${[...used[set]].sort().join(',')}`);
    if (!response.ok) throw new Error(`${set}: ${response.status}`);
    const { prefix, icons, aliases, width, height, not_found } = await response.json();
    if (not_found?.length) throw new Error(`${set} has no icon ${not_found.join(', ')}`);
    collections.push({ prefix, icons, ...(aliases ? { aliases } : {}), width, height });
  }
  writeFileSync(FILE, JSON.stringify(collections, null, 1) + '\n');
}

const shipped = Object.fromEntries(JSON.parse(readFileSync(FILE, 'utf8')).map((c) => [c.prefix, { ...c.icons, ...c.aliases }]));
const parents = new Set(JSON.parse(readFileSync(FILE, 'utf8')).flatMap((c) => Object.values(c.aliases ?? {}).map((a) => `${c.prefix}:${a.parent}`)));
const missing = SETS.flatMap((s) => [...used[s]].filter((n) => !shipped[s]?.[n]).map((n) => `${s}:${n}`));
const unused = SETS.flatMap((s) => Object.keys(shipped[s] ?? {}).filter((n) => !used[s].has(n) && !parents.has(`${s}:${n}`)).map((n) => `${s}:${n}`));
if (missing.length || unused.length) {
  if (missing.length) console.error(`Icons not shipped: ${missing.join(', ')}`);
  if (unused.length) console.error(`Icons no longer used: ${unused.join(', ')}`);
  console.error('Run `npm run icons`.');
  process.exit(1);
}
console.log(`Icons OK: ${SETS.reduce((n, s) => n + used[s].size, 0)} shipped in the app.`);
