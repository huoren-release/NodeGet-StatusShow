import { useEffect, useState } from 'react'
import { parseGitRepo } from '../utils/git'
import { FolderSync } from 'lucide-react'

export function Footer({
  text,
  repo,
  dist_page,
}: {
  text?: string
  repo?: string
  dist_page?: string
}) {
  const [latest, setLatest] = useState<string | null>(null)

  const git = parseGitRepo(repo)
  const PKG_URL = `https://raw.githubusercontent.com/${git.user}/${git.repo}/main/package.json`

  useEffect(() => {
    fetch(PKG_URL)
      .then(r => (r.ok ? r.json() : null))
      .then(j => j?.version && setLatest(String(j.version)))
      .catch(() => {})
  }, [PKG_URL])

  const outdated = latest != null && latest !== __APP_VERSION__
  const laststDist = dist_page
    ? `${dist_page}/NodeGet-StatusShow.zip?version=v${latest}`
    : `${repo}/releases`

  return (
    <footer className="relative z-10 w-full max-w-[1560px] mx-auto pt-2 pb-0">
      <div className="flex items-center justify-between gap-3 text-xs">
        <a
          href="https://nezha.wiki/"
          target="_blank"
          rel="noreferrer"
          className="px-4 py-2 rounded-full font-semibold text-md-on-surface-variant hover:text-[color:var(--md-primary-strong)] hover:bg-md-surface-container transition-colors"
        >
          {text || 'Powerd By Nezha'}
        </a>

        {outdated && (
          <a
            href={laststDist}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-1.5 rounded-full font-bold inline-flex items-center"
            style={{ background: 'var(--md-error-container)', color: 'var(--md-on-error-container)' }}
            title="检测到新版本，请及时升级以获得最佳体验和安全性"
          >
            <FolderSync className="inline-block w-3.5 mr-1.5 opacity-90" />
            升级到 v{latest}
          </a>
        )}
      </div>
    </footer>
  )
}
