import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

/**
 * TEST ONLY: Simple login endpoint for development
 * Creates a session for the first user in the database
 * DELETE THIS FILE IN PRODUCTION!
 */
export async function GET() {
  try {
    // Get the first user
    const user = await prisma.user.findFirst()

    if (!user) {
      return NextResponse.json(
        { error: 'No users found. Sign in with Twitter first.' },
        { status: 404 }
      )
    }

    // Create a session
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30) // 30 days from now

    const session = await prisma.session.create({
      data: {
        userId: user.id,
        sessionToken: `test-session-${Date.now()}`,
        expires: expiresAt,
      },
    })

    // Redirect to dashboard with session
    const response = NextResponse.redirect(new URL('/dashboard', 'http://localhost:3000'))
    response.cookies.set('authjs.session-token', session.sessionToken, {
      httpOnly: true,
      secure: false, // false for localhost
      sameSite: 'lax',
      expires: expiresAt,
      path: '/',
    })

    return response
  } catch (error: any) {
    console.error('Test login error:', error)
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}
