'use client'

import { useState, useEffect, useMemo } from 'react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Loader2 } from 'lucide-react'
import { callAIAgent } from '@/lib/aiAgent'

const THEME_VARS = {
  '--background': '220 25% 7%',
  '--foreground': '220 15% 85%',
  '--card': '220 22% 10%',
  '--card-foreground': '220 15% 85%',
  '--primary': '220 80% 55%',
  '--primary-foreground': '220 15% 85%',
  '--accent': '160 70% 45%',
  '--accent-foreground': '220 15% 85%',
  '--destructive': '0 75% 55%',
  '--destructive-foreground': '220 15% 85%',
  '--border': '220 18% 18%',
  '--input': '220 15% 24%',
  '--muted': '220 15% 20%',
  '--muted-foreground': '220 15% 85%',
  '--chart-1': '220 80% 60%',
  '--chart-2': '160 70% 50%',
  '--chart-3': '280 60% 60%',
  '--chart-4': '35 85% 55%',
  '--chart-5': '0 75% 55%',
} as React.CSSProperties

const AGENT_ID = '698d33f5f4c9892497aeaca3'

// TypeScript Interfaces
interface SpanEvent {
  name: string
  timestamp: number
  attributes?: Record<string, any>
}

interface Span {
  spanId: string
  traceId: string
  parentSpanId?: string
  name: string
  kind: string
  startTime: number
  endTime: number
  duration: number
  serviceName: string
  status: 'OK' | 'ERROR' | 'UNSET'
  attributes: Record<string, any>
  events: SpanEvent[]
  resource: {
    serviceName: string
    sdkVersion: string
    hostName: string
  }
}

interface Trace {
  traceId: string
  rootService: string
  totalDuration: number
  spanCount: number
  status: 'OK' | 'ERROR'
  timestamp: number
  spans: Span[]
}

interface AnalysisResult {
  anomaly_detected?: boolean
  anomaly_details?: string
  error_explanation?: string
  performance_insights?: string[]
  optimization_suggestions?: string[]
  dependency_analysis?: string
}

// Mock Data Generator
function generateMockTraces(): Trace[] {
  const now = Date.now() * 1000000 // Convert to nanoseconds

  const traces: Trace[] = [
    {
      traceId: 'trace-001-web-request',
      rootService: 'api-gateway',
      totalDuration: 245.8,
      spanCount: 8,
      status: 'OK',
      timestamp: now - 3600000000000,
      spans: [
        {
          spanId: 'span-001-1',
          traceId: 'trace-001-web-request',
          name: 'GET /api/users',
          kind: 'SERVER',
          startTime: now - 3600000000000,
          endTime: now - 3600000000000 + 245800000,
          duration: 245.8,
          serviceName: 'api-gateway',
          status: 'OK',
          attributes: { 'http.method': 'GET', 'http.url': '/api/users', 'http.status_code': 200 },
          events: [{ name: 'request.started', timestamp: now - 3600000000000 }],
          resource: { serviceName: 'api-gateway', sdkVersion: '1.18.0', hostName: 'gateway-pod-1' }
        },
        {
          spanId: 'span-001-2',
          traceId: 'trace-001-web-request',
          parentSpanId: 'span-001-1',
          name: 'authenticate',
          kind: 'INTERNAL',
          startTime: now - 3600000000000 + 2000000,
          endTime: now - 3600000000000 + 45000000,
          duration: 43,
          serviceName: 'auth-service',
          status: 'OK',
          attributes: { 'user.id': 'usr_12345', 'auth.method': 'jwt' },
          events: [{ name: 'token.validated', timestamp: now - 3600000000000 + 40000000 }],
          resource: { serviceName: 'auth-service', sdkVersion: '1.18.0', hostName: 'auth-pod-2' }
        },
        {
          spanId: 'span-001-3',
          traceId: 'trace-001-web-request',
          parentSpanId: 'span-001-1',
          name: 'query users',
          kind: 'CLIENT',
          startTime: now - 3600000000000 + 50000000,
          endTime: now - 3600000000000 + 180000000,
          duration: 130,
          serviceName: 'user-service',
          status: 'OK',
          attributes: { 'db.system': 'postgresql', 'db.statement': 'SELECT * FROM users LIMIT 50' },
          events: [],
          resource: { serviceName: 'user-service', sdkVersion: '1.18.0', hostName: 'user-pod-1' }
        },
        {
          spanId: 'span-001-4',
          traceId: 'trace-001-web-request',
          parentSpanId: 'span-001-3',
          name: 'SELECT users',
          kind: 'INTERNAL',
          startTime: now - 3600000000000 + 55000000,
          endTime: now - 3600000000000 + 175000000,
          duration: 120,
          serviceName: 'postgres-db',
          status: 'OK',
          attributes: { 'db.name': 'users_db', 'db.connection_string': 'postgres://localhost:5432' },
          events: [{ name: 'query.executed', timestamp: now - 3600000000000 + 170000000 }],
          resource: { serviceName: 'postgres-db', sdkVersion: '1.18.0', hostName: 'db-pod-1' }
        },
        {
          spanId: 'span-001-5',
          traceId: 'trace-001-web-request',
          parentSpanId: 'span-001-1',
          name: 'cache lookup',
          kind: 'CLIENT',
          startTime: now - 3600000000000 + 185000000,
          endTime: now - 3600000000000 + 195000000,
          duration: 10,
          serviceName: 'cache-service',
          status: 'OK',
          attributes: { 'cache.key': 'user_list_v2', 'cache.hit': true },
          events: [],
          resource: { serviceName: 'cache-service', sdkVersion: '1.18.0', hostName: 'redis-pod-1' }
        }
      ]
    },
    {
      traceId: 'trace-002-error-scenario',
      rootService: 'api-gateway',
      totalDuration: 5234.5,
      spanCount: 6,
      status: 'ERROR',
      timestamp: now - 1800000000000,
      spans: [
        {
          spanId: 'span-002-1',
          traceId: 'trace-002-error-scenario',
          name: 'POST /api/orders',
          kind: 'SERVER',
          startTime: now - 1800000000000,
          endTime: now - 1800000000000 + 5234500000,
          duration: 5234.5,
          serviceName: 'api-gateway',
          status: 'ERROR',
          attributes: { 'http.method': 'POST', 'http.url': '/api/orders', 'http.status_code': 500 },
          events: [{ name: 'error.occurred', timestamp: now - 1800000000000 + 5200000000, attributes: { 'error.message': 'Database timeout' } }],
          resource: { serviceName: 'api-gateway', sdkVersion: '1.18.0', hostName: 'gateway-pod-2' }
        },
        {
          spanId: 'span-002-2',
          traceId: 'trace-002-error-scenario',
          parentSpanId: 'span-002-1',
          name: 'create order',
          kind: 'INTERNAL',
          startTime: now - 1800000000000 + 5000000,
          endTime: now - 1800000000000 + 5230000000,
          duration: 5225,
          serviceName: 'order-service',
          status: 'ERROR',
          attributes: { 'order.id': 'ord_99999', 'order.amount': 299.99 },
          events: [{ name: 'validation.passed', timestamp: now - 1800000000000 + 10000000 }],
          resource: { serviceName: 'order-service', sdkVersion: '1.18.0', hostName: 'order-pod-1' }
        },
        {
          spanId: 'span-002-3',
          traceId: 'trace-002-error-scenario',
          parentSpanId: 'span-002-2',
          name: 'INSERT order',
          kind: 'CLIENT',
          startTime: now - 1800000000000 + 15000000,
          endTime: now - 1800000000000 + 5225000000,
          duration: 5210,
          serviceName: 'postgres-db',
          status: 'ERROR',
          attributes: { 'db.system': 'postgresql', 'db.statement': 'INSERT INTO orders VALUES...', 'error.type': 'timeout' },
          events: [{ name: 'connection.timeout', timestamp: now - 1800000000000 + 5000000000, attributes: { 'timeout.duration': '5s' } }],
          resource: { serviceName: 'postgres-db', sdkVersion: '1.18.0', hostName: 'db-pod-2' }
        }
      ]
    },
    {
      traceId: 'trace-003-microservices',
      rootService: 'frontend',
      totalDuration: 456.2,
      spanCount: 12,
      status: 'OK',
      timestamp: now - 900000000000,
      spans: [
        {
          spanId: 'span-003-1',
          traceId: 'trace-003-microservices',
          name: 'page render',
          kind: 'INTERNAL',
          startTime: now - 900000000000,
          endTime: now - 900000000000 + 456200000,
          duration: 456.2,
          serviceName: 'frontend',
          status: 'OK',
          attributes: { 'page.url': '/dashboard', 'user.agent': 'Chrome/120.0' },
          events: [],
          resource: { serviceName: 'frontend', sdkVersion: '1.18.0', hostName: 'frontend-pod-1' }
        },
        {
          spanId: 'span-003-2',
          traceId: 'trace-003-microservices',
          parentSpanId: 'span-003-1',
          name: 'fetch user data',
          kind: 'CLIENT',
          startTime: now - 900000000000 + 10000000,
          endTime: now - 900000000000 + 120000000,
          duration: 110,
          serviceName: 'user-service',
          status: 'OK',
          attributes: { 'http.method': 'GET', 'http.target': '/users/me' },
          events: [],
          resource: { serviceName: 'user-service', sdkVersion: '1.18.0', hostName: 'user-pod-2' }
        },
        {
          spanId: 'span-003-3',
          traceId: 'trace-003-microservices',
          parentSpanId: 'span-003-1',
          name: 'fetch notifications',
          kind: 'CLIENT',
          startTime: now - 900000000000 + 15000000,
          endTime: now - 900000000000 + 95000000,
          duration: 80,
          serviceName: 'notification-service',
          status: 'OK',
          attributes: { 'http.method': 'GET', 'notification.count': 3 },
          events: [],
          resource: { serviceName: 'notification-service', sdkVersion: '1.18.0', hostName: 'notif-pod-1' }
        },
        {
          spanId: 'span-003-4',
          traceId: 'trace-003-microservices',
          parentSpanId: 'span-003-1',
          name: 'fetch analytics',
          kind: 'CLIENT',
          startTime: now - 900000000000 + 130000000,
          endTime: now - 900000000000 + 450000000,
          duration: 320,
          serviceName: 'analytics-service',
          status: 'OK',
          attributes: { 'http.method': 'GET', 'analytics.range': '7d' },
          events: [],
          resource: { serviceName: 'analytics-service', sdkVersion: '1.18.0', hostName: 'analytics-pod-1' }
        }
      ]
    },
    {
      traceId: 'trace-004-cache-miss',
      rootService: 'api-gateway',
      totalDuration: 189.3,
      spanCount: 5,
      status: 'OK',
      timestamp: now - 450000000000,
      spans: [
        {
          spanId: 'span-004-1',
          traceId: 'trace-004-cache-miss',
          name: 'GET /api/products',
          kind: 'SERVER',
          startTime: now - 450000000000,
          endTime: now - 450000000000 + 189300000,
          duration: 189.3,
          serviceName: 'api-gateway',
          status: 'OK',
          attributes: { 'http.method': 'GET', 'http.url': '/api/products', 'http.status_code': 200 },
          events: [],
          resource: { serviceName: 'api-gateway', sdkVersion: '1.18.0', hostName: 'gateway-pod-1' }
        },
        {
          spanId: 'span-004-2',
          traceId: 'trace-004-cache-miss',
          parentSpanId: 'span-004-1',
          name: 'cache check',
          kind: 'CLIENT',
          startTime: now - 450000000000 + 3000000,
          endTime: now - 450000000000 + 8000000,
          duration: 5,
          serviceName: 'cache-service',
          status: 'OK',
          attributes: { 'cache.key': 'products_list', 'cache.hit': false },
          events: [{ name: 'cache.miss', timestamp: now - 450000000000 + 7000000 }],
          resource: { serviceName: 'cache-service', sdkVersion: '1.18.0', hostName: 'redis-pod-1' }
        },
        {
          spanId: 'span-004-3',
          traceId: 'trace-004-cache-miss',
          parentSpanId: 'span-004-1',
          name: 'query products',
          kind: 'CLIENT',
          startTime: now - 450000000000 + 10000000,
          endTime: now - 450000000000 + 170000000,
          duration: 160,
          serviceName: 'product-service',
          status: 'OK',
          attributes: { 'db.system': 'mongodb', 'db.statement': 'db.products.find()' },
          events: [],
          resource: { serviceName: 'product-service', sdkVersion: '1.18.0', hostName: 'product-pod-1' }
        },
        {
          spanId: 'span-004-4',
          traceId: 'trace-004-cache-miss',
          parentSpanId: 'span-004-1',
          name: 'cache set',
          kind: 'CLIENT',
          startTime: now - 450000000000 + 175000000,
          endTime: now - 450000000000 + 185000000,
          duration: 10,
          serviceName: 'cache-service',
          status: 'OK',
          attributes: { 'cache.key': 'products_list', 'cache.ttl': 300 },
          events: [],
          resource: { serviceName: 'cache-service', sdkVersion: '1.18.0', hostName: 'redis-pod-1' }
        }
      ]
    },
    {
      traceId: 'trace-005-auth-flow',
      rootService: 'auth-service',
      totalDuration: 523.7,
      spanCount: 7,
      status: 'OK',
      timestamp: now - 180000000000,
      spans: [
        {
          spanId: 'span-005-1',
          traceId: 'trace-005-auth-flow',
          name: 'POST /auth/login',
          kind: 'SERVER',
          startTime: now - 180000000000,
          endTime: now - 180000000000 + 523700000,
          duration: 523.7,
          serviceName: 'auth-service',
          status: 'OK',
          attributes: { 'http.method': 'POST', 'http.url': '/auth/login', 'http.status_code': 200 },
          events: [],
          resource: { serviceName: 'auth-service', sdkVersion: '1.18.0', hostName: 'auth-pod-1' }
        },
        {
          spanId: 'span-005-2',
          traceId: 'trace-005-auth-flow',
          parentSpanId: 'span-005-1',
          name: 'validate credentials',
          kind: 'INTERNAL',
          startTime: now - 180000000000 + 5000000,
          endTime: now - 180000000000 + 305000000,
          duration: 300,
          serviceName: 'auth-service',
          status: 'OK',
          attributes: { 'user.email': 'user@example.com', 'auth.provider': 'local' },
          events: [{ name: 'bcrypt.compare', timestamp: now - 180000000000 + 300000000 }],
          resource: { serviceName: 'auth-service', sdkVersion: '1.18.0', hostName: 'auth-pod-1' }
        },
        {
          spanId: 'span-005-3',
          traceId: 'trace-005-auth-flow',
          parentSpanId: 'span-005-2',
          name: 'query user',
          kind: 'CLIENT',
          startTime: now - 180000000000 + 10000000,
          endTime: now - 180000000000 + 90000000,
          duration: 80,
          serviceName: 'user-service',
          status: 'OK',
          attributes: { 'db.system': 'postgresql', 'db.statement': 'SELECT * FROM users WHERE email = ?' },
          events: [],
          resource: { serviceName: 'user-service', sdkVersion: '1.18.0', hostName: 'user-pod-1' }
        },
        {
          spanId: 'span-005-4',
          traceId: 'trace-005-auth-flow',
          parentSpanId: 'span-005-1',
          name: 'generate token',
          kind: 'INTERNAL',
          startTime: now - 180000000000 + 310000000,
          endTime: now - 180000000000 + 495000000,
          duration: 185,
          serviceName: 'auth-service',
          status: 'OK',
          attributes: { 'jwt.algorithm': 'RS256', 'jwt.expiry': '24h' },
          events: [{ name: 'token.signed', timestamp: now - 180000000000 + 490000000 }],
          resource: { serviceName: 'auth-service', sdkVersion: '1.18.0', hostName: 'auth-pod-1' }
        },
        {
          spanId: 'span-005-5',
          traceId: 'trace-005-auth-flow',
          parentSpanId: 'span-005-1',
          name: 'store session',
          kind: 'CLIENT',
          startTime: now - 180000000000 + 500000000,
          endTime: now - 180000000000 + 520000000,
          duration: 20,
          serviceName: 'cache-service',
          status: 'OK',
          attributes: { 'session.id': 'sess_abc123', 'session.ttl': 86400 },
          events: [],
          resource: { serviceName: 'cache-service', sdkVersion: '1.18.0', hostName: 'redis-pod-1' }
        }
      ]
    },
    {
      traceId: 'trace-006-slow-query',
      rootService: 'api-gateway',
      totalDuration: 1842.3,
      spanCount: 4,
      status: 'OK',
      timestamp: now - 90000000000,
      spans: [
        {
          spanId: 'span-006-1',
          traceId: 'trace-006-slow-query',
          name: 'GET /api/reports',
          kind: 'SERVER',
          startTime: now - 90000000000,
          endTime: now - 90000000000 + 1842300000,
          duration: 1842.3,
          serviceName: 'api-gateway',
          status: 'OK',
          attributes: { 'http.method': 'GET', 'http.url': '/api/reports', 'http.status_code': 200 },
          events: [],
          resource: { serviceName: 'api-gateway', sdkVersion: '1.18.0', hostName: 'gateway-pod-1' }
        },
        {
          spanId: 'span-006-2',
          traceId: 'trace-006-slow-query',
          parentSpanId: 'span-006-1',
          name: 'generate report',
          kind: 'INTERNAL',
          startTime: now - 90000000000 + 5000000,
          endTime: now - 90000000000 + 1835000000,
          duration: 1830,
          serviceName: 'report-service',
          status: 'OK',
          attributes: { 'report.type': 'analytics', 'report.range': '30d' },
          events: [],
          resource: { serviceName: 'report-service', sdkVersion: '1.18.0', hostName: 'report-pod-1' }
        },
        {
          spanId: 'span-006-3',
          traceId: 'trace-006-slow-query',
          parentSpanId: 'span-006-2',
          name: 'aggregate data',
          kind: 'CLIENT',
          startTime: now - 90000000000 + 10000000,
          endTime: now - 90000000000 + 1820000000,
          duration: 1810,
          serviceName: 'analytics-db',
          status: 'OK',
          attributes: { 'db.system': 'clickhouse', 'db.statement': 'SELECT ... GROUP BY ... ORDER BY ...' },
          events: [{ name: 'query.slow', timestamp: now - 90000000000 + 1815000000, attributes: { 'rows_scanned': 5000000 } }],
          resource: { serviceName: 'analytics-db', sdkVersion: '1.18.0', hostName: 'clickhouse-pod-1' }
        }
      ]
    }
  ]

  return traces
}

// Service Colors
const SERVICE_COLORS: Record<string, string> = {
  'api-gateway': 'hsl(220 80% 60%)',
  'auth-service': 'hsl(160 70% 50%)',
  'user-service': 'hsl(280 60% 60%)',
  'order-service': 'hsl(35 85% 55%)',
  'product-service': 'hsl(180 65% 55%)',
  'notification-service': 'hsl(260 70% 60%)',
  'analytics-service': 'hsl(45 90% 60%)',
  'report-service': 'hsl(200 70% 55%)',
  'postgres-db': 'hsl(210 80% 50%)',
  'mongodb': 'hsl(140 60% 50%)',
  'cache-service': 'hsl(0 75% 55%)',
  'frontend': 'hsl(300 65% 60%)',
  'analytics-db': 'hsl(190 70% 55%)',
}

function getServiceColor(serviceName: string): string {
  return SERVICE_COLORS[serviceName] || 'hsl(220 80% 60%)'
}

// Helper Components
function StatusBadge({ status }: { status: 'OK' | 'ERROR' | 'UNSET' }) {
  const variants = {
    OK: 'bg-accent/20 text-accent border-accent/30',
    ERROR: 'bg-destructive/20 text-destructive border-destructive/30',
    UNSET: 'bg-muted/20 text-muted-foreground border-border'
  }

  return (
    <Badge variant="outline" className={`${variants[status]} text-xs font-medium`}>
      {status}
    </Badge>
  )
}

function formatDuration(ms: number): string {
  if (ms < 1) return `${(ms * 1000).toFixed(0)}μs`
  if (ms < 1000) return `${ms.toFixed(1)}ms`
  return `${(ms / 1000).toFixed(2)}s`
}

function formatTimestamp(ns: number): string {
  const date = new Date(ns / 1000000)
  return date.toLocaleString()
}

function SpanTooltip({ span, x, y }: { span: Span; x: number; y: number }) {
  return (
    <div
      className="absolute z-50 bg-card border border-border rounded-sm shadow-xl p-3 pointer-events-none"
      style={{ left: x + 10, top: y + 10, maxWidth: '300px' }}
    >
      <div className="space-y-1">
        <div className="font-medium text-sm">{span.name}</div>
        <div className="text-xs text-muted-foreground">Service: {span.serviceName}</div>
        <div className="text-xs text-muted-foreground">Duration: {formatDuration(span.duration)}</div>
        <div className="text-xs text-muted-foreground">Kind: {span.kind}</div>
        {span.status === 'ERROR' && (
          <div className="text-xs text-destructive">Status: ERROR</div>
        )}
      </div>
    </div>
  )
}

function TimeRuler({ minTime, maxTime, zoom }: { minTime: number; maxTime: number; zoom: number }) {
  const duration = (maxTime - minTime) / 1000000 // Convert to ms
  const scaledDuration = duration / zoom

  const ticks = []
  const tickCount = 10
  const tickInterval = scaledDuration / tickCount

  for (let i = 0; i <= tickCount; i++) {
    const timeMs = (i * tickInterval)
    ticks.push({
      position: (i / tickCount) * 100,
      label: formatDuration(timeMs)
    })
  }

  return (
    <div className="relative h-8 border-b border-border bg-muted/30">
      {ticks.map((tick, i) => (
        <div
          key={i}
          className="absolute top-0 bottom-0 border-l border-border/50"
          style={{ left: `${tick.position}%` }}
        >
          <span className="absolute top-1 -translate-x-1/2 text-xs font-mono text-muted-foreground">
            {tick.label}
          </span>
        </div>
      ))}
    </div>
  )
}

function SpanBar({
  span,
  minTime,
  maxTime,
  depth,
  onClick,
  onHover,
  zoom
}: {
  span: Span
  minTime: number
  maxTime: number
  depth: number
  onClick: () => void
  onHover: (e: React.MouseEvent, span: Span | null) => void
  zoom: number
}) {
  const totalDuration = (maxTime - minTime) / 1000000
  const startOffset = ((span.startTime - minTime) / 1000000) / totalDuration * 100
  const width = (span.duration / totalDuration) * 100

  const isError = span.status === 'ERROR'
  const color = isError ? 'hsl(0 75% 55%)' : getServiceColor(span.serviceName)

  return (
    <div className="relative h-8 border-b border-border/30 hover:bg-muted/20 transition-colors">
      <div
        className="absolute top-1/2 -translate-y-1/2 h-5 rounded-sm cursor-pointer transition-all hover:brightness-110 hover:h-6"
        style={{
          left: `${startOffset}%`,
          width: `${Math.max(width, 0.5)}%`,
          backgroundColor: color,
          marginLeft: `${depth * 20}px`,
          border: isError ? '2px solid hsl(0 75% 70%)' : 'none',
          boxShadow: isError ? '0 0 8px hsl(0 75% 55%)' : 'none'
        }}
        onClick={onClick}
        onMouseEnter={(e) => onHover(e, span)}
        onMouseLeave={() => onHover({} as React.MouseEvent, null)}
      >
        <div className="absolute inset-0 flex items-center px-2 overflow-hidden">
          <span className="text-xs font-medium text-white truncate whitespace-nowrap">
            {span.name}
          </span>
        </div>
      </div>
      <div className="absolute left-0 top-1/2 -translate-y-1/2 text-xs text-muted-foreground px-2 font-mono" style={{ marginLeft: `${depth * 20}px` }}>
        {span.kind}
      </div>
    </div>
  )
}

function TraceListView({
  traces,
  onSelectTrace,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange
}: {
  traces: Trace[]
  onSelectTrace: (trace: Trace) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  statusFilter: 'ALL' | 'OK' | 'ERROR'
  onStatusFilterChange: (filter: 'ALL' | 'OK' | 'ERROR') => void
}) {
  return (
    <div className="space-y-4">
      <div className="flex gap-4 items-center">
        <Input
          placeholder="Search traces by ID, service, or attributes..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="max-w-md bg-input border-border"
        />
        <div className="flex gap-2">
          <Button
            variant={statusFilter === 'ALL' ? 'default' : 'outline'}
            onClick={() => onStatusFilterChange('ALL')}
            className="text-xs"
          >
            All
          </Button>
          <Button
            variant={statusFilter === 'OK' ? 'default' : 'outline'}
            onClick={() => onStatusFilterChange('OK')}
            className="text-xs"
          >
            Success
          </Button>
          <Button
            variant={statusFilter === 'ERROR' ? 'default' : 'outline'}
            onClick={() => onStatusFilterChange('ERROR')}
            className="text-xs"
          >
            Errors
          </Button>
        </div>
      </div>

      <Card className="bg-card border-border">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-border bg-muted/30">
              <tr>
                <th className="text-left p-3 text-xs font-medium text-foreground">Trace ID</th>
                <th className="text-left p-3 text-xs font-medium text-foreground">Root Service</th>
                <th className="text-left p-3 text-xs font-medium text-foreground">Duration</th>
                <th className="text-left p-3 text-xs font-medium text-foreground">Spans</th>
                <th className="text-left p-3 text-xs font-medium text-foreground">Status</th>
                <th className="text-left p-3 text-xs font-medium text-foreground">Timestamp</th>
                <th className="text-left p-3 text-xs font-medium text-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {traces.map((trace) => (
                <tr
                  key={trace.traceId}
                  className="border-b border-border/50 hover:bg-muted/20 transition-colors cursor-pointer"
                  onClick={() => onSelectTrace(trace)}
                >
                  <td className="p-3 text-sm font-mono text-primary">{trace.traceId}</td>
                  <td className="p-3 text-sm">{trace.rootService}</td>
                  <td className="p-3 text-sm font-mono">{formatDuration(trace.totalDuration)}</td>
                  <td className="p-3 text-sm">{trace.spanCount}</td>
                  <td className="p-3">
                    <StatusBadge status={trace.status} />
                  </td>
                  <td className="p-3 text-sm font-mono text-muted-foreground">
                    {formatTimestamp(trace.timestamp)}
                  </td>
                  <td className="p-3">
                    <Button size="sm" variant="outline" className="text-xs">
                      View Trace
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

function GanttChartView({
  trace,
  onSelectSpan,
  zoom,
  onZoomChange
}: {
  trace: Trace
  onSelectSpan: (span: Span) => void
  zoom: number
  onZoomChange: (zoom: number) => void
}) {
  const [tooltip, setTooltip] = useState<{ span: Span; x: number; y: number } | null>(null)

  const minTime = Math.min(...trace.spans.map(s => s.startTime))
  const maxTime = Math.max(...trace.spans.map(s => s.endTime))

  // Build span hierarchy
  const spanMap = new Map<string, Span>()
  trace.spans.forEach(span => spanMap.set(span.spanId, span))

  const rootSpans = trace.spans.filter(s => !s.parentSpanId)

  function getSpanDepth(span: Span, depth = 0): number {
    if (!span.parentSpanId) return depth
    const parent = spanMap.get(span.parentSpanId)
    return parent ? getSpanDepth(parent, depth + 1) : depth
  }

  const spansWithDepth = trace.spans.map(span => ({
    span,
    depth: getSpanDepth(span)
  })).sort((a, b) => a.span.startTime - b.span.startTime)

  const handleHover = (e: React.MouseEvent, span: Span | null) => {
    if (span) {
      setTooltip({ span, x: e.clientX, y: e.clientY })
    } else {
      setTooltip(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h2 className="text-lg font-medium">Trace Timeline</h2>
          <div className="text-sm text-muted-foreground font-mono">
            {trace.traceId} • {trace.spanCount} spans • {formatDuration(trace.totalDuration)}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onZoomChange(Math.max(0.5, zoom - 0.5))}
          >
            Zoom Out
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onZoomChange(zoom + 0.5)}
          >
            Zoom In
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onZoomChange(1)}
          >
            Reset
          </Button>
        </div>
      </div>

      <Card className="bg-card border-border overflow-hidden">
        <TimeRuler minTime={minTime} maxTime={maxTime} zoom={zoom} />
        <ScrollArea className="h-[600px]">
          <div className="relative">
            {spansWithDepth.map(({ span, depth }) => (
              <SpanBar
                key={span.spanId}
                span={span}
                minTime={minTime}
                maxTime={maxTime}
                depth={depth}
                onClick={() => onSelectSpan(span)}
                onHover={handleHover}
                zoom={zoom}
              />
            ))}
          </div>
        </ScrollArea>
      </Card>

      {tooltip && (
        <SpanTooltip span={tooltip.span} x={tooltip.x} y={tooltip.y} />
      )}
    </div>
  )
}

function SpanDetailsPanel({
  span,
  onClose
}: {
  span: Span
  onClose: () => void
}) {
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)

  const analyzeSpan = async () => {
    setAnalyzing(true)
    try {
      const message = `Analyze this OpenTelemetry span:

Span Name: ${span.name}
Service: ${span.serviceName}
Duration: ${span.duration}ms
Status: ${span.status}
Kind: ${span.kind}
Attributes: ${JSON.stringify(span.attributes, null, 2)}
Events: ${JSON.stringify(span.events, null, 2)}
${span.parentSpanId ? `Parent Span ID: ${span.parentSpanId}` : 'Root span'}

Provide detailed analysis including anomaly detection, error explanation, performance insights, and optimization suggestions.`

      const result = await callAIAgent(message, AGENT_ID)

      if (result?.success && result?.response?.result) {
        setAnalysis(result.response.result)
      }
    } catch (error) {
      console.error('Analysis error:', error)
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="fixed right-0 top-0 bottom-0 w-[500px] bg-card border-l border-border shadow-2xl z-50 overflow-hidden flex flex-col">
      <div className="p-4 border-b border-border flex justify-between items-center bg-muted/30">
        <h2 className="text-lg font-medium">Span Details</h2>
        <Button size="sm" variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-6">
          {/* Span Header */}
          <div className="space-y-2">
            <div className="text-sm font-medium text-muted-foreground">Span Name</div>
            <div className="text-base font-mono">{span.name}</div>
            <div className="flex gap-2 items-center">
              <StatusBadge status={span.status} />
              <Badge variant="outline" className="text-xs">{span.kind}</Badge>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">Duration</div>
              <div className="text-sm font-mono">{formatDuration(span.duration)}</div>
            </div>
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">Service</div>
              <div className="text-sm">{span.serviceName}</div>
            </div>
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">Span ID</div>
              <div className="text-xs font-mono text-primary">{span.spanId}</div>
            </div>
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">Trace ID</div>
              <div className="text-xs font-mono text-primary">{span.traceId}</div>
            </div>
          </div>

          {/* Attributes */}
          <div className="space-y-2">
            <div className="text-sm font-medium">Attributes</div>
            <Card className="bg-muted/20 border-border p-3">
              <div className="space-y-2">
                {Object.entries(span.attributes).map(([key, value]) => (
                  <div key={key} className="flex justify-between text-xs">
                    <span className="text-muted-foreground font-mono">{key}</span>
                    <span className="font-mono">{String(value)}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Events */}
          {Array.isArray(span.events) && span.events.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-medium">Events</div>
              <div className="space-y-2">
                {span.events.map((event, i) => (
                  <Card key={i} className="bg-muted/20 border-border p-3">
                    <div className="space-y-1">
                      <div className="text-xs font-medium">{event.name}</div>
                      <div className="text-xs text-muted-foreground font-mono">
                        {formatTimestamp(event.timestamp)}
                      </div>
                      {event.attributes && (
                        <div className="text-xs text-muted-foreground">
                          {JSON.stringify(event.attributes)}
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Resource Info */}
          <div className="space-y-2">
            <div className="text-sm font-medium">Resource</div>
            <Card className="bg-muted/20 border-border p-3">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Service Name</span>
                  <span className="font-mono">{span.resource?.serviceName ?? 'N/A'}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">SDK Version</span>
                  <span className="font-mono">{span.resource?.sdkVersion ?? 'N/A'}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Host Name</span>
                  <span className="font-mono">{span.resource?.hostName ?? 'N/A'}</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Error Details */}
          {span.status === 'ERROR' && (
            <div className="space-y-2">
              <div className="text-sm font-medium text-destructive">Error Details</div>
              <Card className="bg-destructive/10 border-destructive/30 p-3">
                <div className="space-y-2">
                  {span.events.filter(e => e.name.includes('error')).map((event, i) => (
                    <div key={i} className="text-xs">
                      <div className="font-medium">{event.name}</div>
                      {event.attributes && (
                        <pre className="mt-1 text-xs font-mono overflow-x-auto">
                          {JSON.stringify(event.attributes, null, 2)}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* AI Insights */}
          <div className="space-y-2">
            <div className="text-sm font-medium">AI Analysis</div>
            <Button
              onClick={analyzeSpan}
              disabled={analyzing}
              className="w-full"
            >
              {analyzing && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {analyzing ? 'Analyzing Span...' : 'Analyze with AI'}
            </Button>

            {analysis && (
              <Card className="bg-primary/5 border-primary/30 p-4 space-y-4">
                {/* Anomaly Detection */}
                {typeof analysis.anomaly_detected === 'boolean' && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium">Anomaly Detected</div>
                    <Badge variant={analysis.anomaly_detected ? 'destructive' : 'outline'}>
                      {analysis.anomaly_detected ? 'Yes' : 'No'}
                    </Badge>
                  </div>
                )}

                {/* Anomaly Details */}
                {analysis.anomaly_details && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium">Anomaly Details</div>
                    <div className="text-xs text-muted-foreground">{analysis.anomaly_details}</div>
                  </div>
                )}

                {/* Error Explanation */}
                {analysis.error_explanation && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-destructive">Error Explanation</div>
                    <div className="text-xs text-muted-foreground">{analysis.error_explanation}</div>
                  </div>
                )}

                {/* Performance Insights */}
                {Array.isArray(analysis.performance_insights) && analysis.performance_insights.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium">Performance Insights</div>
                    <ul className="space-y-1 ml-4">
                      {analysis.performance_insights.map((insight, i) => (
                        <li key={i} className="text-xs text-muted-foreground list-disc">
                          {insight}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Optimization Suggestions */}
                {Array.isArray(analysis.optimization_suggestions) && analysis.optimization_suggestions.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-accent">Optimization Suggestions</div>
                    <ul className="space-y-1 ml-4">
                      {analysis.optimization_suggestions.map((suggestion, i) => (
                        <li key={i} className="text-xs text-muted-foreground list-disc">
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Dependency Analysis */}
                {analysis.dependency_analysis && (
                  <div className="space-y-1">
                    <div className="text-xs font-medium">Dependency Analysis</div>
                    <div className="text-xs text-muted-foreground">{analysis.dependency_analysis}</div>
                  </div>
                )}
              </Card>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}

export default function Home() {
  const [allTraces] = useState<Trace[]>(() => generateMockTraces())
  const [view, setView] = useState<'list' | 'gantt'>('list')
  const [selectedTrace, setSelectedTrace] = useState<Trace | null>(null)
  const [selectedSpan, setSelectedSpan] = useState<Span | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OK' | 'ERROR'>('ALL')
  const [zoom, setZoom] = useState(1)

  const filteredTraces = useMemo(() => {
    let filtered = allTraces

    // Status filter
    if (statusFilter !== 'ALL') {
      filtered = filtered.filter(t => t.status === statusFilter)
    }

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(t =>
        t.traceId.toLowerCase().includes(query) ||
        t.rootService.toLowerCase().includes(query) ||
        t.spans.some(s =>
          s.name.toLowerCase().includes(query) ||
          s.serviceName.toLowerCase().includes(query)
        )
      )
    }

    return filtered
  }, [allTraces, statusFilter, searchQuery])

  const handleSelectTrace = (trace: Trace) => {
    setSelectedTrace(trace)
    setView('gantt')
    setZoom(1)
  }

  const handleSelectSpan = (span: Span) => {
    setSelectedSpan(span)
  }

  const handleCloseSpanDetails = () => {
    setSelectedSpan(null)
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans">
      <div className="h-screen flex flex-col">
        {/* Header */}
        <div className="border-b border-border bg-card/50 backdrop-blur-sm">
          <div className="container mx-auto px-6 py-4">
            <div className="flex justify-between items-center">
              <div className="space-y-1">
                <h1 className="text-2xl font-medium tracking-tight">OpenTelemetry Trace Visualization</h1>
                <p className="text-sm text-muted-foreground">Analyze distributed traces and spans with AI-powered insights</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={view === 'list' ? 'default' : 'outline'}
                  onClick={() => setView('list')}
                >
                  Trace List
                </Button>
                {selectedTrace && (
                  <Button
                    variant={view === 'gantt' ? 'default' : 'outline'}
                    onClick={() => setView('gantt')}
                  >
                    Gantt View
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden">
          <div className="container mx-auto px-6 py-6 h-full">
            {view === 'list' && (
              <TraceListView
                traces={filteredTraces}
                onSelectTrace={handleSelectTrace}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
              />
            )}

            {view === 'gantt' && selectedTrace && (
              <GanttChartView
                trace={selectedTrace}
                onSelectSpan={handleSelectSpan}
                zoom={zoom}
                onZoomChange={setZoom}
              />
            )}
          </div>
        </div>

        {/* Agent Info */}
        <div className="border-t border-border bg-card/30 backdrop-blur-sm">
          <div className="container mx-auto px-6 py-3">
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="font-medium">AI Agent:</span>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-accent animate-pulse"></div>
                <span>Trace Analysis Agent</span>
              </div>
              <span className="text-muted-foreground/60">•</span>
              <span>{filteredTraces.length} traces loaded</span>
            </div>
          </div>
        </div>
      </div>

      {/* Span Details Panel */}
      {selectedSpan && (
        <SpanDetailsPanel span={selectedSpan} onClose={handleCloseSpanDetails} />
      )}
    </div>
  )
}
