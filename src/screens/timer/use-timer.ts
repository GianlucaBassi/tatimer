import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { playEvents } from '../../sounds'
import type { TimerConfig } from '../../core/config'
import {
  createSession,
  deriveEvents,
  eventsAt,
  getView,
  nextSecondAt,
  reduce,
  type TimerAction,
  type TimerView
} from '../../core/engine'

const TICK_MS = 100
/** Sounds for the next second are scheduled this early, to absorb tick jitter and audio latency. */
const LOOKAHEAD_MS = 500

export type TimerDispatch = (action: TimerAction) => void

/** Runs a timer session: ticks the engine and plays the sounds its changes imply. */
export function useTimer(
  config: TimerConfig,
  soundOn: boolean
): { view: TimerView; act: TimerDispatch } {
  const [state, setState] = useState(() => createSession(config, performance.now()))
  const [now, setNow] = useState(() => performance.now())
  const lastAction = useRef<TimerAction['type'] | null>(null)
  const scheduled = useRef<{ at: number; cancel: () => void } | null>(null)

  const act = useCallback<TimerDispatch>((action) => {
    const t = performance.now()
    lastAction.current = action.type
    // A user action can change what the next second sounds like.
    if (action.type !== 'tick') {
      scheduled.current?.cancel()
      scheduled.current = null
    }
    setNow(t)
    setState((s) => reduce(s, action, t))
  }, [])

  // Ticks land right after each second boundary, so the digits change on time.
  useEffect(() => {
    const boundary = nextSecondAt(state, now)
    const untilBoundary = boundary === null ? TICK_MS : boundary - performance.now() + 1
    const id = window.setTimeout(
      () => act({ type: 'tick' }),
      Math.max(0, Math.min(TICK_MS, untilBoundary))
    )
    return () => window.clearTimeout(id)
  }, [state, now, act])

  const view = useMemo(() => getView(state, now), [state, now])

  const previous = useRef<TimerView | null>(null)
  useEffect(() => {
    const prev = previous.current
    previous.current = view
    if (!soundOn) return
    // Changes made by the user sound at once; the passing of time is scheduled ahead below.
    if (prev === null || lastAction.current !== 'tick') playEvents(deriveEvents(prev, view))

    const at = nextSecondAt(state, now)
    if (at === null || at - now > LOOKAHEAD_MS || scheduled.current?.at === at) return
    scheduled.current = {
      at,
      cancel: playEvents(eventsAt(state, at), at)
    }
  }, [view, state, now, soundOn])

  return { view, act }
}
