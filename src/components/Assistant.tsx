import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FUNDS, RISK_LABELS, fmtPct, statsOf } from '../lib/funds'
import { score, type Answers } from '../lib/profile'

const ENDPOINT = import.meta.env.VITE_CHAT_URL ?? '/api/chat'

interface Msg {
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTIONS = [
  'TFSA or RRSP – which should I start with?',
  'What is an MER?',
  'Which BMO funds are low risk?',
  'Explain the BMO Balanced ETF Portfolio',
]

function profileContext(): string {
  try {
    const raw = localStorage.getItem('fundcompass.profile.v1')
    if (!raw) return ''
    const saved = JSON.parse(raw) as { answers: Answers; done: boolean; details: { amount: number; monthly: number } }
    if (!saved.done) return ''
    const s = score(saved.answers)
    return `profile ${s.profile.name}, goal ${s.goal}, horizon ~${s.horizonYears} years, investing $${saved.details.amount} plus $${saved.details.monthly}/month`
  } catch {
    return ''
  }
}

// ---------------------------------------------------------------- offline answers

const KB: [RegExp, string][] = [
  [/\b(tfsa|celi)\b/i, 'A TFSA (CELI) lets your investments grow tax-free and you can withdraw any time, tax-free. The 2026 limit is $7,000; total room since 2009 is $109,000 if you were 18+ then. Withdrawals are added back to your room the next January. More: /learn#accounts'],
  [/\b(rrsp|reer)\b/i, 'An RRSP (REER) gives you a tax deduction today; growth is sheltered and you pay tax on withdrawals, ideally in retirement. 2026 limit: 18% of last year’s earned income, up to $33,810. It usually beats the TFSA when your income is above ~$58,000. More: /learn#accounts'],
  [/\b(resp|reee)\b/i, 'An RESP (REEE) is for a child’s education. The government adds 20% (CESG, up to $500/year) and Quebec adds another 10% (QESI, up to $250/year). Contribute $2,500/year to get the full grants. More: /learn#accounts'],
  [/\b(fhsa|celiapp)\b/i, 'The FHSA (CELIAPP) is for first-time home buyers: contributions are tax-deductible and the withdrawal for your home is tax-free. $8,000/year, $40,000 lifetime. More: /learn#accounts'],
  [/\b(mer|fee|fees|frais)\b/i, 'The MER (management expense ratio) is a fund’s yearly cost as a % of your investment, already deducted from published returns. BMO Series A MERs range from well under 1% for index funds to over 2% for some active funds. See the fee calculator: /learn#fees'],
  [/\b(gic|cpg)\b/i, 'A GIC (CPG) guarantees your principal and pays a fixed rate for a set term. Non-redeemable GICs pay more; cashable ones let you withdraw early. They’re CDIC-eligible. Learn more at /learn#gics or try the calculator at /tools#gic'],
  [/\b(risk|risque|volatil)/i, 'A fund’s risk rating (low → high) is based on how much its returns swung over 10 years (standard deviation). Higher risk = bigger ups and downs but higher long-term return potential. Take the assessment at /profile to find your level, or explore the chart at /learn#risk'],
  [/\b(profile|profil|recommend|invest in|should i)\b/i, 'The best starting point is the 3-minute risk profile at /profile – it looks at your goal, time horizon, capacity and tolerance, then suggests an account and a fund shortlist.'],
]

function offlineAnswer(q: string): string {
  const words = q.toLowerCase().replace(/[^a-z0-9.\s]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !['bmo', 'fund', 'funds', 'the', 'what', 'about', 'explain', 'portfolio'].includes(w))
  const hits = words.length
    ? FUNDS.map((f) => ({ f, n: words.filter((w) => f.name.toLowerCase().includes(w)).length }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n)
        .slice(0, 3)
    : []
  if (/low risk|safe|faible risque/i.test(q)) {
    const low = FUNDS.filter((f) => f.risk === 1 && statsOf(f).years >= 5).slice(0, 4)
    return `Funds BMO rates “low” risk include:\n${low.map((f) => `- ${f.name} (MER ${fmtPct(f.mer, 2)}): /funds/${f.id}`).join('\n')}\nFilter them all at /funds?maxRisk=1`
  }
  for (const [re, a] of KB) if (re.test(q)) return a
  if (hits.length && hits[0].n >= 1) {
    return hits
      .map(({ f }) => {
        const s = statsOf(f)
        return `- ${f.name}: ${RISK_LABELS[f.risk].toLowerCase()} risk, MER ${fmtPct(f.mer, 2)}${s.cagr5 != null ? `, ${fmtPct(s.cagr5)}/yr over 5 years` : ''}. /funds/${f.id}`
      })
      .join('\n')
  }
  return 'I can help with accounts (TFSA, RRSP, RESP, FHSA), GICs, fees, risk and any BMO fund on this site. Try one of the suggestions, or browse /learn.'
}

// ---------------------------------------------------------------- rendering

function render(text: string): ReactNode[] {
  const parts = text.split(/(\/(?:funds|learn|tools|profile|compare)[\w\-#?=,/]*)/g)
  return parts.map((p, i) => {
    if (i % 2 === 1) {
      const to = p.replace(/[.,)]+$/, '')
      const label = to.startsWith('/funds/') ? 'open fund →' : to
      return <Link key={i} to={to}>{label}</Link>
    }
    return <span key={i}>{p}</span>
  })
}

export default function Assistant() {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [offline, setOffline] = useState(false)
  const body = useRef<HTMLDivElement>(null)

  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, busy])

  const send = async (text: string) => {
    const q = text.trim()
    if (!q || busy) return
    const next: Msg[] = [...msgs, { role: 'user', content: q }]
    setMsgs(next)
    setInput('')
    setBusy(true)
    let reply: string
    if (offline) {
      reply = offlineAnswer(q)
    } else {
      try {
        const r = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: next, profile: profileContext() }),
        })
        const data = (await r.json().catch(() => ({}))) as { reply?: string; error?: string }
        if (r.ok && data.reply) reply = data.reply
        else if (r.status === 429 && data.error) reply = data.error
        else throw new Error(data.error ?? `HTTP ${r.status}`)
      } catch {
        setOffline(true)
        reply = offlineAnswer(q)
      }
    }
    setMsgs([...next, { role: 'assistant', content: reply }])
    setBusy(false)
  }

  if (!open)
    return (
      <button className="btn btn-primary chat-fab no-print" onClick={() => setOpen(true)} aria-label="Open assistant">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" /></svg>
        Ask Compass
      </button>
    )

  return (
    <div className="chat-panel no-print" role="dialog" aria-label="Compass assistant">
      <div className="chat-head">
        <div>
          <b>Compass</b>
          <div className="tiny muted">{offline ? 'Offline mode · quick answers' : 'AI assistant · educational answers'}</div>
        </div>
        <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close">✕</button>
      </div>
      <div className="chat-body" ref={body}>
        <div className="msg bot">
          Hi! I can explain accounts, fees, risk, GICs, or any of the {FUNDS.length} funds on this site. What would you like to know?
        </div>
        {msgs.length === 0 && (
          <div className="chips">
            {SUGGESTIONS.map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'bot'}`}>{m.role === 'user' ? m.content : render(m.content)}</div>
        ))}
        {busy && <div className="msg bot muted">Thinking…</div>}
      </div>
      <form className="chat-form" onSubmit={(e) => { e.preventDefault(); void send(input) }}>
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about TFSA, a fund, fees…" maxLength={800} aria-label="Your question" />
        <button className="btn btn-primary btn-sm" disabled={busy || !input.trim()}>Send</button>
      </form>
      <div className="tiny muted" style={{ padding: '0 12px 10px' }}>Educational information only – not personalized advice.</div>
    </div>
  )
}
