#!/usr/bin/env node
// Checks the PRD set and writes INDEX.md next to it. Run from the repository root:
//   node docs/prd/tools/build-index.mjs           check, then write INDEX.md
//   node docs/prd/tools/build-index.mjs --check   check only
// Exit code 1 when a check fails. Warnings never fail the run.
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadSet, featureRecords, wavesOf, loadBuildStatus, listRepoFiles, KEYS, LIST_KEYS, OPTIONAL_KEYS, PRD, PRD_REL, REPO, STATUS_MARKER, CONFIG, CONFIG_ERRORS } from './lib.mjs';

const CHECK_ONLY = process.argv.includes('--check');
const set = loadSet();
const errors = []; const warnings = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
const cat = set.catalogue;

// ---- project settings ----
for (const e of CONFIG_ERRORS) fail('prd.config.json', e);
if (!set.moduleOrder.length && Object.keys(cat).length) fail('CONVENTIONS.md', 'the modules table has no rows of the form | `ABC` | What it covers |');

// ---- catalogue against files ----
for (const p of set.catProblems) fail('03-feature-catalogue.md', p);
for (const c of set.catDupes) fail('03-feature-catalogue.md', `code ${c} appears more than once`);
for (const code of Object.keys(cat)) if (!set.byCode[code]) fail(code, 'catalogue feature has no file in features/');
for (const [code, fs] of Object.entries(set.byCode)) if (fs.length > 1) fail(code, `code used by ${fs.length} files: ${fs.map((f) => f.file).join(', ')}`);

const sameList = (a, b) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
const fmt = (v) => (Array.isArray(v) ? `[${v.join(', ')}]` : String(v));
const featureRe = new RegExp(`\\b((?:${set.MODS})-\\d{2})-([RD]\\d+)\\b`, 'g');
const itemRe = /^\s*(?:[-*]|\d+\.)\s+(?:\[[ xX]\]\s+)?\*\*([A-Z]{3}-\d{2})-([RD]\d+)\b/;

for (const f of set.files) {
  const where = `features/${f.file}`;
  if (!f.fm) { fail(where, 'no frontmatter block'); continue; }
  const code = f.fm.code;
  if (!code) { fail(where, 'frontmatter has no code'); continue; }
  if (!f.file.startsWith(`${code}-`)) fail(where, `file name does not start with its code ${code}-`);
  const row = cat[code];
  if (!row) fail(where, `code ${code} has no catalogue row`);
  else {
    for (const k of KEYS) {
      if (OPTIONAL_KEYS.has(k) && !set.catColumns.has(k)) continue; // the catalogue has no such column
      const have = f.fm[k]; const want = k === 'module' ? code.slice(0, 3) : row[k];
      if (have === undefined) { fail(where, `frontmatter key "${k}" is missing`); continue; }
      if (k === 'module' && have !== want) fail(where, `module is ${have}, code says ${want}`);
      const ok = LIST_KEYS.has(k) ? sameList(have, want) : String(have) === String(want);
      if (!ok) fail(where, `${k} is ${fmt(have)}, catalogue says ${fmt(want)}`);
    }
  }

  // Codes used must be defined in 01, 02 or 03.
  for (const m of new Set(f.raw.match(/\b(?:PER|SCN|GAP|DEC)-\d{2}\b/g) || [])) if (!set.defined.has(m)) fail(where, `${m} is not defined in 01, 02 or 03`);

  // Rule and done-when numbers: own code, no duplicates.
  const seen = new Set(); const defs = new Set();
  for (const line of f.body.split('\n')) {
    const m = line.match(itemRe);
    if (!m) continue;
    const num = `${m[1]}-${m[2]}`;
    if (m[1] !== code) fail(where, `${num} does not start with the file's code ${code}`);
    if (seen.has(num)) fail(where, `${num} is numbered twice`);
    seen.add(num); defs.add(num);
  }
  // Another feature's rule or done-when number.
  for (const m of new Set([...f.raw.matchAll(featureRe)].filter((x) => x[1] !== code && !defs.has(x[0])).map((x) => x[0]))) fail(where, `cites another feature's item ${m}; refer to the feature code only`);

  // Required sections from _template.md.
  const heads = new Set([...f.body.matchAll(/^## (.+?)\s*$/gm)].map((m) => m[1]));
  for (const h of set.required) if (!heads.has(h)) fail(where, `section "## ${h}" is missing`);
}

// ---- defect register (04-defect-register.md) ----
const defCited = new Set();
for (const f of [...set.files.map((x) => x.raw), set.readme || '', set.users, set.gaps, set.catalogueMd]) for (const m of f.match(/\bDEF-\d{2}\b/g) || []) defCited.add(m);
if (!set.defectsMd) {
  if (defCited.size) warn('04-defect-register.md', `file not found, so ${defCited.size} cited DEF code${defCited.size > 1 ? 's are' : ' is'} not checked (${[...defCited].sort().join(', ')})`);
} else {
  for (const c of set.defDupes) fail('04-defect-register.md', `${c} has more than one entry`);
  for (const d of Object.values(set.defects)) {
    if (d.featureLine === null) fail('04-defect-register.md', `${d.code} has no **Feature** line`);
    else if (d.features.length !== 1) fail('04-defect-register.md', `${d.code} Feature line must name exactly one feature code, found ${d.features.length ? d.features.join(', ') : 'none'}`);
    else if (!cat[d.features[0]]) fail('04-defect-register.md', `${d.code} names ${d.features[0]}, which is not in the catalogue`);
    if (set.defTable.size && !set.defTable.has(d.code)) warn('04-defect-register.md', `${d.code} has an entry but no row in the summary table`);
  }
  for (const c of set.defTable) if (!set.defects[c]) fail('04-defect-register.md', `${c} is in the summary table but has no ### entry`);
  for (const f of set.files) for (const m of new Set(f.raw.match(/\bDEF-\d{2}\b/g) || [])) if (!set.defects[m]) fail(`features/${f.file}`, `${m} is not defined in 04-defect-register.md`);
}

// ---- build status (build-status.json): optional; no file means no tracker ----
const build = loadBuildStatus(set);
for (const e of build.errors) fail('build-status.json', e);
for (const w of build.warnings) warn('build-status.json', w);

// ---- proposed screens (mockups/README.md): warnings only ----
if (set.mockups) for (const it of set.mockups.items) {
  if (!it.desktop && !it.mobile) warn('mockups/README.md', `section ${it.num} names no ${it.num}-*.html file`);
  for (const v of [it.desktop, it.mobile]) if (v && v.html === null) warn('mockups/README.md', `section ${it.num} names ${v.name}, which does not exist`);
}

if (set.mockups) for (const n of set.mockups.unused) warn('mockups/README.md', `${n} is in the folder but no section embeds it`);
if (set.mockups && !set.mockups.items.length) warn('mockups/README.md', 'no "## NN Title" sections found, so no screen is shown');

// ---- summary (00) and release plan (05) ----
{
  const featRe = new RegExp(`\\b(?:${set.MODS})-\\d{2}\\b(?!-[RD]\\d)`, 'g');
  const itemRe2 = new RegExp(`\\b(?:${set.MODS})-\\d{2}-[RD]\\d+\\b`, 'g');
  const codesIn = (file, text) => {
    for (const m of new Set(text.match(/\b(?:PER|SCN|GAP|DEC)-\d{2}\b/g) || [])) if (!set.defined.has(m)) fail(file, `${m} is not defined in 01, 02 or 03`);
    for (const m of new Set(text.match(featRe) || [])) if (!cat[m]) fail(file, `${m} is not a feature in the catalogue`);
    for (const m of new Set(text.match(itemRe2) || [])) fail(file, `cites the feature item ${m}; refer to the feature code only`);
  };
  if (set.summary !== null) {
    codesIn('00-summary.md', set.summary);
    if (!set.summary.includes(STATUS_MARKER)) fail('00-summary.md', `the marker ${STATUS_MARKER} is missing, so the build counts have nowhere to go`);
  }
  if (set.releases !== null) {
    codesIn('05-release-plan.md', set.releasesMd);
    // Every catalogue feature on exactly one `Features:` line.
    const where = {};
    for (const r of set.releases) for (const c of r.codes) (where[c] ||= []).push(r.title);
    for (const [c, ts] of Object.entries(where)) {
      if (!cat[c]) fail('05-release-plan.md', `"${c}" on a Features: line is not a feature in the catalogue`);
      else if (ts.length > 1) fail('05-release-plan.md', `${c} is listed ${ts.length} times (${ts.join('; ')})`);
    }
    const left = Object.keys(cat).filter((c) => !where[c]);
    if (left.length) fail('05-release-plan.md', `not in any release or under "Later": ${left.join(', ')}`);
    // A dependency placed in a later release must already be in the code (merged, or wave 0).
    const order = {}; set.releases.forEach((r, i) => r.codes.forEach((c) => { order[c] ??= i; }));
    const bfe = (build.data && build.data.features) || {};
    const inCode = (c) => String(cat[c].wave) === '0' || (bfe[c] && bfe[c].state === 'merged');
    for (const c of Object.keys(order)) if (cat[c]) for (const d of cat[c].depends_on) {
      if (cat[d] && order[d] > order[c] && !inCode(d)) warn('05-release-plan.md', `${c} (${set.releases[order[c]].title}) depends on ${d}, which is in a later section and not merged yet`);
    }
  }
}

// ---- dependencies ----
for (const r of Object.values(cat)) {
  for (const d of r.depends_on) {
    if (!cat[d]) fail(r.code, `depends on ${d}, which does not exist`);
    else if (+cat[d].wave > +r.wave) fail(r.code, `wave ${r.wave} depends on ${d} in later wave ${cat[d].wave}`);
  }
}
{
  const state = {}; const stack = [];
  const visit = (c) => {
    if (state[c] === 2 || !cat[c]) return;
    if (state[c] === 1) { fail(c, `dependency cycle: ${[...stack.slice(stack.indexOf(c)), c].join(' → ')}`); return; }
    state[c] = 1; stack.push(c);
    for (const d of cat[c].depends_on) visit(d);
    stack.pop(); state[c] = 2;
  };
  Object.keys(cat).forEach(visit);
}

// ---- cited path:line in this repo (warnings only) ----
// A citation with a prefix, such as `other-repo:src/x.ts:10` or `other-repo[main]:src/x.ts:10`, names
// another repository or branch and is skipped. Files come from git, or from a folder walk without git.
const { files: tracked, via: listedVia } = listRepoFiles();
const roots = new Set(tracked.map((p) => p.split('/')[0]));
const lineCount = {};
const linesOf = (p) => (lineCount[p] ??= readFileSync(join(REPO, p), 'utf8').split('\n').length - 0);
let checkedCites = 0; let skippedCites = 0;
const citeRe = /`((?:[A-Za-z][\w-]*(?:\[[^\]]+\])?:)?)([\w.@\[\]/-]+\.(?:tsx|ts|mts|cts|mjs|cjs|js|jsx|vue|svelte|astro|json|jsonc|yaml|yml|toml|ini|md|mdx|css|scss|sass|less|sql|prisma|graphql|gql|proto|html|xml|py|pyi|rb|erb|go|rs|java|kt|kts|scala|groovy|gradle|swift|m|mm|c|h|cc|cpp|hpp|cs|fs|php|dart|ex|exs|erl|clj|lua|r|jl|sh|bash|zsh|ps1|tf|hcl|dockerfile|txt|cfg|conf|env\.example))(?::([\d,\s-]+))?`/g;
for (const f of set.files) {
  for (const m of f.raw.matchAll(citeRe)) {
    const [, prefix, path, lines] = m;
    if (!lines) continue;
    if (prefix && prefix.replace(/\[[^\]]*\]|:$/g, '') !== CONFIG.repoName) { skippedCites++; continue; }
    // `./name.ext` means the file at the repository root, so a root README is not mistaken for docs/prd/README.md.
    const rooted = path.startsWith('./');
    let p = path.replace(/^\.\//, '');
    if (!(rooted && existsSync(join(REPO, p))) && (!existsSync(join(REPO, p)) || !p.includes('/'))) {
      const hits = tracked.filter((t) => t === p || t.endsWith('/' + p));
      if (hits.length === 1) p = hits[0];
      else if (roots.has(p.split('/')[0]) && p.includes('/') && hits.length === 0) { warn(`features/${f.file}`, `cites ${path}:${lines}, but ${path} does not exist`); continue; }
      else { skippedCites++; continue; } // bare or relative name, ambiguous or not in this repo
    }
    const max = Math.max(...(lines.match(/\d+/g) || [0]).map(Number));
    checkedCites++;
    if (max > linesOf(p)) warn(`features/${f.file}`, `cites ${path}:${lines}, but ${p} has ${linesOf(p)} lines`);
  }
}

// ---- INDEX.md ----
const recs = featureRecords(set);
const now = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
const missing = recs.filter((r) => !r.file).map((r) => r.code);
const list = (a) => (a && a.length ? a.join(', ') : '—');
const row = (r) => `| ${r.file ? `[${r.code}](features/${r.file})` : `${r.code} (no file)`} | ${r.name} | ${r.module} | ${r.mode} | ${r.status} | ${r.priority} | ${r.size} | ${list(r.depends_on)} | ${list(r.repos)} | ${list(r.decisions)} | ${list(r.defects)} |`;
let md = `# Feature index

Generated ${now} from commit \`${set.commit}\`${set.dirty ? ` plus uncommitted changes in ${PRD_REL}` : ''} by \`node ${PRD_REL}/tools/build-index.mjs\`. Do not edit by hand: the feature files' frontmatter and \`03-feature-catalogue.md\` are the source.

One table per release wave; rows follow the module order of CONVENTIONS §2. **Mode** is derived (CONVENTIONS §3): VERIFY = built and released, check the tests against the PRD; CONTINUE = partial or stub, or built but not released; BUILD = missing. **Open decisions** are the DEC codes the feature waits on. **Known defects** are the DEF codes of \`04-defect-register.md\` whose Feature line names the feature${set.defectsMd ? '' : ' (the register does not exist yet, so the column is empty)'}.
${missing.length ? `\n**No file yet (${missing.length}):** ${missing.join(', ')}. Their rows come from the catalogue.\n` : ''}`;
for (const w of wavesOf(recs)) {
  const rs = recs.filter((r) => String(r.wave) === w);
  md += `\n## Wave ${w} (${rs.length})\n\n| Code | Feature | Module | Mode | Status | Priority | Size | Depends on | Repos | Open decisions | Known defects |\n|---|---|---|---|---|---|---|---|---|---|---|\n${rs.map(row).join('\n')}\n`;
}
const statuses = [...new Set(['built', 'partial', 'stub', 'missing', 'dropped', ...recs.map((r) => r.status)])];
md += `\n## Counts by module and status\n\n| Module | ${statuses.join(' | ')} | Total |\n|---|${statuses.map(() => '---').join('|')}|---|\n`;
for (const m of set.moduleOrder) {
  const rs = recs.filter((r) => r.module === m);
  if (rs.length) md += `| ${m} | ${statuses.map((s) => rs.filter((r) => r.status === s).length).join(' | ')} | ${rs.length} |\n`;
}
md += `| **All** | ${statuses.map((s) => `**${recs.filter((r) => r.status === s).length}**`).join(' | ')} | **${recs.length}** |\n`;
md += `\n## Open decisions\n\n| Code | Question | Blocks |\n|---|---|---|\n`;
for (const d of Object.values(set.decisions)) {
  const blocks = [...new Set([...d.features.filter((c) => cat[c]), ...recs.filter((r) => r.decisions.includes(d.code)).map((r) => r.code)])].sort();
  md += `| ${d.code} | ${d.question} | ${list(blocks)} |\n`;
}
if (!CHECK_ONLY) writeFileSync(join(PRD, 'INDEX.md'), md);

// ---- report ----
console.log(`PRD check: ${set.files.length} feature files, ${Object.keys(cat).length} catalogue features, ${Object.keys(set.decisions).length} decisions, ${set.defectsMd ? `${Object.keys(set.defects).length} defects` : 'no defect register yet'}, ${set.mockups ? `${set.mockups.items.length} proposed screens` : 'no mockups/README.md yet'}, ${build.exists ? `build status for ${build.data ? Object.keys(build.data.features).length : '?'} features` : 'no build-status.json'}.`);
console.log(`path:line citations: ${checkedCites} checked, ${skippedCites} skipped (another repository, or a bare name that is not unique in this repo); files listed by ${listedVia}.`);
if (warnings.length) { console.log(`\nWarnings (${warnings.length}):`); warnings.forEach((w) => console.log(`  - ${w}`)); }
if (errors.length) { console.log(`\nProblems (${errors.length}):`); errors.forEach((e) => console.log(`  - ${e}`)); }
console.log(errors.length ? '\nFAIL' : '\nOK');
if (!CHECK_ONLY) console.log(`Wrote ${PRD_REL}/INDEX.md`);
process.exitCode = errors.length ? 1 : 0;
