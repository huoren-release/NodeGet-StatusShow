import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import {
  Area,
  AreaChart,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Flag } from './Flag'
import { StatusDot } from './StatusDot'
import { bytes, pct, relativeAge, uptime } from '../utils/format'
import { deriveUsage, displayName, distroLogo, osLabel, virtLabel } from '../utils/derive'
import { cycleProgress, hasCost, remainingDays, remainingValue } from '../utils/cost'
import { cn } from '../utils/cn'
import {
  buildLatencyChart,
  computeLatencyStats,
  type LatencyStats,
} from '../utils/latency'
import { useNodeLatency } from '../hooks/useNodeLatency'
import type { BackendPool } from '../api/pool'
import type { HistorySample, LatencyType, Node, NodeMeta, TaskQueryResult } from '../types'

const TOOLTIP_STYLE = {
  background: 'rgba(255, 255, 255, 0.96)',
  border: '1px solid rgba(120, 74, 92, 0.22)',
  borderRadius: 12,
  fontSize: 11,
  boxShadow: '0 10px 30px rgba(0,0,0,0.12)',
  color: '#160d11',
}

const DARK_TOOLTIP_STYLE = {
  background: 'rgba(40, 28, 34, 0.96)',
  border: '1px solid rgba(222, 199, 208, 0.18)',
  borderRadius: 12,
  fontSize: 11,
  boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
  color: '#fbf0f4',
}

interface Props {
  node: Node | null
  onClose: () => void
  showSource?: boolean
  pool: BackendPool | null
}

const TIME_RANGES = [
  { label: '1小时', hours: 1 },
  { label: '6小时', hours: 6 },
  { label: '12小时', hours: 12 },
  { label: '24小时', hours: 24 },
]

export function NodeDetail({ node, onClose, showSource, pool }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [isDark, setIsDark] = useState(false)
  const [tcpHours, setTcpHours] = useState(1)
  const [pingHours, setPingHours] = useState(1)

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'))
  }, [])

  useEffect(() => {
    if (!node) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [node, onClose])

  const { tcpData, loading: tcpLoading } = useNodeLatency(
    pool,
    node?.source ?? null,
    node?.uuid ?? null,
    tcpHours,
  )

  const { pingData, loading: pingLoading } = useNodeLatency(
    pool,
    node?.source ?? null,
    node?.uuid ?? null,
    pingHours,
  )

  if (!node) return null

  const u = deriveUsage(node)
  const d = node.dynamic
  const s = node.static?.system
  const cpu = node.static?.cpu
  const tags = node.meta?.tags ?? []
  const virt = virtLabel(node)
  const logo = distroLogo(node)
  const swap =
    d?.total_swap && d.used_swap != null ? (d.used_swap / d.total_swap) * 100 : undefined
  const loadAvg =
    d?.load_one != null && d?.load_five != null && d?.load_fifteen != null
      ? `${d.load_one.toFixed(2)} / ${d.load_five.toFixed(2)} / ${d.load_fifteen.toFixed(2)}`
      : null
  const history = node.history || []

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-6 select-none">
      <div className="md-scrim absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className="md-detail-dialog md-dialog relative w-full sm:max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        role="dialog"
        aria-modal="true"
        aria-label={displayName(node)}
      >
        <div className="flex items-start gap-3 px-4 sm:px-6 pt-4 sm:pt-5 pb-4 border-b border-md-outline-variant/60 shrink-0">
          {logo && (
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 mt-0.5"
              style={{ background: 'var(--md-surface-container)' }}
            >
              <img src={logo} alt="" className="w-6 h-6 object-contain" loading="lazy" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-md-on-surface truncate">
                {displayName(node)}
              </h2>
              <StatusDot online={node.online} />
              <span
                className="text-[11px] font-medium px-2.5 py-0.5 rounded-full"
                style={{
                  background: node.online ? 'var(--md-ok-container)' : 'var(--md-error-container)',
                  color: node.online ? 'var(--md-on-ok-container)' : 'var(--md-on-error-container)',
                }}
              >
                {node.online ? '在线' : '离线'}
              </span>
              {node.meta?.region && (
                <GlassBadge>
                  <Flag code={node.meta.region} className="w-3.5 h-2.5" />
                  {node.meta.region}
                </GlassBadge>
              )}
              {showSource && <GlassBadge>{node.source}</GlassBadge>}
              {virt && <GlassBadge>{virt}</GlassBadge>}
              {tags.map(t => (
                <GlassBadge key={t}>{t}</GlassBadge>
              ))}
            </div>
            <p className="text-xs font-mono text-md-on-surface-variant mt-1 truncate">{node.uuid}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="md-icon-btn shrink-0 mt-0.5"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 space-y-5">
          <Section title="资源状态">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-6 gap-x-4 py-2">
              <Ring label="CPU" value={u.cpu} sub={loadAvg ?? undefined} />
              <Ring
                label="内存"
                value={u.mem}
                sub={u.memTotal ? `${bytes(u.memUsed)} / ${bytes(u.memTotal)}` : undefined}
              />
              <Ring
                label="磁盘"
                value={u.disk}
                sub={u.diskTotal ? `${bytes(u.diskUsed)} / ${bytes(u.diskTotal)}` : undefined}
              />
              {swap != null && (
                <Ring
                  label="Swap"
                  value={swap}
                  sub={`${bytes(d?.used_swap)} / ${bytes(d?.total_swap)}`}
                />
              )}
            </div>
          </Section>

          {history.length > 1 && (
            <Section title={`近 ${history.length * 2} 秒趋势`}>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Spark
                  data={history}
                  dataKey="cpu"
                  label="CPU %"
                  stroke="var(--md-primary-strong)"
                  domain={[0, 100]}
                  format={pct}
                  isDark={isDark}
                />
                <Spark
                  dataKey="mem"
                  data={history}
                  label="内存 %"
                  stroke="var(--md-ok)"
                  domain={[0, 100]}
                  format={pct}
                  isDark={isDark}
                />
                <Spark
                  dataKey="netIn"
                  data={history}
                  label="下行带宽"
                  stroke="var(--md-tertiary)"
                  format={v => `${bytes(v)}/s`}
                  isDark={isDark}
                />
                <Spark
                  dataKey="netOut"
                  data={history}
                  label="上行带宽"
                  stroke="var(--md-warn)"
                  format={v => `${bytes(v)}/s`}
                  isDark={isDark}
                />
              </div>
            </Section>
          )}

          <LatencyBlock
            title="TCP 延迟"
            rows={tcpData}
            type="tcp_ping"
            loading={tcpLoading}
            isDark={isDark}
            hours={tcpHours}
            onHoursChange={setTcpHours}
          />
          <LatencyBlock
            title="ICMP 延迟"
            rows={pingData}
            type="ping"
            loading={pingLoading}
            isDark={isDark}
            hours={pingHours}
            onHoursChange={setPingHours}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Section title="系统信息">
              <div className="space-y-2 pt-1">
                <KV k="主机名" v={s?.system_host_name} />
                <KV k="操作系统" v={osLabel(node)} />
                <KV k="内核版本" v={s?.system_kernel || s?.system_kernel_version} />
                <KV k="CPU 架构" v={s?.arch || s?.cpu_arch} />
                <KV k="虚拟化技术" v={virt} />
                <KV k="CPU 型号" v={cpu?.brand || cpu?.per_core?.[0]?.brand} />
                <KV
                  k="CPU 核心"
                  v={
                    cpu?.physical_cores != null
                      ? `${cpu.physical_cores} 物理 / ${cpu.logical_cores} 逻辑`
                      : cpu?.per_core?.length
                        ? `${cpu.per_core.length} 核`
                        : null
                  }
                />
              </div>
            </Section>

            <Section title="网络与负载">
              <div className="space-y-2 pt-1">
                <KV k="累计接收流量" v={d?.total_received != null ? bytes(d.total_received) : null} />
                <KV k="累计发送流量" v={d?.total_transmitted != null ? bytes(d.total_transmitted) : null} />
                <KV k="实时磁盘读" v={d?.read_speed != null ? `${bytes(d.read_speed)}/s` : null} />
                <KV k="实时磁盘写" v={d?.write_speed != null ? `${bytes(d.write_speed)}/s` : null} />
                <KV k="进程数" v={d?.process_count} />
                <KV
                  k="TCP / UDP 连接"
                  v={
                    d?.tcp_connections != null || d?.udp_connections != null
                      ? `${d?.tcp_connections ?? '—'} / ${d?.udp_connections ?? '—'}`
                      : null
                  }
                />
                <KV k="运行时长" v={uptime(d?.uptime)} />
                <KV k="最近更新" v={relativeAge(d?.timestamp)} />
              </div>
            </Section>

            <TrafficCycleSection meta={node.meta} />

            {hasCost(node.meta) && <CostSection meta={node.meta} />}
          </div>
        </div>
      </div>
    </div>
  )
}

function Section({
  title,
  action,
  children,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="md-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="text-xs uppercase tracking-wider font-semibold text-md-on-surface-variant">
          {title}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function KV({ k, v }: { k: string; v: ReactNode }) {
  if (v == null || v === '') return null
  return (
    <div className="flex justify-between items-center gap-3 text-sm py-1.5 px-2.5 rounded-xl hover:bg-md-surface-container transition-colors">
      <span className="text-md-on-surface-variant font-normal">{k}</span>
      <span className="font-mono text-right text-md-on-surface font-medium truncate">
        {v}
      </span>
    </div>
  )
}

function Ring({ label, value, sub }: { label: string; value?: number; sub?: string }) {
  const r = 40
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(100, value ?? 0))
  const hasValue = Number.isFinite(value)
  const color = v >= 90 ? 'var(--md-error)' : v >= 70 ? 'var(--md-warn)' : 'var(--md-primary-strong)'

  return (
    <div className="flex flex-col items-center gap-2 min-w-0">
      <div className="relative w-24 h-24 sm:w-28 sm:h-28">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            strokeWidth={8}
            style={{ stroke: 'var(--md-surface-container-high)' }}
          />
          {hasValue && (
            <circle
              cx="50"
              cy="50"
              r={r}
              fill="none"
              strokeWidth={8}
              style={{ stroke: color, transition: 'stroke-dashoffset 400ms var(--md-ease)' }}
              strokeDasharray={c}
              strokeDashoffset={c - (c * v) / 100}
              strokeLinecap="round"
            />
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center text-base sm:text-lg font-semibold text-md-on-surface font-mono">
          {pct(value)}
        </div>
      </div>
      <div className="text-sm font-semibold text-md-on-surface mt-1">{label}</div>
      {sub && (
        <div
          className="text-xs font-mono text-md-on-surface-variant truncate max-w-full"
          title={sub}
        >
          {sub}
        </div>
      )}
    </div>
  )
}

interface SparkProps {
  data: HistorySample[]
  dataKey: keyof HistorySample
  label: string
  stroke: string
  domain?: [number, number]
  format: (v: number) => string
  isDark?: boolean
}

function Spark({ data, dataKey, label, stroke, domain, format, isDark }: SparkProps) {
  const last = Number(data.at(-1)?.[dataKey] ?? 0)
  const id = `g-${dataKey}`
  const tooltipStyle = isDark ? DARK_TOOLTIP_STYLE : TOOLTIP_STYLE

  return (
    <div className="md-tonal-box rounded-2xl p-4">
      <div className="flex justify-between items-baseline mb-2">
        <span className="text-[11px] font-semibold text-md-on-surface-variant">{label}</span>
        <span className="font-mono text-xs font-semibold text-md-on-surface">
          {format(last)}
        </span>
      </div>
      <div className="h-20">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={stroke} stopOpacity={0.35} />
                <stop offset="95%" stopColor={stroke} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="t" hide />
            <YAxis hide domain={domain ?? ['auto', 'auto']} />
            <Tooltip
              contentStyle={tooltipStyle}
              labelFormatter={t => new Date(t).toLocaleTimeString()}
              formatter={(v: number) => [format(v), label]}
            />
            <Area
              type="monotone"
              dataKey={dataKey}
              stroke={stroke}
              strokeWidth={1.8}
              fill={`url(#${id})`}
              isAnimationActive={false}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

interface LatencyBlockProps {
  title: string
  rows: TaskQueryResult[]
  type: LatencyType
  loading: boolean
  isDark?: boolean
  hours: number
  onHoursChange: (h: number) => void
}

const ms = (v: number) => `${v.toFixed(1)} ms`

function LatencyBlock({
  title,
  rows,
  type,
  loading,
  isDark,
  hours,
  onHoursChange,
}: LatencyBlockProps) {
  const { data, series } = useMemo(() => buildLatencyChart(rows, type), [rows, type])
  const stats = useMemo(() => computeLatencyStats(rows, type), [rows, type])
  const [hidden, setHidden] = useState<Set<string>>(() => new Set())
  const empty = data.length === 0
  const tooltipStyle = isDark ? DARK_TOOLTIP_STYLE : TOOLTIP_STYLE

  const visibleSeries = series.filter(s => !hidden.has(s.name))

  const toggle = (name: string) =>
    setHidden(prev => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })

  const rangeSelector = (
    <div className="md-segmented shrink-0" role="group" aria-label="时间范围">
      {TIME_RANGES.map(r => (
        <button
          key={r.hours}
          type="button"
          onClick={() => onHoursChange(r.hours)}
          className={hours === r.hours ? 'active' : ''}
        >
          {r.label}
        </button>
      ))}
    </div>
  )

  return (
    <Section title={title} action={rangeSelector}>
      <div className="md-tonal-box relative h-60 rounded-2xl p-2 mb-4">
        {empty && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-md-on-surface-variant">
            {loading ? '正在从探针节点加载中…' : `暂无 ${type} 延迟数据`}
          </div>
        )}
        {!empty && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <XAxis
                dataKey="t"
                type="number"
                domain={['dataMin', 'dataMax']}
                scale="time"
                tickCount={6}
                tickFormatter={t => {
                  const d = new Date(t)
                  if (hours <= 1) {
                    return d.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })
                  }
                  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
                }}
                tick={{ fontSize: 10, fill: isDark ? '#dec7d0' : '#6f5a62' }}
                axisLine={{ stroke: isDark ? 'rgba(222,199,208,0.18)' : 'rgba(120,74,92,0.18)' }}
                tickLine={{ stroke: isDark ? 'rgba(222,199,208,0.18)' : 'rgba(120,74,92,0.18)' }}
              />
              <YAxis
                tickFormatter={v => `${v}ms`}
                tick={{ fontSize: 10, fill: isDark ? '#dec7d0' : '#6f5a62' }}
                width={48}
                domain={['auto', 'auto']}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelFormatter={t => new Date(Number(t)).toLocaleString()}
                formatter={(v: number) => ms(Number(v))}
              />
              {visibleSeries.map(s => (
                <Line
                  key={s.name}
                  type="monotone"
                  dataKey={s.name}
                  stroke={s.color}
                  strokeWidth={1.8}
                  dot={false}
                  connectNulls
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}
        {!empty && loading && (
          <div
            className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-md-primary animate-pulse"
            title="数据同步中"
          />
        )}
      </div>

      {stats.length > 0 && (
        <div className="mt-3 border-t border-md-outline-variant/60 pt-3.5 space-y-1">
          <div className="flex items-center px-2.5 pb-1 text-[11px] font-semibold text-md-on-surface-variant uppercase tracking-wider">
            <span className="flex-1">检测来源节点</span>
            <span className="w-20 text-right">平均延迟</span>
            <span className="w-16 text-right">抖动</span>
            <span className="w-14 text-right">丢包</span>
          </div>
          <div className="space-y-0.5">
            {stats.map(s => (
              <LatencyStatsRow
                key={s.name}
                stat={s}
                hidden={hidden.has(s.name)}
                onToggle={() => toggle(s.name)}
              />
            ))}
          </div>
        </div>
      )}
    </Section>
  )
}

function LatencyStatsRow({
  stat,
  hidden,
  onToggle,
}: {
  stat: LatencyStats
  hidden: boolean
  onToggle: () => void
}) {
  const { name, color, avg, jitter, lossRate } = stat

  return (
    <div
      onClick={onToggle}
      className={cn(
        'flex items-center px-2.5 py-1.5 rounded-xl text-xs cursor-pointer select-none transition-colors',
        'hover:bg-md-surface-container',
        hidden ? 'opacity-35' : 'opacity-100',
      )}
    >
      <span className="flex items-center gap-2.5 flex-1 min-w-0 text-md-on-surface">
        <span
          className="inline-block w-3.5 h-1 rounded-full shrink-0"
          style={{ background: color }}
        />
        <span className="truncate font-medium">{name}</span>
      </span>
      <span className="w-20 text-right tabular-nums font-mono text-md-on-surface font-semibold">
        {avg != null ? ms(avg) : '—'}
      </span>
      <span className="w-16 text-right tabular-nums font-mono text-md-on-surface-variant font-normal">
        {jitter != null ? ms(jitter) : '—'}
      </span>
      <span
        className={cn(
          'w-14 text-right tabular-nums font-mono',
          lossRate >= 5
            ? 'text-md-error font-semibold'
            : 'text-md-on-surface-variant font-normal',
        )}
      >
        {lossRate.toFixed(1)}%
      </span>
    </div>
  )
}

function GlassBadge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full',
        'bg-md-surface-container text-md-on-surface-variant uppercase tracking-wide font-medium',
        className,
      )}
    >
      {children}
    </span>
  )
}

function TrafficCycleSection({ meta }: { meta: NodeMeta }) {
  const limitGb = meta.trafficLimit
  const hasLimit = typeof limitGb === 'number' && limitGb > 0
  const limitBytes = hasLimit ? limitGb * 1024 * 1024 * 1024 : 0
  const usedBytes = meta.trafficUsed ?? 0
  const remainingBytes = hasLimit ? Math.max(0, limitBytes - usedBytes) : 0
  const remainingPct = hasLimit ? Math.round((remainingBytes / limitBytes) * 100) : null
  const resetDay = meta.trafficResetDay
  const neverReset = meta.trafficPeriod === 'never'

  let days: number | null = null
  if (neverReset) {
    days = null
  } else if (resetDay) {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const makeDate = (year: number, month: number) => {
      const lastDay = new Date(year, month + 1, 0).getDate()
      return new Date(year, month, Math.min(resetDay, lastDay))
    }
    let target = makeDate(today.getFullYear(), today.getMonth())
    if (target.getTime() <= today.getTime()) {
      target = makeDate(today.getFullYear(), today.getMonth() + 1)
    }
    days = Math.round((target.getTime() - today.getTime()) / 86400000)
  }

  let daysLabel: string
  let daysClass = ''
  if (neverReset) daysLabel = '—'
  else if (days == null) daysLabel = '未设置'
  else {
    daysLabel = `${days} 天`
    if (days <= 3) daysClass = 'text-md-error'
    else if (days <= 7) daysClass = 'text-md-warn'
  }

  const barColor =
    remainingPct == null
      ? 'bg-md-outline'
      : remainingPct <= 10
        ? 'bg-md-error'
        : remainingPct <= 30
          ? 'bg-md-warn'
          : 'bg-md-ok'

  return (
    <Section title="流量与周期">
        <div className="space-y-2 pt-1">
          <KV k="周期流量" v={hasLimit ? `${limitGb} GiB` : '∞'} />
          <KV k="重置日期" v={neverReset ? '不重置' : resetDay ? `每月 ${resetDay} 号` : '未设置'} />
          <KV
            k="剩余天数"
            v={<span className={cn(daysClass, 'font-semibold')}>{daysLabel}</span>}
          />
          <KV k="剩余流量" v={hasLimit ? bytes(remainingBytes) : '∞'} />

          {hasLimit && remainingPct != null && (
            <div className="mt-4 px-1">
              <div className="md-progress-track">
                <div
                  className={cn('h-full rounded-full transition-all duration-500', barColor)}
                  style={{ width: `${Math.max(0, Math.min(100, remainingPct))}%` }}
                />
              </div>
              <div className="text-[10px] font-mono text-center text-md-on-surface-variant mt-2 font-normal">
                流量剩余 {remainingPct}%
              </div>
            </div>
          )}
        </div>
    </Section>
  )
}

function CostSection({ meta }: { meta: NodeMeta }) {
  const days = remainingDays(meta.expireTime)
  const value = remainingValue(meta)
  const progress = cycleProgress(meta)
  const unit = meta.priceUnit || '$'

  let daysLabel: string
  let daysClass = ''
  if (days == null) daysLabel = '未设置'
  else if (days < 0) {
    daysLabel = `已过期 ${Math.abs(days)} 天`
    daysClass = 'text-md-error'
  } else if (days <= 7) {
    daysLabel = `${days} 天`
    daysClass = 'text-md-error'
  } else if (days <= 30) {
    daysLabel = `${days} 天`
    daysClass = 'text-md-warn'
  } else {
    daysLabel = `${days} 天`
  }

  const barColor =
    days == null || days < 0
      ? 'bg-md-outline'
      : days <= 7
        ? 'bg-md-error'
        : days <= 30
          ? 'bg-md-warn'
          : 'bg-md-ok'

  return (
    <Section title="账单与费用">
      <div className="space-y-2 pt-1">
        <KV k="续费金额" v={meta.price > 0 ? `${unit}${meta.price} / ${meta.priceCycle} 天` : null} />
        <KV k="到期时间" v={meta.expireTime || null} />
        <KV k="剩余天数" v={<span className={cn(daysClass, 'font-semibold')}>{daysLabel}</span>} />
        <KV k="剩余价值 (估)" v={meta.price > 0 ? `${unit}${value.toFixed(2)}` : null} />

        {meta.expireTime && days != null && (
          <div className="mt-4 px-1">
            <div className="md-progress-track">
              <div
                className={cn('h-full rounded-full transition-all duration-500', barColor)}
                style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
              />
            </div>
            <div className="text-[10px] font-mono text-center text-md-on-surface-variant mt-2 font-normal">
              周期剩余 {progress.toFixed(0)}%
            </div>
          </div>
        )}
      </div>
    </Section>
  )
}
