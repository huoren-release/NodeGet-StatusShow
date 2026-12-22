import { useState } from 'react'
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

function ChickenIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 3c-1 0-1.5.8-1.5 1.5 0 .2.05.5.15.7-.7.2-1.15.8-1.15 1.5 0 .2.05.5.15.7-.8.2-1.35.9-1.35 1.7 0 .3.1.6.25.9" />
      <path d="M14.5 7.5C16.5 7.5 18 9 18 11c0 .8-.3 1.6-.7 2.2C18.2 14.5 19 16.2 19 18c0 1.7-1.3 3-3 3H8c-2.8 0-5-2.2-5-5 0-3.2 2.3-5.9 5.4-6.4C8.7 8.5 10.4 7.5 12.5 7.5h2z" />
      <path d="M18 10l3.5 1.2-3.5 1.2" />
      <circle cx="14" cy="10.5" r="0.8" fill="currentColor" />
      <path d="M10 14c1.8 0 3.2 1.3 3.5 3" />
      <path d="M9 21v2m0 0l-1.2.8M9 23l1.2.8M14 21v2m0 0l-1.2.8M14 23l1.2.8" />
    </svg>
  )
}

export function Navbar({ siteName, logo, query, onQuery, sort, onSort }: Props) {
  const [mobileSearch, setMobileSearch] = useState(false)

  const searchInput = (
    <>
      <SearchIcon className="h-4 w-4 text-md-on-surface-variant shrink-0" />
      <input
        type="text"
        name="site-search"
        id="site-search"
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-5 flex items-center justify-between gap-3">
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

          <button
            type="button"
            className="md-icon-btn md:hidden"
            onClick={() => setMobileSearch(v => !v)}
            aria-label="搜索"
            aria-expanded={mobileSearch}
          >
            <SearchIcon className="h-4 w-4" />
          </button>

          <a
            href="https://alice.123906.xyz/chicken/"
            target="_blank"
            rel="noopener noreferrer"
            className="md-icon-btn"
            title="进入小鸡列表"
            aria-label="进入小鸡列表"
          >
            <ChickenIcon className="h-5 w-5" />
          </a>

          <SortMenu value={sort} onChange={onSort} />
          <ThemeToggle />
        </div>
      </div>

      {mobileSearch && (
        <div className="md:hidden px-4 pb-4">
          <div className="flex items-center gap-2 md-search h-11 px-3.5 w-full">{searchInput}</div>
        </div>
      )}
    </header>
  )
}
