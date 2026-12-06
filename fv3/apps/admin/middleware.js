import { NextResponse } from 'next/server';

// Optional IP allow-list: set ADMIN_ALLOWED_IPS="1.2.3.4,5.6.7.8" in .env. Everyone else gets a plain 404.
// (Behind a proxy/CDN make sure it sets x-forwarded-for and that you trust it.)
export function middleware(req) {
  const allow = (process.env.ADMIN_ALLOWED_IPS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (allow.length === 0) return NextResponse.next();
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.ip || '';
  return allow.includes(ip) ? NextResponse.next() : new NextResponse('Not found', { status: 404 });
}

export const config = { matcher: '/((?!_next/static|_next/image|favicon.ico).*)' };
