// A small markdown renderer for the subset the PRD files use: headings, tables,
// lists, task lists, bold, italic, inline code, links, block quotes, fenced code
// (Mermaid stays preformatted). Codes such as INQ-03, INQ-03-R5, SCN-02, GAP-16
// and DEC-26 become links to their definition inside the page.
import { esc } from './lib.mjs';

export function makeRenderer({ MODS, hasId, fileTargets }) {
  const CODE_RE = new RegExp(`\\b(?:(?:${MODS})-\\d{2}(?:-[RD]\\d+)?|(?:PER|SCN|GAP|DEC|DEF)-\\d{2})\\b`, 'g');
  const target = (code) => (hasId(code) ? code : hasId(code.slice(0, 6)) ? code.slice(0, 6) : null);
  const linkify = (html) => html.replace(CODE_RE, (c) => { const t = target(c); return t ? `<a class="ref" href="#${t}">${c}</a>` : c; });

  function inline(src) {
    const ph = [];
    const put = (h) => `\u0000${ph.push(h) - 1}\u0000`;
    let s = src.replace(/`([^`]+)`/g, (m, c) => {
      const whole = new RegExp(`^(?:(?:${MODS})-\\d{2}(?:-[RD]\\d+)?|(?:PER|SCN|GAP|DEC|DEF)-\\d{2})$`).test(c) ? target(c) : null;
      return put(whole ? `<a class="ref" href="#${whole}"><code>${esc(c)}</code></a>` : `<code>${linkify(esc(c))}</code>`);
    });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, url) => {
      const local = fileTargets(url);
      if (local) return put(`<a class="ref" href="#${local}">${esc(text)}</a>`);
      if (/^https?:\/\//.test(url)) return put(`<a href="${esc(url)}" rel="noopener noreferrer">${esc(text)}</a>`);
      return put(`<span class="path">${esc(text)}</span>`);
    });
    s = s.replace(/https?:\/\/[^\s)<>|`]+[^\s)<>|`.,;:]/g, (u) => put(`<a href="${esc(u)}" rel="noopener noreferrer">${esc(u)}</a>`));
    s = esc(s)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:]|$)/g, '$1<em>$2</em>');
    s = linkify(s);
    // Placeholders can nest (a code span inside link text), so restore until none is left.
    while (/\u0000\d+\u0000/.test(s)) s = s.replace(/\u0000(\d+)\u0000/g, (m, i) => ph[+i]);
    return s;
  }

  const splitRow = (line) => {
    const cells = []; let cur = ''; let tick = false;
    for (const ch of line.trim().replace(/^\|/, '').replace(/\|$/, '')) {
      if (ch === '`') tick = !tick;
      if (ch === '|' && !tick) { cells.push(cur.trim()); cur = ''; } else cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  };

  // opts: shift (heading level offset), skipH1, ids(kind, text) -> id or null
  function render(md, opts = {}) {
    const lines = md.replace(/\r/g, '').split('\n');
    let out = ''; let i = 0;
    const idFor = (kind, text) => (opts.ids ? opts.ids(kind, text) : null);
    const attr = (id) => (id ? ` id="${id}"` : '');
    const isList = (l) => /^\s*(?:[-*]|\d+\.)\s+/.test(l || '');
    const isTable = (k) => (lines[k] || '').trim().startsWith('|') && /^\s*\|?\s*:?-{3,}/.test(lines[k + 1] || '');
    const startsBlock = (k) => /^(#{1,6})\s|^```|^>\s?|^---+\s*$/.test(lines[k]) || isList(lines[k]) || isTable(k);
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) { i++; continue; }
      if (l.startsWith('```')) {
        const lang = l.slice(3).trim(); const buf = []; i++;
        while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
        i++;
        out += `<div class="scroll"><pre${lang ? ` data-lang="${esc(lang)}"` : ''}>${esc(buf.join('\n'))}</pre></div>`;
        continue;
      }
      const h = l.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        i++;
        if (opts.skipH1 && h[1].length === 1) continue;
        const lvl = Math.min(h[1].length + (opts.shift || 0), 6);
        out += `<h${lvl}${attr(idFor('heading', h[2]))}>${inline(h[2])}</h${lvl}>`;
        continue;
      }
      if (/^---+\s*$/.test(l)) { out += '<hr>'; i++; continue; }
      if (/^>\s?/.test(l)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
        out += `<blockquote>${render(buf.join('\n'), { ...opts, ids: null })}</blockquote>`;
        continue;
      }
      if (isTable(i)) {
        const head = splitRow(lines[i]); i += 2;
        let t = `<div class="scroll"><table${head.length > 5 ? ' class="wide"' : ''}><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>`;
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          const r = splitRow(lines[i++]);
          t += `<tr${attr(idFor('row', r[0]))}>${r.map((c, k) => `<td data-l="${esc(head[k] || '')}">${inline(c)}</td>`).join('')}</tr>`;
        }
        out += t + '</tbody></table></div>';
        continue;
      }
      if (isList(l)) {
        const items = [];
        while (i < lines.length) {
          const x = lines[i];
          if (isList(x)) {
            const m = x.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
            items.push({ ind: m[1].length, ord: /\d/.test(m[2]), text: m[3] }); i++;
          } else if (x.trim() && /^\s+/.test(x) && items.length) { items[items.length - 1].text += ' ' + x.trim(); i++; }
          else if (!x.trim() && isList(lines[i + 1]) && /^\s+/.test(lines[i + 1])) i++;
          else break;
        }
        out += renderList(items, idFor);
        continue;
      }
      const buf = [];
      while (i < lines.length && lines[i].trim() && !startsBlock(i)) buf.push(lines[i++].trim());
      const text = buf.join(' ');
      out += `<p${attr(idFor('para', text))}>${inline(text)}</p>`;
    }
    return out;
  }

  function renderList(items, idFor) {
    let html = ''; const stack = [];
    for (const it of items) {
      while (stack.length && it.ind < stack[stack.length - 1].ind) html += `</li></${stack.pop().tag}>`;
      if (!stack.length || it.ind > stack[stack.length - 1].ind) {
        const tag = it.ord ? 'ol' : 'ul';
        stack.push({ ind: it.ind, tag }); html += `<${tag}>`;
      } else html += '</li>';
      let text = it.text; let cls = '';
      const task = text.match(/^\[( |x|X)\]\s+(.*)$/);
      if (task) { cls = task[1] === ' ' ? 'task' : 'task done'; text = task[2]; }
      const id = idFor('item', text);
      html += `<li${id ? ` id="${id}"` : ''}${cls ? ` class="${cls}"` : ''}>${inline(text)}`;
    }
    while (stack.length) html += `</li></${stack.pop().tag}>`;
    return html;
  }

  return { render, inline, linkify };
}
