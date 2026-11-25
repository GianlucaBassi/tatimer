import { clamp, LIMITS, type TimerConfig } from './config'

/**
 * Pure timer engine. Time always comes from the caller (`now`, monotonic ms like
 * performance.now()) and elapsed time is derived from timestamps, so it never drifts.
 */

export type Phase =
  | 'prep' // get-ready countdown
  | 'work'
  | 'rest'
  | 'timeUp' // round over, waiting for golden score or continue
  | 'golden' // counts up
  | 'stopwatch' // counts up
  | 'done'

export interface TimerState {
  config: TimerConfig
  phase: Phase
  round: number
  durationMs: number
  /** Elapsed time up to the last pause. */
  elapsedMs: number
  /** Null when paused or when the phase does not run. */
  runningSince: number | null
  paused: boolean
  completedRounds: number
  /** Training time of finished phases, get-ready excluded. */
  totalMs: number
  /** One-off extra seconds for the next rest only; can be negative. */
  nextRestBonusSec: number
}

export type TimerAction =
  | { type: 'tick' }
  | { type: 'togglePause' }
  | { type: 'adjust'; seconds: number }
  | { type: 'adjustNextRest'; seconds: number }
  | { type: 'skip' }
  | { type: 'restartPhase' }
  | { type: 'setRest'; seconds: number }
  | { type: 'setUnlimited'; unlimited: boolean }
  | { type: 'startGolden' }
  | { type: 'continue' }
  | { type: 'continueUnlimited' }

export const isCountdown = (p: Phase) => p === 'prep' || p === 'work' || p === 'rest'
export const isCountUp = (p: Phase) => p === 'golden' || p === 'stopwatch'
const isRunning = (p: Phase) => isCountdown(p) || isCountUp(p)
const isLastRound = (s: TimerState) => !s.config.unlimitedRounds && s.round >= s.config.rounds

function elapsedMs(s: TimerState, now: number): number {
  return s.elapsedMs + (s.runningSince === null ? 0 : Math.max(0, now - s.runningSince))
}

function configuredMs(config: TimerConfig, phase: Phase): number {
  if (phase === 'prep') return config.prepSec * 1000
  if (phase === 'work') return config.workSec * 1000
  if (phase === 'rest') return config.restSec * 1000
  return 0
}

const nextRestMs = (s: TimerState) => Math.max(0, (s.config.restSec + s.nextRestBonusSec) * 1000)

function enter(s: TimerState, phase: Phase, round: number, at: number): TimerState {
  const paused = isRunning(phase) && s.paused
  const isRest = phase === 'rest'
  return {
    ...s,
    phase,
    round,
    durationMs: isRest ? nextRestMs(s) : configuredMs(s.config, phase),
    elapsedMs: 0,
    runningSince: isRunning(phase) && !paused ? at : null,
    paused,
    nextRestBonusSec: isRest ? 0 : s.nextRestBonusSec
  }
}

function afterRound(s: TimerState, at: number): TimerState {
  if (isLastRound(s)) return enter(s, 'done', s.round, at)
  if (nextRestMs(s) > 0) return enter(s, 'rest', s.round, at)
  return enter({ ...s, nextRestBonusSec: 0 }, 'work', s.round + 1, at)
}

/** Closes the current phase at `at` and moves to the next one. */
function advance(state: TimerState, at: number): TimerState {
  const s =
    state.phase === 'prep' ? state : { ...state, totalMs: state.totalMs + elapsedMs(state, at) }
  switch (s.phase) {
    case 'prep':
      return enter(s, s.config.mode === 'stopwatch' ? 'stopwatch' : 'work', s.round, at)
    case 'work': {
      const ended = { ...s, completedRounds: s.completedRounds + 1 }
      return ended.config.goldenScore
        ? enter(ended, 'timeUp', ended.round, at)
        : afterRound(ended, at)
    }
    case 'rest':
      // Get-ready also comes between a rest and the next round.
      return enter(s, s.config.prepSec > 0 ? 'prep' : 'work', s.round + 1, at)
    case 'timeUp':
      return afterRound(s, at)
    case 'golden':
    case 'stopwatch':
      return enter(s, 'done', s.round, at)
    default:
      return s
  }
}

/** Walks through every phase that expired before `now`. */
function catchUp(state: TimerState, now: number): TimerState {
  let s = state
  while (isCountdown(s.phase) && s.runningSince !== null && elapsedMs(s, now) >= s.durationMs) {
    s = advance(s, s.runningSince + s.durationMs - s.elapsedMs)
  }
  return s
}

export function createSession(config: TimerConfig, now: number): TimerState {
  const s: TimerState = {
    config,
    phase: 'prep',
    round: 1,
    durationMs: 0,
    elapsedMs: 0,
    runningSince: null,
    paused: false,
    completedRounds: 0,
    totalMs: 0,
    nextRestBonusSec: 0
  }
  if (config.prepSec > 0) return enter(s, 'prep', 1, now)
  return enter(s, config.mode === 'stopwatch' ? 'stopwatch' : 'work', 1, now)
}

const canAdjustNextRest = (s: TimerState) =>
  s.config.mode === 'rounds' && (s.phase === 'prep' || s.phase === 'work') && !isLastRound(s)

export function reduce(state: TimerState, action: TimerAction, now: number): TimerState {
  const s = catchUp(state, now)
  switch (action.type) {
    case 'tick':
      return s
    case 'togglePause':
      if (!isRunning(s.phase)) return s
      return s.paused
        ? { ...s, paused: false, runningSince: now }
        : { ...s, paused: true, elapsedMs: elapsedMs(s, now), runningSince: null }
    case 'adjust': {
      if (!isCountdown(s.phase)) return s
      const elapsed = elapsedMs(s, now)
      const remaining = s.durationMs - elapsed
      // At least 1 s is left, so the phase still ends with its sound.
      const next = clamp(
        remaining + action.seconds * 1000,
        Math.min(remaining, 1000),
        LIMITS.workSec.max * 1000
      )
      return { ...s, durationMs: elapsed + next }
    }
    case 'adjustNextRest': {
      if (!canAdjustNextRest(s)) return s
      const { restSec } = s.config
      const bonus = clamp(
        s.nextRestBonusSec + action.seconds,
        -restSec,
        LIMITS.restSec.max - restSec
      )
      return { ...s, nextRestBonusSec: bonus }
    }
    case 'skip':
      return isRunning(s.phase) || s.phase === 'timeUp' ? advance(s, now) : s
    case 'restartPhase':
      if (!isRunning(s.phase)) return s
      return {
        ...s,
        durationMs: configuredMs(s.config, s.phase),
        elapsedMs: 0,
        runningSince: s.paused ? null : now
      }
    case 'setRest': {
      const restSec = clamp(action.seconds, LIMITS.restSec.min, LIMITS.restSec.max)
      return { ...s, config: { ...s.config, restSec } }
    }
    case 'setUnlimited':
      return { ...s, config: { ...s.config, unlimitedRounds: action.unlimited } }
    case 'startGolden':
      if (s.phase === 'timeUp') return enter({ ...s, paused: false }, 'golden', s.round, now)
      if (s.phase !== 'work') return s
      return enter(
        {
          ...s,
          paused: false,
          completedRounds: s.completedRounds + 1,
          totalMs: s.totalMs + elapsedMs(s, now)
        },
        'golden',
        s.round,
        now
      )
    case 'continue':
      return s.phase === 'timeUp' ? advance(s, now) : s
    case 'continueUnlimited':
      if (s.phase !== 'done' || s.config.mode !== 'rounds') return s
      return afterRound({ ...s, config: { ...s.config, unlimitedRounds: true } }, now)
    default:
      return s
  }
}

export type NextUp =
  | { kind: 'round'; round: number }
  | { kind: 'prep' }
  | { kind: 'rest'; seconds: number }
  | { kind: 'golden' }
  | { kind: 'lastRound' }
  | null

/** Everything the UI needs to render the timer at a given instant. */
export interface TimerView {
  mode: TimerConfig['mode']
  phase: Phase
  round: number
  /** Null with unlimited rounds. */
  totalRounds: number | null
  configuredRounds: number
  paused: boolean
  /** Rounded up when counting down, down when counting up. */
  seconds: number
  /** Ring fill from 0 to 1; counting up, one full turn per minute. */
  fraction: number
  next: NextUp
  completedRounds: number
  totalMs: number
  restSec: number
  /** Length of the upcoming rest, one-off adjustments included. */
  nextRestSec: number
  canAdjust: boolean
  canAdjustNextRest: boolean
}

function nextUp(s: TimerState): NextUp {
  switch (s.phase) {
    case 'prep':
      return s.config.mode === 'stopwatch' ? null : { kind: 'round', round: s.round }
    case 'work':
      if (s.config.goldenScore) return { kind: 'golden' }
      if (isLastRound(s)) return { kind: 'lastRound' }
      return nextRestMs(s) > 0
        ? { kind: 'rest', seconds: nextRestMs(s) / 1000 }
        : { kind: 'round', round: s.round + 1 }
    case 'rest':
      return s.config.prepSec > 0 ? { kind: 'prep' } : { kind: 'round', round: s.round + 1 }
    default:
      return null
  }
}

export function getView(state: TimerState, now: number): TimerView {
  const s = catchUp(state, now)
  const elapsed = elapsedMs(s, now)
  let seconds = 0
  let fraction = 0
  if (isCountdown(s.phase)) {
    const remaining = Math.max(0, s.durationMs - elapsed)
    seconds = Math.ceil(remaining / 1000)
    // Measured against the configured length, so cutting time empties the ring too.
    const reference = Math.max(s.durationMs, configuredMs(s.config, s.phase))
    fraction = reference > 0 ? remaining / reference : 0
  } else if (isCountUp(s.phase)) {
    seconds = Math.floor(elapsed / 1000)
    fraction = (elapsed % 60_000) / 60_000
  }
  return {
    mode: s.config.mode,
    phase: s.phase,
    round: s.round,
    totalRounds: s.config.unlimitedRounds ? null : s.config.rounds,
    configuredRounds: s.config.rounds,
    paused: s.paused,
    seconds,
    fraction,
    next: nextUp(s),
    completedRounds: s.completedRounds,
    totalMs: s.totalMs + (isRunning(s.phase) && s.phase !== 'prep' ? elapsed : 0),
    restSec: s.config.restSec,
    nextRestSec: nextRestMs(s) / 1000,
    canAdjust: isCountdown(s.phase),
    canAdjustNextRest: canAdjustNextRest(s)
  }
}

/**
 * When the shown seconds change next (a phase end is one of those instants), or null when
 * time is not running. Derived from the phase start, so every tick gets the same instant.
 */
export function nextSecondAt(state: TimerState, now: number): number | null {
  const s = catchUp(state, now)
  if (s.runningSince === null) return null
  const start = s.runningSince - s.elapsedMs
  if (isCountdown(s.phase)) {
    const end = start + s.durationMs
    return end - (Math.ceil((end - now) / 1000) - 1) * 1000
  }
  return isCountUp(s.phase) ? start + (Math.floor((now - start) / 1000) + 1) * 1000 : null
}

/** The sounds that belong to instant `at`: what changes across it. */
export const eventsAt = (state: TimerState, at: number) =>
  deriveEvents(getView(state, at - 1), getView(state, at + 1))

/** Get-ready, rounds and rests beep on each of their last seconds. */
export const COUNTDOWN_SEC = 10

const inCountdown = (v: TimerView) =>
  isCountdown(v.phase) && v.seconds >= 1 && v.seconds <= COUNTDOWN_SEC

export type SoundEvent =
  | 'roundStart' // bell
  | 'roundEnd' // gong
  | 'countdown' // every second of the last COUNTDOWN_SEC of a countdown phase

/** Compares two consecutive timer snapshots and returns the sounds to play. */
export function deriveEvents(prev: TimerView | null, next: TimerView): SoundEvent[] {
  const starts = next.phase === 'work' || isCountUp(next.phase)
  if (!prev) return starts ? ['roundStart'] : inCountdown(next) ? ['countdown'] : []

  const out: SoundEvent[] = []
  if (prev.phase !== next.phase || prev.round !== next.round) {
    if (prev.phase === 'work' || (isCountUp(prev.phase) && next.phase === 'done'))
      out.push('roundEnd')
    if (starts) out.push('roundStart')
    // A short get-ready starts inside the countdown: its first second beeps too.
    if (next.phase === 'prep' && inCountdown(next)) out.push('countdown')
    return out
  }

  if (next.paused || next.seconds >= prev.seconds) return out
  if (inCountdown(next)) out.push('countdown')
  return out
}
