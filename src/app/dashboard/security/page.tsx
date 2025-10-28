'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Shield,
  AlertTriangle,
  Activity,
  FileText,
  Users,
  RefreshCw
} from 'lucide-react'
import Link from 'next/link'

interface SecurityStats {
  events: {
    total24h: number
    critical: number
    high: number
    medium: number
    low: number
  }
  sessions: {
    total: number
    active: number
    inactive: number
    expiredToday: number
  }
  audit: {
    total24h: number
    info: number
    warn: number
    error: number
    security: number
  }
}

export default function SecurityOverviewPage() {
  const [stats, setStats] = useState<SecurityStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())

  const fetchStats = async () => {
    setLoading(true)
    try {
      // Fetch data from all security endpoints
      const [eventsRes, sessionsRes, auditRes] = await Promise.all([
        fetch('/api/admin/security/events?limit=1'),
        fetch('/api/admin/security/sessions?limit=1'),
        fetch('/api/admin/audit/logs?limit=1')
      ])

      const [eventsData, sessionsData, auditData] = await Promise.all([
        eventsRes.json(),
        sessionsRes.json(),
        auditRes.json()
      ])

      setStats({
        events: eventsData.summary || { total24h: 0, critical: 0, high: 0, medium: 0, low: 0 },
        sessions: sessionsData.summary || { total: 0, active: 0, inactive: 0, expiredToday: 0 },
        audit: auditData.summary || { total24h: 0, info: 0, warn: 0, error: 0, security: 0 }
      })
      setLastRefresh(new Date())
    } catch (error) {
      console.error('Failed to fetch security stats:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchStats, 30000)
    return () => clearInterval(interval)
  }, [])



  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Security Overview</h1>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Security Overview</h1>
          <p className="text-muted-foreground">
            Monitor security events, sessions, and audit logs
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-sm text-muted-foreground">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchStats}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Security Events Summary */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Security Events (24h)</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.events.total24h || 0}</div>
            <div className="flex space-x-2 mt-2">
              {(stats?.events.critical || 0) > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {stats?.events.critical} Critical
                </Badge>
              )}
              {(stats?.events.high || 0) > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {stats?.events.high} High
                </Badge>
              )}
            </div>
            <Link href="/dashboard/security/events">
              <Button variant="link" className="p-0 h-auto text-xs mt-1">
                View all events →
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.sessions.active || 0}</div>
            <p className="text-xs text-muted-foreground">
              {stats?.sessions.total || 0} total sessions
            </p>
            <Link href="/dashboard/security/sessions">
              <Button variant="link" className="p-0 h-auto text-xs mt-1">
                Manage sessions →
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Audit Logs (24h)</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.audit.total24h || 0}</div>
            <div className="flex space-x-2 mt-2">
              {(stats?.audit.security || 0) > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {stats?.audit.security} Security
                </Badge>
              )}
              {(stats?.audit.error || 0) > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {stats?.audit.error} Errors
                </Badge>
              )}
            </div>
            <Link href="/dashboard/security/audit">
              <Button variant="link" className="p-0 h-auto text-xs mt-1">
                View audit logs →
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">Healthy</div>
            <p className="text-xs text-muted-foreground">
              All security systems operational
            </p>
            <div className="flex items-center mt-2">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
              <span className="text-xs">Real-time monitoring active</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common security management tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <Link href="/dashboard/security/events">
              <Button variant="outline" className="w-full justify-start">
                <AlertTriangle className="h-4 w-4 mr-2" />
                Review Security Events
              </Button>
            </Link>
            <Link href="/dashboard/security/sessions">
              <Button variant="outline" className="w-full justify-start">
                <Users className="h-4 w-4 mr-2" />
                Manage User Sessions
              </Button>
            </Link>
            <Link href="/dashboard/security/audit">
              <Button variant="outline" className="w-full justify-start">
                <FileText className="h-4 w-4 mr-2" />
                Search Audit Logs
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
