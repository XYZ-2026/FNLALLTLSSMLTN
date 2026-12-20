// Entrance exam data: read from a Google Sheet, with the CSVs in data/exams/ as the fallback.
//
// The sheet has two tabs with the same columns as data/exams/exams.csv and data/exams/dates.csv.
// Configure in Netlify → Site configuration → Environment variables:
//   EXAMS_SHEET_ID         the id in the sheet URL (docs.google.com/spreadsheets/d/<ID>/edit)
//   EXAMS_SHEET_EXAMS_GID  gid of the "exams" tab (the number after #gid= when that tab is open; default 0)
//   EXAMS_SHEET_DATES_GID  gid of the "dates" tab
// The sheet must be shared as "Anyone with the link: Viewer".
// Or, instead of the id and gids, give full CSV links (File → Share → Publish to web → CSV):
//   EXAMS_SHEET_EXAMS_CSV, EXAMS_SHEET_DATES_CSV

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const CYCLE = Number(process.env.EXAMS_CYCLE) || 2027;
const TTL_MS = 60_000; // re-read the sheet at most once a minute per warm instance
const FETCH_TIMEOUT_MS = 4000;

/* ───────── CSV ───────── */
export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function toObjects(text) {
  const rows = parseCsv(String(text).replace(/^﻿/, '')).filter((r) => r.some((c) => c.trim()));
  if (!rows.length) return [];
  const head = rows.shift().map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])));
}

/* ───────── Field helpers ───────── */
const list = (s) => String(s || '').split(/;|\n/).map((x) => x.trim()).filter(Boolean);
const yes = (s) => /^(y|yes|true|1|✓|confirmed)$/i.test(String(s || '').trim());
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Accepts 2027-02-16, 16/02/2027 or 16-02-2027 (day first, as Sheets shows dates in India), 16 Feb 2027 and Feb 2027.
export function parseDate(s) {
  s = String(s || '').trim();
  if (!s) return null;
  let m;
  const mk = (y, mo, d) => {
    const dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? dt : null;
  };
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return mk(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) return mk(+m[3], +m[2], +m[1]);
  if ((m = s.match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})$/i)) && MONTHS.includes(m[2].toLowerCase())) return mk(+m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]);
  if ((m = s.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/i)) && MONTHS.includes(m[1].toLowerCase())) return mk(+m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2]);
  if ((m = s.match(/^([a-z]{3})[a-z]*\.?\s+(\d{4})$/i)) && MONTHS.includes(m[1].toLowerCase())) return mk(+m[2], MONTHS.indexOf(m[1].toLowerCase()) + 1, 1);
  return null;
}

const safeUrl = (u) => (/^https?:\/\/[^\s"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '');
const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const RESERVED = new Set(['prep']); // /exams/prep is the prep page

function normaliseExam(r) {
  const slug = slugify(r.slug || r.name);
  if (!slug || RESERVED.has(slug) || !r.name) return null;
  if (r.show && !yes(r.show)) return null;
  const sections = list(r.sections).map((s) => {
    const [name, q, marks] = s.split('|').map((x) => x.trim());
    return { name, questions: Number(q) || null, marks: Number(marks) || null };
  }).filter((s) => s.name);
  const pairs = (s) => list(s).map((x) => { const i = x.indexOf('|'); return i < 0 ? [x.trim(), ''] : [x.slice(0, i).trim(), x.slice(i + 1).trim()]; });
  return {
    slug,
    name: r.name,
    fullName: r.full_name || '',
    level: /pg/i.test(r.level || '') ? (/ug/i.test(r.level) ? 'UG & PG' : 'PG') : 'UG', // UG, PG or UG & PG
    type: r.type || '', // National, State or University
    region: r.region || '',
    offer: r.offer || '',
    body: r.conducting_body || '',
    summary: r.summary || '',
    mode: r.mode || '',
    duration: r.duration || '',
    questions: r.questions || '',
    totalMarks: r.total_marks || '',
    negative: r.negative_marking || '',
    attempts: r.attempts || '',
    sections,
    syllabus: r.syllabus || '',
    eligibility: r.eligibility || '',
    acceptedBy: list(r.accepted_by),
    acceptedShort: r.accepted_by_short || '',
    counselling: list(r.counselling),
    tracks: list(r.tracks).map((t) => t.toLowerCase()),
    officialUrl: safeUrl(r.official_url),
    brochureUrl: safeUrl(r.brochure_url),
    prep: pairs(r.prep_links).map(([label, url]) => ({ label, url: safeUrl(url) })).filter((p) => p.label && p.url),
    // site tools only: a page name such as josaa_cutoff
    tools: pairs(r.tools).filter(([slug2, label]) => /^[a-z0-9_-]+$/i.test(slug2) && label).map(([slug2, label]) => ({ href: '/engineering/' + slug2, label })),
    notes: list(r.notes),
    order: Number(r.order) || 999,
  };
}

function normaliseDate(r) {
  const exam = slugify(r.exam);
  const start = parseDate(r.start);
  if (!exam || !start) return null;
  let end = parseDate(r.end);
  if (end && end < start) end = null;
  const kind = (r.kind || 'Other').trim();
  return {
    exam,
    cycle: Number(r.cycle) || start.getUTCFullYear(),
    kind,
    title: r.title || kind,
    start, end,
    confirmed: yes(r.confirmed),
    label: r.when || '', // shown instead of the computed date, e.g. "20–24 & 28 Jan 2027"
    open: yes(r.open), // applications open now, though the opening day is not known
    note: r.note || '',
    link: safeUrl(r.link),
  };
}

/* ───────── Sources ───────── */
const here = path.dirname(fileURLToPath(import.meta.url));
function readSeed(file) {
  const rel = path.join('data', 'exams', file);
  for (const root of [process.env.LAMBDA_TASK_ROOT, process.cwd(), path.resolve(here, '../../..'), path.resolve(here, '../../../..')].filter(Boolean)) {
    const p = path.join(root, rel);
    if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8');
  }
  return '';
}

function sheetUrl(tab) {
  const direct = process.env[`EXAMS_SHEET_${tab.toUpperCase()}_CSV`];
  if (direct) return direct;
  const id = (process.env.EXAMS_SHEET_ID || '').trim();
  if (!id) return null;
  const gid = process.env[`EXAMS_SHEET_${tab.toUpperCase()}_GID`] ?? (tab === 'exams' ? '0' : '');
  if (gid === '') return null;
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/export?format=csv&gid=${encodeURIComponent(gid)}`;
}

async function fetchCsv(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow', headers: { Accept: 'text/csv' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = await res.text();
    if (/^\s*<!doctype html|^\s*<html/i.test(text)) throw new Error('got a web page, not CSV (is the sheet shared as "Anyone with the link"?)');
    return text;
  } finally { clearTimeout(t); }
}

const cache = { exams: null, dates: null }; // { at, rows, source }

async function loadTab(tab, normalise) {
  const hit = cache[tab];
  if (hit && Date.now() - hit.at < TTL_MS) return hit;
  const url = sheetUrl(tab);
  if (url) {
    try {
      const rows = toObjects(await fetchCsv(url)).map(normalise).filter(Boolean);
      if (rows.length || tab === 'dates') {
        cache[tab] = { at: Date.now(), rows, source: 'sheet' };
        return cache[tab];
      }
      throw new Error('no usable rows');
    } catch (e) {
      console.error(`[exams] sheet tab "${tab}" not loaded: ${e.message}`);
      if (hit) { hit.at = Date.now() - TTL_MS + 15_000; return { ...hit, stale: true }; } // retry in 15 s
    }
  }
  const rows = toObjects(readSeed(tab + '.csv')).map(normalise).filter(Boolean);
  const entry = { at: Date.now(), rows, source: 'seed', degraded: !!url };
  if (!url) cache[tab] = entry;
  return entry;
}

/* ───────── Public ───────── */
const DAY = 86_400_000;
const todayUtc = () => { const n = new Date(Date.now() + 5.5 * 3600_000); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate())); }; // India date

export async function loadExams() {
  const [ex, dt] = await Promise.all([loadTab('exams', normaliseExam), loadTab('dates', normaliseDate)]);
  const seen = new Set();
  const exams = ex.rows.filter((e) => !seen.has(e.slug) && seen.add(e.slug)).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  const today = todayUtc();
  for (const e of exams) {
    const mine = dt.rows.filter((d) => d.exam === e.slug).sort((a, b) => a.start - b.start || (a.end || a.start) - (b.end || b.start));
    e.dates = mine.filter((d) => d.cycle === CYCLE);
    e.lastDates = mine.filter((d) => d.cycle === CYCLE - 1);
    e.announced = e.dates.some((d) => d.confirmed);
    e.status = e.announced ? 'announced' : 'waiting';
    // next thing on this exam's calendar (still running or upcoming)
    const reg = (d) => d.kind.toLowerCase() === 'registration';
    // a confirmed registration row with no end date stays open until a last date is added
    const live = (d) => (d.end || d.start) >= today || (reg(d) && d.confirmed && !d.end);
    e.next = e.dates.find(live) || null;
    e.nextExam = e.dates.find((d) => live(d) && d.kind.toLowerCase() === 'exam') || null;
    // applications open today: a confirmed window around today, or a registration / deadline row marked open
    e.applyOpen = e.dates.find((d) => live(d) && ((reg(d) && d.confirmed && d.start <= today) || (d.open && (reg(d) || d.kind.toLowerCase() === 'deadline')))) || null;
    e.applyNext = e.applyOpen ? null : e.dates.find((d) => reg(d) && d.confirmed && d.start > today) || null;
    // registration still to come but not announced (only used when nothing above applies)
    e.applyExpected = e.applyOpen || e.applyNext ? null : e.dates.find((d) => reg(d) && !d.confirmed && live(d)) || null;
    e.hasReg = e.dates.some((d) => reg(d) || d.kind.toLowerCase() === 'deadline');
  }
  return {
    exams,
    today,
    cycle: CYCLE,
    complete: !ex.degraded && !dt.degraded && !ex.stale && !dt.stale,
    source: ex.source === 'sheet' || dt.source === 'sheet' ? 'sheet' : 'seed',
  };
}

export { DAY, slugify };
