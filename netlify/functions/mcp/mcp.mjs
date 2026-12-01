// Public MCP endpoint (Streamable HTTP, stateless) for the College Simplified
// counselling tools — the same server the website chatbot uses in-process.
//
// Disabled unless CS_MCP_TOKEN is set. Clients send `Authorization: Bearer <token>`.
// Example (Claude Code):
//   claude mcp add --transport http college-simplified https://<site>/api/mcp --header "Authorization: Bearer <token>"

import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { timingSafeEqual } from 'node:crypto';
import { createCounsellorServer } from '../cs-assistant/lib/mcp-server.mjs';

export const config = { path: '/api/mcp' };

const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
});

function authorized(req) {
  const token = process.env.CS_MCP_TOKEN;
  const got = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token || !got) return false;
  const a = Buffer.from(got), b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/* Per-instance rate limit: 60 requests per token per 10 minutes. */
const hits = [];
function rateLimited() {
  const now = Date.now();
  while (hits.length && now - hits[0] > 10 * 60 * 1000) hits.shift();
  hits.push(now);
  return hits.length > +(process.env.CS_MCP_RATE_LIMIT || 60);
}

export default async function handler(req) {
  if (!process.env.CS_MCP_TOKEN) return json(404, { error: 'Not found' });
  if (!authorized(req)) return json(401, { error: 'Unauthorized' });
  // Stateless server: no sessions, so only POST (JSON-RPC) is supported.
  if (req.method !== 'POST') return json(405, { jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed' }, id: null });
  if (rateLimited()) return json(429, { jsonrpc: '2.0', error: { code: -32000, message: 'Rate limited' }, id: null });

  const server = createCounsellorServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } catch (e) {
    console.error('[mcp]', e);
    return json(500, { jsonrpc: '2.0', error: { code: -32603, message: 'Internal error' }, id: null });
  }
}
