/**
 * Load Testing Script for Production Authentication System
 * Tests performance under production-like conditions
 * Run with: node scripts/load-test.js
 */

import crypto from 'crypto'

// Load test configuration
const LOAD_TEST_CONFIG = {
  baseUrl: process.env.TEST_BASE_URL || 'http://localhost:3000',
  concurrentUsers: parseInt(process.env.CONCURRENT_USERS) || 50,
  testDuration: parseInt(process.env.TEST_DURATION) || 60000, // 60 seconds
  rampUpTime: parseInt(process.env.RAMP_UP_TIME) || 10000, // 10 seconds
  endpoints: [
    '/api/health',
    '/api/products',
    '/api/categories',
    '/shop',
    '/categories'
  ]
}

console.log('🚀 Starting Load Testing Suite...')
console.log(`📊 Configuration:`)
console.log(`   Base URL: ${LOAD_TEST_CONFIG.baseUrl}`)
console.log(`   Concurrent Users: ${LOAD_TEST_CONFIG.concurrentUsers}`)
console.log(`   Test Duration: ${LOAD_TEST_CONFIG.testDuration}ms`)
console.log(`   Ramp Up Time: ${LOAD_TEST_CONFIG.rampUpTime}ms`)
console.log('')

// Performance metrics
const metrics = {
  totalRequests: 0,
  successfulRequests: 0,
  failedRequests: 0,
  responseTimes: [],
  errors: {},
  startTime: null,
  endTime: null
}

/**
 * Simulate a user session
 */
async function simulateUserSession(userId) {
  const sessionMetrics = {
    requests: 0,
    errors: 0,
    responseTimes: []
  }

  const startTime = Date.now()
  const endTime = startTime + LOAD_TEST_CONFIG.testDuration

  while (Date.now() < endTime) {
    try {
      // Random endpoint selection
      const endpoint = LOAD_TEST_CONFIG.endpoints[
        Math.floor(Math.random() * LOAD_TEST_CONFIG.endpoints.length)
      ]

      const requestStart = Date.now()
      const response = await fetch(`${LOAD_TEST_CONFIG.baseUrl}${endpoint}`, {
        headers: {
          'User-Agent': `LoadTest-User-${userId}`,
          'Accept': 'application/json,text/html,application/xhtml+xml',
          'Cache-Control': 'no-cache'
        }
      })

      const responseTime = Date.now() - requestStart
      
      // Update metrics
      metrics.totalRequests++
      sessionMetrics.requests++
      sessionMetrics.responseTimes.push(responseTime)
      metrics.responseTimes.push(responseTime)

      if (response.ok) {
        metrics.successfulRequests++
      } else {
        metrics.failedRequests++
        sessionMetrics.errors++
        
        const errorKey = `${response.status}_${endpoint}`
        metrics.errors[errorKey] = (metrics.errors[errorKey] || 0) + 1
      }

      // Random delay between requests (0.5-2 seconds)
      const delay = Math.random() * 1500 + 500
      await new Promise(resolve => setTimeout(resolve, delay))

    } catch (error) {
      metrics.failedRequests++
      sessionMetrics.errors++
      
      const errorKey = `network_error_${error.message}`
      metrics.errors[errorKey] = (metrics.errors[errorKey] || 0) + 1
    }
  }

  return sessionMetrics
}

/**
 * Test authentication endpoints under load
 */
async function testAuthenticationLoad() {
  console.log('🔐 Testing Authentication Endpoints Under Load...')
  
  const authMetrics = {
    csrfGeneration: [],
    rateLimitChecks: [],
    inputValidation: []
  }

  try {
    // Import auth utilities
    const authUtils = await import('../src/lib/auth-utils.js')
    
    // Test CSRF token generation performance
    console.log('   Testing CSRF token generation...')
    const csrfStart = Date.now()
    for (let i = 0; i < 1000; i++) {
      const sessionId = crypto.randomUUID()
      const start = Date.now()
      authUtils.generateCSRFToken(sessionId)
      authMetrics.csrfGeneration.push(Date.now() - start)
    }
    const csrfTotal = Date.now() - csrfStart
    console.log(`   ✅ Generated 1000 CSRF tokens in ${csrfTotal}ms`)

    // Test rate limiting performance
    console.log('   Testing rate limiting performance...')
    const rateLimitStart = Date.now()
    for (let i = 0; i < 1000; i++) {
      const identifier = `load-test-${i}`
      const start = Date.now()
      authUtils.checkRateLimitEnhanced(identifier)
      authMetrics.rateLimitChecks.push(Date.now() - start)
    }
    const rateLimitTotal = Date.now() - rateLimitStart
    console.log(`   ✅ Performed 1000 rate limit checks in ${rateLimitTotal}ms`)

    // Test input validation performance
    console.log('   Testing input validation performance...')
    const validationStart = Date.now()
    for (let i = 0; i < 1000; i++) {
      const input = {
        email: `test${i}@example.com`,
        password: `Password${i}!`,
        sessionId: crypto.randomUUID()
      }
      const start = Date.now()
      authUtils.validateAuthInput(input)
      authMetrics.inputValidation.push(Date.now() - start)
    }
    const validationTotal = Date.now() - validationStart
    console.log(`   ✅ Performed 1000 input validations in ${validationTotal}ms`)

    // Calculate averages
    const avgCsrf = authMetrics.csrfGeneration.reduce((a, b) => a + b, 0) / authMetrics.csrfGeneration.length
    const avgRateLimit = authMetrics.rateLimitChecks.reduce((a, b) => a + b, 0) / authMetrics.rateLimitChecks.length
    const avgValidation = authMetrics.inputValidation.reduce((a, b) => a + b, 0) / authMetrics.inputValidation.length

    console.log(`   📊 Average CSRF generation time: ${avgCsrf.toFixed(2)}ms`)
    console.log(`   📊 Average rate limit check time: ${avgRateLimit.toFixed(2)}ms`)
    console.log(`   📊 Average input validation time: ${avgValidation.toFixed(2)}ms`)
    console.log('')

    return authMetrics

  } catch (error) {
    console.log(`   ❌ Authentication load test failed: ${error.message}`)
    return null
  }
}

/**
 * Test database performance under load
 */
async function testDatabaseLoad() {
  console.log('💾 Testing Database Performance Under Load...')
  
  try {
    const { PrismaClient } = await import('@prisma/client')
    const prisma = new PrismaClient()

    const dbMetrics = {
      queries: [],
      connections: 0
    }

    // Test concurrent database queries
    const queryPromises = []
    const queryCount = 100

    for (let i = 0; i < queryCount; i++) {
      const queryPromise = (async () => {
        const start = Date.now()
        try {
          // Simulate typical queries
          await Promise.all([
            prisma.product.count({ where: { isActive: true } }),
            prisma.category.count({ where: { isActive: true } }),
            prisma.user.count()
          ])
          dbMetrics.queries.push(Date.now() - start)
          dbMetrics.connections++
        } catch (error) {
          console.log(`   ⚠️  Database query failed: ${error.message}`)
        }
      })()
      
      queryPromises.push(queryPromise)
    }

    const dbStart = Date.now()
    await Promise.all(queryPromises)
    const dbTotal = Date.now() - dbStart

    await prisma.$disconnect()

    const avgQueryTime = dbMetrics.queries.reduce((a, b) => a + b, 0) / dbMetrics.queries.length
    const maxQueryTime = Math.max(...dbMetrics.queries)
    const minQueryTime = Math.min(...dbMetrics.queries)

    console.log(`   ✅ Executed ${queryCount} concurrent database queries in ${dbTotal}ms`)
    console.log(`   📊 Average query time: ${avgQueryTime.toFixed(2)}ms`)
    console.log(`   📊 Min query time: ${minQueryTime}ms`)
    console.log(`   📊 Max query time: ${maxQueryTime}ms`)
    console.log(`   📊 Successful connections: ${dbMetrics.connections}/${queryCount}`)
    console.log('')

    return dbMetrics

  } catch (error) {
    console.log(`   ❌ Database load test failed: ${error.message}`)
    return null
  }
}

/**
 * Run the main load test
 */
async function runLoadTest() {
  console.log('🔥 Starting Main Load Test...')
  
  metrics.startTime = Date.now()
  
  // Create user sessions with ramp-up
  const userPromises = []
  const rampUpDelay = LOAD_TEST_CONFIG.rampUpTime / LOAD_TEST_CONFIG.concurrentUsers

  for (let i = 0; i < LOAD_TEST_CONFIG.concurrentUsers; i++) {
    // Stagger user start times for realistic ramp-up
    setTimeout(() => {
      const userPromise = simulateUserSession(i + 1)
      userPromises.push(userPromise)
    }, i * rampUpDelay)
  }

  // Wait for ramp-up to complete
  await new Promise(resolve => setTimeout(resolve, LOAD_TEST_CONFIG.rampUpTime))
  
  console.log(`   🚀 ${LOAD_TEST_CONFIG.concurrentUsers} users ramped up`)
  console.log('   ⏳ Running load test...')

  // Wait for all users to complete
  await Promise.all(userPromises)
  
  metrics.endTime = Date.now()
  
  console.log('   ✅ Load test completed')
  console.log('')
}

/**
 * Generate performance report
 */
function generateReport(authMetrics, dbMetrics) {
  console.log('📊 LOAD TEST PERFORMANCE REPORT')
  console.log('=' .repeat(50))
  
  const duration = (metrics.endTime - metrics.startTime) / 1000
  const requestsPerSecond = metrics.totalRequests / duration
  const successRate = (metrics.successfulRequests / metrics.totalRequests) * 100
  
  // Response time statistics
  metrics.responseTimes.sort((a, b) => a - b)
  const avgResponseTime = metrics.responseTimes.reduce((a, b) => a + b, 0) / metrics.responseTimes.length
  const p50 = metrics.responseTimes[Math.floor(metrics.responseTimes.length * 0.5)]
  const p95 = metrics.responseTimes[Math.floor(metrics.responseTimes.length * 0.95)]
  const p99 = metrics.responseTimes[Math.floor(metrics.responseTimes.length * 0.99)]
  const maxResponseTime = Math.max(...metrics.responseTimes)
  
  console.log(`Test Duration: ${duration.toFixed(2)} seconds`)
  console.log(`Concurrent Users: ${LOAD_TEST_CONFIG.concurrentUsers}`)
  console.log('')
  
  console.log('REQUEST STATISTICS:')
  console.log(`Total Requests: ${metrics.totalRequests}`)
  console.log(`Successful Requests: ${metrics.successfulRequests}`)
  console.log(`Failed Requests: ${metrics.failedRequests}`)
  console.log(`Success Rate: ${successRate.toFixed(2)}%`)
  console.log(`Requests/Second: ${requestsPerSecond.toFixed(2)}`)
  console.log('')
  
  console.log('RESPONSE TIME STATISTICS:')
  console.log(`Average: ${avgResponseTime.toFixed(2)}ms`)
  console.log(`50th Percentile: ${p50}ms`)
  console.log(`95th Percentile: ${p95}ms`)
  console.log(`99th Percentile: ${p99}ms`)
  console.log(`Maximum: ${maxResponseTime}ms`)
  console.log('')
  
  if (Object.keys(metrics.errors).length > 0) {
    console.log('ERROR BREAKDOWN:')
    for (const [error, count] of Object.entries(metrics.errors)) {
      console.log(`${error}: ${count}`)
    }
    console.log('')
  }
  
  // Performance thresholds
  console.log('PERFORMANCE ASSESSMENT:')
  const assessments = []
  
  if (avgResponseTime < 200) {
    assessments.push('✅ Average response time: EXCELLENT')
  } else if (avgResponseTime < 500) {
    assessments.push('✅ Average response time: GOOD')
  } else {
    assessments.push('⚠️  Average response time: NEEDS IMPROVEMENT')
  }
  
  if (p95 < 1000) {
    assessments.push('✅ 95th percentile: EXCELLENT')
  } else if (p95 < 2000) {
    assessments.push('✅ 95th percentile: GOOD')
  } else {
    assessments.push('⚠️  95th percentile: NEEDS IMPROVEMENT')
  }
  
  if (successRate > 99) {
    assessments.push('✅ Success rate: EXCELLENT')
  } else if (successRate > 95) {
    assessments.push('✅ Success rate: GOOD')
  } else {
    assessments.push('❌ Success rate: POOR')
  }
  
  if (requestsPerSecond > 100) {
    assessments.push('✅ Throughput: EXCELLENT')
  } else if (requestsPerSecond > 50) {
    assessments.push('✅ Throughput: GOOD')
  } else {
    assessments.push('⚠️  Throughput: NEEDS IMPROVEMENT')
  }
  
  assessments.forEach(assessment => console.log(assessment))
  
  console.log('')
  console.log('RECOMMENDATIONS:')
  if (avgResponseTime > 500) {
    console.log('• Consider optimizing database queries and adding caching')
  }
  if (successRate < 99) {
    console.log('• Investigate error causes and improve error handling')
  }
  if (requestsPerSecond < 50) {
    console.log('• Consider horizontal scaling or performance optimization')
  }
  if (p95 > 2000) {
    console.log('• Optimize slow endpoints and consider load balancing')
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    // Run authentication performance tests
    const authMetrics = await testAuthenticationLoad()
    
    // Run database performance tests
    const dbMetrics = await testDatabaseLoad()
    
    // Run main load test
    await runLoadTest()
    
    // Generate report
    generateReport(authMetrics, dbMetrics)
    
  } catch (error) {
    console.error('❌ Load test failed:', error)
    process.exit(1)
  }
}

// Run the load test
main()
