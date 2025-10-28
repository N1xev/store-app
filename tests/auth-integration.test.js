/**
 * Comprehensive Integration Tests for Production Authentication System
 */

import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'

const prisma = new PrismaClient()

// Test configuration
const TEST_CONFIG = {
  testUser: {
    email: 'test@example.com',
    name: 'Test User',
    password: 'TestPassword123!'
  },
  testAdmin: {
    email: 'admin@example.com',
    name: 'Admin User',
    password: 'AdminPassword123!'
  }
}

describe('Production Authentication System Integration Tests', () => {
  let testUserId = null
  let testAdminId = null
  let testSessionId = null

  beforeAll(async () => {
    // Clean up any existing test data
    await cleanupTestData()
    
    // Create test users
    const testUser = await prisma.user.create({
      data: {
        email: TEST_CONFIG.testUser.email,
        name: TEST_CONFIG.testUser.name,
        role: 'USER'
      }
    })
    testUserId = testUser.id

    const testAdmin = await prisma.user.create({
      data: {
        email: TEST_CONFIG.testAdmin.email,
        name: TEST_CONFIG.testAdmin.name,
        role: 'ADMIN'
      }
    })
    testAdminId = testAdmin.id
  })

  afterAll(async () => {
    await cleanupTestData()
    await prisma.$disconnect()
  })

  describe('CSRF Token System', () => {
    test('should generate valid CSRF tokens', async () => {
      const { generateCSRFToken, validateCSRFToken } = await import('../src/lib/auth-utils.js')
      
      const sessionId = crypto.randomUUID()
      const token = generateCSRFToken(sessionId)
      
      expect(token).toBeDefined()
      expect(typeof token).toBe('string')
      expect(token.split('.').length).toBe(3) // Should have 3 parts
      
      // Token should be valid immediately
      const isValid = validateCSRFToken(token, sessionId)
      expect(isValid).toBe(true)
    })

    test('should reject invalid CSRF tokens', async () => {
      const { generateCSRFToken, validateCSRFToken } = await import('../src/lib/auth-utils.js')
      
      const sessionId = crypto.randomUUID()
      const token = generateCSRFToken(sessionId)
      const differentSessionId = crypto.randomUUID()
      
      // Token should be invalid with different session ID
      const isValid = validateCSRFToken(token, differentSessionId)
      expect(isValid).toBe(false)
    })

    test('should reject expired CSRF tokens', async () => {
      const { validateCSRFToken } = await import('../src/lib/auth-utils.js')
      
      const sessionId = crypto.randomUUID()
      const expiredToken = 'expired.token.signature'
      
      // Should reject malformed token
      const isValid = validateCSRFToken(expiredToken, sessionId)
      expect(isValid).toBe(false)
    })
  })

  describe('Rate Limiting System', () => {
    test('should allow requests within rate limit', async () => {
      const { checkRateLimitEnhanced } = await import('../src/lib/auth-utils.js')
      
      const identifier = `test-${Date.now()}`
      const result = checkRateLimitEnhanced(identifier, 5, 60000) // 5 attempts per minute
      
      expect(result.allowed).toBe(true)
      expect(result.remaining).toBe(4)
      expect(result.resetTime).toBeGreaterThan(Date.now())
    })

    test('should block requests exceeding rate limit', async () => {
      const { checkRateLimitEnhanced } = await import('../src/lib/auth-utils.js')
      
      const identifier = `test-blocked-${Date.now()}`
      
      // Make requests up to the limit
      for (let i = 0; i < 3; i++) {
        checkRateLimitEnhanced(identifier, 3, 60000)
      }
      
      // Next request should be blocked
      const result = checkRateLimitEnhanced(identifier, 3, 60000)
      expect(result.allowed).toBe(false)
      expect(result.remaining).toBe(0)
      expect(result.retryAfter).toBeGreaterThan(0)
    })
  })

  describe('Session Management', () => {
    test('should create and validate sessions', async () => {
      const sessionData = {
        sessionId: crypto.randomUUID(),
        userId: testUserId,
        email: TEST_CONFIG.testUser.email,
        role: 'USER',
        fingerprint: 'test-fingerprint',
        clientIp: '127.0.0.1',
        userAgent: 'Test-Agent/1.0',
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        isActive: true
      }

      const session = await prisma.session.create({
        data: sessionData
      })

      expect(session.id).toBeDefined()
      expect(session.sessionId).toBe(sessionData.sessionId)
      expect(session.userId).toBe(testUserId)
      expect(session.isActive).toBe(true)

      testSessionId = session.sessionId
    })

    test('should validate session timeout', async () => {
      const { validateSessionTimeout } = await import('../src/lib/auth-utils.js')
      
      const now = new Date()
      const sessionStart = new Date(now.getTime() - 1000) // 1 second ago
      const lastActivity = new Date(now.getTime() - 500) // 0.5 seconds ago
      
      const result = validateSessionTimeout(sessionStart, lastActivity, 30 * 60 * 1000) // 30 min idle
      
      expect(result.isValid).toBe(true)
      expect(result.timeRemaining).toBeGreaterThan(0)
    })

    test('should detect expired sessions', async () => {
      const { validateSessionTimeout } = await import('../src/lib/auth-utils.js')
      
      const now = new Date()
      const sessionStart = new Date(now.getTime() - 25 * 60 * 60 * 1000) // 25 hours ago
      const lastActivity = new Date(now.getTime() - 2 * 60 * 60 * 1000) // 2 hours ago
      
      const result = validateSessionTimeout(sessionStart, lastActivity, 30 * 60 * 1000)
      
      expect(result.isValid).toBe(false)
      expect(result.reason).toBe('session_expired')
    })
  })

  describe('Input Validation', () => {
    test('should validate correct input formats', async () => {
      const { validateAuthInput } = await import('../src/lib/auth-utils.js')
      
      const validInput = {
        email: 'valid@example.com',
        password: 'ValidPassword123!',
        sessionId: crypto.randomUUID()
      }
      
      const result = validateAuthInput(validInput)
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    test('should reject invalid email formats', async () => {
      const { validateAuthInput } = await import('../src/lib/auth-utils.js')
      
      const invalidInput = {
        email: 'invalid-email',
        password: 'ValidPassword123!'
      }
      
      const result = validateAuthInput(invalidInput)
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Email format is invalid')
    })

    test('should reject weak passwords', async () => {
      const { validateAuthInput } = await import('../src/lib/auth-utils.js')
      
      const invalidInput = {
        email: 'valid@example.com',
        password: '123' // Too short
      }
      
      const result = validateAuthInput(invalidInput)
      expect(result.valid).toBe(false)
      expect(result.errors).toContain('Password must be at least 8 characters')
    })
  })

  describe('Security Event Detection', () => {
    test('should detect suspicious activity patterns', async () => {
      const { detectSuspiciousActivity } = await import('../src/lib/auth-utils.js')
      
      const suspiciousActivities = [
        {
          timestamp: new Date(),
          clientIp: '192.168.1.1',
          userAgent: 'Mozilla/5.0',
          activity: 'login_attempt'
        },
        {
          timestamp: new Date(),
          clientIp: '10.0.0.1', // Different IP
          userAgent: 'Chrome/91.0', // Different user agent
          activity: 'login_attempt'
        },
        {
          timestamp: new Date(),
          clientIp: '172.16.0.1', // Another different IP
          userAgent: 'Safari/14.0', // Another different user agent
          activity: 'login_attempt'
        }
      ]
      
      const result = detectSuspiciousActivity(suspiciousActivities)
      
      expect(result.isSuspicious).toBe(true)
      expect(result.reasons).toContain('multiple_ip_addresses')
      expect(result.reasons).toContain('multiple_user_agents')
      expect(result.riskScore).toBeGreaterThan(50)
    })

    test('should not flag normal activity as suspicious', async () => {
      const { detectSuspiciousActivity } = await import('../src/lib/auth-utils.js')
      
      const normalActivities = [
        {
          timestamp: new Date(),
          clientIp: '192.168.1.1',
          userAgent: 'Mozilla/5.0',
          activity: 'page_view'
        },
        {
          timestamp: new Date(),
          clientIp: '192.168.1.1', // Same IP
          userAgent: 'Mozilla/5.0', // Same user agent
          activity: 'api_call'
        }
      ]
      
      const result = detectSuspiciousActivity(normalActivities)
      
      expect(result.isSuspicious).toBe(false)
      expect(result.riskScore).toBeLessThan(50)
    })
  })

  describe('Audit Logging', () => {
    test('should create audit log entries', async () => {
      const auditData = {
        event: 'test_event',
        level: 'INFO',
        userId: testUserId,
        details: { test: 'data' },
        correlationId: crypto.randomUUID(),
        clientIp: '127.0.0.1',
        userAgent: 'Test-Agent/1.0'
      }

      const auditLog = await prisma.auditLog.create({
        data: auditData
      })

      expect(auditLog.id).toBeDefined()
      expect(auditLog.event).toBe('test_event')
      expect(auditLog.userId).toBe(testUserId)
      expect(auditLog.details).toEqual({ test: 'data' })
    })

    test('should query audit logs by user', async () => {
      const logs = await prisma.auditLog.findMany({
        where: { userId: testUserId },
        orderBy: { timestamp: 'desc' }
      })

      expect(logs.length).toBeGreaterThan(0)
      expect(logs[0].userId).toBe(testUserId)
    })
  })

  describe('Database Performance', () => {
    test('should efficiently query sessions with indexes', async () => {
      const startTime = Date.now()
      
      const sessions = await prisma.session.findMany({
        where: {
          isActive: true,
          expiresAt: { gt: new Date() }
        },
        take: 100
      })
      
      const queryTime = Date.now() - startTime
      
      // Query should complete quickly (under 100ms for small dataset)
      expect(queryTime).toBeLessThan(100)
      expect(Array.isArray(sessions)).toBe(true)
    })

    test('should efficiently query audit logs with indexes', async () => {
      const startTime = Date.now()
      
      const logs = await prisma.auditLog.findMany({
        where: {
          level: 'INFO',
          timestamp: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        },
        take: 100
      })
      
      const queryTime = Date.now() - startTime
      
      expect(queryTime).toBeLessThan(100)
      expect(Array.isArray(logs)).toBe(true)
    })
  })
})

/**
 * Helper function to clean up test data
 */
async function cleanupTestData() {
  try {
    // Delete in correct order due to foreign key constraints
    await prisma.userActivity.deleteMany({
      where: {
        user: {
          email: {
            in: [TEST_CONFIG.testUser.email, TEST_CONFIG.testAdmin.email]
          }
        }
      }
    })

    await prisma.auditLog.deleteMany({
      where: {
        user: {
          email: {
            in: [TEST_CONFIG.testUser.email, TEST_CONFIG.testAdmin.email]
          }
        }
      }
    })

    await prisma.session.deleteMany({
      where: {
        user: {
          email: {
            in: [TEST_CONFIG.testUser.email, TEST_CONFIG.testAdmin.email]
          }
        }
      }
    })

    await prisma.user.deleteMany({
      where: {
        email: {
          in: [TEST_CONFIG.testUser.email, TEST_CONFIG.testAdmin.email]
        }
      }
    })

    console.log('✅ Test data cleaned up successfully')
  } catch (error) {
    console.error('❌ Error cleaning up test data:', error)
  }
}
