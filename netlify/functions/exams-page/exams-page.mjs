// Server-rendered entrance exam pages, filled from the exams Google Sheet (see sheet.mjs):
//   /exams            all exams, split by whether 2027 dates are out
//   /exams/<slug>     one exam: pattern, sections, 2027 dates, last year's dates, links
//   /exams/prep       prep resources for every exam
//   /api/exams        JSON list used by the sign-up journey (onboarding.html)
// Pages are cached on Netlify's CDN for 5 minutes, so a sheet edit shows up within about 5 minutes.

import { loadExams, CYCLE } from './sheet.mjs';

export const config = { path: ['/exams', '/exams/', '/exams/:slug', '/api/exams'] };

const BASE = 'https://counselling.collegesimplified.in';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SEG = ['#dc2626', '#2563eb', '#d97706', '#0d9488', '#9333ea']; // validated categorical order; brand red first

/* ───────── Date text ───────── */
const dmy = (d) => `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const my = (d) => `${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
function when(r) {
  if (!r.confirmed) {
    const a = my(r.start), b = r.end ? my(r.end) : a;
    return 'Expected ' + (a === b ? a : r.start.getUTCFullYear() === r.end.getUTCFullYear() ? `${MON[r.start.getUTCMonth()]}–${b}` : `${a} – ${b}`);
  }
  if (!r.end || +r.end === +r.start) return dmy(r.start);
  return `${dmy(r.start)} – ${dmy(r.end)}`;
}
const kindClass = (k) => ({ registration: 'k-reg', exam: 'k-exam', 'admit card': 'k-admit', result: 'k-res', counselling: 'k-coun' })[k.toLowerCase()] || 'k-other';
const initials = (name) => name.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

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

function statusChip(e, cycle) {
  if (e.announced) return '<span class="chip chip-ok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>Dates out</span>';
  return `<span class="chip chip-wait"><i aria-hidden="true"></i>${e.lastDates.length ? 'Waiting · last year’s dates inside' : `Waiting for ${cycle} dates`}</span>`;
}

function card(e, cycle) {
  const next = e.next ? `<p class="xc-next"><b>Next:</b> ${esc(e.next.title)} · ${esc(when(e.next))}</p>` : '';
  return `<a class="xcard" href="/exams/${e.slug}">
<div class="xc-top"><span class="mono" aria-hidden="true">${esc(initials(e.name))}</span>${statusChip(e, cycle)}</div>
<h3>${esc(e.name)}</h3><p class="xc-full">${esc(e.fullName)}</p>
${sectionBar(e)}${next}
<div class="xc-foot"><span>${e.acceptedShort ? 'Accepted by ' + esc(e.acceptedShort) : esc(e.body)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>
</a>`;
}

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
<div class="tl-what">${ex ? `<a class="tl-exam" href="/exams/${ex.slug}">${esc(ex.name)}</a> ` : ''}<b>${esc(r.title)}</b> <span class="kind ${kindClass(r.kind)}">${esc(r.kind)}</span>${r.confirmed ? ' <span class="conf">Confirmed</span>' : ''}
${r.note ? `<p>${esc(r.note)}</p>` : ''}${r.link ? `<p><a href="${esc(r.link)}" target="_blank" rel="noopener">Official notice ↗</a></p>` : ''}</div></li>`;
  }
  if (!placedToday && rows.length) out += `<li class="tl-today" aria-label="Today"><span>Today · ${esc(dmy(today))}</span></li>`;
  return `<ol class="tl">${out}</ol>`;
}

/* ───────── Shell ───────── */
const CSS = `
:root{--brand:#dc2626;--brand-d:#b91c1c;--brand-soft:#fef2f2;--brand-ring:rgba(220,38,38,.15);--ink:#111827;--ink2:#374151;--muted:#6b7280;--bg:#fafafa;--card:#fff;--stroke:rgba(0,0,0,.08)}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html,body{overflow-x:hidden;width:100%}
body{font-family:Inter,system-ui,sans-serif;background:var(--bg);color:var(--ink);line-height:1.6;padding-top:64px;-webkit-font-smoothing:antialiased}
main{max-width:1120px;margin:0 auto;padding:28px 20px 72px}
a{color:var(--brand-d)}
.crumb{font-size:.8rem;color:#4b5563;margin-bottom:14px}.crumb a{color:inherit}
h1{font-family:Lexend,sans-serif;font-weight:800;font-size:clamp(1.8rem,4vw,2.7rem);line-height:1.12;letter-spacing:-.02em}h1 span{color:var(--brand)}
.lead{color:#4b5563;max-width:720px;margin:10px 0 18px;font-size:1.02rem}
h2{font-family:Lexend,sans-serif;font-size:1.35rem;line-height:1.3;letter-spacing:-.01em}
.sec{margin:40px 0 0}.sec-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:16px}.sec-h small{color:var(--muted);font-size:.84rem}
.pills{display:flex;flex-wrap:wrap;gap:10px}.pills a{display:inline-flex;align-items:center;gap:6px;padding:9px 16px;border:1px solid var(--brand-ring);border-radius:999px;background:var(--brand-soft);color:var(--brand-d);font-weight:600;font-size:.88rem;text-decoration:none}.pills a:hover{background:var(--brand-d);color:#fff}
.grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.xcard{display:flex;flex-direction:column;gap:6px;padding:18px;background:var(--card);border:1px solid var(--stroke);border-radius:18px;color:var(--ink);text-decoration:none;box-shadow:0 4px 14px rgba(17,24,39,.05);transition:transform .2s,box-shadow .2s,border-color .2s}
.xcard:hover{transform:translateY(-3px);border-color:var(--brand-ring);box-shadow:0 14px 30px rgba(220,38,38,.10)}
.xc-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:6px}
.mono{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--brand-soft);color:var(--brand-d);font:800 .95rem Lexend,sans-serif;border:1px solid var(--brand-ring);flex-shrink:0}
.chip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:.74rem;font-weight:700;white-space:nowrap}
.chip svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.chip-ok{background:#f0fdf4;color:#15803d;border:1px solid #bbf7d0}
.chip-wait{background:#fffbeb;color:#92400e;border:1px solid #fde68a;white-space:normal;text-align:right}.chip-wait i{width:7px;height:7px;border-radius:50%;background:#d97706;flex-shrink:0}
.xcard h3{font-family:Lexend,sans-serif;font-size:1.15rem;line-height:1.25}
.xc-full{color:var(--muted);font-size:.88rem;line-height:1.4;min-height:2.5em}
.bar{display:flex;gap:2px;height:6px;margin:10px 0 4px}.bar span{border-radius:4px;min-width:6px}.bar-big{height:12px;margin:4px 0 14px}
.xc-next{font-size:.82rem;color:var(--ink2)}
.xc-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:auto;padding-top:10px;border-top:1px dashed var(--stroke);font-size:.84rem;color:var(--ink2)}
.xc-foot svg{width:18px;height:18px;flex-shrink:0;fill:none;stroke:var(--ink);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s}.xcard:hover .xc-foot svg{transform:translateX(3px);stroke:var(--brand)}
.panel{background:var(--card);border:1px solid var(--stroke);border-radius:18px;padding:20px 22px;box-shadow:0 4px 14px rgba(17,24,39,.04)}
.panel p,.panel li{color:var(--ink2)}
.tl{list-style:none;position:relative}
.tl-month{font:700 .78rem Inter,sans-serif;text-transform:uppercase;letter-spacing:.08em;color:var(--muted);margin:18px 0 8px}.tl-month:first-child{margin-top:0}
.tl-item{display:grid;grid-template-columns:200px 1fr;gap:4px 18px;padding:12px 14px;border:1px solid var(--stroke);border-left:3px solid var(--brand);border-radius:12px;background:var(--card);margin-bottom:8px}
.tl-exp{border-left-color:#d1d5db;background:#fcfcfb}
.tl-when{font-weight:700;font-size:.88rem;font-variant-numeric:tabular-nums}.tl-exp .tl-when{color:var(--muted);font-weight:600}
.tl-what{font-size:.92rem}.tl-what p{font-size:.85rem;color:var(--muted);margin-top:3px}
.tl-exam{font-weight:800;color:var(--brand-d);text-decoration:none;margin-right:2px}
.kind{display:inline-block;font-size:.7rem;font-weight:700;padding:2px 8px;border-radius:999px;vertical-align:1px;margin-left:4px}
.k-reg{background:#fffbeb;color:#92400e}.k-exam{background:var(--brand-soft);color:var(--brand-d)}.k-admit{background:#eff6ff;color:#1d4ed8}.k-res{background:#f0fdf4;color:#15803d}.k-coun{background:#f3f4f6;color:#1f2937}.k-other{background:#f3f4f6;color:#4b5563}
.conf{font-size:.72rem;font-weight:700;color:#15803d}
.tl-today{display:flex;align-items:center;gap:10px;margin:12px 0;color:var(--brand-d);font-size:.78rem;font-weight:800}.tl-today::before,.tl-today::after{content:'';height:2px;background:var(--brand);flex:1;border-radius:2px}.tl-today::before{flex:0 0 14px}
.layout{display:grid;grid-template-columns:290px minmax(0,1fr);gap:28px;align-items:start;margin-top:26px}
aside .panel+.panel{margin-top:16px}
aside h2{font-size:1rem;margin-bottom:10px}
dl.facts{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;font-size:.88rem}dl.facts dt{color:var(--muted)}dl.facts dd{font-weight:600;text-align:right}
.plain{list-style:none;display:flex;flex-direction:column;gap:8px;font-size:.9rem}.plain li{display:flex;gap:8px}.plain li::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--brand);margin-top:.6em;flex-shrink:0}
.links a{display:flex;justify-content:space-between;gap:8px;padding:9px 0;border-bottom:1px solid var(--stroke);text-decoration:none;font-weight:600;font-size:.9rem}.links a:last-child{border-bottom:0}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.tags span{font-size:.78rem;font-weight:600;padding:4px 10px;border-radius:999px;background:#f3f4f6;color:#374151}
.content>section{margin-bottom:34px}.content h2{margin-bottom:12px}
table{width:100%;border-collapse:collapse;font-size:.9rem}th{text-align:left;font-size:.78rem;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.04em}th,td{padding:9px 10px;border-bottom:1px solid var(--stroke)}td.n,th.n{text-align:right}td.n{font-variant-numeric:tabular-nums}
.sw{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px;vertical-align:-1px}
.note{font-size:.84rem;color:var(--muted);margin-top:10px}
.guide{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.guide div{padding:16px 18px;background:var(--card);border:1px solid var(--stroke);border-radius:14px}.guide h3{font-size:.98rem;margin-bottom:4px}.guide p{font-size:.88rem;color:var(--ink2)}
.prep-card{display:flex;flex-direction:column;gap:10px}.prep-card ul{list-style:none;display:flex;flex-direction:column;gap:6px}.prep-card li a{font-weight:600;font-size:.9rem}
.empty{color:var(--muted);font-size:.9rem}
.chip-lg{font-size:.82rem;padding:6px 12px}
@media(min-width:1025px){body.sidebar-visible{padding-left:280px}}
@media(max-width:980px){.grid3{grid-template-columns:repeat(2,minmax(0,1fr))}.layout{grid-template-columns:1fr}}
@media(max-width:768px){body{padding-top:56px;padding-bottom:72px}}
@media(max-width:620px){main{padding:20px 16px 56px}.grid3,.guide{grid-template-columns:1fr}.tl-item{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.xcard,.xc-foot svg{transition:none}.xcard:hover{transform:none}}
`.trim();

function shell({ title, description, canonical, crumbs, body, jsonLd, robots = 'index, follow, max-snippet:-1, max-image-preview:large' }) {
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
</body>
</html>`;
}

/* ───────── Pages ───────── */
const GUIDE = [
  ['Engineering colleges in Maharashtra', 'Take MHT-CET for state-quota CAP seats. JEE Main also counts for the All-India seats in Maharashtra CAP.'],
  ['IITs', 'Take JEE Main first, then JEE Advanced if you are in the qualifying top 2.5 lakh. Seats are allotted through JoSAA.'],
  ['NITs, IIITs and GFTIs', 'Take JEE Main. Seats are allotted through JoSAA, and vacant seats later through CSAB.'],
  ['Private colleges in Karnataka', 'Take COMEDK UGET. Many Karnataka private colleges fill their seats through COMEDK counselling.'],
  ['Private and deemed universities', 'Most run their own test: MET for Manipal, BITSAT for BITS and VITEEE for VIT.'],
  ['Diploma holders (lateral entry)', 'Direct Second Year admission in Maharashtra is on Diploma marks; there is no entrance test.'],
];

function hubPage(d) {
  const { exams, cycle, today } = d;
  const out = exams.filter((e) => e.announced), wait = exams.filter((e) => !e.announced);
  const upcoming = exams.flatMap((e) => e.dates).filter((r) => (r.end || r.start) >= today).sort((a, b) => a.start - b.start).slice(0, 8);
  const title = `Engineering Entrance Exams ${cycle}: Dates & Pattern`;
  const description = `Engineering entrance exams for ${cycle} admission: ${exams.slice(0, 5).map((e) => e.name).join(', ')} and more. Exam dates, pattern, sections and which colleges accept each score.`;
  const body = `<h1>Engineering Entrance <span>Exams ${cycle}</span></h1>
<p class="lead">The tests for B.E./B.Tech admission: the pattern, the sections, the dates for the ${cycle}–${String(cycle + 1).slice(2)} cycle and which colleges accept each score.</p>
<div class="pills"><a href="/exams/prep">Entrance prep →</a><a href="/calendar">Counselling calendar →</a><a href="/colleges/">Explore colleges →</a></div>
${out.length ? `<section class="sec" aria-labelledby="h-out"><div class="sec-h"><h2 id="h-out">Dates announced</h2><small>${cycle}–${String(cycle + 1).slice(2)} cycle</small></div><div class="grid3">${out.map((e) => card(e, cycle)).join('')}</div></section>` : ''}
${wait.length ? `<section class="sec" aria-labelledby="h-wait"><div class="sec-h"><h2 id="h-wait">Waiting on ${cycle} dates</h2><small>Expected months are based on past years</small></div><div class="grid3">${wait.map((e) => card(e, cycle)).join('')}</div></section>` : ''}
${upcoming.length ? `<section class="sec" aria-labelledby="h-next"><div class="sec-h"><h2 id="h-next">Coming up</h2><small>${upcoming.length === 1 ? 'Next date' : `Next ${upcoming.length} dates`} across all exams</small></div>${timeline(upcoming, null, true, exams)}</section>` : ''}
<section class="sec" aria-labelledby="h-guide"><div class="sec-h"><h2 id="h-guide">Which exam do you need?</h2></div><div class="guide">${GUIDE.map(([h, p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('')}</div></section>
<p class="note">Dates and patterns are updated by the College Simplified team as exam bodies announce them. Always confirm on the official website before you apply.</p>`;
  return shell({
    title, description, canonical: BASE + '/exams', body,
    crumbs: [['Home', BASE + '/'], ['Entrance Exams', BASE + '/exams']],
    jsonLd: [{ '@type': 'ItemList', name: `Engineering entrance exams ${cycle}`, itemListElement: exams.map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE}/exams/${e.slug}`, name: e.name })) }],
  });
}

function examPage(e, d) {
  const { cycle, today } = d;
  const canonical = `${BASE}/exams/${e.slug}`;
  const title = `${e.name} ${cycle}: Exam Dates, Pattern & Syllabus`;
  const description = (e.summary ? e.summary.split(/(?<=\.)\s/)[0] + ' ' : '') + `${e.name} ${cycle} dates, exam pattern, sections and accepting colleges.`;
  const facts = [['Mode', e.mode], ['Duration', e.duration], ['Questions', e.questions], ['Total marks', e.totalMarks], ['Negative marking', e.negative], ['Attempts', e.attempts]].filter(([, v]) => v);
  const weighted = e.sections.length && e.sections.every((s) => s.marks);
  const totalMarks = weighted ? e.sections.reduce((t, s) => t + s.marks, 0) : 0;
  const sectionTable = e.sections.length ? `${sectionBar(e, true)}<table><thead><tr><th scope="col">Section</th>${e.sections.some((s) => s.questions) ? '<th scope="col" class="n">Questions</th>' : ''}${weighted ? '<th scope="col" class="n">Marks</th><th scope="col" class="n">Share</th>' : ''}</tr></thead><tbody>${e.sections.map((s, i) => `<tr><td>${i < SEG.length ? `<span class="sw" style="background:${SEG[i]}"></span>` : ''}${esc(s.name)}</td>${e.sections.some((x) => x.questions) ? `<td class="n">${s.questions ?? '–'}</td>` : ''}${weighted ? `<td class="n">${s.marks}</td><td class="n">${Math.round((s.marks / totalMarks) * 100)}%</td>` : ''}</tr>`).join('')}</tbody></table>` : '';
  const links = [[e.officialUrl, `${e.name} official website`], [e.brochureUrl, 'Information brochure']].filter(([u]) => u);
  const body = `<h1>${esc(e.name)} <span>${cycle}</span></h1>
<p class="lead">${esc(e.fullName)}${e.body ? ` · Conducted by ${esc(e.body)}` : ''}</p>
<div class="pills">${statusChip(e, cycle).replace('class="chip', 'class="chip chip-lg')}</div>
<div class="layout">
<aside>
${facts.length ? `<div class="panel"><h2>Details</h2><dl class="facts">${facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>` : ''}
${e.acceptedBy.length ? `<div class="panel"><h2>Accepted by</h2><ul class="plain">${e.acceptedBy.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>${e.counselling.length ? `<div class="tags">${e.counselling.map((c) => `<span>${esc(c)}</span>`).join('')}</div>` : ''}</div>` : ''}
${links.length ? `<div class="panel"><h2>Official links</h2><div class="links">${links.map(([u, t]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}<span aria-hidden="true">↗</span></a>`).join('')}</div></div>` : ''}
</aside>
<div class="content">
${e.summary ? `<section><p>${esc(e.summary)}</p></section>` : ''}
${e.tools.length || e.prep.length ? `<section aria-labelledby="h-tools"><h2 id="h-tools">Prepare and plan</h2><div class="pills">${e.prep.map((p) => `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.label)} ↗</a>`).join('')}${e.tools.map((t) => `<a href="${esc(t.href)}">${esc(t.label)}</a>`).join('')}</div></section>` : ''}
${sectionTable ? `<section aria-labelledby="h-sec"><h2 id="h-sec">Sections</h2><div class="panel">${sectionTable}</div></section>` : ''}
<section aria-labelledby="h-dates"><h2 id="h-dates">${cycle}–${String(cycle + 1).slice(2)} dates</h2>${e.dates.length ? timeline(e.dates, today) + (e.dates.some((r) => !r.confirmed) ? '<p class="note">“Expected” rows are the usual months from past years, not announced dates.</p>' : '') : `<p class="empty">${esc(e.name)} ${cycle} dates are not out yet.${e.lastDates.length ? ' Last year’s dates are below.' : ''}</p>`}</section>
${e.lastDates.length ? `<section aria-labelledby="h-last"><h2 id="h-last">Last year’s dates (${cycle - 1}–${String(cycle).slice(2)})</h2><p class="note" style="margin:0 0 12px">A guide to the pattern, not this year’s schedule.</p>${timeline(e.lastDates, null)}</section>` : ''}
${e.eligibility ? `<section aria-labelledby="h-elig"><h2 id="h-elig">Eligibility</h2><div class="panel"><p>${esc(e.eligibility)}</p></div></section>` : ''}
${e.syllabus ? `<section aria-labelledby="h-syl"><h2 id="h-syl">Syllabus</h2><div class="panel"><p>${esc(e.syllabus)}</p></div></section>` : ''}
${e.notes.length ? `<section aria-labelledby="h-notes"><h2 id="h-notes">Notes</h2><div class="panel"><ul class="plain">${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div></section>` : ''}
<p class="note">Updated by the College Simplified team from official notices. Confirm dates on the official website before you apply. <a href="/exams">All entrance exams</a></p>
</div>
</div>`;
  return shell({ title, description, canonical, body, crumbs: [['Home', BASE + '/'], ['Entrance Exams', BASE + '/exams'], [e.name, canonical]] });
}

function prepPage(d) {
  const { exams, cycle } = d;
  const title = `Entrance Exam Prep ${cycle}: JEE, MHT-CET & More`;
  const description = `Prepare for engineering entrance exams in ${cycle}: section weightage, exam pattern and practice resources for ${exams.slice(0, 4).map((e) => e.name).join(', ')} and more.`;
  const body = `<h1>Entrance <span>Prep</span></h1>
<p class="lead">Where the marks are in each exam, and resources to practise with. Plan your study time by section weightage.</p>
<div class="pills"><a href="/exams">All entrance exams →</a><a href="https://youtube.com/@conceptsimplified" target="_blank" rel="noopener">Concept Simplified on YouTube ↗</a></div>
<section class="sec"><div class="grid3">${exams.map((e) => `<div class="panel prep-card"><div class="xc-top"><span class="mono" aria-hidden="true">${esc(initials(e.name))}</span></div><h2 style="font-size:1.1rem"><a href="/exams/${e.slug}" style="color:var(--ink);text-decoration:none">${esc(e.name)}</a></h2>
${sectionBar(e)}${e.sections.length ? `<p style="font-size:.85rem">${e.sections.map((s) => esc(s.name) + (s.marks ? ` <b>${s.marks}</b>` : '')).join(' · ')}</p>` : ''}
${[e.duration, e.negative && `Negative marking: ${e.negative}`].filter(Boolean).map((x) => `<p style="font-size:.85rem;color:var(--muted)">${esc(x)}</p>`).join('')}
${e.prep.length ? `<ul>${e.prep.map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.label)} ↗</a></li>`).join('')}</ul>` : ''}
<p style="margin-top:auto"><a href="/exams/${e.slug}">Pattern and dates →</a></p></div>`).join('')}</div></section>`;
  return shell({ title, description, canonical: BASE + '/exams/prep', body, crumbs: [['Home', BASE + '/'], ['Entrance Exams', BASE + '/exams'], ['Entrance Prep', BASE + '/exams/prep']] });
}

function notFound(d) {
  return shell({
    title: 'Exam not found', description: 'This exam page does not exist.', canonical: BASE + '/exams', robots: 'noindex, follow',
    crumbs: [['Home', BASE + '/'], ['Entrance Exams', BASE + '/exams'], ['Not found', BASE + '/exams']],
    body: `<h1>Exam <span>not found</span></h1><p class="lead">We don’t have a page for that exam. Pick one below.</p><div class="grid3">${d.exams.map((e) => card(e, d.cycle)).join('')}</div>`,
  });
}

/* ───────── Handler ───────── */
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
      exams: d.exams.map((e) => ({ slug: e.slug, name: e.name, fullName: e.fullName, acceptedBy: e.acceptedShort, tracks: e.tracks, status: e.status })),
    });
    return new Response(req.method === 'HEAD' ? null : body, { headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
  }

  let html, status = 200;
  if (p === '/exams') html = hubPage(d);
  else if (p === '/exams/prep') html = prepPage(d);
  else {
    const slug = p.slice('/exams/'.length).toLowerCase();
    const e = d.exams.find((x) => x.slug === slug);
    if (e && slug !== p.slice('/exams/'.length)) return new Response(null, { status: 301, headers: { Location: '/exams/' + slug } });
    if (e) html = examPage(e, d);
    else { html = notFound(d); status = 404; headers['Netlify-CDN-Cache-Control'] = 'public, s-maxage=60'; }
  }
  return new Response(req.method === 'HEAD' ? null : html, { status, headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } });
}
