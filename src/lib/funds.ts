import raw from '../data/funds.json'

export type Category =
  | 'money-market'
  | 'fixed-income'
  | 'balanced'
  | 'portfolio'
  | 'canadian-equity'
  | 'us-equity'
  | 'global-equity'
  | 'sector'

export interface Fund {
  id: string
  name: string
  code: string
  category: Category
  risk: number // 1 (low) .. 5 (high), CSA standardized risk classification
  mer: number | null
  ter: number | null
  aum: string | null
  started: string | null
  objective: string | null
  distributions: string | null
  minimum: string
  minInitial: number
  avgReturn: number | null
  avgPeriod: string | null
  best3m: number | null
  worst3m: number | null
  returns: { year: number; value: number }[]
  holdings: { name: string; weight: number }[]
  mix: { label: string; weight: number }[]
  factsUrl: string
}

export interface FundStats {
  years: number
  avg: number | null
  vol: number | null
  cagr5: number | null
  cagrAll: number | null
  worstYear: { year: number; value: number } | null
  bestYear: { year: number; value: number } | null
  negYears: number
  last: { year: number; value: number } | null
}

export const FUNDS = raw as Fund[]
export const DATA_AS_OF = 'Fund Facts dated May 26, 2026 (returns to Dec 31, 2025)'

export const RISK_LABELS = ['', 'Low', 'Low to medium', 'Medium', 'Medium to high', 'High']

export const CATEGORIES: Record<Category, { label: string; short: string; blurb: string }> = {
  'money-market': {
    label: 'Money market',
    short: 'Money market',
    blurb: 'Very short-term, high-quality debt such as treasury bills. Aims to preserve capital and pay a little interest.',
  },
  'fixed-income': {
    label: 'Fixed income (bonds)',
    short: 'Bonds',
    blurb: 'Lends money to governments and companies in exchange for interest. Steadier than stocks; sensitive to interest-rate changes.',
  },
  balanced: {
    label: 'Balanced & income',
    short: 'Balanced',
    blurb: 'A single fund holding both stocks and bonds, often designed to pay regular income.',
  },
  portfolio: {
    label: 'Managed portfolios',
    short: 'Portfolios',
    blurb: 'A “fund of funds”: one purchase gives you a complete, diversified, automatically rebalanced portfolio.',
  },
  'canadian-equity': {
    label: 'Canadian equity',
    short: 'Canadian stocks',
    blurb: 'Shares of Canadian companies – heavy in banks, energy and materials.',
  },
  'us-equity': {
    label: 'U.S. equity',
    short: 'U.S. stocks',
    blurb: 'Shares of American companies, including the large tech firms that dominate world markets.',
  },
  'global-equity': {
    label: 'Global & international equity',
    short: 'Global stocks',
    blurb: 'Shares of companies around the world (or outside North America) for geographic diversification.',
  },
  sector: {
    label: 'Sector & specialty',
    short: 'Specialty',
    blurb: 'Concentrated bets on one industry or theme (banks, energy, gold, health care, real estate…). Higher risk, best as a small “satellite” holding.',
  },
}

function mean(xs: number[]) {
  return xs.reduce((a, b) => a + b, 0) / xs.length
}

export function cagr(values: number[]): number {
  const growth = values.reduce((g, r) => g * (1 + r / 100), 1)
  return (Math.pow(growth, 1 / values.length) - 1) * 100
}

const statsCache = new Map<string, FundStats>()

export function statsOf(f: Fund): FundStats {
  const hit = statsCache.get(f.id)
  if (hit) return hit
  const r = f.returns
  const vals = r.map((x) => x.value)
  const s: FundStats = {
    years: r.length,
    avg: vals.length ? mean(vals) : null,
    vol: vals.length >= 3 ? Math.sqrt(vals.reduce((a, v) => a + (v - mean(vals)) ** 2, 0) / (vals.length - 1)) : null,
    cagr5: vals.length >= 5 ? cagr(vals.slice(-5)) : null,
    cagrAll: vals.length ? cagr(vals) : null,
    worstYear: r.length ? r.reduce((a, b) => (b.value < a.value ? b : a)) : null,
    bestYear: r.length ? r.reduce((a, b) => (b.value > a.value ? b : a)) : null,
    negYears: vals.filter((v) => v < 0).length,
    last: r.length ? r[r.length - 1] : null,
  }
  statsCache.set(f.id, s)
  return s
}

/** Value of $start invested at the beginning of the first reported year. */
export function growthSeries(f: Fund, start = 10000) {
  if (!f.returns.length) return []
  const out = [{ year: f.returns[0].year - 1, value: start }]
  let v = start
  for (const r of f.returns) {
    v *= 1 + r.value / 100
    out.push({ year: r.year, value: Math.round(v) })
  }
  return out
}

export function fundById(id: string) {
  return FUNDS.find((f) => f.id === id)
}

export function fundByName(name: string) {
  return FUNDS.find((f) => f.name === name)
}

export const fmtPct = (v: number | null | undefined, digits = 1, sign = false) =>
  v == null ? '—' : `${sign && v > 0 ? '+' : ''}${v.toFixed(digits)}%`

export const fmtMoney = (v: number) =>
  v.toLocaleString('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 })

/** Plain-language explanation, written from the fund's own data. */
export function explain(f: Fund): string {
  const s = statsOf(f)
  const n = f.name
  const parts: string[] = []

  if (f.category === 'portfolio') {
    const eq = equityShare(f)
    if (/Target Education/.test(n)) {
      const yr = n.match(/20\d\d/)?.[0]
      parts.push(
        yr
          ? `A “glide path” portfolio for a child expected to start post-secondary school around ${yr}. It holds more stocks while the child is young and shifts automatically toward bonds as ${yr} approaches – ideal inside an RESP.`
          : `The final, most conservative stage of the Target Education series – built for students already drawing on their RESP.`,
      )
    } else if (/Retirement/.test(n)) {
      parts.push(`Built for people who are retired or close to it: it focuses on steady income and protecting what you have saved, while keeping some growth to keep pace with inflation.`)
    } else {
      const family = /Ascent/.test(n)
        ? 'Ascent portfolios are BMO’s premium managed solution (minimum $75,000), mixing actively managed funds and ETFs.'
        : /ETF Portfolio/.test(n)
          ? 'ETF Portfolios are built from low-cost index ETFs, which keeps fees among the lowest of BMO’s managed solutions.'
          : /SelectTrust/.test(n)
            ? 'SelectTrust portfolios combine BMO mutual funds and ETFs, with active asset-allocation decisions by the manager.'
            : /Sustainable/.test(n)
              ? 'Sustainable portfolios apply environmental, social and governance (ESG) criteria to the investments they choose.'
              : /Managed/.test(n)
                ? 'Managed Portfolios use a strategic mix of BMO funds and ETFs with automatic rebalancing.'
                : 'A one-decision portfolio that the manager keeps diversified and rebalanced for you.'
      parts.push(`A complete portfolio in a single fund. ${family}`)
    }
    if (eq != null) parts.push(`Right now roughly ${Math.round(eq)}% is in stocks and the rest mostly in bonds and cash.`)
  } else {
    parts.push(CATEGORIES[f.category].blurb)
    const top = f.mix.slice(0, 2).map((m) => `${m.label.toLowerCase()} (${m.weight.toFixed(0)}%)`)
    if (top.length) parts.push(`Its biggest exposures are ${top.join(' and ')}.`)
  }

  if (/Covered Call|Premium Yield/.test(n))
    parts.push('It sells “covered call” options on its stocks: this generates extra monthly cash flow, but caps some of the upside in strong markets.')
  if (/ETF Fund|Index|Equity ETF/.test(n) && f.category !== 'portfolio')
    parts.push('It mostly holds index ETFs, so its fees are lower than a traditional actively managed fund.')
  if (/U\.S\. Dollar|USD/.test(n)) parts.push('It is priced in U.S. dollars – useful if you already hold or will spend USD.')
  if (/Low Volatility/.test(n)) parts.push('It deliberately picks stocks that move less than the market, so drops tend to be smaller (and so do rallies).')

  if (s.years >= 5 && s.worstYear && s.bestYear) {
    parts.push(
      `Over the last ${s.years} calendar years its best year was ${fmtPct(s.bestYear.value, 1, true)} (${s.bestYear.year}) and its worst ${fmtPct(s.worstYear.value, 1, true)} (${s.worstYear.year}); it lost money in ${s.negYears} of ${s.years} years.`,
    )
  }
  parts.push(`BMO rates its risk as ${RISK_LABELS[f.risk].toLowerCase()}.`)
  return parts.join(' ')
}

const EQUITY_RE = /equit|stock|share|dividend|reit|real estate|infrastructure|^(canada|united states|japan|china|europe)/i
const NON_EQUITY_RE = /bond|fixed|money market|cash|debenture|mortgage|preferred|alternative|gold|bullion|commodit|other|structured/i

export function equityShare(f: Fund): number | null {
  if (!f.mix.length) return null
  let eq = 0
  for (const m of f.mix) if (EQUITY_RE.test(m.label) && !NON_EQUITY_RE.test(m.label)) eq += m.weight
  return eq
}
