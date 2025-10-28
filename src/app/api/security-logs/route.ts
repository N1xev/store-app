import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'
import {
  logSecurityEvent,
  checkRateLimitEnhanced,
  addSecurityHeaders
} from '@/lib/auth-utils'

const prisma = new PrismaClient()

// Security webhook configuration
const WEBHOOK_SECRET = process.env.SECURITY_WEBHOOK_TOKEN || ''
const MAX_PAYLOAD_SIZE = 1024 * 1024 // 1MB
const ALLOWED_EVENT_TYPES = [
  'auth_success',
  'auth_failure', 
  'rate_limit_exceeded',
  'session_created',
  'session_expired',
  'suspicious_activity',
  'csrf_validation_failed',
  'security_violation'
]

interface SecurityLogPayload {
  timestamp: string
  level: string
  event: string
  details: Record<string, unknown>
  correlationId?: string
  environment?: string
  service?: string
  version?: string
}

/**
 * POST /api/security-logs
 * Webhook endpoint for receiving security events from monitoring services
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now()
  const requestId = crypto.randomUUID()
  
  try {
    // Extract client information
    const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 
                     request.headers.get('x-real-ip') || 
                     'unknown'
    
    // Rate limiting for webhook endpoint
    const rateLimitResult = await checkRateLimitEnhanced(
      `webhook_${clientIp}`,
      100, // 100 requests per window
      60 * 1000 // 1 minute window
    )

    if (!rateLimitResult.allowed) {
      logSecurityEvent('webhook_rate_limited', {
        requestId,
        clientIp,
        retryAfter: rateLimitResult.retryAfter
      })
      
      const response = NextResponse.json(
        { error: 'Rate limit exceeded' }, 
        { status: 429 }
      )
      response.headers.set('Retry-After', rateLimitResult.retryAfter?.toString() || '60')
      return addSecurityHeaders(response)
    }

    // Validate webhook authentication
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logSecurityEvent('webhook_auth_missing', {
        requestId,
        clientIp,
        userAgent: request.headers.get('user-agent') || 'unknown'
      })
      
      return addSecurityHeaders(
        NextResponse.json({ error: 'Authentication required' }, { status: 401 })
      )
    }

    const token = authHeader.substring(7)
    if (!WEBHOOK_SECRET || !crypto.timingSafeEqual(
      Buffer.from(token),
      Buffer.from(WEBHOOK_SECRET)
    )) {
      logSecurityEvent('webhook_auth_invalid', {
        requestId,
        clientIp,
        tokenLength: token.length
      })
      
      return addSecurityHeaders(
        NextResponse.json({ error: 'Invalid authentication token' }, { status: 401 })
      )
    }

    // Validate content type
    const contentType = request.headers.get('content-type')
    if (!contentType || !contentType.includes('application/json')) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'Content-Type must be application/json' }, { status: 400 })
      )
    }

    // Check payload size
    const contentLength = request.headers.get('content-length')
    if (contentLength && parseInt(contentLength) > MAX_PAYLOAD_SIZE) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'Payload too large' }, { status: 413 })
      )
    }

    // Parse and validate payload
    let payload: SecurityLogPayload
    try {
      payload = await request.json()
    } catch (error) {
      logSecurityEvent('webhook_invalid_json', {
        requestId,
        clientIp,
        error: error instanceof Error ? error.message : 'Unknown error'
      })
      
      return addSecurityHeaders(
        NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 })
      )
    }

    // Validate required fields
    const validation = validateSecurityLogPayload(payload)
    if (!validation.valid) {
      logSecurityEvent('webhook_validation_failed', {
        requestId,
        clientIp,
        errors: validation.errors
      })
      
      return addSecurityHeaders(
        NextResponse.json({ 
          error: 'Validation failed', 
          details: validation.errors 
        }, { status: 400 })
      )
    }

    // Process the security log
    await processSecurityLog(payload, {
      requestId,
      clientIp,
      userAgent: request.headers.get('user-agent') || 'unknown'
    })

    // Log successful webhook processing
    logSecurityEvent('webhook_processed', {
      requestId,
      clientIp,
      event: payload.event,
      level: payload.level,
      processingTime: Date.now() - startTime
    })

    return addSecurityHeaders(
      NextResponse.json({ 
        success: true, 
        requestId,
        processed: true 
      }, { status: 200 })
    )

  } catch (error) {
    logSecurityEvent('webhook_processing_error', {
      requestId,
      error: error instanceof Error ? error.message : 'Unknown error',
      processingTime: Date.now() - startTime
    })

    return addSecurityHeaders(
      NextResponse.json({ 
        error: 'Internal server error',
        requestId 
      }, { status: 500 })
    )
  } finally {
    await prisma.$disconnect()
  }
}

/**
 * GET /api/security-logs
 * Health check endpoint for monitoring
 */
export async function GET(request: NextRequest) {
  try {
    const healthSecret = request.nextUrl.searchParams.get('secret')
    const expectedSecret = process.env.HEALTH_CHECK_SECRET
    
    if (!expectedSecret || healthSecret !== expectedSecret) {
      return addSecurityHeaders(
        NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      )
    }

    // Check database connectivity
    await prisma.$queryRaw`SELECT 1`
    
    // Check recent activity
    const recentLogs = await prisma.auditLog.count({
      where: {
        timestamp: {
          gte: new Date(Date.now() - 5 * 60 * 1000) // Last 5 minutes
        }
      }
    })

    return addSecurityHeaders(
      NextResponse.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        database: 'connected',
        recentActivity: recentLogs,
        version: process.env.npm_package_version || '1.0.0'
      })
    )

  } catch (error) {
    return addSecurityHeaders(
      NextResponse.json({
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      }, { status: 503 })
    )
  } finally {
    await prisma.$disconnect()
  }
}

/**
 * Validate security log payload structure
 */
function validateSecurityLogPayload(payload: unknown): {
  valid: boolean
  errors: string[]
} {
  const errors: string[] = []
  
  if (!payload || typeof payload !== 'object') {
    errors.push('Payload must be an object')
    return { valid: false, errors }
  }

  const log = payload as Record<string, unknown>

  // Required fields
  if (!log.timestamp || typeof log.timestamp !== 'string') {
    errors.push('timestamp is required and must be a string')
  }

  if (!log.level || typeof log.level !== 'string') {
    errors.push('level is required and must be a string')
  }

  if (!log.event || typeof log.event !== 'string') {
    errors.push('event is required and must be a string')
  } else if (!ALLOWED_EVENT_TYPES.includes(log.event as string)) {
    errors.push(`event must be one of: ${ALLOWED_EVENT_TYPES.join(', ')}`)
  }

  if (!log.details || typeof log.details !== 'object') {
    errors.push('details is required and must be an object')
  }

  // Optional fields validation
  if (log.correlationId && typeof log.correlationId !== 'string') {
    errors.push('correlationId must be a string')
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

/**
 * Process and store security log
 */
async function processSecurityLog(
  payload: SecurityLogPayload,
  context: {
    requestId: string
    clientIp: string
    userAgent: string
  }
): Promise<void> {
  try {
    // Store in audit log table
    await prisma.auditLog.create({
      data: {
        event: payload.event,
        level: payload.level,
        details: JSON.parse(JSON.stringify(payload.details)), // Prisma Json type
        correlationId: payload.correlationId || context.requestId,
        clientIp: context.clientIp,
        userAgent: context.userAgent,
        timestamp: new Date(payload.timestamp)
      }
    })

    // Check if this is a security event that needs special handling
    if (payload.level === 'SECURITY' || payload.level === 'ERROR') {
      await handleSecurityEvent(payload, context)
    }

  } catch (error) {
    logSecurityEvent('security_log_storage_failed', {
      requestId: context.requestId,
      event: payload.event,
      error: error instanceof Error ? error.message : 'Unknown error'
    })
    throw error
  }
}

/**
 * Handle high-priority security events
 */
async function handleSecurityEvent(
  payload: SecurityLogPayload,
  context: {
    requestId: string
    clientIp: string
    userAgent: string
  }
): Promise<void> {
  // Determine severity based on event type
  let severity = 'MEDIUM'
  let riskScore = 50

  if (payload.event.includes('attack') || payload.event.includes('breach')) {
    severity = 'CRITICAL'
    riskScore = 100
  } else if (payload.event.includes('rate_limit') || payload.event.includes('suspicious')) {
    severity = 'HIGH'
    riskScore = 75
  }

  // Create security event record
  await prisma.securityEvent.create({
    data: {
      eventType: payload.event,
      severity,
      description: `Security event: ${payload.event}`,
      clientIp: context.clientIp,
      userAgent: context.userAgent,
      riskScore,
      metadata: JSON.parse(JSON.stringify(payload.details)),
      timestamp: new Date(payload.timestamp)
    }
  })

  // Send alerts for critical events
  if (severity === 'CRITICAL') {
    // In production, send to alerting system
    logSecurityEvent('critical_security_alert', {
      requestId: context.requestId,
      event: payload.event,
      severity,
      riskScore
    })
  }
}
