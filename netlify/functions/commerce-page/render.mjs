// Page shell, styles and building blocks for the /commerce pages. Same design language and site
// chrome as the entrance exam pages (shared_auth.js draws the header, sidebar and sign-in).

import { isReg } from './data.mjs';

export const BASE = 'https://counselling.collegesimplified.in';
export const ROOT = '/commerce';
export const CYCLE = '2027-28';
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const SEG = ['#dc2626', '#2563eb', '#d97706', '#0d9488', '#9333ea', '#4b5563'];
export const u = (p = '') => ROOT + p; // site path of a commerce page
// First title that fits a search result (about 65 characters), else the shortest
export const fit = (...xs) => xs.find((x) => x.length <= 65) || xs.reduce((a, b) => (b.length < a.length ? b : a));
// Meta description cut at a word, about 160 characters
const clip = (t, n = 160) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[\s,;:(·–-]+$/, '') + '…');

/* ───────── Dates ───────── */
export const dmy = (d) => `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
export const dm = (d) => `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
export const my = (d) => `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
export function when(r) {
  if (r.precision === 'month' || (!r.confirmed && r.status !== 'Last Year' && r.precision !== 'day')) {
    const a = my(r.start), b = r.end ? my(r.end) : a;
    const t = a === b ? a : r.start.getUTCFullYear() === r.end.getUTCFullYear() ? `${MON[r.start.getUTCMonth()]}–${b}` : `${a} – ${b}`;
    return 'Expected ' + t;
  }
  if (!r.end || +r.end === +r.start) return dmy(r.start);
  if (r.start.getUTCFullYear() === r.end.getUTCFullYear()) {
    return r.start.getUTCMonth() === r.end.getUTCMonth() ? `${r.start.getUTCDate()}–${dmy(r.end)}` : `${dm(r.start)} – ${dmy(r.end)}`;
  }
  return `${dmy(r.start)} – ${dmy(r.end)}`;
}
export function kindClass(k) {
  k = k.toLowerCase();
  if (/registration|application open/.test(k)) return 'k-reg';
  if (/deadline|fee/.test(k)) return 'k-dead';
  if (/exam date/.test(k)) return 'k-exam';
  if (/interview/.test(k)) return 'k-admit';
  if (/result|merit/.test(k)) return 'k-res';
  if (/counselling|cap/.test(k)) return 'k-coun';
  return 'k-other';
}
export const kindGroup = (k) => ({ 'k-reg': 'apply', 'k-dead': 'apply', 'k-exam': 'exam', 'k-admit': 'exam', 'k-res': 'result', 'k-coun': 'result' })[kindClass(k)] || 'other';
const kindLabel = (k) => k.replace(/^Exam Date$/, 'Exam').replace(/^Exam Registration$/, 'Registration');

/* ───────── Exam status ───────── */
function closes(r) {
  const c = r.end || r.start;
  return r.confirmed ? `closes ${dm(c)}` : `expected to close ${my(c)}`;
}
export function examDate(e) {
  const r = e.nextExam;
  if (!r) return `<span class="muted">${e.held || (e.announced && !e.next) ? 'Held' : 'Not announced'}</span>`;
  if (r.confirmed && r.precision === 'day') return `<b>${esc(when(r))}</b>`;
  return `<span class="muted">${esc(when(r).replace(/^Expected /, ''))} · ${r.precision === 'day' ? 'tentative' : 'expected'}</span>`;
}
export function applyText(e) {
  if (e.applyOpen) return `<b class="ok">Open · ${esc(closes(e.applyOpen))}</b>`;
  if (e.applyNext) return `<b class="soon">Opens ${esc(dmy(e.applyNext.start))}</b>`;
  if (e.applyExpected) return `<span class="muted">${esc(when(e.applyExpected).replace(/^Expected /, ''))} · expected</span>`;
  if (e.announced && e.hasReg) return '<span class="muted">Closed</span>';
  return '<span class="muted">Not announced</span>';
}

/* ───────── Icons ───────── */
const svg = (inner, size = 24) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
export const ICON = {
  commerce: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 13h20"/>',
  science: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>',
  arts: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  law: '<path d="M12 3v18M5 8l7-3 7 3M3 14l2-6 2 6a2.5 2.5 0 0 1-4 0zM17 14l2-6 2 6a2.5 2.5 0 0 1-4 0zM8 21h8"/>',
  extra: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  exam: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.48 12.89 17 22l-5-3-5 3 1.52-9.11"/>',
  college: '<path d="M3 10l9-6 9 6M5 10v9h14v-9M9 19v-5h6v5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  form: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
};
export const icon = (k, size) => svg(ICON[k] || '<path d="M4 6l8-3 8 3-8 3-8-3zM4 6v6l8 3 8-3V6"/>', size);

/* ───────── Pieces ───────── */
export function weights(secs) {
  for (const k of ['marks', 'weight', 'questions']) if (secs.length && secs.every((s) => s[k])) return { k, total: secs.reduce((t, s) => t + s[k], 0) };
  return null;
}
export function sectionBar(secs, big) {
  const w = weights(secs);
  if (!w) return '';
  const unit = { marks: 'marks', weight: '%', questions: 'questions' }[w.k];
  const show = (s) => (w.k === 'weight' ? Math.round(s.weight * 100) + '%' : `${s[w.k]} ${unit}`);
  return `<div class="bar${big ? ' bar-big' : ''}" role="img" aria-label="${esc('Split by section: ' + secs.map((s) => `${s.section} ${show(s)}`).join(', '))}">${secs.slice(0, SEG.length).map((s, i) => `<span style="flex:${((s[w.k] / w.total) * 100).toFixed(2)};background:${SEG[i]}" title="${esc(`${s.section}: ${show(s)}`)}"></span>`).join('')}</div>`;
}

export const shortName = (c) => (c.short && c.short.length < 22 ? c.short : c.name);
export const examLink = (x) => (x.slug ? `<a href="${u('/exams/' + x.slug)}">${esc(x.name)}</a>` : esc(x.name));
export const collegeLink = (c, n) => (c ? `<a href="${u('/colleges/' + c.slug)}">${esc(n || c.name)}</a>` : esc(n));

export function examCard(e, attrs = '') {
  const meta = e.mode ? e.mode[0].toUpperCase() + e.mode.slice(1) + (e.duration ? ` · ${e.duration} min` : '') : 'Entrance test';
  return `<a class="card" href="${u('/exams/' + e.slug)}"${attrs}><span class="card-meta">${esc(meta)}</span><span class="card-name">${esc(e.name)}</span><span class="card-sub">${esc(e.fullName)}</span><span class="card-rows"><span class="card-row"><span>Exam</span>${examDate(e)}</span><span class="card-row"><span>Applications</span>${applyText(e)}</span></span></a>`;
}
export const examCards = (list) => `<div class="cards">${list.map((e) => examCard(e)).join('')}</div>`;

export function collegeCard(c, attrs = '') {
  const meta = [c.kind === 'university' ? 'University' : c.kind === 'school' ? 'School' : 'College', c.city].filter(Boolean).join(' · ');
  const title = shortName(c);
  const sub = c.short && c.short.length < 22 ? c.name : (c.type || c.affiliation || '');
  const count = c.courses.length ? `<b>${c.courses.length}</b>` : c.children && c.children.length ? `<b>${c.children.length} schools</b>` : '<span class="muted">–</span>';
  return `<a class="card" href="${u('/colleges/' + c.slug)}"${attrs}><span class="card-meta">${esc(meta)}</span><span class="card-name">${esc(title)}</span>${sub ? `<span class="card-sub">${esc(sub)}</span>` : ''}<span class="card-rows"><span class="card-row"><span>Courses</span>${count}</span><span class="card-row"><span>Entrance</span>${c.examList.length ? `<b>${esc(c.examList.slice(0, 2).map((x) => x.name).join(', '))}${c.examList.length > 2 ? ` +${c.examList.length - 2}` : ''}</b>` : '<span class="muted">Merit based</span>'}</span></span></a>`;
}

export function proCard(p, attrs = '') {
  return `<a class="card pro" href="${u('/professional-courses/' + p.slug)}"${attrs}><span class="card-meta">${esc(p.bodyShort)} · ${esc(p.scope)}</span><span class="card-name">${esc(p.name)}</span><span class="card-sub">${esc(p.fullName)}</span><span class="card-rows"><span class="card-row"><span>Start after</span><b>${esc(p.startAfter.replace(/\s*\(.*\)$/, ''))}</b></span><span class="card-row"><span>Duration</span><b>${esc(p.duration.replace(/^About /, ''))}</b></span></span></a>`;
}

// ctx: { today, findExam, findCollege, showWho } — today null = no "Today" marker
export function timeline(rows, ctx = {}) {
  if (!rows.length) return '';
  const { today = null, findExam, findCollege, showWho = false, tag = false } = ctx;
  let out = '', month = '', placed = !today;
  for (const r of rows) {
    if (!placed && r.start > today && (r.end || r.start) > today) { out += `<li class="tl-today"><span>Today · ${esc(dmy(today))}</span></li>`; placed = true; }
    const m = my(r.start);
    if (m !== month) { out += `<li class="tl-month">${m}</li>`; month = m; }
    const ex = showWho && r.exam && findExam ? findExam(r.exam) : null;
    const co = showWho && r.college && findCollege ? findCollege(r.college) : null;
    const who = showWho ? [ex ? `<a class="tl-exam" href="${u('/exams/' + ex.slug)}">${esc(ex.name)}</a>` : r.exam ? `<b class="tl-exam">${esc(r.exam)}</b>` : '', co ? `<a class="tl-col" href="${u('/colleges/' + co.slug)}">${esc(shortName(co))}</a>` : r.college ? `<span class="tl-col">${esc(r.college)}</span>` : ''].filter(Boolean).join(' ') : '';
    const tent = !r.confirmed && r.status !== 'Last Year';
    const past = today && (r.end || r.start) < today;
    const attrs = tag ? ` data-item data-tags="${kindGroup(r.kind)}"${past ? ' data-past="1"' : ''} data-search="${esc([r.title, r.exam, r.college, r.programs].join(' ').toLowerCase())}"` : '';
    out += `<li class="tl-item${tent ? ' tl-exp' : ''}${past ? ' tl-past' : ''}"${attrs}>
<div class="tl-when">${esc(when(r))}</div>
<div class="tl-what">${who ? who + ' ' : ''}<b>${esc(r.title)}</b> <span class="kind ${kindClass(r.kind)}">${esc(kindLabel(r.kind))}</span>${r.programs ? `<p class="tl-prog">${esc(r.programs)}</p>` : ''}${r.note ? `<p>${esc(r.note)}</p>` : ''}${r.source ? `<p><a href="${esc(r.source)}" target="_blank" rel="noopener">Official notice ↗</a></p>` : ''}</div></li>`;
  }
  if (!placed) out += `<li class="tl-today"><span>Today · ${esc(dmy(today))}</span></li>`;
  return `<ol class="tl">${out}</ol>`;
}

// A long date list made easy to scan: dates still to come first (the first few open, the rest
// behind "Show more"), dates already gone folded away.
export function dateList(rows, today, ctx = {}, show = 6) {
  if (!rows.length) return '';
  const gone = rows.filter((r) => (r.end || r.start) < today);
  const ahead = rows.filter((r) => (r.end || r.start) >= today);
  let out = '';
  if (ahead.length) {
    out += timeline(ahead.slice(0, show), { ...ctx, today: null });
    if (ahead.length > show) out += `<details class="more"><summary>Show ${ahead.length - show} more upcoming date${ahead.length - show === 1 ? '' : 's'}</summary>${timeline(ahead.slice(show), { ...ctx, today: null })}</details>`;
  } else out += `<p class="empty">No more dates this cycle.</p>`;
  if (gone.length) out += `<details class="more"><summary>Dates already passed (${gone.length})</summary>${timeline(gone, { ...ctx, today: null })}</details>`;
  return out;
}

export const linkList = (links) => `<div class="links">${links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.label)}</span><span aria-hidden="true">↗</span></a>`).join('')}</div>`;
// First few links visible, the rest folded
export function linkPanel(links, show = 5) {
  if (links.length <= show + 1) return linkList(links);
  return linkList(links.slice(0, show)) + `<details class="more more-plain"><summary>${links.length - show} more links</summary>${linkList(links.slice(show))}</details>`;
}
export const plainList = (xs) => `<ul class="plain">${xs.map((x) => `<li>${x}</li>`).join('')}</ul>`;

// Split prose into sentences (for turning long paragraphs into scannable bullets)
export const sentences = (t) => String(t || '').split(/(?<=[.!?])\s+(?=["'(‘“]?[A-Z0-9₹])/).map((s) => s.trim()).filter(Boolean);
// A short summary + the rest as bullet points
export function summarise(text, lead = 2) {
  const s = sentences(text);
  if (s.length <= lead + 1) return { lead: s.join(' '), rest: [] };
  return { lead: s.slice(0, lead).join(' '), rest: s.slice(lead) };
}
export const isRegKind = isReg;

/* ───────── Styles ───────── */
const CSS = `
:root{--brand:#dc2626;--brand-d:#b91c1c;--brand-soft:#fef2f2;--brand-ring:rgba(220,38,38,.15);--ink:#111827;--ink2:#374151;--muted:#6b7280;--bg:#fafafa;--card:#fff;--stroke:rgba(0,0,0,.08);--line:#e5e7eb;--shadow:0 4px 6px -1px rgba(0,0,0,.1),0 2px 4px -1px rgba(0,0,0,.06);--shadow-lg:0 20px 25px -5px rgba(0,0,0,.1)}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{overflow-x:hidden;width:100%}
body{font-family:Inter,system-ui,sans-serif;background:var(--bg);color:var(--ink);line-height:1.6;padding-top:64px;-webkit-font-smoothing:antialiased}
main{max-width:1120px;margin:0 auto;padding:24px 20px 72px}
a{color:var(--brand-d)}
a:focus-visible,button:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
[hidden]{display:none!important}
.crumb{font-size:.8rem;color:#4b5563;margin-bottom:12px}.crumb a{color:inherit;text-decoration:none}.crumb a:hover{color:var(--brand)}
h1{font-family:Lexend,sans-serif;font-weight:800;font-size:clamp(1.75rem,3.8vw,2.6rem);line-height:1.12;letter-spacing:-.02em}h1 span{color:var(--brand)}
.lead{color:#4b5563;max-width:740px;margin:10px 0 18px;font-size:1.02rem}
h2{font-family:Lexend,sans-serif;font-weight:800;font-size:1.3rem;line-height:1.3;letter-spacing:-.01em}
h3{font-family:Lexend,sans-serif}
.sec{margin:44px 0 0}.sec-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:14px}.sec-h small{color:var(--muted);font-size:.86rem}.sec-h a{font-weight:700;font-size:.9rem;text-decoration:none}
.muted{color:var(--muted)}.ok{color:#15803d}.soon{color:#1d4ed8}
.note{font-size:.84rem;color:var(--muted);margin-top:10px}
.empty{color:var(--muted);font-size:.9rem}

/* commerce section bar */
.cnav{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 22px;padding:4px;background:#fff;border:1px solid var(--line);border-radius:14px}
.cnav::-webkit-scrollbar{display:none}
.cnav a{flex-shrink:0;display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:10px;font-size:.86rem;font-weight:600;color:var(--ink2);text-decoration:none;white-space:nowrap}
.cnav a svg{width:16px;height:16px;color:var(--muted)}
.cnav a:hover{background:var(--brand-soft);color:var(--brand-d)}
.cnav a[aria-current]{background:var(--brand);color:#fff}.cnav a[aria-current] svg{color:#fff}

/* hub hero, stats, choice cards */
.hero{padding:22px 0 6px}
.hero h1{font-size:clamp(2rem,4.6vw,3.1rem);line-height:1.1;margin-bottom:12px;letter-spacing:-.03em}
.hero p{color:#4b5563;font-size:1.05rem;max-width:680px;line-height:1.6}
.badge{background:var(--brand-soft);color:var(--brand);padding:6px 14px;border-radius:100px;font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:1.2px;display:inline-block;margin-bottom:14px;border:1px solid var(--brand-ring)}
.cta{display:flex;gap:10px;flex-wrap:wrap;margin-top:22px}
.btn{display:inline-flex;align-items:center;gap:8px;padding:11px 20px;border-radius:12px;font-weight:700;font-size:.92rem;text-decoration:none;border:1px solid var(--line);background:#fff;color:var(--ink);transition:border-color .15s,color .15s}.btn:hover{border-color:var(--brand);color:var(--brand-d)}
.btn-p{background:var(--brand);border-color:var(--brand);color:#fff}.btn-p:hover{background:var(--brand-d);color:#fff}
.btn-sm{padding:7px 12px;font-size:.84rem;border-radius:10px}
.stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));background:#fff;border:1px solid var(--line);border-radius:16px;margin-top:30px;overflow:hidden}
.stats>a{display:flex;flex-direction:column;padding:16px 20px;text-decoration:none;color:var(--ink)}.stats>a+a{border-left:1px solid var(--line)}.stats b{font:800 1.7rem Lexend,sans-serif;letter-spacing:-.02em}.stats span{font-size:.82rem;color:var(--muted)}.stats>a:hover b{color:var(--brand)}
.paths{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.path{display:flex;flex-direction:column;gap:8px;padding:22px;background:#fff;border:1px solid var(--line);border-radius:18px;text-decoration:none;color:var(--ink);transition:border-color .15s,box-shadow .15s}
.path:hover{border-color:var(--brand);box-shadow:0 8px 24px rgba(17,24,39,.06)}
.path .ic{width:44px;height:44px;border-radius:12px;background:var(--brand-soft);color:var(--brand);display:grid;place-items:center}
.path h3{font-size:1.15rem;font-weight:700}.path p{color:var(--ink2);font-size:.92rem}
.path .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.path .chips span{font-size:.75rem;font-weight:600;padding:3px 9px;border-radius:999px;background:#f3f4f6;color:#374151}
.path .go{margin-top:auto;padding-top:8px;font-weight:700;font-size:.88rem;color:var(--brand-d)}
.choice{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:14px}
.choice-card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px;text-decoration:none;color:inherit;display:flex;flex-direction:column;gap:8px;transition:border-color .15s,box-shadow .15s}
.choice-card:hover{border-color:var(--brand);box-shadow:0 6px 18px rgba(17,24,39,.06)}
.choice-card .ic{width:42px;height:42px;border-radius:12px;background:var(--brand-soft);color:var(--brand);display:grid;place-items:center}
.choice-card h3{font-weight:700;font-size:1.05rem}.choice-card p{color:var(--muted);font-size:.88rem;flex-grow:1;line-height:1.5}
.choice-card .meta-line{font-size:.8rem;color:var(--muted);font-weight:500}

/* tabs, filters */
.tabs{display:inline-flex;gap:4px;padding:4px;background:#f3f4f6;border-radius:12px;flex-wrap:wrap}
.tabs button{font:600 .86rem Inter,sans-serif;padding:8px 14px;border:0;border-radius:9px;background:none;color:var(--ink2);cursor:pointer}
.tabs button span{color:var(--muted);font-weight:500;margin-left:4px}
.tabs button[aria-pressed="true"]{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.1)}
.filters{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:4px 0 8px}
.search{flex:1;min-width:220px;max-width:360px;padding:10px 14px 10px 38px;border:1px solid var(--line);border-radius:12px;font:500 .9rem Inter,sans-serif;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='8'/%3E%3Cpath d='m21 21-4.3-4.3'/%3E%3C/svg%3E") no-repeat 12px center}.search:focus{outline:none;border-color:var(--brand);box-shadow:0 0 0 3px var(--brand-ring)}
.check{font-size:.86rem;display:flex;gap:6px;align-items:center;color:var(--ink2)}

/* cards */
.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.card{display:flex;flex-direction:column;gap:4px;padding:18px 18px 14px;background:#fff;border:1px solid var(--line);border-radius:14px;color:var(--ink);text-decoration:none;transition:border-color .15s,box-shadow .15s}
.card:hover{border-color:var(--brand);box-shadow:0 6px 18px rgba(17,24,39,.06)}
.card-meta{font-size:.69rem;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--brand-d);margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card-name{font:700 1.1rem Lexend,sans-serif;letter-spacing:-.01em;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card-sub{font-size:.83rem;color:var(--muted);line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.card-rows{display:flex;flex-direction:column;gap:6px;margin-top:auto;padding-top:12px;border-top:1px solid #f3f4f6}
.card-sub+.card-rows,.card-name+.card-rows{margin-top:14px}
.card-row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:.83rem;font-variant-numeric:tabular-nums;text-align:right}
.card-row>span:first-child{color:var(--muted);text-align:left;flex-shrink:0}
.panel{background:#fff;border:1px solid var(--stroke);border-radius:16px;padding:20px 22px}
.panel p,.panel li{color:var(--ink2)}.panel p+p{margin-top:10px}

/* timeline */
.tl{list-style:none;background:#fff;border:1px solid var(--stroke);border-radius:14px;overflow:hidden}
.tl-month{font:700 .72rem Inter,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);background:#f9fafb;padding:7px 18px;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}.tl-month:first-child{border-top:0}
.tl-item{display:grid;grid-template-columns:180px 1fr;gap:4px 18px;padding:12px 18px;border-bottom:1px solid #f3f4f6}
.tl-item:last-child{border-bottom:0}
.tl-exp{background:#fcfcfd}
.tl-when{font-weight:600;font-size:.85rem;font-variant-numeric:tabular-nums}.tl-exp .tl-when,.tl-past .tl-when{color:var(--muted);font-weight:500}
.tl-what{font-size:.9rem}.tl-what p{font-size:.83rem;color:var(--muted);margin-top:3px}.tl-what p.tl-prog{color:var(--ink2)}
.tl-exam{font-weight:700;color:var(--brand-d);text-decoration:none;margin-right:2px}
.tl-col{font-weight:600;color:var(--ink2);text-decoration:none;margin-right:4px}a.tl-col:hover{color:var(--brand-d)}
.kind{display:inline-block;font-size:.68rem;font-weight:700;padding:2px 8px;border-radius:999px;vertical-align:1px;margin-left:4px;white-space:nowrap}
.k-reg{background:#fffbeb;color:#92400e}.k-dead{background:#fff7ed;color:#9a3412}.k-exam{background:var(--brand-soft);color:var(--brand-d)}.k-admit{background:#eff6ff;color:#1d4ed8}.k-res{background:#f0fdf4;color:#15803d}.k-coun{background:#f3f4f6;color:#1f2937}.k-other{background:#f3f4f6;color:#4b5563}
.tl-today{display:flex;align-items:center;gap:8px;padding:7px 18px;background:var(--brand-soft);color:var(--brand-d);font-size:.76rem;font-weight:700;border-bottom:1px solid var(--brand-ring);list-style:none}.tl-today::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--brand)}

/* folded sections */
details.more{margin-top:10px}
details.more>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border:1px solid var(--line);border-radius:10px;background:#fff;font-size:.86rem;font-weight:600;color:var(--ink2)}
details.more>summary::-webkit-details-marker{display:none}
details.more>summary::before{content:'+';font-weight:700;color:var(--brand)}details.more[open]>summary::before{content:'–'}
details.more>summary:hover{border-color:var(--brand);color:var(--brand-d)}
details.more[open]>summary{margin-bottom:10px}
details.more-plain>summary{border:0;padding:8px 0;background:none}

/* detail pages */
.strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:#fff;border:1px solid var(--line);border-radius:14px;margin-top:4px}
.strip.s4{grid-template-columns:repeat(4,minmax(0,1fr))}
.strip>div{display:flex;flex-direction:column;gap:2px;padding:14px 18px;min-width:0;font-size:.97rem;line-height:1.4}.strip>div+div{border-left:1px solid var(--line)}
.strip .l{font-size:.7rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:2px}.strip small{font-size:.8rem;color:var(--muted)}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.chips span{display:inline-flex;align-items:center;gap:6px;font-size:.8rem;font-weight:600;padding:5px 11px;border-radius:999px;background:#fff;border:1px solid var(--line);color:var(--ink2)}.chips span b{color:var(--muted);font-weight:600}
.toc{display:flex;flex-wrap:wrap;gap:4px 18px;margin:18px 0 0;font-size:.86rem;font-weight:600}.toc a{text-decoration:none;color:var(--ink2);border-bottom:1.5px solid var(--line)}.toc a:hover{color:var(--brand-d);border-color:var(--brand)}
.layout{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:28px;align-items:start;margin-top:26px}
.layout>*{min-width:0}
aside .panel+.panel{margin-top:16px}
aside h2{font-size:1rem;margin-bottom:10px}
.content>section{margin-bottom:36px;scroll-margin-top:84px}.content h2{margin-bottom:12px}
.summary{font-size:1.02rem;color:var(--ink2)}
dl.facts{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px}dl.facts .wide{grid-column:1/-1}dl.facts dt{font-size:.76rem;color:var(--muted)}dl.facts dd{font-size:.9rem;font-weight:600;line-height:1.4}
.kv{display:grid;grid-template-columns:150px minmax(0,1fr);gap:0;border-top:1px solid #f3f4f6}
.kv>dt,.kv>dd{padding:11px 0;border-bottom:1px solid #f3f4f6;font-size:.92rem}.kv>dt{font-weight:700;color:var(--ink);padding-right:14px}.kv>dd{color:var(--ink2)}
.plain{list-style:none;display:flex;flex-direction:column;gap:8px;font-size:.92rem}.plain li{display:flex;gap:9px}.plain li::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--brand);margin-top:.62em;flex-shrink:0}
.links a{display:flex;justify-content:space-between;gap:8px;padding:9px 0;border-bottom:1px solid var(--stroke);text-decoration:none;font-weight:600;font-size:.88rem}.links a:last-child{border-bottom:0}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.tags span,.tags a{font-size:.78rem;font-weight:600;padding:4px 10px;border-radius:999px;background:#f3f4f6;color:#374151;text-decoration:none}.tags a:hover{background:var(--brand-soft);color:var(--brand-d)}
.apply{display:flex;flex-direction:column;gap:8px}.apply .btn{justify-content:center}
table{width:100%;border-collapse:collapse;font-size:.9rem}th{text-align:left;font-size:.75rem;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.04em}th,td{padding:10px;border-bottom:1px solid var(--stroke);vertical-align:top}td.n,th.n{text-align:right}td.n{font-variant-numeric:tabular-nums}
td small{display:block;color:var(--muted);font-size:.8rem;line-height:1.45;margin-top:2px}
.sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px;vertical-align:-1px;flex-shrink:0}
.bar{display:flex;gap:2px;height:6px;margin:10px 0 4px}.bar span{border-radius:4px;min-width:6px}.bar-big{height:12px;margin:4px 0 14px}
.variant+.variant{margin-top:22px;padding-top:18px;border-top:1px solid #f3f4f6}.variant h3{font-size:.98rem;margin-bottom:6px}
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.prep-card{display:flex;flex-direction:column;gap:10px}

/* course list */
details.course{background:#fff;border:1px solid var(--line);border-radius:12px;margin-bottom:8px}
details.course summary{list-style:none;cursor:pointer;padding:13px 16px;display:flex;justify-content:space-between;gap:14px;align-items:center}
details.course summary::-webkit-details-marker{display:none}
details.course summary::after{content:'+';font:600 1.25rem Inter,sans-serif;color:var(--muted);flex-shrink:0}details.course[open] summary::after{content:'–'}
details.course summary b{font:700 .98rem Lexend,sans-serif;display:block}details.course summary small{display:block;color:var(--muted);font-size:.83rem}
details.course summary .pill{font-size:.72rem;font-weight:700;padding:3px 10px;border-radius:999px;background:var(--brand-soft);color:var(--brand-d);white-space:nowrap;margin-left:auto;max-width:45%;overflow:hidden;text-overflow:ellipsis}
details.course summary .pill.merit{background:#f3f4f6;color:#374151}
details.course:hover{border-color:#d1d5db}details.course[open]{border-color:var(--brand-ring)}
.course-body{padding:0 16px 14px;display:grid;gap:12px;font-size:.9rem;color:var(--ink2)}.course-body h4{font-size:.72rem;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin-bottom:3px}
.group-h{font:700 .74rem Inter,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:18px 0 8px}

/* programme cards + modal */
.prog{background:#fff;border:1px solid var(--line);border-radius:14px;padding:18px;display:flex;flex-direction:column;gap:8px;cursor:pointer;text-align:left;font:inherit;color:inherit;width:100%;transition:border-color .15s,box-shadow .15s}
.prog:hover{border-color:var(--brand);box-shadow:0 6px 18px rgba(17,24,39,.06)}
.prog .code{font-size:.69rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--brand-d);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prog h3{font-size:1rem;font-weight:700;line-height:1.35;min-height:2.7em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.prog-foot{margin-top:auto;padding-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.8rem;color:var(--muted)}
.prog-foot span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prog-arrow{color:var(--brand);font-weight:700;flex-shrink:0}
.prog-detail{display:none}
.prog-modal{position:fixed;inset:0;background:rgba(17,24,39,.45);backdrop-filter:blur(4px);z-index:1000;display:none;align-items:center;justify-content:center;padding:20px}
.prog-modal.open{display:flex}
.prog-dialog{background:#fff;border:1px solid var(--stroke);border-radius:20px;width:100%;max-width:560px;max-height:86vh;overflow-y:auto;padding:26px;box-shadow:var(--shadow-lg);position:relative}
.prog-close{position:absolute;top:16px;right:16px;width:32px;height:32px;border-radius:50%;border:1px solid var(--stroke);background:var(--bg);color:var(--ink);font-size:18px;cursor:pointer;display:grid;place-items:center}
.prog-close:hover{background:var(--brand-soft);color:var(--brand)}
.prog-dialog .code{font-size:.72rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--brand-d)}
.prog-dialog h3{font-size:1.25rem;margin:6px 0 12px;padding-right:36px}
.prog-dialog-body{display:grid;gap:14px;font-size:.9rem;color:var(--ink2);line-height:1.55}
.prog-dialog-body h4{font-size:.7rem;text-transform:uppercase;letter-spacing:.07em;color:var(--muted);margin-bottom:4px;font-weight:700}

/* professional courses */
.compare-wrap{overflow-x:auto;background:#fff;border:1px solid var(--line);border-radius:14px}
.compare{min-width:860px}.compare th,.compare td{padding:12px 14px}.compare th{background:#f9fafb;border-bottom:1px solid var(--line)}
.compare td:first-child,.compare th:first-child{position:sticky;left:0;background:#fff;z-index:1;border-right:1px solid #f3f4f6}.compare th:first-child{background:#f9fafb}
.compare td:first-child a{font:700 1rem Lexend,sans-serif;text-decoration:none;color:var(--ink)}.compare td:first-child a:hover{color:var(--brand-d)}.compare td:first-child small{white-space:nowrap}
.months{display:grid;grid-template-columns:minmax(150px,1.3fr) repeat(12,minmax(30px,1fr));background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden;font-size:.8rem;min-width:640px}
.months>div{position:relative;padding:8px 4px;border-bottom:1px solid #f3f4f6;text-align:center;display:flex;align-items:center;justify-content:center}
.months .mh{font-weight:700;color:var(--muted);background:#f9fafb;font-size:.72rem;text-transform:uppercase;letter-spacing:.04em}
.months .mn{justify-content:flex-start;padding-left:14px;font-weight:600;text-align:left}.months .mn small{color:var(--muted);font-weight:500;margin-left:6px}
.months .on::before{content:'';width:12px;height:12px;border-radius:4px;background:var(--brand)}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.months .on.s1::before{background:#2563eb}.months .on.s2::before{background:#d97706}.months .on.s3::before{background:#0d9488}
.steps{list-style:none;counter-reset:st;display:flex;flex-direction:column;gap:0}
.step{position:relative;padding:0 0 22px 48px}
.step::before{counter-increment:st;content:counter(st);position:absolute;left:0;top:0;width:32px;height:32px;border-radius:50%;background:var(--brand);color:#fff;font:700 .9rem Lexend,sans-serif;display:grid;place-items:center}
.step::after{content:'';position:absolute;left:15px;top:36px;bottom:4px;width:2px;background:var(--line)}.step:last-child::after{display:none}
.step-card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px}
.step-card h3{font-size:1.05rem;font-weight:700;margin-bottom:2px}.step-card .when{font-size:.84rem;color:var(--muted);margin-bottom:10px}
.step-card ol{padding-left:20px;font-size:.92rem;color:var(--ink2);display:flex;flex-direction:column;gap:3px}
.step-card .grp{font:700 .72rem Inter,sans-serif;text-transform:uppercase;letter-spacing:.07em;color:var(--brand-d);margin:10px 0 4px}.step-card .grp:first-of-type{margin-top:0}
.step-card dl{display:grid;grid-template-columns:110px minmax(0,1fr);gap:6px 12px;margin-top:12px;padding-top:12px;border-top:1px solid #f3f4f6;font-size:.86rem}.step-card dt{color:var(--muted);font-weight:600}.step-card dd{color:var(--ink2)}
.step-card>p{font-size:.92rem;color:var(--ink2)}
.routes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px}
.route{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px}.route h3{font-size:.98rem;margin-bottom:4px}.route p{font-size:.9rem;color:var(--ink2)}
.faq details{background:#fff;border:1px solid var(--line);border-radius:12px;margin-bottom:8px}
.faq summary{list-style:none;cursor:pointer;padding:14px 18px;font-weight:700;font-size:.95rem;display:flex;justify-content:space-between;gap:12px}
.faq summary::-webkit-details-marker{display:none}.faq summary::after{content:'+';color:var(--brand);font-size:1.2rem;line-height:1}.faq details[open] summary::after{content:'–'}
.faq details p{padding:0 18px 16px;color:var(--ink2);font-size:.92rem}
.guide{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 28px;border-top:1px solid var(--line)}.guide div{padding:14px 0;border-bottom:1px solid var(--line)}.guide h3{font-size:.98rem;margin-bottom:2px}.guide p{font-size:.9rem;color:var(--ink2)}
.callout{margin-top:14px;border:1px solid #fde68a;background:#fffbeb;border-radius:12px;padding:12px 16px;font-size:.88rem;color:#78350f}

/* commerce footer links */
.cfoot{margin-top:56px;padding-top:24px;border-top:1px solid var(--line);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
.cfoot h2{font:700 .74rem Inter,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--ink);margin-bottom:10px}
.cfoot ul{list-style:none;display:flex;flex-direction:column;gap:6px}.cfoot a{font-size:.86rem;color:var(--muted);text-decoration:none}.cfoot a:hover{color:var(--brand)}
.disclaimer{font-size:.8rem;color:var(--muted);margin-top:18px}

@media(min-width:1025px){body.sidebar-visible{padding-left:280px}}
@media(max-width:980px){.grid3,.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.layout{grid-template-columns:1fr}.stats{grid-template-columns:repeat(3,minmax(0,1fr))}.stats>a:nth-child(4){border-left:0}.stats>a:nth-child(n+4){border-top:1px solid var(--line)}.cfoot{grid-template-columns:1fr 1fr}}
@media(max-width:768px){body{padding-top:56px;padding-bottom:72px}main{padding:18px 16px 56px}.paths{grid-template-columns:1fr}.strip.s4{grid-template-columns:1fr 1fr}.strip.s4>div:nth-child(3){border-left:0}.strip.s4>div:nth-child(n+3){border-top:1px solid var(--line)}}
@media(max-width:620px){.strip{grid-template-columns:1fr}.strip>div+div{border-left:0;border-top:1px solid var(--line)}.strip.s4{grid-template-columns:1fr}.strip.s4>div+div{border-left:0;border-top:1px solid var(--line)}
.grid3,.cards,.choice,.guide{grid-template-columns:1fr}.tl-item{grid-template-columns:1fr}.tabs{display:flex}.tabs button{flex:1;padding:8px 4px;font-size:.8rem;white-space:nowrap}.search{max-width:none;width:100%}
.stats{grid-template-columns:1fr 1fr}.stats>a{padding:14px 16px}.stats>a:nth-child(odd){border-left:0}.stats>a:nth-child(4){border-left:1px solid var(--line)}.stats>a:nth-child(n+3){border-top:1px solid var(--line)}
details.course summary{flex-wrap:wrap;position:relative;padding-right:40px}details.course summary::after{position:absolute;right:16px;top:12px}details.course summary>span:first-child{flex:1 1 100%}details.course summary .pill{margin-left:0;max-width:100%}
th,td{padding:9px 6px}.panel{padding:16px 14px}.content .panel{overflow-x:auto}.kv{grid-template-columns:1fr}.kv>dt{border-bottom:0;padding-bottom:0}.step{padding-left:42px}.step-card dl{grid-template-columns:1fr}.cfoot{grid-template-columns:1fr 1fr}.hero{padding-top:8px}}
@media(prefers-reduced-motion:reduce){.card,.path,.choice-card,.prog{transition:none}}
`.trim();

const NAV = [
  ['', 'Overview', 'commerce'],
  ['/exams', 'Entrance exams', 'exam'],
  ['/professional-courses', 'CA, CS, CFA & more', 'award'],
  ['/colleges', 'Colleges', 'college'],
  ['/streams', 'Courses', 'arts'],
  ['/calendar', 'Calendar', 'calendar'],
  ['/forms', 'Forms', 'form'],
];

const FOOT = `<nav class="cfoot" aria-label="Commerce admissions">
<div><h2>Commerce 2027</h2><ul><li><a href="${u()}">Commerce admissions hub</a></li><li><a href="${u('/calendar')}">Admissions calendar ${CYCLE}</a></li><li><a href="${u('/calendar/2026-27')}">Last year's dates</a></li><li><a href="${u('/forms')}">Application forms</a></li></ul></div>
<div><h2>Entrance exams</h2><ul><li><a href="${u('/exams/npat')}">NPAT 2027</a></li><li><a href="${u('/exams/mah-bba-bms-cet')}">MAH BBA/BMS CET</a></li><li><a href="${u('/exams/xet')}">XET (St. Xavier's)</a></li><li><a href="${u('/exams')}">All commerce entrance exams</a></li></ul></div>
<div><h2>Professional courses</h2><ul><li><a href="${u('/professional-courses/ca')}">CA (Chartered Accountancy)</a></li><li><a href="${u('/professional-courses/cfa')}">CFA</a></li><li><a href="${u('/professional-courses/acca')}">ACCA</a></li><li><a href="${u('/professional-courses')}">Compare CA, CS, CMA, CFA</a></li></ul></div>
<div><h2>Engineering</h2><ul><li><a href="/">Engineering counselling 2027</a></li><li><a href="/exams">Engineering entrance exams</a></li><li><a href="/colleges/">MHT-CET cutoffs by college</a></li><li><a href="/josaa_cutoff">JoSAA cutoffs</a></li></ul></div>
</nav>`;

export function shell({ title, description: fullDescription, path, crumbs, body, jsonLd = [], script = '', robots = 'index, follow, max-snippet:-1, max-image-preview:large', active = null }) {
  const canonical = BASE + path;
  const description = clip(fullDescription);
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': canonical, url: canonical, name: title, description, inLanguage: 'en-IN', isPartOf: { '@id': BASE + '/#website' }, publisher: { '@id': BASE + '/#organization' } },
      ...(crumbs ? [{ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: BASE + p })) }] : []),
      ...jsonLd,
    ],
  }).replace(/</g, '\\u003c');
  const nav = `<nav class="cnav" aria-label="Commerce sections">${NAV.map(([p, n, ic]) => `<a href="${u(p)}"${active === p ? ' aria-current="page"' : ''}>${icon(ic, 16)}${n}</a>`).join('')}</nav>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${robots}">
${/noindex/.test(robots) ? '' : `<link rel="canonical" href="${canonical}">`}
<link rel="icon" type="image/png" href="/favicon.png">
<meta name="theme-color" content="#dc2626">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<meta property="og:site_name" content="College Simplified">
<meta property="og:locale" content="en_IN">
<meta property="og:image" content="${BASE}/og/home.jpg">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${ld}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Lexend:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head>
<body>
<script>try{var p=localStorage.getItem("cs_sidebar_pref");if(p==="true"||p===null)document.body.classList.add("sidebar-visible")}catch(e){}</script>
<main>
${crumbs ? `<nav class="crumb" aria-label="Breadcrumb">${crumbs.map(([n, p], i) => (i < crumbs.length - 1 ? `<a href="${p}">${esc(n)}</a> › ` : esc(n))).join('')}</nav>` : ''}
${nav}
${body}
${FOOT}
</main>
<script src="https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-compat.js"></script>
<script src="/firebase_config.js"></script>
<script src="/shared_auth.js"></script>
<script>initAuth({ requireLogin: false });</script>
${script}
</body>
</html>`;
}
