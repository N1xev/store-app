import { NextRequest, NextResponse } from 'next/server'
import { checkAdminAuth, addSecurityHeaders } from '@/lib/auth-utils'
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

/**
 * GET /api/admin/security/events
 * Fetch security events for admin dashboard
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
    const severity = searchParams.get('severity')
    const eventType = searchParams.get('eventType')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const search = searchParams.get('search')
    const isResolved = searchParams.get('isResolved')

    // Build where clause
    const where: {
      severity?: string
      eventType?: string
      isResolved?: boolean
      timestamp?: {
        gte?: Date
        lte?: Date
      }
      OR?: Array<{
        eventType?: { contains: string; mode: 'insensitive' }
        description?: { contains: string; mode: 'insensitive' }
        clientIp?: { contains: string; mode: 'insensitive' }
      }>
    } = {}

    if (severity) {
      where.severity = severity
    }

    if (eventType) {
      where.eventType = eventType
    }

    if (isResolved !== null) {
      where.isResolved = isResolved === 'true'
    }

    if (startDate || endDate) {
      where.timestamp = {}
      if (startDate) {
        where.timestamp.gte = new Date(startDate)
      }
      if (endDate) {
        where.timestamp.lte = new Date(endDate)
      }
    }

    if (search) {
      where.OR = [
        { eventType: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { clientIp: { contains: search, mode: 'insensitive' } }
      ]
    }

    // Get total count
    const total = await prisma.securityEvent.count({
      where: {
        ...(severity && { severity }),
        ...(eventType && { eventType }),
        ...(startDate || endDate ? {
          timestamp: {
            ...(startDate && { gte: new Date(startDate) }),
            ...(endDate && { lte: new Date(endDate) })
          }
        } : {}),
        ...(search && {
          OR: [
            { eventType: { contains: search, mode: 'insensitive' as const } },
            { description: { contains: search, mode: 'insensitive' as const } },
            { clientIp: { contains: search, mode: 'insensitive' as const } }
          ]
        })
      }
    })

    // Get security events
    const events = await prisma.securityEvent.findMany({
      where: {
        ...(severity && { severity }),
        ...(eventType && { eventType }),
        ...(startDate || endDate ? {
          timestamp: {
            ...(startDate && { gte: new Date(startDate) }),
            ...(endDate && { lte: new Date(endDate) })
          }
        } : {}),
        ...(search && {
          OR: [
            { eventType: { contains: search, mode: 'insensitive' as const } },
            { description: { contains: search, mode: 'insensitive' as const } },
            { clientIp: { contains: search, mode: 'insensitive' as const } }
          ]
        })
      },
      orderBy: { timestamp: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    })

    // Get user information for events that have userId
    const eventsWithUsers = await Promise.all(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      events.map(async (event: any) => {
        if (event.userId) {
          const user = await prisma.user.findUnique({
            where: { id: event.userId },
            select: { id: true, name: true, email: true }
          })
          return { ...event, user }
        }
        return event
      })
    )

    // Get summary statistics
    const stats = await prisma.securityEvent.groupBy({
      by: ['severity'],
      _count: {
        severity: true
      },
      where: {
        timestamp: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      }
    })

    const summary = {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      total24h: stats.reduce((sum: any, stat: any) => sum + stat._count.severity, 0),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      critical: stats.find((s: any) => s.severity === 'CRITICAL')?._count.severity || 0,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      high: stats.find((s: any) => s.severity === 'HIGH')?._count.severity || 0,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      medium: stats.find((s: any) => s.severity === 'MEDIUM')?._count.severity || 0,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      low: stats.find((s: any) => s.severity === 'LOW')?._count.severity || 0
    }

    return addSecurityHeaders(
      NextResponse.json({
        events: eventsWithUsers,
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
    console.error('Security events API error:', error)
    return addSecurityHeaders(
      NextResponse.json(
        { error: 'Failed to fetch security events' },
        { status: 500 }
      )
    )
  } finally {
    await prisma.$disconnect()
  }
}

/**
 * PATCH /api/admin/security/events
 * Update security event (mark as resolved)
 */
export async function PATCH(request: NextRequest) {
  try {
    // Check admin authentication
    const authResult = await checkAdminAuth()
    if (!authResult.success) {
      return addSecurityHeaders(
        NextResponse.json({ error: authResult.error }, { status: authResult.status })
      )
    }

    const body = await request.json()
    const { eventId, isResolved, resolvedBy } = body

    if (!eventId) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'Event ID is required' }, { status: 400 })
      )
    }

    const updatedEvent = await prisma.securityEvent.update({
      where: { id: eventId },
      data: {
        isResolved: isResolved,
        resolvedBy: resolvedBy,
        resolvedAt: isResolved ? new Date() : null
      }
    })

    return addSecurityHeaders(
      NextResponse.json({ event: updatedEvent })
    )

  } catch (error) {
    console.error('Security event update error:', error)
    return addSecurityHeaders(
      NextResponse.json(
        { error: 'Failed to update security event' },
        { status: 500 }
      )
    )
  } finally {
    await prisma.$disconnect()
  }
}
