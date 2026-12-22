import { useEffect, useState } from 'react'
import { taskQuery } from '../api/methods'
import type { BackendPool } from '../api/pool'
import type { TaskQueryResult } from '../types'

const REFRESH_MS = 60_000
const QUERY_TIMEOUT_MS = 20_000
const WINDOW_MS = 60 * 60 * 1000
const SAMPLE_LIMIT = 1000

function clean(rows: TaskQueryResult[] | undefined): TaskQueryResult[] {
  const map = new Map<string, TaskQueryResult>()
  for (const r of rows ?? []) {
    if (!r.cron_source || r.cron_source === '未知') continue
    const key = `${r.timestamp}-${r.cron_source}`
    map.set(key, r)
  }
  return [...map.values()].sort((a, b) => a.timestamp - b.timestamp)
}

export function useTriLatency(
  pool: BackendPool | null,
  source: string | null,
  uuid: string | null,
  enabled = true,
) {
  const [rows, setRows] = useState<TaskQueryResult[]>([])

  useEffect(() => {
    if (!pool || !source || !uuid || !enabled) return
    const entry = pool.entries.find(e => e.name === source)
    if (!entry) return

    let cancelled = false

    const fetchOnce = async () => {
      const now = Date.now()
      try {
        const data = await taskQuery(
          entry.client,
          [
            { uuid },
            { timestamp_from_to: [now - WINDOW_MS, now] },
            { type: 'tcp_ping' },
            { limit: SAMPLE_LIMIT },
          ],
          QUERY_TIMEOUT_MS,
        )
        if (!cancelled) setRows(clean(data))
      } catch {
        // 保留上一次结果，等待下一轮刷新
      }
    }

    fetchOnce()
    const timer = setInterval(fetchOnce, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [pool, source, uuid, enabled])

  return rows
}
