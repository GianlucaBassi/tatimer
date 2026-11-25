import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, type TimerConfig } from './config'
import {
  createSession,
  deriveEvents,
  eventsAt,
  getView,
  nextSecondAt,
  reduce,
  type Phase,
  type TimerAction,
  type TimerState,
  type TimerView
} from './engine'

const cfg = (c: Partial<TimerConfig> = {}): TimerConfig => ({ ...DEFAULT_CONFIG, prepSec: 0, ...c })
const act = (s: TimerState, action: TimerAction, now: number) => reduce(s, action, now)
const at = (s: TimerState, now: number) => getView(s, now)

describe('start', () => {
  it('starts with the countdown when set', () => {
    const v = at(createSession(cfg({ prepSec: 10 }), 0), 0)
    expect(v.phase).toBe('prep')
    expect(v.seconds).toBe(10)
  })

  it('starts straight with the round without countdown', () => {
    const v = at(createSession(cfg({ workSec: 300 }), 0), 0)
    expect(v).toMatchObject({ phase: 'work', round: 1, seconds: 300, fraction: 1 })
  })

  it('counts up in stopwatch mode', () => {
    const s = createSession(cfg({ mode: 'stopwatch' }), 0)
    expect(at(s, 61_500)).toMatchObject({ phase: 'stopwatch', seconds: 61 })
    expect(at(s, 61_500).fraction).toBeCloseTo(1.5 / 60)
  })
})

describe('time flow', () => {
  it('rounds countdown seconds up', () => {
    const s = createSession(cfg({ workSec: 300 }), 0)
    expect(at(s, 500).seconds).toBe(300)
    expect(at(s, 1000).seconds).toBe(299)
    expect(at(s, 299_999).seconds).toBe(1)
  })

  it('moves from countdown to round without losing the overshoot', () => {
    const s = createSession(cfg({ prepSec: 10, workSec: 60 }), 0)
    const v = at(s, 11_500)
    expect(v).toMatchObject({ phase: 'work', round: 1 })
    expect(v.seconds).toBe(59)
  })

  it('gets ready again between a rest and the next round', () => {
    let s = createSession(cfg({ prepSec: 10, workSec: 60, restSec: 30, rounds: 2 }), 0)
    s = act(s, { type: 'tick' }, 70_000)
    expect(s).toMatchObject({ phase: 'rest', round: 1 })
    expect(at(s, 70_000).next).toEqual({ kind: 'prep' })
    s = act(s, { type: 'tick' }, 100_000)
    expect(s).toMatchObject({ phase: 'prep', round: 2 })
    expect(at(s, 100_000).next).toEqual({ kind: 'round', round: 2 })
    s = act(s, { type: 'tick' }, 110_000)
    expect(s).toMatchObject({ phase: 'work', round: 2, completedRounds: 1 })
  })

  it('runs a full session: round, rest, round, done', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 30, rounds: 2 }), 0)
    s = act(s, { type: 'tick' }, 60_000)
    expect(s).toMatchObject({ phase: 'rest', round: 1, completedRounds: 1 })
    s = act(s, { type: 'tick' }, 90_000)
    expect(s).toMatchObject({ phase: 'work', round: 2 })
    s = act(s, { type: 'tick' }, 150_000)
    expect(s).toMatchObject({ phase: 'done', completedRounds: 2, totalMs: 150_000 })
  })

  it('catches up several phases after a long time jump', () => {
    const s = createSession(cfg({ prepSec: 10, workSec: 60, restSec: 30, rounds: 3 }), 0)
    const v = at(s, 1_000_000)
    expect(v).toMatchObject({ phase: 'done', completedRounds: 3 })
  })

  it('without rest goes straight to the next round', () => {
    const s = createSession(cfg({ workSec: 60, restSec: 0, rounds: 3 }), 0)
    expect(at(s, 61_000)).toMatchObject({ phase: 'work', round: 2, seconds: 59 })
  })

  it('never ends with unlimited rounds', () => {
    const s = createSession(cfg({ workSec: 60, restSec: 30, rounds: 2, unlimitedRounds: true }), 0)
    const v = at(s, 90_000 * 50 + 10_000)
    expect(v).toMatchObject({ phase: 'work', round: 51, totalRounds: null })
  })

  it('excludes the countdown from the total time', () => {
    const s = createSession(cfg({ prepSec: 10, workSec: 60, rounds: 1 }), 0)
    expect(at(s, 100_000)).toMatchObject({ phase: 'done', totalMs: 60_000 })
  })
})

describe('pause', () => {
  it('freezes time and resumes where it was', () => {
    let s = createSession(cfg({ workSec: 60 }), 0)
    s = act(s, { type: 'togglePause' }, 10_000)
    expect(at(s, 500_000)).toMatchObject({ phase: 'work', paused: true, seconds: 50 })
    s = act(s, { type: 'togglePause' }, 500_000)
    expect(at(s, 505_000)).toMatchObject({ paused: false, seconds: 45 })
  })

  it('has no effect when the timer is idle', () => {
    let s = createSession(cfg({ workSec: 60, rounds: 1 }), 0)
    s = act(s, { type: 'tick' }, 60_000)
    expect(act(s, { type: 'togglePause' }, 61_000)).toEqual(s)
  })
})

describe('adjustments while running', () => {
  it('adds and removes time from the current phase', () => {
    let s = createSession(cfg({ workSec: 120 }), 0)
    s = act(s, { type: 'adjust', seconds: 30 }, 20_000)
    expect(at(s, 20_000).seconds).toBe(130)
    s = act(s, { type: 'adjust', seconds: -60 }, 20_000)
    expect(at(s, 20_000).seconds).toBe(70)
  })

  it('ring is relative to the configured length, so cutting time empties it', () => {
    let s = createSession(cfg({ workSec: 240 }), 0)
    s = act(s, { type: 'adjust', seconds: -180 }, 0)
    expect(at(s, 0).fraction).toBeCloseTo(0.25)
    s = act(s, { type: 'adjust', seconds: 300 }, 0)
    expect(at(s, 0).fraction).toBe(1)
  })

  it('cutting too much leaves one second, so the phase still ends with its sound', () => {
    let s = createSession(cfg({ workSec: 60 }), 0)
    s = act(s, { type: 'adjust', seconds: -60 }, 40_000)
    expect(at(s, 40_000)).toMatchObject({ phase: 'work', seconds: 1 })
  })

  it('does not change later rounds', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 0, rounds: 2 }), 0)
    s = act(s, { type: 'adjust', seconds: 60 }, 0)
    expect(at(s, 121_000)).toMatchObject({ phase: 'work', round: 2, seconds: 59 })
  })

  it('skips the rest and moves to the next round', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 60, rounds: 3 }), 0)
    s = act(s, { type: 'skip' }, 70_000)
    expect(at(s, 70_000)).toMatchObject({ phase: 'work', round: 2, seconds: 60 })
  })

  it('skipping while paused keeps the new phase paused', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 60, rounds: 3 }), 0)
    s = act(s, { type: 'togglePause' }, 10_000)
    s = act(s, { type: 'skip' }, 20_000)
    expect(at(s, 90_000)).toMatchObject({ phase: 'rest', paused: true, seconds: 60 })
  })

  it('restarts the current phase from the beginning', () => {
    let s = createSession(cfg({ workSec: 60 }), 0)
    s = act(s, { type: 'restartPhase' }, 45_000)
    expect(at(s, 45_000)).toMatchObject({ phase: 'work', round: 1, seconds: 60 })
  })

  it('a new rest length applies from the next rests', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 60, rounds: 3 }), 0)
    s = act(s, { type: 'tick' }, 61_000)
    s = act(s, { type: 'setRest', seconds: 30 }, 61_000)
    expect(at(s, 61_000)).toMatchObject({ phase: 'rest', seconds: 59, restSec: 30 })
    expect(at(s, 120_000 + 60_000 + 1000)).toMatchObject({ phase: 'rest', round: 2, seconds: 29 })
  })
})

describe('quick adjustments and unlimited rounds', () => {
  it('extends only the next rest, not the later ones', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 60, rounds: 3 }), 0)
    s = act(s, { type: 'adjustNextRest', seconds: 30 }, 10_000)
    expect(at(s, 10_000).next).toEqual({ kind: 'rest', seconds: 90 })
    expect(at(s, 61_000)).toMatchObject({ phase: 'rest', seconds: 89, nextRestSec: 60 })
    // the second rest is back to normal
    expect(at(s, 60_000 + 90_000 + 60_000 + 1000)).toMatchObject({
      phase: 'rest',
      round: 2,
      seconds: 59
    })
  })

  it('can add a rest even when none was planned', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 0, rounds: 3 }), 0)
    s = act(s, { type: 'adjustNextRest', seconds: 30 }, 0)
    expect(at(s, 61_000)).toMatchObject({ phase: 'rest', seconds: 29 })
  })

  it('never shortens rest below zero and ignores the last round', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 30, rounds: 2 }), 0)
    s = act(s, { type: 'adjustNextRest', seconds: -60 }, 0)
    expect(at(s, 61_000)).toMatchObject({ phase: 'work', round: 2 })
    s = act(s, { type: 'adjustNextRest', seconds: 30 }, 61_000)
    expect(s.nextRestBonusSec).toBe(0)
  })

  it('switches to unlimited rounds mid-session', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 0, rounds: 2 }), 0)
    s = act(s, { type: 'setUnlimited', unlimited: true }, 10_000)
    expect(at(s, 200_000)).toMatchObject({
      phase: 'work',
      round: 4,
      completedRounds: 3,
      totalRounds: null
    })
  })

  it('continues with unlimited rounds from the end, keeping the counter', () => {
    let s = createSession(cfg({ workSec: 60, restSec: 30, rounds: 1 }), 0)
    s = act(s, { type: 'tick' }, 60_000)
    expect(s.phase).toBe('done')
    s = act(s, { type: 'continueUnlimited' }, 70_000)
    expect(at(s, 70_000)).toMatchObject({ phase: 'rest', completedRounds: 1 })
    expect(at(s, 101_000)).toMatchObject({ phase: 'work', round: 2, totalRounds: null })
  })
})

describe('golden score', () => {
  const gara = cfg({ workSec: 240, rounds: 1, goldenScore: true })

  it("stops on time's up when the round ends", () => {
    const s = act(createSession(gara, 0), { type: 'tick' }, 240_000)
    expect(s).toMatchObject({ phase: 'timeUp', runningSince: null, completedRounds: 1 })
    expect(at(s, 900_000).phase).toBe('timeUp')
  })

  it('starts on request and counts up, one ring turn per minute', () => {
    let s = act(createSession(gara, 0), { type: 'tick' }, 240_000)
    s = act(s, { type: 'startGolden' }, 250_000)
    const v = at(s, 250_000 + 75_000)
    expect(v).toMatchObject({ phase: 'golden', seconds: 75 })
    expect(v.fraction).toBeCloseTo(0.25)
  })

  it('continue on the last round finishes the session', () => {
    let s = act(createSession(gara, 0), { type: 'tick' }, 240_000)
    s = act(s, { type: 'continue' }, 241_000)
    expect(s.phase).toBe('done')
  })

  it('can be started from the menu during a round', () => {
    let s = createSession(cfg({ workSec: 240, rounds: 1 }), 0)
    s = act(s, { type: 'startGolden' }, 100_000)
    expect(at(s, 110_000)).toMatchObject({ phase: 'golden', seconds: 10, completedRounds: 1 })
  })

  it('ending golden score finishes the session', () => {
    let s = act(createSession(gara, 0), { type: 'tick' }, 240_000)
    s = act(s, { type: 'startGolden' }, 240_000)
    s = act(s, { type: 'skip' }, 300_000)
    expect(s).toMatchObject({ phase: 'done', totalMs: 300_000 })
  })
})

describe('next phase', () => {
  it('announces rest, next round, last round and golden score', () => {
    const s = createSession(cfg({ workSec: 60, restSec: 30, rounds: 2 }), 0)
    expect(at(s, 0).next).toEqual({ kind: 'rest', seconds: 30 })
    expect(at(s, 70_000).next).toEqual({ kind: 'round', round: 2 })
    expect(at(s, 100_000).next).toEqual({ kind: 'lastRound' })
    expect(at(createSession(cfg({ goldenScore: true }), 0), 0).next).toEqual({ kind: 'golden' })
  })
})

const view = (phase: Phase, seconds: number, extra: Partial<TimerView> = {}): TimerView => ({
  mode: 'rounds',
  phase,
  round: 1,
  totalRounds: 5,
  configuredRounds: 5,
  paused: false,
  seconds,
  fraction: 1,
  next: null,
  completedRounds: 0,
  totalMs: 0,
  restSec: 60,
  nextRestSec: 60,
  canAdjust: true,
  canAdjustNextRest: true,
  ...extra
})

describe('sounds', () => {
  it('bell when starting straight from a round', () => {
    expect(deriveEvents(null, view('work', 300))).toEqual(['roundStart'])
  })

  it('beeps each of the last 10 seconds of get-ready, rounds and rests', () => {
    for (const phase of ['prep', 'work', 'rest'] as const) {
      expect(deriveEvents(view(phase, 11), view(phase, 10))).toEqual(['countdown'])
      expect(deriveEvents(view(phase, 2), view(phase, 1))).toEqual(['countdown'])
      expect(deriveEvents(view(phase, 12), view(phase, 11))).toEqual([])
    }
  })

  it('a get-ready of 10 seconds or less beeps from its first second', () => {
    expect(deriveEvents(null, view('prep', 10))).toEqual(['countdown'])
    expect(deriveEvents(null, view('prep', 15))).toEqual([])
  })

  it('no sound when adding time or while paused', () => {
    expect(deriveEvents(view('work', 5), view('work', 45))).toEqual([])
    expect(deriveEvents(view('work', 45), view('work', 30))).toEqual([])
    expect(deriveEvents(view('prep', 4), view('prep', 3, { paused: true }))).toEqual([])
  })

  it('gong at round end, bell at round start', () => {
    expect(deriveEvents(view('work', 1), view('rest', 60))).toEqual(['roundEnd'])
    expect(deriveEvents(view('rest', 1), view('work', 300, { round: 2 }))).toEqual(['roundStart'])
    expect(deriveEvents(view('prep', 1), view('work', 300))).toEqual(['roundStart'])
  })

  it('gong and bell between rounds without rest', () => {
    expect(deriveEvents(view('work', 1), view('work', 300, { round: 2 }))).toEqual([
      'roundEnd',
      'roundStart'
    ])
  })

  it('gong when time is up, bell when golden score starts', () => {
    expect(deriveEvents(view('work', 1), view('timeUp', 0))).toEqual(['roundEnd'])
    expect(deriveEvents(view('timeUp', 0), view('golden', 0))).toEqual(['roundStart'])
    expect(deriveEvents(view('golden', 90), view('done', 0))).toEqual(['roundEnd'])
  })
})

describe('sound timing', () => {
  it('finds the next instant the shown seconds change', () => {
    const s = createSession(cfg({ prepSec: 0, workSec: 60 }), 1000)
    expect(nextSecondAt(s, 1000)).toBe(2000)
    expect(nextSecondAt(s, 1999)).toBe(2000)
    expect(nextSecondAt(s, 2000)).toBe(3000)
    expect(nextSecondAt(s, 1300.25)).toBe(2000)
  })

  it('keeps the same instant across a pause', () => {
    let s = createSession(cfg({ workSec: 60 }), 0)
    s = act(s, { type: 'togglePause' }, 400)
    expect(nextSecondAt(s, 900)).toBeNull()
    s = act(s, { type: 'togglePause' }, 5000)
    expect(nextSecondAt(s, 5000)).toBe(5600)
  })

  it('counts up from the phase start', () => {
    const s = createSession(cfg({ mode: 'stopwatch' }), 250)
    expect(nextSecondAt(s, 250)).toBe(1250)
    expect(nextSecondAt(s, 3400)).toBe(4250)
  })

  it('tells the sounds of an upcoming instant', () => {
    const s = createSession(cfg({ workSec: 60, restSec: 10, rounds: 2 }), 0)
    expect(eventsAt(s, 30_000)).toEqual([])
    expect(eventsAt(s, 50_000)).toEqual(['countdown'])
    expect(eventsAt(s, 49_000)).toEqual([])
    expect(eventsAt(s, 60_000)).toEqual(['roundEnd'])
    expect(eventsAt(s, 61_000)).toEqual(['countdown'])
    expect(eventsAt(s, 70_000)).toEqual(['roundStart'])
  })
})
