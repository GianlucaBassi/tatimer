import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { playEvents } from '../../sounds'
import type { TimerConfig } from '../../core/config'
import {
  createSession,
  deriveEvents,
  getView,
  reduce,
  type TimerAction,
  type TimerView
} from '../../core/engine'

const TICK_MS = 100

export type TimerDispatch = (action: TimerAction) => void

/** Runs a timer session: ticks the engine and plays the sounds its changes imply. */
export function useTimer(
  config: TimerConfig,
  soundOn: boolean
): { view: TimerView; act: TimerDispatch } {
  const [state, setState] = useState(() => createSession(config, performance.now()))
  const [now, setNow] = useState(() => performance.now())

  const act = useCallback<TimerDispatch>((action) => {
    const t = performance.now()
    setNow(t)
    setState((s) => reduce(s, action, t))
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => act({ type: 'tick' }), TICK_MS)
    return () => window.clearInterval(id)
  }, [act])

  const view = useMemo(() => getView(state, now), [state, now])

  const previous = useRef<TimerView | null>(null)
  useEffect(() => {
    const events = deriveEvents(previous.current, view)
    previous.current = view
    if (soundOn && events.length > 0) playEvents(events)
  }, [view, soundOn])

  return { view, act }
}
