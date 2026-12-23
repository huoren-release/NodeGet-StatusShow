import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { ChevronRight, Globe } from 'lucide-react'
import { Flag } from './Flag'
import { StatusDot } from './StatusDot'
import { bytes, pct } from '../utils/format'
import { deriveUsage, displayName, distroLogo } from '../utils/derive'
import type { Node } from '../types'

const MAP_W = 800
const MAP_H = 500
const GEO_URL = `${import.meta.env.BASE_URL}world.geo.json`

const cnameMap = new Map<string, string>()
const knownA2 = new Set<string>()
let mapPromise: Promise<void> | null = null

const REGION_COORDS: Record<string, [number, number]> = {
  US: [-98.5795, 38.8283],
  HK: [114.1694, 22.3193],
  JP: [139.6917, 35.6895],
  TW: [121.5654, 25.033],
  SG: [103.8198, 1.3521],
  CN: [104.1954, 35.8617],
  DE: [10.4515, 51.1657],
  NL: [5.2913, 52.1326],
  GB: [-3.436, 55.3781],
  FR: [2.2137, 46.2276],
  CA: [-106.3468, 56.1304],
  AU: [133.7751, -25.2744],
  KR: [127.7669, 35.9078],
}

interface CountryEntry {
  a2: string
  cname: string
  online: number
  offline: number
  nodes: Node[]
}

interface Props {
  nodes: Node[]
  onOpen?: (uuid: string) => void
}

function ensureMap() {
  if (!mapPromise) {
    mapPromise = fetch(GEO_URL)
      .then(r => r.json())
      .then(geo => {
        for (const f of geo.features ?? []) {
          const a2 = f.properties?.name
          if (!a2) continue
          knownA2.add(a2)
          if (f.properties?.cname) cnameMap.set(a2, f.properties.cname)
        }
        echarts.registerMap('world', geo)
      })
      .catch(err => {
        mapPromise = null
        throw err
      })
  }
  return mapPromise
}

export function WorldMap({ nodes, onOpen }: Props) {
  const [ready, setReady] = useState(false)
  const [selectedA2, setSelectedA2] = useState<string | null>(null)
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))
  const wrapRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)

  useEffect(() => {
    const mo = new MutationObserver(() =>
      setIsDark(document.documentElement.classList.contains('dark')),
    )
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => mo.disconnect()
  }, [])

  useEffect(() => {
    let cancelled = false
    ensureMap().then(() => {
      if (!cancelled) setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const { byCountry, totalOnline, totalNodes } = useMemo(() => {
    const map = new Map<string, CountryEntry>()
    let totalOnline = 0
    let totalNodes = 0

    for (const n of nodes) {
      const a2 = n.meta?.region?.trim().toUpperCase()
      if (!a2 || !/^[A-Z]{2}$/.test(a2)) continue
      totalNodes++
      if (n.online) totalOnline++

      const cname = cnameMap.get(a2) || a2
      const e = map.get(a2) || { a2, cname, online: 0, offline: 0, nodes: [] }
      if (n.online) e.online++
      else e.offline++
      e.nodes.push(n)
      map.set(a2, e)
    }

    return { byCountry: map, totalOnline, totalNodes }
  }, [nodes])

  const activeEntry = useMemo(() => {
    if (selectedA2 && byCountry.has(selectedA2)) {
      return byCountry.get(selectedA2)!
    }
    return {
      a2: 'ALL',
      cname: '全部区域',
      online: totalOnline,
      offline: totalNodes - totalOnline,
      nodes: nodes.filter(n => {
        const a2 = n.meta?.region?.trim().toUpperCase()
        return a2 && /^[A-Z]{2}$/.test(a2)
      }),
    }
  }, [selectedA2, byCountry, totalOnline, totalNodes, nodes])

  const liveRef = useRef({ byCountry, onOpen, setSelectedA2 })
  useEffect(() => {
    liveRef.current = { byCountry, onOpen, setSelectedA2 }
  })

  const option = useMemo(() => {
    const activeA2List = Array.from(byCountry.keys())
    const p = isDark
      ? {
          land: '#44313a',
          border: '#1a1115',
          region: '#5a3d49',
          regionSelected: '#ff94ba',
          marker: '#ff94ba',
          markerOff: '#ffa89e',
          markerSelected: '#ff94ba',
          markerBorder: '#1a1115',
        }
      : {
          land: '#d9b4c3',
          border: '#f4e3ea',
          region: '#c995ab',
          regionSelected: '#ad255b',
          marker: '#ff94ba',
          markerOff: '#b31414',
          markerSelected: '#ad255b',
          markerBorder: '#ffffff',
        }

    const scatterData = activeA2List
      .map(a2 => {
        const coord = REGION_COORDS[a2]
        const e = byCountry.get(a2)
        if (!coord || !e) return null
        const isSelected = a2 === selectedA2

        return {
          name: a2,
          value: [...coord, e.online + e.offline],
          itemStyle: {
            color: isSelected ? p.markerSelected : e.online > 0 ? p.marker : p.markerOff,
            borderColor: p.markerBorder,
            borderWidth: isSelected ? 2.5 : 1.5,
            shadowBlur: isSelected ? 16 : 8,
            shadowColor: isSelected
              ? 'rgba(173,37,91,0.6)'
              : e.online > 0
                ? 'rgba(173,37,91,0.35)'
                : 'rgba(179,20,20,0.35)',
          },
          label: {
            show: false,
          },
        }
      })
      .filter(Boolean)

    return {
      backgroundColor: 'transparent',
      geo: {
        map: 'world',
        roam: false,
        zoom: 1.35,
        layoutCenter: ['48%', '50%'],
        layoutSize: '105%',
        silent: false,
        itemStyle: {
          areaColor: p.land,
          borderColor: p.border,
          borderWidth: 0.8,
        },
        emphasis: {
          itemStyle: {
            areaColor: p.region,
            borderColor: p.regionSelected,
          },
          label: { show: false },
        },
        regions: activeA2List.map(a2 => ({
          name: a2,
          itemStyle: {
            areaColor: a2 === selectedA2 ? p.regionSelected : p.region,
            borderColor: a2 === selectedA2 ? p.regionSelected : p.border,
            borderWidth: a2 === selectedA2 ? 1.5 : 1,
          },
        })),
      },
      series: [
        {
          type: 'effectScatter',
          coordinateSystem: 'geo',
          zlevel: 2,
          rippleEffect: {
            brushType: 'stroke',
            scale: 3.2,
            period: 4,
          },
          symbolSize: 10,
          data: scatterData,
        },
      ],
    }
  }, [byCountry, selectedA2, isDark])

  useEffect(() => {
    if (!ready || !wrapRef.current) return
    if (!chartRef.current) {
      chartRef.current = echarts.init(wrapRef.current)

      chartRef.current.on('click', (p: any) => {
        const cur = liveRef.current
        const a2 = p.name || p.data?.name
        if (a2 && cur.byCountry.has(a2)) {
          // 再次点击已选中的国家取消选中
          cur.setSelectedA2(prev => (prev === a2 ? null : a2))
        } else {
          // 点击没有节点的国家/空白区域都取消选中
          cur.setSelectedA2(null)
        }
      })

      chartRef.current.getZr().on('click', (event: any) => {
        if (!event.target) {
          liveRef.current.setSelectedA2(null)
        }
      })
    }
    chartRef.current.setOption(option, true)
  }, [ready, option])

  useEffect(() => {
    if (!ready || !chartRef.current) return
    const ro = new ResizeObserver(() => chartRef.current?.resize())
    if (wrapRef.current) ro.observe(wrapRef.current)
    return () => ro.disconnect()
  }, [ready])

  useEffect(() => {
    return () => {
      chartRef.current?.dispose()
      chartRef.current = null
    }
  }, [])

  return (
    <div className="md-card p-4 sm:p-5 select-none">
      <div className="w-full flex flex-col gap-4">
        <div className="flex items-center justify-between px-1">
          <div className="text-xs uppercase tracking-wider font-semibold text-md-on-surface-variant">
            全球节点地理分布
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-md-ok">
            <span className="w-2 h-2 rounded-full bg-md-ok animate-pulse" />
            <span>{totalOnline} / {totalNodes} 节点在线</span>
          </div>
        </div>

        <div
          className="relative w-full rounded-2xl border border-md-outline-variant/60 overflow-hidden"
          style={{ aspectRatio: `${MAP_W} / ${MAP_H}`, background: 'var(--md-map-bg)' }}
        >
          <div ref={wrapRef} className="absolute inset-0" />
        </div>

        <div className="md-tonal-box rounded-2xl p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-md-outline-variant/60">
            <div className="flex items-center gap-2">
              {activeEntry.a2 === 'ALL' ? (
                <Globe className="w-4 h-4 text-md-primary shrink-0" />
              ) : (
                <Flag code={activeEntry.a2} className="shrink-0" />
              )}
              <span className="font-semibold text-sm text-md-on-surface">
                {activeEntry.cname}
              </span>
              <span className="text-xs text-md-on-surface-variant font-medium">
                ({activeEntry.online} 在线{activeEntry.offline > 0 ? ` · ${activeEntry.offline} 离线` : ''})
              </span>
            </div>
            <div className="text-xs font-mono font-semibold text-md-on-surface">
              {activeEntry.a2}
            </div>
          </div>

          <div className="space-y-1.5">
            {activeEntry.nodes.map(n => {
              const u = deriveUsage(n)
              const logo = distroLogo(n)
              const nodeRegion = n.meta?.region?.trim().toUpperCase()
              return (
                <div
                  key={n.uuid}
                  onClick={() => onOpen?.(n.uuid)}
                  className="md-map-row group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <StatusDot online={n.online} />
                    {nodeRegion && <Flag code={nodeRegion} className="w-3.5 shrink-0" />}
                    {logo && (
                      <img
                        src={logo}
                        alt=""
                        className="w-4 h-4 shrink-0 object-contain"
                        loading="lazy"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-xs text-md-on-surface truncate">
                        {displayName(n)}
                      </div>
                      <div className="text-[10px] font-mono text-md-on-surface-variant mt-0.5 font-normal flex flex-wrap gap-x-1.5">
                        <span className="whitespace-nowrap">CPU {pct(u.cpu)}<span className="hidden lg:inline"> ·</span></span>
                        <span className="whitespace-nowrap">内存 {pct(u.mem)}<span className="hidden lg:inline"> ·</span></span>
                        <span className="whitespace-nowrap">磁盘 {pct(u.disk)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] text-right">
                    <div>
                      <div className="font-medium text-md-on-surface">
                        ↑ {bytes(u.netOut || 0)}/s
                      </div>
                      <div className="text-[10px] text-md-on-surface-variant font-normal">
                        ↓ {bytes(u.netIn || 0)}/s
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-md-on-surface-variant group-hover:text-md-primary group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
