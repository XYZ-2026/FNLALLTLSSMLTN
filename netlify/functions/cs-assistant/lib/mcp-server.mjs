// College Simplified counselling MCP server.
//
// Exposes the site's 2026 datasets (cutoffs, predictions, conversions, seats,
// placements, rankings) and live web search as MCP tools. The chatbot connects
// to it in-process; netlify/functions/mcp exposes the same server over
// Streamable HTTP for external MCP clients.
//
// Tool results carry UI extras in `_meta` (charts, site-tool links, web
// sources). Plain MCP clients just read the text content.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { EXAMS, HOME_UNIS, MHT_REGION_WORDS, STATES, parseBranches } from './parse.mjs';
import { retrieve, mhtConvert, jeeConvert, regionRankingBlock, SITE_TOOLS } from './retrieve.mjs';
import * as D from './data.mjs';
import { webSearch, readPage, searchConfigured } from './websearch.mjs';

const MAX_TEXT = 9000;

/* ───────── shared argument schemas ───────── */
const EXAM_IDS = ['MHTCET', 'MHT_AI', 'DSE', 'JOSAA', 'IIT', 'CSAB', 'COMEDK', 'MANIPAL'];
const exam = z.enum(EXAM_IDS).describe(
  'Counselling: MHTCET = Maharashtra state CAP (MHT-CET percentile/rank); MHT_AI = Maharashtra All-India quota seats (JEE Main); ' +
  'DSE = Maharashtra direct second year (diploma %); JOSAA = NIT/IIIT/GFTI (JEE Main rank); IIT = IITs (JEE Advanced rank); ' +
  'CSAB = CSAB special rounds; COMEDK = Karnataka COMEDK; MANIPAL = Manipal MET.');
const category = z.enum(['OPEN', 'OBC', 'SC', 'ST', 'EWS', 'SEBC', 'VJ', 'NT1', 'NT2', 'NT3', 'TFWS', 'KKR'])
  .describe('Reservation category. NT1/NT2/NT3 = NT-B/NT-C/NT-D, VJ = VJ/NT-A, KKR only for COMEDK.');
const student = {
  category: category.optional(),
  special_quota: z.enum(['PWD', 'DEF', 'MI']).optional().describe('PwD, Defence or Minority quota, only if the student said so.'),
  gender: z.enum(['M', 'F']).optional().describe('F makes ladies / female-only seats eligible.'),
  home_university: z.string().optional().describe('MHT-CET/DSE only: the student\'s home district, city or university, e.g. "Pune", "Nagpur", "Mumbai University".'),
  home_state: z.string().optional().describe('JoSAA/CSAB only: the student\'s domicile state, e.g. "Maharashtra".'),
  branches: z.array(z.string()).optional().describe('Branches of interest, e.g. ["CSE", "AI & DS", "ENTC"]. Omit for all branches.'),
  round: z.number().int().min(1).max(6).optional().describe('Specific counselling round. Omit to use all rounds / round 1 for predictions.'),
};

/* ───────── args → profile for retrieve() ───────── */
function homeUniFrom(text) {
  if (!text) return null;
  const t = String(text).toLowerCase();
  const exact = HOME_UNIS.find(([name]) => name.toLowerCase().includes(t) || t.includes(name.toLowerCase()));
  if (exact) return exact[0];
  const hit = HOME_UNIS.find(([, re]) => re.test(text));
  return hit ? hit[0] : null;
}
function stateFrom(text) {
  if (!text) return null;
  const t = String(text).trim().toLowerCase();
  const abbr = { up: 'Uttar Pradesh', mp: 'Madhya Pradesh', tn: 'Tamil Nadu', ap: 'Andhra Pradesh', wb: 'West Bengal', jk: 'Jammu and Kashmir', 'j&k': 'Jammu and Kashmir' };
  return abbr[t] || STATES.find((s) => s.toLowerCase() === t) || STATES.find((s) => t.includes(s.toLowerCase())) || (homeUniFrom(text) ? 'Maharashtra' : null);
}
function regionsFrom(list) {
  const text = (list || []).join(' ');
  return MHT_REGION_WORDS.filter(([, re]) => re.test(text)).map(([d]) => d);
}

function makeProfile(a, { lastMessage, intents }) {
  const notes = [];
  const branches = a.branches?.length ? parseBranches(a.branches.join(', ')) : [];
  if (a.branches?.length && !branches.length) notes.push(`Branch "${a.branches.join(', ')}" was not recognised, so all branches are shown.`);
  const homeUni = homeUniFrom(a.home_university);
  if (a.home_university && !homeUni) notes.push(`Home university "${a.home_university}" was not recognised; other-than-home-university seats are assumed.`);
  const state = stateFrom(a.home_state);
  const p = {
    exam: a.exam || null, examExplicit: !!a.exam,
    percentile: a.percentile ?? null, rank: a.rank ?? null, marks: a.marks ?? null, round: a.round ?? null,
    cat: a.category || null, special: a.special_quota || null, gender: a.gender || null,
    homeUni, state, regions: regionsFrom(a.regions), branches,
    intents, lastMessage,
  };
  return { p, notes };
}

/* ───────── result helpers ───────── */
const clip = (s) => (s.length > MAX_TEXT ? s.slice(0, MAX_TEXT) + '\n…(truncated)' : s);
function dataResult(ctx, notes = []) {
  const parts = [];
  if (ctx.exam) parts.push(`Source: College Simplified 2026 ${EXAMS[ctx.exam]} data.`);
  parts.push(...notes, ...ctx.blocks);
  if (ctx.missing?.length) parts.push(`Missing details that would sharpen this: ${ctx.missing.join(', ')}.`);
  if (ctx.tools?.length) parts.push('Site tools: ' + ctx.tools.map((t) => `[${t.label}](${t.href})`).join(' · '));
  return {
    content: [{ type: 'text', text: clip(parts.join('\n\n') || 'No matching rows in the 2026 data.') }],
    _meta: { charts: ctx.charts || [], links: ctx.tools || [], matched: ctx.matched || [] },
  };
}
const errorResult = (msg) => ({ content: [{ type: 'text', text: msg }], isError: true });

/* ───────── server ───────── */
export function createCounsellorServer() {
  const server = new McpServer(
    { name: 'college-simplified-counsellor', version: '1.0.0' },
    {
      instructions:
        'Indian engineering admission counselling tools. The data tools return the official 2026 closing cutoffs (MHT-CET CAP, DSE, JoSAA, CSAB, COMEDK, Manipal), ' +
        'seat matrix, placements and rankings that College Simplified publishes; use them for every cutoff, rank, percentile, seat or package figure. ' +
        'Use web_search / read_webpage for anything outside that data: schedules, notices, eligibility, documents, fees, campus details, news.',
    },
  );

  server.registerTool('get_college_cutoffs', {
    title: 'College cutoffs, seats, fees & placements',
    description:
      'Look up 2026 closing cutoffs (by round) for one or more named colleges, optionally filtered by branch and the student\'s category/gender/home university. ' +
      'Also returns seat matrix (include_seats), COMEDK fees (include_fees) and placement data when available. ' +
      'If the student gave a percentile or rank, each row gets a Safe/Likely/Reach chance. Use for "COEP CSE cutoff", "VJTI vs SPIT", "NIT Trichy closing rank", "seats in PICT IT".',
    inputSchema: {
      college: z.string().min(2).describe('College name(s) or common short names, e.g. "COEP", "VJTI and SPIT", "NIT Trichy", "RVCE".'),
      exam: exam.optional().describe('Omit to infer from the college name.'),
      percentile: z.number().min(0).max(100).optional(),
      rank: z.number().int().positive().optional(),
      include_seats: z.boolean().optional().describe('MHT-CET: also return the 2026 seat matrix.'),
      include_fees: z.boolean().optional().describe('COMEDK: also return fees.'),
      ...student,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => {
    const intents = ['cutoff', ...(a.include_seats ? ['seats'] : []), ...(a.include_fees ? ['fees'] : [])];
    const { p, notes } = makeProfile(a, { lastMessage: a.college, intents });
    const ctx = await retrieve(p);
    if (!ctx.matched?.length && ctx.exam) notes.push(`No college matching "${a.college}" was found in the ${EXAMS[ctx.exam]} 2026 data. Try another spelling or exam, or use web_search.`);
    return dataResult(ctx, notes);
  });

  server.registerTool('predict_colleges', {
    title: 'Predict colleges for a score',
    description:
      'Shortlist colleges and branches a student can get from their score, using 2026 closing cutoffs, labelled Safe / Likely / Reach. ' +
      'Needs a percentile, rank or marks. Category, gender and home university/state change eligibility, so pass them when known.',
    inputSchema: {
      exam,
      percentile: z.number().min(0).max(100).optional().describe('MHT-CET percentile, JEE Main percentile (MHT_AI) or diploma % (DSE).'),
      rank: z.number().int().positive().optional().describe('Merit rank: MHT-CET state rank, JEE Main CRL/category rank, JEE Advanced category rank, COMEDK or MET rank.'),
      marks: z.number().int().min(0).max(200).optional().describe('MHT-CET marks out of 200 (converted to an estimated percentile).'),
      regions: z.array(z.string()).optional().describe('MHT-CET: preferred regions/cities, e.g. ["Pune", "Mumbai"].'),
      institute_type: z.enum(['NIT', 'IIIT', 'GFTI']).optional().describe('JoSAA/CSAB: limit to one institute type.'),
      ...student,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => {
    if (a.percentile == null && a.rank == null && a.marks == null) return errorResult('predict_colleges needs a percentile, rank or marks. Ask the student for their score.');
    const lastMessage = `which ${a.institute_type || ''} colleges can I get`;
    const { p, notes } = makeProfile(a, { lastMessage, intents: ['predict'] });
    return dataResult(await retrieve(p), notes);
  });

  server.registerTool('convert_score', {
    title: 'Marks → percentile → rank',
    description: 'Convert MHT-CET marks to an estimated percentile and state rank, MHT-CET percentile to rank, or JEE Main percentile to CRL rank, using the site\'s 2026 tables.',
    inputSchema: {
      exam: z.enum(['MHTCET', 'JEE_MAIN']),
      marks: z.number().int().min(0).max(200).optional().describe('MHT-CET marks out of 200.'),
      percentile: z.number().min(0).max(100).optional(),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => {
    const p = { marks: a.marks ?? null, percentile: a.percentile ?? null };
    const blocks = a.exam === 'MHTCET' ? mhtConvert(p).blocks : jeeConvert(p);
    if (!blocks.length) return errorResult(a.exam === 'MHTCET' ? 'Give MHT-CET marks (0–200) or a percentile.' : 'Give a JEE Main percentile.');
    const links = a.exam === 'MHTCET' ? [{ label: 'Marks → Percentile', href: 'cet_marks.html' }, { label: 'Percentile → Rank', href: 'cet_rank.html' }] : [{ label: 'JEE Percentile → Rank', href: 'josaa_rank.html' }];
    return { content: [{ type: 'text', text: blocks.join('\n') }], _meta: { links } };
  });

  server.registerTool('college_rankings', {
    title: 'Rankings & placements',
    description:
      'College Simplified\'s rankings and placement data: Maharashtra colleges by region (Pune, Mumbai, Nagpur, Nashik, Chhatrapati Sambhajinagar, Amravati) or by average package, ' +
      'and national placement stats for IITs / NITs / IIITs / GFTIs.',
    inputSchema: {
      scope: z.enum(['maharashtra', 'national']),
      region: z.string().optional().describe('Maharashtra only: a region or city, e.g. "Pune".'),
      institute_type: z.enum(['IIT', 'NIT', 'IIIT', 'GFTI']).optional().describe('National only.'),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => {
    if (a.scope === 'maharashtra') {
      const ctx = { blocks: [], charts: [], tools: SITE_TOOLS.MHTCET.map(([label, href]) => ({ label, href })) };
      ctx.blocks.push(regionRankingBlock({ regions: regionsFrom(a.region ? [a.region] : []) }, ctx));
      return dataResult(ctx);
    }
    const rows = D.nationalPlacements().filter((n) => !a.institute_type || n.type === a.institute_type).slice(0, 25);
    const text = 'National placement data (College Simplified):\n| Institute | Type | Tier | Avg | Median | Highest | Placed |\n|---|---|---|---|---|---|---|\n' +
      rows.map((n) => `| ${n.college} | ${n.type} | ${n.tier || '–'} | ${n.avg} | ${n.median} | ${n.highest} | ${n.placed} |`).join('\n');
    return { content: [{ type: 'text', text: clip(text) }], _meta: { links: SITE_TOOLS.JOSAA.map(([label, href]) => ({ label, href })) } };
  });

  server.registerTool('web_search', {
    title: 'Web search',
    description:
      'Search the live web and get a researched, source-cited answer for current information that is NOT in the cutoff datasets: counselling schedules and dates, registration steps, notices, eligibility rules, ' +
      'documents, fee structures, hostel/campus details, accreditation, news. Prefer official sources (e.g. site "fe2026.mahacet.org", "josaa.nic.in", "comedk.org", a college\'s own site). ' +
      'Never use it to replace the 2026 cutoff data from the other tools.',
    inputSchema: {
      query: z.string().min(2).max(300).describe('Search query. Add the year (e.g. 2026) for time-sensitive topics.'),
      site: z.string().optional().describe('Optional domain to restrict to, e.g. "josaa.nic.in".'),
      num: z.number().int().min(1).max(10).optional().describe('Number of results (default 6).'),
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async (a) => {
    if (!searchConfigured()) return errorResult('Web search is not available right now. Answer from the site data and say live information could not be checked.');
    try {
      const r = await webSearch(a.query, { num: a.num || 6, site: a.site });
      const lines = [`${r.engine} results for "${a.query}"${a.site ? ' on ' + a.site : ''}:`];
      if (r.cited) {
        lines.push(`Researched answer (keep its markdown source links when you use these facts):\n${r.answer.text}`);
        const other = r.results.filter((x) => !r.cited.some((c) => c.url === x.url));
        if (other.length) lines.push('Other pages found:\n' + other.map((x) => `- ${x.title}: ${x.url}`).join('\n'));
      } else {
        if (r.answer) lines.push(`Featured answer: ${r.answer.text}${r.answer.url ? ' (' + r.answer.url + ')' : ''}`);
        r.results.forEach((x, i) => lines.push(`${i + 1}. ${x.title}${x.date ? ' [' + x.date + ']' : ''}\n   ${x.url}\n   ${x.snippet}`));
      }
      if (!r.results.length && !r.answer) lines.push('(no results)');
      const sources = [...(r.answer?.url ? [{ title: r.answer.text.slice(0, 80), url: r.answer.url }] : []), ...r.results.map((x) => ({ title: x.title, url: x.url }))];
      return { content: [{ type: 'text', text: clip(lines.join('\n')) }], _meta: { sources } };
    } catch (e) {
      console.error('[web_search]', e.message);
      return errorResult('Live web search is unavailable right now (busy or timed out). Do not call web_search again for this question: answer from the site data you have, say the live information could not be checked, and point to the official website.');
    }
  });

  server.registerTool('read_webpage', {
    title: 'Read a web page',
    description: 'Fetch a public web page (usually a web_search result) and return its readable text, to get details a snippet does not show. Web pages only, not PDFs.',
    inputSchema: { url: z.string().url() },
    annotations: { readOnlyHint: true, openWorldHint: true },
  }, async (a) => {
    try {
      const r = await readPage(a.url);
      return {
        content: [{ type: 'text', text: `Page: ${r.title || r.url}\nURL: ${r.url}\n\n${r.text}${r.truncated ? '\n…(truncated)' : ''}` }],
        _meta: { sources: [{ title: r.title || r.url, url: r.url }] },
      };
    } catch (e) {
      return errorResult(`Could not read ${a.url}: ${e.message}`);
    }
  });

  return server;
}
