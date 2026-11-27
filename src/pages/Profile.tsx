import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ProjectionChart, RiskMeter } from '../components/Charts'
import { CATEGORIES, fmtMoney, fmtPct, statsOf } from '../lib/funds'
import {
  DEFAULT_DETAILS,
  PROFILES,
  QUESTIONS,
  accountPlan,
  project,
  recommend,
  score,
  type Answers,
  type Details,
} from '../lib/profile'

const KEY = 'fundcompass.profile.v1'

function load(): { answers: Answers; details: Details; done: boolean } | null {
  try {
    const s = localStorage.getItem(KEY)
    return s ? JSON.parse(s) : null
  } catch {
    return null
  }
}

export default function Profile() {
  const [saved] = useState(load)
  const [answers, setAnswers] = useState<Answers>(saved?.answers ?? {})
  const [details, setDetails] = useState<Details>(saved?.details ?? DEFAULT_DETAILS)
  const [step, setStep] = useState(saved?.done ? QUESTIONS.length + 1 : 0)
  const total = QUESTIONS.length + 1
  const done = step > QUESTIONS.length

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ answers, details, done }))
    } catch {
      /* storage unavailable */
    }
  }, [answers, details, done])

  useEffect(() => window.scrollTo({ top: 0, behavior: 'smooth' }), [step])

  const restart = () => {
    setAnswers({})
    setDetails(DEFAULT_DETAILS)
    setStep(0)
  }

  if (done) return <Results answers={answers} details={details} onRestart={restart} onEdit={() => setStep(QUESTIONS.length)} />

  const q = QUESTIONS[step]
  return (
    <div className="container">
      <div className="quiz-wrap">
        <div className="page-head" style={{ paddingBottom: 0 }}>
          <div className="eyebrow">Investor profile · step {step + 1} of {total}</div>
          <div className="progress"><div style={{ width: `${(step / total) * 100}%` }} /></div>
        </div>
        {q ? (
          <div className="card">
            <span className="pill" style={{ marginBottom: 10 }}>
              {q.dim === 'goal' ? 'Your goal' : q.dim === 'capacity' ? 'Risk capacity' : 'Risk tolerance'}
            </span>
            <h2 style={{ fontSize: '1.5rem' }}>{q.title}</h2>
            {q.help && <p className="muted small">{q.help}</p>}
            <div className="options" role="radiogroup">
              {q.options.map((o, i) => (
                <button
                  key={o.label}
                  role="radio"
                  aria-checked={answers[q.id] === i}
                  className={`option ${answers[q.id] === i ? 'sel' : ''}`}
                  onClick={() => {
                    setAnswers({ ...answers, [q.id]: i })
                    setTimeout(() => setStep(step + 1), 180)
                  }}
                >
                  <span className="dot" />
                  <span>
                    {o.label}
                    {o.sub && <small>{o.sub}</small>}
                  </span>
                </button>
              ))}
            </div>
            <div className="row between" style={{ marginTop: 20 }}>
              <button className="btn btn-ghost btn-sm" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
              {answers[q.id] != null && <button className="btn btn-ghost btn-sm" onClick={() => setStep(step + 1)}>Next →</button>}
            </div>
          </div>
        ) : (
          <DetailsStep answers={answers} details={details} setDetails={setDetails} onBack={() => setStep(step - 1)} onDone={() => setStep(step + 1)} />
        )}
        <p className="tiny muted" style={{ marginTop: 16 }}>Your answers stay in your browser. Nothing is sent to a server.</p>
      </div>
    </div>
  )
}

function DetailsStep({
  answers, details, setDetails, onBack, onDone,
}: { answers: Answers; details: Details; setDetails: (d: Details) => void; onBack: () => void; onDone: () => void }) {
  const goal = QUESTIONS[0].options[answers.goal]?.value
  const set = <K extends keyof Details>(k: K, v: Details[K]) => setDetails({ ...details, [k]: v })
  const toggle = (k: 'esg' | 'lowFees' | 'needIncome' | 'firstHome', label: string, sub: string) => (
    <button className={`option ${details[k] ? 'sel' : ''}`} onClick={() => set(k, !details[k])} role="checkbox" aria-checked={details[k]}>
      <span className="dot" style={{ borderRadius: 5 }} />
      <span>{label}<small>{sub}</small></span>
    </button>
  )
  return (
    <div className="card stack">
      <span className="pill">A few details</span>
      <h2 style={{ fontSize: '1.5rem' }}>Let’s tailor the recommendation</h2>
      <div className="grid g2">
        <div className="field">
          <label htmlFor="amt">Amount to invest today</label>
          <input id="amt" className="input num" type="number" min={0} step={500} value={details.amount} onChange={(e) => set('amount', Math.max(0, +e.target.value))} />
        </div>
        <div className="field">
          <label htmlFor="mon">Monthly contribution</label>
          <input id="mon" className="input num" type="number" min={0} step={25} value={details.monthly} onChange={(e) => set('monthly', Math.max(0, +e.target.value))} />
        </div>
        <div className="field">
          <label htmlFor="sal">Annual employment income</label>
          <select id="sal" className="input" value={details.salary} onChange={(e) => set('salary', e.target.value as Details['salary'])}>
            <option value="low">Under $58,000</option>
            <option value="mid">$58,000 – $117,000</option>
            <option value="high">Over $117,000</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="prov">Province</label>
          <select id="prov" className="input" value={details.province} onChange={(e) => set('province', e.target.value as Details['province'])}>
            <option value="QC">Quebec</option>
            <option value="other">Other province / territory</option>
          </select>
        </div>
        {goal === 'education' && (
          <div className="field">
            <label htmlFor="age">Child’s age today: {details.childAge}</label>
            <input id="age" type="range" min={0} max={17} value={details.childAge} onChange={(e) => set('childAge', +e.target.value)} />
          </div>
        )}
      </div>
      <div className="options">
        {goal === 'home' && toggle('firstHome', 'I’m a first-time home buyer', 'I haven’t lived in a home I owned this year or in the past 4 years')}
        {toggle('lowFees', 'Keeping fees low matters to me', 'Prioritize index/ETF-based solutions')}
        {toggle('esg', 'I prefer sustainable (ESG) investments', 'Favour funds screened on environmental, social and governance criteria')}
        {toggle('needIncome', 'I want regular monthly income', 'Include a fund that pays a monthly distribution')}
      </div>
      <div className="row between">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>← Back</button>
        <button className="btn btn-primary" onClick={onDone}>See my profile →</button>
      </div>
    </div>
  )
}

const ROLE_LABEL = { core: 'Core holding', alternative: 'Alternative', complement: 'Complement', safe: 'Recommended' } as const

function Results({ answers, details, onRestart, onEdit }: { answers: Answers; details: Details; onRestart: () => void; onEdit: () => void }) {
  const s = useMemo(() => score(answers), [answers])
  const picks = useMemo(() => recommend(s, details), [s, details])
  const accounts = useMemo(() => accountPlan(s, details), [s, details])
  const horizon = Math.max(3, Math.min(30, s.horizonYears || 10))
  const proj = useMemo(() => project(s.profile, details.amount, details.monthly, horizon), [s.profile, details, horizon])
  const end = proj[proj.length - 1]
  const p = s.profile

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      <div className="profile-hero">
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div>
            <div className="eyebrow">Your investor profile</div>
            <h1 style={{ marginBottom: 6 }}>{p.name}</h1>
            <p className="lead" style={{ margin: 0 }}>{p.tagline}</p>
          </div>
          <div className="row no-print">
            <button className="btn btn-ghost btn-sm" onClick={() => window.print()}>Print / save PDF</button>
            <button className="btn btn-ghost btn-sm" onClick={onEdit}>Edit details</button>
            <button className="btn btn-ghost btn-sm" onClick={onRestart}>Start over</button>
          </div>
        </div>
        <div className="row" style={{ gap: 4, margin: '24px 0 6px' }}>
          {PROFILES.map((x) => (
            <div key={x.key} style={{ flex: 1, minWidth: 0 }}>
              <div style={{ height: 8, borderRadius: 4, background: x.level <= p.level ? 'var(--accent)' : 'var(--surface-2)' }} />
              <div className="tiny" style={{ marginTop: 6, color: x.level === p.level ? 'var(--ink)' : 'var(--muted)', fontWeight: x.level === p.level ? 700 : 500 }}>{x.name}</div>
            </div>
          ))}
        </div>
        <div className="grid g3" style={{ marginTop: 20 }}>
          <Gauge label="Risk tolerance" sub="How much volatility you’re willing to accept" v={s.tolerance} />
          <Gauge label="Risk capacity" sub="How much loss you can afford" v={s.capacity} />
          <div>
            <div className="small" style={{ fontWeight: 650 }}>Target asset mix</div>
            <div className="alloc-bar" style={{ marginTop: 10 }}>
              {p.mix.equity > 0 && <div style={{ width: `${p.mix.equity}%`, background: 'var(--series-1)' }} />}
              {p.mix.fixed > 0 && <div style={{ width: `${p.mix.fixed}%`, background: 'var(--series-2)' }} />}
              {p.mix.cash > 0 && <div style={{ width: `${p.mix.cash}%`, background: 'var(--series-3)' }} />}
            </div>
            <div className="legend">
              <span><i style={{ background: 'var(--series-1)' }} />Stocks {p.mix.equity}%</span>
              <span><i style={{ background: 'var(--series-2)' }} />Bonds {p.mix.fixed}%</span>
              <span><i style={{ background: 'var(--series-3)' }} />Cash {p.mix.cash}%</span>
            </div>
          </div>
        </div>
        {s.cappedBy && <div className="notice" style={{ marginTop: 18 }}><b>Why not higher?</b> {s.cappedBy}</div>}
        {!s.cappedBy && Math.abs(s.tolerance - s.capacity) > 0.3 && (
          <div className="notice" style={{ marginTop: 18 }}>
            <b>Heads up:</b> your {s.tolerance > s.capacity ? 'willingness to take risk is higher than your financial capacity' : 'financial capacity is higher than your comfort with risk'}.
            Advisors give more weight to the lower of the two, which is what we did here.
          </div>
        )}
      </div>

      <section className="section-tight">
        <h2>Where to hold it</h2>
        <div className="grid g2">
          {accounts.map((a, i) => (
            <div className="card" key={a.key}>
              <div className="row between">
                <h3 style={{ margin: 0 }}>{a.title}</h3>
                <span className={`pill ${i === 0 ? 'pill-accent' : ''}`}>{i === 0 ? 'Start here' : 'Next'}</span>
              </div>
              <p className="small" style={{ margin: '10px 0 0' }}>{a.why}</p>
            </div>
          ))}
        </div>
        <Link to="/learn#accounts" className="small" style={{ display: 'inline-block', marginTop: 10 }}>Compare all registered accounts →</Link>
      </section>

      <section className="section-tight">
        <h2>Your fund shortlist</h2>
        <p className="muted">Matched to a <b>{p.name.toLowerCase()}</b> profile (fund risk ratings up to “{['', 'low', 'low to medium', 'medium', 'medium to high', 'high'][p.maxRisk]}”), your {fmtMoney(details.amount)} investment and your preferences.</p>
        <div className="stack">
          {picks.map((x) => {
            const st = statsOf(x.fund)
            return (
              <div className="card" key={x.fund.id}>
                <div className="row between" style={{ alignItems: 'flex-start' }}>
                  <div style={{ flex: '1 1 320px' }}>
                    <span className={`pill ${x.role === 'core' || x.role === 'safe' ? 'pill-accent' : ''}`}>{ROLE_LABEL[x.role]}</span>
                    <h3 style={{ margin: '8px 0 2px' }}><Link to={`/funds/${x.fund.id}`} style={{ color: 'var(--ink)' }}>{x.fund.name}</Link></h3>
                    <div className="tiny muted">{CATEGORIES[x.fund.category].label} · Series A · {x.fund.code}</div>
                    <p className="small" style={{ margin: '10px 0 0' }}>{x.why}</p>
                  </div>
                  <div className="kv kv4" style={{ flex: '1 1 420px' }}>
                    <div><div className="k">Risk</div><RiskMeter level={x.fund.risk} /></div>
                    <div><div className="k">MER</div><div className="v num">{fmtPct(x.fund.mer, 2)}</div></div>
                    <div><div className="k">{st.cagr5 != null ? '5-yr avg/yr' : 'Avg/yr since start'}</div><div className="v num">{fmtPct(st.cagr5 ?? x.fund.avgReturn)}</div></div>
                    <div><div className="k">Worst year</div><div className="v num neg">{st.worstYear ? fmtPct(st.worstYear.value, 1, true) : '—'}</div></div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <div className="row" style={{ marginTop: 14 }}>
          <Link className="btn btn-ghost btn-sm" to={`/compare?ids=${picks.slice(0, 3).map((x) => x.fund.id).join(',')}`}>Compare these funds</Link>
          <Link className="btn btn-ghost btn-sm" to={`/funds?maxRisk=${p.maxRisk}`}>Browse all suitable funds</Link>
        </div>
      </section>

      <section className="section-tight">
        <div className="card">
          <div className="row between" style={{ alignItems: 'flex-end' }}>
            <div>
              <h2 style={{ marginBottom: 4 }}>What could it grow to?</h2>
              <p className="small muted" style={{ margin: 0 }}>
                {fmtMoney(details.amount)} today + {fmtMoney(details.monthly)}/month over {horizon} years, simulated 2,000 times with a {p.name.toLowerCase()} portfolio
                (assumed {p.expReturn}%/yr average, {p.vol}% volatility).
              </p>
            </div>
            <div className="kv" style={{ minWidth: 280 }}>
              <div><div className="k">Likely value</div><div className="v num">{fmtMoney(end.p50)}</div></div>
              <div><div className="k">You put in</div><div className="v num">{fmtMoney(end.contributed)}</div></div>
            </div>
          </div>
          <div style={{ marginTop: 16 }}><ProjectionChart data={proj} /></div>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            Illustration only, not a guarantee. Assumptions are long-run estimates for a diversified portfolio after typical fees; actual returns will differ.
            In 1 of 10 simulations the result was below {fmtMoney(end.p10)}.
          </p>
        </div>
      </section>

      <div className="notice" style={{ marginBottom: 40 }}>
        This profile is an educational self-assessment, not a recommendation from a registered representative. A real advisor will also consider your full
        financial picture (debts, other assets, taxes, insurance). Bring this page to your next meeting!
      </div>
    </div>
  )
}

function Gauge({ label, sub, v }: { label: string; sub: string; v: number }) {
  return (
    <div>
      <div className="row between small"><span style={{ fontWeight: 650 }}>{label}</span><span className="num">{Math.round(v * 100)}/100</span></div>
      <div className="bar-track" style={{ marginTop: 10 }}><div style={{ width: `${Math.max(3, v * 100)}%`, borderRadius: 4 }} /></div>
      <div className="tiny muted" style={{ marginTop: 6 }}>{sub}</div>
    </div>
  )
}
