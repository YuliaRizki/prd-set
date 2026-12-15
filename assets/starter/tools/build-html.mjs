#!/usr/bin/env node
// Writes prd.html next to the PRD files: the whole PRD set in one self-contained, offline page.
// Run from the repository root: node docs/prd/tools/build-html.mjs   (plain Node, no dependencies)
// The markdown files stay the source; this page is regenerated from them.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadSet, featureRecords, wavesOf, loadBuildStatus, STATE_WORDS, STATUS_MARKER, esc, PRD, PRD_REL, CONFIG } from './lib.mjs';

const P = esc(PRD_REL); // the PRD folder as shown on the page, for example docs/prd
const PROJECT = esc(CONFIG.project);
import { makeRenderer } from './md.mjs';

const set = loadSet();
const recs = featureRecords(set);
const build = loadBuildStatus(set);
const fileOf = Object.fromEntries(set.files.map((f) => [f.code, f]));
const waves = wavesOf(recs);
const research = set.research.filter((r) => r.text !== null);
const mocks = set.mockups ? set.mockups.items : [];

// ---- every id a code or a file link can point to ----
const ids = new Set([...(build.exists ? ['build-tracker'] : []), ...(set.summary !== null ? ['summary'] : []), ...(set.releases !== null ? ['releases'] : []), 'guide', 'product', 'users', 'gaps', 'defects', 'index', 'research', 'screens', 'decisions', 'conventions']);
for (const r of recs) ids.add(r.code);
for (const f of set.files) {
  if (!set.catalogue[f.code]) continue;
  for (const m of f.body.matchAll(/^\s*(?:[-*]|\d+\.)\s+(?:\[[ xX]\]\s+)?\*\*([A-Z]{3}-\d{2}-[RD]\d+)\b/gm)) if (m[1].startsWith(f.code)) ids.add(m[1]);
}
for (const c of set.defined) ids.add(c);
for (const r of research) ids.add(r.id);
for (const m of mocks) ids.add(`mock-${m.num}`);
if (!set.readme) ids.delete('product');
if (!set.defectsMd) ids.delete('defects');
if (!research.length) ids.delete('research');
const used = new Set();
const claim = (id) => (id && ids.has(id) && !used.has(id) ? (used.add(id), id) : null);

// A markdown link to another file of the set becomes a link inside the page. Matched on the path
// tail, so mockups/README.md and tools/README.md never point at the product PRD.
const fileTargets = (url) => {
  if (/^[a-z]+:/i.test(url)) return null;
  const parts = url.split('#')[0].split('/').filter((p) => p && p !== '.' && p !== '..');
  const base = parts[parts.length - 1] || ''; const dir = parts[parts.length - 2] || '';
  const f = base.match(/^([A-Z]{3}-\d{2})-.*\.md$/);
  if (f && ids.has(f[1])) return f[1];
  const mock = base.match(/^(\d{2})-[\w.-]+\.html$/);
  if (mock && (dir === 'mockups' || !dir) && ids.has(`mock-${mock[1]}`)) return `mock-${mock[1]}`;
  if (base === 'README.md') return dir === 'mockups' ? (ids.has('screens') ? 'screens' : null) : (!dir || dir === 'prd') && ids.has('product') ? 'product' : null;
  const map = { '00-summary.md': 'summary', '05-release-plan.md': 'releases', 'build-status.json': 'build-tracker', '01-users-and-scenarios.md': 'users', '02-gap-analysis.md': 'gaps', '03-feature-catalogue.md': 'index', 'INDEX.md': 'index', 'CONVENTIONS.md': 'conventions', '04-defect-register.md': 'defects', ...Object.fromEntries(research.map((r) => [r.path.split('/').pop(), r.id])) };
  return map[base] && ids.has(map[base]) ? map[base] : null;
};
const md = makeRenderer({ MODS: set.MODS, hasId: (c) => ids.has(c), fileTargets });

// ---- parts ----
const list = (a) => (a && a.length ? a.join(', ') : '—');
const chip = (s) => `<span class="st st-${esc(s)}">${esc(s)}</span>`;
const missing = recs.filter((r) => !r.file).map((r) => r.code);
const written = recs.length - missing.length;
const now = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const docSection = (id, source, opts, cls = '') => `<section class="doc${cls}" id="${id}"><p class="crumb">${esc(source)}</p>${md.render(opts.text, { shift: 0, ...opts })}</section>`;
const partHead = (id, title, sub) => `<div class="modhead part"${id ? ` id="${id}"` : ''}><h1 class="mod">${esc(title)}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;

const usersIds = (kind, text) => (kind === 'heading' ? claim((text.match(/^((?:PER|SCN)-\d{2})\b/) || [])[1]) : null);
const gapIds = (kind, text) => (kind === 'para' ? claim((text.match(/^\*\*(GAP-\d{2})\b/) || [])[1]) : null);
const decIds = (kind, text) => (kind === 'row' ? claim((text.match(/^(DEC-\d{2})$/) || [])[1]) : null);
const defIds = (kind, text) => (kind === 'heading' ? claim((text.match(/^(DEF-\d{2})\b/) || [])[1]) : null);

const defLinks = (codes) => codes.map((c) => `<a class="ref" href="#${c}">${c}</a>`).join(', ');

function indexSection() {
  const table = (rs) => `<div class="scroll"><table class="stack"><thead><tr><th>Code</th><th>Feature</th><th>Module</th><th>Mode</th><th>Status</th><th>Priority</th><th>Size</th><th>Depends on</th><th>Repos</th><th>Open decisions</th><th>Known defects</th></tr></thead><tbody>${rs.map((r) => `<tr><td data-l="Code"><a class="ref" href="#${r.code}">${r.code}</a>${r.file ? '' : ' <span class="nofile">no file</span>'}</td><td data-l="Feature">${esc(r.name)}</td><td data-l="Module">${r.module}</td><td data-l="Mode">${r.mode}</td><td data-l="Status">${chip(r.status)}</td><td data-l="Priority">${esc(r.priority)}</td><td data-l="Size">${esc(r.size)}</td><td data-l="Depends on">${md.linkify(esc(list(r.depends_on)))}</td><td data-l="Repos">${esc(list(r.repos))}</td><td data-l="Open decisions">${md.linkify(esc(list(r.decisions)))}</td><td data-l="Known defects">${r.defects.length ? defLinks(r.defects) : '—'}</td></tr>`).join('')}</tbody></table></div>`;
  const statuses = [...new Set(['built', 'partial', 'stub', 'missing', 'dropped', ...recs.map((r) => r.status)])];
  const counts = `<div class="scroll"><table><thead><tr><th>Module</th>${statuses.map((s) => `<th>${s}</th>`).join('')}<th>Total</th></tr></thead><tbody>${set.moduleOrder.filter((m) => recs.some((r) => r.module === m)).map((m) => { const rs = recs.filter((r) => r.module === m); return `<tr><td><a class="ref" href="#mod-${m}">${m}</a> ${esc(set.moduleNames[m].split(':')[0])}</td>${statuses.map((s) => `<td>${rs.filter((r) => r.status === s).length || ''}</td>`).join('')}<td>${rs.length}</td></tr>`; }).join('')}<tr class="total"><td>All</td>${statuses.map((s) => `<td>${recs.filter((r) => r.status === s).length}</td>`).join('')}<td>${recs.length}</td></tr></tbody></table></div>`;
  return `<section class="doc" id="index"><p class="crumb">Generated from the feature files and 03-feature-catalogue.md</p><h1>Feature index</h1>
<p>One table per release wave, in the module order of the conventions. <strong>Mode</strong> is derived: VERIFY means built and released, so check the tests against the PRD; CONTINUE means partial or stub, or built but not released; BUILD means missing. <strong>Known defects</strong> are bugs in built code recorded in the defect register.</p>
${waves.map((w) => { const rs = recs.filter((r) => String(r.wave) === w); return `<h2>Wave ${esc(w)} <span class="count">${plural(rs.length, 'feature')}</span></h2>${table(rs)}`; }).join('')}
<h2>Counts by module and status</h2>${counts}</section>`;
}

function featureSection(r) {
  const f = fileOf[r.code];
  const cell = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const meta = `<dl class="meta">${cell('Mode', r.mode)}${cell('Status', chip(r.status))}${buildCell(r)}${cell('Priority', esc(r.priority))}${cell('Wave', esc(r.wave))}${cell('Size', esc(r.size))}${cell('Released', esc(r.released))}${cell('Repos', esc(list(r.repos)))}${cell('Depends on', md.linkify(esc(list(r.depends_on))))}${cell('Open decisions', md.linkify(esc(list(r.decisions))))}${cell('Personas', md.linkify(esc(list(r.personas))))}${cell('Scenarios', md.linkify(esc(list(r.scenarios))))}${cell('Gaps', md.linkify(esc(list(r.gaps))))}${set.defectsMd ? cell('Known defects', r.defects.length ? defLinks(r.defects) : 'none recorded') : ''}</dl>`;
  const defs = r.defects.length ? `<div class="defects"><p><strong>Known defects in the built code</strong></p><ul>${r.defects.map((c) => `<li><a class="ref" href="#${c}">${c}</a> ${md.inline(set.defects[c].title || '')}</li>`).join('')}</ul></div>` : '';
  const own = (kind, text) => {
    if (kind !== 'item') return null;
    const m = text.match(/^\*\*([A-Z]{3}-\d{2}-[RD]\d+)\b/);
    return m && m[1].startsWith(r.code + '-') ? claim(m[1]) : null;
  };
  const body = f
    ? `${f.fm ? '' : '<p class="notice">This file has no frontmatter yet; it is shown as written.</p>'}${md.render(f.body, { skipH1: true, ids: own })}<p class="src">Source: <code>${P}/features/${esc(f.file)}</code></p>`
    : `<p class="notice">No PRD file yet. The catalogue entry is shown instead.</p><p>${md.inline(r.what)}</p>`;
  return `<section class="doc feature" id="${r.code}" data-module="${r.module}" data-wave="${esc(r.wave)}" data-status="${esc(r.status)}" data-priority="${esc(r.priority)}" data-build="${bdata ? stateOf(r) : ''}"><p class="crumb">${r.module} · ${esc(set.moduleNames[r.module] || '')}</p><h1>${r.code} ${esc(r.name)}</h1>${meta}${defs}${body}</section>`;
}

// ---- proposed screens ----
// Each mock is embedded with <iframe srcdoc sandbox>: no scripts run, and a CSP inside the frame
// blocks every load. Anything that would load from elsewhere is removed first and reported.
const MOCK_CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:">`;
const local = (v) => /^\s*(?:data:|#|about:blank|mailto:|tel:)/i.test(v) || !v.trim();
let mockStripped = 0;
function sanitizeMock(html) {
  const found = [];
  let s = html.replace(/<script\b[\s\S]*?<\/script\s*>|<script\b[^>]*\/>/gi, () => (found.push('script'), ''));
  s = s.replace(/<([a-zA-Z][\w:-]*)(\s[^>]*?)(\/?)>/g, (m, tag, attrs, self) => {
    const t = tag.toLowerCase();
    const a = attrs.replace(/\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, () => '')
      .replace(/\s(src|href|xlink:href|srcset|poster|data|action|formaction|background)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi, (am, name, q, v1, v2, v3) => {
        const v = v1 ?? v2 ?? v3 ?? '';
        if (local(v)) return am;
        if (t === 'a' && name.toLowerCase() === 'href') return ' href="#" data-was-link'; // links between mock files would navigate the frame
        found.push(`${t} ${name}=${v.slice(0, 80)}`);
        return '';
      });
    return `<${tag}${a}${self}>`;
  });
  s = s.replace(/@import\s+[^;]+;/gi, (m) => (found.push(m.slice(0, 80)), ''));
  s = s.replace(/url\(\s*(['"]?)([^'")]*)\1\s*\)/gi, (m, q, v) => (local(v) ? m : (found.push(`url(${v.slice(0, 80)})`), 'none')));
  s = /<head[^>]*>/i.test(s) ? s.replace(/<head[^>]*>/i, (h) => h + MOCK_CSP) : MOCK_CSP + s;
  mockStripped += found.length;
  return { html: s, found };
}

function screensPart() {
  if (!set.mockups) return `${partHead('screens', 'Proposed screens')}<section class="doc"><p class="notice">No proposed screens yet: <code>${P}/mockups/README.md</code> does not exist. This part fills in when it does.</p></section>`;
  const frame = (v, view, hidden) => {
    const { html, found } = sanitizeMock(v.html);
    const note = found.length ? `<p class="src">${plural(found.length, 'outside reference')} removed from ${esc(v.name)} so the page stays offline: ${esc(found.slice(0, 6).join('; '))}${found.length > 6 ? '; …' : ''}</p>` : '';
    return `<div class="mockframe" data-view="${view}"${hidden ? ' hidden' : ''}><iframe title="${esc(v.name)}" sandbox="allow-same-origin" loading="lazy" srcdoc="${esc(html)}"></iframe></div>${note}`;
  };
  const items = mocks.map((m) => {
    const id = claim(`mock-${m.num}`);
    const has = (v) => v && v.html !== null;
    const views = [];
    if (has(m.desktop)) views.push({ view: 'desktop', label: 'Desktop, 1200 px', v: m.desktop });
    if (has(m.mobile)) views.push({ view: 'phone', label: has(m.desktop) ? 'Phone version' : 'Phone, 390 px', v: m.mobile });
    else if (has(m.desktop)) views.push({ view: 'phone', label: 'Phone width, 390 px', v: null });
    const gone = [m.desktop, m.mobile].filter((v) => v && v.html === null).map((v) => `<p class="notice">${esc(v.name)} is named in the README but does not exist yet.</p>`).join('');
    const bar = views.length ? `<div class="mockbar" role="group" aria-label="Screen width">${views.map((x, k) => `<button type="button" data-show="${x.view}" aria-pressed="${k === 0}">${x.label}</button>`).join('')}<button type="button" data-open>Open full size</button><span class="src">${[m.desktop, m.mobile].filter(has).map((v) => esc(v.name)).join(' · ')}</span></div>` : '';
    const frames = views.map((x, k) => (x.v ? frame(x.v, x.view, k > 0) : `<div class="mockframe" data-view="phone" data-same hidden></div>`)).join('');
    const fig = views.length ? `<figure class="mockfig">${bar}${frames}</figure>` : (m.desktop || m.mobile ? '' : '<p class="notice">This section names no mock file.</p>');
    return `<section class="doc mock"${id ? ` id="${id}"` : ''}><p class="crumb">Proposed screen ${esc(m.num)} · ${P}/mockups</p><h2>${esc(m.num)} ${md.inline(m.title)}</h2>${md.render(m.text)}${gone}${fig}</section>`;
  }).join('');
  return `${partHead('screens', 'Proposed screens', 'Static mock-ups of screens the PRDs describe. Proposals, not decisions. Each is shown 1200 px wide and scaled to fit; switch to the phone view under each, or open it full size.')}${set.mockups.intro.trim() ? `<section class="doc"><p class="crumb">${P}/mockups/README.md</p>${md.render(set.mockups.intro)}</section>` : ''}${items}${set.mockups.outro.trim() ? `<section class="doc"><p class="crumb">${P}/mockups/README.md</p>${md.render(set.mockups.outro)}</section>` : ''}`;
}

// ---- build tracker (from build-status.json) ----
const bdata = build.data;
const bfeat = (bdata && bdata.features) || {};
// Wave 0 is already built; a feature missing from the file has not started.
const stateOf = (r) => (bfeat[r.code] ? bfeat[r.code].state : String(r.wave) === '0' ? 'already_built' : 'not_started');
const bchip = (st, cls = 'bs') => `<span class="${cls} bs-${st}">${esc(STATE_WORDS[st] || st)}</span>`;
const todayIso = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
const dayNo = (iso) => Math.round(Date.parse(iso + 'T00:00:00Z') / 864e5);
const shortDate = (iso) => esc(iso || '');

function trackerSection() {
  if (!build.exists) return '';
  if (!bdata) return `<section class="doc tracker" id="build-tracker"><p class="crumb">${P}/build-status.json</p><h1>Build tracker</h1><p class="notice"><strong>The build status file has problems, so the tracker is not shown.</strong> Run <code>node ${P}/tools/build-index.mjs --check</code>. First problem: ${esc(build.errors[0])}</p></section>`;
  const order = ['merged', 'checking', 'building', 'blocked', 'not_started', 'already_built'];
  const counts = Object.fromEntries(order.map((k) => [k, 0]));
  for (const r of recs) counts[stateOf(r)]++;
  const total = recs.length;
  const fixed = new Set();
  for (const r of recs) if (stateOf(r) === 'merged') for (const c of bfeat[r.code].defects_fixed || []) fixed.add(c);
  const defTotal = Object.keys(set.defects || {}).length;
  // The due date is optional; without one the line gives only the date of the last update.
  const left = bdata.target ? dayNo(bdata.target) - dayNo(todayIso) : null;
  const leftWords = left === null ? '' : left > 1 ? `${left} days left` : left === 1 ? '1 day left' : left === 0 ? 'due today' : `${plural(-left, 'day')} past the due date`;
  const line = left === null
    ? `<p class="tline"><strong>No due date set.</strong> Status updated ${shortDate(bdata.updated)}.</p>`
    : `<p class="tline"><strong>${leftWords}.</strong> Due ${shortDate(bdata.target)} · status updated ${shortDate(bdata.updated)} · days counted from ${todayIso}, the day this page was built.</p>`;

  const stats = order.filter((k) => k !== 'already_built' || counts[k]).map((k) => `<div class="stat"><dt>${bchip(k)}</dt><dd>${counts[k]}<span> of ${total}</span></dd></div>`).join('')
    + `<div class="stat"><dt><span class="bs bs-defect">defects fixed</span></dt><dd>${fixed.size}<span> of ${defTotal}</span></dd></div>`;
  const label = order.filter((k) => counts[k]).map((k) => `${counts[k]} ${STATE_WORDS[k]}`).join(', ');
  const bar = `<div class="pbar" role="img" aria-label="${esc(`${label}, out of ${total} features`)}">${order.filter((k) => counts[k]).map((k) => `<i class="bs-${k}" style="flex:${counts[k]}"></i>`).join('')}</div>`;
  const progress = `<h2>Progress</h2><dl class="stats">${stats}</dl>${bar}<p class="src">A defect counts as fixed only when its feature is merged. Features not in the status file have not started; wave 0 features were built before this work.</p>`;

  const owner = (bdata.needs_owner || []).length
    ? `<div class="needs"><h2>Needs the owner <span class="count">${(bdata.needs_owner || []).length}</span></h2><ol>${bdata.needs_owner.map((n) => `<li><strong>${md.inline(n.what)}</strong><br><span class="blocks">Blocks: ${md.inline(n.blocks)}</span></li>`).join('')}</ol></div>`
    : '';
  const batches = (bdata.batches || []).length
    ? `<p class="batches"><strong>Batches.</strong> ${bdata.batches.map((b) => `Batch ${esc(b.id)}: ${esc(b.title)} (started ${shortDate(b.started)}) ${bchip(b.state)}`).join(' · ')}</p>`
    : '';

  const rowOf = (r) => {
    const st = stateOf(r); const f = bfeat[r.code] || {};
    const quiet = st === 'not_started';
    const cell = (l, v) => `<td data-l="${l}"${v ? '' : ' class="e"'}>${v || ''}</td>`;
    return `<tr${quiet ? ' class="quiet"' : ''}><td data-l="Code"><a class="ref" href="#${r.code}">${r.code}</a></td><td data-l="Feature">${esc(r.name)}</td><td data-l="Priority">${esc(r.priority)}</td><td data-l="State">${bchip(st)}</td>${cell('Date', shortDate(f.date))}${cell('Commit', f.commit ? `<code>${esc(f.commit.slice(0, 7))}</code>` : '')}${cell('Defects fixed', (f.defects_fixed || []).length ? `<span>${defLinks(f.defects_fixed)}</span>` : '')}${cell('Open points', (f.open || []).length ? `<ul class="openp">${f.open.map((t) => `<li>${md.inline(t)}</li>`).join('')}</ul>` : '')}</tr>`;
  };
  const tbl = (rs) => `<div class="scroll"><table class="stack tt"><thead><tr><th>Code</th><th>Feature</th><th>Priority</th><th>State</th><th>Date</th><th>Commit</th><th>Defects fixed</th><th>Open points</th></tr></thead><tbody>${rs.map(rowOf).join('')}</tbody></table></div>`;
  const wave0 = recs.filter((r) => String(r.wave) === '0');
  const w0 = wave0.length ? `<p class="wave0"><strong>Wave 0 (${wave0.length}):</strong> already built, nothing to build. ${wave0.map((r) => `<a class="ref" href="#${r.code}">${r.code}</a>${bfeat[r.code] ? ` ${bchip(stateOf(r))}` : ''}`).join(', ')}.</p>` : '';
  const perWave = waves.filter((w) => w !== '0').map((w) => {
    const rs = recs.filter((r) => String(r.wave) === w);
    const m = rs.filter((r) => stateOf(r) === 'merged').length;
    return `<h2>Wave ${esc(w)} <span class="count">${m} of ${plural(rs.length, 'feature')} merged</span></h2>${tbl(rs)}`;
  }).join('');
  return `<section class="doc tracker" id="build-tracker"><p class="crumb">${P}/build-status.json · kept by hand after each merge</p><h1>Build tracker</h1>${line}${owner}${progress}${batches}${w0}${perWave}</section>`;
}
const trackerHtml = trackerSection();
const buildCell = (r) => {
  const f = bfeat[r.code];
  if (!build.exists || !bdata) return '';
  const st = stateOf(r);
  return `<div><dt>Build</dt><dd>${bchip(st)}${f && f.date ? ` <span class="bdate">${shortDate(f.date)}${f.commit ? ` · <code>${esc(f.commit.slice(0, 7))}</code>` : ''}</span>` : ''}</dd></div>`;
};

// ---- summary (00-summary.md) and release plan (05-release-plan.md) ----
// The summary's status counts come from the tracker's own stateOf, so the two never disagree.
function statusCountsHtml() {
  if (!build.exists || !bdata) return `<p class="notice">The build status file is missing or has problems, so no counts are shown. Run <code>node ${P}/tools/build-index.mjs --check</code>.</p>`;
  const c = { merged: 0, already_built: 0, checking: 0, building: 0, blocked: 0, not_started: 0 };
  for (const r of recs) c[stateOf(r)]++;
  const total = recs.length; const built = c.merged + c.already_built;
  const untracked = recs.filter((r) => !bfeat[r.code] && String(r.wave) !== '0').length;
  const rows = [
    ['merged', 'Built', `${built}`, c.already_built ? `${c.merged} merged in this work, ${c.already_built} built before it (wave 0)` : 'merged in this work'],
    ['checking', 'Being checked', `${c.checking}`, 'built, waiting for an independent check or for a release they depend on'],
    ...(c.building ? [['building', 'Being built', `${c.building}`, 'work in progress']] : []),
    ['blocked', 'Blocked', `${c.blocked}`, 'waiting for the owner or for another repository'],
    ['not_started', 'Not started', `${c.not_started}`, untracked === c.not_started ? 'none of these is in the build status file yet; the tracker counts a missing feature as not started' : untracked ? `${untracked} of them are not in the build status file; the tracker counts a missing feature as not started` : 'in the build status file, with no work recorded yet'],
  ];
  return `<div class="scroll"><table><thead><tr><th>State</th><th>Features</th><th>What it means</th></tr></thead><tbody>${rows.map(([k, label, n, what]) => `<tr><td data-l="State"><span class="bs bs-${k}">${esc(label)}</span></td><td data-l="Features">${n} <span class="count">of ${total}</span></td><td data-l="What it means">${esc(what)}</td></tr>`).join('')}</tbody></table></div><p class="src">Counted when this page was built (${todayIso}) from <a href="#build-tracker">${P}/build-status.json</a>, updated ${shortDate(bdata.updated)}.</p>`;
}
function summarySection() {
  if (set.summary === null) return '';
  const html = md.render(set.summary.split(STATUS_MARKER).join('\n\n@@STATUS@@\n\n'), { shift: 0 });
  const out = html.replace(/<p>@@STATUS@@<\/p>/g, () => statusCountsHtml());
  return `<section class="doc summary" id="summary"><p class="crumb">${P}/00-summary.md · the counts are made when this page is built</p>${out}</section>`;
}
function releasesSection() {
  if (set.releases === null) return '';
  const lists = [];
  const text = set.releasesMd.replace(/^Features:\s*(.*)$/gm, (m, codes) => { lists.push(codes.split(',').map((c) => c.trim().replace(/\.$/, '')).filter(Boolean)); return `@@REL-${lists.length - 1}@@`; });
  const table = (codes) => `<div class="scroll"><table class="stack"><thead><tr><th>Code</th><th>Feature</th><th>Wave</th><th>Build state</th></tr></thead><tbody>${codes.map((c) => { const r = recs.find((x) => x.code === c); return r ? `<tr><td data-l="Code"><a class="ref" href="#${c}">${c}</a></td><td data-l="Feature">${esc(r.name)}</td><td data-l="Wave">${esc(r.wave)}</td><td data-l="Build state">${bdata ? bchip(stateOf(r)) : ''}</td></tr>` : `<tr><td data-l="Code">${esc(c)}</td><td colspan="3">not in the catalogue</td></tr>`; }).join('')}</tbody></table></div><p class="src">${plural(codes.length, 'feature')}.</p>`;
  const html = md.render(text, { shift: 0 }).replace(/<p>@@REL-(\d+)@@<\/p>/g, (m, n) => table(lists[+n]));
  return `<section class="doc releases" id="releases"><p class="crumb">${P}/05-release-plan.md · feature names and build states are filled in when this page is built</p>${html}</section>`;
}

// ---- how to read this page ----
const firstModule = set.moduleOrder.find((m) => recs.some((r) => r.module === m));
const guide = () => {
  const li = (id, label, what) => (ids.has(id) ? `<li><a href="#${id}">${label}</a>: ${what}</li>` : '');
  return `<section class="guide" id="guide"><h2>How to read this page</h2>
<ul>
${li('summary', 'Summary', 'two pages for readers who are not building: goals, success measures, where the build stands, the decisions that hold up the most. Start here.')}
${li('releases', 'Release plan', 'what reaches people in which release, what must be true first, and the switches that turn each part on.')}
${li('product', 'Product PRD', `what ${PROJECT} is for, who it serves and how the parts fit.`)}
${li('users', 'Users and scenarios', 'the personas (<code>PER</code>) and the step-by-step scenarios (<code>SCN</code>) every feature is judged against.')}
${li('gaps', 'Gap analysis', 'where the product fails a scenario today (<code>GAP</code>).')}
${li('defects', 'Known defects', 'bugs in code that is already built (<code>DEF</code>), each tied to one feature.')}
${li('index', 'Feature index', `all ${recs.length} features in their release waves, with status, priority and what each waits on.`)}
${firstModule ? `<li><a href="#mod-${firstModule}">Features</a>: one PRD per feature, grouped by module; ${written} of ${recs.length} written${missing.length ? `, the other ${missing.length} show their catalogue entry` : ''}. Each has the same sections, from "In short" to "Done when".</li>` : ''}
${li('research', 'Research', 'the research notes the PRDs cite, shown in full.')}
<li><a href="#screens">Proposed screens</a>: ${set.mockups ? `${plural(mocks.length, 'static mock-up')} of screens the PRDs describe; proposals, not decisions.` : 'not written yet.'}</li>
${li('decisions', 'Open decisions', 'questions only the owner can settle (<code>DEC</code>), each with a recommended default the PRDs are written on.')}
${li('conventions', 'Conventions', 'how the PRDs are written and numbered (appendix).')}
</ul>
<p><strong>Filter.</strong> The panel at the top of the sidebar (on a phone, "Contents and filter") narrows the features by module, wave, status, priority or any word in a PRD. The count shows how many match, and "Clear filter" shows them all again. Every code on the page (feature, rule, persona, scenario, gap, decision or defect) links to where it is defined.</p>
${build.exists ? '<p><strong>Building.</strong> The <a href="#build-tracker">build tracker</a>, after the summary and the release plan, shows what has been built from these PRDs so far. A feature\'s catalogue status ("built", "partial") describes the app before this work, as read from the code; its Build state shows what the work has done since.</p>' : '<p><strong>Building has not started.</strong> These PRDs describe the work to be done; none of it has been built from them yet. A status of "built" means the app already does that today, as read from the code.</p>'}</section>`;
};

const modules = set.moduleOrder.filter((m) => recs.some((r) => r.module === m));
const featuresHtml = modules.map((m) => `<div class="modhead" id="mod-${m}" data-module="${m}"><h1 class="mod">${m}: ${esc(set.moduleNames[m])}</h1></div>${recs.filter((r) => r.module === m).map(featureSection).join('')}`).join('');

const sections = [
  set.readme ? docSection('product', `${P}/README.md`, { text: set.readme }) : '',
  docSection('users', `${P}/01-users-and-scenarios.md`, { text: set.users, ids: usersIds }),
  docSection('gaps', `${P}/02-gap-analysis.md`, { text: set.gaps, ids: gapIds }),
  set.defectsMd ? docSection('defects', `${P}/04-defect-register.md`, { text: set.defectsMd, ids: defIds }) : '',
  indexSection(),
  featuresHtml,
  research.length ? `${partHead('research', 'Research', 'The research notes the PRDs cite, shown in full. Listed in prd.config.json.')}${research.map((r) => docSection(r.id, r.path, { text: r.text })).join('')}` : '',
  screensPart(),
  `<section class="doc" id="decisions"><p class="crumb">${P}/03-feature-catalogue.md</p>${md.render(set.decisionsMd.replace(/^## (?:\d+\. )?/, '# '), { ids: decIds })}</section>`,
  docSection('conventions', `Appendix · ${P}/CONVENTIONS.md`, { text: set.conventions }),
].join('\n');

const opt = (vals) => vals.map((v) => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
const nav = `<nav id="nav" aria-label="Contents">
<div class="filters">
<label for="f-text">Filter features</label><input id="f-text" type="search" placeholder="Code, name or word">
<div class="selects">
<select id="f-module" aria-label="Module"><option value="">All modules</option>${opt(modules)}</select>
<select id="f-wave" aria-label="Wave"><option value="">All waves</option>${opt(waves)}</select>
<select id="f-status" aria-label="Status"><option value="">All statuses</option>${opt([...new Set(recs.map((r) => r.status))])}</select>
<select id="f-priority" aria-label="Priority"><option value="">All priorities</option>${opt([...new Set(recs.map((r) => r.priority))].sort())}</select>
</div>
<p id="f-count" class="count" aria-live="polite">${recs.length} of ${recs.length} features</p><button id="f-clear" type="button">Clear filter</button>
</div>
${set.summary !== null ? '<a href="#summary" class="navtop">Summary</a>' : ''}${set.releases !== null ? '<a href="#releases" class="navtop">Release plan</a>' : ''}${build.exists ? '<a href="#build-tracker" class="navtop">Build tracker</a>' : ''}<a href="#guide">How to read this page</a>${set.readme ? '<a href="#product">Product PRD</a>' : ''}<a href="#users">Users and scenarios</a><a href="#gaps">Gap analysis</a>${set.defectsMd ? '<a href="#defects">Known defects</a>' : ''}<a href="#index">Feature index</a>
${modules.map((m) => `<p class="grp" data-module="${m}"><a href="#mod-${m}">${m}</a> <span>${esc(set.moduleNames[m].split(':')[0])}</span></p>${recs.filter((r) => r.module === m).map((r) => `<a href="#${r.code}" class="feat${r.file ? '' : ' todo'}" data-module="${r.module}" data-wave="${esc(r.wave)}" data-status="${esc(r.status)}" data-priority="${esc(r.priority)}"><i class="dot s-${esc(r.status)}"></i><b>${r.code}</b> ${esc(r.name)}${bdata && bfeat[r.code] ? ` ${bchip(stateOf(r), 'bs bs-mini')}` : ''}</a>`).join('')}`).join('')}
${research.length ? `<p class="grp"><a href="#research">Research</a></p>${research.map((r) => `<a href="#${r.id}">${esc((r.text.match(/^#\s+(.*)$/m) || [, r.path])[1].replace(/^\d+\.\s*/, ''))}</a>`).join('')}` : ''}
<p class="grp"><a href="#screens">Proposed screens</a></p>${mocks.map((m) => `<a href="#mock-${m.num}"><b>${esc(m.num)}</b> ${esc(m.title)}</a>`).join('')}
<p class="grp">Reference</p><a href="#decisions">Open decisions</a><a href="#conventions">Conventions (appendix)</a>
</nav>`;

const header = `<header class="doc top"><p class="crumb">${PROJECT} · product requirements</p><h1>${esc(CONFIG.title)}</h1>
<p>${written} of ${recs.length} feature PRDs written · ${Object.keys(set.decisions).length} open decisions${set.defectsMd ? ` · ${plural(Object.keys(set.defects).length, 'known defect')}` : ''}${set.mockups ? ` · ${plural(mocks.length, 'proposed screen')}` : ''}${set.readme ? '' : ' · product PRD (README.md) not written yet'}.</p>
<p class="stamp">Generated ${now} from commit <code>${esc(set.commit)}</code>${set.dirty ? ` plus uncommitted changes in ${P}` : ''}. The markdown files in <code>${P}</code>${research.length ? ' and the research files named in prd.config.json' : ''} are the source; this page is rebuilt from them with <code>node ${P}/tools/build-html.mjs</code>.</p>
${missing.length ? `<p class="notice"><strong>No file yet for ${plural(missing.length, 'feature')}:</strong> ${missing.map((c) => `<a class="ref" href="#${c}">${c}</a>`).join(', ')}. Their catalogue entries are shown instead.</p>` : ''}
</header>${summarySection()}${releasesSection()}${trackerHtml}${guide()}`;

const css = readFileSync(join(PRD, 'tools', 'prd-page.css'), 'utf8');
const js = readFileSync(join(PRD, 'tools', 'prd-page.js'), 'utf8');
// The page itself may load nothing from anywhere: inline style and script, data: images only.
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:";
const html = `<!doctype html>
<html lang="${esc(CONFIG.language)}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(CONFIG.title)}</title>
<meta name="claude:search" content="The ${esc(CONFIG.title)} on one page: a two-page summary with success measures, a release plan, the build tracker, the product PRD, users and scenarios, the gap analysis, known defects, a feature index by release wave and one PRD per feature with a unique code. A reader filters features by module, wave, status or priority from the sidebar and jumps between linked codes. It also holds research notes, proposed mock screens at desktop and phone width, and open decisions. A calm reading page; also called a requirements document or product spec.">
<style>${css}</style>
</head>
<body>
<div class="shell">
<aside><div class="brand"><a href="#top">${PROJECT} PRDs</a></div><button id="menu" type="button" aria-expanded="false" aria-controls="nav">Contents and filter</button>${nav}</aside>
<main id="top">${header}${sections}</main>
</div>
<script>${js}</script>
</body>
</html>
`;
writeFileSync(join(PRD, 'prd.html'), html);
const ext = (html.match(/(?:src|href)="(?:https?:)?\/\/[^"]+"/g) || []).filter((m) => !/^href=/.test(m));
console.log(`Wrote ${P}/prd.html: ${Math.round(html.length / 1024)} KB, ${written} of ${recs.length} PRDs, ${missing.length} missing, ${set.defectsMd ? plural(Object.keys(set.defects).length, 'defect') : 'no defect register'}, ${research.length} of ${set.research.length} research files, ${set.mockups ? `${plural(mocks.length, 'proposed screen')}${mockStripped ? ` (${mockStripped} outside references removed)` : ''}${set.mockups.unused.length ? `; not embedded: ${set.mockups.unused.join(', ')}` : ''}` : 'no mockups/README.md'}${ext.length ? `, ${ext.length} external resources (should be 0)` : ''}.`);
