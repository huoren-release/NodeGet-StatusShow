import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpDown, Check } from 'lucide-react'
import { cn } from '../utils/cn'
import type { Sort } from '../types'

const OPTIONS: { value: Sort; label: string }[] = [
  { value: 'default', label: '默认' },
  { value: 'name', label: '名称' },
  { value: 'region', label: '地区' },
  { value: 'cpu', label: 'CPU 占用' },
  { value: 'mem', label: '内存占用' },
  { value: 'disk', label: '磁盘占用' },
  { value: 'netIn', label: '下行速度' },
  { value: 'netOut', label: '上行速度' },
  { value: 'uptime', label: '在线时长' },
]

export function SortMenu({ value, onChange }: { value: Sort; onChange: (v: Sort) => void }) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ top: number; right: number }>({ top: 0, right: 0 })
  const btnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const current = OPTIONS.find(o => o.value === value) ?? OPTIONS[0]

  const updatePosition = () => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect()
      setCoords({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right,
      })
    }
  }

  const handleToggle = () => {
    if (!open) updatePosition()
    setOpen(prev => !prev)
  }

  useEffect(() => {
    if (!open) return
    updatePosition()

    const onScrollOrResize = () => updatePosition()
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node
      if (!btnRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }

    window.addEventListener('resize', onScrollOrResize)
    window.addEventListener('scroll', onScrollOrResize, true)
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)

    return () => {
      window.removeEventListener('resize', onScrollOrResize)
      window.removeEventListener('scroll', onScrollOrResize, true)
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        aria-haspopup="menu"
        aria-expanded={open}
        title={`排序: ${current.label}`}
        className={cn('md-icon-btn', open && 'active')}
      >
        <ArrowUpDown className="h-4 w-4" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              right: `${coords.right}px`,
            }}
            className="md-menu w-44 z-[100] origin-top-right animate-in fade-in-0 zoom-in-95 duration-150"
            role="menu"
          >
            <div className="space-y-0.5">
              {OPTIONS.map(o => {
                const active = o.value === value
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onChange(o.value)
                      setOpen(false)
                    }}
                    className={cn('md-menu-item', active && 'active')}
                  >
                    <span>{o.label}</span>
                    {active && <Check className="h-3.5 w-3.5 ml-2 shrink-0 stroke-[2.5]" />}
                  </button>
                )
              })}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
