/**
 * Security Testing Scripts for Production Authentication System
 * Run with: ts-node scripts/security-tests.ts
 */

import crypto from 'crypto'

// Type definitions
interface TestConfig {
  baseUrl: string
  webhookToken: string
  testDuration: number
  concurrentUsers: number
}

interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetTime: number
  retryAfter?: number
}

interface ValidationResult {
  valid: boolean
  errors?: string[]
}

interface SessionValidationResult {
  isValid: boolean
  reason?: string
}

interface Activity {
  timestamp: Date
  clientIp: string
  userAgent: string
  activity: string
}

interface SuspiciousActivityResult {
  isSuspicious: boolean
  riskScore?: number
  reasons?: string[]
}

// Test configuration
const TEST_CONFIG: TestConfig = {
  baseUrl: process.env.TEST_BASE_URL || 'http://localhost:3000',
  webhookToken: process.env.SECURITY_WEBHOOK_TOKEN || 'test-token',
  testDuration: 30000, // 30 seconds
  concurrentUsers: 10
}

console.log('🔒 Starting Security Testing Suite...\n')

/**
 * Test 1: CSRF Protection
 */
async function testCSRFProtection(): Promise<boolean> {
  console.log('1. Testing CSRF Protection...')
  
  try {
    // Import auth utilities
    const authUtils = await import('../src/lib/auth-utils')
    
    // Test valid CSRF token
    const sessionId: string = crypto.randomUUID()
    const validToken: string = authUtils.generateCSRFToken(sessionId)
    const isValid: boolean = authUtils.validateCSRFToken(validToken, sessionId)
    
    if (isValid) {
      console.log('   ✅ Valid CSRF token accepted')
    } else {
      console.log('   ❌ Valid CSRF token rejected')
      return false
    }
    
    // Test invalid CSRF token
    const invalidToken: string = 'invalid.token.signature'
    const isInvalid: boolean = authUtils.validateCSRFToken(invalidToken, sessionId)
    
    if (!isInvalid) {
      console.log('   ✅ Invalid CSRF token rejected')
    } else {
      console.log('   ❌ Invalid CSRF token accepted')
      return false
    }
    
    // Test token with wrong session ID
    const wrongSessionId: string = crypto.randomUUID()
    const isWrongSession: boolean = authUtils.validateCSRFToken(validToken, wrongSessionId)
    
    if (!isWrongSession) {
      console.log('   ✅ CSRF token with wrong session ID rejected')
    } else {
      console.log('   ❌ CSRF token with wrong session ID accepted')
      return false
    }
    
    console.log('   🎉 CSRF Protection: PASSED\n')
    return true
    
  } catch (error) {
    const err = error as Error
    console.log(`   ❌ CSRF Protection test failed: ${err.message}\n`)
    return false
  }
}

/**
 * Test 2: Rate Limiting
 */
async function testRateLimiting(): Promise<boolean> {
  console.log('2. Testing Rate Limiting...')
  
  try {
    const authUtils = await import('../src/lib/auth-utils')
    const testIdentifier: string = `security-test-${Date.now()}`
    const maxAttempts: number = 5
    const windowMs: number = 60000 // 1 minute
    
    // Test normal requests within limit
    let allowedCount: number = 0
    for (let i = 0; i < maxAttempts; i++) {
      const result: RateLimitResult = await authUtils.checkRateLimitEnhanced(testIdentifier, maxAttempts, windowMs)
      if (result.allowed) {
        allowedCount++
      }
    }
    
    if (allowedCount === maxAttempts) {
      console.log(`   ✅ ${maxAttempts} requests within limit allowed`)
    } else {
      console.log(`   ❌ Expected ${maxAttempts} allowed, got ${allowedCount}`)
      return false
    }
    
    // Test request exceeding limit
    const blockedResult: RateLimitResult = await authUtils.checkRateLimitEnhanced(testIdentifier, maxAttempts, windowMs)
    if (!blockedResult.allowed) {
      console.log('   ✅ Request exceeding limit blocked')
      console.log(`   ⏰ Retry after: ${blockedResult.retryAfter} seconds`)
    } else {
      console.log('   ❌ Request exceeding limit was allowed')
      return false
    }
    
    console.log('   🎉 Rate Limiting: PASSED\n')
    return true
    
  } catch (error) {
    const err = error as Error
    console.log(`   ❌ Rate Limiting test failed: ${err.message}\n`)
    return false
  }
}

/**
 * Test 3: Input Validation
 */
async function testInputValidation(): Promise<boolean> {
  console.log('3. Testing Input Validation...')
  
  try {
    const authUtils = await import('../src/lib/auth-utils')
    
    // Test valid inputs
    const validInputs: Record<string, string> = {
      email: 'test@example.com',
      password: 'ValidPassword123!',
      sessionId: crypto.randomUUID(),
      token: 'valid.token.string'
    }
    
    const validResult: ValidationResult = authUtils.validateAuthInput(validInputs)
    if (validResult.valid) {
      console.log('   ✅ Valid inputs accepted')
    } else {
      console.log('   ❌ Valid inputs rejected:', validResult.errors)
      return false
    }
    
    // Test invalid email
    const invalidEmail: ValidationResult = authUtils.validateAuthInput({ email: 'invalid-email' })
    if (!invalidEmail.valid && invalidEmail.errors?.some((e: string) => e.includes('Email format'))) {
      console.log('   ✅ Invalid email rejected')
    } else {
      console.log('   ❌ Invalid email accepted')
      return false
    }
    
    // Test weak password
    const weakPassword: ValidationResult = authUtils.validateAuthInput({ password: '123' })
    if (!weakPassword.valid && weakPassword.errors?.some((e: string) => e.includes('Password must be'))) {
      console.log('   ✅ Weak password rejected')
    } else {
      console.log('   ❌ Weak password accepted')
      return false
    }
    
    // Test oversized inputs
    const oversizedEmail: string = 'a'.repeat(300) + '@example.com'
    const oversizedResult: ValidationResult = authUtils.validateAuthInput({ email: oversizedEmail })
    if (!oversizedResult.valid) {
      console.log('   ✅ Oversized inputs rejected')
    } else {
      console.log('   ❌ Oversized inputs accepted')
      return false
    }
    
    console.log('   🎉 Input Validation: PASSED\n')
    return true
    
  } catch (error) {
    const err = error as Error
    console.log(`   ❌ Input Validation test failed: ${err.message}\n`)
    return false
  }
}

/**
 * Test 4: Session Security
 */
async function testSessionSecurity(): Promise<boolean> {
  console.log('4. Testing Session Security...')
  
  try {
    const authUtils = await import('../src/lib/auth-utils')
    
    // Test session timeout validation
    const now: Date = new Date()
    const recentSession: Date = new Date(now.getTime() - 1000) // 1 second ago
    const recentActivity: Date = new Date(now.getTime() - 500) // 0.5 seconds ago
    
    const validSession: SessionValidationResult = authUtils.validateSessionTimeout(recentSession, recentActivity, 30 * 60 * 1000)
    if (validSession.isValid) {
      console.log('   ✅ Valid session accepted')
    } else {
      console.log('   ❌ Valid session rejected')
      return false
    }
    
    // Test expired session
    const oldSession: Date = new Date(now.getTime() - 25 * 60 * 60 * 1000) // 25 hours ago
    const oldActivity: Date = new Date(now.getTime() - 2 * 60 * 60 * 1000) // 2 hours ago
    
    const expiredSession: SessionValidationResult = authUtils.validateSessionTimeout(oldSession, oldActivity, 30 * 60 * 1000)
    if (!expiredSession.isValid && expiredSession.reason === 'session_expired') {
      console.log('   ✅ Expired session rejected')
    } else {
      console.log('   ❌ Expired session accepted')
      return false
    }
    
    // Test idle timeout
    const idleActivity: Date = new Date(now.getTime() - 45 * 60 * 1000) // 45 minutes ago
    const idleSession: SessionValidationResult = authUtils.validateSessionTimeout(recentSession, idleActivity, 30 * 60 * 1000)
    if (!idleSession.isValid && idleSession.reason === 'idle_timeout') {
      console.log('   ✅ Idle session rejected')
    } else {
      console.log('   ❌ Idle session accepted')
      return false
    }
    
    console.log('   🎉 Session Security: PASSED\n')
    return true
    
  } catch (error) {
    const err = error as Error
    console.log(`   ❌ Session Security test failed: ${err.message}\n`)
    return false
  }
}

/**
 * Test 5: Suspicious Activity Detection
 */
async function testSuspiciousActivityDetection(): Promise<boolean> {
  console.log('5. Testing Suspicious Activity Detection...')
  
  try {
    const authUtils = await import('../src/lib/auth-utils')
    
    // Test normal activity (should not be flagged)
    const normalActivities: Activity[] = [
      {
        timestamp: new Date(),
        clientIp: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
        activity: 'page_view'
      },
      {
        timestamp: new Date(),
        clientIp: '192.168.1.1',
        userAgent: 'Mozilla/5.0',
        activity: 'api_call'
      }
    ]
    
    const normalResult: SuspiciousActivityResult = authUtils.detectSuspiciousActivity(normalActivities)
    if (!normalResult.isSuspicious) {
      console.log('   ✅ Normal activity not flagged as suspicious')
    } else {
      console.log('   ❌ Normal activity flagged as suspicious')
      return false
    }
    
    // Test suspicious activity (multiple IPs and user agents)
    const suspiciousActivities: Activity[] = [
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
      },
      {
        timestamp: new Date(),
        clientIp: '203.0.113.1', // Yet another IP
        userAgent: 'Edge/91.0', // Yet another user agent
        activity: 'login_attempt'
      }
    ]
    
    const suspiciousResult: SuspiciousActivityResult = authUtils.detectSuspiciousActivity(suspiciousActivities)
    if (suspiciousResult.isSuspicious && suspiciousResult.riskScore && suspiciousResult.riskScore > 50) {
      console.log('   ✅ Suspicious activity detected')
      console.log(`   🎯 Risk score: ${suspiciousResult.riskScore}`)
      console.log(`   📋 Reasons: ${suspiciousResult.reasons?.join(', ')}`)
    } else {
      console.log('   ❌ Suspicious activity not detected')
      return false
    }
    
    console.log('   🎉 Suspicious Activity Detection: PASSED\n')
    return true
    
  } catch (error) {
    const err = error as Error
    console.log(`   ❌ Suspicious Activity Detection test failed: ${err.message}\n`)
    return false
  }
}

/**
 * Test 6: Security Headers
 */
async function testSecurityHeaders(): Promise<boolean> {
  console.log('6. Testing Security Headers...')
  
  try {
    const response: Response = await fetch(`${TEST_CONFIG.baseUrl}/api/health?secret=test`)
    
    const requiredHeaders: string[] = [
      'x-content-type-options',
      'x-frame-options',
      'x-xss-protection',
      'referrer-policy',
      'permissions-policy'
    ]
    
    let headersPassed: number = 0
    for (const header of requiredHeaders) {
      if (response.headers.get(header)) {
        console.log(`   ✅ ${header}: ${response.headers.get(header)}`)
        headersPassed++
      } else {
        console.log(`   ❌ Missing header: ${header}`)
      }
    }
    
    if (headersPassed === requiredHeaders.length) {
      console.log('   🎉 Security Headers: PASSED\n')
      return true
    } else {
      console.log(`   ❌ Security Headers: ${headersPassed}/${requiredHeaders.length} passed\n`)
      return false
    }
    
  } catch (error) {
    const err = error as Error
    console.log(`   ❌ Security Headers test failed: ${err.message}\n`)
    return false
  }
}

/**
 * Test 7: Webhook Security
 */
async function testWebhookSecurity(): Promise<boolean> {
  console.log('7. Testing Webhook Security...')
  
  try {
    // Test webhook without authentication
    const unauthResponse: Response = await fetch(`${TEST_CONFIG.baseUrl}/api/security-logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ test: 'data' })
    })
    
    if (unauthResponse.status === 401) {
      console.log('   ✅ Unauthenticated webhook request rejected')
    } else {
      console.log('   ❌ Unauthenticated webhook request accepted')
      return false
    }
    
    // Test webhook with invalid token
    const invalidTokenResponse: Response = await fetch(`${TEST_CONFIG.baseUrl}/api/security-logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer invalid-token'
      },
      body: JSON.stringify({ test: 'data' })
    })
    
    if (invalidTokenResponse.status === 401) {
      console.log('   ✅ Invalid token webhook request rejected')
    } else {
      console.log('   ❌ Invalid token webhook request accepted')
      return false
    }
    
    // Test webhook with valid token but invalid payload
    const invalidPayloadResponse: Response = await fetch(`${TEST_CONFIG.baseUrl}/api/security-logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TEST_CONFIG.webhookToken}`
      },
      body: JSON.stringify({ invalid: 'payload' })
    })
    
    if (invalidPayloadResponse.status === 400) {
      console.log('   ✅ Invalid payload webhook request rejected')
    } else {
      console.log('   ❌ Invalid payload webhook request accepted')
      return false
    }
    
    console.log('   🎉 Webhook Security: PASSED\n')
    return true
    
  } catch (error) {
    const err = error as Error
    console.log(`   ❌ Webhook Security test failed: ${err.message}\n`)
    return false
  }
}

/**
 * Run all security tests
 */
async function runSecurityTests(): Promise<boolean> {
  const tests: Array<() => Promise<boolean>> = [
    testCSRFProtection,
    testRateLimiting,
    testInputValidation,
    testSessionSecurity,
    testSuspiciousActivityDetection,
    testSecurityHeaders,
    testWebhookSecurity
  ]
  
  let passedTests: number = 0
  const totalTests: number = tests.length
  
  for (const test of tests) {
    const passed: boolean = await test()
    if (passed) passedTests++
  }
  
  console.log('🔒 Security Testing Summary:')
  console.log(`✅ Passed: ${passedTests}/${totalTests}`)
  console.log(`❌ Failed: ${totalTests - passedTests}/${totalTests}`)
  
  if (passedTests === totalTests) {
    console.log('🎉 All security tests PASSED! System is ready for production.')
  } else {
    console.log('⚠️  Some security tests FAILED. Please review and fix issues before production deployment.')
  }
  
  return passedTests === totalTests
}

// Run the tests
runSecurityTests().catch(console.error)