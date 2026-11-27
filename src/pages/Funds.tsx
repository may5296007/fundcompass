import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { RiskMeter } from '../components/Charts'
import { CATEGORIES, DATA_AS_OF, FUNDS, fmtPct, statsOf, type Category, type Fund } from '../lib/funds'

type SortKey = 'name' | 'risk' | 'mer' | 'last' | 'cagr5' | 'cagrAll' | 'worst'

const getters: Record<SortKey, (f: Fund) => number | string | null> = {
  name: (f) => f.name,
  risk: (f) => f.risk,
  mer: (f) => f.mer,
  last: (f) => statsOf(f).last?.value ?? null,
  cagr5: (f) => statsOf(f).cagr5,
  cagrAll: (f) => statsOf(f).cagrAll,
  worst: (f) => statsOf(f).worstYear?.value ?? null,
}

export default function Funds() {
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const [q, setQ] = useState(params.get('q') ?? '')
  const cat = (params.get('cat') ?? 'all') as Category | 'all'
  const maxRisk = Number(params.get('maxRisk') ?? 5)
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: 'name', dir: 1 })
  const [picked, setPicked] = useState<string[]>([])

  const setParam = (k: string, v: string | null) => {
    const p = new URLSearchParams(params)
    if (v == null) p.delete(k)
    else p.set(k, v)
    setParams(p, { replace: true })
  }

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    const out = FUNDS.filter(
      (f) =>
        (cat === 'all' || f.category === cat) &&
        f.risk <= maxRisk &&
        words.every((w) => `${f.name} ${f.code} ${CATEGORIES[f.category].label}`.toLowerCase().includes(w)),
    )
    const g = getters[sort.k]
    return out.sort((a, b) => {
      const x = g(a)
      const y = g(b)
      if (x == null && y == null) return 0
      if (x == null) return 1
      if (y == null) return -1
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir
    })
  }, [q, cat, maxRisk, sort])

  const th = (k: SortKey, label: string, cls = '') => (
    <th
      className={cls}
      onClick={() => setSort((s) => ({ k, dir: s.k === k ? (-s.dir as 1 | -1) : k === 'name' || k === 'risk' || k === 'mer' ? 1 : -1 }))}
      aria-sort={sort.k === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
    >
      {label} {sort.k === k ? (sort.dir === 1 ? '↑' : '↓') : ''}
    </th>
  )

  const togglePick = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id]))

  return (
    <div className="container">
      <div className="page-head">
        <div className="eyebrow">Fund explorer</div>
        <h1>Every BMO mutual fund, side by side</h1>
        <p className="lead">{FUNDS.length} funds (Series A). Click a column to sort, a fund to see its full profile, or tick up to 3 to compare.</p>
      </div>

      <div className="filters">
        <input className="input search" placeholder="Search by name, code or category…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search funds" />
        <select className="input" value={cat} onChange={(e) => setParam('cat', e.target.value === 'all' ? null : e.target.value)} aria-label="Category">
          <option value="all">All categories</option>
          {(Object.keys(CATEGORIES) as Category[]).map((c) => (
            <option key={c} value={c}>{CATEGORIES[c].label} ({FUNDS.filter((f) => f.category === c).length})</option>
          ))}
        </select>
        <select className="input" value={maxRisk} onChange={(e) => setParam('maxRisk', e.target.value === '5' ? null : e.target.value)} aria-label="Maximum risk">
          <option value={5}>Any risk rating</option>
          <option value={1}>Low only</option>
          <option value={2}>Up to low to medium</option>
          <option value={3}>Up to medium</option>
          <option value={4}>Up to medium to high</option>
        </select>
        <span className="muted small">{list.length} result{list.length === 1 ? '' : 's'}</span>
      </div>

      <div className="table-wrap">
        <table className="fund-table">
          <thead>
            <tr>
              <th style={{ width: 36 }} aria-label="Compare" />
              {th('name', 'Fund')}
              {th('risk', 'Risk', 'hide-sm')}
              {th('mer', 'MER', 'r')}
              {th('last', '2025', 'r hide-sm')}
              {th('cagr5', '5-yr /yr', 'r')}
              {th('cagrAll', '10-yr /yr', 'r hide-sm')}
              {th('worst', 'Worst yr', 'r hide-sm')}
            </tr>
          </thead>
          <tbody>
            {list.map((f) => {
              const s = statsOf(f)
              const cell = (v: number | null, sign = true) => (
                <span className={v == null ? 'muted' : v < 0 ? 'neg' : ''}>{fmtPct(v, 1, sign)}</span>
              )
              return (
                <tr key={f.id} onClick={() => nav(`/funds/${f.id}`)} style={{ cursor: 'pointer' }}>
                  <td onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox" className="check" checked={picked.includes(f.id)} onChange={() => togglePick(f.id)}
                      disabled={!picked.includes(f.id) && picked.length >= 3} aria-label={`Compare ${f.name}`}
                    />
                  </td>
                  <td>
                    <Link to={`/funds/${f.id}`} className="fund-name" onClick={(e) => e.stopPropagation()}>{f.name}</Link>
                    <div className="tiny muted">{CATEGORIES[f.category].label} · {f.code}</div>
                  </td>
                  <td className="hide-sm"><RiskMeter level={f.risk} /></td>
                  <td className="r num">{fmtPct(f.mer, 2)}</td>
                  <td className="r num hide-sm">{cell(s.last?.year === 2025 ? s.last.value : null)}</td>
                  <td className="r num">{cell(s.cagr5)}</td>
                  <td className="r num hide-sm">{cell(s.years >= 10 ? s.cagrAll : null)}</td>
                  <td className="r num hide-sm">{cell(s.worstYear?.value ?? null)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="tiny muted" style={{ marginTop: 10, marginBottom: 40 }}>
        Source: BMO Fund Facts, {DATA_AS_OF}. Returns are Series A calendar-year returns after fees; “/yr” columns are compound annual returns over the last 5 and 10 calendar years.
        “—” means the fund doesn’t have that much history yet.
      </p>

      {picked.length > 0 && (
        <div className="compare-tray">
          <span className="small">{picked.length} of 3 selected</span>
          <button className="btn btn-sm" style={{ background: 'transparent', color: 'inherit' }} onClick={() => setPicked([])}>Clear</button>
          <button className="btn btn-primary btn-sm" disabled={picked.length < 2} onClick={() => nav(`/compare?ids=${picked.join(',')}`)}>Compare →</button>
        </div>
      )}
    </div>
  )
}
