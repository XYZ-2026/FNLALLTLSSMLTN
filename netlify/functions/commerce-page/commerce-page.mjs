// Commerce admissions under /commerce: entrance exams, colleges (top national and Mumbai), courses by stream,
// calendar, application forms and professional courses (CA, CS, CMA, CFA and more).
// Data: data/commerce/*.json, bundled through included_files in netlify.toml.

import { getData } from './data.mjs';
import { homePage, examsHub, examPage, prepPage, calendarPage, collegesHub, collegePage, streamsHub, streamPage, formsPage, notFoundPage } from './pages.mjs';
import { proHub, proPage } from './professional.mjs';

export const config = { path: ['/commerce', '/commerce/*', '/api/commerce-exams'] };

function route(p, d) {
  if (p === '/commerce') return homePage(d);
  const rest = p.slice('/commerce'.length);
  if (rest === '/exams') return examsHub(d);
  if (rest === '/exams/prep') return prepPage(d);
  if (rest === '/calendar') return calendarPage(d);
  if (rest === '/calendar/2026-27') return calendarPage(d, true);
  if (rest === '/colleges') return collegesHub(d);
  if (rest === '/streams') return streamsHub(d);
  if (rest === '/forms') return formsPage(d);
  if (rest === '/professional-courses') return proHub(d);
  const m = rest.match(/^\/(exams|colleges|streams|professional-courses)\/([a-z0-9-]+)$/);
  if (m) {
    const [, kind, slug] = m;
    if (kind === 'exams') { const e = d.exams.find((x) => x.slug === slug); if (e) return examPage(e, d); }
    if (kind === 'colleges') { const c = d.colleges.find((x) => x.slug === slug); if (c) return collegePage(c, d); }
    if (kind === 'streams') { const s = d.streams.find((x) => x.slug === slug); if (s) return streamPage(s, d); }
    if (kind === 'professional-courses') { const x = d.pro.find((y) => y.slug === slug); if (x) return proPage(x, d); }
  }
  return null;
}

// Entrance exams as JSON for the sign-up journey (onboarding.html); same shape as /api/exams.
// tracks are the stream slugs (commerce, law, arts, extra, science) whose programmes use the exam.
function examsJson(d) {
  return JSON.stringify({
    exams: d.exams.map((e) => ({
      slug: e.slug, name: e.name, fullName: e.fullName,
      acceptedBy: e.colleges.slice(0, 3).map((x) => (x.college && x.college.short) || x.name).join(', ') + (e.colleges.length > 3 ? ` and ${e.colleges.length - 3} more` : ''),
      tracks: d.streams.filter((s) => s.examList.some((x) => x.name === e.name)).map((s) => s.slug),
    })),
  });
}

export default async function handler(req) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  const url = new URL(req.url);
  // one address per page: no trailing slash, lower case
  const p = (url.pathname.replace(/\/+$/, '') || '/').toLowerCase();
  if (p !== url.pathname) return new Response(null, { status: 301, headers: { Location: p + url.search } });

  let d;
  try { d = getData(); } catch (e) {
    console.error('[commerce] load failed:', e);
    return new Response('Commerce data is unavailable right now. Please try again shortly.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '60' } });
  }
  const headers = { 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Type': 'text/html; charset=utf-8' };

  if (p === '/api/commerce-exams') return new Response(req.method === 'HEAD' ? null : examsJson(d), { headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });

  let html, status = 200;
  try {
    html = route(p, d);
    if (!html) { html = notFoundPage(d); status = 404; headers['Netlify-CDN-Cache-Control'] = 'public, s-maxage=60'; }
  } catch (e) {
    console.error('[commerce] render failed:', p, e);
    return new Response('This page could not be shown right now. Please try again shortly.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  return new Response(req.method === 'HEAD' ? null : html, { status, headers });
}
