import 'server-only';
import { NextResponse } from 'next/server';

export function corsHeaders(req: Request): Record<string, string> {
  const allow = (process.env.CORS_ALLOW_ORIGIN || '*').split(',').map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get('origin') || '';
  const value = allow.includes('*') ? '*' : allow.includes(origin) ? origin : allow[0] || '';
  return {
    'Access-Control-Allow-Origin': value,
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-cms-token',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function preflight(req: Request) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) });
}

export function json(req: Request, body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: corsHeaders(req) });
}

/** Optional token check: x-cms-token or Authorization: Bearer. Disabled when CMS_IMPORT_TOKEN is empty. */
export function checkToken(req: Request): boolean {
  return !process.env.CMS_IMPORT_TOKEN || hasToken(req);
}

export function hasToken(req: Request): boolean {
  const expected = process.env.CMS_IMPORT_TOKEN;
  if (!expected) return false;
  const header = req.headers.get('x-cms-token');
  const auth = req.headers.get('authorization') || '';
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  return header === expected || bearer === expected;
}
