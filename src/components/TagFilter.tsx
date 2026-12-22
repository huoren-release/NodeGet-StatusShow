import { Check } from 'lucide-react'
import { cn } from '../utils/cn'

interface Props {
  tags: string[]
  active: string | null
  onChange: (tag: string | null) => void
}

export function TagFilter({ tags, active, onChange }: Props) {
  if (tags.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(null)}
        className={cn('md-chip', active === null && 'selected')}
      >
        {active === null && <Check className="h-3.5 w-3.5" />}
        全部
      </button>
      {tags.map(t => (
        <button
          key={t}
          type="button"
          onClick={() => onChange(t)}
          className={cn('md-chip', active === t && 'selected')}
        >
          {active === t && <Check className="h-3.5 w-3.5" />}
          {t}
        </button>
      ))}
    </div>
  )
}
