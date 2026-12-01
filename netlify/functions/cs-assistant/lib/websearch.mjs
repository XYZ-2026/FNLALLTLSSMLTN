// Live web access for the counsellor: Google results (via Serper.dev) with a
// Brave Search fallback, plus a guarded page reader.
//
// Google's own Custom Search JSON API is closed to new customers and shuts down
// on 2027-01-01, so Google results come from Serper (SERPER_API_KEY).
// BRAVE_SEARCH_API_KEY is an optional independent fallback.

import dns from 'node:dns/promises';
import net from 'node:net';

const SEARCH_TIMEOUT = 6000;
const PAGE_TIMEOUT = 6000;
const MAX_PAGE_BYTES = 1_500_000;

export const searchConfigured = () => !!(process.env.GROQ_API_KEY || process.env.SERPER_API_KEY || process.env.BRAVE_SEARCH_API_KEY);

/* ───────── Groq: gpt-oss-120b with built-in browser search ─────────
 * The model searches, opens pages and writes a cited answer. Its citations are
 * cursor markers like 【3†L17-L22】, where 3 is the index of the page it
 * opened (executed_tools[3]); they are rewritten to markdown links here.
 * (Groq does not allow JSON mode together with tools.) */
const GROQ_MODEL = process.env.GROQ_SEARCH_MODEL || 'openai/gpt-oss-120b';
const GROQ_TIMEOUT = +(process.env.GROQ_SEARCH_TIMEOUT_MS || 18000);
const SEARCH_PAGE = /(^|\.)exa\.ai\/search|[?&]q=/i;

function pageUrl(output) {
  const m = String(output || '').match(/^L\d+:\s*URL:\s*(?:\n?L\d+:\s*)?(https?:\/\/\S+)/m);
  return m ? m[1] : null;
}
function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } }

// Answers are cached per warm instance: the free Groq tier allows ~8k tokens/min
// and one browsing answer can use 10k+, so repeat questions must not re-search.
const cache = new Map();
const CACHE_MS = 6 * 60 * 60 * 1000;
const cacheKey = (q) => String(q).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

async function groqResearch(question) {
  const key = cacheKey(question);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < CACHE_MS) return hit.v;
  const started = Date.now();
  for (let attempt = 0; ; attempt++) {
    try {
      const v = await groqOnce(question, GROQ_TIMEOUT - (Date.now() - started));
      cache.set(key, { t: Date.now(), v });
      if (cache.size > 300) cache.delete(cache.keys().next().value);
      return v;
    } catch (e) {
      // gpt-oss occasionally emits an unparsable tool call (400), and a short
      // rate-limit wait (429) is worth one retry if time allows.
      const wait = e.status === 429 ? (e.retryAfter ?? 99) * 1000 : e.status === 400 && /pars/i.test(e.message) ? 0 : null;
      if (attempt > 0 || wait == null || wait > 3000 || GROQ_TIMEOUT - (Date.now() - started) - wait < 6000) throw e;
      if (wait) await new Promise((r) => setTimeout(r, wait));
    }
  }
}

async function groqOnce(question, timeoutMs) {
  const res = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        {
          role: 'system',
          content: `You are a research assistant for Indian engineering admissions (MHT-CET, JoSAA, CSAB, COMEDK, DSE, Manipal). Today is ${new Date().toISOString().slice(0, 10)}. ` +
            'Use browser search to find the answer: one search, then open at most 2 pages, and stop as soon as you have the facts. Prefer official sources (mahacet.org / CET Cell, josaa.nic.in, csab.nic.in, comedk.org, manipal.edu, the college\'s own site) over aggregator sites, and open the most relevant page when snippets are not enough. ' +
            'Reply with a concise factual answer (max ~150 words, bullet points welcome) and cite every fact. Give exact figures, dates and the academic year they apply to. ' +
            'If sources disagree or the information may be outdated, say so. If you cannot find it, say that clearly instead of guessing.',
        },
        { role: 'user', content: String(question).slice(0, 500) },
      ],
      tools: [{ type: 'browser_search' }],
      tool_choice: 'required',
      reasoning_effort: 'low',
      temperature: 0.2,
      max_completion_tokens: 1800,
    }),
  }, timeoutMs);
  const j = await res.json().catch(() => ({}));
  if (!res.ok || j.error) {
    const err = new Error(`Groq ${res.status}: ${j.error?.message || 'request failed'}`);
    err.status = res.status;
    const ra = parseFloat(res.headers.get('retry-after') || (j.error?.message || '').match(/try again in ([\d.]+)s/)?.[1]);
    if (Number.isFinite(ra)) err.retryAfter = ra;
    throw err;
  }
  const msg = j.choices?.[0]?.message || {};
  const executed = msg.executed_tools || [];

  // Cursor → URL of the page it showed (search-result pages fall back to their top hit).
  const searchHits = [];
  for (const e of executed) for (const r of e.search_results?.results || []) if (r.url && !searchHits.some((h) => h.url === r.url)) searchHits.push({ title: r.title || hostOf(r.url), url: r.url, snippet: (r.content || '').slice(0, 300) });
  const cursorUrl = executed.map((e) => {
    const u = pageUrl(e.output);
    return u && !SEARCH_PAGE.test(u) ? u : null;
  });
  const titles = new Map(searchHits.map((h) => [h.url, h.title]));
  const cited = new Map();
  let text = String(msg.content || '').replace(/【(\d+)†[^】]*】/g, (m, n) => {
    const u = cursorUrl[+n];
    if (!u) return '';
    if (!cited.has(u)) cited.set(u, { title: titles.get(u) || hostOf(u), url: u });
    return ` ([${hostOf(u)}](${u}))`;
  });
  text = text.replace(/(\s\(\[[^\]]+\]\(([^)]+)\)\))(\s\(\[[^\]]+\]\(\2\)\))+/g, '$1').replace(/[ \t]+([.,;])/g, '$1').trim();
  if (!text) throw new Error('Groq returned no answer');
  return {
    engine: 'Web (Groq browser search)',
    answer: { text, url: null },
    results: [...cited.values(), ...searchHits.filter((h) => !cited.has(h.url))].slice(0, 6).map((r) => ({ title: r.title, url: r.url, snippet: r.snippet || '', date: null })),
    cited: [...cited.values()],
  };
}

async function fetchWithTimeout(url, opts, ms) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); } finally { clearTimeout(t); }
}

async function serper(q, num) {
  const res = await fetchWithTimeout('https://google.serper.dev/search', {
    method: 'POST',
    headers: { 'X-API-KEY': process.env.SERPER_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q, gl: 'in', hl: 'en', num }),
  }, SEARCH_TIMEOUT);
  if (!res.ok) throw new Error(`Serper HTTP ${res.status}`);
  const j = await res.json();
  const out = { engine: 'Google', answer: null, results: [] };
  if (j.answerBox) {
    const a = j.answerBox;
    out.answer = { text: [a.title, a.answer, a.snippet].filter(Boolean).join(' — '), url: a.link || null };
  } else if (j.knowledgeGraph?.description) {
    const k = j.knowledgeGraph;
    const attrs = Object.entries(k.attributes || {}).slice(0, 6).map(([key, v]) => `${key}: ${v}`).join('; ');
    out.answer = { text: `${k.title || ''}${k.type ? ' (' + k.type + ')' : ''}: ${k.description}${attrs ? ' | ' + attrs : ''}`, url: k.descriptionLink || k.website || null };
  }
  for (const r of j.organic || []) out.results.push({ title: r.title, url: r.link, snippet: r.snippet || '', date: r.date || null });
  for (const r of (j.peopleAlsoAsk || []).slice(0, 2)) if (r.link) out.results.push({ title: r.question, url: r.link, snippet: r.snippet || '', date: null });
  return out;
}

async function brave(q, num) {
  const u = new URL('https://api.search.brave.com/res/v1/web/search');
  u.searchParams.set('q', q);
  u.searchParams.set('count', String(num));
  u.searchParams.set('country', 'IN');
  const res = await fetchWithTimeout(u, {
    headers: { Accept: 'application/json', 'X-Subscription-Token': process.env.BRAVE_SEARCH_API_KEY },
  }, SEARCH_TIMEOUT);
  if (!res.ok) throw new Error(`Brave HTTP ${res.status}`);
  const j = await res.json();
  const strip = (s) => String(s || '').replace(/<[^>]+>/g, '');
  return {
    engine: 'Brave',
    answer: null,
    results: (j.web?.results || []).map((r) => ({ title: strip(r.title), url: r.url, snippet: strip(r.description), date: r.age || r.page_age || null })),
  };
}

/** Search the web. Returns { engine, answer, results[] } or throws if no provider works. */
export async function webSearch(query, { num = 6, site } = {}) {
  const q = (site ? `site:${site} ` : '') + String(query).slice(0, 300);
  const n = Math.min(Math.max(num | 0, 1), 10);
  const errors = [];
  if (process.env.GROQ_API_KEY) {
    try { return await groqResearch(site ? `${query} (search site:${site})` : query); } catch (e) { errors.push(e.message); }
  }
  if (process.env.SERPER_API_KEY) {
    try { return await serper(q, n); } catch (e) { errors.push(e.message); }
  }
  if (process.env.BRAVE_SEARCH_API_KEY) {
    try { return await brave(q, n); } catch (e) { errors.push(e.message); }
  }
  throw new Error(errors.length ? errors.join('; ') : 'Web search is not configured (set GROQ_API_KEY, SERPER_API_KEY or BRAVE_SEARCH_API_KEY).');
}

/* ───────── Page reader (SSRF-guarded) ───────── */
function privateAddress(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  if (v.startsWith('::ffff:')) return privateAddress(v.slice(7));
  return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80');
}
async function assertPublicUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Error('Invalid URL'); }
  if (!/^https?:$/.test(u.protocol)) throw new Error('Only http(s) URLs can be read');
  if (u.username || u.password) throw new Error('URLs with credentials are not allowed');
  if (u.port && !['80', '443'].includes(u.port)) throw new Error('Non-standard ports are not allowed');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (/^(localhost|.*\.local|.*\.internal|metadata\.google\.internal)$/i.test(host)) throw new Error('Host not allowed');
  const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  if (!addrs.length || addrs.some((a) => privateAddress(a.address))) throw new Error('Host not allowed');
  return u;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', rupee: '₹' };
function htmlToText(html) {
  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  let s = html
    .replace(/<(script|style|noscript|svg|template|iframe|header|footer|nav|form)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/(p|div|li|tr|h[1-6]|section|article|table|br)>|<br\s*\/?>/gi, '\n')
    .replace(/<t[dh][^>]*>/gi, ' | ')
    .replace(/<[^>]+>/g, ' ');
  const decode = (t) => t.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const c = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(c) ? String.fromCodePoint(c) : m; }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
  s = decode(s).replace(/[ \t\f\v]+/g, ' ').replace(/\s*\n\s*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  return { title: decode(title).trim(), text: s };
}

/** Fetch a public web page and return its readable text (first `maxChars`). */
export async function readPage(raw, { maxChars = 7000 } = {}) {
  let u = await assertPublicUrl(raw);
  let res;
  for (let hop = 0; hop < 4; hop++) {
    res = await fetchWithTimeout(u, {
      redirect: 'manual',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; CollegeSimplifiedCounsellor/1.0)', Accept: 'text/html,text/plain;q=0.9,*/*;q=0.5' },
    }, PAGE_TIMEOUT);
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      u = await assertPublicUrl(new URL(res.headers.get('location'), u).href);
      continue;
    }
    break;
  }
  if (!res.ok) throw new Error(`Page returned HTTP ${res.status}`);
  const type = res.headers.get('content-type') || '';
  if (!/text\/html|text\/plain|application\/xhtml/i.test(type)) throw new Error(`Unsupported content type (${type.split(';')[0] || 'unknown'}); only web pages can be read`);
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    chunks.push(value);
    if (size > MAX_PAGE_BYTES) { await reader.cancel(); break; }
  }
  const html = new TextDecoder().decode(Buffer.concat(chunks));
  const { title, text } = /html/i.test(type) ? htmlToText(html) : { title: '', text: html };
  return { url: u.href, title, text: text.slice(0, maxChars), truncated: text.length > maxChars };
}
