import { ArrowDown, ArrowUp, Clock } from 'lucide-react'
import { Flag } from './Flag'
import { bytes, pct, relativeAge, uptime } from '../utils/format'
import { deriveUsage, displayName, distroLogo, osLabel, virtLabel } from '../utils/derive'
import { cn } from '../utils/cn'
import type { Node } from '../types'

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

export function NodeCard({ node }: { node: Node }) {
  const u = deriveUsage(node)
  const tags = Array.isArray(node.meta?.tags) ? node.meta.tags : []
  const os =
    [node.static?.system?.system_name, node.static?.system?.system_os_version]
      .filter(Boolean)
      .join(' ') || osLabel(node)
  const logo = distroLogo(node)
  const virt = virtLabel(node)

  const limitGb = node.meta?.trafficLimit
  const usedBytes = node.meta?.trafficUsed ?? 0
  const resetDay = node.meta?.trafficResetDay ?? 1

  const hasLimit = typeof limitGb === 'number' && limitGb > 0
  const limitBytes = hasLimit ? limitGb * 1024 * 1024 * 1024 : 0
  const trafficPct = hasLimit ? Math.min(100, Math.max(0, (usedBytes / limitBytes) * 100)) : undefined

  const st = statusStyle(node.online)
  const cpu = u.cpu
  const cpuFill = (cpu ?? 0) >= 70 ? 'var(--md-warn)' : 'var(--md-primary)'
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
              <h3 className="text-base font-semibold truncate text-md-on-surface" title={displayName(node)}>
                {displayName(node)}
              </h3>
              <p className="text-xs truncate mt-0.5 text-md-on-surface-variant">
                {[os, virt].filter(Boolean).join(' · ') || '—'}
              </p>
            </div>
          </div>
          <span
            className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full shrink-0"
            style={{ background: st.bg, color: st.fg }}
          >
            <span className="status-dot" style={{ background: st.dot }} />
            <span>{st.label}</span>
          </span>
        </div>

        <div className="space-y-3">
          <Metric
            label="CPU"
            value={cpu}
            fill={cpuFill}
            meta={
              node.dynamic?.load_one != null
                ? `Load ${node.dynamic.load_one.toFixed(2)}`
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
            fill="var(--md-primary)"
            meta={trafficMeta}
            overrideValueText={hasLimit ? undefined : '∞'}
            sub={hasLimit ? `每月 ${resetDay} 号重置` : undefined}
          />
        </div>

        <div className="md-tonal-box p-3.5 space-y-3 mt-auto">
          <div
            className="pb-2.5"
            style={{ borderBottom: '1px solid var(--md-outline-variant)' }}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-medium tabular-nums">
              <span className="text-md-primary font-semibold whitespace-nowrap">实时速率</span>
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

          <div className="grid grid-cols-2 gap-2 text-center tabular-nums">
            <div className="md-ping-tile rounded-xl py-2 px-1">
              <div className="text-[11px] text-md-on-surface-variant inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> 在线时长
              </div>
              <div className="text-xs sm:text-sm font-semibold mt-0.5 text-md-on-surface">
                {uptime(u.uptime)}
              </div>
            </div>
            <div className="md-ping-tile rounded-xl py-2 px-1">
              <div className="text-[11px] text-md-on-surface-variant">最近更新</div>
              <div className="text-xs sm:text-sm font-semibold mt-0.5 text-md-on-surface">
                {relativeAge(u.ts)}
              </div>
            </div>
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
        <span className="font-medium text-md-on-surface-variant shrink-0">{label}</span>
        <span className="min-w-0 truncate text-right">
          <strong className="text-md-on-surface">{overrideValueText ?? pct(value)}</strong>
          {meta && <span className="ml-1 text-md-on-surface-variant">{meta}</span>}
        </span>
      </div>
      <div className="md-progress-track">
        <div className="md-progress-fill" style={{ width: `${pctVal}%`, background: fill }} />
        <span className="md-progress-stop" style={{ background: fill }} />
      </div>
      {sub && <div className="text-[11px] mt-1 text-md-on-surface-variant">{sub}</div>}
    </div>
  )
}
