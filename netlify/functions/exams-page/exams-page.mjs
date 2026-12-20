// Server-rendered entrance exam pages, filled from the exams Google Sheet (see sheet.mjs):
//   /engineering/exams   every exam, listed by level and type, with what is open now and what is next
//   /engineering/exams/<slug>   one exam: pattern, sections, 2027 dates, last year's dates, links
//   /engineering/exams/prep   prep resources for every exam
//   /api/exams        JSON list used by the sign-up journey (onboarding.html) and the home page
// Pages are cached on Netlify's CDN for 5 minutes, so a sheet edit shows up within about 5 minutes.

import { loadExams } from './sheet.mjs';

export const config = { path: ['/engineering/exams', '/engineering/exams/', '/engineering/exams/:slug', '/api/exams'] };

const BASE = 'https://counselling.collegesimplified.in';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SEG = ['#dc2626', '#2563eb', '#d97706', '#0d9488', '#9333ea']; // validated categorical order; brand red first
const TYPES = ['National', 'State', 'University'];
const LEVELS = [['UG', 'After Class 12', 'Admission to B.E./B.Tech, integrated M.Sc. and BS-MS programmes'], ['PG', 'After graduation', 'Admission to M.E./M.Tech, M.Sc., PhD and research programmes']];

/* ───────── Date text ───────── */
const dmy = (d) => `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const dm = (d) => `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
const my = (d) => `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
function when(r) {
  if (r.label) return r.label;
  if (!r.confirmed) {
    const a = my(r.start), b = r.end ? my(r.end) : a;
    return 'Expected ' + (a === b ? a : r.start.getUTCFullYear() === r.end.getUTCFullYear() ? `${MON[r.start.getUTCMonth()]}–${b}` : `${a} – ${b}`);
  }
  if (!r.end || +r.end === +r.start) return dmy(r.start);
  if (r.start.getUTCFullYear() === r.end.getUTCFullYear()) {
    return r.start.getUTCMonth() === r.end.getUTCMonth() ? `${r.start.getUTCDate()}–${dmy(r.end)}` : `${dm(r.start)} – ${dmy(r.end)}`;
  }
  return `${dmy(r.start)} – ${dmy(r.end)}`;
}
const kindClass = (k) => ({ registration: 'k-reg', deadline: 'k-dead', exam: 'k-exam', 'admit card': 'k-admit', result: 'k-res', counselling: 'k-coun' })[k.toLowerCase()] || 'k-other';
const levelIn = (e, lv) => e.level === lv || e.level === 'UG & PG';
const levelText = (e) => ({ UG: 'After Class 12', PG: 'After graduation', 'UG & PG': 'After Class 12 and after graduation' })[e.level];

/* ───────── Status ───────── */
// The applications line: what a student can do about this exam today.
function closes(r) {
  const c = r.kind.toLowerCase() === 'registration' ? r.end : r.end || r.start;
  if (!c) return '';
  return r.confirmed ? `closes ${dm(c)}` : `expected to close ${my(c)}`;
}

/* ───────── Pieces ───────── */
function sectionBar(e, big) {
  const s = e.sections;
  if (!s.length) return '';
  const weighted = s.every((x) => x.marks);
  const total = weighted ? s.reduce((t, x) => t + x.marks, 0) : s.length;
  const segs = s.slice(0, SEG.length).map((x, i) => {
    const w = ((weighted ? x.marks : 1) / total) * 100;
    const tip = weighted ? `${x.name}: ${x.marks} marks (${Math.round(w)}%)${x.questions ? `, ${x.questions} questions` : ''}` : x.name;
    return `<span style="flex:${w.toFixed(2)};background:${SEG[i]}" title="${esc(tip)}"></span>`;
  }).join('');
  return `<div class="bar${big ? ' bar-big' : ''}" role="img" aria-label="${esc(weighted ? 'Marks by section: ' + s.map((x) => `${x.name} ${x.marks}`).join(', ') : 'Sections: ' + s.map((x) => x.name).join(', '))}">${segs}</div>`;
}

// Exam date and applications text, shared by the cards and the exam page summary
function examDate(e) {
  const r = e.nextExam;
  if (!r) return `<span class="muted">${e.announced && !e.next ? 'Held' : 'Not announced'}</span>`;
  if (r.confirmed) return `<b>${esc(when(r))}</b>`;
  const t = when(r).replace(/^Expected /, '').replace(/\s*\(tentative\)/i, '');
  return `<span class="muted">${esc(t)} · ${/^\d/.test(r.label) ? 'tentative' : 'expected'}</span>`;
}
function applyText(e) {
  if (e.applyOpen) { const c = closes(e.applyOpen); return `<b class="ok">Open${c ? ' · ' + esc(c) : ''}</b>`; }
  if (e.applyNext) return `<b class="soon">Opens ${esc(dmy(e.applyNext.start))}</b>`;
  if (e.applyExpected) return `<span class="muted">${esc(when(e.applyExpected).replace(/^Expected /, ''))} · expected</span>`;
  if (e.announced && e.hasReg) return '<span class="muted">Closed</span>';
  return '<span class="muted">Not announced</span>';
}
function card(e) {
  const meta = e.type === 'National' || !e.type ? (e.type || '') : `${e.type} · ${e.region}`;
  return `<a class="card" href="/engineering/exams/${e.slug}">${meta ? `<span class="card-meta">${esc(meta)}</span>` : ''}<span class="card-name">${esc(e.name)}</span><span class="card-full">${esc(e.fullName)}</span><span class="card-sub">${esc(e.acceptedShort || e.body)}</span><span class="card-rows"><span class="card-row"><span>Exam</span>${examDate(e)}</span><span class="card-row"><span>Applications</span>${applyText(e)}</span></span></a>`;
}
const cards = (list) => `<div class="cards">${list.map(card).join('')}</div>`;

function timeline(rows, today, withExam, exams) {
  if (!rows.length) return '';
  const name = (slug) => exams?.find((x) => x.slug === slug);
  let out = '', month = '', placedToday = !today;
  for (const r of rows) {
    if (!placedToday && r.start > today && (r.end || r.start) > today) {
      out += `<li class="tl-today" aria-label="Today"><span>Today · ${esc(dmy(today))}</span></li>`;
      placedToday = true;
    }
    const m = my(r.start);
    if (m !== month) { out += `<li class="tl-month">${m}</li>`; month = m; }
    const ex = withExam ? name(r.exam) : null;
    out += `<li class="tl-item${r.confirmed ? '' : ' tl-exp'}">
<div class="tl-when">${esc(when(r))}</div>
<div class="tl-what">${ex ? `<a class="tl-exam" href="/engineering/exams/${ex.slug}">${esc(ex.name)}</a> ` : ''}<b>${esc(r.title)}</b> <span class="kind ${kindClass(r.kind)}">${esc(r.kind)}</span>
${r.note && !/^Expected window/i.test(r.note) ? `<p>${esc(r.note)}</p>` : ''}${r.link ? `<p><a href="${esc(r.link)}" target="_blank" rel="noopener">Official notice ↗</a></p>` : ''}</div></li>`;
  }
  if (!placedToday && rows.length) out += `<li class="tl-today" aria-label="Today"><span>Today · ${esc(dmy(today))}</span></li>`;
  return `<ol class="tl">${out}</ol>`;
}

/* ───────── Shell ───────── */
const CSS = `
:root{--brand:#dc2626;--brand-d:#b91c1c;--brand-soft:#fef2f2;--brand-ring:rgba(220,38,38,.15);--ink:#111827;--ink2:#374151;--muted:#6b7280;--bg:#fafafa;--card:#fff;--stroke:rgba(0,0,0,.08);--line:#e5e7eb;--ok:#15803d;--ok-bg:#f0fdf4;--soon:#1d4ed8;--wait:#b45309}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{overflow-x:hidden;width:100%}
body{font-family:Inter,system-ui,sans-serif;background:var(--bg);color:var(--ink);line-height:1.6;padding-top:64px;-webkit-font-smoothing:antialiased}
main{max-width:1120px;margin:0 auto;padding:28px 20px 72px}
a{color:var(--brand-d)}
.crumb{font-size:.8rem;color:#4b5563;margin-bottom:14px}.crumb a{color:inherit}
h1{font-family:Lexend,sans-serif;font-weight:800;font-size:clamp(1.8rem,4vw,2.7rem);line-height:1.12;letter-spacing:-.02em}h1 span{color:var(--brand)}
.lead{color:#4b5563;max-width:720px;margin:10px 0 18px;font-size:1.02rem}
h2{font-family:Lexend,sans-serif;font-size:1.35rem;line-height:1.3;letter-spacing:-.01em}
.sec{margin:44px 0 0}.sec-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:14px}.sec-h small{color:var(--muted);font-size:.84rem}
.pills{display:flex;flex-wrap:wrap;gap:10px}.pills a{display:inline-flex;align-items:center;gap:6px;padding:9px 16px;border:1px solid var(--brand-ring);border-radius:999px;background:var(--brand-soft);color:var(--brand-d);font-weight:600;font-size:.88rem;text-decoration:none}.pills a:hover{background:var(--brand-d);color:#fff}
.textlinks{display:flex;flex-wrap:wrap;gap:6px 22px;font-size:.9rem;font-weight:600}.textlinks a{text-decoration:none;border-bottom:1.5px solid var(--brand-ring)}.textlinks a:hover{border-color:var(--brand)}
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}


/* exam cards */
.tabs{display:inline-flex;gap:4px;padding:4px;background:#f3f4f6;border-radius:12px;margin:6px 0 4px;flex-wrap:wrap}
.tabs button{font:600 .88rem Inter,sans-serif;padding:8px 16px;border:0;border-radius:9px;background:none;color:var(--ink2);cursor:pointer}
.tabs button span{color:var(--muted);font-weight:500;margin-left:4px}
.tabs button[aria-pressed="true"]{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.1)}.tabs button:focus-visible{outline:2px solid var(--brand);outline-offset:1px}
.level{margin-top:36px}.level h2{margin-bottom:14px}
.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.card{display:flex;flex-direction:column;gap:4px;padding:18px 18px 14px;background:#fff;border:1px solid var(--line);border-radius:14px;color:var(--ink);text-decoration:none;transition:border-color .15s,box-shadow .15s}
.card:hover{border-color:var(--brand);box-shadow:0 6px 18px rgba(17,24,39,.06)}.card:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
.card-meta{font-size:.7rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--brand-d);margin-bottom:2px}
.card-name{font:700 1.15rem Lexend,sans-serif;letter-spacing:-.01em}
.card-full{font-size:.84rem;color:var(--ink2);line-height:1.4}
.card-sub{font-size:.82rem;color:var(--muted);line-height:1.4;margin-top:4px}
.card-rows{display:flex;flex-direction:column;gap:6px;margin-top:auto;padding-top:12px;border-top:1px solid #f3f4f6}
.card-sub+.card-rows{margin-top:14px}
.card-row{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:.84rem;font-variant-numeric:tabular-nums;text-align:right}
.card-row>span:first-child{color:var(--muted);text-align:left;flex-shrink:0}
.ok{color:#15803d}.soon{color:#1d4ed8}
.muted{color:var(--muted)}
.tag{flex-shrink:0;font-size:.72rem;font-weight:700;padding:3px 9px;border-radius:999px;white-space:nowrap}
.tag-open{background:#dcfce7;color:#166534}.tag-soon{background:#eff6ff;color:#1d4ed8}
[hidden]{display:none!important}

.panel{background:var(--card);border:1px solid var(--stroke);border-radius:16px;padding:20px 22px}
.panel p,.panel li{color:var(--ink2)}
.tl{list-style:none;position:relative}
.tl-month{font:700 .78rem Inter,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:18px 0 8px}.tl-month:first-child{margin-top:0}
.tl-item{display:grid;grid-template-columns:210px 1fr;gap:4px 18px;padding:12px 14px;border:1px solid var(--stroke);border-left:3px solid var(--brand);border-radius:12px;background:var(--card);margin-bottom:8px}
.tl-exp{border-left-color:#d1d5db;background:#fcfcfb}
.tl-when{font-weight:700;font-size:.88rem;font-variant-numeric:tabular-nums}.tl-exp .tl-when{color:var(--muted);font-weight:600}
.tl-what{font-size:.92rem}.tl-what p{font-size:.85rem;color:var(--muted);margin-top:3px}
.tl-exam{font-weight:800;color:var(--brand-d);text-decoration:none;margin-right:2px}
.kind{display:inline-block;font-size:.7rem;font-weight:700;padding:2px 8px;border-radius:999px;vertical-align:1px;margin-left:4px}
.k-reg{background:#fffbeb;color:#92400e}.k-dead{background:#fff7ed;color:#9a3412}.k-exam{background:var(--brand-soft);color:var(--brand-d)}.k-admit{background:#eff6ff;color:#1d4ed8}.k-res{background:#f0fdf4;color:#15803d}.k-coun{background:#f3f4f6;color:#1f2937}.k-other{background:#f3f4f6;color:#4b5563}
.tl-today{display:flex;align-items:center;gap:10px;margin:12px 0;color:var(--brand-d);font-size:.78rem;font-weight:800}.tl-today::before,.tl-today::after{content:'';height:2px;background:var(--brand);flex:1;border-radius:2px}.tl-today::before{flex:0 0 14px}

/* exam page */
.meta{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.86rem;color:var(--muted);margin-top:4px}.meta span+span::before{content:'·';margin-right:14px;color:#d1d5db}
.layout{display:grid;grid-template-columns:290px minmax(0,1fr);gap:28px;align-items:start;margin-top:26px}
aside .panel+.panel{margin-top:16px}
.layout>*,.content>section{min-width:0}.sname{display:inline-flex;align-items:baseline}.sw{flex-shrink:0}@media(max-width:620px){th,td{padding:9px 4px}th{font-size:.66rem;letter-spacing:0}td{font-size:.86rem}.panel{padding:16px 12px}.content .panel{overflow-x:auto}}
aside h2{font-size:1rem;margin-bottom:10px}
dl.facts{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px}dl.facts .wide{grid-column:1/-1}dl.facts dt{font-size:.76rem;color:var(--muted)}dl.facts dd{font-size:.9rem;font-weight:600;line-height:1.4}
.strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:#fff;border:1px solid var(--line);border-radius:14px;margin-top:4px}
.strip>div{display:flex;flex-direction:column;gap:2px;padding:14px 18px;min-width:0;font-size:.98rem;line-height:1.4}.strip>div+div{border-left:1px solid var(--line)}
.strip .l{font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin-bottom:2px}.strip small{font-size:.8rem;color:var(--muted)}
.summary{font-size:1.02rem;color:var(--ink2)}
.tool-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.tool-list a{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px;background:#fff;border:1px solid var(--line);border-radius:10px;color:var(--ink);font-weight:600;font-size:.9rem;text-decoration:none;transition:border-color .15s,color .15s}
.tool-list a:hover{border-color:var(--brand);color:var(--brand-d)}.tool-list i{font-style:normal;color:var(--muted)}
.tool-list a.cs{grid-column:1/-1;background:var(--brand-soft);border-color:var(--brand-ring);color:var(--brand-d)}.tool-list a.cs span{display:flex;flex-direction:column}.tool-list a.cs small{font-size:.78rem;font-weight:500;color:var(--ink2)}.tool-list a.cs i{color:var(--brand-d)}
.about>div+div{margin-top:16px;padding-top:16px;border-top:1px solid #f3f4f6}.about h3{font:700 .95rem Lexend,sans-serif;margin-bottom:4px;color:var(--ink)}.about p,.about li{font-size:.94rem}
.plain{list-style:none;display:flex;flex-direction:column;gap:8px;font-size:.9rem}.plain li{display:flex;gap:8px}.plain li::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--brand);margin-top:.6em;flex-shrink:0}
.links a{display:flex;justify-content:space-between;gap:8px;padding:9px 0;border-bottom:1px solid var(--stroke);text-decoration:none;font-weight:600;font-size:.9rem}.links a:last-child{border-bottom:0}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.tags span{font-size:.78rem;font-weight:600;padding:4px 10px;border-radius:999px;background:#f3f4f6;color:#374151}
.offer{margin-top:14px;border:1.5px dashed #f59e0b;background:#fffbeb;border-radius:14px;padding:14px 16px}.offer h2{font-size:.95rem;margin-bottom:4px;color:#92400e}.offer p{font-size:.9rem;color:#78350f}
.content>section{margin-bottom:34px}.content h2{margin-bottom:12px}
table{width:100%;border-collapse:collapse;font-size:.9rem}th{text-align:left;font-size:.78rem;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.04em}th,td{padding:9px 10px;border-bottom:1px solid var(--stroke)}td.n,th.n{text-align:right}td.n{font-variant-numeric:tabular-nums}
.sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px;vertical-align:-1px}
.bar{display:flex;gap:2px;height:6px;margin:10px 0 4px}.bar span{border-radius:4px;min-width:6px}.bar-big{height:12px;margin:4px 0 14px}
.note{font-size:.84rem;color:var(--muted);margin-top:10px}
.guide{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 32px;border-top:1px solid var(--line)}.guide div{padding:14px 0;border-bottom:1px solid var(--line)}.guide h3{font-size:.98rem;margin-bottom:2px}.guide p{font-size:.9rem;color:var(--ink2)}.guide a{font-weight:600}
.prep-card{display:flex;flex-direction:column;gap:10px}.prep-card ul{list-style:none;display:flex;flex-direction:column;gap:6px}.prep-card li a{font-weight:600;font-size:.9rem}
.empty{color:var(--muted);font-size:.9rem}
@media(min-width:1025px){body.sidebar-visible{padding-left:280px}}
@media(max-width:980px){.grid3,.cards{grid-template-columns:repeat(2,minmax(0,1fr))}.layout{grid-template-columns:1fr}.layout aside{order:2}}
@media(max-width:768px){body{padding-top:56px;padding-bottom:72px}}
@media(max-width:620px){.strip{grid-template-columns:1fr}.strip>div+div{border-left:0;border-top:1px solid var(--line)}.tool-list{grid-template-columns:1fr}main{padding:20px 16px 56px}.grid3,.guide,.cards{grid-template-columns:1fr}.tl-item{grid-template-columns:1fr}.tabs{display:flex}.tabs button{flex:1;padding:8px 4px;font-size:.82rem;white-space:nowrap}}
@media(prefers-reduced-motion:reduce){.card{transition:none}}
`.trim();

function shell({ title, description, canonical, crumbs, body, jsonLd, robots = 'index, follow, max-snippet:-1, max-image-preview:large', script = '' }) {
  const ld = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': canonical, url: canonical, name: title, description, inLanguage: 'en-IN', isPartOf: { '@id': BASE + '/#website' }, publisher: { '@id': BASE + '/#organization' } },
      { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: u })) },
      ...(jsonLd || []),
    ],
  }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${canonical}">
<link rel="icon" type="image/png" href="/favicon.png">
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
<nav class="crumb" aria-label="Breadcrumb">${crumbs.map(([n, u], i) => (i < crumbs.length - 1 ? `<a href="${u.replace(BASE, '') || '/'}">${esc(n)}</a> › ` : esc(n))).join('')}</nav>
${body}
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

/* ───────── Pages ───────── */

const TABS_JS = `<script>
document.querySelectorAll('[data-tab]').forEach(function(b){b.addEventListener('click',function(){
  var v=b.getAttribute('data-tab');
  document.querySelectorAll('[data-tab]').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});
  document.querySelectorAll('.level').forEach(function(L){L.hidden=v!=='all'&&L.getAttribute('data-level')!==v;});
});});
</script>`;

function hubPage(d) {
  const { exams, cycle } = d;
  const rank = (e) => (TYPES.indexOf(e.type) + 4) % 4; // National, State, University, then anything else
  const title = `Engineering Entrance Exams ${cycle}: Dates & Pattern`;
  const description = `${exams.length} engineering entrance exams for ${cycle} admission, including ${exams.slice(0, 4).map((e) => e.name).join(', ')} and GATE. Exam dates, application windows, pattern and accepting colleges.`;
  const lv = LEVELS.map(([k, h]) => [k, h, exams.filter((e) => levelIn(e, k)).sort((a, b) => rank(a) - rank(b) || a.order - b.order)]).filter(([, , l]) => l.length);
  const body = `<h1>Entrance Exams <span>${cycle}</span></h1>
<p class="lead">${exams.length} engineering entrance exams for the ${cycle} admission cycle. Open any exam for its pattern, syllabus, eligibility and full date list.</p>
<div class="tabs" role="group" aria-label="Show exams"><button type="button" data-tab="all" aria-pressed="true">All<span>${exams.length}</span></button>${lv.map(([k, h, l]) => `<button type="button" data-tab="${k.toLowerCase()}" aria-pressed="false">${k === 'PG' ? 'After degree' : 'After 12th'}<span>${l.length}</span></button>`).join('')}</div>
${lv.map(([k, h, l]) => `<section class="level" data-level="${k.toLowerCase()}" aria-labelledby="h-${k}"><h2 id="h-${k}">${h}</h2>${cards(l)}</section>`).join('')}
<p class="note" style="margin-top:32px">Grey dates are expected from past years. Always confirm on the official website. <a href="/engineering/calendar">Full calendar</a> · <a href="/engineering/exams/prep">Entrance prep</a></p>`;
  return shell({
    title, description, canonical: BASE + '/engineering/exams', body, script: TABS_JS,
    crumbs: [['Home', BASE + '/'], ['Engineering', BASE + '/engineering/'], ['Entrance Exams', BASE + '/engineering/exams']],
    jsonLd: [{ '@type': 'ItemList', name: `Engineering entrance exams ${cycle}`, itemListElement: exams.map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE}/engineering/exams/${e.slug}`, name: e.name })) }],
  });
}

function examPage(e, d) {
  const { cycle, today, exams } = d;
  const canonical = `${BASE}/engineering/exams/${e.slug}`;
  const title = `${e.name} ${cycle}: Exam Dates, Pattern & Syllabus`;
  const description = (e.summary ? e.summary.split(/(?<=\.)\s/)[0] + ' ' : '') + `${e.name} ${cycle} dates, exam pattern, sections and accepting colleges.`;
  const facts = [['Level', levelText(e)], ['Type', e.type && (e.type + (e.region && e.type !== 'National' ? ` · ${e.region}` : ''))], ['Mode', e.mode], ['Duration', e.duration], ['Questions', e.questions], ['Total marks', e.totalMarks], ['Negative marking', e.negative], ['Attempts', e.attempts]].filter(([, v]) => v);
  const weighted = e.sections.length && e.sections.every((s) => s.marks);
  const totalMarks = weighted ? e.sections.reduce((t, s) => t + s.marks, 0) : 0;
  const hasQ = e.sections.some((s) => s.questions);
  const sectionTable = e.sections.length ? `${weighted || hasQ ? sectionBar(e, true) : ''}<table><thead><tr><th scope="col">Section</th>${hasQ ? '<th scope="col" class="n">Questions</th>' : ''}${weighted ? '<th scope="col" class="n">Marks</th><th scope="col" class="n">Share</th>' : ''}</tr></thead><tbody>${e.sections.map((s, i) => `<tr><td><span class="sname">${(weighted || hasQ) && i < SEG.length ? `<span class="sw" style="background:${SEG[i]}"></span>` : ''}<span>${esc(s.name)}</span></span></td>${hasQ ? `<td class="n">${s.questions ?? '–'}</td>` : ''}${weighted ? `<td class="n">${s.marks}</td><td class="n">${Math.round((s.marks / totalMarks) * 100)}%</td>` : ''}</tr>`).join('')}</tbody></table>${weighted || hasQ ? '' : '<p class="note">Question and mark split not published in a fixed form. Check the official brochure.</p>'}` : '';
  const links = [[e.officialUrl, `${e.name} official website`], [e.brochureUrl, 'Information brochure']].filter(([u]) => u);
  const related = exams.filter((x) => x.slug !== e.slug && x.type === e.type && (levelIn(x, e.level === 'PG' ? 'PG' : 'UG'))).sort((x, y) => (x.region === e.region ? 0 : 1) - (y.region === e.region ? 0 : 1) || x.order - y.order).slice(0, 3);
  const nx = e.nextExam && !/^exam$/i.test(e.nextExam.title) && !e.name.includes(e.nextExam.title) ? `<small>${esc(e.nextExam.title)}</small>` : '';
  const about = [['Eligibility', e.eligibility && `<p>${esc(e.eligibility)}</p>`], ['Syllabus', e.syllabus && `<p>${esc(e.syllabus)}</p>`], ['Good to know', e.notes.length && (e.notes.length === 1 ? `<p>${esc(e.notes[0])}</p>` : `<ul class="plain">${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>`)]].filter(([, v]) => v);
  const tools = e.prep.map((p) => `<a class="cs" href="${esc(p.url)}" target="_blank" rel="noopener"><span><b>${esc(p.label)}</b><small>By Concept Simplified</small></span><i aria-hidden="true">↗</i></a>`).join('')
    + e.tools.map((t) => `<a href="${esc(t.href)}"><span>${esc(t.label)}</span><i aria-hidden="true">→</i></a>`).join('');
  const body = `<h1>${esc(e.name)} <span>${cycle}</span></h1>
<p class="lead">${esc(e.fullName)}${e.body ? ` · Conducted by ${esc(e.body)}` : ''}</p>
<div class="strip">
<div><span class="l">Next exam</span>${examDate(e)}${nx}</div>
<div><span class="l">Applications</span>${applyText(e)}</div>
<div><span class="l">Accepted by</span><b>${esc(e.acceptedShort || e.body)}</b></div>
</div>
${e.offer ? `<div class="offer"><h2>Scholarship code</h2><p>${esc(e.offer)}</p></div>` : ''}
<div class="layout">
<aside>
${facts.length ? `<div class="panel"><h2>Exam details</h2><dl class="facts">${[...facts.filter(([, v]) => String(v).length <= 18), ...facts.filter(([, v]) => String(v).length > 18)].map(([k, v]) => `<div${String(v).length > 18 ? ' class="wide"' : ''}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>` : ''}
${e.acceptedBy.length ? `<div class="panel"><h2>Accepted by</h2><ul class="plain">${e.acceptedBy.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${e.counselling.length ? `<div class="tags">${e.counselling.map((c) => `<span>${esc(c)}</span>`).join('')}</div>` : ''}</div>` : ''}
${links.length ? `<div class="panel"><h2>Official links</h2><div class="links">${links.map(([u, t]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}<span aria-hidden="true">↗</span></a>`).join('')}</div></div>` : ''}
</aside>
<div class="content">
${e.summary ? `<section><p class="summary">${esc(e.summary)}</p></section>` : ''}
${tools ? `<section aria-labelledby="h-tools"><h2 id="h-tools">Prepare and plan</h2><div class="tool-list" data-no-claim>${tools}</div></section>` : ''}
${sectionTable ? `<section aria-labelledby="h-sec"><h2 id="h-sec">Sections</h2><div class="panel">${sectionTable}</div></section>` : ''}
<section aria-labelledby="h-dates"><h2 id="h-dates">${cycle}–${String(cycle + 1).slice(2)} dates</h2>${e.dates.length ? timeline(e.dates, today) + (e.dates.some((r) => !r.confirmed) ? '<p class="note">Grey rows are the usual months from past years, not announced dates.</p>' : '') : `<p class="empty">${esc(e.name)} ${cycle} dates are not out yet.${e.lastDates.length ? ' Last year’s dates are below.' : ''}</p>`}</section>
${e.lastDates.length ? `<section aria-labelledby="h-last"><h2 id="h-last">Last year’s dates (${cycle - 1}–${String(cycle).slice(2)})</h2><p class="note" style="margin:0 0 12px">A guide to the pattern, not this year’s schedule.</p>${timeline(e.lastDates, null)}</section>` : ''}
${about.length ? `<section aria-labelledby="h-about"><h2 id="h-about">About the exam</h2><div class="panel about">${about.map(([k, v]) => `<div><h3>${k}</h3>${v}</div>`).join('')}</div></section>` : ''}
</div>
</div>
${related.length ? `<section class="sec" aria-labelledby="h-rel"><div class="sec-h"><h2 id="h-rel">Similar exams</h2><a href="/engineering/exams" style="font-weight:600;font-size:.9rem">All entrance exams →</a></div>${cards(related)}</section>` : ''}
<p class="note" style="margin-top:28px">Updated by the College Simplified team from official notices. Confirm dates on the official website before you apply.</p>`;
  return shell({ title, description, canonical, body, crumbs: [['Home', BASE + '/'], ['Engineering', BASE + '/engineering/'], ['Entrance Exams', BASE + '/engineering/exams'], [e.name, canonical]] });
}

function prepPage(d) {
  const { exams, cycle } = d;
  const withPattern = exams.filter((e) => e.prep.length || (e.sections.length && e.sections.every((s) => s.marks)));
  const rest = exams.filter((e) => !withPattern.includes(e));
  const title = `Entrance Exam Prep ${cycle}: JEE, MHT-CET & More`;
  const description = `Prepare for engineering entrance exams in ${cycle}: section weightage, exam pattern and practice resources for ${withPattern.slice(0, 4).map((e) => e.name).join(', ')} and more.`;
  const body = `<h1>Entrance <span>Prep</span></h1>
<p class="lead">Where the marks are in each paper, and where to practise. Plan your study time by section weightage.</p>
<div class="textlinks"><a href="/engineering/exams">All entrance exams →</a><a href="https://youtube.com/@conceptsimplified" target="_blank" rel="noopener">Concept Simplified on YouTube ↗</a></div>
<section class="sec"><div class="grid3">${withPattern.map((e) => `<div class="panel prep-card"><h2 style="font-size:1.1rem"><a href="/engineering/exams/${e.slug}" style="color:var(--ink);text-decoration:none">${esc(e.name)}</a></h2>
${e.sections.every((s) => s.marks) ? sectionBar(e) : ''}${e.sections.length ? `<p style="font-size:.85rem">${e.sections.map((s) => esc(s.name) + (s.marks ? ` <b>${s.marks}</b>` : '')).join(' · ')}</p>` : ''}
${[e.duration, e.negative && `Negative marking: ${e.negative}`].filter(Boolean).map((x) => `<p style="font-size:.85rem;color:var(--muted)">${esc(x)}</p>`).join('')}
${e.prep.length ? `<ul>${e.prep.map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.label)} ↗</a></li>`).join('')}</ul>` : ''}
<p style="margin-top:auto"><a href="/engineering/exams/${e.slug}">Pattern and dates →</a></p></div>`).join('')}</div></section>
${rest.length ? `<section class="sec" aria-labelledby="h-rest"><div class="sec-h"><h2 id="h-rest">More exams</h2><small>Pattern and syllabus on each exam’s page</small></div><div class="textlinks">${rest.map((e) => `<a href="/engineering/exams/${e.slug}">${esc(e.name)}</a>`).join('')}</div></section>` : ''}`;
  return shell({ title, description, canonical: BASE + '/engineering/exams/prep', body, crumbs: [['Home', BASE + '/'], ['Engineering', BASE + '/engineering/'], ['Entrance Exams', BASE + '/engineering/exams'], ['Entrance Prep', BASE + '/engineering/exams/prep']] });
}

function notFound(d) {
  return shell({
    title: 'Exam not found', description: 'This exam page does not exist.', canonical: BASE + '/engineering/exams', robots: 'noindex, follow',
    crumbs: [['Home', BASE + '/'], ['Engineering', BASE + '/engineering/'], ['Entrance Exams', BASE + '/engineering/exams'], ['Not found', BASE + '/engineering/exams']],
    body: `<h1>Exam <span>not found</span></h1><p class="lead">We don’t have a page for that exam. Pick one below.</p>${cards(d.exams)}`,
  });
}

/* ───────── Handler ───────── */
const iso = (dt) => (dt ? dt.toISOString().slice(0, 10) : null);
export default async function handler(req) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  const url = new URL(req.url);
  const p = url.pathname.replace(/\/+$/, '') || '/';
  if (p !== url.pathname && p !== '/') return new Response(null, { status: 301, headers: { Location: p + url.search } }); // one address per page

  let d;
  try { d = await loadExams(); } catch (e) {
    console.error('[exams] load failed:', e);
    return new Response('Exam data is unavailable right now. Please try again shortly.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '60' } });
  }
  const cdn = d.complete ? 'public, s-maxage=300, stale-while-revalidate=3600' : 'public, s-maxage=60';
  const headers = { 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': cdn, 'X-Content-Type-Options': 'nosniff' };

  if (p === '/api/exams') {
    const body = JSON.stringify({
      cycle: d.cycle,
      exams: d.exams.map((e) => ({
        slug: e.slug, name: e.name, fullName: e.fullName, acceptedBy: e.acceptedShort, tracks: e.tracks, status: e.status,
        level: e.level, type: e.type, region: e.region,
        nextExam: e.nextExam ? { title: e.nextExam.title, when: when(e.nextExam), start: iso(e.nextExam.start), confirmed: e.nextExam.confirmed } : null,
        applyOpen: !!e.applyOpen,
      })),
    });
    return new Response(req.method === 'HEAD' ? null : body, { headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
  }

  let html, status = 200;
  if (p === '/engineering/exams') html = hubPage(d);
  else if (p === '/engineering/exams/prep') html = prepPage(d);
  else {
    const slug = p.slice('/engineering/exams/'.length).toLowerCase();
    const e = d.exams.find((x) => x.slug === slug);
    if (e && slug !== p.slice('/engineering/exams/'.length)) return new Response(null, { status: 301, headers: { Location: '/engineering/exams/' + slug } });
    if (e) html = examPage(e, d);
    else { html = notFound(d); status = 404; headers['Netlify-CDN-Cache-Control'] = 'public, s-maxage=60'; }
  }
  return new Response(req.method === 'HEAD' ? null : html, { status, headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } });
}
