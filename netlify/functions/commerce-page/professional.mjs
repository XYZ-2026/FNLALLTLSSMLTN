// /commerce/professional-courses: CA, CS, CMA, CFA, ACCA, US CMA, US CPA, FRM, actuarial science,
// CFP and CIMA. Content is hand-written in data/commerce/professional.json.

import { esc, shell, fit, u, MON, BASE, proCard, plainList, linkList, sentences } from './render.mjs';
import { CRUMB, FILTER_JS } from './pages.mjs';

const HUB = u('/professional-courses');
const crumbs = [...CRUMB, ['Professional Courses', HUB]];
const reviewedText = (iso) => { const d = new Date(iso + 'T00:00:00Z'); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

// Exam-month chart: one row per level, a dot for each month it can be sat
function monthChart(list, { withCourse = true } = {}) {
  const rows = [];
  for (const p of list) {
    const levels = Object.entries(p.months || {});
    levels.forEach(([lvl, ms], i) => {
      const name = withCourse ? `<a href="${HUB}/${p.slug}" style="color:inherit;text-decoration:none">${esc(p.name)}</a><small>${esc(lvl)}</small>` : esc(lvl);
      rows.push(`<div class="mn">${name}</div>${MON.map((m, k) => `<div${ms.includes(k + 1) ? ` class="on s${i % 4}" title="${esc(`${p.name} ${lvl}: ${m}`)}"` : ''}><span class="sr">${ms.includes(k + 1) ? m : ''}</span></div>`).join('')}`);
    });
  }
  if (!rows.length) return '';
  return `<div style="overflow-x:auto"><div class="months"><div class="mh mn">${withCourse ? 'Course · level' : 'Level'}</div>${MON.map((m) => `<div class="mh">${m}</div>`).join('')}${rows.join('')}</div></div>`;
}

const RELATED = {
  ca: ['cma', 'acca', 'cs'], cs: ['ca', 'cma', 'cfp'], cma: ['ca', 'us-cma', 'cima'], cfa: ['frm', 'ca', 'cfp'], acca: ['ca', 'us-cpa', 'cima'],
  'us-cma': ['cma', 'cima', 'cfa'], 'us-cpa': ['acca', 'ca', 'us-cma'], frm: ['cfa', 'actuarial-science', 'ca'], 'actuarial-science': ['frm', 'cfa', 'ca'],
  cfp: ['cfa', 'ca', 'frm'], cima: ['us-cma', 'acca', 'cma'],
};

const HUB_FAQ = [
  ['Which professional courses can I start right after Class 12?', 'CA (Foundation), CS (CSEET), CMA India (Foundation), ACCA (with 65% in Maths or Accounts and in English), CIMA (Certificate level), CFP and actuarial science (through the ACET entrance) can all be started after Class 12. CFA, US CMA, US CPA and FRM are taken during or after graduation.'],
  ['CA or CFA: which is better?', 'They lead to different jobs. CA (ICAI) is India’s accounting, audit and tax qualification and the only one that lets you sign a statutory audit report in India. CFA is a global investment qualification for equity research, portfolio management and investment banking. Many students finish CA first and add CFA later; CFA Level I can be taken from the final two years of a degree.'],
  ['CA or ACCA?', 'Choose CA if you want to practise in India, sign audits or work in Indian tax. Choose ACCA if you plan to work abroad or in global finance and shared-service centres, where it is recognised in over 180 countries. ACCA gives up to 9 exemptions out of 13 exams to qualified CAs, so some students do both.'],
  ['Can I do a professional course alongside my degree?', 'Yes. CA, CS, CMA, ACCA and CFP are commonly studied alongside a B.Com, BAF, BMS or BBA. Plan your attempts around semester exams and check your college’s attendance rules.'],
  ['Which professional courses are valid abroad?', 'CFA, ACCA, CIMA, FRM, US CMA and US CPA are global qualifications. CA, CS and CMA India are Indian statutory qualifications; ICAI has agreements with some foreign accounting bodies, and many Indian CAs work in the Gulf, Singapore and the UK.'],
  ['Do I need a degree for CFA, US CMA, US CPA or FRM?', 'CFA needs you to be in the final two years of a bachelor’s degree, hold one, or have relevant work experience. US CMA needs a bachelor’s degree to be certified, though you can sit the exams first. US CPA needs college credits (usually 120 to sit and 150 to be licensed). FRM has no requirement to sit the exams, but certification needs two years of relevant work experience.'],
];

const GUIDE = [
  ['You want to sign audit reports or practise tax in India', 'ca', 'CA'],
  ['You like company law, compliance and board-level governance', 'cs', 'CS'],
  ['You like costing, budgeting and running the numbers inside a company', 'cma', 'CMA India, US CMA or CIMA'],
  ['You want equity research, portfolio management or investment banking', 'cfa', 'CFA'],
  ['You want an accounting career abroad or with a global firm', 'acca', 'ACCA or US CPA'],
  ['You want to manage risk at a bank or financial institution', 'frm', 'FRM'],
  ['You are strong in maths and statistics and like insurance and pensions', 'actuarial-science', 'Actuarial science'],
  ['You want to advise people on investments, insurance and retirement', 'cfp', 'CFP'],
];

export function proHub(d) {
  const { pro, proMeta } = d;
  const count = (t) => pro.filter((p) => p.tags.includes(t)).length;
  const tagged = (p) => proCard(p, ` data-item data-tags="${esc(p.tags.join(' '))}" data-search="${esc([p.name, p.fullName, p.body, p.bestFor, ...p.careers].join(' ').toLowerCase())}"`);
  const body = `<h1>Professional Courses <span>after Commerce</span></h1>
<p class="lead">CA, CS, CMA, CFA, ACCA and ${pro.length - 5} more: who runs each one, when you can start, the levels and papers, exam months, fees, duration and the careers they lead to.</p>
<div class="filters"><div class="tabs" role="group" aria-label="Show courses"><button type="button" data-tab="all" aria-pressed="true">All<span>${pro.length}</span></button><button type="button" data-tab="12th" aria-pressed="false">After Class 12<span>${count('12th')}</span></button><button type="button" data-tab="graduation" aria-pressed="false">During / after degree<span>${count('graduation')}</span></button><button type="button" data-tab="india" aria-pressed="false">Indian<span>${count('india')}</span></button><button type="button" data-tab="global" aria-pressed="false">Global<span>${count('global')}</span></button></div>
<input id="q" class="search" type="search" placeholder="Search courses or careers" aria-label="Search professional courses"></div>
<nav class="toc" aria-label="On this page"><a href="#h-compare">Compare side by side</a><a href="#h-months">Exam months</a><a href="#h-choose">How to choose</a><a href="#h-faq">FAQs</a></nav>
<section style="margin-top:18px"><div class="cards">${pro.map(tagged).join('')}</div><p id="none" class="empty" hidden>No courses match.</p></section>

<section class="sec" id="h-compare" aria-labelledby="h-compare-t"><div class="sec-h"><h2 id="h-compare-t">Compare side by side</h2><small>Scroll sideways on a phone</small></div>
<div class="compare-wrap"><table class="compare"><thead><tr><th scope="col">Course</th><th scope="col">Start after</th><th scope="col">Levels</th><th scope="col">Duration</th><th scope="col">Exam months</th><th scope="col">Fees (approx.)</th><th scope="col">Best for</th></tr></thead><tbody>
${pro.map((p) => `<tr><td><a href="${HUB}/${p.slug}">${esc(p.name)}</a><small>${esc(p.bodyShort)} · ${esc(p.scope)}</small></td><td>${esc(p.startAfter)}</td><td>${esc(p.levels)}<small>${esc(p.exams)}</small></td><td>${esc(p.duration)}</td><td>${esc(p.examMonths)}</td><td>${esc(p.fees)}</td><td>${esc(p.bestFor)}</td></tr>`).join('')}
</tbody></table></div></section>

<section class="sec" id="h-months" aria-labelledby="h-months-t"><div class="sec-h"><h2 id="h-months-t">When the exams are held</h2><small>Each dot is a month you can sit that level</small></div>
${monthChart(pro)}
<p class="note">${pro.filter((p) => !Object.keys(p.months || {}).length).map((p) => `${esc(p.name)}: ${esc(p.examMonths.toLowerCase())}.`).join(' ')} ACCA Applied Knowledge, CIMA objective tests and US CPA Core sections can also be booked on demand.</p></section>

<section class="sec" id="h-choose" aria-labelledby="h-choose-t"><div class="sec-h"><h2 id="h-choose-t">How to choose</h2></div>
<div class="guide">${GUIDE.map(([q, slug, a]) => `<div><h3>${esc(q)}</h3><p>Look at <a href="${HUB}/${slug}">${esc(a)}</a>.</p></div>`).join('')}</div>
<p class="callout">Not sure yet? CA, CS and CMA India all start with an entry-level exam after Class 12 that teaches accounting, law and economics basics, so you can try one and switch with little lost time.</p></section>

<section class="sec faq" id="h-faq" aria-labelledby="h-faq-t"><div class="sec-h"><h2 id="h-faq-t">Common questions</h2></div>${HUB_FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>
<p class="disclaimer">Compiled from each institute’s official website, last reviewed ${reviewedText(proMeta.reviewed)}. Fees are approximate and change every year: confirm on the official site before you pay.</p>`;
  return shell({
    title: 'Professional Courses after 12th Commerce: CA, CS, CMA, CFA 2027',
    description: `CA, CS, CMA, CFA, ACCA, US CMA, US CPA, FRM, actuarial science, CFP and CIMA compared: eligibility, levels, papers, exam months, fees, duration and careers.`,
    path: HUB, body, script: FILTER_JS, active: '/professional-courses', crumbs,
    jsonLd: [
      { '@type': 'ItemList', itemListElement: pro.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${BASE}${HUB}/${p.slug}`, name: `${p.name} (${p.fullName})` })) },
      { '@type': 'FAQPage', mainEntity: HUB_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  });
}

function stage(s) {
  const papers = s.groups
    ? s.groups.map((g) => `<p class="grp">${esc(g.name)}</p><ol>${g.papers.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`).join('')
    : s.papers ? `<ol>${s.papers.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '';
  const facts = [['Format', s.format], ['To pass', s.pass], ['Fees', s.fee], ['Exam months', s.months]].filter(([, v]) => v);
  return `<li class="step"><div class="step-card"><h3>${esc(s.name)}</h3>${s.when ? `<p class="when">${esc(s.when)}</p>` : ''}${s.text ? `<p>${esc(s.text)}</p>` : ''}${papers}${facts.length ? `<dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}</div></li>`;
}

export function proPage(p, d) {
  const { pro, proMeta } = d;
  const related = (RELATED[p.slug] || []).map((s) => pro.find((x) => x.slug === s)).filter(Boolean);
  const about = sentences(p.about);
  const toc = [['h-about', 'Overview'], ['h-entry', 'Eligibility'], ['h-stages', 'Levels & papers'], ['h-cost', 'Fees'], ['h-career', 'Careers'], ['h-faq', 'FAQs']];
  const facts = [['Run by', p.body], ['Recognised', p.scope === 'India' ? 'India' : 'Worldwide'], ['Levels', p.levels], ['Exams', p.exams], ['Best for', p.bestFor]];
  const chart = monthChart([p], { withCourse: false });
  const body = `<h1>${esc(p.name)} Course <span>2027</span></h1>
<p class="lead">${esc(p.fullName)} · run by ${esc(p.body)}</p>
<div class="strip s4">
<div><span class="l">Start after</span><b>${esc(p.startAfter)}</b></div>
<div><span class="l">Duration</span><b>${esc(p.duration)}</b></div>
<div><span class="l">Exam months</span><b>${esc(p.examMonths)}</b></div>
<div><span class="l">Fees</span><b>${esc(p.fees)}</b></div>
</div>
<nav class="toc" aria-label="On this page">${toc.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>
<div class="layout">
<div class="content">
<section id="h-about"><h2>What is ${esc(p.name)}?</h2><p class="summary">${esc(p.oneLiner)}</p>
<div class="panel" style="margin-top:14px">${about.length > 3 ? `<p>${esc(about.slice(0, 2).join(' '))}</p><p>${esc(about.slice(2).join(' '))}</p>` : `<p>${esc(p.about)}</p>`}</div>
<div class="panel" style="margin-top:12px"><dl class="kv"><dt>Who it suits</dt><dd>${esc(p.whoFor)}</dd><dt>How long it takes</dt><dd>${esc(p.duration)}. ${esc(p.durationNote)}</dd></dl></div></section>

<section id="h-entry" aria-labelledby="h-entry-t"><h2 id="h-entry-t">Eligibility &amp; ways in</h2><div class="routes">${p.entry.map((r) => `<div class="route"><h3>${esc(r.route)}</h3><p>${esc(r.text)}</p></div>`).join('')}</div></section>

<section id="h-stages" aria-labelledby="h-stages-t"><h2 id="h-stages-t">Levels, papers &amp; exam pattern</h2>
${chart ? `<div style="margin-bottom:18px">${chart}</div>` : ''}
<ol class="steps">${p.stages.map(stage).join('')}</ol></section>

<section id="h-cost" aria-labelledby="h-cost-t"><h2 id="h-cost-t">Fees</h2><div class="panel" style="padding:6px 18px"><table><tbody>${p.costs.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n" style="white-space:nowrap;font-weight:600">${esc(v)}</td></tr>`).join('')}</tbody></table></div>
<p class="note">Approximate, from the official fee pages. Fees change every year and some are charged in foreign currency, so confirm before you pay.</p></section>

<section id="h-career" aria-labelledby="h-career-t"><h2 id="h-career-t">Careers &amp; employers</h2><div class="panel"><dl class="kv"><dt>Roles</dt><dd><div class="tags" style="margin:0">${p.careers.map((c) => `<span>${esc(c)}</span>`).join('')}</div></dd><dt>Who hires</dt><dd><div class="tags" style="margin:0">${p.employers.map((c) => `<span>${esc(c)}</span>`).join('')}</div></dd><dt>Degrees it pairs with</dt><dd><div class="tags" style="margin:0">${p.pairsWith.map((c) => `<span>${esc(c)}</span>`).join('')}</div></dd></dl></div></section>

${p.goodToKnow.length ? `<section aria-labelledby="h-tips"><h2 id="h-tips">Good to know</h2><div class="panel">${plainList(p.goodToKnow.map(esc))}</div></section>` : ''}

<section id="h-faq" class="faq" aria-labelledby="h-faq-t"><h2 id="h-faq-t">${esc(p.name)} FAQs</h2>${p.faqs.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>
</div>
<aside>
<div class="panel"><h2>At a glance</h2><dl class="facts">${facts.map(([k, v]) => `<div class="wide"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>
${p.links.length ? `<div class="panel"><h2>Official links</h2>${linkList(p.links)}</div>` : ''}
<div class="panel"><h2>Compare with</h2><div class="links">${related.map((r) => `<a href="${HUB}/${r.slug}"><span>${esc(r.name)} <span class="muted" style="font-weight:500">· ${esc(r.bodyShort)}</span></span><span aria-hidden="true">→</span></a>`).join('')}<a href="${HUB}#h-compare"><span>All ${pro.length} courses side by side</span><span aria-hidden="true">→</span></a></div></div>
</aside>
</div>
${related.length ? `<section class="sec"><div class="sec-h"><h2>Similar courses</h2><a href="${HUB}">All professional courses →</a></div><div class="cards">${related.map((r) => proCard(r)).join('')}</div></section>` : ''}
<p class="disclaimer">Compiled from the ${esc(p.bodyShort)} website and official notices, last reviewed ${reviewedText(proMeta.reviewed)}. Exam schedules, papers and fees change, so check the official site before you register or pay.</p>`;
  return shell({
    title: fit(`${p.name} Course 2027: Eligibility, Exams, Fees & Duration`, `${p.name} 2027: Eligibility, Exams, Fees & Duration`, `${p.name} Course 2027: Eligibility, Fees & Duration`),
    description: `${p.name} (${p.fullName}) course details: eligibility, ${p.exams}, exam months, fees, duration and careers, with every level and paper explained.`,
    path: `${HUB}/${p.slug}`, body, active: '/professional-courses', crumbs: [...crumbs, [p.name, `${HUB}/${p.slug}`]],
    jsonLd: [
      { '@type': 'Course', name: `${p.name}: ${p.fullName}`, description: p.oneLiner, url: `${BASE}${HUB}/${p.slug}`, provider: { '@type': 'Organization', name: p.body, ...(p.links[0] ? { sameAs: p.links[0].url } : {}) } },
      { '@type': 'FAQPage', mainEntity: p.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  });
}
