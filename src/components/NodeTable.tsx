import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import { Flag } from './Flag'
import { StatusDot } from './StatusDot'
import { bytes, pct, relativeAge } from '../utils/format'
import { deriveUsage, displayName, distroLogo, virtLabel } from '../utils/derive'
import { cn } from '../utils/cn'
import type { Node } from '../types'

interface Props {
  nodes: Node[]
  onOpen?: (uuid: string) => void
}

export function NodeTable({ nodes, onOpen }: Props) {
  return (
    <div className="md-card overflow-hidden select-none">
      <div className="w-full overflow-x-auto">
        <Table>
          <TableHeader className="bg-md-surface-container border-b border-md-outline-variant">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-8 shrink-0" />
              <TableHead className="text-md-on-surface-variant whitespace-nowrap font-semibold">名称</TableHead>
              <TableHead className="w-16 min-w-[4rem] text-center text-md-on-surface-variant whitespace-nowrap font-semibold">地区</TableHead>
              <TableHead className="text-md-on-surface-variant whitespace-nowrap font-semibold">架构</TableHead>
              <TableHead className="text-md-on-surface-variant whitespace-nowrap font-semibold">CPU</TableHead>
              <TableHead className="text-md-on-surface-variant whitespace-nowrap font-semibold">内存</TableHead>
              <TableHead className="text-md-on-surface-variant whitespace-nowrap font-semibold">磁盘</TableHead>
              <TableHead className="text-md-on-surface-variant whitespace-nowrap font-semibold">下行</TableHead>
              <TableHead className="text-md-on-surface-variant whitespace-nowrap font-semibold">上行</TableHead>
              <TableHead className="w-20 min-w-[4.5rem] text-md-on-surface-variant whitespace-nowrap font-semibold">更新</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {nodes.map(n => {
              const u = deriveUsage(n)
              const logo = distroLogo(n)
              const virt = virtLabel(n)
              return (
                <TableRow
                  key={n.uuid}
                  onClick={() => onOpen?.(n.uuid)}
                  className={cn(
                    'cursor-pointer transition-colors group border-b border-md-outline-variant/50 hover:bg-md-surface-container',
                    !n.online && 'opacity-60',
                  )}
                >
                  <TableCell className="shrink-0">
                    <StatusDot online={n.online} />
                  </TableCell>
                  <TableCell className="font-semibold text-md-on-surface whitespace-nowrap">
                    <div className="flex items-center gap-2 min-w-0">
                      {logo && (
                        <img
                          src={logo}
                          alt=""
                          className="w-4 h-4 shrink-0 object-contain"
                          loading="lazy"
                        />
                      )}
                      <span className="truncate tracking-tight">{displayName(n)}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center whitespace-nowrap min-w-[4rem]">
                    {n.meta?.region ? (
                      <Flag code={n.meta.region} className="inline-block" />
                    ) : (
                      <span className="text-md-on-surface-variant text-sm font-medium">—</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {virt ? (
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full border border-md-outline-variant text-md-on-surface-variant uppercase tracking-wide font-medium">
                        {virt}
                      </span>
                    ) : (
                      <span className="text-md-on-surface-variant font-medium">—</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <CellBar value={u.cpu} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <CellBar
                      value={u.mem}
                      hint={u.memTotal ? `${bytes(u.memUsed)} / ${bytes(u.memTotal)}` : null}
                    />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <CellBar
                      value={u.disk}
                      hint={u.diskTotal ? `${bytes(u.diskUsed)} / ${bytes(u.diskTotal)}` : null}
                    />
                  </TableCell>
                  <TableCell className="font-mono text-md-on-surface whitespace-nowrap font-medium">{bytes(u.netIn || 0)}/s</TableCell>
                  <TableCell className="font-mono text-md-on-surface whitespace-nowrap font-medium">{bytes(u.netOut || 0)}/s</TableCell>
                  <TableCell className="font-mono text-xs text-md-on-surface-variant whitespace-nowrap min-w-[4.5rem] font-normal">
                    {relativeAge(u.ts)}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function CellBar({ value, hint }: { value: number | undefined; hint?: string | null }) {
  const pctVal = Math.max(0, Math.min(100, value ?? 0))
  const fill = pctVal >= 90 ? 'var(--md-error)' : pctVal >= 70 ? 'var(--md-warn)' : 'var(--md-primary-strong)'
  return (
    <div className="flex items-center gap-2 min-w-[120px]" title={hint || ''}>
      <div className="md-progress-track flex-1 h-2">
        <div className="md-progress-fill" style={{ width: `${pctVal}%`, background: fill }} />
      </div>
      <span className="font-mono text-xs w-12 text-right text-md-on-surface font-semibold">{pct(value)}</span>
    </div>
  )
}
