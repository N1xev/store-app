# Environment Variables Documentation

This document provides detailed information about all environment variables used in the production authentication system.

## 🔒 Security Considerations

- **Never commit `.env` files** to version control
- **Use strong, unique secrets** for all authentication tokens
- **Rotate secrets regularly** in production environments
- **Use environment-specific configurations** (development, staging, production)
- **Validate all environment variables** on application startup

## 📋 Required Variables

### Database Configuration

| Variable | Required | Description | Example | Security Notes |
|----------|----------|-------------|---------|----------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` | Use SSL in production |
| `DATABASE_POOL_SIZE` | ❌ | Connection pool size | `10` | Adjust based on load |
| `DATABASE_TIMEOUT` | ❌ | Query timeout (ms) | `30000` | Prevent hanging queries |

### Authentication & Sessions

| Variable | Required | Description | Example | Security Notes |
|----------|----------|-------------|---------|----------------|
| `NEXTAUTH_URL` | ✅ | Application base URL | `https://yourstore.com` | Must match deployment URL |
| `NEXTAUTH_SECRET` | ✅ | NextAuth encryption secret | `32+ character random string` | **Critical**: Use crypto-strong secret |
| `SESSION_TIMEOUT` | ❌ | Session lifetime (ms) | `86400000` (24h) | Balance security vs UX |
| `SESSION_IDLE_TIMEOUT` | ❌ | Idle timeout (ms) | `1800000` (30m) | Auto-logout inactive users |
| `SESSION_ROTATION_INTERVAL` | ❌ | Session rotation (ms) | `3600000` (1h) | Prevents session fixation |

### OAuth Providers

| Variable | Required | Description | Example | Security Notes |
|----------|----------|-------------|---------|----------------|
| `GOOGLE_CLIENT_ID` | ❌ | Google OAuth client ID | `123456789.apps.googleusercontent.com` | Public, but restrict domains |
| `GOOGLE_CLIENT_SECRET` | ❌ | Google OAuth secret | `GOCSPX-...` | **Secret**: Never expose |

### Security Configuration

| Variable | Required | Description | Example | Security Notes |
|----------|----------|-------------|---------|----------------|
| `SECURITY_WEBHOOK_URL` | ❌ | Security events webhook | `https://monitor.com/webhook` | Use HTTPS only |
| `SECURITY_WEBHOOK_TOKEN` | ❌ | Webhook authentication | `Bearer token` | Validate all incoming requests |
| `AUDIT_LOG_ENABLED` | ❌ | Enable audit logging | `true` | Required for compliance |
| `RATE_LIMIT_WINDOW` | ❌ | Rate limit window (ms) | `900000` (15m) | Adjust for your traffic |
| `RATE_LIMIT_MAX_ATTEMPTS` | ❌ | Max attempts per window | `10` | Balance security vs usability |

### Monitoring & Observability

| Variable | Required | Description | Example | Security Notes |
|----------|----------|-------------|---------|----------------|
| `SENTRY_DSN` | ❌ | Sentry error tracking | `https://...@sentry.io/...` | Monitor for security events |
| `DATADOG_API_KEY` | ❌ | DataDog monitoring | `abc123...` | **Secret**: Secure API access |
| `CLOUDWATCH_LOG_GROUP` | ❌ | AWS CloudWatch logs | `/aws/lambda/app` | Use IAM roles when possible |

## 🚀 Production Setup Guide

### 1. Copy Environment Template
```bash
cp .env.example .env.local  # For development
cp .env.example .env        # For production
```

### 2. Generate Secure Secrets
```bash
# Generate NextAuth secret
openssl rand -base64 32

# Generate webhook token
openssl rand -hex 32

# Generate CSRF secret
openssl rand -base64 24
```

### 3. Database Setup
```bash
# Create database
createdb store_app_production

# Run migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate
```

### 4. Validate Configuration
```bash
# Test environment variables
npm run validate-env

# Test database connection
npm run test-db

# Test authentication flow
npm run test-auth
```

## 🔧 Environment-Specific Configurations

### Development
```env
NODE_ENV=development
DEBUG_MODE=true
LOG_LEVEL=debug
AUDIT_LOG_ENABLED=false
RATE_LIMIT_MAX_ATTEMPTS=100
```

### Staging
```env
NODE_ENV=staging
DEBUG_MODE=false
LOG_LEVEL=info
AUDIT_LOG_ENABLED=true
RATE_LIMIT_MAX_ATTEMPTS=50
```

### Production
```env
NODE_ENV=production
DEBUG_MODE=false
LOG_LEVEL=warn
AUDIT_LOG_ENABLED=true
RATE_LIMIT_MAX_ATTEMPTS=10
```

## 🛡️ Security Best Practices

### Secret Management
- Use **AWS Secrets Manager**, **Azure Key Vault**, or **HashiCorp Vault** for production
- Rotate secrets regularly (quarterly minimum)
- Use different secrets for each environment
- Never log or expose secrets in error messages

### Database Security
- Enable SSL/TLS for database connections
- Use connection pooling to prevent exhaustion attacks
- Implement read replicas for better performance
- Regular security updates and patches

### Session Security
- Use secure, httpOnly cookies
- Implement proper CSRF protection
- Monitor for session hijacking attempts
- Log all authentication events

### Rate Limiting
- Implement distributed rate limiting with Redis
- Use progressive delays for repeated failures
- Monitor and alert on rate limit violations
- Whitelist trusted IPs when necessary

## 📊 Monitoring & Alerting

### Critical Alerts
- Authentication failures spike
- Rate limit violations
- Database connection failures
- Security webhook failures
- Session hijacking attempts

### Performance Metrics
- Authentication response times
- Database query performance
- Session creation/destruction rates
- Cache hit/miss ratios
- Error rates by endpoint

## 🔍 Troubleshooting

### Common Issues

1. **Authentication Failures**
   - Check `NEXTAUTH_SECRET` is set correctly
   - Verify `NEXTAUTH_URL` matches deployment URL
   - Ensure OAuth provider configuration is correct

2. **Database Connection Issues**
   - Verify `DATABASE_URL` format and credentials
   - Check network connectivity and firewall rules
   - Monitor connection pool exhaustion

3. **Rate Limiting Problems**
   - Adjust `RATE_LIMIT_MAX_ATTEMPTS` for your traffic
   - Check if legitimate users are being blocked
   - Monitor rate limiting metrics

4. **Session Issues**
   - Verify session timeout configurations
   - Check for session storage problems
   - Monitor session rotation logs

### Debug Commands
```bash
# Test environment variables
npm run debug:env

# Test database connectivity
npm run debug:db

# Test authentication flow
npm run debug:auth

# Test rate limiting
npm run debug:rate-limit

# View security logs
npm run logs:security
```

## 📚 Additional Resources

- [NextAuth.js Documentation](https://next-auth.js.org/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [OWASP Security Guidelines](https://owasp.org/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
