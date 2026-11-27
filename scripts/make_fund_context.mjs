// Builds a compact, model-friendly fund table for the AI assistant's system prompt.
// Run automatically before deploying functions (see firebase.json predeploy).
import { readFileSync, writeFileSync } from 'node:fs'

const funds = JSON.parse(readFileSync(new URL('../src/data/funds.json', import.meta.url), 'utf8'))
const RISK = ['', 'low', 'low-med', 'medium', 'med-high', 'high']

const cagr = (vals) => (Math.pow(vals.reduce((g, r) => g * (1 + r / 100), 1), 1 / vals.length) - 1) * 100
const pct = (v) => (v == null ? '-' : v.toFixed(1))

const lines = funds.map((f) => {
  const v = f.returns.map((r) => r.value)
  const c5 = v.length >= 5 ? cagr(v.slice(-5)) : null
  const c10 = v.length >= 10 ? cagr(v) : null
  const worst = v.length ? Math.min(...v) : null
  return [f.name, f.code, f.category, RISK[f.risk], f.mer ?? '-', pct(c5), pct(c10), pct(worst), f.minInitial, f.id].join(' | ')
})

const out =
  'name | code | category | risk | MER% | 5y %/yr | 10y %/yr | worst calendar year % | min initial $ | page id\n' + lines.join('\n') + '\n'
writeFileSync(new URL('../functions/fund-table.txt', import.meta.url), out)
console.log(`fund-table.txt: ${funds.length} funds, ${out.length} chars`)
