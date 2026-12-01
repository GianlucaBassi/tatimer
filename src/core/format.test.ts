import { describe, expect, it } from 'vitest'
import { createI18n, describeConfig, describePreset, formatDuration } from '../i18n'
import { DEFAULT_CONFIG } from './config'
import { clockOffset, formatClock, formatTimeOfDay } from './format'
import { DEFAULT_PRESETS, localize } from './presets'

const itT = createI18n('it').t
const enT = createI18n('en').t

describe('formatting', () => {
  it('formats the timer clock', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(245)).toBe('4:05')
    expect(formatClock(1800)).toBe('30:00')
    expect(formatClock(3723)).toBe('1:02:03')
  })

  it('formats durations in words', () => {
    expect(formatDuration(240, itT)).toBe('4 min')
    expect(formatDuration(30, itT)).toBe('30 s')
    expect(formatDuration(90, itT)).toBe('1 min 30 s')
  })

  it('computes the clock correction for a chosen time', () => {
    const now = new Date(2026, 11, 1, 9, 5, 42)
    const offset = clockOffset(now, 9, 20)
    expect(offset).toBe(15 * 60_000)
    expect(formatTimeOfDay(new Date(now.getTime() + offset))).toBe('09:20')
    expect(clockOffset(now, 9, 5)).toBe(0)
  })

  it('formats the time of day in 24 h', () => {
    expect(formatTimeOfDay(new Date(2026, 10, 20, 9, 5))).toBe('09:05')
  })

  it('describes the default presets (Italian)', () => {
    expect(DEFAULT_PRESETS.map((p) => describeConfig(p.config, itT).join(' · '))).toEqual([
      '5 round da 4 min · riposo 1 min 30 s',
      '5 round da 5 min · riposo 1 min 30 s',
      'round da 5 min · riposo 1 min 30 s · senza fine'
    ])
  })

  it('describes presets in English', () => {
    const [fourMinutes, , openMat] = DEFAULT_PRESETS
    expect(describeConfig(fourMinutes.config, enT)).toEqual([
      '5 rounds of 4 min',
      '1 min 30 s rest'
    ])
    expect(describeConfig({ ...DEFAULT_CONFIG, rounds: 1, goldenScore: true }, enT)).toEqual([
      '5 min, then golden score'
    ])
    expect(localize(openMat.name!, 'en', (k) => enT(k as never))).toBe('Open mat')
  })

  it('titles unnamed presets after their values', () => {
    const itLocalize = (text: Parameters<typeof localize>[0]) =>
      localize(text, 'it', (k) => itT(k as never))
    const [fourMinutes, , openMat] = DEFAULT_PRESETS
    expect(describePreset(fourMinutes, itT, itLocalize)).toEqual({
      title: '5 round da 4 min',
      subtitle: 'riposo 1 min 30 s'
    })
    expect(describePreset(openMat, itT, itLocalize)).toEqual({
      title: 'Open mat',
      subtitle: 'round da 5 min · riposo 1 min 30 s · senza fine'
    })
    expect(describePreset({ id: 'x', config: openMat.config }, itT, itLocalize)).toEqual({
      title: 'Round da 5 min',
      subtitle: 'riposo 1 min 30 s · senza fine'
    })
  })

  it('pluralizes in English', () => {
    expect(enT('done.summary', { count: 1, total: '4:00' })).toBe('1 round · 4:00 total')
    expect(enT('done.summary', { count: 3, total: '12:00' })).toBe('3 rounds · 12:00 total')
  })

  it('describes stopwatch, single round and rounds without rest', () => {
    const describeIt = (c: Partial<typeof DEFAULT_CONFIG>) =>
      describeConfig({ ...DEFAULT_CONFIG, ...c }, itT).join(' · ')
    expect(describeIt({ mode: 'stopwatch' })).toBe('conta in avanti, senza limite')
    expect(describeIt({ rounds: 1, workSec: 180 })).toBe('1 round da 3 min')
    expect(describeIt({ rounds: 3, restSec: 0 })).toBe('3 round da 5 min · senza riposo')
  })
})
