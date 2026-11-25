export type TimerMode = 'rounds' | 'stopwatch'

export interface TimerConfig {
  /** `rounds`: countdown rounds and rests. `stopwatch`: counts up. */
  mode: TimerMode
  workSec: number
  restSec: number
  rounds: number
  /** Unlimited rounds: `rounds` is ignored but kept. */
  unlimitedRounds: boolean
  prepSec: number
  /** Offers golden score when the round ends. */
  goldenScore: boolean
}

export type ConfigField = 'workSec' | 'restSec' | 'rounds' | 'prepSec'

export const LIMITS: Record<ConfigField, { min: number; max: number }> = {
  workSec: { min: 30, max: 30 * 60 },
  restSec: { min: 0, max: 10 * 60 },
  rounds: { min: 1, max: 30 },
  prepSec: { min: 0, max: 30 }
}

export const DEFAULT_CONFIG: TimerConfig = {
  mode: 'rounds',
  workSec: 5 * 60,
  restSec: 60,
  rounds: 5,
  unlimitedRounds: false,
  prepSec: 10,
  goldenScore: false
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

/** Steps a value within its limits. Changing rounds turns off unlimited rounds. */
export function adjustConfig(config: TimerConfig, field: ConfigField, delta: number): TimerConfig {
  const { min, max } = LIMITS[field]
  const next: TimerConfig = { ...config, [field]: clamp(config[field] + delta, min, max) }
  if (field === 'rounds') next.unlimitedRounds = false
  return next
}

/** Rebuilds a valid config from untrusted data (localStorage, brand.json). */
export function sanitizeConfig(raw: unknown, fallback: TimerConfig = DEFAULT_CONFIG): TimerConfig {
  const o = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const num = (key: ConfigField) => {
    const v = o[key]
    return typeof v === 'number' && Number.isFinite(v)
      ? clamp(Math.round(v), LIMITS[key].min, LIMITS[key].max)
      : fallback[key]
  }
  const bool = (key: 'unlimitedRounds' | 'goldenScore') =>
    typeof o[key] === 'boolean' ? (o[key] as boolean) : fallback[key]
  return {
    mode: o.mode === 'rounds' || o.mode === 'stopwatch' ? o.mode : fallback.mode,
    workSec: num('workSec'),
    restSec: num('restSec'),
    rounds: num('rounds'),
    unlimitedRounds: bool('unlimitedRounds'),
    prepSec: num('prepSec'),
    goldenScore: bool('goldenScore')
  }
}

/** Whether two configs run the same session: values the mode ignores do not count. */
export function sameSession(a: TimerConfig, b: TimerConfig): boolean {
  if (a.mode !== b.mode || a.prepSec !== b.prepSec) return false
  if (a.mode === 'stopwatch') return true
  return (
    a.workSec === b.workSec &&
    a.restSec === b.restSec &&
    a.goldenScore === b.goldenScore &&
    a.unlimitedRounds === b.unlimitedRounds &&
    (a.unlimitedRounds || a.rounds === b.rounds)
  )
}
