'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  Search,
  RefreshCw,
  Info,
  AlertTriangle,
  XCircle,
  Shield,
  User,
  Globe,
  Clock,
  TrendingUp
} from 'lucide-react'

interface AuditLog {
  id: string
  event: string
  level: 'INFO' | 'WARN' | 'ERROR' | 'SECURITY'
  userId?: string
  clientIp?: string
  userAgent?: string
  timestamp: string
  correlationId?: string
  metadata: Record<string, unknown>
  user?: {
    id: string
    name: string
    email: string
    role: string
  }
}

interface AuditLogsData {
  logs: AuditLog[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
  summary: {
    total24h: number
    info: number
    warn: number
    error: number
    security: number
    topEvents: Array<{ event: string; count: number }>
    topIPs: Array<{ ip: string; count: number }>
  }
}

export default function AuditLogsPage() {
  const [data, setData] = useState<AuditLogsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [level, setLevel] = useState('all')
  const [event, setEvent] = useState('all')
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50'
      })
      
      if (search) params.append('search', search)
      if (level && level !== 'all') params.append('level', level)
      if (event && event !== 'all') params.append('event', event)

      const response = await fetch(`/api/admin/audit/logs?${params}`)
      const result = await response.json()
      
      if (response.ok) {
        setData(result)
      } else {
        console.error('Failed to fetch audit logs:', result.error)
      }
    } catch (error) {
      console.error('Failed to fetch audit logs:', error)
    } finally {
      setLoading(false)
    }
  }, [page, search, level, event])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'SECURITY': return 'destructive'
      case 'ERROR': return 'destructive'
      case 'WARN': return 'default'
      case 'INFO': return 'secondary'
      default: return 'secondary'
    }
  }

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'SECURITY': return <Shield className="h-4 w-4" />
      case 'ERROR': return <XCircle className="h-4 w-4" />
      case 'WARN': return <AlertTriangle className="h-4 w-4" />
      case 'INFO': return <Info className="h-4 w-4" />
      default: return <Info className="h-4 w-4" />
    }
  }

  const formatMetadata = (metadata: Record<string, unknown>) => {
    if (!metadata) return 'N/A'
    if (typeof metadata === 'string') return metadata
    return JSON.stringify(metadata, null, 2)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Audit Logs</h1>
          <p className="text-muted-foreground">
            Search and analyze system activity and user actions
          </p>
        </div>
        <Button onClick={fetchLogs} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      {data?.summary && (
        <div className="grid gap-4 md:grid-cols-5">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{data.summary.total24h}</div>
              <p className="text-xs text-muted-foreground">Total (24h)</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-red-600">{data.summary.security}</div>
              <p className="text-xs text-muted-foreground">Security</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-red-500">{data.summary.error}</div>
              <p className="text-xs text-muted-foreground">Errors</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-yellow-600">{data.summary.warn}</div>
              <p className="text-xs text-muted-foreground">Warnings</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-600">{data.summary.info}</div>
              <p className="text-xs text-muted-foreground">Info</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Top Events and IPs */}
      {data?.summary && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <TrendingUp className="h-4 w-4 mr-2" />
                Top Events (24h)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {data.summary.topEvents.slice(0, 5).map((item, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <span className="text-sm truncate">{item.event}</span>
                    <Badge variant="outline">{item.count}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Globe className="h-4 w-4 mr-2" />
                Top IP Addresses (24h)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {data.summary.topIPs.slice(0, 5).map((item, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <span className="text-sm font-mono">{item.ip}</span>
                    <Badge variant="outline">{item.count}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger>
                <SelectValue placeholder="All levels" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All levels</SelectItem>
                <SelectItem value="SECURITY">Security</SelectItem>
                <SelectItem value="ERROR">Error</SelectItem>
                <SelectItem value="WARN">Warning</SelectItem>
                <SelectItem value="INFO">Info</SelectItem>
              </SelectContent>
            </Select>
            <Select value={event} onValueChange={setEvent}>
              <SelectTrigger>
                <SelectValue placeholder="All events" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All events</SelectItem>
                <SelectItem value="user_login">User Login</SelectItem>
                <SelectItem value="user_logout">User Logout</SelectItem>
                <SelectItem value="admin_action">Admin Action</SelectItem>
                <SelectItem value="api_request">API Request</SelectItem>
                <SelectItem value="security_event">Security Event</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Audit Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Audit Logs</CardTitle>
          <CardDescription>
            {data?.pagination.total || 0} total log entries
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[...Array(10)].map((_, i) => (
                <div key={i} className="h-12 bg-gray-100 rounded animate-pulse"></div>
              ))}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Level</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <div className="font-medium">{log.event}</div>
                      {log.correlationId && (
                        <div className="text-xs text-muted-foreground font-mono">
                          ID: {log.correlationId.slice(0, 8)}...
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getLevelColor(log.level)} className="flex items-center w-fit">
                        {getLevelIcon(log.level)}
                        <span className="ml-1">{log.level}</span>
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {log.user ? (
                        <div className="flex items-center space-x-2">
                          <User className="h-3 w-3 text-muted-foreground" />
                          <div>
                            <div className="font-medium text-sm">{log.user.name}</div>
                            <div className="text-xs text-muted-foreground">{log.user.email}</div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">System</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {log.clientIp ? (
                        <div className="flex items-center">
                          <Globe className="h-3 w-3 mr-1 text-muted-foreground" />
                          <span className="font-mono text-sm">{log.clientIp}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Clock className="h-3 w-3 mr-1 text-muted-foreground" />
                        <span className="text-sm">
                          {new Date(log.timestamp).toLocaleDateString()} {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedLog(log)}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {/* Pagination */}
          {data?.pagination && data.pagination.pages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Page {data.pagination.page} of {data.pagination.pages}
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page - 1)}
                  disabled={page <= 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(page + 1)}
                  disabled={page >= data.pagination.pages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Log Details Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl max-h-[80vh] overflow-auto">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Audit Log Details
                <Button variant="outline" size="sm" onClick={() => setSelectedLog(null)}>
                  Close
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="text-sm font-medium">Event</label>
                  <p className="text-sm">{selectedLog.event}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Level</label>
                  <Badge variant={getLevelColor(selectedLog.level)} className="ml-2">
                    {selectedLog.level}
                  </Badge>
                </div>
                <div>
                  <label className="text-sm font-medium">Timestamp</label>
                  <p className="text-sm">{new Date(selectedLog.timestamp).toLocaleString()}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">IP Address</label>
                  <p className="text-sm font-mono">{selectedLog.clientIp || 'N/A'}</p>
                </div>
              </div>
              
              {selectedLog.user && (
                <div>
                  <label className="text-sm font-medium">User</label>
                  <div className="mt-1 p-2 bg-gray-50 rounded">
                    <p className="text-sm"><strong>Name:</strong> {selectedLog.user.name}</p>
                    <p className="text-sm"><strong>Email:</strong> {selectedLog.user.email}</p>
                    <p className="text-sm"><strong>Role:</strong> {selectedLog.user.role}</p>
                  </div>
                </div>
              )}
              
              <div>
                <label className="text-sm font-medium">User Agent</label>
                <p className="text-sm break-all">{selectedLog.userAgent || 'N/A'}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium">Metadata</label>
                <pre className="text-xs bg-gray-50 p-2 rounded overflow-auto max-h-40">
                  {formatMetadata(selectedLog.metadata)}
                </pre>
              </div>
              
              {selectedLog.correlationId && (
                <div>
                  <label className="text-sm font-medium">Correlation ID</label>
                  <p className="text-sm font-mono">{selectedLog.correlationId}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
