import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import { useNavigate } from 'react-router-dom'
import { CATEGORIES, FUNDS, RISK_LABELS, fmtMoney, fmtPct, growthSeries, statsOf, type Category, type Fund } from '../lib/funds'
import type { ProjectionPoint } from '../lib/profile'
import { usePalette } from './theme'

const axisProps = (c: ReturnType<typeof usePalette>) => ({
  tick: { fill: c.muted, fontSize: 12 },
  axisLine: { stroke: c.axis },
  tickLine: false,
})

const short = (v: number) => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : Math.abs(v) >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)

// ---------------------------------------------------------------- year-by-year

export function ReturnsBar({ fund }: { fund: Fund }) {
  const c = usePalette()
  if (!fund.returns.length) return <p className="muted">This series is less than one calendar year old, so no annual returns are published yet.</p>
  return (
    <div className="chart-box" role="img" aria-label={`Year-by-year returns for ${fund.name}`}>
      <ResponsiveContainer>
        <BarChart data={fund.returns} margin={{ top: 16, right: 8, left: -8, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={c.grid} />
          <XAxis dataKey="year" {...axisProps(c)} />
          <YAxis {...axisProps(c)} axisLine={false} tickFormatter={(v) => `${v}%`} width={48} />
          <ReferenceLine y={0} stroke={c.axis} />
          <Tooltip
            cursor={{ fill: c.grid, opacity: 0.5 }}
            content={({ active, payload }) =>
              active && payload?.length ? (
                <div className="tt">
                  <b>{payload[0].payload.year}</b>
                  <span className={payload[0].payload.value >= 0 ? 'pos' : 'neg'}>{fmtPct(payload[0].payload.value, 1, true)}</span>
                </div>
              ) : null
            }
          />
          <Bar dataKey="value" radius={[4, 4, 4, 4]} maxBarSize={44} isAnimationActive={false}>
            {fund.returns.map((r) => (
              <Cell key={r.year} fill={r.value >= 0 ? c.pos : c.neg} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// ---------------------------------------------------------------- growth of $10k

export function GrowthChart({ funds }: { funds: Fund[] }) {
  const c = usePalette()
  const colors = [c['series-1'], c['series-2'], c['series-3']]
  const series = funds.map((f) => growthSeries(f))
  const years = Array.from(new Set(series.flatMap((s) => s.map((p) => p.year)))).sort()
  // Align all funds to a common start so lines are comparable.
  const start = Math.max(...series.filter((s) => s.length).map((s) => s[0].year))
  const rows = years
    .filter((y) => y >= start)
    .map((y) => {
      const row: Record<string, number> = { year: y }
      funds.forEach((f, i) => {
        const s = series[i]
        const base = s.find((p) => p.year === start)
        const pt = s.find((p) => p.year === y)
        if (base && pt) row[f.id] = Math.round((pt.value / base.value) * 10000)
      })
      return row
    })
  if (rows.length < 2) return <p className="muted">Not enough history to chart growth yet.</p>
  return (
    <>
      <div className="chart-box" role="img" aria-label="Growth of $10,000">
        <ResponsiveContainer>
          <LineChart data={rows} margin={{ top: 16, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={c.grid} />
            <XAxis dataKey="year" {...axisProps(c)} />
            <YAxis {...axisProps(c)} axisLine={false} tickFormatter={short} width={52} domain={['auto', 'auto']} />
            <Tooltip
              cursor={{ stroke: c.axis }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="tt">
                    <b>End of {label}</b>
                    {payload.map((p) => {
                      const f = funds.find((x) => x.id === p.dataKey)!
                      return (
                        <div key={f.id} className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                          <i style={{ width: 8, height: 8, borderRadius: 2, background: p.color, flex: 'none' }} />
                          <span className="num">{fmtMoney(p.value as number)}</span>
                          {funds.length > 1 && <span className="muted tiny">{f.name.replace('BMO ', '')}</span>}
                        </div>
                      )
                    })}
                  </div>
                ) : null
              }
            />
            {funds.map((f, i) => (
              <Line key={f.id} dataKey={f.id} stroke={colors[i]} strokeWidth={2} dot={false} isAnimationActive={false} activeDot={{ r: 5, strokeWidth: 2, stroke: c.surface }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {funds.length > 1 && (
        <div className="legend">
          {funds.map((f, i) => (
            <span key={f.id}>
              <i style={{ background: colors[i] }} />
              {f.name}
            </span>
          ))}
        </div>
      )}
      <p className="tiny muted" style={{ marginTop: 8 }}>
        $10,000 invested at the start of {start + 1}, Series A, after fees, distributions reinvested. Past performance does not guarantee future results.
      </p>
    </>
  )
}

// ---------------------------------------------------------------- risk vs return

export function RiskReturnScatter({ highlight, minYears = 8 }: { highlight: Category | 'all'; minYears?: number }) {
  const c = usePalette()
  const nav = useNavigate()
  const pts = FUNDS.filter((f) => statsOf(f).years >= minYears && !/U\.S\. Dollar|USD/.test(f.name)).map((f) => {
    const s = statsOf(f)
    return { id: f.id, name: f.name, cat: f.category, risk: f.risk, x: +s.vol!.toFixed(2), y: +s.cagrAll!.toFixed(2), years: s.years }
  })
  const on = pts.filter((p) => highlight === 'all' || p.cat === highlight)
  const off = pts.filter((p) => !(highlight === 'all' || p.cat === highlight))
  type Pt = (typeof pts)[number]
  const tip = ({ active, payload }: { active?: boolean; payload?: readonly { payload?: unknown }[] }) => {
    const p = active ? (payload?.[0]?.payload as Pt | undefined) : undefined
    if (!p) return null
    return (
      <div className="tt">
        <b>{p.name}</b>
        <div>Avg. annual return: <span className="num">{fmtPct(p.y, 1)}</span></div>
        <div>Volatility (std. dev.): <span className="num">{fmtPct(p.x, 1)}</span></div>
        <div className="muted tiny">{CATEGORIES[p.cat].label} · Risk: {RISK_LABELS[p.risk]}</div>
        <div className="muted tiny">Click to open</div>
      </div>
    )
  }
  return (
    <div className="chart-box tall" role="img" aria-label="Risk versus return of BMO funds">
      <ResponsiveContainer>
        <ScatterChart margin={{ top: 16, right: 16, left: 12, bottom: 24 }}>
          <CartesianGrid stroke={c.grid} />
          <XAxis
            type="number" dataKey="x" name="Volatility" {...axisProps(c)} tickFormatter={(v) => `${v}%`} domain={[0, 'auto']}
            label={{ value: 'Risk → how much yearly returns swing (standard deviation)', position: 'bottom', offset: 6, fill: c.muted, fontSize: 12 }}
          />
          <YAxis
            type="number" dataKey="y" name="Return" {...axisProps(c)} axisLine={false} tickFormatter={(v) => `${v}%`} width={48}
            label={{ value: 'Return →', angle: -90, position: 'left', offset: -2, fill: c.muted, fontSize: 12 }}
          />
          <ZAxis range={[70, 70]} />
          <ReferenceLine y={0} stroke={c.axis} />
          <Tooltip content={tip} cursor={false} />
          <Scatter data={off} fill={c['series-neutral']} isAnimationActive={false} />
          <Scatter
            data={on} fill={c['series-1']} stroke={c.surface} strokeWidth={2} isAnimationActive={false}
            onClick={(d: { payload?: { id: string } }) => d.payload && nav(`/funds/${d.payload.id}`)}
            style={{ cursor: 'pointer' }}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  )
}

// ---------------------------------------------------------------- projection

export function ProjectionChart({ data }: { data: ProjectionPoint[] }) {
  const c = usePalette()
  const rows = data.map((d) => ({ ...d, base: d.p10, band: d.p90 - d.p10 }))
  return (
    <>
      <div className="chart-box tall" role="img" aria-label="Projected portfolio value range">
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 16, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={c.grid} />
            <XAxis dataKey="year" {...axisProps(c)} tickFormatter={(v) => (v === 0 ? 'Today' : `Yr ${v}`)} />
            <YAxis {...axisProps(c)} axisLine={false} tickFormatter={short} width={56} />
            <Tooltip
              cursor={{ stroke: c.axis }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const r = payload[0].payload as (typeof rows)[number]
                return (
                  <div className="tt">
                    <b>{r.year === 0 ? 'Today' : `After ${r.year} year${r.year > 1 ? 's' : ''}`}</b>
                    <div>Likely: <span className="num">{fmtMoney(r.p50)}</span></div>
                    <div className="muted">Range: <span className="num">{fmtMoney(r.p10)} – {fmtMoney(r.p90)}</span></div>
                    <div className="muted">You contributed: <span className="num">{fmtMoney(r.contributed)}</span></div>
                  </div>
                )
              }}
            />
            <Area dataKey="base" stackId="b" stroke="none" fill="transparent" isAnimationActive={false} />
            <Area dataKey="band" stackId="b" stroke="none" fill={c['series-1']} fillOpacity={0.16} isAnimationActive={false} />
            <Line dataKey="contributed" stroke={c.muted} strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line dataKey="p50" stroke={c['series-1']} strokeWidth={2.5} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className="legend">
        <span><i style={{ background: c['series-1'] }} />Median outcome</span>
        <span><i style={{ background: c['series-1'], opacity: 0.25 }} />80% of simulated outcomes</span>
        <span><i style={{ background: c.muted }} />Money you put in</span>
      </div>
    </>
  )
}

// ---------------------------------------------------------------- horizontal bars

export function WeightBars({ items, max = 10 }: { items: { label: string; weight: number }[]; max?: number }) {
  const top = Math.max(...items.map((i) => i.weight), 1)
  return (
    <div className="bars">
      {items.slice(0, max).map((i) => (
        <div className="bar-row" key={i.label}>
          <span title={i.label} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.label}</span>
          <div className="bar-track"><div style={{ width: `${(i.weight / top) * 100}%` }} /></div>
          <span className="num small" style={{ textAlign: 'right' }}>{i.weight.toFixed(1)}%</span>
        </div>
      ))}
    </div>
  )
}

export function RiskMeter({ level, showLabel = true }: { level: number; showLabel?: boolean }) {
  return (
    <div style={{ minWidth: 110 }} title={`Risk rating: ${RISK_LABELS[level]}`}>
      <div className="risk-meter" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= level ? 'on' : ''} />)}
      </div>
      {showLabel && <div className="risk-label" style={{ marginTop: 4 }}>{RISK_LABELS[level]}</div>}
    </div>
  )
}
