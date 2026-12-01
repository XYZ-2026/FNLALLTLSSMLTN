// Tool-using counsellor: an OpenRouter chat model drives the College Simplified
// MCP server (connected in-process) until it can answer, and the final answer
// is streamed to the student.

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createCounsellorServer } from './mcp-server.mjs';
import { BASE, CHAT_MODELS, headers, modelOptions, firstTokenWindow } from './llm.mjs';

const MAX_ROUNDS = +(process.env.CS_AGENT_MAX_ROUNDS || 4);
const MAX_TOOL_CALLS = 6;
const TOOL_TIMEOUT = 9000;

/* ───────── MCP client (one per warm instance) ───────── */
let clientPromise = null;
async function connect() {
  const [clientT, serverT] = InMemoryTransport.createLinkedPair();
  const server = createCounsellorServer();
  await server.connect(serverT);
  const client = new Client({ name: 'cs-assistant', version: '1.0.0' });
  await client.connect(clientT);
  const { tools } = await client.listTools();
  return {
    client,
    tools: tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.inputSchema } })),
  };
}
export function getMcp() {
  if (!clientPromise) clientPromise = connect().catch((e) => { clientPromise = null; throw e; });
  return clientPromise;
}

const STATUS = {
  get_college_cutoffs: 'Checking 2026 cutoffs…',
  predict_colleges: 'Matching colleges to your score…',
  convert_score: 'Converting your score…',
  college_rankings: 'Looking up rankings & placements…',
  web_search: 'Searching the web…',
  read_webpage: 'Reading the source page…',
};

async function callTool(client, name, args, deadline) {
  // Groq browser search reads pages before answering, so web tools get longer.
  const cap = name === 'web_search' ? 19000 : name === 'read_webpage' ? 8000 : TOOL_TIMEOUT;
  // Leave ~5 s of the answer budget for the model to write the reply.
  const ms = Math.max(3000, Math.min(cap, deadline - Date.now() - 5000));
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await client.callTool({ name, arguments: args }, undefined, { signal: ctrl.signal, timeout: ms });
  } catch (e) {
    return { content: [{ type: 'text', text: `Tool ${name} failed: ${e.message}` }], isError: true };
  } finally { clearTimeout(t); }
}

/* ───────── one streamed model turn ───────── */
// Text is held back until it is clearly an answer (not a "let me check…"
// preamble before a tool call), then streamed live.
const HOLD_CHARS = 90;

async function streamTurn({ model, i, messages, tools, toolChoice, deadline, onText }) {
  const remaining = deadline - Date.now();
  const ctrl = new AbortController();
  let timer = setTimeout(() => ctrl.abort(new Error('first-token timeout')), Math.min(firstTokenWindow(model, i), remaining - 1500));
  let content = '', shown = 0, active = false, sawTool = false;
  const calls = [];
  let finish = null;
  const flush = (force) => {
    if (sawTool) return;
    if (shown === 0 && LOOKS_LIKE_TOOL.test(content)) return; // tool call written as text: never show it
    if (!force && shown === 0 && content.length < HOLD_CHARS) return;
    if (content.length > shown) { onText(content.slice(shown)); shown = content.length; }
  };
  try {
    const res = await fetch(BASE + '/chat/completions', {
      method: 'POST', headers: headers(), signal: ctrl.signal,
      body: JSON.stringify({
        model, messages, stream: true, temperature: 0.3,
        ...(tools ? { tools, tool_choice: toolChoice, parallel_tool_calls: true } : {}),
        ...modelOptions(model, 1400),
      }),
    });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status} ${(await res.text().catch(() => '')).slice(0, 160)}`);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (data === '[DONE]') continue;
        let j; try { j = JSON.parse(data); } catch { continue; }
        if (j.error) throw new Error(j.error.message || 'stream error');
        const ch = j.choices?.[0];
        if (!ch) continue;
        const d = ch.delta || {};
        if (d.content || d.tool_calls) {
          if (!active) {
            active = true;
            clearTimeout(timer);
            timer = setTimeout(() => ctrl.abort(new Error('answer time budget')), Math.max(3000, deadline - Date.now()));
          }
        }
        for (const tc of d.tool_calls || []) {
          sawTool = true;
          const k = tc.index ?? calls.length;
          calls[k] ||= { id: '', name: '', args: '' };
          if (tc.id) calls[k].id = tc.id;
          if (tc.function?.name) calls[k].name += tc.function.name;
          if (tc.function?.arguments) calls[k].args += tc.function.arguments;
        }
        if (d.content) { content += d.content; flush(false); }
        if (ch.finish_reason) finish = ch.finish_reason;
      }
    }
    clearTimeout(timer);
  } catch (e) {
    clearTimeout(timer);
    e.shown = shown;
    e.partial = content;
    throw e;
  }
  let toolCalls = calls.filter((c) => c && c.name).map((c, n) => ({ ...c, id: c.id || `call_${Date.now()}_${n}` }));
  if (!toolCalls.length && shown === 0 && LOOKS_LIKE_TOOL.test(content)) {
    toolCalls = parseTextToolCalls(content);
    if (!toolCalls.length) throw Object.assign(new Error('unparsable text tool call'), { shown: 0 });
    content = '';
  }
  if (!toolCalls.length) flush(true);
  return { content, toolCalls, finish, shown };
}

// Some models (e.g. Nemotron Ultra) occasionally write tool calls as text:
//   <tool_call><function=web_search><parameter=query>…</parameter></function></tool_call>
// or <tool_call>{"name": "...", "arguments": {...}}</tool_call>
const LOOKS_LIKE_TOOL = /^\s*<(tool_call|function[=>])/;
function parseTextToolCalls(text) {
  const out = [];
  const coerce = (v) => { const t = v.trim(); if (/^-?\d+(\.\d+)?$/.test(t)) return +t; if (/^(true|false)$/.test(t)) return t === 'true'; if (/^[[{]/.test(t)) { try { return JSON.parse(t); } catch { /* keep string */ } } return t; };
  for (const m of text.matchAll(/<function=([\w.-]+)>([\s\S]*?)<\/function>/g)) {
    const args = {};
    for (const p of m[2].matchAll(/<parameter=([\w.-]+)>([\s\S]*?)<\/parameter>/g)) args[p[1]] = coerce(p[2]);
    out.push({ name: m[1], args: JSON.stringify(args) });
  }
  if (!out.length) {
    for (const m of text.matchAll(/<tool_call>\s*(\{[\s\S]*?\})\s*<\/tool_call>/g)) {
      try { const j = JSON.parse(m[1]); if (j.name) out.push({ name: j.name, args: JSON.stringify(j.arguments || j.parameters || {}) }); } catch { /* skip */ }
    }
  }
  return out.map((c, n) => ({ ...c, id: `call_txt_${Date.now()}_${n}` }));
}

/**
 * Run the agent. `send(event, data)` streams SSE events.
 * Resolves { model, text, rounds, toolsUsed } or throws (with err.streamed = true
 * if any answer text already reached the student).
 */
export async function runAgent({ system, history, deadline, send }) {
  const { client, tools } = await getMcp();
  const messages = [{ role: 'system', content: system }, ...history];
  const charts = [], links = new Map(), sources = new Map();
  const toolsUsed = [];
  let text = '';
  let streamed = false;
  let modelIdx = 0;
  let totalCalls = 0;
  let webSearches = 0;

  const onText = (t) => { streamed = true; text += t; send('delta', { text: t }); };

  for (let round = 0; round < MAX_ROUNDS; round++) {
    // Last round, too little time left, or too many calls: answer with what we have.
    const mustAnswer = round === MAX_ROUNDS - 1 || deadline - Date.now() < 9000 || totalCalls >= MAX_TOOL_CALLS;
    let turn = null;
    const errors = [];
    for (let i = modelIdx; i < CHAT_MODELS.length; i++) {
      if (deadline - Date.now() < 2500) { errors.push('time budget'); break; }
      try {
        turn = await streamTurn({ model: CHAT_MODELS[i], i, messages, tools, toolChoice: mustAnswer ? 'none' : 'auto', deadline, onText });
        if (!turn.toolCalls.length && !turn.content.trim()) { errors.push(`${CHAT_MODELS[i]}: empty`); turn = null; continue; }
        // Final round must be prose; a model that still wants tools gets replaced.
        if (mustAnswer && turn.toolCalls.length && !turn.content.trim()) { errors.push(`${CHAT_MODELS[i]}: tool call on final round`); turn = null; continue; }
        modelIdx = i;
        break;
      } catch (e) {
        errors.push(`${CHAT_MODELS[i]}: ${e.message}`);
        if (e.shown > 0 || streamed) {
          // Part of the answer is already on screen: finish here.
          const err = new Error('stream interrupted'); err.streamed = true; err.text = text; err.details = errors; throw err;
        }
      }
    }
    if (!turn) { const err = new Error('All models failed'); err.streamed = streamed; err.details = errors; throw err; }

    if (!turn.toolCalls.length || mustAnswer) {
      if (!streamed && !turn.content.trim()) { const err = new Error('no final answer'); err.streamed = false; throw err; }
      if (!streamed) onText(turn.content);
      send('extras', finalExtras(text, charts, links, sources));
      return { model: CHAT_MODELS[modelIdx], text, rounds: round + 1, toolsUsed };
    }

    // Execute tool calls (in parallel) and feed results back.
    const calls = turn.toolCalls.slice(0, MAX_TOOL_CALLS - totalCalls);
    totalCalls += calls.length;
    messages.push({
      role: 'assistant', content: turn.content || null,
      tool_calls: calls.map((c) => ({ id: c.id, type: 'function', function: { name: c.name, arguments: c.args || '{}' } })),
    });
    if (streamed && turn.shown) onText('\n\n');
    send('status', { text: STATUS[calls[0].name] || 'Working on it…' });
    const results = await Promise.all(calls.map(async (c) => {
      // One live web search per answer: each one is slow and costs most of the
      // per-minute Groq budget, and a repeat rarely finds anything new.
      if (c.name === 'web_search' && webSearches++ > 0) {
        return { c, r: { content: [{ type: 'text', text: 'The web was already searched for this question. Answer now using the results you have; do not search again.' }], isError: true } };
      }
      let args;
      try { args = c.args ? JSON.parse(c.args) : {}; } catch { return { c, r: { content: [{ type: 'text', text: 'Invalid JSON arguments. Retry with valid JSON.' }], isError: true } }; }
      toolsUsed.push(c.name);
      return { c, r: await callTool(client, c.name, args, deadline) };
    }));
    for (const { c, r } of results) {
      const meta = r._meta || {};
      if (Array.isArray(meta.charts)) charts.push(...meta.charts);
      for (const l of meta.links || []) links.set(l.href, l);
      for (const s of meta.sources || []) if (s.url && !sources.has(s.url)) sources.set(s.url, s);
      const out = (r.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('\n') || '(empty result)';
      messages.push({ role: 'tool', tool_call_id: c.id, content: (r.isError ? 'ERROR: ' : '') + out });
    }
  }
  // Unreachable: the last round always answers.
  return { model: CHAT_MODELS[modelIdx], text, rounds: MAX_ROUNDS, toolsUsed };
}

// Charts from the data tools, site-tool links, and only the web sources the answer actually cites.
function finalExtras(text, charts, links, sources) {
  const cited = [...sources.values()].filter((s) => text.includes(s.url)).slice(0, 4);
  return { charts: charts.slice(-2), tools: [...links.values()].slice(0, 3), sources: cited };
}
