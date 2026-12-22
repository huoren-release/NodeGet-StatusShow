import { useMemo } from 'react'
import { bytes } from '../utils/format'
import { deriveUsage } from '../utils/derive'
import type { Node } from '../types'

interface Props {
  nodes: Node[]
}

function CircularRing({ pct, size = 44 }: { pct: number; size?: number }) {
  const r = 17
  const c = 2 * Math.PI * r
  const value = Math.max(0, Math.min(100, pct))
  const offset = c * (1 - value / 100)
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" className="shrink-0 -rotate-90" aria-hidden="true">
      <circle cx="22" cy="22" r={r} fill="none" style={{ stroke: 'var(--md-surface-container-high)' }} strokeWidth="4.5" />
      <circle
        cx="22"
        cy="22"
        r={r}
        fill="none"
        style={{
          stroke: value > 70 ? 'var(--md-warn)' : 'var(--md-primary)',
          transition: 'stroke-dashoffset 450ms var(--md-ease)',
        }}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray={c.toFixed(1)}
        strokeDashoffset={offset.toFixed(1)}
      />
    </svg>
  )
}

export function OverviewCard({ nodes }: Props) {
  const stats = useMemo(() => {
    let online = 0
    let total = 0
    let totalNetIn = 0
    let totalNetOut = 0
    let totalRecv = 0
    let totalTrans = 0
    let cpuSum = 0
    let cpuCount = 0

    for (const n of nodes) {
      if (n.meta?.hidden) continue
      total++
      if (n.online) online++

      const u = deriveUsage(n)
      totalNetIn += u.netIn || 0
      totalNetOut += u.netOut || 0
      totalRecv += n.dynamic?.total_received || 0
      totalTrans += n.dynamic?.total_transmitted || 0
      if (n.online && Number.isFinite(u.cpu)) {
        cpuSum += u.cpu as number
        cpuCount++
      }
    }

    return {
      online,
      offline: total - online,
      total,
      totalNetIn,
      totalNetOut,
      totalRecv,
      totalTrans,
      avgCpu: cpuCount ? Math.round(cpuSum / cpuCount) : 0,
      nodes: nodes.filter(n => !n.meta?.hidden),
    }
  }, [nodes])

  if (stats.total === 0) return null

  const totalTraffic = stats.totalRecv + stats.totalTrans

  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
      <div className="md-summary-card px-4 py-3 sm:px-4 sm:py-3.5 flex flex-col justify-between">
        <div className="text-xs font-medium text-md-on-surface-variant">节点状态</div>
        <div className="flex items-baseline gap-2 mt-1 tabular-nums">
          <span className="text-xl sm:text-2xl font-semibold text-md-on-surface">{stats.online}</span>
          <span className="text-sm text-md-on-surface-variant">/ {stats.total} 在线</span>
        </div>
        <div className="flex items-center gap-1.5 mt-2">
          {stats.nodes.map(n => (
            <span
              key={n.uuid}
              title={n.meta?.name || n.uuid}
              className="h-2 flex-1 rounded-full"
              style={{ background: n.online ? 'var(--md-ok)' : 'var(--md-error)' }}
            />
          ))}
        </div>
      </div>

      <div className="md-summary-card px-4 py-3 sm:px-4 sm:py-3.5 flex flex-col justify-between">
        <div className="text-xs font-medium text-md-on-surface-variant">实时速率</div>
        <div className="text-xl sm:text-2xl font-semibold mt-1 tabular-nums text-md-primary">
          {bytes(stats.totalNetIn + stats.totalNetOut)}/s
        </div>
        <div className="flex flex-col gap-0.5 mt-1.5 text-xs tabular-nums text-md-on-surface-variant">
          <div className="flex items-center justify-between gap-2">
            <span>↑ 上行</span>
            <span className="text-md-on-surface">{bytes(stats.totalNetOut)}/s</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>↓ 下行</span>
            <span className="text-md-on-surface">{bytes(stats.totalNetIn)}/s</span>
          </div>
        </div>
      </div>

      <div className="md-summary-card px-4 py-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-md-on-surface-variant">平均 CPU 负载</div>
          <div className="text-xl sm:text-2xl font-semibold mt-1 tabular-nums text-md-on-surface">
            {stats.avgCpu}%
          </div>
          <div className="text-xs mt-1 text-md-on-surface-variant">
            {stats.avgCpu > 60 ? '部分节点负载偏高' : '整体运行平稳'}
          </div>
        </div>
        <CircularRing pct={stats.avgCpu} />
      </div>

      <div className="md-summary-card px-4 py-3 sm:px-4 sm:py-3.5 flex flex-col justify-between">
        <div className="text-xs font-medium text-md-on-surface-variant">累计流量</div>
        <div className="text-xl sm:text-2xl font-semibold mt-1 tabular-nums text-md-on-surface">
          {bytes(totalTraffic)}
        </div>
        <div className="flex flex-col gap-0.5 mt-1.5 text-xs tabular-nums text-md-on-surface-variant">
          <div className="flex items-center justify-between gap-2">
            <span>↑ 上行</span>
            <span className="text-md-on-surface">{bytes(stats.totalTrans)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>↓ 下行</span>
            <span className="text-md-on-surface">{bytes(stats.totalRecv)}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
