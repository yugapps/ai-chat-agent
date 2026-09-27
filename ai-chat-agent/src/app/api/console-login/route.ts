import { NextResponse, type NextRequest } from 'next/server';
import {
  PASSWORD_COOKIE,
  consolePassword,
  hashPassword,
  passwordMatches,
} from '@/lib/console-auth';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const password = String(form.get('password') ?? '');

  // Gate disabled, so there is nothing to check.
  if (!consolePassword()) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  if (!(await passwordMatches(password))) {
    // Slow down brute force without locking out a real user.
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.redirect(new URL('/console-login?error=1', request.url));
  }

  const response = NextResponse.redirect(new URL('/', request.url));
  response.cookies.set(PASSWORD_COOKIE, await hashPassword(password), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  });
  return response;
}
