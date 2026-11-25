import { describe, expect, it } from 'vitest'
import { adjustConfig, DEFAULT_CONFIG, sameSession, sanitizeConfig } from './config'
import { parsePresets, withOverrides } from './presets'

describe('config', () => {
  it('stays within limits', () => {
    expect(adjustConfig({ ...DEFAULT_CONFIG, workSec: 30 }, 'workSec', -30).workSec).toBe(30)
    expect(adjustConfig({ ...DEFAULT_CONFIG, restSec: 0 }, 'restSec', -60).restSec).toBe(0)
    expect(adjustConfig({ ...DEFAULT_CONFIG, rounds: 30 }, 'rounds', 1).rounds).toBe(30)
    expect(adjustConfig({ ...DEFAULT_CONFIG, prepSec: 30 }, 'prepSec', 5).prepSec).toBe(30)
  })

  it('changing rounds turns off unlimited rounds', () => {
    const c = adjustConfig({ ...DEFAULT_CONFIG, rounds: 4, unlimitedRounds: true }, 'rounds', 1)
    expect(c).toMatchObject({ rounds: 5, unlimitedRounds: false })
  })

  it('sanitizes invalid data', () => {
    expect(sanitizeConfig(null)).toEqual(DEFAULT_CONFIG)
    expect(
      sanitizeConfig({ workSec: 99999, restSec: 'x', mode: 'boh', rounds: 2.6 })
    ).toMatchObject({
      workSec: 1800,
      restSec: DEFAULT_CONFIG.restSec,
      mode: 'rounds',
      rounds: 3
    })
  })
})

describe('same session', () => {
  it('compares the values that matter', () => {
    expect(sameSession(DEFAULT_CONFIG, { ...DEFAULT_CONFIG })).toBe(true)
    expect(sameSession(DEFAULT_CONFIG, { ...DEFAULT_CONFIG, restSec: 90 })).toBe(false)
    expect(sameSession(DEFAULT_CONFIG, { ...DEFAULT_CONFIG, prepSec: 5 })).toBe(false)
  })

  it('ignores what the mode does not use', () => {
    const unlimited = { ...DEFAULT_CONFIG, unlimitedRounds: true }
    expect(sameSession(unlimited, { ...unlimited, rounds: 9 })).toBe(true)
    const stopwatch = { ...DEFAULT_CONFIG, mode: 'stopwatch' as const }
    expect(sameSession(stopwatch, { ...stopwatch, workSec: 60, rounds: 2 })).toBe(true)
  })
})

describe('brand presets', () => {
  it('ignores a missing or empty field', () => {
    expect(parsePresets(undefined)).toBeNull()
    expect(parsePresets([null, 'x'])).toBeNull()
  })

  it('reads presets, filling in missing values', () => {
    const presets = parsePresets([
      { id: 'sparring', name: 'Sparring', config: { workSec: 300, rounds: 3 } },
      { config: { workSec: 120 } }
    ])
    expect(presets?.[0]).toMatchObject({ id: 'sparring', name: 'Sparring' })
    expect(presets?.[0].config).toEqual({ ...DEFAULT_CONFIG, workSec: 300, rounds: 3 })
    expect(presets?.[1]).toMatchObject({ id: 'preset-1', name: undefined })
  })

  it('applies saved preset versions, dropping their names', () => {
    const presets = parsePresets([
      { id: 'a', name: 'A', config: {} },
      { id: 'b', name: 'B', config: {} }
    ])!
    const saved = { ...DEFAULT_CONFIG, workSec: 120 }
    const [a, b] = withOverrides(presets, { a: saved })
    expect(a).toEqual({ id: 'a', config: saved })
    expect(b.name).toBe('B')
  })
})
