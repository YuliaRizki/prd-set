#!/usr/bin/env node
// Copies the PRD starter files into a project. Plain Node 18 or later, no dependencies.
//
//   node <skill>/scripts/init.mjs <project-root> --name "Product name" [--prd docs/prd]
//       Creates <project-root>/docs/prd with CONVENTIONS.md, _template.md, prd.config.json,
//       build-status.json, features/ and tools/. Refuses to overwrite any file that exists.
//
//   node <skill>/scripts/init.mjs <project-root> --update-tools [--prd docs/prd]
//       Replaces only the files in <prd>/tools with the skill's current tools. Touches nothing else.
import { readdirSync, statSync, mkdirSync, copyFileSync, existsSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const STARTER = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'starter');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const root = args.find((a, i) => !a.startsWith('--') && !['--name', '--prd'].includes(args[i - 1]));
const name = opt('--name');
const prdRel = opt('--prd') || 'docs/prd';
const updateTools = args.includes('--update-tools');

const die = (msg) => { console.error(msg); process.exit(1); };
if (!root) die('Usage: node scripts/init.mjs <project-root> --name "Product name" [--prd docs/prd]\n       node scripts/init.mjs <project-root> --update-tools [--prd docs/prd]');
const ROOT = resolve(root);
if (!existsSync(ROOT) || !statSync(ROOT).isDirectory()) die(`Not a folder: ${ROOT}`);
const PRD = join(ROOT, prdRel);

const walk = (dir, rel = '') => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n); const r = rel ? `${rel}/${n}` : n;
  return statSync(p).isDirectory() ? walk(p, r) : [r];
});
const copy = (rel) => { mkdirSync(dirname(join(PRD, rel)), { recursive: true }); copyFileSync(join(STARTER, rel), join(PRD, rel)); };

if (updateTools) {
  if (!existsSync(join(PRD, 'tools'))) die(`No ${prdRel}/tools folder in ${ROOT}. Run without --update-tools to start a PRD set.`);
  const tools = walk(join(STARTER, 'tools')).map((r) => `tools/${r}`);
  tools.forEach(copy);
  console.log(`Updated ${tools.length} files in ${join(prdRel, 'tools')}:\n  ${tools.join('\n  ')}`);
  process.exit(0);
}

if (!name || !name.trim()) die('Give the product name with --name "Product name". It is shown on the reading page.');
const files = walk(STARTER).filter((r) => r !== 'prd.config.json' && r !== 'build-status.json');
const generated = ['prd.config.json', 'build-status.json'];
const clash = [...files, ...generated].filter((r) => existsSync(join(PRD, r)));
if (clash.length) die(`Nothing copied: these files already exist in ${prdRel}:\n  ${clash.join('\n  ')}\nThis project already has a PRD set. To refresh only the tools, use --update-tools.`);

files.forEach(copy);
mkdirSync(join(PRD, 'features'), { recursive: true });
const config = JSON.parse(readFileSync(join(STARTER, 'prd.config.json'), 'utf8'));
config.project = name.trim();
config.repoRoot = relative(PRD, ROOT).split('\\').join('/') || '.';
writeFileSync(join(PRD, 'prd.config.json'), JSON.stringify(config, null, 2) + '\n');
const d = new Date();
const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const status = JSON.parse(readFileSync(join(STARTER, 'build-status.json'), 'utf8'));
status.updated = today;
writeFileSync(join(PRD, 'build-status.json'), JSON.stringify(status, null, 2) + '\n');

console.log(`Started a PRD set in ${join(ROOT, prdRel)}:\n  ${[...files, ...generated, 'features/'].sort().join('\n  ')}`);
console.log(`\nNext: fill in the modules table (§2) and product rules (§6) of CONVENTIONS.md, then follow the skill's method.`);
console.log(`Check the set:      node ${prdRel}/tools/build-index.mjs --check`);
console.log(`Build the page:     node ${prdRel}/tools/build-html.mjs`);
