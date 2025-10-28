/**
 * Production Deployment Validation Script
 * Validates that all systems are ready for production deployment
 * Run with: node scripts/validate-deployment.js
 */

import { PrismaClient } from '@prisma/client'
import fs from 'fs'
import path from 'path'

const prisma = new PrismaClient()

console.log('🚀 Production Deployment Validation')
console.log('=' .repeat(50))

const validationResults = {
  passed: 0,
  failed: 0,
  warnings: 0,
  details: []
}

/**
 * Add validation result
 */
function addResult(category, test, status, message, details = null) {
  const result = { category, test, status, message, details }
  validationResults.details.push(result)
  
  if (status === 'PASS') {
    validationResults.passed++
    console.log(`✅ ${category}: ${test} - ${message}`)
  } else if (status === 'FAIL') {
    validationResults.failed++
    console.log(`❌ ${category}: ${test} - ${message}`)
  } else if (status === 'WARN') {
    validationResults.warnings++
    console.log(`⚠️  ${category}: ${test} - ${message}`)
  }
  
  if (details) {
    console.log(`   ${details}`)
  }
}

/**
 * Validate environment variables
 */
async function validateEnvironment() {
  console.log('\n🔧 Validating Environment Configuration...')
  
  const requiredEnvVars = [
    'DATABASE_URL',
    'NEXTAUTH_URL',
    'NEXTAUTH_SECRET'
  ]
  
  const recommendedEnvVars = [
    'SECURITY_WEBHOOK_URL',
    'AUDIT_LOG_ENABLED',
    'RATE_LIMIT_WINDOW',
    'SESSION_TIMEOUT'
  ]
  
  // Check required variables
  for (const envVar of requiredEnvVars) {
    if (process.env[envVar]) {
      addResult('Environment', envVar, 'PASS', 'Required environment variable set')
    } else {
      addResult('Environment', envVar, 'FAIL', 'Required environment variable missing')
    }
  }
  
  // Check recommended variables
  for (const envVar of recommendedEnvVars) {
    if (process.env[envVar]) {
      addResult('Environment', envVar, 'PASS', 'Recommended environment variable set')
    } else {
      addResult('Environment', envVar, 'WARN', 'Recommended environment variable missing')
    }
  }
  
  // Validate NextAuth secret strength
  const nextAuthSecret = process.env.NEXTAUTH_SECRET
  if (nextAuthSecret) {
    if (nextAuthSecret.length >= 32) {
      addResult('Environment', 'NEXTAUTH_SECRET', 'PASS', 'Secret has adequate length')
    } else {
      addResult('Environment', 'NEXTAUTH_SECRET', 'FAIL', 'Secret too short (minimum 32 characters)')
    }
  }
  
  // Check NODE_ENV
  if (process.env.NODE_ENV === 'production') {
    addResult('Environment', 'NODE_ENV', 'PASS', 'Set to production')
  } else {
    addResult('Environment', 'NODE_ENV', 'WARN', `Set to ${process.env.NODE_ENV || 'undefined'}`)
  }
}

/**
 * Validate database connectivity and schema
 */
async function validateDatabase() {
  console.log('\n💾 Validating Database...')
  
  try {
    // Test connection
    await prisma.$queryRaw`SELECT 1`
    addResult('Database', 'Connection', 'PASS', 'Database connection successful')
    
    // Check required tables exist
    const requiredTables = [
      'User', 'Session', 'AuditLog', 'UserActivity', 
      'SecurityEvent', 'RateLimit', 'Product', 'Category'
    ]
    
    for (const table of requiredTables) {
      try {
        const tableName = table.toLowerCase()
        const result = await prisma.$queryRaw`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_name = ${tableName}
          )
        `
        
        if (result[0].exists) {
          addResult('Database', `Table ${table}`, 'PASS', 'Table exists')
        } else {
          addResult('Database', `Table ${table}`, 'FAIL', 'Table missing')
        }
      } catch (error) {
        addResult('Database', `Table ${table}`, 'FAIL', `Error checking table: ${error.message}`)
      }
    }
    
    // Check indexes exist
    const criticalIndexes = [
      'Session_sessionId_idx',
      'AuditLog_timestamp_idx',
      'User_email_key'
    ]
    
    for (const index of criticalIndexes) {
      try {
        const result = await prisma.$queryRaw`
          SELECT EXISTS (
            SELECT FROM pg_indexes 
            WHERE indexname = ${index}
          )
        `
        
        if (result[0].exists) {
          addResult('Database', `Index ${index}`, 'PASS', 'Index exists')
        } else {
          addResult('Database', `Index ${index}`, 'WARN', 'Index missing - may impact performance')
        }
      } catch (error) {
        addResult('Database', `Index ${index}`, 'WARN', `Could not verify index: ${error.message}`)
      }
    }
    
  } catch (error) {
    addResult('Database', 'Connection', 'FAIL', `Database connection failed: ${error.message}`)
  }
}

/**
 * Validate authentication system
 */
async function validateAuthentication() {
  console.log('\n🔐 Validating Authentication System...')
  
  try {
    // Test auth utilities import
    const authUtils = await import('../src/lib/auth-utils.js')
    addResult('Authentication', 'Module Import', 'PASS', 'Auth utilities module loaded')
    
    // Test CSRF token generation
    try {
      const sessionId = 'test-session-123'
      const token = authUtils.generateCSRFToken(sessionId)
      const isValid = authUtils.validateCSRFToken(token, sessionId)
      
      if (isValid) {
        addResult('Authentication', 'CSRF Tokens', 'PASS', 'CSRF token generation and validation working')
      } else {
        addResult('Authentication', 'CSRF Tokens', 'FAIL', 'CSRF token validation failed')
      }
    } catch (error) {
      addResult('Authentication', 'CSRF Tokens', 'FAIL', `CSRF system error: ${error.message}`)
    }
    
    // Test rate limiting
    try {
      const result = authUtils.checkRateLimitEnhanced('test-validation')
      if (result.allowed !== undefined) {
        addResult('Authentication', 'Rate Limiting', 'PASS', 'Rate limiting system operational')
      } else {
        addResult('Authentication', 'Rate Limiting', 'FAIL', 'Rate limiting system not working')
      }
    } catch (error) {
      addResult('Authentication', 'Rate Limiting', 'FAIL', `Rate limiting error: ${error.message}`)
    }
    
    // Test input validation
    try {
      const validation = authUtils.validateAuthInput({
        email: 'test@example.com',
        password: 'ValidPassword123!'
      })
      
      if (validation.valid) {
        addResult('Authentication', 'Input Validation', 'PASS', 'Input validation working')
      } else {
        addResult('Authentication', 'Input Validation', 'FAIL', 'Input validation failed')
      }
    } catch (error) {
      addResult('Authentication', 'Input Validation', 'FAIL', `Input validation error: ${error.message}`)
    }
    
  } catch (error) {
    addResult('Authentication', 'Module Import', 'FAIL', `Failed to import auth utilities: ${error.message}`)
  }
}

/**
 * Validate file system and permissions
 */
async function validateFileSystem() {
  console.log('\n📁 Validating File System...')
  
  const requiredDirectories = [
    'public/uploads',
    'prisma/migrations',
    'src/lib',
    'src/app/api'
  ]
  
  for (const dir of requiredDirectories) {
    try {
      const stats = fs.statSync(dir)
      if (stats.isDirectory()) {
        addResult('FileSystem', `Directory ${dir}`, 'PASS', 'Directory exists')
      } else {
        addResult('FileSystem', `Directory ${dir}`, 'FAIL', 'Path exists but is not a directory')
      }
    } catch (error) {
      addResult('FileSystem', `Directory ${dir}`, 'FAIL', 'Directory does not exist')
    }
  }
  
  // Check upload directory permissions
  try {
    const uploadDir = 'public/uploads'
    fs.accessSync(uploadDir, fs.constants.W_OK)
    addResult('FileSystem', 'Upload Permissions', 'PASS', 'Upload directory is writable')
  } catch (error) {
    addResult('FileSystem', 'Upload Permissions', 'FAIL', 'Upload directory is not writable')
  }
  
  // Check critical files
  const criticalFiles = [
    'src/lib/auth-utils.ts',
    'src/middleware.ts',
    'prisma/schema.prisma',
    'package.json'
  ]
  
  for (const file of criticalFiles) {
    try {
      fs.accessSync(file, fs.constants.R_OK)
      addResult('FileSystem', `File ${file}`, 'PASS', 'File exists and readable')
    } catch (error) {
      addResult('FileSystem', `File ${file}`, 'FAIL', 'File missing or not readable')
    }
  }
}

/**
 * Validate security configuration
 */
async function validateSecurity() {
  console.log('\n🛡️  Validating Security Configuration...')
  
  // Check if security headers are configured
  try {
    const nextConfig = await import('../next.config.ts')
    if (nextConfig.default.headers) {
      addResult('Security', 'Security Headers', 'PASS', 'Security headers configured in Next.js')
    } else {
      addResult('Security', 'Security Headers', 'WARN', 'Security headers not configured')
    }
  } catch (error) {
    addResult('Security', 'Security Headers', 'WARN', 'Could not verify security headers configuration')
  }
  
  // Check middleware exists
  try {
    fs.accessSync('src/middleware.ts', fs.constants.R_OK)
    addResult('Security', 'Middleware', 'PASS', 'Security middleware file exists')
  } catch (error) {
    addResult('Security', 'Middleware', 'FAIL', 'Security middleware file missing')
  }
  
  // Validate webhook security
  if (process.env.SECURITY_WEBHOOK_TOKEN) {
    if (process.env.SECURITY_WEBHOOK_TOKEN.length >= 32) {
      addResult('Security', 'Webhook Token', 'PASS', 'Webhook token has adequate length')
    } else {
      addResult('Security', 'Webhook Token', 'WARN', 'Webhook token should be longer')
    }
  } else {
    addResult('Security', 'Webhook Token', 'WARN', 'Webhook token not configured')
  }
}

/**
 * Validate API endpoints
 */
async function validateAPIEndpoints() {
  console.log('\n🌐 Validating API Endpoints...')
  
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
  
  const endpoints = [
    { path: '/api/health', method: 'GET', expectedStatus: [200, 401] },
    { path: '/api/products', method: 'GET', expectedStatus: [200] },
    { path: '/api/categories', method: 'GET', expectedStatus: [200] }
  ]
  
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`${baseUrl}${endpoint.path}`, {
        method: endpoint.method
      })
      
      if (endpoint.expectedStatus.includes(response.status)) {
        addResult('API', `${endpoint.method} ${endpoint.path}`, 'PASS', `Endpoint responding (${response.status})`)
      } else {
        addResult('API', `${endpoint.method} ${endpoint.path}`, 'WARN', `Unexpected status: ${response.status}`)
      }
    } catch (error) {
      addResult('API', `${endpoint.method} ${endpoint.path}`, 'FAIL', `Endpoint not accessible: ${error.message}`)
    }
  }
}

/**
 * Generate final report
 */
function generateFinalReport() {
  console.log('\n📊 DEPLOYMENT VALIDATION REPORT')
  console.log('=' .repeat(50))
  
  const total = validationResults.passed + validationResults.failed + validationResults.warnings
  const passRate = (validationResults.passed / total * 100).toFixed(1)
  
  console.log(`Total Checks: ${total}`)
  console.log(`✅ Passed: ${validationResults.passed}`)
  console.log(`❌ Failed: ${validationResults.failed}`)
  console.log(`⚠️  Warnings: ${validationResults.warnings}`)
  console.log(`Pass Rate: ${passRate}%`)
  console.log('')
  
  // Deployment readiness assessment
  if (validationResults.failed === 0) {
    if (validationResults.warnings === 0) {
      console.log('🎉 DEPLOYMENT STATUS: READY FOR PRODUCTION')
      console.log('All checks passed. System is fully ready for production deployment.')
    } else {
      console.log('✅ DEPLOYMENT STATUS: READY WITH WARNINGS')
      console.log('No critical issues found. Address warnings for optimal production setup.')
    }
  } else {
    console.log('❌ DEPLOYMENT STATUS: NOT READY')
    console.log('Critical issues found. Please resolve all failed checks before deployment.')
  }
  
  console.log('')
  
  // Recommendations
  if (validationResults.failed > 0) {
    console.log('🔧 REQUIRED ACTIONS:')
    validationResults.details
      .filter(r => r.status === 'FAIL')
      .forEach(r => console.log(`• Fix ${r.category}: ${r.test} - ${r.message}`))
    console.log('')
  }
  
  if (validationResults.warnings > 0) {
    console.log('💡 RECOMMENDED ACTIONS:')
    validationResults.details
      .filter(r => r.status === 'WARN')
      .forEach(r => console.log(`• Address ${r.category}: ${r.test} - ${r.message}`))
    console.log('')
  }
  
  return validationResults.failed === 0
}

/**
 * Main validation function
 */
async function runValidation() {
  try {
    await validateEnvironment()
    await validateDatabase()
    await validateAuthentication()
    await validateFileSystem()
    await validateSecurity()
    await validateAPIEndpoints()
    
    const isReady = generateFinalReport()
    
    process.exit(isReady ? 0 : 1)
    
  } catch (error) {
    console.error('❌ Validation failed with error:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Run validation
runValidation()
