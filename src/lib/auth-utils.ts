import { auth } from '../auth'
import { PrismaClient } from '@prisma/client'
import { NextResponse } from 'next/server'
import * as crypto from 'crypto'

const prisma = new PrismaClient()

// Rate limiting configuration
const RATE_LIMIT_WINDOW = 15 * 60 * 1000 // 15 minutes
const RATE_LIMIT_MAX_ATTEMPTS = 10 // Max attempts per window
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

// Session timeout configuration
const SESSION_TIMEOUT = 24 * 60 * 60 * 1000 // 24 hours

export interface AuthUser {
  id: string
  email: string
  name?: string
  role: 'USER' | 'ADMIN'
}

export type AuthResult =
  | {
      success: true
      user: AuthUser
    }
  | {
      success: false
      error: string
      status: number
    }

export type AdminAuthResult =
  | {
      success: true
      user: AuthUser
    }
  | {
      success: false
      error: string
      status: number
    }

/**
 * Check if user is authenticated
 */
export async function checkAuth(): Promise<AuthResult> {
  try {
    const session = await auth()
    
    if (!session?.user?.email) {
      return {
        success: false,
        error: 'Authentication required',
        status: 401
      }
    }

    // Get user from database to ensure they still exist and get their role
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true
      }
    })

    if (!user) {
      return {
        success: false,
        error: 'User not found',
        status: 401
      }
    }

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name || undefined,
        role: user.role
      }
    }
  } catch (error) {
    console.error('Authentication error:', error)
    return {
      success: false,
      error: 'Authentication service unavailable',
      status: 500
    }
  } finally {
    await prisma.$disconnect()
  }
}

/**
 * Check if user is authenticated and has admin role
 */
export async function checkAdminAuth(): Promise<AdminAuthResult> {
  try {
    const authResult = await checkAuth()
    
    if (!authResult.success) {
      return authResult
    }

    if (authResult.user.role !== 'ADMIN') {
      return {
        success: false,
        error: 'Admin access required',
        status: 403
      }
    }

    return {
      success: true,
      user: authResult.user
    }
  } catch (error) {
    console.error('Admin authentication error:', error)
    return {
      success: false,
      error: 'Authentication service unavailable',
      status: 500
    }
  }
}

/**
 * Extract and validate authentication from NextRequest
 * Handles session cookies, authorization headers, and request metadata
 */
export async function checkAuthFromRequest(request: Request): Promise<AuthResult & {
  requestId: string
  clientIp: string
}> {
  const requestId = crypto.randomUUID()
  let clientIp = 'unknown'

  try {
    // Extract client IP from headers
    const headers = request.headers
    clientIp =
      headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      headers.get('x-real-ip') ||
      headers.get('cf-connecting-ip') ||
      headers.get('x-client-ip') ||
      'unknown'

    // Log authentication attempt
    logSecurityEvent('auth_request_started', {
      requestId,
      clientIp,
      userAgent: headers.get('user-agent') || 'unknown',
      method: request.method,
      url: request.url
    })

    // Check rate limiting based on IP
    const rateLimitResult = await checkRateLimitEnhanced(clientIp, 20, 15 * 60 * 1000) // 20 attempts per 15 minutes
    if (!rateLimitResult.allowed) {
      logSecurityEvent('auth_rate_limited', {
        requestId,
        clientIp,
        retryAfter: rateLimitResult.retryAfter
      })

      return {
        success: false,
        error: 'Too many authentication attempts. Please try again later.',
        status: 429,
        requestId,
        clientIp
      }
    }

    // Get session from NextAuth
    const session = await auth()

    if (!session?.user?.email) {
      logAuthFailure(clientIp, 'no_session', 'session_check')
      return {
        success: false,
        error: 'Authentication required',
        status: 401,
        requestId,
        clientIp
      }
    }

    // Validate session freshness (check if user still exists and is active)
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true
      }
    })

    if (!user) {
      logAuthFailure(session.user.email, 'user_not_found', 'database_check')
      return {
        success: false,
        error: 'User account not found',
        status: 401,
        requestId,
        clientIp
      }
    }

    // Check session age and user activity
    const sessionAge = Date.now() - new Date(session.expires || 0).getTime()
    if (sessionAge > SESSION_TIMEOUT) {
      logAuthFailure(user.email, 'session_expired', 'timeout_check')
      return {
        success: false,
        error: 'Session expired. Please log in again.',
        status: 401,
        requestId,
        clientIp
      }
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      name: user.name || undefined,
      role: user.role
    }

    logAuthSuccess(user.id, 'session_validation')

    return {
      success: true,
      user: authUser,
      requestId,
      clientIp
    }

  } catch (error) {
    logSecurityEvent('auth_request_error', {
      requestId,
      clientIp,
      error: error instanceof Error ? error.message : 'Unknown error'
    })

    return {
      success: false,
      error: 'Authentication service unavailable',
      status: 500,
      requestId,
      clientIp
    }
  } finally {
    await prisma.$disconnect()
  }
}

/**
 * Check if user has specific role
 */
export function hasRole(user: AuthUser, role: 'USER' | 'ADMIN'): boolean {
  return user.role === role
}

/**
 * Check if user is admin
 */
export function isAdmin(user: AuthUser): boolean {
  return hasRole(user, 'ADMIN')
}

/**
 * Get current user session (client-side)
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const authResult = await checkAuth()
    return authResult.success ? authResult.user : null
  } catch (error) {
    console.error('Error getting current user:', error)
    return null
  }
}

/**
 * Validate admin access and return standardized response
 */
export function createAuthResponse(authResult: AuthResult | AdminAuthResult):
  | { error: string; status: number }
  | { user: AuthUser } {
  if (!authResult.success) {
    const failedResult = authResult as { success: false; error: string; status: number }
    return {
      error: failedResult.error,
      status: failedResult.status
    }
  }

  return {
    user: authResult.user
  }
}

/**
 * Rate limiting for authentication attempts
 */
export function checkRateLimit(identifier: string): { allowed: boolean; resetTime?: number } {
  const now = Date.now()
  const key = `auth_${identifier}`
  const record = rateLimitStore.get(key)

  if (!record || now > record.resetTime) {
    // Reset or create new record
    rateLimitStore.set(key, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW
    })
    return { allowed: true }
  }

  if (record.count >= RATE_LIMIT_MAX_ATTEMPTS) {
    return {
      allowed: false,
      resetTime: record.resetTime
    }
  }

  // Increment count
  record.count++
  rateLimitStore.set(key, record)
  return { allowed: true }
}

/**
 * Clean up expired rate limit records
 */
export function cleanupRateLimit(): void {
  const now = Date.now()
  const keysToDelete: string[] = []

  rateLimitStore.forEach((record, key) => {
    if (now > record.resetTime) {
      keysToDelete.push(key)
    }
  })

  keysToDelete.forEach(key => rateLimitStore.delete(key))
}

/**
 * Check if session is expired
 */
export function isSessionExpired(sessionStart: number): boolean {
  return Date.now() - sessionStart > SESSION_TIMEOUT
}

/**
 * Create secure response with security headers
 */
export function createSecureResponse(data: Record<string, unknown> | string, status: number = 200): NextResponse {
  const response = NextResponse.json(data, { status })

  // Add security headers
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')

  return response
}

/**
 * Create error response with security headers
 */
export function createErrorResponse(error: string, status: number): NextResponse {
  return createSecureResponse({ error }, status)
}

/**
 * Enhanced structured security event logging with monitoring integration
 */
export function logSecurityEvent(event: string, details: Record<string, unknown>): void {
  const logEntry = {
    timestamp: new Date().toISOString(),
    level: determineLogLevel(event),
    event,
    details: {
      ...details,
      environment: process.env.NODE_ENV || 'development',
      service: 'auth-utils',
      version: process.env.npm_package_version || '1.0.0'
    },
    correlationId: details.requestId || crypto.randomUUID()
  }

  // Filter logs based on environment and level
  if (shouldLogEvent(logEntry.level)) {
    // Console logging with structured format
    if (logEntry.level === 'ERROR' || logEntry.level === 'SECURITY') {
      console.error(JSON.stringify(logEntry))
    } else {
      console.log(JSON.stringify(logEntry))
    }

    // Send to monitoring services in production
    if (process.env.NODE_ENV === 'production') {
      sendToMonitoringServices(logEntry).catch(error => {
        console.error('Failed to send log to monitoring services:', error)
      })
    }
  }
}

/**
 * Determine log level based on event type
 */
function determineLogLevel(event: string): string {
  if (event.includes('error') || event.includes('failed') || event.includes('attack')) {
    return 'ERROR'
  }
  if (event.includes('rate_limit') || event.includes('auth_failure') || event.includes('suspicious')) {
    return 'SECURITY'
  }
  if (event.includes('success') || event.includes('validation')) {
    return 'INFO'
  }
  return 'DEBUG'
}

/**
 * Check if event should be logged based on level and environment
 */
function shouldLogEvent(level: string): boolean {
  const env = process.env.NODE_ENV || 'development'

  if (env === 'production') {
    return ['ERROR', 'SECURITY', 'INFO'].includes(level)
  }

  return true // Log everything in development
}

/**
 * Send logs to monitoring services
 */
async function sendToMonitoringServices(logEntry: Record<string, unknown>): Promise<void> {
  const promises: Promise<void>[] = []

  // Send to custom webhook endpoint
  if (process.env.SECURITY_WEBHOOK_URL) {
    promises.push(
      fetch(process.env.SECURITY_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.SECURITY_WEBHOOK_TOKEN || ''}`
        },
        body: JSON.stringify(logEntry)
      }).then(response => {
        if (!response.ok) {
          throw new Error(`Webhook failed: ${response.status}`)
        }
      }).catch(error => {
        console.error('Webhook logging failed:', error)
      })
    )
  }

  // Send to database audit log
  if (process.env.AUDIT_LOG_ENABLED === 'true') {
    promises.push(
      saveAuditLog(logEntry).catch((error: Error) => {
        console.error('Audit log save failed:', error.message)
      })
    )
  }

  // Wait for all logging attempts to complete
  await Promise.allSettled(promises)
}

/**
 * Save audit log to database
 */
async function saveAuditLog(logEntry: Record<string, unknown>): Promise<void> {
  const auditPrisma = new PrismaClient()

  try {
    await auditPrisma.auditLog.create({
      data: {
        event: logEntry.event as string,
        level: logEntry.level as string,
        details: JSON.parse(JSON.stringify(logEntry.details)), // Prisma Json type
        correlationId: logEntry.correlationId as string || crypto.randomUUID(),
        timestamp: new Date(logEntry.timestamp as string),
        // Extract additional fields from details if available
        clientIp: (logEntry.details as Record<string, unknown>)?.clientIp as string || null,
        userAgent: (logEntry.details as Record<string, unknown>)?.userAgent as string || null,
        userId: (logEntry.details as Record<string, unknown>)?.userId as string || null,
        sessionId: (logEntry.details as Record<string, unknown>)?.sessionId as string || null
      }
    })

    // Also log to console for immediate visibility
    console.log('[AUDIT]', JSON.stringify(logEntry))
  } catch (error) {
    console.error('Failed to save audit log to database:', error)
    // Fallback to console logging if database fails
    console.log('[AUDIT_FALLBACK]', JSON.stringify(logEntry))
  } finally {
    await auditPrisma.$disconnect()
  }
}

/**
 * Log authentication success events
 */
export function logAuthSuccess(userId: string, method: string): void {
  logSecurityEvent('auth_success', {
    userId: userId.substring(0, 8) + '***', // Partial ID for privacy
    method,
    timestamp: Date.now()
  })
}

/**
 * Log authentication failure events
 */
export function logAuthFailure(identifier: string, reason: string, method: string): void {
  logSecurityEvent('auth_failure', {
    identifier: identifier.substring(0, 5) + '***', // Partial identifier for privacy
    reason,
    method,
    timestamp: Date.now()
  })
}

/**
 * Generate cryptographically secure CSRF token
 */
export function generateCSRFToken(sessionId: string): string {
  try {
    // Create a secure random token
    const randomBytes = crypto.randomBytes(32)
    const timestamp = Date.now().toString()

    // Create HMAC with session ID as key
    const hmac = crypto.createHmac('sha256', sessionId)
    hmac.update(randomBytes)
    hmac.update(timestamp)

    const signature = hmac.digest('hex')
    const token = `${randomBytes.toString('hex')}.${timestamp}.${signature}`

    return token
  } catch (error) {
    logSecurityEvent('csrf_generation_failed', { error: error instanceof Error ? error.message : 'Unknown error' })
    throw new Error('Failed to generate CSRF token')
  }
}

/**
 * Validate CSRF token with proper cryptographic verification
 */
export function validateCSRFToken(token: string, sessionId: string, maxAge: number = 3600000): boolean {
  try {
    if (!token || !sessionId) {
      logSecurityEvent('csrf_validation_failed', { reason: 'missing_parameters' })
      return false
    }

    const parts = token.split('.')
    if (parts.length !== 3) {
      logSecurityEvent('csrf_validation_failed', { reason: 'invalid_token_format' })
      return false
    }

    const [randomHex, timestampStr, signature] = parts
    const timestamp = parseInt(timestampStr, 10)

    // Check token age
    if (Date.now() - timestamp > maxAge) {
      logSecurityEvent('csrf_validation_failed', { reason: 'token_expired', age: Date.now() - timestamp })
      return false
    }

    // Recreate the signature
    const randomBytes = Buffer.from(randomHex, 'hex')
    const hmac = crypto.createHmac('sha256', sessionId)
    hmac.update(randomBytes)
    hmac.update(timestampStr)

    const expectedSignature = hmac.digest('hex')

    // Use constant-time comparison to prevent timing attacks
    const isValid = crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    )

    if (!isValid) {
      logSecurityEvent('csrf_validation_failed', { reason: 'invalid_signature' })
    }

    return isValid
  } catch (error) {
    logSecurityEvent('csrf_validation_error', { error: error instanceof Error ? error.message : 'Unknown error' })
    return false
  }
}

/**
 * Extract client IP from request headers
 */
function extractClientIp(request: Request): string {
  const headers = request.headers
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip') ||
    headers.get('cf-connecting-ip') ||
    headers.get('x-client-ip') ||
    'unknown'
  )
}

/**
 * Create session fingerprint for security
 */
function createSessionFingerprint(clientIp: string, userAgent: string): string {
  const data = `${clientIp}:${userAgent}`
  return crypto.createHash('sha256').update(data).digest('hex')
}

/**
 * Save session to database
 */
async function saveSessionToStore(sessionData: {
  sessionId: string
  userId: string
  email: string
  role: string
  expiresAt: Date
  fingerprint: string
  clientIp: string
  userAgent: string
}): Promise<void> {
  const sessionPrisma = new PrismaClient()

  try {
    await sessionPrisma.session.create({
      data: {
        sessionId: sessionData.sessionId,
        userId: sessionData.userId,
        email: sessionData.email,
        role: sessionData.role as 'USER' | 'ADMIN',
        fingerprint: sessionData.fingerprint,
        clientIp: sessionData.clientIp,
        userAgent: sessionData.userAgent,
        expiresAt: sessionData.expiresAt,
        isActive: true
      }
    })

    console.log('[SESSION_STORE]', {
      action: 'save',
      sessionId: sessionData.sessionId.substring(0, 8) + '***',
      userId: sessionData.userId,
      expiresAt: sessionData.expiresAt
    })
  } catch (error) {
    console.error('Failed to save session to database:', error)
    throw error
  } finally {
    await sessionPrisma.$disconnect()
  }
}

/**
 * Invalidate session
 */
async function invalidateSession(sessionId: string): Promise<void> {
  const sessionPrisma = new PrismaClient()

  try {
    await sessionPrisma.session.updateMany({
      where: { sessionId: sessionId },
      data: { isActive: false }
    })

    console.log('[SESSION_STORE]', {
      action: 'invalidate',
      sessionId: sessionId.substring(0, 8) + '***'
    })
  } catch (error) {
    console.error('Failed to invalidate session in database:', error)
    // Don't throw here - session cleanup failure shouldn't break the flow
  } finally {
    await sessionPrisma.$disconnect()
  }
}

/**
 * Input validation for authentication functions
 */
export function validateAuthInput(input: {
  email?: string
  password?: string
  sessionId?: string
  token?: string
}): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (input.email !== undefined) {
    if (!input.email || typeof input.email !== 'string') {
      errors.push('Email is required and must be a string')
    } else if (input.email.length > 254) {
      errors.push('Email is too long')
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
      errors.push('Email format is invalid')
    }
  }

  if (input.password !== undefined) {
    if (!input.password || typeof input.password !== 'string') {
      errors.push('Password is required and must be a string')
    } else if (input.password.length < 8) {
      errors.push('Password must be at least 8 characters')
    } else if (input.password.length > 128) {
      errors.push('Password is too long')
    }
  }

  if (input.sessionId !== undefined) {
    if (!input.sessionId || typeof input.sessionId !== 'string') {
      errors.push('Session ID is required and must be a string')
    } else if (input.sessionId.length > 255) {
      errors.push('Session ID is too long')
    }
  }

  if (input.token !== undefined) {
    if (!input.token || typeof input.token !== 'string') {
      errors.push('Token is required and must be a string')
    } else if (input.token.length > 1024) {
      errors.push('Token is too long')
    }
  }

  return {
    valid: errors.length === 0,
    errors
  }
}

/**
 * Enhanced rate limiting with database persistence and cleanup
 */
export async function checkRateLimitEnhanced(
  identifier: string,
  maxAttempts: number = RATE_LIMIT_MAX_ATTEMPTS,
  windowMs: number = RATE_LIMIT_WINDOW
): Promise<{
  allowed: boolean
  remaining: number
  resetTime: number
  retryAfter?: number
}> {
  const rateLimitPrisma = new PrismaClient()
  const now = Date.now()
  const resetTime = now + windowMs
  const cleanIdentifier = identifier.toLowerCase().trim()

  try {
    // Clean up expired entries periodically (10% chance)
    if (Math.random() < 0.1) {
      await rateLimitPrisma.rateLimit.deleteMany({
        where: {
          resetTime: { lt: new Date(now) },
          isBlocked: false
        }
      })
    }

    // Try to find existing rate limit record
    let record = await rateLimitPrisma.rateLimit.findUnique({
      where: {
        identifier_endpoint: {
          identifier: cleanIdentifier,
          endpoint: 'default'
        }
      }
    })

    if (!record || new Date(record.resetTime).getTime() < now) {
      // Create or reset record
      record = await rateLimitPrisma.rateLimit.upsert({
        where: {
          identifier_endpoint: {
            identifier: cleanIdentifier,
            endpoint: 'default'
          }
        },
        update: {
          attempts: 1,
          resetTime: new Date(resetTime),
          isBlocked: false
        },
        create: {
          identifier: cleanIdentifier,
          endpoint: 'default',
          attempts: 1,
          resetTime: new Date(resetTime),
          isBlocked: false
        }
      })

      return {
        allowed: true,
        remaining: maxAttempts - 1,
        resetTime
      }
    }

    if (record.attempts >= maxAttempts) {
      const retryAfter = Math.ceil((new Date(record.resetTime).getTime() - now) / 1000)

      // Mark as blocked
      await rateLimitPrisma.rateLimit.update({
        where: { id: record.id },
        data: { isBlocked: true }
      })

      logSecurityEvent('rate_limit_exceeded', {
        identifier: identifier.substring(0, 10) + '***',
        attempts: record.attempts,
        retryAfter
      })

      return {
        allowed: false,
        remaining: 0,
        resetTime: new Date(record.resetTime).getTime(),
        retryAfter
      }
    }

    // Increment attempts
    const updatedRecord = await rateLimitPrisma.rateLimit.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } }
    })

    return {
      allowed: true,
      remaining: maxAttempts - updatedRecord.attempts,
      resetTime: new Date(record.resetTime).getTime()
    }

  } catch (error) {
    console.error('Rate limiting database error:', error)
    // Fallback to in-memory rate limiting
    return checkRateLimitFallback(identifier, maxAttempts, windowMs)
  } finally {
    await rateLimitPrisma.$disconnect()
  }
}

/**
 * Fallback rate limiting using in-memory storage
 */
function checkRateLimitFallback(
  identifier: string,
  maxAttempts: number,
  windowMs: number
): {
  allowed: boolean
  remaining: number
  resetTime: number
  retryAfter?: number
} {
  const now = Date.now()
  const key = `auth_${identifier.toLowerCase().trim()}`

  // Clean up expired entries periodically
  if (Math.random() < 0.1) {
    cleanupRateLimit()
  }

  let record = rateLimitStore.get(key)

  if (!record || now > record.resetTime) {
    // Reset or create new record
    record = {
      count: 1,
      resetTime: now + windowMs
    }
    rateLimitStore.set(key, record)

    return {
      allowed: true,
      remaining: maxAttempts - 1,
      resetTime: record.resetTime
    }
  }

  if (record.count >= maxAttempts) {
    const retryAfter = Math.ceil((record.resetTime - now) / 1000)
    logSecurityEvent('rate_limit_exceeded', {
      identifier: identifier.substring(0, 10) + '***',
      attempts: record.count,
      retryAfter
    })

    return {
      allowed: false,
      remaining: 0,
      resetTime: record.resetTime,
      retryAfter
    }
  }

  // Increment count
  record.count++
  rateLimitStore.set(key, record)

  return {
    allowed: true,
    remaining: maxAttempts - record.count,
    resetTime: record.resetTime
  }
}

/**
 * Complete session refresh implementation with rotation and cleanup
 */
export async function refreshSession(
  oldSessionId: string,
  request?: Request
): Promise<{
  success: boolean
  newSessionId?: string
  sessionData?: {
    userId: string
    email: string
    role: string
    expiresAt: Date
    csrfToken: string
  }
  error?: string
}> {
  const requestId = crypto.randomUUID()

  try {
    const validation = validateAuthInput({ sessionId: oldSessionId })
    if (!validation.valid) {
      logSecurityEvent('session_refresh_validation_failed', {
        requestId,
        errors: validation.errors
      })
      return {
        success: false,
        error: 'Invalid session ID format'
      }
    }

    // Check current session
    const session = await auth()
    if (!session?.user?.email) {
      logSecurityEvent('session_refresh_no_session', { requestId })
      return {
        success: false,
        error: 'No active session found'
      }
    }

    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, email: true, role: true }
    })

    if (!user) {
      logSecurityEvent('session_refresh_user_not_found', {
        requestId,
        email: session.user.email
      })
      return {
        success: false,
        error: 'User no longer exists'
      }
    }

    // Generate new session ID and data
    const newSessionId = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + SESSION_TIMEOUT)
    const csrfToken = generateCSRFToken(newSessionId)

    // Create session fingerprint for security
    const clientIp = request ? extractClientIp(request) : 'unknown'
    const userAgent = request?.headers.get('user-agent') || 'unknown'
    const sessionFingerprint = createSessionFingerprint(clientIp, userAgent)

    // Save session to database
    await saveSessionToStore({
      sessionId: newSessionId,
      userId: user.id,
      email: user.email,
      role: user.role,
      expiresAt,
      fingerprint: sessionFingerprint,
      clientIp,
      userAgent
    })

    // Invalidate old session
    await invalidateSession(oldSessionId)

    // Log successful refresh
    logSecurityEvent('session_refreshed', {
      requestId,
      userId: user.id,
      oldSessionId: oldSessionId.substring(0, 8) + '***',
      newSessionId: newSessionId.substring(0, 8) + '***',
      clientIp
    })

    return {
      success: true,
      newSessionId,
      sessionData: {
        userId: user.id,
        email: user.email,
        role: user.role,
        expiresAt,
        csrfToken
      }
    }
  } catch (error) {
    logSecurityEvent('session_refresh_error', {
      requestId,
      error: error instanceof Error ? error.message : 'Unknown error'
    })

    return {
      success: false,
      error: 'Session refresh failed'
    }
  } finally {
    await prisma.$disconnect()
  }
}

/**
 * Validate session timeout with configurable expiry
 */
export function validateSessionTimeout(
  sessionStart: Date,
  lastActivity: Date,
  maxIdleTime: number = 30 * 60 * 1000 // 30 minutes default
): {
  isValid: boolean
  reason?: string
  timeRemaining?: number
} {
  const now = Date.now()
  const sessionAge = now - sessionStart.getTime()
  const idleTime = now - lastActivity.getTime()

  if (sessionAge > SESSION_TIMEOUT) {
    return {
      isValid: false,
      reason: 'session_expired',
      timeRemaining: 0
    }
  }

  if (idleTime > maxIdleTime) {
    return {
      isValid: false,
      reason: 'idle_timeout',
      timeRemaining: 0
    }
  }

  return {
    isValid: true,
    timeRemaining: Math.min(SESSION_TIMEOUT - sessionAge, maxIdleTime - idleTime)
  }
}

/**
 * Track user activity for session management
 */
export async function trackUserActivity(
  userId: string,
  sessionId: string,
  activity: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  try {
    const activityData = {
      userId,
      sessionId: sessionId.substring(0, 8) + '***', // Masked for privacy
      activity,
      timestamp: new Date().toISOString(),
      metadata: metadata || {}
    }

    // Save to user activity table
    const activityPrisma = new PrismaClient()
    try {
      await activityPrisma.userActivity.create({
        data: {
          userId,
          sessionId,
          activity,
          metadata: JSON.parse(JSON.stringify(metadata || {})),
          // Extract common fields from metadata if available
          path: (metadata as Record<string, unknown>)?.path as string || null,
          method: (metadata as Record<string, unknown>)?.method as string || null,
          clientIp: (metadata as Record<string, unknown>)?.clientIp as string || null,
          userAgent: (metadata as Record<string, unknown>)?.userAgent as string || null
        }
      })
    } catch (dbError) {
      console.error('Failed to save user activity to database:', dbError)
    } finally {
      await activityPrisma.$disconnect()
    }

    logSecurityEvent('user_activity', activityData)
  } catch (error) {
    console.error('Failed to track user activity:', error)
    // Don't throw - activity tracking failure shouldn't break user flow
  }
}

/**
 * Invalidate sessions across multiple devices
 */
export async function invalidateAllUserSessions(
  userId: string,
  excludeSessionId?: string
): Promise<{ invalidatedCount: number }> {
  const sessionPrisma = new PrismaClient()

  try {
    // Invalidate all user sessions except the excluded one
    const result = await sessionPrisma.session.updateMany({
      where: {
        userId,
        isActive: true,
        sessionId: excludeSessionId ? { not: excludeSessionId } : undefined
      },
      data: { isActive: false }
    })

    logSecurityEvent('sessions_invalidated', {
      userId,
      excludeSessionId: excludeSessionId?.substring(0, 8) + '***',
      reason: 'user_requested',
      invalidatedCount: result.count
    })

    return { invalidatedCount: result.count }
  } catch (error) {
    logSecurityEvent('session_invalidation_failed', {
      userId,
      error: error instanceof Error ? error.message : 'Unknown error'
    })
    throw error
  } finally {
    await sessionPrisma.$disconnect()
  }
}

/**
 * Detect suspicious activity patterns
 */
export function detectSuspiciousActivity(
  activities: Array<{
    timestamp: Date
    clientIp: string
    userAgent: string
    activity: string
  }>
): {
  isSuspicious: boolean
  reasons: string[]
  riskScore: number
} {
  const reasons: string[] = []
  let riskScore = 0

  // Check for rapid login attempts
  const loginAttempts = activities.filter(a => a.activity.includes('login'))
  if (loginAttempts.length > 5) {
    reasons.push('rapid_login_attempts')
    riskScore += 30
  }

  // Check for multiple IP addresses
  const uniqueIps = new Set(activities.map(a => a.clientIp))
  if (uniqueIps.size > 3) {
    reasons.push('multiple_ip_addresses')
    riskScore += 25
  }

  // Check for multiple user agents
  const uniqueUserAgents = new Set(activities.map(a => a.userAgent))
  if (uniqueUserAgents.size > 2) {
    reasons.push('multiple_user_agents')
    riskScore += 20
  }

  // Check for unusual time patterns (activity outside normal hours)
  const nightTimeActivities = activities.filter(a => {
    const hour = a.timestamp.getHours()
    return hour < 6 || hour > 23
  })
  if (nightTimeActivities.length > activities.length * 0.5) {
    reasons.push('unusual_time_pattern')
    riskScore += 15
  }

  return {
    isSuspicious: riskScore > 50,
    reasons,
    riskScore
  }
}

/**
 * Enhanced security headers for production
 */
export function addSecurityHeaders(response: NextResponse): NextResponse {
  // Basic security headers
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')

  // HSTS (HTTP Strict Transport Security)
  if (process.env.NODE_ENV === 'production') {
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  }

  // Content Security Policy
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'", // Adjust based on your needs
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-ancestors 'none'"
  ].join('; ')

  response.headers.set('Content-Security-Policy', csp)

  return response
}

/**
 * Database connection pooling and cleanup
 */
export class DatabaseManager {
  private static instance: DatabaseManager
  private connectionPool: PrismaClient[]
  private maxConnections: number = 10

  private constructor() {
    this.connectionPool = []
  }

  static getInstance(): DatabaseManager {
    if (!DatabaseManager.instance) {
      DatabaseManager.instance = new DatabaseManager()
    }
    return DatabaseManager.instance
  }

  async getConnection(): Promise<PrismaClient> {
    if (this.connectionPool.length > 0) {
      return this.connectionPool.pop()!
    }

    if (this.connectionPool.length < this.maxConnections) {
      return new PrismaClient()
    }

    // Wait for a connection to become available
    return new Promise((resolve) => {
      const checkForConnection = () => {
        if (this.connectionPool.length > 0) {
          resolve(this.connectionPool.pop()!)
        } else {
          setTimeout(checkForConnection, 100)
        }
      }
      checkForConnection()
    })
  }

  async releaseConnection(connection: PrismaClient): Promise<void> {
    if (this.connectionPool.length < this.maxConnections) {
      this.connectionPool.push(connection)
    } else {
      await connection.$disconnect()
    }
  }

  async cleanup(): Promise<void> {
    await Promise.all(
      this.connectionPool.map(connection => connection.$disconnect())
    )
    this.connectionPool = []
  }
}

/**
 * Production-ready authentication middleware
 */
export async function authMiddleware(request: Request): Promise<{
  success: boolean
  user?: AuthUser
  response?: NextResponse
  error?: string
}> {
  try {
    // Check rate limiting first
    const clientIp = extractClientIp(request)
    const rateLimitResult = await checkRateLimitEnhanced(clientIp)

    if (!rateLimitResult.allowed) {
      const response = createErrorResponse(
        'Too many requests. Please try again later.',
        429
      )
      response.headers.set('Retry-After', rateLimitResult.retryAfter?.toString() || '900')

      return {
        success: false,
        response: addSecurityHeaders(response),
        error: 'Rate limited'
      }
    }

    // Check authentication
    const authResult = await checkAuthFromRequest(request)

    if (!authResult.success) {
      const failedResult = authResult as { success: false; error: string; status: number }
      const response = createErrorResponse(failedResult.error, failedResult.status)
      return {
        success: false,
        response: addSecurityHeaders(response),
        error: failedResult.error
      }
    }

    // Track user activity
    await trackUserActivity(
      authResult.user.id,
      authResult.requestId,
      `${request.method} ${new URL(request.url).pathname}`,
      {
        clientIp: authResult.clientIp,
        userAgent: request.headers.get('user-agent') || 'unknown'
      }
    )

    return {
      success: true,
      user: authResult.user
    }
  } catch (error) {
    logSecurityEvent('auth_middleware_error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      url: request.url,
      method: request.method
    })

    const response = createErrorResponse('Authentication service unavailable', 500)
    return {
      success: false,
      response: addSecurityHeaders(response),
      error: 'Internal error'
    }
  }
}
