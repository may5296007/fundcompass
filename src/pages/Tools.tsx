import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { usePalette } from '../components/theme'
import { fmtMoney } from '../lib/funds'

const TFSA_LIMITS: Record<number, number> = {
  2009: 5000, 2010: 5000, 2011: 5000, 2012: 5000, 2013: 5500, 2014: 5500, 2015: 10000, 2016: 5500, 2017: 5500,
  2018: 5500, 2019: 6000, 2020: 6000, 2021: 6000, 2022: 6000, 2023: 6500, 2024: 7000, 2025: 7000, 2026: 7000,
}
const CURRENT_YEAR = 2026

export default function Tools() {
  const loc = useLocation()
  useEffect(() => {
    if (loc.hash) document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' })
  }, [loc.hash])
  return (
    <div className="container">
      <div className="page-head">
        <div className="eyebrow">Calculators</div>
        <h1>Run the numbers</h1>
        <p className="lead">Quick, honest math for the questions clients ask most.</p>
      </div>
      <div className="stack" style={{ marginBottom: 40 }}>
        <Compound />
        <div className="grid g2" style={{ alignItems: 'start' }}>
          <Gic />
          <TfsaRoom />
        </div>
      </div>
    </div>
  )
}

function Num({ label, value, onChange, step = 1, min = 0, max, suffix }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; suffix?: string }) {
  return (
    <div className="field">
      <label>{label}{suffix ? <span className="muted"> ({suffix})</span> : null}</label>
      <input className="input num" type="number" value={value} step={step} min={min} max={max} onChange={(e) => onChange(Math.max(min, +e.target.value))} />
    </div>
  )
}

function Compound() {
  const c = usePalette()
  const [initial, setInitial] = useState(5000)
  const [monthly, setMonthly] = useState(300)
  const [rate, setRate] = useState(6)
  const [years, setYears] = useState(25)
  const data = useMemo(() => {
    const r = rate / 100 / 12
    let v = initial
    const out = [{ year: 0, contributed: initial, growth: 0 }]
    for (let m = 1; m <= years * 12; m++) {
      v = v * (1 + r) + monthly
      if (m % 12 === 0) {
        const contributed = initial + monthly * m
        out.push({ year: m / 12, contributed, growth: Math.max(0, v - contributed) })
      }
    }
    return out
  }, [initial, monthly, rate, years])
  const last = data[data.length - 1]
  const total = last.contributed + last.growth
  return (
    <div className="card" id="compound">
      <h2>Compound growth & regular investing</h2>
      <p className="small muted">See how a monthly pre-authorized contribution (PAC) snowballs. Growth is shown on top of what you put in.</p>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', alignItems: 'center' }}>
        <div className="grid g2" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <Num label="Initial amount" value={initial} onChange={setInitial} step={500} suffix="$" />
          <Num label="Monthly" value={monthly} onChange={setMonthly} step={25} suffix="$" />
          <Num label="Annual return" value={rate} onChange={(v) => setRate(Math.min(v, 15))} step={0.5} suffix="%" />
          <Num label="Years" value={years} onChange={(v) => setYears(Math.min(Math.max(v, 1), 50))} />
          <div className="kv" style={{ gridColumn: '1 / -1' }}>
            <div><div className="k">Final value</div><div className="v num">{fmtMoney(total)}</div></div>
            <div><div className="k">Growth earned</div><div className="v num pos">{fmtMoney(last.growth)}</div></div>
          </div>
        </div>
        <div>
          <div className="chart-box" role="img" aria-label="Contributions and growth over time">
            <ResponsiveContainer>
              <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={c.grid} />
                <XAxis dataKey="year" tick={{ fill: c.muted, fontSize: 12 }} axisLine={{ stroke: c.axis }} tickLine={false} />
                <YAxis tick={{ fill: c.muted, fontSize: 12 }} axisLine={false} tickLine={false} width={56} tickFormatter={(v) => (v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${Math.round(v / 1000)}k`)} />
                <Tooltip
                  cursor={{ stroke: c.axis }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const r = payload[0].payload as (typeof data)[number]
                    return (
                      <div className="tt">
                        <b>Year {r.year}</b>
                        <div>Total: <span className="num">{fmtMoney(r.contributed + r.growth)}</span></div>
                        <div className="muted">Contributed: <span className="num">{fmtMoney(r.contributed)}</span></div>
                        <div className="muted">Growth: <span className="num">{fmtMoney(r.growth)}</span></div>
                      </div>
                    )
                  }}
                />
                <Area type="monotone" dataKey="contributed" stackId="1" stroke={c['series-2']} strokeWidth={2} fill={c['series-2']} fillOpacity={0.2} />
                <Area type="monotone" dataKey="growth" stackId="1" stroke={c['series-1']} strokeWidth={2} fill={c['series-1']} fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="legend">
            <span><i style={{ background: c['series-2'] }} />Your contributions</span>
            <span><i style={{ background: c['series-1'] }} />Investment growth</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function Gic() {
  const [amount, setAmount] = useState(10000)
  const [rate, setRate] = useState(3)
  const [term, setTerm] = useState(3)
  const [mode, setMode] = useState<'compound' | 'annual'>('compound')
  const interest = mode === 'compound' ? amount * (Math.pow(1 + rate / 100, term) - 1) : amount * (rate / 100) * term
  return (
    <div className="card" id="gic">
      <h2>GIC calculator</h2>
      <p className="small muted">Enter the rate you were quoted. GIC rates change often – check the bank’s current rate sheet.</p>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <Num label="Amount" value={amount} onChange={setAmount} step={500} suffix="$" />
        <Num label="Rate" value={rate} onChange={(v) => setRate(Math.min(v, 20))} step={0.05} suffix="% / yr" />
        <Num label="Term" value={term} onChange={(v) => setTerm(Math.min(Math.max(v, 1), 10))} suffix="years" />
        <div className="field">
          <label>Interest</label>
          <select className="input" value={mode} onChange={(e) => setMode(e.target.value as 'compound' | 'annual')}>
            <option value="compound">Compounded, paid at maturity</option>
            <option value="annual">Paid out every year</option>
          </select>
        </div>
      </div>
      <div className="kv" style={{ marginTop: 14 }}>
        <div><div className="k">Interest earned</div><div className="v num pos">{fmtMoney(interest)}</div></div>
        <div><div className="k">Value at maturity</div><div className="v num">{fmtMoney(amount + (mode === 'compound' ? interest : 0))}</div></div>
      </div>
      <p className="tiny muted" style={{ marginTop: 10 }}>
        Example check: $2,000 for 2 years at 2.00% compounded = {fmtMoney(2000 * 1.02 ** 2)} ($2,080.80). In a non-registered account, GIC interest is taxed
        every year as income, even when it compounds – hold GICs in a TFSA to avoid that.
      </p>
    </div>
  )
}

function TfsaRoom() {
  const [birth, setBirth] = useState(1995)
  const [resident, setResident] = useState(2009)
  const [contrib, setContrib] = useState(20000)
  const [withdrawPrev, setWithdrawPrev] = useState(0)
  const start = Math.max(2009, birth + 18, resident)
  const years = Object.entries(TFSA_LIMITS).filter(([y]) => +y >= start && +y <= CURRENT_YEAR)
  const cumulative = years.reduce((a, [, v]) => a + v, 0)
  const room = Math.max(0, cumulative - contrib + withdrawPrev)
  return (
    <div className="card" id="tfsa">
      <h2>TFSA room estimator</h2>
      <p className="small muted">Room accumulates every year from the year you turn 18 (and are a resident), starting in 2009.</p>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <Num label="Year of birth" value={birth} onChange={(v) => setBirth(Math.min(Math.max(v, 1900), CURRENT_YEAR - 18))} />
        <Num label="Canadian resident since" value={resident} onChange={(v) => setResident(Math.min(Math.max(v, 1900), CURRENT_YEAR))} />
        <Num label="Total ever contributed" value={contrib} onChange={setContrib} step={500} suffix="$" />
        <Num label="Withdrawn before 2026" value={withdrawPrev} onChange={setWithdrawPrev} step={500} suffix="$" />
      </div>
      <div className="kv" style={{ marginTop: 14 }}>
        <div><div className="k">Room accumulated {start}–{CURRENT_YEAR}</div><div className="v num">{fmtMoney(cumulative)}</div></div>
        <div><div className="k">Estimated room available</div><div className="v num pos">{fmtMoney(room)}</div></div>
      </div>
      <details className="faq">
        <summary className="small">Annual limits by year</summary>
        <div className="grid small" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 6, marginTop: 10 }}>
          {Object.entries(TFSA_LIMITS).map(([y, v]) => <span key={y} className="num"><span className="muted">{y}:</span> {fmtMoney(v)}</span>)}
        </div>
      </details>
      <p className="tiny muted" style={{ marginTop: 10 }}>Estimate only – your official room is in CRA My Account. Withdrawals made in {CURRENT_YEAR} are added back on January 1, {CURRENT_YEAR + 1}.</p>
    </div>
  )
}
