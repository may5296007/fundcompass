import { useEffect, useState } from 'react'

const VARS = [
  'series-1', 'series-2', 'series-3', 'series-neutral', 'grid', 'axis', 'pos', 'neg', 'muted', 'ink', 'ink-2', 'surface', 'accent',
  'risk-1', 'risk-2', 'risk-3', 'risk-4', 'risk-5',
] as const

export type Palette = Record<(typeof VARS)[number], string>

function read(): Palette {
  const cs = getComputedStyle(document.documentElement)
  const out = {} as Palette
  for (const v of VARS) out[v] = cs.getPropertyValue(`--${v}`).trim()
  return out
}

/** SVG presentation attributes can't use CSS variables, so charts read the resolved tokens. */
export function usePalette(): Palette {
  const [p, setP] = useState<Palette>(read)
  useEffect(() => {
    const update = () => setP(read())
    const mo = new MutationObserver(update)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', update)
    return () => {
      mo.disconnect()
      mq.removeEventListener('change', update)
    }
  }, [])
  return p
}

export type ThemeChoice = 'light' | 'dark' | 'system'

export function getStoredTheme(): ThemeChoice {
  try {
    const t = localStorage.getItem('theme')
    if (t === 'light' || t === 'dark') return t
  } catch {
    /* storage unavailable */
  }
  return 'system'
}

export function applyTheme(t: ThemeChoice) {
  if (t === 'system') document.documentElement.removeAttribute('data-theme')
  else document.documentElement.setAttribute('data-theme', t)
  try {
    if (t === 'system') localStorage.removeItem('theme')
    else localStorage.setItem('theme', t)
  } catch {
    /* storage unavailable */
  }
}

export function isDark() {
  const attr = document.documentElement.getAttribute('data-theme')
  if (attr) return attr === 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}
