// Commerce data: data/commerce/*.json (built from the workbook by data/commerce/build_data.py)
// plus two hand-written files: professional.json (CA, CS, CMA, CFA and the other professional
// courses) and national.json (CUET, IPMAT and the other top national and university exams).
// Works out what is open now and what comes next, once per India day per warm instance.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILES = ['exams', 'colleges', 'streams', 'programs', 'calendar', 'last_year', 'forms', 'meta', 'professional', 'national'];
const here = path.dirname(fileURLToPath(import.meta.url));

export const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const D = (s) => (s ? new Date(s + 'T00:00:00Z') : null);

function readJson(name) {
  const rel = path.join('data', 'commerce', name + '.json');
  for (const root of [process.env.LAMBDA_TASK_ROOT, process.cwd(), path.resolve(here, '../../..'), path.resolve(here, '../../../..')].filter(Boolean)) {
    const p = path.join(root, rel);
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  }
  throw new Error('Missing data file ' + rel);
}

// India date, at UTC midnight, so it compares cleanly with the data's dates
export function todayIST() {
  if (process.env.COMMERCE_TODAY) return D(process.env.COMMERCE_TODAY); // for testing: COMMERCE_TODAY=2027-03-01
  const n = new Date(Date.now() + 5.5 * 3600_000);
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}

export const isReg = (k) => /registration|application open/i.test(k);
export const isDeadline = (k) => /deadline/i.test(k);
export const isExam = (k) => /^exam date$/i.test(k);

/* ───────── Tidy text ─────────
   The workbook's notes mix student-facing facts with the researchers' own working notes
   ("the workbook says…", "Colleges!G2", "only the 2026-27 notices were opened"). Students only
   need the facts, so working notes are dropped here, sentence by sentence. */
const INTERNAL = /\bworkbook\b|\b(?:Colleges|Stream|Extra|programme|program|school)\s+sheets?\b|\bsheet\s+(?:row|header)\b|![A-Z]+\d|\bvariant_details\b|\bOCR\b|\bscanned\b|\bwere opened\b|\bwas seen\b|\bwere seen\b|\bplaceholder\b|\bconflict stays visible\b|\bthe cell\b|\bchecked 20\d\d-\d\d-\d\d\b|\bAs of 20\d\d-\d\d-\d\d\b|\brow \d+\b|\bConfirm which school\b|\bno stream-sheet\b|\bnot confirmed as held\b/i;
const SENT = /(?<=[.!?])\s+(?=["'(‘“]?[A-Z0-9₹])/;

export function tidy(text) {
  if (!text) return '';
  let s = String(text)
    .replace(/\s*\((?:[^()]*\b(?:workbook|see variant_details)\b[^()]*)\)/gi, '') // (workbook: 'MAH CET OR H-CET 2')
    .replace(/[;,]\s*(?:the\s+)?workbook\b[^.;\n]*/gi, '') // "…test; workbook label 'Written Test'"
    .replace(/,\s*(?:although|but|while|and)\s+the workbook\b[^.\n]*/gi, ''); // ", although the workbook and … give no date"
  const paras = s.split(/\n\s*\n/).map((p) => p.split('\n').map((line) => line.split(SENT).filter((x) => !INTERNAL.test(x)).join(' ').trim()).filter(Boolean).join('\n')).filter(Boolean);
  return paras.join('\n\n').replace(/[ \t]{2,}/g, ' ').trim();
}
const TIDY_KEYS = new Set(['notes', 'note', 'about', 'details', 'why', 'fullName', 'title', 'examNote']);
function tidyDeep(o) {
  if (Array.isArray(o)) return o.map(tidyDeep);
  if (o && typeof o === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(o)) out[k] = typeof v === 'string' && TIDY_KEYS.has(k) ? tidy(v) : tidyDeep(v);
    return out;
  }
  return o;
}

function prepDate(r) {
  return { ...r, start: D(r.start), end: D(r.end), confirmed: r.status === 'Confirmed' };
}

/* ───────── National exams ─────────
   data/commerce/national.json is written by hand (build_data.py never touches it): CUET UG, IPMAT,
   JIPMAT, the IIM undergraduate tests and the big private-university tests, with the institutes
   that use them. Merged here into the workbook's data, ahead of the Mumbai exams. */
const COMMERCE = 'Commerce, Management & Finance';
function mergeNational(r) {
  const n = r.national;
  const byStart = (a, b) => a.start.localeCompare(b.start) || String(a.end || a.start).localeCompare(String(b.end || b.start));
  const row = (e, cycle, status) => (x) => ({ cycle, exam: e.name, college: '', university: '', programs: '', note: '', source: '', ...x, ...(status ? { status } : {}) });
  const exams = n.exams.map((e, i) => ({
    status: e.dates.some((x) => x.status === 'Confirmed') ? 'Announced' : 'Unknown', order: i - n.exams.length,
    forms: [], links: [], skills: [], pattern: {}, ...e,
    dates: e.dates.map(row(e, '2027-28')).sort(byStart), lastDates: e.lastDates.map(row(e, '2026-27', 'Last Year')).sort(byStart),
  }));
  // an institute's dates are those of the exams it uses (CUET UG for Delhi University, IPMAT for IIM Indore)
  const examDates = (c, k) => exams.filter((e) => c.exams.includes(e.name)).flatMap((e) => e[k]).sort(byStart);
  const colleges = n.colleges.map((c) => ({
    parent: '', tags: [], aka: [], links: [], verified: n.reviewed, national: true, dates: examDates(c, 'dates'), lastDates: examDates(c, 'lastDates'), ...c,
    courses: c.courses.map((x) => ({ specialisation: '', route: 'Entrance Exam', details: '', study: [], careers: [], forms: [], ...x })),
  }));
  r.exams = [...exams, ...r.exams];
  r.colleges = [...r.colleges, ...colleges];
  r.calendar = [...r.calendar, ...exams.flatMap((e) => e.dates)];
  r.last_year = [...r.last_year, ...exams.flatMap((e) => e.lastDates)];

  // Application forms for the new exams, first in the "Entrance exam registration" group
  const usedBy = (name) => colleges.flatMap((c) => c.courses.filter((x) => x.exams.includes(name)).map((x) => `${x.code} at ${c.short || c.name}`));
  const forms = exams.flatMap((e) => e.forms.map((f) => ({ form: f.label, exam: e.name, college: '', university: e.body, scope: 'exam', programs: usedBy(e.name).join(', '), why: `Accepted by ${e.acceptedBy.join(', ')}.`, url: f.url })));
  r.forms = [...forms, ...r.forms];

  // Streams: the new institutes and exams, and where each programme is offered
  const add = (list, xs, first) => { const out = first ? [...xs, ...list] : [...list, ...xs]; return [...new Set(out)]; };
  r.streams = r.streams.map((s) => {
    const cs = colleges.filter((c) => c.courses.some((x) => (x.stream || COMMERCE) === s.key));
    const ex = exams.filter((e) => cs.some((c) => c.courses.some((x) => (x.stream || COMMERCE) === s.key && x.exams.includes(e.name)))).map((e) => e.name);
    let programs = s.programs.map((p) => {
      const m = n.programs.find((q) => q.code === p.code && (q.stream || COMMERCE) === s.key);
      return m ? { ...p, offeredAt: add(p.offeredAt, m.offeredAt), exams: add(p.exams, m.exams, true), routes: add(p.routes, ['Entrance Exam']) } : p;
    });
    const fresh = n.programs.filter((q) => q.name && (q.stream || COMMERCE) === s.key && !s.programs.some((p) => p.code === q.code));
    programs = [...fresh.map((q) => ({ study: [], careers: [], about: '', routes: ['Entrance Exam'], ...q })), ...programs];
    return { ...s, colleges: add(s.colleges, cs.map((c) => c.name)), exams: add(s.exams, ex, true), programs };
  });
  const fresh = n.programs.filter((q) => q.name && !r.programs.some((p) => p.code === q.code));
  r.programs = [...r.programs, ...fresh.map((q) => ({ code: q.code, name: q.name, level: q.level || '', family: '', streams: ['Commerce', 'Management & Finance'], colleges: q.offeredAt.length, topics: q.study || [], careers: q.careers || [], about: q.about || '' }))];
}

let raw = null, cache = null, builtFor = '';

function build(today) {
  if (!raw) {
    raw = Object.fromEntries(FILES.map((f) => [f, f === 'professional' || f === 'national' ? readJson(f) : tidyDeep(readJson(f))]));
    mergeNational(raw);
  }
  const exams = raw.exams.map((e) => ({ ...e, dates: e.dates.map(prepDate), lastDates: e.lastDates.map(prepDate) }));
  const colleges = raw.colleges.map((c) => ({ ...c, dates: c.dates.map(prepDate), lastDates: c.lastDates.map(prepDate) }));
  const calendar = raw.calendar.map(prepDate).sort((a, b) => a.start - b.start || (a.end || a.start) - (b.end || b.start));
  const lastYear = raw.last_year.map(prepDate).sort((a, b) => a.start - b.start);

  // name → record lookups (names in the workbook vary a little: "St. Xavier's College" vs "St. Xavier's College, Mumbai")
  const examBy = new Map();
  for (const e of exams) { examBy.set(e.name.toLowerCase(), e); examBy.set(e.slug, e); }
  const collegeBy = new Map();
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  for (const c of colleges) for (const n of [c.name, c.short, ...c.aka]) if (n) collegeBy.set(norm(n), c);
  const findExam = (n) => examBy.get(String(n || '').toLowerCase()) || examBy.get(slugify(n)) || null;
  const findCollege = (n) => {
    const k = norm(n);
    if (!k) return null;
    if (collegeBy.has(k)) return collegeBy.get(k);
    for (const c of colleges) if (norm(c.name).startsWith(k) || k.startsWith(norm(c.name))) return c;
    return null;
  };

  const live = (d) => (d.end || d.start) >= today || (isReg(d.kind) && d.confirmed && !d.end && d.start <= today);
  for (const e of exams) {
    e.announced = e.dates.some((d) => d.confirmed);
    e.next = e.dates.find(live) || null;
    e.nextExam = e.dates.find((d) => live(d) && isExam(d.kind)) || null;
    e.held = !e.nextExam && e.dates.some((d) => isExam(d.kind) && (d.end || d.start) < today);
    e.applyOpen = e.dates.find((d) => live(d) && isReg(d.kind) && d.confirmed && d.start <= today && d.end) || null;
    e.applyNext = e.applyOpen ? null : e.dates.find((d) => isReg(d.kind) && d.confirmed && d.start > today) || null;
    e.applyExpected = e.applyOpen || e.applyNext ? null : e.dates.find((d) => isReg(d.kind) && !d.confirmed && live(d)) || null;
    e.hasReg = e.dates.some((d) => isReg(d.kind) || isDeadline(d.kind));
    e.colleges = e.acceptedBy.map((n) => ({ name: n, college: findCollege(n) }));
  }
  for (const c of colleges) {
    c.examList = [...new Set([...c.exams, ...c.courses.flatMap((x) => x.exams)])].map((n) => findExam(n) || { name: n }).filter((x) => x.name);
    c.next = c.dates.find(live) || null;
    c.streams = [...new Set(c.courses.map((x) => x.stream).filter(Boolean))];
    c.children = colleges.filter((x) => x.parent === c.name);
  }
  // A university with no courses of its own (NMIMS) takes its schools' exams and streams
  for (const c of colleges) {
    if (c.courses.length || !c.children.length) continue;
    const seen = new Set();
    c.examList = c.children.flatMap((x) => x.examList).filter((x) => !seen.has(x.name) && seen.add(x.name));
    c.streams = [...new Set(c.children.flatMap((x) => x.streams))];
  }
  const streams = raw.streams.map((s) => ({ ...s, collegeList: s.colleges.map((n) => findCollege(n) || { name: n }), examList: s.exams.map((n) => findExam(n) || { name: n }) }));

  return { exams, colleges, streams, programs: raw.programs, calendar, lastYear, forms: raw.forms, meta: raw.meta, pro: raw.professional.courses, proMeta: raw.professional, today, findExam, findCollege, live };
}

export function getData() {
  const today = todayIST();
  const day = today.toISOString().slice(0, 10);
  if (!cache || builtFor !== day) { cache = build(today); builtFor = day; }
  return cache;
}
