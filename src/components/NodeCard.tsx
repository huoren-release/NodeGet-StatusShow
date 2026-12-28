import { ArrowDown, ArrowUp } from 'lucide-react'
import { Flag } from './Flag'
import { bytes, pct, uptime } from '../utils/format'
import { deriveUsage, displayName, distroLogo, osLabel, virtLabel } from '../utils/derive'
import { cn } from '../utils/cn'
import { useTriLatency } from '../hooks/useTriLatency'
import type { BackendPool } from '../api/pool'
import type { Node, TaskQueryResult } from '../types'

function statusStyle(online: boolean) {
  if (online) {
    return {
      bg: 'var(--md-ok-container)',
      fg: 'var(--md-on-ok-container)',
      dot: 'var(--md-ok)',
      label: '在线',
    }
  }
  return {
    bg: 'var(--md-error-container)',
    fg: 'var(--md-on-error-container)',
    dot: 'var(--md-error)',
    label: '离线',
  }
}

const CARRIERS = ['电信', '联通', '移动'] as const
const DOT_COUNT = 12
const HIGH_LATENCY_MS = 200

type DotState = 'ok' | 'warn' | 'down' | 'empty'

function compactUptime(seconds?: number | null) {
  if (!seconds || seconds <= 0) return null
  const d = Math.floor(seconds / 86400)
  if (d > 0) return `${d}d`
  const h = Math.floor((seconds % 86400) / 3600)
  if (h > 0) return `${h}h`
  return `${Math.floor((seconds % 3600) / 60)}m`
}

function sampleValue(row: TaskQueryResult): number | null {
  const v = row.success ? row.task_event_result?.tcp_ping : null
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

function carrierSummary(rows: TaskQueryResult[], carrier: string) {
  const list = rows
    .filter(r => (r.cron_source || '').includes(carrier))
    .sort((a, b) => a.timestamp - b.timestamp)

  const values: number[] = []
  for (const r of list) {
    const v = sampleValue(r)
    if (v != null) values.push(v)
  }

  const avg = values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null
  const loss = list.length ? ((list.length - values.length) / list.length) * 100 : null

  const count = Math.min(DOT_COUNT, list.length)
  const sampled = count
    ? Array.from({ length: count }, (_, i) =>
        list[Math.round((i * (list.length - 1)) / Math.max(1, count - 1))],
      )
    : []
  const dots: DotState[] = sampled.map(r => {
    const v = sampleValue(r)
    if (v == null) return 'down'
    return v >= HIGH_LATENCY_MS ? 'warn' : 'ok'
  })
  const padded: DotState[] = [
    ...(Array(Math.max(0, DOT_COUNT - dots.length)).fill('empty') as DotState[]),
    ...dots,
  ]

  return { dots: padded, avg, loss }
}

const DOT_COLORS: Record<DotState, string> = {
  ok: 'var(--md-lat-ok)',
  warn: 'var(--md-lat-warn)',
  down: 'var(--md-lat-down)',
  empty: 'var(--md-outline-variant)',
}

export function NodeCard({ node, pool }: { node: Node; pool: BackendPool | null }) {
  const u = deriveUsage(node)
  const latencyRows = useTriLatency(pool, node.source ?? null, node.uuid ?? null, node.online)
  const summaries = CARRIERS.map(carrier => ({ carrier, ...carrierSummary(latencyRows, carrier) }))
  const tags = Array.isArray(node.meta?.tags) ? node.meta.tags : []
  const os =
    [node.static?.system?.system_name, node.static?.system?.system_os_version]
      .filter(Boolean)
      .join(' ') || osLabel(node)
  const logo = distroLogo(node)
  const virt = virtLabel(node)

  const limitGb = node.meta?.trafficLimit
  const usedBytes = node.meta?.trafficUsed ?? 0
  const resetDay = node.meta?.trafficResetDay
  const trafficPeriod = node.meta?.trafficPeriod
  const cpuInfo = node.static?.cpu
  const cores =
    cpuInfo?.logical_cores ?? cpuInfo?.physical_cores ?? cpuInfo?.per_core?.length ?? undefined
  const neverReset = trafficPeriod === 'never'

  const hasLimit = typeof limitGb === 'number' && limitGb > 0
  const limitBytes = hasLimit ? limitGb * 1024 * 1024 * 1024 : 0
  const trafficPct = hasLimit ? Math.min(100, Math.max(0, (usedBytes / limitBytes) * 100)) : undefined

  const st = statusStyle(node.online)
  const cpu = u.cpu
  const cpuFill = (cpu ?? 0) >= 70 ? 'var(--md-warn)' : 'var(--md-primary-strong)'
  const trafficMeta = hasLimit ? `${bytes(usedBytes)} / ${limitGb} GiB` : `${bytes(usedBytes)} / ∞`

  return (
    <a href={`#${encodeURIComponent(node.uuid)}`} className="block">
      <article
        className={cn(
          'md-card md-card-interactive p-5 flex flex-col gap-4 h-full',
          !node.online && 'opacity-70',
        )}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden"
              style={{ background: 'var(--md-surface-container)' }}
            >
              {logo ? (
                <img src={logo} alt="" className="w-6 h-6 object-contain" loading="lazy" />
              ) : (
                <Flag code={node.meta?.region} className="w-6" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <Flag code={node.meta?.region} className="w-4 h-3 shrink-0 shadow-none" />
                <h3 className="text-base font-semibold truncate text-md-on-surface" title={displayName(node)}>
                  {displayName(node)}
                </h3>
              </div>
              <p className="text-xs truncate mt-0.5 text-md-on-surface-variant">
                {[os, virt].filter(Boolean).join(' · ') || '—'}
              </p>
            </div>
          </div>
          <span
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full shrink-0"
            style={{ background: st.bg, color: st.fg }}
            title={node.online && u.uptime ? `在线 ${uptime(u.uptime)}` : st.label}
          >
            <span className="status-dot" style={{ background: st.dot }} />
            <span>
              {node.online
                ? compactUptime(u.uptime) ?? st.label
                : st.label}
            </span>
          </span>
        </div>

        <div className="space-y-3">
          <Metric
            label="CPU"
            value={cpu}
            fill={cpuFill}
            meta={
              node.dynamic?.load_one != null
                ? `load${node.dynamic.load_one.toFixed(2)}${cores != null ? `/${cores}核` : ''}`
                : undefined
            }
          />
          <Metric
            label="内存"
            value={u.mem}
            fill="var(--md-tertiary)"
            meta={u.memTotal ? `${bytes(u.memUsed)} / ${bytes(u.memTotal)}` : undefined}
          />
          <Metric
            label="磁盘"
            value={u.disk}
            fill="var(--md-secondary)"
            meta={u.diskTotal ? `${bytes(u.diskUsed)} / ${bytes(u.diskTotal)}` : undefined}
          />
          <Metric
            label="流量"
            value={trafficPct}
            fill="var(--md-primary-strong)"
            meta={trafficMeta}
            overrideValueText={hasLimit ? undefined : '∞'}
            sub={neverReset ? '不重置' : resetDay ? `每月 ${resetDay} 号重置` : undefined}
          />
        </div>

        <div className="md-tonal-box p-3.5 space-y-3 mt-auto">
          <div
            className="pb-2.5"
            style={{ borderBottom: '1px solid var(--md-outline-variant)' }}
          >
            <div className="flex items-center justify-between gap-x-2 gap-y-1 flex-wrap text-xs font-medium tabular-nums">
              <span className="font-semibold whitespace-nowrap" style={{ color: 'var(--md-primary-strong)' }}>实时速率</span>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span className="inline-flex items-center gap-1">
                  <ArrowUp className="h-3 w-3 text-md-on-surface-variant" />
                  <span className="text-md-on-surface-variant">上行</span>
                  <span className="text-md-on-surface">{bytes(u.netOut || 0)}/s</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <ArrowDown className="h-3 w-3 text-md-on-surface-variant" />
                  <span className="text-md-on-surface-variant">下行</span>
                  <span className="text-md-on-surface">{bytes(u.netIn || 0)}/s</span>
                </span>
              </span>
            </div>
          </div>

          <div className="space-y-1.5 tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-md-on-surface-variant">
                三网延迟·丢包
              </span>
              <span className="flex items-center gap-2 text-[10px] text-md-on-surface-variant">
                <span className="inline-flex items-center gap-1">
                  <i className="inline-block w-2 h-2 rounded-full" style={{ background: 'var(--md-lat-ok)' }} />
                  正常
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="inline-block w-2 h-2 rounded-full" style={{ background: 'var(--md-lat-warn)' }} />
                  高延迟
                </span>
                <span className="inline-flex items-center gap-1">
                  <i className="inline-block w-2 h-2 rounded-full" style={{ background: 'var(--md-lat-down)' }} />
                  丢包
                </span>
              </span>
            </div>
            {summaries.map(({ carrier, dots, avg, loss }) => (
              <div
                key={carrier}
                className="md-ping-tile rounded-xl px-2.5 py-1.5 flex items-center gap-[0.7em] text-[clamp(8px,2.6vw,11px)]"
              >
                <span className="font-semibold text-md-on-surface w-[2.6em] shrink-0">{carrier}</span>
                <span className="flex items-center gap-[0.15em] flex-1 min-w-0 overflow-hidden">
                  {dots.map((d, i) => (
                    <i
                      key={i}
                      className="inline-block w-[0.7em] h-[0.7em] rounded-full shrink-0"
                      style={{ background: DOT_COLORS[d] }}
                    />
                  ))}
                </span>
                <span className="font-semibold text-md-on-surface text-right w-[4em] shrink-0">
                  {avg != null ? `${Math.round(avg)}ms` : '—'}
                </span>
                <span className="text-md-on-surface-variant text-right w-[3.3em] shrink-0">
                  {loss != null ? `${loss.toFixed(1)}%` : '—'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {tags.map(t => (
              <span
                key={t}
                className="text-[10px] px-2.5 py-0.5 rounded-full font-medium"
                style={{ background: 'var(--md-surface-container)', color: 'var(--md-on-surface-variant)' }}
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </article>
    </a>
  )
}

function Metric({
  label,
  value,
  fill,
  meta,
  sub,
  overrideValueText,
}: {
  label: string
  value: number | undefined
  fill: string
  meta?: string
  sub?: string
  overrideValueText?: string
}) {
  const pctVal = Math.max(0, Math.min(100, value ?? 0))
  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-xs mb-1.5 tabular-nums">
        <span className="inline-flex items-baseline gap-1.5 min-w-0">
          <span className="font-medium text-md-on-surface-variant shrink-0">{label}</span>
          {meta && (
            <>
              <span className="text-md-outline-variant shrink-0">•</span>
              <span className="min-w-0 truncate text-md-on-surface-variant">{meta}</span>
            </>
          )}
        </span>
        <strong className="shrink-0 text-md-on-surface">{overrideValueText ?? pct(value)}</strong>
      </div>
      <div className="md-progress-track">
        <div className="md-progress-fill" style={{ width: `${pctVal}%`, background: fill }} />
        <span className="md-progress-stop" style={{ background: fill }} />
      </div>
      {sub && <div className="text-[11px] mt-1 text-md-on-surface-variant">{sub}</div>}
    </div>
  )
}
