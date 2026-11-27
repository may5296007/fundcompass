import { Link, useSearchParams } from 'react-router-dom'
import { GrowthChart, RiskMeter } from '../components/Charts'
import { usePalette } from '../components/theme'
import { CATEGORIES, FUNDS, fmtPct, fundById, statsOf } from '../lib/funds'

export default function Compare() {
  const [params, setParams] = useSearchParams()
  const c = usePalette()
  const colors = [c['series-1'], c['series-2'], c['series-3']]
  const ids = (params.get('ids') ?? '').split(',').filter(Boolean).slice(0, 3)
  const funds = ids.map(fundById).filter((f): f is NonNullable<typeof f> => !!f)
  const setIds = (next: string[]) => setParams({ ids: next.join(',') }, { replace: true })
  const years = Array.from(new Set(funds.flatMap((f) => f.returns.map((r) => r.year)))).sort((a, b) => b - a)

  const rows: [string, (f: (typeof funds)[number]) => React.ReactNode][] = [
    ['Category', (f) => CATEGORIES[f.category].label],
    ['Risk rating', (f) => <RiskMeter level={f.risk} />],
    ['MER', (f) => fmtPct(f.mer, 2)],
    ['5-year avg/yr', (f) => fmtPct(statsOf(f).cagr5)],
    ['10-year avg/yr', (f) => (statsOf(f).years >= 10 ? fmtPct(statsOf(f).cagrAll) : '—')],
    ['Volatility (std. dev.)', (f) => fmtPct(statsOf(f).vol)],
    ['Worst 3 months', (f) => <span className="neg">{fmtPct(f.worst3m, 1, true)}</span>],
    ['Minimum', (f) => f.minimum],
    ['Distributions', (f) => <span className="tiny">{f.distributions}</span>],
  ]

  return (
    <div className="container">
      <div className="page-head">
        <Link to="/funds" className="small">← Fund explorer</Link>
        <h1 style={{ marginTop: 12 }}>Compare funds</h1>
        <div className="row">
          {funds.map((f, i) => (
            <span key={f.id} className="pill" style={{ paddingRight: 4 }}>
              <i style={{ width: 9, height: 9, borderRadius: 2, background: colors[i] }} />
              {f.name}
              <button aria-label={`Remove ${f.name}`} onClick={() => setIds(ids.filter((x) => x !== f.id))} style={{ border: 'none', background: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1rem' }}>×</button>
            </span>
          ))}
          {funds.length < 3 && (
            <select className="input" style={{ width: 'auto', maxWidth: '100%' }} value="" onChange={(e) => e.target.value && setIds([...ids, e.target.value])} aria-label="Add a fund">
              <option value="">+ Add a fund…</option>
              {FUNDS.filter((f) => !ids.includes(f.id)).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          )}
        </div>
      </div>

      {funds.length === 0 ? (
        <p className="muted">Pick up to three funds to compare.</p>
      ) : (
        <div className="stack" style={{ marginBottom: 40 }}>
          <div className="card">
            <h3>Growth of $10,000 (common start year)</h3>
            <GrowthChart funds={funds} />
          </div>
          <div className="table-wrap">
            <table className="fund-table">
              <thead>
                <tr><th />{funds.map((f, i) => <th key={f.id} style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--ink)' }}><i style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 2, background: colors[i], marginRight: 6 }} />{f.name.replace('BMO ', '')}</th>)}</tr>
              </thead>
              <tbody>
                {rows.map(([label, get]) => (
                  <tr key={label}><td className="muted">{label}</td>{funds.map((f) => <td key={f.id} className="num">{get(f)}</td>)}</tr>
                ))}
                {years.map((y) => (
                  <tr key={y}>
                    <td className="muted">{y} return</td>
                    {funds.map((f) => {
                      const r = f.returns.find((x) => x.year === y)
                      return <td key={f.id} className={`num ${r && r.value < 0 ? 'neg' : ''}`}>{r ? fmtPct(r.value, 1, true) : '—'}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
