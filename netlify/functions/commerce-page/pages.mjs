// The /commerce pages: hub, entrance exams, calendar, colleges, courses by stream and forms.
// Rendered on request from data/commerce/*.json. Professional courses live in professional.mjs.

import {
  esc, shell, fit, when, dmy, examDate, applyText, examCards, examCard, collegeCard, proCard, timeline, dateList, sectionBar, weights, SEG,
  linkList, linkPanel, plainList, icon, sentences, summarise, shortName, examLink, collegeLink, BASE, CYCLE, u,
} from './render.mjs';
import { slugify } from './data.mjs';

export const CRUMB = [['Home', '/'], ['Commerce', u()]];

// The top national and university tests (data/commerce/national.json, each with a group) come first
const NAMED = {
  top: ['National & IIM entrance exams', 'CUET UG, IPMAT, JIPMAT and the IIM undergraduate tests'],
  topuni: ['Top private university tests', 'Symbiosis, Christ, Ashoka, FLAME, Jain, MIT-WPU, Shiv Nadar and LPU'],
};
function groupOf(e) {
  if (NAMED[e.group]) return [e.group, ...NAMED[e.group]];
  const b = (e.body + ' ' + e.name).toLowerCase();
  if (/nmims/.test(b)) return ['nmims', 'NMIMS tests', 'NPAT and the other NMIMS entrance tests'];
  if (/maharashtra|cet cell|mah-/.test(b)) return ['state', 'Maharashtra State CETs', 'Run by the State CET Cell for colleges across Maharashtra'];
  if (/atlas|isdi|ugdx|nift/.test(b)) return ['private', 'Other private institutes', 'Atlas SkillTech, ISDI, uGDX and NIFT'];
  return ['college', 'Mumbai college tests', 'Entrance tests run by individual Mumbai colleges and universities'];
}
const GROUPS = ['top', 'topuni', 'nmims', 'college', 'state', 'private'];

// Search box + tab filter + "show past" switch, for any element marked data-item
export const FILTER_JS = `<script>
(function(){
  var q=document.getElementById('q'),tab='all',show=document.getElementById('past');
  function apply(){
    var t=(q&&q.value||'').trim().toLowerCase();
    document.querySelectorAll('[data-item]').forEach(function(el){
      var okTab=tab==='all'||(' '+(el.getAttribute('data-tags')||'')+' ').indexOf(' '+tab+' ')>-1;
      var okQ=!t||(el.getAttribute('data-search')||el.textContent.toLowerCase()).indexOf(t)>-1;
      var okPast=!show||show.checked||el.getAttribute('data-past')!=='1';
      el.hidden=!(okTab&&okQ&&okPast);
    });
    document.querySelectorAll('[data-group-box]').forEach(function(g){g.hidden=!g.querySelector('[data-item]:not([hidden])');});
    document.querySelectorAll('.tl').forEach(function(tl){
      if(!tl.querySelector('[data-item]'))return;
      var head=null,any=false,total=0;
      Array.prototype.forEach.call(tl.children,function(li){
        if(li.classList.contains('tl-month')){if(head)head.hidden=!any;head=li;any=false;}
        else if(li.hasAttribute('data-item')&&!li.hidden){any=true;total++;}
      });
      if(head)head.hidden=!any;
      tl.hidden=!total;
    });
    var n=document.querySelectorAll('[data-item]:not([hidden])').length,c=document.getElementById('count');
    if(c)c.textContent=n+(n===1?' result':' results');
    var e=document.getElementById('none');if(e)e.hidden=n>0;
  }
  document.querySelectorAll('[data-tab]').forEach(function(b){b.addEventListener('click',function(){
    tab=b.getAttribute('data-tab');
    document.querySelectorAll('[data-tab]').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});
    apply();
  });});
  if(q)q.addEventListener('input',apply);
  if(show)show.addEventListener('change',apply);
  apply();
})();
</script>`;

/* ───────── Hub ───────── */
export function homePage(d) {
  const { exams, colleges, streams, programs, calendar, pro, today, findExam, findCollege } = d;
  const open = exams.filter((e) => e.applyOpen);
  const top = exams.filter((e) => e.group === 'top').slice(0, 6);
  const nextUp = calendar.filter((r) => (r.end || r.start) >= today).slice(0, 6);
  const faqs = [
    ['Which entrance exams do I need for BMS, BBA or B.Com?', 'It depends on where you want to study. Delhi University and other central universities use CUET UG; IIM Indore and IIM Rohtak run IPMAT for their five-year IPM, and IIM Jammu and Bodh Gaya use JIPMAT; Symbiosis uses SET and Christ University its own test. In Mumbai, NMIMS uses NPAT; state-quota BMS and BBA seats use the MAH BBA/BMS CET; St. Xavier’s uses XET; Jai Hind uses JHC-CEE; HR and KC colleges use H-CET 2. Most aided B.Com seats are on Class 12 merit with no entrance test. Each exam page lists the colleges that accept it.'],
    ['When do commerce admissions open for 2027?', 'Ashoka, FLAME and Christ already run admission rounds from November 2026, and NMIMS NPAT registration opened on 30 November 2026. CUET UG and IPMAT registration is expected from January to March 2027. Most Mumbai college entrance tests and the MAH BBA/BMS CET open between January and March 2027, and Mumbai University pre-admission registration follows the Class 12 results. The calendar lists every date in order.'],
    ['Which professional courses can I do after 12th commerce?', 'CA (ICAI), CS (ICSI), CMA (ICMAI), ACCA, CFP, CIMA and actuarial science (through ACET) can all be started right after Class 12. CFA, US CMA, US CPA and FRM are taken during or after graduation.'],
    ['Can I do CA or CS along with a B.Com or BMS?', 'Yes. Many students study for CA, CS or CMA alongside a B.Com, BAF or BMS. Check your college’s attendance rules and plan your exam attempts around semester exams.'],
  ];
  const body = `<section class="hero"><span class="badge">Admissions ${CYCLE}</span>
<h1>Commerce Admissions <span>2027</span></h1>
<p>Entrance exams from CUET UG and IPMAT to NPAT, top institutes across India and Mumbai colleges, application forms and every date for BMS, BBA, B.Com, IPM, BAF, BMM, law and design, plus a complete guide to CA, CS, CMA, CFA and other professional courses.</p>
<div class="cta"><a class="btn btn-p" href="${u('/calendar')}">See what’s due next →</a><a class="btn" href="${u('/exams')}">Entrance exams</a><a class="btn" href="${u('/professional-courses')}">CA, CS, CMA, CFA</a></div></section>
<div class="stats"><a href="${u('/exams')}"><b>${exams.length}</b><span>Entrance exams</span></a><a href="${u('/professional-courses')}"><b>${pro.length}</b><span>Professional courses</span></a><a href="${u('/colleges')}"><b>${colleges.length}</b><span>Colleges &amp; schools</span></a><a href="${u('/streams')}"><b>${programs.length}</b><span>Degree programmes</span></a><a href="${u('/calendar')}"><b>${calendar.length}</b><span>Dates for ${CYCLE}</span></a></div>
<section class="sec" aria-labelledby="h-paths"><div class="sec-h"><h2 id="h-paths">Where are you headed?</h2></div>
<div class="paths">
<a class="path" href="${u('/exams')}"><span class="ic">${icon('college')}</span><h3>A degree after Class 12</h3><p>Entrance tests, colleges and dates for undergraduate admission, from CUET and IPMAT to Mumbai colleges.</p><span class="chips"><span>BMS</span><span>BBA</span><span>B.Com</span><span>IPM</span><span>BAF</span><span>BMM</span><span>Law</span><span>Design</span></span><span class="go">Find your entrance exam →</span></a>
<a class="path" href="${u('/professional-courses')}"><span class="ic">${icon('award')}</span><h3>A professional qualification</h3><p>Levels, papers, exam months, fees and duration, compared side by side.</p><span class="chips">${pro.slice(0, 8).map((p) => `<span>${esc(p.name)}</span>`).join('')}</span><span class="go">Compare professional courses →</span></a>
</div></section>
${top.length ? `<section class="sec" aria-labelledby="h-top"><div class="sec-h"><h2 id="h-top">Top entrance exams</h2><a href="${u('/exams')}">All ${exams.length} exams →</a></div>${examCards(top)}</section>` : ''}
${open.length ? `<section class="sec" aria-labelledby="h-open"><div class="sec-h"><h2 id="h-open">Applications open now</h2><a href="${u('/exams')}">All exams →</a></div>${examCards(open)}</section>` : ''}
<section class="sec" aria-labelledby="h-next"><div class="sec-h"><h2 id="h-next">Coming up</h2><a href="${u('/calendar')}">Full calendar →</a></div>${timeline(nextUp, { today: null, findExam, findCollege, showWho: true })}</section>
<section class="sec" aria-labelledby="h-pro"><div class="sec-h"><h2 id="h-pro">Professional courses</h2><a href="${u('/professional-courses')}">Compare all ${pro.length} →</a></div><div class="cards">${pro.slice(0, 6).map((p) => proCard(p)).join('')}</div></section>
<section class="sec" aria-labelledby="h-streams"><div class="sec-h"><h2 id="h-streams">Courses by stream</h2><small>Programmes, colleges and exams for each</small></div>
<div class="choice">${streams.map((s) => `<a class="choice-card" href="${u('/streams/' + s.slug)}"><span class="ic">${icon(s.slug)}</span><h3>${esc(s.name)}</h3><p>${esc(s.oneLiner)}</p><span class="meta-line">${s.programs.length} programmes · ${s.collegeList.length} colleges · ${s.examList.length} exams</span></a>`).join('')}</div></section>
<section class="sec faq" aria-labelledby="h-faq"><div class="sec-h"><h2 id="h-faq">Common questions</h2></div>${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;
  return shell({
    title: `Commerce Admissions ${CYCLE}: BMS, BBA, B.Com, CA & CFA`,
    description: `Commerce admissions ${CYCLE}: CUET UG, IPMAT, NPAT, MAH BBA/BMS CET and ${exams.length - 4} more entrance exams, ${colleges.length} colleges, every admission date, and CA, CS, CMA, CFA and ACCA explained.`,
    path: u(), body, active: '', crumbs: CRUMB,
    jsonLd: [{ '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  });
}

/* ───────── Entrance exams ───────── */
export function examsHub(d) {
  const { exams } = d;
  const groups = GROUPS.map((g) => [g, exams.filter((e) => groupOf(e)[0] === g)]).filter(([, l]) => l.length);
  const open = exams.filter((e) => e.applyOpen).length, ann = exams.filter((e) => e.announced).length;
  const tagged = (e) => examCard(e, ` data-item data-tags="${[e.applyOpen ? 'open' : '', e.announced ? 'announced' : ''].join(' ')}" data-search="${esc([e.name, e.fullName, e.body, ...e.acceptedBy].join(' ').toLowerCase())}"`);
  const body = `<h1>Commerce Entrance Exams <span>${CYCLE}</span></h1>
<p class="lead">${exams.length} entrance tests for BMS, BBA, B.Com, IPM, law, design and science degrees: national tests such as CUET UG and IPMAT, the top private university tests, and the Mumbai college exams. Open an exam for its pattern, dates, eligibility, fees and the colleges that accept it.</p>
<div class="filters"><div class="tabs" role="group" aria-label="Show exams"><button type="button" data-tab="all" aria-pressed="true">All<span>${exams.length}</span></button><button type="button" data-tab="open" aria-pressed="false">Applications open<span>${open}</span></button><button type="button" data-tab="announced" aria-pressed="false">Dates announced<span>${ann}</span></button></div>
<input id="q" class="search" type="search" placeholder="Search exams or colleges" aria-label="Search exams or colleges"></div>
${groups.map(([g, l]) => { const [, h, sub] = groupOf(l[0]); return `<section class="sec" data-group-box aria-labelledby="h-${g}"><div class="sec-h"><h2 id="h-${g}">${h}</h2><small>${sub}</small></div><div class="cards">${l.map(tagged).join('')}</div></section>`; }).join('')}
<p id="none" class="empty" hidden style="margin-top:24px">No exams match. Try another search.</p>
<p class="note" style="margin-top:32px">Grey dates are expected from past years. Always confirm on the official website. <a href="${u('/calendar')}">Full calendar</a> · <a href="${u('/exams/prep')}">Exam patterns</a> · <a href="${u('/professional-courses')}">CA, CS, CMA and CFA</a></p>`;
  return shell({
    title: `Commerce Entrance Exams ${CYCLE}: CUET, IPMAT, NPAT & More`,
    description: `${exams.length} entrance exams for BMS, BBA, B.Com, law and design admission in ${CYCLE}: ${exams.slice(0, 5).map((e) => e.name).join(', ')} and more. Dates, application windows, pattern and accepting colleges.`,
    path: u('/exams'), body, script: FILTER_JS, active: '/exams', crumbs: [...CRUMB, ['Entrance Exams', u('/exams')]],
    jsonLd: [{ '@type': 'ItemList', itemListElement: exams.map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE}${u('/exams/' + e.slug)}`, name: e.name })) }],
  });
}

function patternBlock(secs) {
  const w = weights(secs);
  const hasQ = secs.some((s) => s.questions), hasM = secs.some((s) => s.marks), hasW = secs.some((s) => s.weight);
  return `${w ? sectionBar(secs, true) : ''}<table><thead><tr><th scope="col">Section</th>${hasQ ? '<th scope="col" class="n">Questions</th>' : ''}${hasM ? '<th scope="col" class="n">Marks</th>' : ''}${hasW ? '<th scope="col" class="n">Weight</th>' : ''}</tr></thead><tbody>${secs.map((s, i) => `<tr><td><span style="display:inline-flex;align-items:baseline">${w && i < SEG.length ? `<span class="sw" style="background:${SEG[i]}"></span>` : ''}<span>${esc(s.section)}</span></span>${s.topics.length ? `<small>${esc(s.topics.join(' · '))}</small>` : ''}</td>${hasQ ? `<td class="n">${s.questions ?? '–'}</td>` : ''}${hasM ? `<td class="n">${s.marks ?? '–'}</td>` : ''}${hasW ? `<td class="n">${s.weight ? Math.round(s.weight * 100) + '%' : '–'}</td>` : ''}</tr>`).join('')}</tbody></table>`;
}

// Exam notes → labelled rows ("Used for: …", "Eligibility: …") and plain bullet points
const LABELS = { variants: 'Papers by programme', 'used for': 'Used for' };
function notesBlocks(notes) {
  const rows = [], bullets = [];
  for (const p of String(notes || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)) {
    const m = p.match(/^([A-Z][A-Za-z0-9 ,&/'()-]{1,38}):\s+([\s\S]+)$/);
    if (m && !/\d/.test(m[1].replace(/\([^)]*\)/g, ''))) { // "Pattern (2026)" is a label; "NIFTEE 2027" is not
      const label = LABELS[m[1].toLowerCase()] || m[1];
      const s = sentences(m[2]);
      rows.push([label, s.length > 2 ? plainList(s.map(esc)) : esc(m[2])]);
    } else {
      // a very short lead-in ("Two phases.") stays with the sentence after it
      const s = sentences(p);
      for (let i = 0; i < s.length; i++) bullets.push(s[i].length < 25 && i + 1 < s.length ? `${s[i]} ${s[++i]}` : s[i]);
    }
  }
  return { rows, bullets };
}

export function examPage(e, d) {
  const { exams, today } = d;
  const chips = [['Mode', e.mode && e.mode[0].toUpperCase() + e.mode.slice(1)], ['Duration', e.duration && `${e.duration} min`], ['Questions', e.questions], ['Marks', e.totalMarks], ['Negative marking', e.negative], ['Language', e.language]].filter(([, v]) => v);
  const variants = Object.entries(e.pattern);
  const nx = e.nextExam && !/exam$/i.test(e.nextExam.title) ? `<small>${esc(e.nextExam.title)}</small>` : '';
  const [g] = groupOf(e);
  const related = exams.filter((x) => x.slug !== e.slug && groupOf(x)[0] === g).slice(0, 3);
  const links = e.links.filter((l) => !e.forms.some((f) => f.url === l.url));
  const { rows, bullets } = notesBlocks(e.notes);
  const accepted = e.colleges.length === 1 ? esc(e.colleges[0].college ? shortName(e.colleges[0].college) : e.colleges[0].name) : `${e.colleges.length} colleges`;
  const toc = [['h-about', 'Overview', e.about], ['h-pat', 'Pattern', variants.length], ['h-dates', 'Dates', true], ['h-info', 'Eligibility & fees', rows.length || bullets.length]].filter(([, , v]) => v);
  const body = `<h1>${esc(e.name)} <span>2027</span></h1>
<p class="lead">${esc(e.fullName)}${e.body ? ` · Conducted by ${esc(e.body)}` : ''}</p>
<div class="strip">
<div><span class="l">Next exam</span>${examDate(e)}${nx}</div>
<div><span class="l">Applications</span>${applyText(e)}</div>
<div><span class="l">Accepted by</span><b>${e.colleges.length ? accepted : '–'}</b></div>
</div>
${chips.length ? `<div class="chips">${chips.map(([k, v]) => `<span><b>${esc(k)}</b>${esc(v)}</span>`).join('')}</div>` : ''}
<nav class="toc" aria-label="On this page">${toc.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>
<div class="layout">
<div class="content">
${e.about ? `<section id="h-about"><h2>Overview</h2><p class="summary">${esc(e.about)}</p>${e.skills.length ? `<div class="tags">${e.skills.map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : ''}</section>` : ''}
${variants.length ? `<section id="h-pat" aria-labelledby="h-pat-t"><h2 id="h-pat-t">Pattern &amp; syllabus</h2><div class="panel">${variants.map(([v, secs]) => `<div class="variant">${variants.length > 1 || v !== 'All' ? `<h3>${esc(v)}</h3>` : ''}${patternBlock(secs)}</div>`).join('')}</div></section>` : ''}
<section id="h-dates" aria-labelledby="h-dates-t"><h2 id="h-dates-t">${CYCLE} dates</h2>${e.dates.length ? dateList(e.dates, today) + (e.dates.some((r) => !r.confirmed) ? '<p class="note">Grey rows are expected from past years, not announced dates.</p>' : '') : `<p class="empty">${esc(e.name)} ${CYCLE} dates are not out yet.${e.lastDates.length ? ' Last year’s dates below show when things usually happen.' : ''}</p>`}
${e.lastDates.length ? `<details class="more"><summary>Last year’s dates (2026-27) · ${e.lastDates.length}</summary><p class="note" style="margin:0 0 10px">A guide to the pattern, not this year’s schedule.</p>${timeline(e.lastDates)}</details>` : ''}</section>
${rows.length || bullets.length ? `<section id="h-info" aria-labelledby="h-info-t"><h2 id="h-info-t">Eligibility, fees &amp; rules</h2><div class="panel">${rows.length ? `<dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}${bullets.length ? `${rows.length ? '<h3 style="font-size:.95rem;margin:16px 0 8px">Good to know</h3>' : ''}${plainList(bullets.slice(0, 6).map(esc))}${bullets.length > 6 ? `<details class="more more-plain"><summary>${bullets.length - 6} more points</summary>${plainList(bullets.slice(6).map(esc))}</details>` : ''}` : ''}</div></section>` : ''}
</div>
<aside>
${e.forms.length || links.length ? `<div class="panel"><h2>Apply &amp; official links</h2>${e.forms.length ? `<div class="apply">${e.forms.map((f, i) => `<a class="btn${i ? '' : ' btn-p'}" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.label)} ↗</a>`).join('')}</div>` : ''}${links.length ? `<div style="margin-top:${e.forms.length ? 12 : 0}px">${linkPanel(links, 4)}</div>` : ''}</div>` : ''}
${e.colleges.length ? `<div class="panel"><h2>Accepted by</h2>${plainList(e.colleges.map((c) => collegeLink(c.college, c.name)))}</div>` : ''}
</aside>
</div>
${related.length ? `<section class="sec"><div class="sec-h"><h2>Similar exams</h2><a href="${u('/exams')}">All entrance exams →</a></div>${examCards(related)}</section>` : ''}
<p class="note" style="margin-top:28px">Compiled from official notices. Confirm dates on the official website before you apply.</p>`;
  return shell({
    title: fit(`${e.name} 2027: Exam Dates, Pattern, Eligibility & Colleges`, `${e.name} 2027: Exam Dates, Pattern & Colleges`, `${e.name} 2027: Dates & Pattern`, `${e.name} 2027`),
    description: `${e.name} (${e.fullName}) ${CYCLE}: exam dates, application window, pattern, eligibility, fees and the colleges that accept it.`.slice(0, 300),
    path: u('/exams/' + e.slug), body, active: '/exams', crumbs: [...CRUMB, ['Entrance Exams', u('/exams')], [e.name, u('/exams/' + e.slug)]],
    jsonLd: e.nextExam && e.nextExam.confirmed ? [{ '@type': 'Event', name: `${e.name} 2027`, startDate: e.nextExam.start.toISOString().slice(0, 10), ...(e.nextExam.end ? { endDate: e.nextExam.end.toISOString().slice(0, 10) } : {}), eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: /online/i.test(e.mode) ? 'https://schema.org/OnlineEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode', organizer: { '@type': 'Organization', name: e.body }, location: /online/i.test(e.mode) ? { '@type': 'VirtualLocation', url: e.links[0]?.url || BASE + u() } : { '@type': 'Place', name: 'Test centres', address: { '@type': 'PostalAddress', addressCountry: 'IN' } } }] : [],
  });
}

export function prepPage(d) {
  const { exams } = d;
  const withPat = exams.filter((e) => Object.keys(e.pattern).length);
  const body = `<h1>Commerce Exam <span>Patterns</span></h1>
<p class="lead">Where the marks are in each paper. Plan your study time by section weightage, then open the exam for the full syllabus and dates.</p>
<p class="note" style="margin:-6px 0 0"><a href="${u('/exams')}">All commerce entrance exams →</a> · <a href="https://youtube.com/@conceptsimplified" target="_blank" rel="noopener">Concept Simplified on YouTube ↗</a></p>
<section class="sec"><div class="grid3">${withPat.map((e) => { const [v, secs] = Object.entries(e.pattern)[0]; const more = Object.keys(e.pattern).length - 1; return `<div class="panel prep-card"><h2 style="font-size:1.1rem"><a href="${u('/exams/' + e.slug)}" style="color:var(--ink);text-decoration:none">${esc(e.name)}</a>${v !== 'All' ? ` <span class="muted" style="font:500 .8rem Inter,sans-serif">${esc(v)}${more ? ` +${more} more` : ''}</span>` : ''}</h2>
${sectionBar(secs)}<p style="font-size:.85rem">${secs.map((s) => esc(s.section) + (s.marks ? ` <b>${s.marks}</b>` : s.weight ? ` <b>${Math.round(s.weight * 100)}%</b>` : s.questions ? ` <b>${s.questions}Q</b>` : '')).join(' · ')}</p>
${[e.duration && `${e.duration} minutes`, e.negative && `Negative marking: ${e.negative}`].filter(Boolean).map((x) => `<p style="font-size:.85rem;color:var(--muted)">${esc(x)}</p>`).join('')}
<p style="margin-top:auto"><a href="${u('/exams/' + e.slug)}">Pattern and dates →</a></p></div>`; }).join('')}</div></section>`;
  return shell({ title: `Commerce Entrance Exam Patterns ${CYCLE}: IPMAT, CUET & NPAT`, description: `Section weightage and pattern for ${withPat.slice(0, 5).map((e) => e.name).join(', ')} and other commerce entrance exams.`, path: u('/exams/prep'), body, active: '/exams', crumbs: [...CRUMB, ['Entrance Exams', u('/exams')], ['Exam Patterns', u('/exams/prep')]] });
}

/* ───────── Calendar ───────── */
export function calendarPage(d, last = false) {
  const { calendar, lastYear, today, findExam, findCollege } = d;
  const rows = last ? lastYear : calendar;
  const html = timeline(rows, { today: last ? null : today, findExam, findCollege, showWho: true, tag: true });
  const ahead = rows.filter((r) => (r.end || r.start) >= today).length;
  const body = `<h1>Commerce Admissions Calendar <span>${last ? '2026-27' : CYCLE}</span></h1>
<p class="lead">${last ? 'Last year’s dates, as a guide to when things usually happen.' : `Every exam, application, result and merit-list date for the ${CYCLE} intake, in order. ${ahead} dates are still to come.`} ${last ? `<a href="${u('/calendar')}">See ${CYCLE} dates →</a>` : `<a href="${u('/calendar/2026-27')}">See last year’s dates →</a>`}</p>
<div class="filters"><div class="tabs" role="group" aria-label="Show dates"><button type="button" data-tab="all" aria-pressed="true">All</button><button type="button" data-tab="apply" aria-pressed="false">Applications</button><button type="button" data-tab="exam" aria-pressed="false">Exams</button><button type="button" data-tab="result" aria-pressed="false">Results &amp; merit</button></div>
<input id="q" class="search" type="search" placeholder="Filter by exam, college or course" aria-label="Filter dates">
${last ? '' : '<label class="check"><input type="checkbox" id="past"> Show past dates</label>'}<span id="count" class="muted" style="font-size:.84rem"></span></div>
<section style="margin-top:16px">${html}<p id="none" class="empty" hidden>No dates match.</p></section>
<p class="note" style="margin-top:24px">Grey rows are tentative or expected from past years. Always confirm on the official website. Looking for CA, CS, CMA or CFA exam months? See <a href="${u('/professional-courses')}#h-months">professional course exam months</a>.</p>`;
  return shell({
    title: last ? 'Commerce Admissions Calendar 2026-27 (Last Year)' : `Commerce Admissions Calendar ${CYCLE}: Exam & Admission Dates`,
    description: last ? 'Last year’s commerce entrance exam and admission dates, as a guide to 2027.' : `All ${rows.length} entrance exam, application, result and merit list dates for commerce, management, law and design admission in ${CYCLE}.`,
    path: last ? u('/calendar/2026-27') : u('/calendar'), body, script: FILTER_JS, active: '/calendar', crumbs: [...CRUMB, ['Calendar', u('/calendar')], ...(last ? [['2026-27', u('/calendar/2026-27')]] : [])],
  });
}

/* ───────── Colleges ───────── */
export function collegesHub(d) {
  const { colleges, streams } = d;
  const national = colleges.filter((c) => c.national);
  const local = colleges.filter((c) => !c.national).sort((a, b) => b.courses.length - a.courses.length || a.name.localeCompare(b.name));
  const parts = [['h-india', 'Top institutes across India', 'IIMs, central universities and leading private universities', national], ['h-mumbai', 'Mumbai colleges & universities', 'Colleges, universities and NMIMS / Atlas schools in Mumbai', local]].filter(([, , , l]) => l.length);
  const tagged = (c) => collegeCard(c, ` data-item data-tags="${esc(c.streams.map(slugify).join(' '))} ${c.kind}" data-search="${esc([c.name, ...c.aka, ...c.examList.map((x) => x.name), ...c.streams].join(' ').toLowerCase())}"`);
  const body = `<h1>Commerce Colleges <span>${CYCLE}</span></h1>
<p class="lead">${national.length ? `${national.length} top institutes across India, from the IIMs and Delhi University to Symbiosis and Christ, and ` : ''}${local.length} Mumbai colleges, universities and NMIMS / Atlas schools: courses, how you get in, entrance exams and admission dates.</p>
<div class="filters"><div class="tabs" role="group" aria-label="Filter by stream"><button type="button" data-tab="all" aria-pressed="true">All</button>${streams.map((s) => `<button type="button" data-tab="${slugify(s.key)}" aria-pressed="false">${esc(s.short === 'Extra' ? 'Design & more' : s.short)}</button>`).join('')}</div>
<input id="q" class="search" type="search" placeholder="Search colleges, exams, courses" aria-label="Search colleges"><span id="count" class="muted" style="font-size:.84rem"></span></div>
${parts.map(([id, h, sub, l]) => `<section class="sec" data-group-box aria-labelledby="${id}"><div class="sec-h"><h2 id="${id}">${h}</h2><small>${sub}</small></div><div class="cards">${l.map(tagged).join('')}</div></section>`).join('')}
<p id="none" class="empty" hidden>No colleges match.</p>`;
  return shell({
    title: `Commerce Colleges ${CYCLE}: IIMs, DU, Mumbai Colleges & Exams`, description: `${colleges.length} colleges for BMS, BBA, B.Com, IPM, law and design: IIMs, Delhi University, Symbiosis, Christ and Mumbai colleges, with courses, entrance exams and admission dates.`,
    path: u('/colleges'), body, script: FILTER_JS, active: '/colleges', crumbs: [...CRUMB, ['Colleges', u('/colleges')]],
    jsonLd: [{ '@type': 'ItemList', itemListElement: colleges.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE}${u('/colleges/' + c.slug)}`, name: c.name })) }],
  });
}

function courseBlock(x, d) {
  const ex = x.exams.map((n) => d.findExam(n) || { name: n });
  const parts = [
    ['How you get in', `${esc(x.route)}${ex.length ? `: ${ex.map(examLink).join(', ')}` : ''}${x.examNote && x.examNote !== x.exams.join(', ') && x.examNote !== x.route ? ` <span class="muted">· ${esc(x.examNote)}</span>` : ''}`],
    ['Eligibility, fees & notes', x.details && esc(x.details)],
    ['What you study', x.study.length && esc(x.study.join(' · '))],
    ['Where it can lead', x.careers.length && esc(x.careers.join(' · '))],
    ['Forms', x.forms.length && x.forms.map((f) => `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.label)} ↗</a>`).join('<br>')],
  ].filter(([, v]) => v);
  const pill = ex.length ? ex.map((e) => e.name).join(', ') : x.route;
  return `<details class="course" data-item data-tags="${esc(slugify(x.stream || 'other'))}" data-search="${esc([x.code, x.program, x.specialisation, x.stream, ...x.exams].join(' ').toLowerCase())}"><summary><span><b>${esc(x.code)}${x.specialisation ? ` · ${esc(x.specialisation)}` : ''}</b><small>${esc(x.program)}</small></span><span class="pill${ex.length ? '' : ' merit'}">${esc(pill)}</span></summary><div class="course-body">${parts.map(([h, v]) => `<div><h4>${h}</h4><div>${v}</div></div>`).join('')}</div></details>`;
}

const STREAM_LABEL = (s) => (s === 'Extra' ? 'Design, Architecture & More' : s);
const AFFIL = { mu: 'University of Mumbai', hsncu: 'HSNC University', hbsu: 'Dr. Homi Bhabha State University', private: 'Private university' };
export function collegePage(c, d) {
  const { colleges, today } = d;
  const facts = [['Type', c.kind === 'university' ? 'University' : c.kind === 'school' ? 'School' : 'College'], ['Status', c.type && c.type[0].toUpperCase() + c.type.slice(1)], ['Affiliation', AFFIL[c.affiliation] || (c.affiliation && c.affiliation[0].toUpperCase() + c.affiliation.slice(1))], ['City', c.city], ['Part of', c.parent], ['Address', c.address], ['Also known as', c.aka.filter((a) => a !== c.short).join(', ')], ['Info verified', c.verified && dmy(new Date(c.verified + 'T00:00:00Z'))]].filter(([, v]) => v);
  const children = c.children;
  const parent = c.parent ? colleges.find((x) => x.name === c.parent) : null;
  const sameParent = c.parent ? colleges.filter((x) => x.parent === c.parent && x.slug !== c.slug).slice(0, 3) : [];
  const links = [...(c.website ? [{ label: 'Official website', url: c.website }] : []), ...c.links.filter((l) => l.url !== c.website)];
  const byStream = {};
  for (const x of c.courses) (byStream[x.stream || 'Other'] ||= []).push(x);
  const streamKeys = Object.keys(byStream);
  const many = c.courses.length > 8;
  const { lead, rest } = summarise(c.about, 2);
  const useShort = c.short && c.short.length < 22 && c.short !== c.name;
  const toc = [['h-about', 'About', c.about], ['h-schools', 'Schools', children.length], ['h-courses', 'Courses', c.courses.length], ['h-dates', 'Dates', true]].filter(([, , v]) => v);
  const body = `<h1>${esc(useShort ? c.short : c.name)}</h1>
<p class="lead">${esc([useShort && c.name, c.type || (c.kind === 'school' ? 'School' : c.kind === 'university' ? 'University' : 'College'), c.city].filter(Boolean).join(' · '))}${parent ? ` · part of ${collegeLink(parent, shortName(parent))}` : c.parent ? ` · part of ${esc(c.parent)}` : ''}</p>
<div class="strip">
<div><span class="l">Next date</span>${c.next ? `<b>${esc(when(c.next))}</b><small>${esc(c.next.title)}</small>` : '<span class="muted">None listed</span>'}</div>
<div><span class="l">Entrance exams</span>${c.examList.length ? `<b>${c.examList.map(examLink).join(', ')}</b>` : '<span class="muted">Merit based / none</span>'}</div>
<div><span class="l">Courses</span><b>${c.courses.length || (children.length ? `${children.length} schools` : '–')}</b>${c.streams.length ? `<small>${esc(c.streams.map(STREAM_LABEL).join(' · '))}</small>` : ''}</div>
</div>
<nav class="toc" aria-label="On this page">${toc.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>
<div class="layout">
<div class="content">
${c.about ? `<section id="h-about"><h2>About</h2><p class="summary">${esc(lead)}</p>${rest.length ? `<div class="panel" style="margin-top:14px"><h3 style="font-size:.95rem;margin-bottom:10px">Key points</h3>${plainList(rest.slice(0, 6).map(esc))}${rest.length > 6 ? `<details class="more more-plain"><summary>${rest.length - 6} more</summary>${plainList(rest.slice(6).map(esc))}</details>` : ''}</div>` : ''}</section>` : ''}
${children.length ? `<section id="h-schools"><h2>Schools (${children.length})</h2><div class="cards" style="grid-template-columns:repeat(2,minmax(0,1fr))">${children.map((x) => collegeCard(x)).join('')}</div></section>` : ''}
${c.courses.length ? `<section id="h-courses" aria-labelledby="h-courses-t"><div class="sec-h" style="margin-bottom:10px"><h2 id="h-courses-t">Courses (${c.courses.length})</h2>${many ? '<span id="count" class="muted" style="font-size:.84rem"></span>' : ''}</div>
${many ? `<div class="filters">${streamKeys.length > 1 ? `<div class="tabs" role="group" aria-label="Filter courses by stream"><button type="button" data-tab="all" aria-pressed="true">All</button>${streamKeys.map((s) => `<button type="button" data-tab="${esc(slugify(s))}" aria-pressed="false">${esc(STREAM_LABEL(s).split(/,|&/)[0].trim())}<span>${byStream[s].length}</span></button>`).join('')}</div>` : ''}<input id="q" class="search" type="search" placeholder="Search courses or exams" aria-label="Search courses"></div>` : ''}
<p class="note" style="margin:${many ? 6 : 0}px 0 10px">Tap a course for how to get in, eligibility, what you study and forms.</p>
${streamKeys.map((s) => `<div data-group-box>${streamKeys.length > 1 ? `<h3 class="group-h">${esc(STREAM_LABEL(s))}</h3>` : ''}${byStream[s].map((x) => courseBlock(x, d)).join('')}</div>`).join('')}
${many ? '<p id="none" class="empty" hidden>No courses match.</p>' : ''}</section>` : ''}
<section id="h-dates" aria-labelledby="h-dates-t"><h2 id="h-dates-t">${CYCLE} dates</h2>${c.dates.length ? dateList(c.dates, today, { findExam: d.findExam }) : `<p class="empty">No ${CYCLE} dates listed yet.${c.lastDates.length ? ' Last year’s dates show when things usually happen.' : ''}</p>`}
${c.lastDates.length ? `<details class="more"><summary>Last year’s dates (2026-27) · ${c.lastDates.length}</summary><p class="note" style="margin:0 0 10px">A guide to the pattern, not this year’s schedule.</p>${timeline(c.lastDates)}</details>` : ''}</section>
</div>
<aside>
<div class="panel"><h2>Details</h2><dl class="facts">${facts.map(([k, v]) => `<div${String(v).length > 18 ? ' class="wide"' : ''}><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>
${links.length ? `<div class="panel"><h2>Official links</h2>${linkPanel(links, 5)}</div>` : ''}
</aside>
</div>
${sameParent.length ? `<section class="sec"><div class="sec-h"><h2>Other schools of ${esc(parent ? shortName(parent) : c.parent)}</h2><a href="${u('/colleges')}">All colleges →</a></div><div class="cards">${sameParent.map((x) => collegeCard(x)).join('')}</div></section>` : ''}`;
  return shell({
    title: fit(`${shortName(c)} Admission ${CYCLE}: Courses, Entrance Exams & Dates`, `${shortName(c)} Admission ${CYCLE}: Courses, Exams & Dates`, `${shortName(c)} Admission ${CYCLE}: Courses & Dates`, `${shortName(c)} Admission ${CYCLE}`),
    description: `${c.name}: ${c.courses.length ? c.courses.length + ' courses, ' : ''}entrance exams${c.examList.length ? ' (' + c.examList.map((x) => x.name).join(', ') + ')' : ''}, eligibility, fees and ${CYCLE} admission dates.`.slice(0, 300),
    path: u('/colleges/' + c.slug), body, script: many ? FILTER_JS : '', active: '/colleges', crumbs: [...CRUMB, ['Colleges', u('/colleges')], [shortName(c), u('/colleges/' + c.slug)]],
    jsonLd: [{ '@type': 'CollegeOrUniversity', name: c.name, ...(c.aka.length ? { alternateName: c.aka } : {}), ...(c.website ? { url: c.website } : {}), ...(c.address ? { address: { '@type': 'PostalAddress', streetAddress: c.address, addressLocality: c.city, addressCountry: 'IN' } } : {}) }],
  });
}

/* ───────── Courses by stream ───────── */
export function streamsHub(d) {
  const { streams, programs } = d;
  const body = `<h1>Courses <span>by Stream</span></h1>
<p class="lead">${programs.length} degree programmes across ${streams.length} streams. Pick a stream to see every programme, where it is offered, how you get in and where it leads.</p>
<div class="choice" style="margin-top:20px">${streams.map((s) => `<a class="choice-card" href="${u('/streams/' + s.slug)}"><span class="ic">${icon(s.slug)}</span><h3>${esc(s.name)}</h3><p>${esc(s.oneLiner)} ${esc(s.forWho)}</p><span class="meta-line">${s.programs.length} programmes · ${s.collegeList.length} colleges · ${s.examList.length} exams</span></a>`).join('')}</div>
<section class="sec"><div class="sec-h"><h2>Planning a professional course too?</h2><a href="${u('/professional-courses')}">Compare all →</a></div><p class="lead" style="margin:0">CA, CS, CMA, ACCA and CFP can be started alongside a degree; CFA, US CMA, US CPA and FRM fit during or after graduation.</p></section>`;
  return shell({ title: `Commerce, Arts, Science, Law & Design Courses ${CYCLE}`, description: `${programs.length} degree programmes by stream: what you study, careers, colleges offering them and the entrance exams you need.`, path: u('/streams'), body, active: '/streams', crumbs: [...CRUMB, ['Courses', u('/streams')]] });
}

export function streamPage(s, d) {
  const prog = (p) => {
    const ex = p.exams.map((n) => d.findExam(n) || { name: n });
    const at = p.offeredAt.map((n) => d.findCollege(n) || null).map((c, i) => (c ? `<a href="${u('/colleges/' + c.slug)}">${esc(shortName(c))}</a>` : esc(p.offeredAt[i])));
    const summary = [ex.length ? ex.map((x) => x.name).join(', ') : (p.routes[0] || 'Merit'), at.length ? `${at.length} ${at.length === 1 ? 'college' : 'colleges'}` : ''].filter(Boolean).join(' · ');
    const detail = [
      p.about && `<p>${esc(p.about)}</p>`,
      at.length && `<div><h4>Offered at</h4><div>${at.join(', ')}</div></div>`,
      `<div><h4>Admission</h4><div>${esc(p.routes.join(', ') || '–')}${ex.length ? ` · ${ex.map(examLink).join(', ')}` : ''}</div></div>`,
      p.study.length && `<div><h4>You study</h4><div>${esc(p.study.join(' · '))}</div></div>`,
      p.careers.length && `<div><h4>Careers</h4><div>${esc(p.careers.join(' · '))}</div></div>`,
    ].filter(Boolean).join('');
    return `<button type="button" class="prog" data-item data-search="${esc([p.code, p.name, ...p.offeredAt, ...p.exams, ...p.study, ...p.careers].join(' ').toLowerCase())}">
<span class="code">${esc(p.code)} · ${esc(p.level)}</span>
<h3>${esc(p.name)}</h3>
<div class="prog-foot"><span>${esc(summary)}</span><span class="prog-arrow" aria-hidden="true">→</span></div>
<div class="prog-detail">${detail}</div>
</button>`;
  };
  const MODAL_JS = FILTER_JS + `<script>
(function(){
  var m=document.getElementById('progModal'),code=document.getElementById('pmCode'),title=document.getElementById('pmTitle'),body=document.getElementById('pmBody'),last=null;
  function close(){m.classList.remove('open');m.setAttribute('aria-hidden','true');if(last)last.focus();}
  document.querySelectorAll('button.prog').forEach(function(btn){
    btn.addEventListener('click',function(){
      last=btn;
      code.textContent=btn.querySelector('.code').textContent;
      title.textContent=btn.querySelector('h3').textContent;
      body.innerHTML=btn.querySelector('.prog-detail').innerHTML;
      m.classList.add('open');m.setAttribute('aria-hidden','false');
      m.querySelector('.prog-close').focus();
    });
  });
  m.addEventListener('click',function(e){if(e.target===m||e.target.hasAttribute('data-close'))close();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&m.classList.contains('open'))close();});
})();
</script>`;
  const exams = s.examList.filter((x) => x.slug);
  const pros = s.slug === 'commerce' ? d.pro.filter((p) => ['ca', 'cs', 'cma', 'cfa', 'acca', 'us-cma'].includes(p.slug)) : [];
  const body = `<h1>${esc(s.name)}</h1>
<p class="lead">${esc(s.about)}</p>
<div class="panel" style="margin-top:6px"><dl class="kv"><dt>Who it is for</dt><dd>${esc(s.forWho)}</dd>${s.careers.length ? `<dt>Typical careers</dt><dd><div class="tags" style="margin:0">${s.careers.map((c) => `<span>${esc(c)}</span>`).join('')}</div></dd>` : ''}</dl></div>
<section class="sec"><div class="sec-h"><h2>Programmes (${s.programs.length})</h2><input id="q" class="search" type="search" placeholder="Search programmes, colleges, careers" aria-label="Search programmes"></div><div class="cards">${s.programs.map(prog).join('')}</div><p id="none" class="empty" hidden>No programmes match.</p></section>
${pros.length ? `<section class="sec"><div class="sec-h"><h2>Professional courses to pair with these degrees</h2><a href="${u('/professional-courses')}">Compare all →</a></div><div class="cards">${pros.map((p) => proCard(p)).join('')}</div></section>` : ''}
${exams.length ? `<section class="sec"><div class="sec-h"><h2>Entrance exams</h2><a href="${u('/exams')}">All exams →</a></div>${examCards(exams)}</section>` : ''}
<section class="sec"><div class="sec-h"><h2>Colleges</h2><a href="${u('/colleges')}">All colleges →</a></div><div class="tags">${s.collegeList.map((c) => (c.slug ? `<a href="${u('/colleges/' + c.slug)}">${esc(c.name)}</a>` : `<span>${esc(c.name)}</span>`)).join('')}</div></section>
<div id="progModal" class="prog-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="pmTitle"><div class="prog-dialog"><button type="button" class="prog-close" data-close aria-label="Close">×</button><div id="pmCode" class="code"></div><h3 id="pmTitle"></h3><div id="pmBody" class="prog-dialog-body"></div></div></div>`;
  return shell({ title: fit(`${s.name} Courses ${CYCLE}: Programmes, Colleges & Exams`, `${s.name} Courses ${CYCLE}: Colleges & Exams`, `${s.name} Courses ${CYCLE}`), description: `${s.programs.length} ${s.name} programmes: ${s.programs.slice(0, 5).map((p) => p.code).join(', ')} and more, with colleges, entrance exams and careers.`, path: u('/streams/' + s.slug), body, script: MODAL_JS, active: '/streams', crumbs: [...CRUMB, ['Courses', u('/streams')], [s.name, u('/streams/' + s.slug)]] });
}

/* ───────── Forms ───────── */
export function formsPage(d) {
  const { forms, findExam, findCollege } = d;
  const SCOPES = [['university', 'University registration', 'Do these first: colleges will not process your application without them'], ['exam', 'Entrance exam registration', 'Register for each test you plan to take'], ['institution', 'College admission forms', 'Each college’s own application, after university registration'], ['program', 'Programme-specific forms', 'Extra forms for particular courses']];
  const known = new Set(SCOPES.map(([k]) => k));
  const groups = [...SCOPES, ...[...new Set(forms.map((f) => f.scope).filter((s) => !known.has(s)))].map((s) => [s, s[0].toUpperCase() + s.slice(1), ''])];
  const row = (f) => {
    const ex = f.exam && findExam(f.exam), co = f.college && findCollege(f.college);
    return `<tr data-item data-search="${esc([f.form, f.exam, f.college, f.university, f.programs].join(' ').toLowerCase())}"><td><b>${esc(f.form)}</b>${f.why ? `<small>${esc(f.why)}</small>` : ''}${f.programs ? `<small><b>For:</b> ${esc(f.programs)}</small>` : ''}</td><td>${[ex ? examLink(ex) : esc(f.exam), co ? collegeLink(co, shortName(co)) : esc(f.college || f.university)].filter(Boolean).join('<br>')}</td><td class="n"><a class="btn btn-sm" style="white-space:nowrap" href="${esc(f.url)}" target="_blank" rel="noopener">Open ↗</a></td></tr>`;
  };
  const body = `<h1>Application <span>Forms</span></h1>
<p class="lead">Every official application and registration form for ${CYCLE}, in the order you will need them. Links go to the official portals.</p>
<div class="filters"><input id="q" class="search" type="search" placeholder="Search forms, exams, colleges" aria-label="Search forms"><span id="count" class="muted" style="font-size:.84rem"></span></div>
${groups.map(([k, h, sub], i) => { const l = forms.filter((f) => f.scope === k); return l.length ? `<section class="sec" data-group-box><div class="sec-h"><h2>${i + 1}. ${esc(h)}</h2><small>${esc(sub)}</small></div><div class="panel" style="overflow-x:auto;padding:6px 14px"><table><thead><tr><th>Form</th><th>Exam / college</th><th class="n"><span class="muted" style="font-weight:600">Link</span></th></tr></thead><tbody>${l.map(row).join('')}</tbody></table></div></section>` : ''; }).join('')}
<p id="none" class="empty" hidden>No forms match.</p>`;
  return shell({ title: `Commerce Admission Application Forms ${CYCLE}: Official Links`, description: `${forms.length} official application and registration forms for CUET UG, IPMAT, NPAT, MAH CET, XET, Mumbai University and college admissions in ${CYCLE}.`, path: u('/forms'), body, script: FILTER_JS, active: '/forms', crumbs: [...CRUMB, ['Application Forms', u('/forms')]] });
}

export function notFoundPage(d) {
  return shell({ title: 'Page not found', description: 'This page does not exist.', path: u('/404'), robots: 'noindex, follow', crumbs: [...CRUMB, ['Not found', u()]], body: `<h1>Page <span>not found</span></h1><p class="lead">We don’t have that page. Try the <a href="${u()}">commerce hub</a>, the <a href="${u('/calendar')}">calendar</a> or an entrance exam below.</p>${examCards(d.exams.slice(0, 6))}` });
}
