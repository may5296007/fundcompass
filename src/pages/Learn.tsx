import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { RiskMeter, RiskReturnScatter } from '../components/Charts'
import { CATEGORIES, FUNDS, RISK_LABELS, fmtMoney, fmtPct, statsOf, type Category } from '../lib/funds'

const TABS = [
  ['accounts', 'Accounts'],
  ['funds', 'Fund types'],
  ['risk', 'Risk & reward'],
  ['fees', 'Fees'],
  ['gics', 'GICs'],
  ['faq', 'Glossary'],
] as const
type Tab = (typeof TABS)[number][0]

export default function Learn() {
  const loc = useLocation()
  const nav = useNavigate()
  const fromHash = loc.hash.slice(1) as Tab
  const tab: Tab = TABS.some((t) => t[0] === fromHash) ? fromHash : 'accounts'
  const go = (t: Tab) => nav(`#${t}`, { replace: true })
  return (
    <div className="container">
      <div className="page-head">
        <div className="eyebrow">Learning centre</div>
        <h1>Investing in Canada, made simple</h1>
        <p className="lead">Everything you should understand before you invest – the same explanations I give clients across the desk.</p>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'active' : ''} onClick={() => go(k)}>{l}</button>
        ))}
      </div>
      {tab === 'accounts' && <Accounts />}
      {tab === 'funds' && <FundTypes />}
      {tab === 'risk' && <RiskReward />}
      {tab === 'fees' && <Fees />}
      {tab === 'gics' && <Gics />}
      {tab === 'faq' && <Glossary />}
    </div>
  )
}

// ---------------------------------------------------------------- accounts

const ACCOUNTS = [
  {
    tag: 'TFSA', fr: 'CELI · Compte d’épargne libre d’impôt', title: 'Tax-Free Savings Account',
    best: 'Almost everyone – any goal, short or long term.',
    pitch: 'Your investments grow tax-free and withdrawals are never taxed. It is a flexible “tax-free wrapper”, not a savings account: you can hold GICs, mutual funds, stocks and ETFs inside it.',
    facts: [
      ['Who', '18+ with a valid SIN, Canadian resident'],
      ['2026 limit', '$7,000'],
      ['Total room since 2009', '$109,000 (if 18+ in 2009)'],
      ['Deductible?', 'No'],
      ['Withdrawals', 'Tax-free; the amount is added back to your room on January 1 of the next year'],
      ['Watch out', 'Over-contributions are taxed at 1% per month'],
    ],
  },
  {
    tag: 'RRSP', fr: 'REER · Régime enregistré d’épargne-retraite', title: 'Registered Retirement Savings Plan',
    best: 'Saving for retirement, especially in a medium or high tax bracket.',
    pitch: 'Contributions are deducted from your taxable income, so you get a tax refund today. Growth is tax-sheltered, and you pay tax when you withdraw – ideally in retirement, at a lower rate.',
    facts: [
      ['Limit', '18% of last year’s earned income, up to $33,810 for 2026 (minus pension adjustments)'],
      ['Unused room', 'Carries forward indefinitely'],
      ['Deadline', 'First 60 days of the following year count toward the previous tax year'],
      ['Home Buyers’ Plan', 'Borrow up to $60,000 tax-free for your first home, repay over 15 years'],
      ['Lifelong Learning Plan', 'Up to $10,000/year ($20,000 total) for full-time education'],
      ['At 71', 'Must convert to a RRIF or annuity by the end of the year you turn 71'],
    ],
  },
  {
    tag: 'RESP', fr: 'REEE · Régime enregistré d’épargne-études', title: 'Registered Education Savings Plan',
    best: 'Parents and grandparents saving for a child’s post-secondary education.',
    pitch: 'The government tops up your contributions with grants. It is one of the few places you get “free money” for saving – a guaranteed 20%+ return before any investment growth.',
    facts: [
      ['Lifetime limit', '$50,000 per beneficiary (no annual limit)'],
      ['CESG grant', '20% on the first $2,500/year = $500/year, $7,200 lifetime'],
      ['QESI (Quebec)', 'Extra 10% on the first $2,500/year = $250/year, $3,600 lifetime'],
      ['Canada Learning Bond', 'Up to $2,000 for children from low-income families – no contribution needed'],
      ['Withdrawals', 'Grants and growth are taxed in the student’s hands (usually little or no tax)'],
    ],
  },
  {
    tag: 'FHSA', fr: 'CELIAPP · Compte d’épargne libre d’impôt pour l’achat d’une première propriété', title: 'First Home Savings Account',
    best: 'First-time home buyers – the best account for a down payment.',
    pitch: 'The best of the RRSP and TFSA combined: contributions are tax-deductible and a qualifying withdrawal to buy your first home is completely tax-free.',
    facts: [
      ['Who', '18+ (up to 71), haven’t lived in a home you owned this year or the previous 4'],
      ['Annual limit', '$8,000 (up to $8,000 of unused room carries forward)'],
      ['Lifetime limit', '$40,000'],
      ['Deductible?', 'Yes, like an RRSP'],
      ['If you don’t buy', 'Transfer to your RRSP tax-free without using RRSP room'],
      ['Time limit', 'Account closes after 15 years'],
    ],
  },
]

function Accounts() {
  return (
    <div className="stack" style={{ marginBottom: 40 }}>
      <div className="grid g2">
        {ACCOUNTS.map((a) => (
          <div className="card acct" key={a.tag}>
            <div className="row between">
              <span className="tag">{a.tag}</span>
              <span className="pill pill-accent">{a.fr.split(' · ')[0]}</span>
            </div>
            <h3 style={{ margin: '4px 0 2px' }}>{a.title}</h3>
            <div className="fr">{a.fr.split(' · ')[1]}</div>
            <p style={{ marginTop: 12 }}>{a.pitch}</p>
            <p className="small"><b>Best for:</b> {a.best}</p>
            <dl>
              {a.facts.map(([k, v]) => (
                <div key={k} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>TFSA or RRSP? The quick rule</h3>
        <div className="table-wrap" style={{ boxShadow: 'none', marginTop: 12 }}>
          <table className="fund-table">
            <thead><tr><th>Your situation</th><th>Start with</th><th>Why</th></tr></thead>
            <tbody>
              <tr><td>Income under ~$58,000</td><td><b>TFSA</b></td><td>The RRSP deduction is worth little at a low tax rate, and TFSA withdrawals don’t reduce government benefits.</td></tr>
              <tr><td>Income over ~$58,000, saving for retirement</td><td><b>RRSP</b></td><td>The refund today is likely bigger than the tax you’ll pay on withdrawals in retirement. Invest the refund in your TFSA.</td></tr>
              <tr><td>Buying your first home</td><td><b>FHSA</b></td><td>Deduction now + tax-free withdrawal = the best of both. Add the RRSP Home Buyers’ Plan if you need more.</td></tr>
              <tr><td>Saving for a child’s education</td><td><b>RESP</b></td><td>The 20% CESG (30% in Quebec with the QESI) beats any tax deduction.</td></tr>
              <tr><td>You might need the money soon</td><td><b>TFSA</b></td><td>Withdraw at any time, no tax, and get the room back next year.</td></tr>
            </tbody>
          </table>
        </div>
        <p className="tiny muted" style={{ marginTop: 10 }}>Limits shown are for the 2026 tax year. Your personal room is on your CRA My Account and your Notice of Assessment.</p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- fund types

const CAT_ORDER: Category[] = ['money-market', 'fixed-income', 'balanced', 'portfolio', 'canadian-equity', 'us-equity', 'global-equity', 'sector']
const CAT_EXTRA: Record<Category, { use: string; risk: string }> = {
  'money-market': { use: 'Parking cash for a few months, emergency funds, saving for a near-term purchase.', risk: 'Lowest. Value is very stable but returns may barely beat inflation.' },
  'fixed-income': { use: 'Stability and regular interest income; the “shock absorber” of a portfolio.', risk: 'Low. Prices fall when interest rates rise (as in 2022) and recover as bonds mature.' },
  balanced: { use: 'One-fund simplicity for people who want both growth and income.', risk: 'Low to medium. Bonds cushion the stock portion.' },
  portfolio: { use: 'The default choice for most investors: pick the one that matches your risk profile and let the manager do the rest.', risk: 'From low (Income) to medium (Equity Growth), depending on the stock/bond mix.' },
  'canadian-equity': { use: 'Long-term growth with a home-country tilt; dividends from Canadian companies are taxed favourably outside registered accounts.', risk: 'Medium. Concentrated in a few sectors (financials, energy, materials).' },
  'us-equity': { use: 'Exposure to the world’s largest economy and its technology leaders.', risk: 'Medium. Adds currency risk: a falling U.S. dollar reduces returns in Canadian dollars.' },
  'global-equity': { use: 'Diversification beyond North America – Europe, Asia and emerging markets.', risk: 'Medium; higher for single-region or emerging-market funds.' },
  sector: { use: 'A small “satellite” position (5–10%) for a conviction on one theme.', risk: 'Medium to high. Can drop sharply when its sector is out of favour.' },
}

function FundTypes() {
  return (
    <div className="stack" style={{ marginBottom: 40 }}>
      <div className="card">
        <h3>What is a mutual fund?</h3>
        <p>
          A mutual fund pools money from thousands of investors and hands it to a professional portfolio manager, who buys a diversified basket of
          investments according to the fund’s stated objective. You own <i>units</i> of the fund; their value (the <b>net asset value</b>, or NAV) is
          calculated every business day. With as little as $50 a month you get diversification and professional management that would be impossible
          to build on your own.
        </p>
        <p className="small muted" style={{ margin: 0 }}>
          A “fund of funds” – like BMO’s ETF Portfolios or SelectTrust Portfolios – holds other funds and ETFs instead of individual securities, so one
          purchase can give you thousands of underlying stocks and bonds.
        </p>
      </div>
      <div className="grid g2">
        {CAT_ORDER.map((c) => {
          const fs = FUNDS.filter((f) => f.category === c)
          const risks = fs.map((f) => f.risk)
          const ex = fs.filter((f) => statsOf(f).years >= 5).slice(0, 3)
          return (
            <div key={c} className="card">
              <div className="row between">
                <h3 style={{ margin: 0 }}>{CATEGORIES[c].label}</h3>
                <Link to={`/funds?cat=${c}`} className="pill pill-accent">{fs.length} funds →</Link>
              </div>
              <p style={{ marginTop: 10 }}>{CATEGORIES[c].blurb}</p>
              <p className="small"><b>Use it for:</b> {CAT_EXTRA[c].use}</p>
              <p className="small"><b>Risk:</b> {CAT_EXTRA[c].risk}</p>
              <div className="row small muted">
                <span>BMO risk ratings: {RISK_LABELS[Math.min(...risks)]}{Math.max(...risks) !== Math.min(...risks) ? ` → ${RISK_LABELS[Math.max(...risks)]}` : ''}</span>
              </div>
              {ex.length > 0 && (
                <div className="small" style={{ marginTop: 8 }}>
                  Examples: {ex.map((f, i) => <span key={f.id}>{i > 0 && ', '}<Link to={`/funds/${f.id}`}>{f.name.replace('BMO ', '')}</Link></span>)}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className="card">
        <h3>Active vs. passive (index) funds</h3>
        <div className="grid g2">
          <div>
            <p className="small"><b>Actively managed</b> – a manager researches and picks securities, trying to beat the market. Higher fees; the result depends on the manager’s skill.</p>
          </div>
          <div>
            <p className="small"><b>Passive / index</b> – the fund simply tracks a market index (e.g., the S&P/TSX Composite). Lower fees, returns close to the market. BMO’s “ETF Fund” and ETF Portfolio series are built this way.</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- risk & reward

const BANDS = [
  [1, '0 – 6%', 'Money market, short-term bonds, Income portfolios'],
  [2, '6 – 11%', 'Balanced funds, most managed portfolios'],
  [3, '11 – 16%', 'Broad Canadian, U.S. and global equity funds'],
  [4, '16 – 20%', 'Small-cap, emerging-market and single-country equity'],
  [5, '20% +', 'Narrow sector funds: energy, precious metals, clean energy'],
] as const

function RiskReward() {
  const [hl, setHl] = useState<Category | 'all'>('all')
  const counts = useMemo(() => [1, 2, 3, 4, 5].map((r) => FUNDS.filter((f) => f.risk === r).length), [])
  const byCat = useMemo(
    () =>
      CAT_ORDER.map((c) => {
        const fs = FUNDS.filter((f) => f.category === c && statsOf(f).years >= 8)
        const worst = fs.map((f) => statsOf(f).worstYear?.value ?? 0)
        const avg = fs.map((f) => statsOf(f).cagrAll ?? 0)
        return {
          c,
          n: fs.length,
          worst: worst.length ? Math.min(...worst) : null,
          avg: avg.length ? avg.reduce((a, b) => a + b, 0) / avg.length : null,
        }
      }).filter((x) => x.n > 0),
    [],
  )
  return (
    <div className="stack" style={{ marginBottom: 40 }}>
      <div className="grid g2">
        <div className="card">
          <h3>The fundamental rule</h3>
          <p>
            <b>Risk</b> in investing means <i>uncertainty</i>: how much your returns can swing up and down. Investors only accept bigger swings if they
            expect to be paid for it with higher long-term returns. That is the <b>risk–reward relationship</b>: you cannot get higher expected returns
            without accepting more risk.
          </p>
          <p style={{ margin: 0 }}>
            The right level of risk depends on your <b>time horizon</b> (more time = more chance to recover), your <b>capacity</b> (can you afford a
            loss?) and your <b>tolerance</b> (can you sleep through a 20% drop?).
          </p>
        </div>
        <div className="card">
          <h3>How funds are rated</h3>
          <p className="small">
            Canadian regulators require every fund to use the same method: the <b>standard deviation</b> of its last 10 years of returns places it in
            one of five bands. That rating appears on every Fund Facts document.
          </p>
          <div className="stack">
            {BANDS.map(([r, sd, ex]) => (
              <div key={r} className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <RiskMeter level={r} showLabel={false} />
                <div className="small" style={{ flex: 1 }}>
                  <b>{RISK_LABELS[r]}</b> <span className="muted">· std. dev. {sd} · {counts[r - 1]} BMO funds</span>
                  <div className="muted tiny">{ex}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div>
            <h3 style={{ marginBottom: 4 }}>See it in real data</h3>
            <p className="small muted" style={{ margin: 0 }}>Average annual return vs. volatility for every BMO fund with 8+ years of history. Highlight a category:</p>
          </div>
          <div className="seg">
            <button className={hl === 'all' ? 'active' : ''} onClick={() => setHl('all')}>All</button>
            {CAT_ORDER.filter((c) => c !== 'money-market').map((c) => (
              <button key={c} className={hl === c ? 'active' : ''} onClick={() => setHl(c)}>{CATEGORIES[c].short}</button>
            ))}
          </div>
        </div>
        <div style={{ marginTop: 12 }}><RiskReturnScatter highlight={hl} /></div>
      </div>

      <div className="card">
        <h3>What could a bad year look like?</h3>
        <p className="small muted">The worst calendar year of any fund in each category, and the category’s average annual return – same funds as above.</p>
        <div className="table-wrap" style={{ boxShadow: 'none' }}>
          <table className="fund-table">
            <thead><tr><th>Category</th><th className="r">Funds</th><th className="r">Avg. annual return</th><th className="r">Worst single year</th></tr></thead>
            <tbody>
              {byCat.map((x) => (
                <tr key={x.c}>
                  <td>{CATEGORIES[x.c].label}</td>
                  <td className="r num">{x.n}</td>
                  <td className="r num">{fmtPct(x.avg)}</td>
                  <td className={`r num ${x.worst != null && x.worst < 0 ? 'neg' : ''}`}>{fmtPct(x.worst, 1, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid g3">
        <div className="card-flat"><h3>Diversification</h3><p className="small" style={{ margin: 0 }}>Spreading money across asset classes, regions and sectors means one bad investment can’t sink you. It is the only “free lunch” in investing: lower risk without giving up expected return.</p></div>
        <div className="card-flat"><h3>Time in the market</h3><p className="small" style={{ margin: 0 }}>Stocks lose money in roughly 1 year out of 4, but over 10+ year periods they have historically outperformed bonds and cash. Time is what turns volatility into growth.</p></div>
        <div className="card-flat"><h3>Inflation is a risk too</h3><p className="small" style={{ margin: 0 }}>“Safe” money earning 2% while prices rise 3% loses purchasing power every year. Being too conservative for a long-term goal is also a risk.</p></div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- fees

function Fees() {
  const [amount, setAmount] = useState(25000)
  const [years, setYears] = useState(25)
  const gross = 6
  const a = amount * Math.pow(1 + (gross - 0.7) / 100, years)
  const b = amount * Math.pow(1 + (gross - 1.7) / 100, years)
  const merStats = useMemo(() => {
    const m = FUNDS.map((f) => f.mer).filter((x): x is number => x != null)
    return { min: Math.min(...m), max: Math.max(...m), avg: m.reduce((x, y) => x + y, 0) / m.length }
  }, [])
  return (
    <div className="stack" style={{ marginBottom: 40 }}>
      <div className="grid g2">
        <div className="card">
          <h3>MER – Management Expense Ratio</h3>
          <p>
            The annual cost of owning a fund, expressed as a % of your investment. It includes the management fee, the <b>trailing commission</b> paid
            to the dealer for ongoing advice, operating costs and taxes. You never see a bill – it’s deducted before returns are calculated, so all
            published returns are already <i>after</i> fees.
          </p>
          <div className="kv">
            <div><div className="k">Lowest BMO Series A MER</div><div className="v num">{fmtPct(merStats.min, 2)}</div></div>
            <div><div className="k">Average</div><div className="v num">{fmtPct(merStats.avg, 2)}</div></div>
            <div><div className="k">Highest</div><div className="v num">{fmtPct(merStats.max, 2)}</div></div>
          </div>
        </div>
        <div className="card">
          <h3>Other costs to know</h3>
          <ul className="small stack" style={{ paddingLeft: 18, margin: 0 }}>
            <li><b>TER (Trading Expense Ratio)</b> – brokerage costs when the fund buys and sells; added on top of the MER.</li>
            <li><b>Short-term trading fee</b> – up to 2% if you sell within 30 days of buying.</li>
            <li><b>Series</b> – <i>Series A</i> includes advice (trailing commission); <i>Series F</i> is for fee-based accounts with no embedded commission; <i>Series D</i> is for discount brokerage. Same portfolio, different fees.</li>
            <li><b>No sales charges</b> – BMO Series A funds are “no load”: no fee to buy or sell.</li>
          </ul>
        </div>
      </div>
      <div className="card">
        <h3>Why 1% matters</h3>
        <p className="small muted">Two funds earning the same 6% before fees. One costs 0.7% a year, the other 1.7%.</p>
        <div className="grid g2" style={{ alignItems: 'center' }}>
          <div className="stack">
            <div className="field"><label>Investment: {fmtMoney(amount)}</label><input type="range" min={1000} max={200000} step={1000} value={amount} onChange={(e) => setAmount(+e.target.value)} /></div>
            <div className="field"><label>Years: {years}</label><input type="range" min={5} max={40} value={years} onChange={(e) => setYears(+e.target.value)} /></div>
          </div>
          <div className="kv">
            <div><div className="k">At 0.7% MER</div><div className="v num">{fmtMoney(a)}</div></div>
            <div><div className="k">At 1.7% MER</div><div className="v num">{fmtMoney(b)}</div></div>
            <div style={{ gridColumn: '1 / -1' }}><div className="k">Difference</div><div className="v num neg">{fmtMoney(a - b)}</div></div>
          </div>
        </div>
        <p className="tiny muted" style={{ marginTop: 12 }}>Lower fees aren’t automatically better – advice, rebalancing and behavioural coaching have real value. But you should always know what you pay.</p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- GICs

function Gics() {
  return (
    <div className="stack" style={{ marginBottom: 40 }}>
      <div className="card">
        <h3>What is a GIC?</h3>
        <p>
          A <b>Guaranteed Investment Certificate</b> (<i>CPG – certificat de placement garanti</i>) is a deposit you lend to the bank for a set term,
          from 30 days to 5+ years. In exchange you get a guaranteed rate of interest and 100% of your principal back. Eligible GICs are covered by
          <b> CDIC deposit insurance</b> up to $100,000 per insured category. They can be held inside a TFSA, RRSP, RESP or FHSA.
        </p>
        <p className="small muted" style={{ margin: 0 }}>Rule of thumb: the longer you lock in, and the less flexibility you ask for, the higher the rate.</p>
      </div>
      <div className="grid g2">
        {[
          ['Non-redeemable (fixed term)', 'Locked in until maturity in exchange for the highest fixed rate. Great for money you are sure you won’t need.', 'Highest rate · no access'],
          ['Cashable / redeemable', 'Withdraw any time (often after 30–90 days) with interest. A safe parking spot when timing is uncertain.', 'Lower rate · full access'],
          ['Market-linked', 'Principal is 100% guaranteed, but the return is tied to a stock market index or basket. You get some upside with no downside – the return is not known in advance and may be the minimum.', 'Unknown return · no loss of principal'],
          ['Escalating / step-up', 'The rate increases each year of the term, sometimes with the option to redeem on anniversaries.', 'Rising rate'],
          ['U.S. dollar GIC', 'Earn interest in USD on U.S. dollars you already hold – avoids converting back and forth.', 'USD exposure'],
        ].map(([t, d, tag]) => (
          <div className="card-flat" key={t}>
            <div className="row between"><h3 style={{ margin: 0 }}>{t}</h3><span className="pill">{tag}</span></div>
            <p className="small" style={{ margin: '8px 0 0' }}>{d}</p>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>GIC or mutual fund?</h3>
        <div className="table-wrap" style={{ boxShadow: 'none' }}>
          <table className="fund-table">
            <thead><tr><th></th><th>GIC</th><th>Mutual fund</th></tr></thead>
            <tbody>
              <tr><td>Principal</td><td>Guaranteed</td><td>Not guaranteed – can go down</td></tr>
              <tr><td>Return</td><td>Known in advance (except market-linked)</td><td>Varies; higher long-term potential</td></tr>
              <tr><td>Access</td><td>Locked in unless cashable</td><td>Sell any business day</td></tr>
              <tr><td>Deposit insurance</td><td>CDIC-eligible</td><td>Not CDIC-insured</td></tr>
              <tr><td>Best for</td><td>Goals within ~3 years; the safe part of a portfolio</td><td>Goals 5+ years away; beating inflation</td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <div className="card">
        <h3>The GIC ladder strategy</h3>
        <p className="small">Split your money into 5 equal GICs maturing in 1, 2, 3, 4 and 5 years. Each year one matures: reinvest it in a new 5-year GIC. After the first cycle you earn 5-year rates but have money coming due every single year.</p>
        <div className="row" style={{ gap: 6 }}>
          {[1, 2, 3, 4, 5].map((y) => (
            <div key={y} style={{ flex: 1, minWidth: 54 }}>
              <div style={{ height: 18 + y * 14, background: 'var(--series-1)', borderRadius: '4px 4px 0 0', opacity: 0.35 + y * 0.13 }} />
              <div className="tiny muted" style={{ textAlign: 'center', marginTop: 4 }}>{y} yr</div>
            </div>
          ))}
        </div>
        <Link to="/tools#gic" className="btn btn-ghost btn-sm" style={{ marginTop: 14 }}>Open the GIC calculator →</Link>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- glossary

const TERMS: [string, string][] = [
  ['Net asset value (NAV)', 'The price of one unit of a fund: total assets minus liabilities, divided by units outstanding. Calculated at the end of every business day.'],
  ['Distribution', 'Income (interest, dividends) and capital gains the fund passes on to unit holders – usually reinvested automatically in more units.'],
  ['Pre-authorized contribution (PAC)', 'An automatic monthly or bi-weekly purchase. The simplest way to build wealth: you invest before you have a chance to spend it.'],
  ['Dollar-cost averaging', 'Investing a fixed amount on a regular schedule. You buy more units when prices are low and fewer when high, which removes the stress of “timing the market”.'],
  ['Rebalancing', 'Bringing a portfolio back to its target mix (e.g., 60% stocks / 40% bonds) after markets move it. Managed portfolios do this for you.'],
  ['Asset allocation', 'How your money is divided between stocks, bonds and cash. It explains most of the difference in risk and return between portfolios.'],
  ['Standard deviation', 'A statistical measure of how widely returns vary around their average. It is the basis of every fund’s risk rating.'],
  ['Adjusted cost base (ACB)', 'What you paid for your units (plus reinvested distributions). In a non-registered account, capital gains are calculated from it.'],
  ['Trailing commission', 'An ongoing fee, included in the MER of Series A funds, paid to your dealer for advice and service as long as you hold the fund.'],
  ['Fund Facts', 'A 2–4 page regulated document every fund must publish: objective, risk rating, top holdings, past performance and all fees. Read it before you invest.'],
  ['Know Your Client (KYC)', 'The information a representative must collect – goals, horizon, risk tolerance, financial situation – before recommending any investment. This site’s risk profile is modelled on it.'],
  ['Suitability', 'The regulatory obligation to recommend only investments that fit the client’s KYC profile and put the client’s interest first.'],
]

function Glossary() {
  const [q, setQ] = useState('')
  const list = TERMS.filter(([t, d]) => (t + d).toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="card" style={{ marginBottom: 40 }}>
      <input className="input" placeholder="Search terms…" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 8 }} />
      {list.map(([t, d]) => (
        <details className="faq" key={t}>
          <summary>{t}</summary>
          <p>{d}</p>
        </details>
      ))}
      {!list.length && <p className="muted" style={{ marginTop: 12 }}>No matching term.</p>}
    </div>
  )
}
