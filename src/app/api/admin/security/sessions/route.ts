import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { checkAdminAuth, addSecurityHeaders, logSecurityEvent } from '@/lib/auth-utils'

const prisma = new PrismaClient()

/**
 * GET /api/admin/security/sessions
 * Fetch active user sessions for admin dashboard
 */
export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth()
    if (!authResult.success) {
      return addSecurityHeaders(
        NextResponse.json({ error: authResult.error }, { status: authResult.status })
      )
    }

    // Parse query parameters
    const { searchParams } = request.nextUrl
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)
    const userId = searchParams.get('userId')
    const isActive = searchParams.get('isActive')
    const search = searchParams.get('search')

    // Build where clause with proper typing
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {}

    if (userId) {
      where.userId = userId
    }

    if (isActive && isActive !== 'all') {
      where.isActive = isActive === 'true'
    }

    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { clientIp: { contains: search, mode: 'insensitive' } },
        { userAgent: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Get total count
    const total = await prisma.session.count({ where })

    // Get sessions without user relation first to debug
    const sessions = await prisma.session.findMany({
      where,
      orderBy: { lastActivity: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    // Manually fetch user data for each session
    const sessionsWithUsers = await Promise.all(
      sessions.map(async (session) => {
        const user = await prisma.user.findUnique({
          where: { id: session.userId },
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        })
        return {
          ...session,
          user
        }
      })
    )

    // Get session statistics
    const stats = await prisma.session.groupBy({
      by: ['isActive'],
      _count: {
        isActive: true
      }
    })

    const summary = {
      total: total,
      active: stats.find(s => s.isActive === true)?._count.isActive || 0,
      inactive: stats.find(s => s.isActive === false)?._count.isActive || 0,
      expiredToday: await prisma.session.count({
        where: {
          expiresAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
            lte: new Date()
          }
        }
      })
    }

    return addSecurityHeaders(
      NextResponse.json({
        sessions: sessionsWithUsers,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        },
        summary
      })
    )

  } catch (error) {
    console.error('Sessions API error:', error)
    return addSecurityHeaders(
      NextResponse.json(
        { error: 'Failed to fetch sessions' },
        { status: 500 }
      )
    )
  } finally {
    await prisma.$disconnect()
  }
}

/**
 * DELETE /api/admin/security/sessions
 * Terminate user session(s)
 */
export async function DELETE(request: NextRequest) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth()
    if (!authResult.success) {
      return addSecurityHeaders(
        NextResponse.json({ error: authResult.error }, { status: authResult.status })
      )
    }

    const body = await request.json()
    const { sessionId, userId, terminateAll } = body

    let terminatedCount = 0

    if (terminateAll && userId) {
      // Terminate all sessions for a user
      const result = await prisma.session.updateMany({
        where: {
          userId: userId,
          isActive: true
        },
        data: {
          isActive: false,
          updatedAt: new Date()
        }
      })
      terminatedCount = result.count

      // Log security event
      logSecurityEvent('admin_terminated_all_sessions', {
        adminUserId: authResult.user.id,
        targetUserId: userId,
        terminatedCount
      })

    } else if (sessionId) {
      // Terminate specific session
      const session = await prisma.session.update({
        where: { id: sessionId },
        data: {
          isActive: false,
          updatedAt: new Date()
        }
      })
      terminatedCount = 1

      // Log security event
      logSecurityEvent('admin_terminated_session', {
        adminUserId: authResult.user.id,
        sessionId: sessionId,
        targetUserId: session.userId
      })

    } else {
      return addSecurityHeaders(
        NextResponse.json(
          { error: 'Session ID or User ID with terminateAll flag is required' },
          { status: 400 }
        )
      )
    }

    return addSecurityHeaders(
      NextResponse.json({
        success: true,
        terminatedCount
      })
    )

  } catch (error) {
    console.error('Session termination error:', error)
    return addSecurityHeaders(
      NextResponse.json(
        { error: 'Failed to terminate session(s)' },
        { status: 500 }
      )
    )
  } finally {
    await prisma.$disconnect()
  }
}
