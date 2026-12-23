import { NextResponse, type NextRequest } from 'next/server';
import { hasToken } from '@/lib/server/cors';

/** Password for the whole studio (HTTP Basic, any user name). The Chrome extension uses its token instead. */
export function middleware(req: NextRequest) {
  const password = process.env.STUDIO_PASSWORD;
  if (!password) {
    // A public deployment without a password would let anyone overwrite the site.
    return process.env.STORAGE === 'blobs' ? new NextResponse('STUDIO_PASSWORD is not set', { status: 503 }) : NextResponse.next();
  }
  if (req.nextUrl.pathname.startsWith('/api/blocks/') && (req.method === 'OPTIONS' || hasToken(req))) return NextResponse.next();
  const [scheme, value] = (req.headers.get('authorization') ?? '').split(' ');
  if (scheme.toLowerCase() === 'basic' && value) {
    try {
      const pair = new TextDecoder().decode(Uint8Array.from(atob(value), (c) => c.charCodeAt(0)));
      if (pair.slice(pair.indexOf(':') + 1) === password) return NextResponse.next();
    } catch {
      // malformed header: ask again
    }
  }
  return new NextResponse('Unauthorized', { status: 401, headers: { 'WWW-Authenticate': 'Basic realm="Usta Studio", charset="UTF-8"' } });
}

export const config = { matcher: ['/((?!_next/static|_next/image|fonts/|builtin/|motion.js|favicon.ico).*)'] };
