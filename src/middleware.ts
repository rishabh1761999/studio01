import { type NextRequest, NextResponse } from 'next/server';

// This middleware is currently a no-op but is kept for future-proofing
// in case session management logic is needed here again.
// The auth redirection logic is now handled in the AppLayout and AuthLayout components.

export async function middleware(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - api (API routes)
     * - favicon.ico (favicon file)
     * - and image assets
     */
    '/((?!_next/static|_next/image|api|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
