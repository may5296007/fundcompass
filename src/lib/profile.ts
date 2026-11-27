import { FUNDS, fundByName, statsOf, type Fund } from './funds'

export type Dimension = 'tolerance' | 'capacity' | 'goal'

export interface Option {
  label: string
  sub?: string
  score: number
  value?: string
}

export interface Question {
  id: string
  dim: Dimension
  title: string
  help?: string
  options: Option[]
}

/**
 * A "know your client" questionnaire in the spirit of what a mutual fund dealing
 * representative completes: it measures risk *tolerance* (how much volatility you
 * are willing to live with) and risk *capacity* (how much loss you can afford),
 * then the lower of the two drives the recommendation.
 */
export const QUESTIONS: Question[] = [
  {
    id: 'goal',
    dim: 'goal',
    title: 'What is the main goal for this money?',
    options: [
      { label: 'Retirement', sub: 'Building long-term savings for later in life', score: 0, value: 'retirement' },
      { label: 'Buying my first home', sub: 'A down payment in the next few years', score: 0, value: 'home' },
      { label: 'My child’s education', sub: 'Saving for college or university', score: 0, value: 'education' },
      { label: 'Growing my wealth', sub: 'No specific deadline – I want my money to work', score: 0, value: 'wealth' },
      { label: 'Emergency fund / short-term', sub: 'Money I may need at any time', score: 0, value: 'short' },
    ],
  },
  {
    id: 'horizon',
    dim: 'capacity',
    title: 'When do you expect to need most of this money?',
    help: 'Your time horizon is the single most important factor: the longer you can wait, the more time you have to recover from market drops.',
    options: [
      { label: 'Within 1 year', score: 0, value: '0' },
      { label: '1 to 3 years', score: 1, value: '2' },
      { label: '3 to 5 years', score: 2, value: '4' },
      { label: '5 to 10 years', score: 3, value: '7' },
      { label: 'More than 10 years', score: 4, value: '15' },
    ],
  },
  {
    id: 'age',
    dim: 'capacity',
    title: 'How old are you?',
    options: [
      { label: 'Under 30', score: 4 },
      { label: '30 – 44', score: 3 },
      { label: '45 – 54', score: 2 },
      { label: '55 – 64', score: 1 },
      { label: '65 or older', score: 0 },
    ],
  },
  {
    id: 'income',
    dim: 'capacity',
    title: 'How stable is your income?',
    options: [
      { label: 'Very stable', sub: 'Permanent job, pension or multiple income sources', score: 3 },
      { label: 'Fairly stable', sub: 'Steady, but could change', score: 2 },
      { label: 'Variable', sub: 'Commission, seasonal or self-employed', score: 1 },
      { label: 'Uncertain or none right now', score: 0 },
    ],
  },
  {
    id: 'emergency',
    dim: 'capacity',
    title: 'Do you have an emergency fund outside of this investment?',
    help: 'A cushion of 3–6 months of expenses means a market drop won’t force you to sell at the worst time.',
    options: [
      { label: 'Yes, 3+ months of expenses', score: 2 },
      { label: 'Some, but less than 3 months', score: 1 },
      { label: 'No', score: 0 },
    ],
  },
  {
    id: 'share',
    dim: 'capacity',
    title: 'What share of your total savings is this investment?',
    options: [
      { label: 'Less than 25%', score: 2 },
      { label: '25% – 50%', score: 1 },
      { label: 'More than 50%', score: 0 },
    ],
  },
  {
    id: 'objective',
    dim: 'tolerance',
    title: 'Which statement best describes what you want from your investments?',
    options: [
      { label: 'Protect what I have', sub: 'Avoiding losses matters more than growth', score: 0 },
      { label: 'Regular income', sub: 'Steady payments with modest growth', score: 1 },
      { label: 'A balance of growth and safety', score: 2 },
      { label: 'Long-term growth', sub: 'I accept ups and downs for higher returns', score: 3 },
      { label: 'Maximum growth', sub: 'I want the highest possible long-term return', score: 4 },
    ],
  },
  {
    id: 'range',
    dim: 'tolerance',
    title: 'Which range of 1-year outcomes on $10,000 would you be most comfortable with?',
    help: 'Higher potential gains always come with larger potential losses – this is the risk–reward trade-off.',
    options: [
      { label: 'Between $9,900 and $10,400', sub: 'Worst year −1%, best year +4%', score: 0 },
      { label: 'Between $9,500 and $11,000', sub: 'Worst year −5%, best year +10%', score: 1 },
      { label: 'Between $9,000 and $11,600', sub: 'Worst year −10%, best year +16%', score: 2 },
      { label: 'Between $8,200 and $12,500', sub: 'Worst year −18%, best year +25%', score: 3 },
      { label: 'Between $7,200 and $13,500', sub: 'Worst year −28%, best year +35%', score: 4 },
    ],
  },
  {
    id: 'drop',
    dim: 'tolerance',
    title: 'Markets fall and your $50,000 investment drops to $40,000 in three months. What do you do?',
    options: [
      { label: 'Sell everything', sub: 'I can’t afford to lose more', score: 0 },
      { label: 'Sell some to limit losses', score: 1 },
      { label: 'Do nothing and wait', score: 2 },
      { label: 'Invest more – it’s on sale', score: 3 },
    ],
  },
  {
    id: 'knowledge',
    dim: 'tolerance',
    title: 'How would you rate your investment knowledge?',
    options: [
      { label: 'None', sub: 'I’m just getting started', score: 0 },
      { label: 'Basic', sub: 'I know the difference between stocks and bonds', score: 1 },
      { label: 'Good', sub: 'I follow markets and understand diversification', score: 2 },
      { label: 'Advanced', sub: 'I’ve invested through several market cycles', score: 3 },
    ],
  },
]

export interface Details {
  amount: number
  monthly: number
  childAge: number
  province: 'QC' | 'other'
  salary: 'low' | 'mid' | 'high'
  firstHome: boolean
  esg: boolean
  lowFees: boolean
  needIncome: boolean
}

export const DEFAULT_DETAILS: Details = {
  amount: 10000,
  monthly: 250,
  childAge: 3,
  province: 'QC',
  salary: 'mid',
  firstHome: true,
  esg: false,
  lowFees: true,
  needIncome: false,
}

export type Answers = Record<string, number> // question id -> option index

export interface ProfileDef {
  key: string
  level: number // 1..5
  name: string
  tagline: string
  portfolioLevel: string
  mix: { equity: number; fixed: number; cash: number }
  expReturn: number // long-run nominal assumption, %/yr
  vol: number // annualized volatility assumption, %
  maxRisk: number // highest fund risk rating allowed
}

export const PROFILES: ProfileDef[] = [
  {
    key: 'conservative', level: 1, name: 'Conservative', portfolioLevel: 'Income',
    tagline: 'Capital preservation first, with some income.',
    mix: { equity: 20, fixed: 70, cash: 10 }, expReturn: 3.5, vol: 4.5, maxRisk: 2,
  },
  {
    key: 'moderate', level: 2, name: 'Moderately conservative', portfolioLevel: 'Conservative',
    tagline: 'Mostly stable investments with a measured dose of growth.',
    mix: { equity: 40, fixed: 55, cash: 5 }, expReturn: 4.5, vol: 7, maxRisk: 2,
  },
  {
    key: 'balanced', level: 3, name: 'Balanced', portfolioLevel: 'Balanced',
    tagline: 'An even blend of growth and stability.',
    mix: { equity: 60, fixed: 38, cash: 2 }, expReturn: 5.5, vol: 9.5, maxRisk: 3,
  },
  {
    key: 'growth', level: 4, name: 'Growth', portfolioLevel: 'Growth',
    tagline: 'Long-term growth, comfortable with market swings.',
    mix: { equity: 80, fixed: 19, cash: 1 }, expReturn: 6.5, vol: 12, maxRisk: 4,
  },
  {
    key: 'aggressive', level: 5, name: 'Aggressive growth', portfolioLevel: 'Equity Growth',
    tagline: 'Maximum long-term growth; large swings are expected.',
    mix: { equity: 100, fixed: 0, cash: 0 }, expReturn: 7.5, vol: 15, maxRisk: 5,
  },
]

export interface Scores {
  tolerance: number // 0..1
  capacity: number // 0..1
  combined: number // 0..1
  profile: ProfileDef
  cappedBy: string | null
  goal: string
  horizonYears: number
}

function maxScore(dim: Dimension) {
  return QUESTIONS.filter((q) => q.dim === dim).reduce((a, q) => a + Math.max(...q.options.map((o) => o.score)), 0)
}

export function score(answers: Answers): Scores {
  const sum = (dim: Dimension) =>
    QUESTIONS.filter((q) => q.dim === dim).reduce((a, q) => a + (q.options[answers[q.id]]?.score ?? 0), 0)
  const tolerance = sum('tolerance') / maxScore('tolerance')
  const capacity = sum('capacity') / maxScore('capacity')
  // The lower of willingness and ability governs, nudged a little toward the other.
  const lo = Math.min(tolerance, capacity)
  const hi = Math.max(tolerance, capacity)
  const combined = lo + 0.15 * (hi - lo)
  let level = Math.min(5, Math.floor(combined * 5) + 1)

  const goal = QUESTIONS[0].options[answers.goal]?.value ?? 'wealth'
  const horizonYears = Number(QUESTIONS[1].options[answers.horizon]?.value ?? 7)
  let cappedBy: string | null = null
  const cap = (max: number, why: string) => {
    if (level > max) {
      level = max
      cappedBy = why
    }
  }
  if (horizonYears < 1 || goal === 'short') cap(1, 'You need this money within a year (or at any time), so it should not be exposed to stock-market swings.')
  else if (horizonYears <= 2) cap(2, 'With a 1–3 year horizon there isn’t enough time to recover from a bad year in the stock market.')
  else if (horizonYears <= 4) cap(3, 'A 3–5 year horizon limits how much stock-market risk is appropriate.')
  if (answers.emergency === 2 && level > 3) cap(3, 'Without an emergency fund you might be forced to sell during a downturn, so we limit the risk level.')

  return { tolerance, capacity, combined, profile: PROFILES[level - 1], cappedBy, goal, horizonYears }
}

// ---------------------------------------------------------------- accounts

export interface AccountRec {
  key: 'TFSA' | 'RRSP' | 'RESP' | 'FHSA' | 'NonReg'
  title: string
  why: string
}

export function accountPlan(s: Scores, d: Details): AccountRec[] {
  const out: AccountRec[] = []
  const tfsa: AccountRec = {
    key: 'TFSA',
    title: 'TFSA (CELI)',
    why: 'Growth and withdrawals are tax-free and you can take money out at any time – the most flexible account in Canada.',
  }
  if (s.goal === 'home' && d.firstHome) {
    out.push({
      key: 'FHSA',
      title: 'FHSA (CELIAPP)',
      why: 'As a first-time buyer you get the best of both worlds: contributions are tax-deductible like an RRSP and the withdrawal for your home is tax-free like a TFSA. Up to $8,000/year, $40,000 lifetime.',
    })
    out.push({ ...tfsa, why: 'Once your FHSA room is used, the TFSA is the next best place for your down payment savings.' })
  } else if (s.goal === 'education') {
    out.push({
      key: 'RESP',
      title: 'RESP (REEE)',
      why:
        'The government adds 20% to your contributions through the Canada Education Savings Grant (up to $500/year, $7,200 lifetime). Contributing $2,500 per year captures the full grant.' +
        (d.province === 'QC' ? ' As a Quebec resident you also receive the QESI: an extra 10% (up to $250/year, $3,600 lifetime).' : ''),
    })
  } else if (s.goal === 'retirement') {
    if (d.salary === 'low') {
      out.push({ ...tfsa, why: 'At your income level, the RRSP deduction is worth less today than the tax you may pay on withdrawals later. A TFSA keeps every dollar of growth tax-free.' })
      out.push({ key: 'RRSP', title: 'RRSP (REER)', why: 'Worth adding once your income (and tax bracket) rises – you can carry your unused room forward.' })
    } else {
      out.push({
        key: 'RRSP',
        title: 'RRSP (REER)',
        why: `Each contribution reduces your taxable income now${d.salary === 'high' ? ' – at a high tax bracket that refund is substantial' : ''}. Reinvesting the refund (into your TFSA, for example) supercharges the strategy.`,
      })
      out.push({ ...tfsa, why: 'Complements the RRSP: tax-free growth, and withdrawals in retirement won’t affect income-tested benefits like OAS.' })
    }
  } else if (s.goal === 'short') {
    out.push({ ...tfsa, why: 'Even safe savings should be sheltered: interest earned in a TFSA is tax-free and you can withdraw at any moment.' })
  } else {
    out.push(tfsa)
    out.push({ key: 'NonReg', title: 'Non-registered account', why: 'Once your registered accounts are maxed out. Canadian dividends and capital gains are taxed favourably here.' })
  }
  return out
}

// ---------------------------------------------------------------- funds

export interface Pick {
  fund: Fund
  role: 'core' | 'alternative' | 'complement' | 'safe'
  why: string
}

const FAMILY_PATTERNS: Record<string, (lvl: string) => string> = {
  etf: (l) => `BMO ${l} ETF Portfolio`,
  ascent: (l) => `BMO Ascent ${l} Portfolio`,
  selecttrust: (l) => `BMO SelectTrust ${l} Portfolio`,
  managed: (l) => `BMO Managed ${l} Portfolio`,
  sustainable: (l) => `BMO Sustainable ${l} Portfolio`,
}

const FAMILY_WHY: Record<string, string> = {
  etf: 'Built from low-cost index ETFs – among the lowest fees for a fully managed portfolio.',
  ascent: 'BMO’s premium managed solution, available because your investment meets the $75,000 minimum.',
  selecttrust: 'Actively managed mix of BMO funds and ETFs, adjusted by the manager as markets change.',
  managed: 'A strategic blend of BMO funds and ETFs with automatic rebalancing.',
  sustainable: 'Matches your preference for investments screened on environmental, social and governance (ESG) criteria.',
}

function fundScore(f: Fund, lowFees = false) {
  const s = statsOf(f)
  return (s.cagr5 ?? 0) - 0.35 * (s.vol ?? 10) - (lowFees ? 3 : 1.2) * (f.mer ?? 2)
}

export function targetEducationFund(childAge: number): Fund | undefined {
  const startYear = new Date().getFullYear() + Math.max(0, 18 - childAge)
  if (startYear <= new Date().getFullYear() + 1) return fundByName('BMO Target Education Income Portfolio')
  const years = [2030, 2035, 2040, 2045]
  const best = years.reduce((a, b) => (Math.abs(b - startYear) < Math.abs(a - startYear) ? b : a))
  return fundByName(`BMO Target Education ${best} Portfolio`)
}

export function recommend(s: Scores, d: Details): Pick[] {
  const p = s.profile
  const picks: Pick[] = []

  if (p.level === 1 && (s.horizonYears < 1 || s.goal === 'short')) {
    const mm = fundByName('BMO Money Market Fund')
    if (mm) picks.push({ fund: mm, role: 'safe', why: 'Aims to preserve your capital while earning short-term interest rates; you can redeem at any time. Pair it with a cashable GIC for the part you won’t touch for a few months.' })
    const ultra = fundByName('BMO Ultra Short-Term Bond ETF Fund')
    if (ultra) picks.push({ fund: ultra, role: 'alternative', why: 'Slightly higher yield than money market by holding bonds that mature very soon, with minimal price swings.' })
    return picks
  }

  if (s.goal === 'education') {
    const te = targetEducationFund(d.childAge)
    if (te) picks.push({ fund: te, role: 'core', why: `Its glide path is timed for a child who is ${d.childAge} today: it starts growth-oriented and becomes more conservative automatically as school approaches – you never have to rebalance.` })
  }

  // Core portfolio solutions
  let order = ['etf', 'selecttrust', 'managed']
  if (d.amount >= 75000) order.splice(1, 0, 'ascent')
  if (d.lowFees) order = ['etf', ...order.filter((f) => f !== 'etf')]
  else order = [...order.filter((f) => f !== 'etf'), 'etf']
  if (d.esg) order.unshift('sustainable')
  if (s.goal === 'retirement' && s.horizonYears <= 4) {
    const lvl = p.level <= 1 ? 'Income' : p.level === 2 ? 'Conservative' : 'Balanced'
    const r = fundByName(`BMO Retirement ${lvl} Portfolio`)
    if (r) picks.push({ fund: r, role: picks.length ? 'alternative' : 'core', why: 'Designed specifically for people approaching or in retirement – it emphasizes reliable income and capital protection.' })
  }
  for (const fam of order) {
    const f = fundByName(FAMILY_PATTERNS[fam](p.portfolioLevel))
    if (!f || f.minInitial > d.amount) continue
    if (picks.some((x) => x.fund.id === f.id)) continue
    picks.push({ fund: f, role: picks.length ? 'alternative' : 'core', why: FAMILY_WHY[fam] })
    if (picks.length >= 3) break
  }

  // Income seekers
  if (d.needIncome) {
    const income = FUNDS.filter(
      (f) =>
        (f.category === 'balanced' || f.category === 'fixed-income' || /Income|Dividend|Yield/.test(f.name)) &&
        f.risk <= p.maxRisk &&
        /Monthly/.test(f.distributions ?? '') &&
        statsOf(f).years >= 5 &&
        !/U\.S\. Dollar|USD/.test(f.name),
    ).sort((a, b) => fundScore(b) - fundScore(a))
    if (income[0]) picks.push({ fund: income[0], role: 'complement', why: 'Pays a monthly distribution, so you can use it as a regular income stream.' })
  }

  // Complements (satellites) for higher profiles
  if (p.level >= 3) {
    const slots: Fund['category'][] = ['canadian-equity', 'us-equity', 'global-equity']
    for (const cat of slots) {
      const best = FUNDS.filter(
        (f) =>
          f.category === cat &&
          f.risk <= Math.min(p.maxRisk, p.level >= 5 ? 4 : 3) &&
          statsOf(f).years >= 5 &&
          !/U\.S\. Dollar|USD/.test(f.name) &&
          (!d.esg || /Sustainable|Women|Climate|Fossil/.test(f.name) || cat !== 'global-equity'),
      ).sort((a, b) => fundScore(b, d.lowFees) - fundScore(a, d.lowFees))[0]
      if (best && !picks.some((x) => x.fund.id === best.id)) {
        const st = statsOf(best)
        picks.push({
          fund: best,
          role: 'complement',
          why: `Strong risk-adjusted track record in its category: ${st.cagr5?.toFixed(1)}%/yr over 5 years with an MER of ${best.mer?.toFixed(2)}%. Use it to tilt your portfolio${cat === 'canadian-equity' ? ' toward Canada' : cat === 'us-equity' ? ' toward U.S. companies' : ' internationally'}.`,
        })
      }
    }
  } else {
    const bonds = FUNDS.filter((f) => f.category === 'fixed-income' && f.risk <= 2 && statsOf(f).years >= 5 && !/U\.S\./.test(f.name))
      .sort((a, b) => fundScore(b) - fundScore(a))
      .slice(0, 1)
    for (const b of bonds)
      picks.push({ fund: b, role: 'complement', why: 'A core bond fund to add stability and interest income alongside your portfolio.' })
  }
  return picks
}

// ---------------------------------------------------------------- projection

function randn(rand: () => number) {
  let u = 0
  let v = 0
  while (u === 0) u = rand()
  while (v === 0) v = rand()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface ProjectionPoint {
  year: number
  p10: number
  p50: number
  p90: number
  contributed: number
}

/** Monte Carlo projection (annual steps, lognormal returns). */
export function project(p: ProfileDef, initial: number, monthly: number, years: number, paths = 2000): ProjectionPoint[] {
  const rand = mulberry32(42)
  const mu = Math.log(1 + p.expReturn / 100) - (p.vol / 100) ** 2 / 2
  const sigma = p.vol / 100
  const grid: number[][] = Array.from({ length: years + 1 }, () => [])
  for (let i = 0; i < paths; i++) {
    let v = initial
    grid[0].push(v)
    for (let y = 1; y <= years; y++) {
      const r = Math.exp(mu + sigma * randn(rand))
      v = v * r + monthly * 12 * Math.sqrt(r) // contributions spread through the year
      grid[y].push(v)
    }
  }
  return grid.map((vals, y) => {
    vals.sort((a, b) => a - b)
    const q = (pct: number) => vals[Math.floor(pct * (vals.length - 1))]
    return { year: y, p10: q(0.1), p50: q(0.5), p90: q(0.9), contributed: initial + monthly * 12 * y }
  })
}
