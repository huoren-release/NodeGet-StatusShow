import { Search as SearchIcon, X } from 'lucide-react'
import { ThemeToggle } from './ThemeToggle'
import { SortMenu } from './SortMenu'
import type { Sort } from '../types'

interface Props {
  siteName: string
  logo?: string
  query: string
  onQuery: (v: string) => void
  sort: Sort
  onSort: (v: Sort) => void
}

export function Navbar({ siteName, logo, query, onQuery, sort, onSort }: Props) {
  const searchInput = (
    <>
      <SearchIcon className="h-4 w-4 text-md-on-surface-variant shrink-0" />
      <input
        type="text"
        name="site-search"
        value={query}
        onChange={e => onQuery(e.target.value)}
        placeholder="搜索节点名称、地区或系统…"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        data-form-type="other"
        data-1p-ignore="true"
        data-lpignore="true"
        data-bwignore="true"
        className="w-full bg-transparent text-sm font-medium text-md-on-surface placeholder:text-md-on-surface-variant border-none outline-none min-w-0"
      />
      {query && (
        <button
          type="button"
          className="h-7 w-7 shrink-0 rounded-full flex items-center justify-center text-md-on-surface-variant hover:bg-md-surface-container-high transition-colors"
          onClick={() => onQuery('')}
          aria-label="清空搜索"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </>
  )

  return (
    <header className="w-full">
      <div className="max-w-[1560px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-5 flex items-center justify-between gap-3">
        <a href="./" className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 overflow-hidden ring-1 ring-black/10 dark:ring-white/15"
            style={{ background: 'var(--md-logo-bg)', color: 'var(--md-on-primary-container)' }}
          >
            {logo ? (
              <img src={logo} alt="" className="w-7 h-7 object-contain" style={{ filter: 'var(--md-logo-filter)' }} />
            ) : (
              <span className="font-semibold text-base">{siteName.slice(0, 1)}</span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight truncate text-md-on-surface">
            {siteName}
          </h1>
        </a>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-2 md-search h-10 px-3.5 w-64">
            {searchInput}
          </div>

          <SortMenu value={sort} onChange={onSort} />
          <ThemeToggle />
        </div>
      </div>

      <div className="md:hidden px-4 pb-4">
        <div className="flex items-center gap-2 md-search h-10 px-3.5 w-full">{searchInput}</div>
      </div>
    </header>
  )
}
