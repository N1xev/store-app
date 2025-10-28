import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { auth } from '@/auth'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Check if the request is for admin routes
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/api/admin')) {
    try {
      const session = await auth()

      // Check if user is authenticated
      if (!session?.user?.email) {
        if (pathname.startsWith('/api/admin')) {
          return NextResponse.json(
            { error: 'Authentication required' },
            { status: 401 }
          )
        }

        // Redirect to login for dashboard routes
        const loginUrl = new URL('/login', request.url)
        loginUrl.searchParams.set('callbackUrl', pathname)
        return NextResponse.redirect(loginUrl)
      }

      // Check if user has admin role (now available in session)
      if (session.user.role !== 'ADMIN') {
        if (pathname.startsWith('/api/admin')) {
          return NextResponse.json(
            { error: 'Admin access required' },
            { status: 403 }
          )
        }

        // Redirect to access denied page for dashboard routes
        const accessDeniedUrl = new URL('/access-denied', request.url)
        return NextResponse.redirect(accessDeniedUrl)
      }

    } catch (error) {
      console.error('Middleware auth error:', error)

      if (pathname.startsWith('/api/admin')) {
        return NextResponse.json(
          { error: 'Authentication service unavailable' },
          { status: 500 }
        )
      }

      // Redirect to login on error
      const loginUrl = new URL('/login', request.url)
      return NextResponse.redirect(loginUrl)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/api/admin/:path*'
  ]
}
