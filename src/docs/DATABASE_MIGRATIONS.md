# Database Migrations for Authentication System

This document describes the database schema changes required for the production-ready authentication system.

## 🗄️ New Tables Added

### 1. Session Table
Stores active user sessions with security features.

```sql
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "clientIp" TEXT NOT NULL,
    "userAgent" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastActivity" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);
```

**Purpose**: Secure session management with fingerprinting and activity tracking.

**Key Features**:
- Session fingerprinting for security
- IP and user agent tracking
- Activity timestamps for timeout management
- Cascade deletion when user is deleted

### 2. AuditLog Table
Comprehensive audit logging for security events.

```sql
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "userId" TEXT,
    "sessionId" TEXT,
    "clientIp" TEXT,
    "userAgent" TEXT,
    "details" JSONB,
    "correlationId" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
```

**Purpose**: Track all security-related events for compliance and monitoring.

**Key Features**:
- Structured event logging with JSON details
- Correlation IDs for tracing related events
- Multiple log levels (ERROR, SECURITY, INFO, DEBUG)
- Optional user context (may be anonymous events)

### 3. UserActivity Table
Track user actions and behavior patterns.

```sql
CREATE TABLE "UserActivity" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT,
    "activity" TEXT NOT NULL,
    "path" TEXT,
    "method" TEXT,
    "clientIp" TEXT,
    "userAgent" TEXT,
    "metadata" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserActivity_pkey" PRIMARY KEY ("id")
);
```

**Purpose**: Monitor user behavior for analytics and security.

**Key Features**:
- Track page views, actions, and API calls
- Store request metadata for analysis
- Link activities to sessions and users
- Support for custom metadata

### 4. SecurityEvent Table
Monitor and track security incidents.

```sql
CREATE TABLE "SecurityEvent" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "clientIp" TEXT,
    "userAgent" TEXT,
    "userId" TEXT,
    "sessionId" TEXT,
    "riskScore" INTEGER NOT NULL DEFAULT 0,
    "isResolved" BOOLEAN NOT NULL DEFAULT false,
    "resolvedBy" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id")
);
```

**Purpose**: Track security incidents with risk scoring and resolution tracking.

**Key Features**:
- Risk scoring for threat assessment
- Resolution tracking for incident management
- Severity levels (LOW, MEDIUM, HIGH, CRITICAL)
- Metadata for additional context

### 5. RateLimit Table
Distributed rate limiting storage.

```sql
CREATE TABLE "RateLimit" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "endpoint" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "resetTime" TIMESTAMP(3) NOT NULL,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id")
);
```

**Purpose**: Store rate limiting data for distributed systems.

**Key Features**:
- Per-identifier and per-endpoint rate limiting
- Automatic reset time management
- Blocking status tracking
- Unique constraint on identifier + endpoint

## 📊 Performance Indexes

### Session Table Indexes
```sql
CREATE INDEX "Session_sessionId_idx" ON "Session"("sessionId");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE INDEX "Session_isActive_idx" ON "Session"("isActive");
CREATE INDEX "Session_clientIp_idx" ON "Session"("clientIp");
```

### AuditLog Table Indexes
```sql
CREATE INDEX "AuditLog_event_idx" ON "AuditLog"("event");
CREATE INDEX "AuditLog_level_idx" ON "AuditLog"("level");
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");
CREATE INDEX "AuditLog_timestamp_idx" ON "AuditLog"("timestamp");
CREATE INDEX "AuditLog_correlationId_idx" ON "AuditLog"("correlationId");
CREATE INDEX "AuditLog_clientIp_idx" ON "AuditLog"("clientIp");
```

### UserActivity Table Indexes
```sql
CREATE INDEX "UserActivity_userId_idx" ON "UserActivity"("userId");
CREATE INDEX "UserActivity_activity_idx" ON "UserActivity"("activity");
CREATE INDEX "UserActivity_timestamp_idx" ON "UserActivity"("timestamp");
CREATE INDEX "UserActivity_sessionId_idx" ON "UserActivity"("sessionId");
CREATE INDEX "UserActivity_clientIp_idx" ON "UserActivity"("clientIp");
```

### SecurityEvent Table Indexes
```sql
CREATE INDEX "SecurityEvent_eventType_idx" ON "SecurityEvent"("eventType");
CREATE INDEX "SecurityEvent_severity_idx" ON "SecurityEvent"("severity");
CREATE INDEX "SecurityEvent_timestamp_idx" ON "SecurityEvent"("timestamp");
CREATE INDEX "SecurityEvent_clientIp_idx" ON "SecurityEvent"("clientIp");
CREATE INDEX "SecurityEvent_userId_idx" ON "SecurityEvent"("userId");
CREATE INDEX "SecurityEvent_isResolved_idx" ON "SecurityEvent"("isResolved");
CREATE INDEX "SecurityEvent_riskScore_idx" ON "SecurityEvent"("riskScore");
```

### RateLimit Table Indexes
```sql
CREATE UNIQUE INDEX "RateLimit_identifier_endpoint_key" ON "RateLimit"("identifier", "endpoint");
CREATE INDEX "RateLimit_identifier_idx" ON "RateLimit"("identifier");
CREATE INDEX "RateLimit_resetTime_idx" ON "RateLimit"("resetTime");
CREATE INDEX "RateLimit_isBlocked_idx" ON "RateLimit"("isBlocked");
```

## 🔄 Migration Commands

### Apply Migration
```bash
# Development
npx prisma migrate dev --name add-auth-security-tables

# Production
npx prisma migrate deploy
```

### Rollback (if needed)
```bash
# Reset to previous migration
npx prisma migrate reset

# Or manually drop tables
DROP TABLE "RateLimit";
DROP TABLE "SecurityEvent";
DROP TABLE "UserActivity";
DROP TABLE "AuditLog";
DROP TABLE "Session";
```

## 🧹 Maintenance Queries

### Clean Up Expired Sessions
```sql
DELETE FROM "Session" 
WHERE "expiresAt" < NOW() OR "isActive" = false;
```

### Archive Old Audit Logs
```sql
-- Move logs older than 90 days to archive table
INSERT INTO "AuditLogArchive" 
SELECT * FROM "AuditLog" 
WHERE "timestamp" < NOW() - INTERVAL '90 days';

DELETE FROM "AuditLog" 
WHERE "timestamp" < NOW() - INTERVAL '90 days';
```

### Clean Up Rate Limit Records
```sql
DELETE FROM "RateLimit" 
WHERE "resetTime" < NOW() AND "isBlocked" = false;
```

### Security Event Cleanup
```sql
-- Archive resolved events older than 30 days
UPDATE "SecurityEvent" 
SET "isResolved" = true 
WHERE "timestamp" < NOW() - INTERVAL '30 days' 
AND "severity" IN ('LOW', 'MEDIUM');
```

## 📈 Monitoring Queries

### Active Sessions Count
```sql
SELECT COUNT(*) as active_sessions 
FROM "Session" 
WHERE "isActive" = true AND "expiresAt" > NOW();
```

### Security Events by Severity
```sql
SELECT "severity", COUNT(*) as count 
FROM "SecurityEvent" 
WHERE "timestamp" > NOW() - INTERVAL '24 hours'
GROUP BY "severity";
```

### Top Rate Limited IPs
```sql
SELECT "identifier", SUM("attempts") as total_attempts 
FROM "RateLimit" 
WHERE "resetTime" > NOW() - INTERVAL '1 hour'
GROUP BY "identifier" 
ORDER BY total_attempts DESC 
LIMIT 10;
```

### User Activity Summary
```sql
SELECT "activity", COUNT(*) as count 
FROM "UserActivity" 
WHERE "timestamp" > NOW() - INTERVAL '24 hours'
GROUP BY "activity" 
ORDER BY count DESC;
```

## 🔧 Performance Optimization

### Partitioning (for high-volume tables)
```sql
-- Partition AuditLog by month
CREATE TABLE "AuditLog_2024_01" PARTITION OF "AuditLog"
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### Vacuum and Analyze
```sql
-- Regular maintenance
VACUUM ANALYZE "Session";
VACUUM ANALYZE "AuditLog";
VACUUM ANALYZE "UserActivity";
VACUUM ANALYZE "SecurityEvent";
VACUUM ANALYZE "RateLimit";
```

## 🚨 Backup Recommendations

1. **Daily backups** of all authentication tables
2. **Real-time replication** for Session table
3. **Archive strategy** for AuditLog (90+ days)
4. **Point-in-time recovery** capability
5. **Encrypted backups** for compliance
