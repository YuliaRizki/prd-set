// Shared parsing for the PRD tools (build-index.mjs, build-html.mjs).
// Plain Node 18 or later, no dependencies. Every reader copes with missing or half-written files.
// Project-specific text lives in prd.config.json next to the PRD files, never in these tools.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync, execFileSync } from 'node:child_process';

export const PRD = join(dirname(fileURLToPath(import.meta.url)), '..');
const readIf = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);

// ---- prd.config.json ----
// { "project": "Name shown on the page", "title": "...", "language": "en", "repoRoot": "../..", "repoName": "my-app",
//   "research": [{ "id": "research-ui", "path": "docs/research/ui.md" }], "ignore": ["vendor"] }
export const CONFIG_FILE = join(PRD, 'prd.config.json');
export const CONFIG_ERRORS = [];
export const CONFIG = (() => {
  const raw = readIf(CONFIG_FILE);
  let c = {};
  if (raw === null) CONFIG_ERRORS.push('prd.config.json is missing; copy it from the starter files and set "project"');
  else {
    try { c = JSON.parse(raw); } catch (e) { CONFIG_ERRORS.push(`prd.config.json is not valid JSON: ${e.message}`); c = {}; }
    if (!c || typeof c !== 'object' || Array.isArray(c)) { CONFIG_ERRORS.push('prd.config.json must hold one object'); c = {}; }
    if (!(typeof c.project === 'string' && c.project.trim())) CONFIG_ERRORS.push('prd.config.json needs "project": the product name shown on the reading page');
  }
  if (c.research !== undefined && !(Array.isArray(c.research) && c.research.every((r) => r && typeof r.id === 'string' && /^[a-z][\w-]*$/.test(r.id) && typeof r.path === 'string'))) {
    CONFIG_ERRORS.push('prd.config.json "research" must be a list of { "id": "lowercase-id", "path": "path from the repo root" }');
    c.research = [];
  }
  const project = (typeof c.project === 'string' && c.project.trim()) || 'Untitled project';
  return {
    project,
    title: (typeof c.title === 'string' && c.title.trim()) || `${project} PRD set`,
    language: (typeof c.language === 'string' && c.language.trim()) || 'en',
    repoRoot: (typeof c.repoRoot === 'string' && c.repoRoot.trim()) || '../..',
    // A citation prefixed with this name (`my-app:src/x.ts:10`) is checked; other prefixes name other repositories and are skipped.
    repoName: (typeof c.repoName === 'string' && c.repoName.trim()) || null,
    research: Array.isArray(c.research) ? c.research : [],
    ignore: Array.isArray(c.ignore) ? c.ignore.filter((x) => typeof x === 'string') : [],
  };
})();

/** The repository root: repoRoot is relative to the PRD folder, or absolute. */
export const REPO = isAbsolute(CONFIG.repoRoot) ? CONFIG.repoRoot : resolve(PRD, CONFIG.repoRoot);
/** The PRD folder as written in messages and on the page, for example docs/prd. */
export const PRD_REL = relative(REPO, PRD).split('\\').join('/') || '.';

export const KEYS = ['code', 'name', 'module', 'status', 'priority', 'size', 'personas', 'scenarios', 'gaps', 'depends_on', 'wave', 'released', 'repos', 'decisions'];
export const LIST_KEYS = new Set(['personas', 'scenarios', 'gaps', 'depends_on', 'repos', 'decisions']);
// A project that does not need these may leave their catalogue column out; the frontmatter key is then not required.
export const OPTIONAL_KEYS = new Set(['released', 'repos']);

// Catalogue columns are found by their header text, so the column order is free.
const COLS = {
  code: ['code'], name: ['name', 'feature'], what: ['description', 'what'], status: ['status'], released: ['released'],
  priority: ['pri', 'priority'], wave: ['wave'], size: ['size'], personas: ['personas'], scenarios: ['scenarios'],
  gaps: ['gaps'], depends_on: ['depends on', 'depends_on', 'dependencies'], repos: ['repos', 'repositories'], decisions: ['decisions'],
};
const DEC_COLS = { code: ['code'], question: ['question'], options: ['options'], default: ['recommended default', 'default'], features: ['features'] };
export const REQUIRED_COLS = ['code', 'name', 'status', 'priority', 'wave', 'size', 'personas', 'scenarios', 'gaps', 'depends_on', 'decisions'];
const COL_LABEL = { code: 'Code', name: 'Name', status: 'Status', priority: 'Pri', wave: 'Wave', size: 'Size', personas: 'Personas', scenarios: 'Scenarios', gaps: 'Gaps', depends_on: 'Depends on', decisions: 'Decisions' };
const colMap = (header, spec) => {
  const norm = header.map((h) => h.replace(/[*`]/g, '').trim().toLowerCase());
  const out = {};
  for (const [k, names] of Object.entries(spec)) { const i = norm.findIndex((h) => names.includes(h)); if (i >= 0) out[k] = i; }
  return out;
};

export function splitRow(line) {
  const cells = []; let cur = ''; let tick = false;
  const s = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  for (const ch of s) {
    if (ch === '`') tick = !tick;
    if (ch === '|' && !tick) { cells.push(cur.trim()); cur = ''; } else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

export const toList = (v) => {
  if (v == null) return [];
  const s = String(v).trim().replace(/^\[|\]$/g, '').trim();
  if (!s || s === '—' || s === '-') return [];
  return s.split(',').map((x) => x.trim()).filter(Boolean);
};

/** Frontmatter block at the top of a feature file, or null when there is none. */
export function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-z_]+):\s*(.*?)\s*(?:#.*)?$/);
    if (!kv) continue;
    fm[kv[1]] = LIST_KEYS.has(kv[1]) ? toList(kv[2]) : kv[2].replace(/^["']|["']$/g, '');
  }
  return { fm, body: raw.slice(m[0].length) };
}

/** Every file under the repo root, from git when there is one, else from a walk of the folder. */
export function listRepoFiles() {
  try {
    const out = execSync('git ls-files --cached --others --exclude-standard', { cwd: REPO, maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }).toString().split('\n').filter(Boolean);
    if (out.length) return { files: out, via: 'git' };
  } catch { /* not a git checkout */ }
  const skip = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'coverage', ...CONFIG.ignore]);
  const files = [];
  const walk = (dir, rel) => {
    let names = [];
    try { names = readdirSync(dir); } catch { return; }
    for (const n of names) {
      if (skip.has(n)) continue;
      const p = join(dir, n); const r = rel ? `${rel}/${n}` : n;
      let st; try { st = statSync(p); } catch { continue; }
      if (st.isDirectory()) { if (files.length < 200000) walk(p, r); } else files.push(r);
    }
  };
  walk(REPO, '');
  return { files, via: 'folder walk' };
}

/** Everything the tools need, read once. */
export function loadSet() {
  const conventions = readIf(join(PRD, 'CONVENTIONS.md')) || '';
  const catalogueMd = readIf(join(PRD, '03-feature-catalogue.md')) || '';
  const users = readIf(join(PRD, '01-users-and-scenarios.md')) || '';
  const gaps = readIf(join(PRD, '02-gap-analysis.md')) || '';
  const template = readIf(join(PRD, '_template.md')) || '';
  const readme = readIf(join(PRD, 'README.md'));
  const summary = readIf(join(PRD, '00-summary.md'));
  const releasesMd = readIf(join(PRD, '05-release-plan.md'));

  // Modules, in the order of the CONVENTIONS modules table: rows of the form | `ABC` | What it covers |
  const moduleOrder = []; const moduleNames = {};
  for (const l of conventions.split('\n')) {
    const m = l.match(/^\| `([A-Z]{3})` \| (.+?) \|\s*$/);
    if (m && !moduleNames[m[1]]) { moduleOrder.push(m[1]); moduleNames[m[1]] = m[2]; }
  }
  const MODS = moduleOrder.length ? moduleOrder.join('|') : '[A-Z]{3}';
  const featureCode = new RegExp(`^(?:${MODS})-\\d{2}$`);

  // Catalogue feature rows and decision rows. A feature table is one whose header has the required columns.
  const catalogue = {}; const decisions = {}; const catDupes = []; const catProblems = [];
  const catColumns = new Set();
  let header = null; let cols = null; let dcols = null;
  catalogueMd.split('\n').forEach((l, i) => {
    if (!l.startsWith('|')) { header = null; cols = null; dcols = null; return; }
    const c = splitRow(l);
    if (/^:?-{3,}/.test(c[0])) return;
    if (c[0].replace(/[*`]/g, '').trim().toLowerCase() === 'code') {
      header = c; cols = colMap(c, COLS); dcols = colMap(c, DEC_COLS);
      const isFeatureTable = ['name', 'status', 'wave'].every((k) => cols[k] !== undefined);
      if (isFeatureTable) {
        const lack = REQUIRED_COLS.filter((k) => cols[k] === undefined);
        if (lack.length) catProblems.push(`line ${i + 1}: the feature table header lacks the column${lack.length > 1 ? 's' : ''} ${lack.map((k) => `"${COL_LABEL[k]}"`).join(', ')}`);
        for (const k of Object.keys(cols)) catColumns.add(k);
      } else cols = null;
      return;
    }
    const cell = (k) => (cols && cols[k] !== undefined ? (c[cols[k]] ?? '') : '');
    if (featureCode.test(c[0]) && header && cols) {
      if (catalogue[c[0]]) catDupes.push(c[0]);
      const rel = cell('released');
      catalogue[c[0]] = {
        code: c[0], name: cell('name'), what: cell('what'), module: c[0].slice(0, 3), status: cell('status'),
        released: rel === 'yes' ? 'true' : rel === 'no' ? 'false' : rel,
        priority: cell('priority'), wave: cell('wave'), size: cell('size'), personas: toList(cell('personas')), scenarios: toList(cell('scenarios')),
        gaps: toList(cell('gaps')), depends_on: toList(cell('depends_on')), repos: toList(cell('repos')), decisions: toList(cell('decisions')),
      };
    } else if (/^DEC-\d{2}$/.test(c[0])) {
      if (decisions[c[0]]) catDupes.push(c[0]);
      const d = (k, n) => (header && dcols && dcols[k] !== undefined ? (c[dcols[k]] ?? '') : (c[n] ?? ''));
      decisions[c[0]] = { code: c[0], question: d('question', 1), options: d('options', 2), default: d('default', 3), features: toList(d('features', 4)) };
    }
  });
  let decisionsMd = '';
  const ds = catalogueMd.search(/^## (?:\d+\. )?Open decisions/m);
  if (ds >= 0) {
    const rest = catalogueMd.slice(ds);
    const next = rest.slice(3).search(/^## /m);
    decisionsMd = next >= 0 ? rest.slice(0, next + 3) : rest;
  }

  // Definitions of personas, scenarios and gaps.
  const defined = new Set(Object.keys(decisions));
  for (const m of users.matchAll(/^#+ ((?:PER|SCN)-\d{2})\b/gm)) defined.add(m[1]);
  for (const m of gaps.matchAll(/^\*\*(GAP-\d{2})\b/gm)) defined.add(m[1]);

  // Defect register (04-defect-register.md): a summary table, then one `### DEF-nn Title` entry each,
  // with a **Feature** line naming one feature code. Missing file: defects stays empty, defectsMd null.
  const defectsMd = readIf(join(PRD, '04-defect-register.md'));
  const defects = {}; const defDupes = []; const defTable = new Set();
  if (defectsMd) {
    let cur = null;
    for (const l of defectsMd.split('\n')) {
      const h = l.match(/^(#{1,6})\s+(DEF-\d{2})\b[\s.:\u2014\u2013-]*(.*?)\s*$/);
      if (h) {
        if (defects[h[2]]) defDupes.push(h[2]);
        cur = defects[h[2]] = { code: h[2], title: h[3], level: h[1].length, featureLine: null, features: [] };
        continue;
      }
      if (cur && /^#{1,6}\s/.test(l) && l.match(/^#+/)[0].length <= cur.level) cur = null;
      const row = l.match(/^\|\s*(DEF-\d{2})\s*\|/);
      if (row) defTable.add(row[1]);
      const fl = l.match(/^\s*(?:[-*]\s+)?\*\*Feature:?\*\*:?\s*(.*)$/i);
      if (cur && fl && cur.featureLine === null) {
        cur.featureLine = fl[1];
        cur.features = [...new Set(fl[1].match(new RegExp(`\\b(?:${MODS})-\\d{2}\\b`, 'g')) || [])];
      }
    }
  }
  for (const c of Object.keys(defects)) defined.add(c);

  // Research files shown as their own part of the page (from prd.config.json); null text when a file is missing.
  const research = CONFIG.research.map((r) => ({ id: r.id, path: r.path, text: readIf(join(REPO, r.path)) }));

  // Proposed screens: mockups/README.md, one `## NN Title` section per mock naming `NN-name.html`
  // (and sometimes `NN-name-mobile.html`) in the same folder. null when the folder or README is missing.
  const mockDir = join(PRD, 'mockups');
  const mockReadme = readIf(join(mockDir, 'README.md'));
  let mockups = null;
  if (mockReadme !== null) {
    // `## NN Title` sections are screens; other `##` sections go before (intro) or after (outro) them.
    const parts = mockReadme.split(/^(?=## )/m);
    mockups = { intro: parts[0].startsWith('## ') ? '' : parts.shift(), outro: '', items: [] };
    for (const part of parts) {
      const h = part.match(/^## (\d{2})\b[\s.:\u2014\u2013-]*(.*?)\s*$/m);
      if (!h || part.indexOf(h[0]) !== 0) { if (mockups.items.length) mockups.outro += part; else mockups.intro += part; continue; }
      // Own file: named in the section and numbered with it. Phone file: a `-mobile.html` numbered with
      // the section, or one with the same name under another number (01-home.html + 02-home-mobile.html).
      const named = [...new Set(part.match(/\b\d{2}-[\w.-]+?\.html\b/g) || [])];
      const isMob = (n) => /-mobile\.html$/.test(n);
      const own = (n) => n.startsWith(`${h[1]}-`);
      const desktopName = named.find((n) => !isMob(n) && own(n)) || null;
      const twin = desktopName ? desktopName.slice(3).replace(/\.html$/, '-mobile.html') : null;
      const onDisk = existsSync(mockDir) ? readdirSync(mockDir) : [];
      const mobileName = named.find((n) => isMob(n) && own(n)) || (twin && (named.find((n) => n.slice(3) === twin) || onDisk.find((n) => /^\d{2}-/.test(n) && n.slice(3) === twin))) || null;
      const load = (n) => (n ? { name: n, html: readIf(join(mockDir, n)) } : null);
      mockups.items.push({ num: h[1], title: h[2], text: part.replace(/^## .*\n?/, ''), desktop: load(desktopName), mobile: load(mobileName) });
    }
    const embedded = new Set(mockups.items.flatMap((it) => [it.desktop, it.mobile]).filter(Boolean).map((v) => v.name));
    mockups.unused = (existsSync(mockDir) ? readdirSync(mockDir) : []).filter((n) => n.endsWith('.html') && !embedded.has(n)).sort();
  }

  // Required sections, from the template.
  const required = [...template.matchAll(/^## (.+?)\s*$/gm)].map((m) => m[1]);

  // Feature files.
  const dir = join(PRD, 'features');
  const files = [];
  for (const file of existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')).sort() : []) {
    const raw = readFileSync(join(dir, file), 'utf8');
    const p = parseFrontmatter(raw);
    files.push({ file, raw, fm: p?.fm || null, body: p ? p.body : raw, code: p?.fm?.code || file.slice(0, 6) });
  }
  const byCode = {};
  for (const f of files) (byCode[f.code] ||= []).push(f);

  let commit = 'no git'; let dirty = false;
  try {
    commit = execSync('git rev-parse --short HEAD', { cwd: REPO, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    dirty = execFileSync('git', ['status', '--porcelain', '--', PRD_REL], { cwd: REPO, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() !== '';
  } catch { /* not a git checkout */ }

  return { conventions, catalogueMd, users, gaps, template, readme, summary, releasesMd, releases: releasesMd === null ? null : parseReleases(releasesMd), decisionsMd, moduleOrder, moduleNames, MODS, catalogue, catColumns, catProblems, decisions, catDupes, defined, required, files, byCode, commit, dirty, defectsMd, defects, defDupes, defTable, research, mockups };
}

/**
 * 05-release-plan.md: one entry per `## ` section, with the feature codes of its `Features:` lines.
 * Only those lines count, so codes named in entry conditions or blockers are never taken as members.
 */
export const STATUS_MARKER = '<!-- status-counts -->';
export function parseReleases(text) {
  const out = []; let cur = null;
  text.split('\n').forEach((l, i) => {
    const h = l.match(/^## (.+)$/);
    if (h) { cur = { title: h[1].trim(), line: i + 1, codes: [], featureLines: [] }; out.push(cur); return; }
    const f = l.match(/^Features:\s*(.*)$/);
    if (f) {
      const codes = f[1].split(',').map((c) => c.trim().replace(/\.$/, '')).filter(Boolean);
      if (cur) { cur.codes.push(...codes); cur.featureLines.push(i + 1); } else out.push({ title: '(before the first section)', line: i + 1, codes, featureLines: [i + 1] });
    }
  });
  return out;
}

/** Mode, derived from status and released (see CONVENTIONS). */
export function modeOf(f) {
  if (f.status === 'missing') return 'BUILD';
  if (f.status === 'partial' || f.status === 'stub') return 'CONTINUE';
  if (f.status === 'built') return f.released === 'false' ? 'CONTINUE' : 'VERIFY';
  return '—';
}

/** One record per catalogue feature: the file's frontmatter where it exists, else the catalogue row. */
export function featureRecords(set) {
  const order = (c) => { const i = set.moduleOrder.indexOf(c.slice(0, 3)); return i < 0 ? 99 : i; };
  return Object.values(set.catalogue)
    .map((row) => {
      const file = set.byCode[row.code]?.[0] || null;
      const fm = file?.fm || {};
      const rec = { ...row, ...Object.fromEntries(KEYS.filter((k) => fm[k] !== undefined && fm[k] !== '').map((k) => [k, fm[k]])) };
      rec.code = row.code; rec.file = file?.file || null; rec.what = row.what;
      rec.mode = modeOf(rec);
      rec.defects = Object.values(set.defects || {}).filter((d) => d.features.includes(row.code)).map((d) => d.code).sort();
      return rec;
    })
    .sort((a, b) => order(a.code) - order(b.code) || a.code.localeCompare(b.code));
}

/** Waves present in the data, in numeric order (never a fixed list). */
export const wavesOf = (recs) => [...new Set(recs.map((r) => String(r.wave)))].sort((a, b) => (Number(a) - Number(b)) || a.localeCompare(b));

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- build status (build-status.json, updated on every build event) ----
export const BUILD_STATES = ['not_started', 'building', 'checking', 'merged', 'blocked'];
export const STATE_WORDS = { not_started: 'not started', building: 'building', checking: 'checking', merged: 'merged', blocked: 'blocked', already_built: 'already built' };
const isoDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
export const BUILD_STATUS_FILE = join(PRD, 'build-status.json');

/** Reads and validates build-status.json. A missing file is fine: { exists: false }. */
export function loadBuildStatus(set) {
  const out = { exists: false, data: null, errors: [], warnings: [] };
  if (!existsSync(BUILD_STATUS_FILE)) return out;
  out.exists = true;
  const bad = (m) => out.errors.push(m);
  let d;
  try { d = JSON.parse(readFileSync(BUILD_STATUS_FILE, 'utf8')); } catch (e) { bad(`not valid JSON: ${e.message}`); return out; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) { bad('top level must be an object'); return out; }
  const str = (v) => typeof v === 'string' && v.trim() !== '';
  if (!isoDate(d.updated)) bad(`"updated" must be an ISO date (YYYY-MM-DD), found ${JSON.stringify(d.updated)}`);
  // "target" (the due date) is optional: a project with no due date leaves it out or sets null.
  if (d.target !== undefined && d.target !== null && !isoDate(d.target)) bad(`"target" must be an ISO date (YYYY-MM-DD) or null, found ${JSON.stringify(d.target)}`);
  if (d.needs_owner !== undefined) {
    if (!Array.isArray(d.needs_owner)) bad('"needs_owner" must be a list');
    else d.needs_owner.forEach((n, i) => { if (!n || !str(n.what) || !str(n.blocks)) bad(`needs_owner[${i}] needs text in "what" and "blocks"`); });
  }
  const batchIds = new Set();
  if (d.batches !== undefined) {
    if (!Array.isArray(d.batches)) bad('"batches" must be a list');
    else d.batches.forEach((b, i) => {
      if (!b || b.id === undefined || !str(b.title)) { bad(`batches[${i}] needs an "id" and a "title"`); return; }
      if (batchIds.has(String(b.id))) bad(`batch id ${b.id} appears twice`);
      batchIds.add(String(b.id));
      if (!isoDate(b.started)) bad(`batch ${b.id}: "started" must be an ISO date, found ${JSON.stringify(b.started)}`);
      if (!BUILD_STATES.includes(b.state)) bad(`batch ${b.id}: state ${JSON.stringify(b.state)} is not one of ${BUILD_STATES.join(', ')}`);
    });
  }
  if (!d.features || typeof d.features !== 'object' || Array.isArray(d.features)) bad('"features" must be an object keyed by feature code');
  else for (const [code, f] of Object.entries(d.features)) {
    const w = `features.${code}`;
    if (!set.catalogue[code]) { bad(`${w}: ${code} is not a feature in the catalogue`); continue; }
    if (!f || typeof f !== 'object') { bad(`${w}: must be an object`); continue; }
    if (!BUILD_STATES.includes(f.state)) bad(`${w}: state ${JSON.stringify(f.state)} is not one of ${BUILD_STATES.join(', ')}`);
    if (f.batch !== undefined && !batchIds.has(String(f.batch))) bad(`${w}: batch ${JSON.stringify(f.batch)} is not in "batches"`);
    if (f.date !== undefined && !isoDate(f.date)) bad(`${w}: "date" must be an ISO date, found ${JSON.stringify(f.date)}`);
    if (f.commit !== undefined && !(typeof f.commit === 'string' && /^[0-9a-f]{7,40}$/.test(f.commit))) bad(`${w}: "commit" must be 7 to 40 lowercase hex characters, found ${JSON.stringify(f.commit)}`);
    if (f.commit !== undefined && f.state !== 'merged') out.warnings.push(`${w}: has a commit but is ${f.state}, not merged`);
    for (const k of ['defects_fixed', 'open']) if (f[k] !== undefined && !Array.isArray(f[k])) bad(`${w}: "${k}" must be a list`);
    for (const c of Array.isArray(f.defects_fixed) ? f.defects_fixed : []) {
      if (set.defectsMd && !set.defects[c]) bad(`${w}: ${c} is not in the defect register`);
      else if (set.defects[c] && !set.defects[c].features.includes(code)) out.warnings.push(`${w}: ${c} belongs to ${set.defects[c].features.join(', ')}, not ${code}`);
    }
    for (const t of Array.isArray(f.open) ? f.open : []) if (!str(t)) bad(`${w}: "open" holds an empty entry`);
  }
  if (!out.errors.length) out.data = d;
  return out;
}
