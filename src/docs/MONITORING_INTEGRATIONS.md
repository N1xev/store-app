# Monitoring Service Integrations

This document provides integration examples for popular monitoring and observability services.

## 🔧 DataDog Integration

### Setup
```bash
npm install @datadog/browser-logs @datadog/browser-rum
```

### Configuration
```typescript
// lib/monitoring/datadog.ts
import { datadogLogs } from '@datadog/browser-logs'
import { datadogRum } from '@datadog/browser-rum'

export function initializeDataDog() {
  if (process.env.NODE_ENV === 'production') {
    datadogLogs.init({
      clientToken: process.env.DATADOG_CLIENT_TOKEN!,
      site: process.env.DATADOG_SITE || 'datadoghq.com',
      service: 'store-app',
      env: process.env.NODE_ENV,
      version: process.env.npm_package_version,
      forwardErrorsToLogs: true,
      sessionSampleRate: 100
    })

    datadogRum.init({
      applicationId: process.env.DATADOG_APPLICATION_ID!,
      clientToken: process.env.DATADOG_CLIENT_TOKEN!,
      site: process.env.DATADOG_SITE || 'datadoghq.com',
      service: 'store-app',
      env: process.env.NODE_ENV,
      version: process.env.npm_package_version,
      sessionSampleRate: 100,
      trackInteractions: true,
      trackResources: true,
      trackLongTasks: true
    })
  }
}

export function logToDataDog(level: string, message: string, context: Record<string, any>) {
  if (typeof window !== 'undefined') {
    datadogLogs.logger.log(message, context, level as any)
  }
}
```

### Usage in auth-utils.ts
```typescript
import { logToDataDog } from '@/lib/monitoring/datadog'

export function logSecurityEvent(event: string, details: Record<string, unknown>): void {
  // ... existing code ...
  
  // Send to DataDog
  if (process.env.NODE_ENV === 'production') {
    logToDataDog('info', `Security Event: ${event}`, {
      event,
      ...details,
      service: 'auth-utils',
      timestamp: new Date().toISOString()
    })
  }
}
```

## 🚨 Sentry Integration

### Setup
```bash
npm install @sentry/nextjs
```

### Configuration
```typescript
// lib/monitoring/sentry.ts
import * as Sentry from '@sentry/nextjs'

export function initializeSentry() {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV,
    release: process.env.SENTRY_RELEASE || process.env.npm_package_version,
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    beforeSend(event) {
      // Filter out sensitive information
      if (event.extra) {
        delete event.extra.password
        delete event.extra.token
        delete event.extra.secret
      }
      return event
    }
  })
}

export function logSecurityEventToSentry(
  event: string, 
  details: Record<string, unknown>,
  level: 'error' | 'warning' | 'info' = 'info'
) {
  Sentry.addBreadcrumb({
    message: `Security Event: ${event}`,
    level,
    data: details,
    category: 'security'
  })

  if (level === 'error') {
    Sentry.captureException(new Error(`Security Event: ${event}`))
  } else {
    Sentry.captureMessage(`Security Event: ${event}`, level)
  }
}
```

## ☁️ AWS CloudWatch Integration

### Setup
```bash
npm install aws-sdk
```

### Configuration
```typescript
// lib/monitoring/cloudwatch.ts
import AWS from 'aws-sdk'

const cloudWatchLogs = new AWS.CloudWatchLogs({
  region: process.env.AWS_REGION || 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
})

const LOG_GROUP = process.env.CLOUDWATCH_LOG_GROUP || '/aws/lambda/store-app'
const LOG_STREAM = `security-logs-${new Date().toISOString().split('T')[0]}`

export async function logToCloudWatch(
  message: string,
  level: string,
  metadata: Record<string, unknown>
) {
  try {
    const logEvent = {
      timestamp: Date.now(),
      message: JSON.stringify({
        level,
        message,
        metadata,
        service: 'store-app-auth'
      })
    }

    await cloudWatchLogs.putLogEvents({
      logGroupName: LOG_GROUP,
      logStreamName: LOG_STREAM,
      logEvents: [logEvent]
    }).promise()

  } catch (error) {
    console.error('Failed to log to CloudWatch:', error)
  }
}

// Custom metrics
export async function putMetricToCloudWatch(
  metricName: string,
  value: number,
  unit: string = 'Count'
) {
  const cloudWatch = new AWS.CloudWatch({
    region: process.env.AWS_REGION || 'us-east-1'
  })

  try {
    await cloudWatch.putMetricData({
      Namespace: 'StoreApp/Security',
      MetricData: [{
        MetricName: metricName,
        Value: value,
        Unit: unit,
        Timestamp: new Date()
      }]
    }).promise()
  } catch (error) {
    console.error('Failed to put metric to CloudWatch:', error)
  }
}
```

## 📊 Custom Webhook Integration

### Webhook Client
```typescript
// lib/monitoring/webhook.ts
interface WebhookPayload {
  timestamp: string
  level: string
  event: string
  details: Record<string, unknown>
  correlationId?: string
  environment: string
  service: string
  version: string
}

export async function sendToWebhook(payload: WebhookPayload): Promise<void> {
  const webhookUrl = process.env.SECURITY_WEBHOOK_URL
  const webhookToken = process.env.SECURITY_WEBHOOK_TOKEN

  if (!webhookUrl || !webhookToken) {
    console.warn('Webhook URL or token not configured')
    return
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${webhookToken}`,
        'User-Agent': 'StoreApp-Security/1.0'
      },
      body: JSON.stringify(payload)
    })

    if (!response.ok) {
      throw new Error(`Webhook failed: ${response.status} ${response.statusText}`)
    }

  } catch (error) {
    console.error('Failed to send to webhook:', error)
    // In production, you might want to queue this for retry
  }
}
```

## 🔍 Grafana Dashboard Configuration

### Prometheus Metrics
```typescript
// lib/monitoring/prometheus.ts
import client from 'prom-client'

// Create metrics
const authAttempts = new client.Counter({
  name: 'auth_attempts_total',
  help: 'Total number of authentication attempts',
  labelNames: ['status', 'method']
})

const sessionDuration = new client.Histogram({
  name: 'session_duration_seconds',
  help: 'Session duration in seconds',
  buckets: [60, 300, 900, 1800, 3600, 7200, 14400, 28800]
})

const securityEvents = new client.Counter({
  name: 'security_events_total',
  help: 'Total number of security events',
  labelNames: ['event_type', 'severity']
})

export function recordAuthAttempt(status: 'success' | 'failure', method: string) {
  authAttempts.inc({ status, method })
}

export function recordSessionDuration(duration: number) {
  sessionDuration.observe(duration)
}

export function recordSecurityEvent(eventType: string, severity: string) {
  securityEvents.inc({ event_type: eventType, severity })
}

// Metrics endpoint
export function getMetrics(): string {
  return client.register.metrics()
}
```

### Grafana Dashboard JSON
```json
{
  "dashboard": {
    "title": "Store App Security Dashboard",
    "panels": [
      {
        "title": "Authentication Attempts",
        "type": "stat",
        "targets": [
          {
            "expr": "rate(auth_attempts_total[5m])",
            "legendFormat": "{{status}}"
          }
        ]
      },
      {
        "title": "Security Events by Severity",
        "type": "piechart",
        "targets": [
          {
            "expr": "sum by (severity) (security_events_total)",
            "legendFormat": "{{severity}}"
          }
        ]
      },
      {
        "title": "Session Duration Distribution",
        "type": "heatmap",
        "targets": [
          {
            "expr": "rate(session_duration_seconds_bucket[5m])",
            "legendFormat": "{{le}}"
          }
        ]
      }
    ]
  }
}
```

## 🚀 Health Check Endpoints

### Application Health
```typescript
// app/api/health/route.ts
import { NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET() {
  const checks = {
    database: false,
    redis: false,
    external_services: false
  }

  try {
    // Database check
    await prisma.$queryRaw`SELECT 1`
    checks.database = true

    // Redis check (if using Redis)
    if (process.env.REDIS_URL) {
      // Add Redis connectivity check
      checks.redis = true
    }

    // External services check
    checks.external_services = true

    const allHealthy = Object.values(checks).every(Boolean)

    return NextResponse.json({
      status: allHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      checks,
      version: process.env.npm_package_version || '1.0.0'
    }, {
      status: allHealthy ? 200 : 503
    })

  } catch (error) {
    return NextResponse.json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      checks,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, {
      status: 503
    })
  } finally {
    await prisma.$disconnect()
  }
}
```

## 📱 Real-time Alerting

### Slack Integration
```typescript
// lib/monitoring/slack.ts
export async function sendSlackAlert(
  message: string,
  severity: 'low' | 'medium' | 'high' | 'critical'
) {
  const webhookUrl = process.env.SLACK_WEBHOOK_URL
  if (!webhookUrl) return

  const colors = {
    low: '#36a64f',
    medium: '#ff9500',
    high: '#ff0000',
    critical: '#8B0000'
  }

  const payload = {
    attachments: [{
      color: colors[severity],
      title: `Security Alert - ${severity.toUpperCase()}`,
      text: message,
      timestamp: Math.floor(Date.now() / 1000)
    }]
  }

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
  } catch (error) {
    console.error('Failed to send Slack alert:', error)
  }
}
```

## 🔧 Environment Variables for Monitoring

Add these to your `.env` file:

```env
# DataDog
DATADOG_CLIENT_TOKEN=your_client_token
DATADOG_APPLICATION_ID=your_app_id
DATADOG_SITE=datadoghq.com

# Sentry
SENTRY_DSN=https://your-dsn@sentry.io/project
SENTRY_ENVIRONMENT=production
SENTRY_RELEASE=1.0.0

# AWS CloudWatch
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
CLOUDWATCH_LOG_GROUP=/aws/lambda/store-app

# Custom Webhook
SECURITY_WEBHOOK_URL=https://your-monitoring-service.com/webhook
SECURITY_WEBHOOK_TOKEN=your_webhook_token

# Slack Alerts
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/your/webhook/url

# Health Checks
HEALTH_CHECK_SECRET=your_health_check_secret
```
