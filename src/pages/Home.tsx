import { Link } from 'react-router-dom'
import { RiskReturnScatter } from '../components/Charts'
import { FUNDS, statsOf } from '../lib/funds'

const withHistory = FUNDS.filter((f) => statsOf(f).years >= 1).length

const FEATURES = [
  {
    to: '/learn',
    title: 'Understand the basics',
    text: 'TFSA, RRSP, RESP, FHSA, mutual fund types, fees and the risk–reward relationship – explained in plain language.',
    icon: <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5" />,
  },
  {
    to: '/profile',
    title: 'Find your risk profile',
    text: 'A 10-question “know your client” assessment, modelled on what a licensed advisor completes with you in branch.',
    icon: <path d="M12 3v18M5 8l7-5 7 5M5 16l7 5 7-5" />,
  },
  {
    to: '/funds',
    title: `Explore ${FUNDS.length} real funds`,
    text: 'Search, filter and compare every BMO mutual fund series A: risk rating, fees, holdings and up to 10 years of returns.',
    icon: <path d="M3 20h18M6 16v-5M11 16V7M16 16v-8M21 16V4" />,
  },
  {
    to: '/tools',
    title: 'Run the numbers',
    text: 'Compound growth, GIC returns and your cumulative TFSA contribution room – instant calculators.',
    icon: <path d="M5 3h14v18H5zM8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h8" />,
  },
]

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="eyebrow">Investing, explained by a licensed advisor</div>
            <h1>
              Know your risk. <span>Pick funds with confidence.</span>
            </h1>
            <p className="lead">
              FundCompass turns what a mutual fund representative does in a one-hour meeting into a guided, interactive experience: learn the
              accounts, assess your risk profile, and get a fund shortlist built from real Fund Facts data.
            </p>
            <div className="row" style={{ marginTop: 24 }}>
              <Link to="/profile" className="btn btn-primary">Start my risk profile →</Link>
              <Link to="/learn" className="btn btn-ghost">Learn the basics</Link>
            </div>
          </div>
          <div className="stat-tiles">
            <div className="stat"><div className="v">{FUNDS.length}</div><div className="l">funds analysed</div></div>
            <div className="stat"><div className="v">{withHistory}</div><div className="l">with published year-by-year returns</div></div>
            <div className="stat"><div className="v">5</div><div className="l">investor profiles</div></div>
            <div className="stat"><div className="v">4</div><div className="l">registered accounts explained</div></div>
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container grid g4">
          {FEATURES.map((f) => (
            <Link key={f.to} to={f.to} className="card feature">
              <div className="ico">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{f.icon}</svg>
              </div>
              <h3>{f.title}</h3>
              <p className="muted small" style={{ margin: 0 }}>{f.text}</p>
            </Link>
          ))}
        </div>
      </section>

      {(
        <section className="section">
          <div className="container">
            <div className="eyebrow">The risk–reward relationship</div>
            <h2>More return potential always comes with more volatility</h2>
            <p className="lead">
              Each dot is a BMO fund with at least 8 years of history. Funds further right swung more from year to year; funds higher up grew more.
              Notice there is no free lunch in the top-left corner. Hover a dot for details, click to open the fund.
            </p>
            <div className="card" style={{ marginTop: 20 }}>
              <RiskReturnScatter highlight="all" />
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container grid g2" style={{ alignItems: 'center' }}>
          <div>
            <div className="eyebrow">How the recommendation works</div>
            <h2>The same process an advisor follows</h2>
            <ol className="stack" style={{ paddingLeft: 20, color: 'var(--ink-2)' }}>
              <li><b>Goal & time horizon</b> – what the money is for and when you need it.</li>
              <li><b>Risk capacity</b> – how much loss you can afford: age, income stability, emergency fund.</li>
              <li><b>Risk tolerance</b> – how much volatility you are comfortable living with.</li>
              <li><b>Suitability</b> – the lower of capacity and tolerance sets your profile, then funds are matched by risk rating, fees, minimums and track record.</li>
              <li><b>Right account</b> – TFSA, RRSP, FHSA or RESP based on your goal and tax situation.</li>
            </ol>
            <Link to="/profile" className="btn btn-primary" style={{ marginTop: 12 }}>Take the 3-minute assessment</Link>
          </div>
          <div className="card">
            <div className="eyebrow">Example result</div>
            <h3>Balanced investor</h3>
            <p className="muted small">An even blend of growth and stability.</p>
            <div className="alloc-bar" style={{ margin: '14px 0 4px' }}>
              <div style={{ width: '60%', background: 'var(--series-1)' }} />
              <div style={{ width: '38%', background: 'var(--series-2)' }} />
              <div style={{ width: '2%', background: 'var(--series-3)' }} />
            </div>
            <div className="legend">
              <span><i style={{ background: 'var(--series-1)' }} />Stocks 60%</span>
              <span><i style={{ background: 'var(--series-2)' }} />Bonds 38%</span>
              <span><i style={{ background: 'var(--series-3)' }} />Cash 2%</span>
            </div>
            <div className="divider" />
            <div className="small stack">
              <div className="row between"><span>Core: BMO Balanced ETF Portfolio</span><span className="pill pill-accent">Core</span></div>
              <div className="row between"><span>Account: TFSA, then RRSP</span><span className="pill">Account</span></div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
