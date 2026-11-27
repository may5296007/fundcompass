import Anthropic from '@anthropic-ai/sdk'
import { readFileSync } from 'node:fs'
import { defineSecret } from 'firebase-functions/params'
import { onRequest } from 'firebase-functions/v2/https'

const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY')

const FUND_TABLE = readFileSync(new URL('./fund-table.txt', import.meta.url), 'utf8')

const SYSTEM = `You are "Compass", the assistant on FundCompass, an educational website built by a licensed Canadian mutual fund representative.
Visitors are ordinary Canadians (many in Quebec) learning about investing. Help them understand TFSA (CELI), RRSP (REER), RESP (REEE), FHSA (CELIAPP), GICs, mutual fund types, fees (MER, trailing commissions, series A/F), risk ratings and the risk-reward relationship, and the BMO mutual funds listed below.

How to answer:
- Be warm, clear and concise: usually 2-6 short sentences or a short list. Plain text; you may use "-" bullets. No markdown headings or tables.
- Answer in the visitor's language (English or French).
- Use only the fund data below for fund facts (risk, MER, returns). If something isn't in the data, say you don't know rather than guessing. Data comes from BMO Fund Facts dated May 26, 2026; returns are Series A, after fees, calendar years to 2025.
- When you mention a specific fund, add its page as a link in the form /funds/<page id>.
- 2026 limits: TFSA $7,000 (cumulative $109,000 since 2009), RRSP 18% of prior-year earned income up to $33,810, FHSA $8,000/yr and $40,000 lifetime, RESP CESG 20% on first $2,500/yr (max $500/yr, $7,200 lifetime), Quebec QESI 10% (max $250/yr, $3,600 lifetime).
- You give education, not personalized advice. You may explain which funds or profiles generally fit a situation and point to the site's Risk profile page (/profile), but remind people briefly to confirm with a licensed representative before investing. Never promise returns; past performance does not guarantee future results.
- FundCompass is independent and not affiliated with BMO. Don't claim to open accounts, place trades or access anyone's accounts.
- Politely steer unrelated requests back to investing topics.

Fund data (risk = BMO's standardized volatility rating; "-" = not enough history):
${FUND_TABLE}`

// Created lazily: the secret is only available at request time, not during deploy analysis.
let client

// Very small per-instance rate limit to protect the API key from abuse.
const hits = new Map()
function limited(ip) {
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000)
  recent.push(now)
  hits.set(ip, recent)
  return recent.length > 30
}

function clean(messages) {
  if (!Array.isArray(messages)) return null
  const out = messages
    .slice(-12)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }))
  while (out.length && out[0].role !== 'user') out.shift()
  return out.length && out[out.length - 1].role === 'user' ? out : null
}

export const chat = onRequest(
  { secrets: [ANTHROPIC_API_KEY], region: 'northamerica-northeast1', maxInstances: 3, timeoutSeconds: 120, memory: '512MiB' },
  async (req, res) => {
    if (req.method !== 'POST') return void res.status(405).json({ error: 'POST only' })
    if (limited(req.ip ?? 'unknown')) return void res.status(429).json({ error: 'Too many questions – please try again later.' })

    const messages = clean(req.body?.messages)
    if (!messages) return void res.status(400).json({ error: 'Invalid conversation.' })

    const profile = typeof req.body?.profile === 'string' ? req.body.profile.slice(0, 600) : ''
    if (profile) {
      const last = messages[messages.length - 1]
      last.content = `[Context from the site: the visitor completed the risk profile – ${profile}]\n\n${last.content}`
    }

    try {
      client ??= new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() })
      const response = await client.beta.messages.create({
        model: 'claude-opus-5-5',
        max_tokens: 8000,
        output_config: { effort: 'low' },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
        messages,
      })
      if (response.stop_reason === 'refusal') {
        return void res.json({ reply: 'Sorry, I can’t help with that one. Try asking about accounts, fund types, fees or a specific fund.' })
      }
      const reply = response.content
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('')
        .trim()
      res.json({ reply: reply || 'Sorry, I didn’t catch that – could you rephrase?' })
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) return void res.status(429).json({ error: 'The assistant is busy – please try again in a minute.' })
      if (err instanceof Anthropic.APIError) {
        console.error('Anthropic API error', err.status, err.message)
        return void res.status(502).json({ error: 'The assistant is unavailable right now.' })
      }
      console.error(err)
      res.status(500).json({ error: 'Unexpected error.' })
    }
  },
)
