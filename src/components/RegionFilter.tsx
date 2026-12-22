import { Check } from 'lucide-react'
import { Flag } from './Flag'
import { cn } from '../utils/cn'

interface Props {
  regions: { code: string; count: number }[]
  total: number
  active: string | null
  onChange: (code: string | null) => void
}

export function RegionFilter({ regions, total, active, onChange }: Props) {
  if (regions.length === 0) return null

  return (
    <div
      className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 max-w-full"
      role="group"
      aria-label="按地区筛选"
    >
      <button
        type="button"
        onClick={() => onChange(null)}
        className={cn('md-chip shrink-0', active === null && 'selected')}
      >
        {active === null && <Check className="h-3.5 w-3.5" />}
        <span>全部</span>
        <span className="tabular-nums opacity-75">{total}</span>
      </button>

      {regions.map(r => (
        <button
          key={r.code}
          type="button"
          onClick={() => onChange(r.code)}
          className={cn('md-chip shrink-0', active === r.code && 'selected')}
        >
          {active === r.code && <Check className="h-3.5 w-3.5" />}
          <Flag code={r.code} className="w-3.5 h-2.5 shrink-0" />
          <span>{r.code}</span>
          <span className="tabular-nums opacity-75">{r.count}</span>
        </button>
      ))}
    </div>
  )
}
