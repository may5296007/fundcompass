import { Link, useParams } from 'react-router-dom'
import { GrowthChart, ReturnsBar, RiskMeter, WeightBars } from '../components/Charts'
import { CATEGORIES, FUNDS, equityShare, explain, fmtPct, fundById, statsOf } from '../lib/funds'

export default function FundDetail() {
  const { id } = useParams()
  const f = fundById(id ?? '')
  if (!f) {
    return (
      <div className="container page-head">
        <h1>Fund not found</h1>
        <Link to="/funds">← Back to the fund explorer</Link>
      </div>
    )
  }
  const s = statsOf(f)
  // Closest funds in the same category: same risk first, then the most similar stock/bond mix or return profile.
  const eq = equityShare(f)
  const distance = (x: typeof f) => {
    const ex = equityShare(x)
    const shape = eq != null && ex != null ? Math.abs(eq - ex) : Math.abs((statsOf(x).vol ?? 10) - (s.vol ?? 10)) * 3
    return Math.abs(x.risk - f.risk) * 25 + shape + (/Target Education/.test(x.name) !== /Target Education/.test(f.name) ? 40 : 0)
  }
  const similar = FUNDS.filter((x) => x.id !== f.id && x.category === f.category)
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 4)

  return (
    <div className="container">
      <div className="page-head">
        <Link to="/funds" className="small">← All funds</Link>
        <div className="row between" style={{ alignItems: 'flex-end', marginTop: 12 }}>
          <div style={{ flex: '1 1 480px' }}>
            <div className="eyebrow">{CATEGORIES[f.category].label}</div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3.5vw, 2.6rem)' }}>{f.name}</h1>
            <div className="row small muted">
              <span>Series A · {f.code}</span>
              {f.started && <span>· Since {f.started}</span>}
              {f.aum && <span>· ${f.aum} in assets</span>}
            </div>
          </div>
          <div className="row">
            <Link className="btn btn-ghost btn-sm" to={`/compare?ids=${f.id}`}>Compare</Link>
            <a className="btn btn-primary btn-sm" href={f.factsUrl} target="_blank" rel="noreferrer">Official Fund Facts (PDF) ↗</a>
          </div>
        </div>
      </div>

      <div className="grid cols2" style={{ alignItems: 'start' }}>
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <h3>In plain language</h3>
          <p style={{ margin: 0 }}>{explain(f)}</p>
        </div>

        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="kv">
            <div><div className="k">Risk rating</div><RiskMeter level={f.risk} /></div>
            <div><div className="k">MER</div><div className="v num">{fmtPct(f.mer, 2)}</div></div>
            <div><div className="k">5-year avg/yr</div><div className="v num">{fmtPct(s.cagr5)}</div></div>
            <div><div className="k">{f.avgPeriod === 'since inception' ? 'Since inception' : `${f.avgPeriod ?? 'Long-term'}`} avg/yr</div><div className="v num">{fmtPct(f.avgReturn)}</div></div>
            <div><div className="k">Best 3 months</div><div className="v num pos">{fmtPct(f.best3m, 1, true)}</div></div>
            <div><div className="k">Worst 3 months</div><div className="v num neg">{fmtPct(f.worst3m, 1, true)}</div></div>
          </div>
        </div>

        <div className="card">
          <h3>Year-by-year returns</h3>
          <p className="tiny muted">
            {s.years > 0 ? `Lost money in ${s.negYears} of the last ${s.years} calendar years.` : ''}
          </p>
          <ReturnsBar fund={f} />
        </div>
        <div className="card">
          <h3>Growth of $10,000</h3>
          <GrowthChart funds={[f]} />
        </div>

        {f.mix.length > 0 && (
          <div className="card">
            <h3>Investment mix</h3>
            <WeightBars items={f.mix} max={10} />
          </div>
        )}
        {f.holdings.length > 0 && (
          <div className="card">
            <h3>Top 10 holdings</h3>
            <WeightBars items={f.holdings.map((h) => ({ label: h.name, weight: h.weight }))} />
          </div>
        )}

        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <h3>Fund objective (official)</h3>
          <p className="small">{f.objective}</p>
          <div className="divider" />
          <div className="grid g3 small">
            <div><div className="muted tiny">Distributions</div>{f.distributions ?? '—'}</div>
            <div><div className="muted tiny">Minimum investment</div>{f.minimum}</div>
            <div><div className="muted tiny">Trading expense ratio</div>{fmtPct(f.ter, 2)}</div>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="section-tight">
          <h3>Similar funds</h3>
          <div className="grid g4">
            {similar.map((x) => (
              <Link key={x.id} to={`/funds/${x.id}`} className="card-flat feature">
                <b>{x.name}</b>
                <RiskMeter level={x.risk} />
                <span className="small muted">MER {fmtPct(x.mer, 2)} · 5-yr {fmtPct(statsOf(x).cagr5)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <p className="tiny muted" style={{ margin: '16px 0 40px' }}>
        Data from the fund’s Series A Fund Facts. Past performance is not indicative of future results. Always read the Fund Facts before investing.
      </p>
    </div>
  )
}
