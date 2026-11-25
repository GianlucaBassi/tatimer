import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef } from 'react'
import { unlockAudio } from './sounds'

/**
 * Screen-level remote keys (play/pause, seek, menu, back...). Focus and OK on buttons
 * belong to norigin-spatial-navigation: this listener runs first (capture phase) and
 * stops only the keys a screen handles, so the two never fight.
 *
 * Media keys and Menu arrive as `tvkey` events from MainActivity, because the Android
 * WebView does not deliver them reliably; Back comes from the Capacitor App plugin.
 */

export type RemoteKey =
  'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'playPause' | 'rewind' | 'fastForward' | 'menu'

export interface RemoteEvent {
  key: RemoteKey
  /** True for auto-repeat while the key is held. */
  repeat: boolean
}

type Handler = (e: RemoteEvent) => boolean

/** `KeyboardEvent.key` → remote key. Letters and punctuation stand in for the remote in the browser. */
const KEY_MAP: Record<string, RemoteKey> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'ok',
  NumpadEnter: 'ok',
  Escape: 'back',
  Backspace: 'back',
  GoBack: 'back',
  BrowserBack: 'back',
  MediaPlayPause: 'playPause',
  MediaPlay: 'playPause',
  MediaPause: 'playPause',
  ' ': 'playPause',
  p: 'playPause',
  MediaRewind: 'rewind',
  ',': 'rewind',
  MediaFastForward: 'fastForward',
  '.': 'fastForward',
  ContextMenu: 'menu',
  m: 'menu'
}

const NAVIGATION_KEYS = new Set<RemoteKey>(['up', 'down', 'left', 'right', 'ok'])

const handlers: { handler: Handler; modal: boolean }[] = []

/**
 * Keys down and not yet released. The Fire TV WebView sends a held key as a stream of
 * keydowns without `repeat`, so a key counts as repeating until its keyup.
 */
const held = new Set<RemoteKey>()

function keyDown(key: RemoteKey, repeat: boolean): boolean {
  const repeating = repeat || held.has(key)
  held.add(key)
  return dispatch({ key, repeat: repeating })
}

/** The topmost modal handler gets every key; without one, handlers run from the top down. */
function dispatch(e: RemoteEvent): boolean {
  unlockAudio()
  const modal = handlers.findLast((h) => h.modal)
  if (modal) return modal.handler(e)
  return handlers.toReversed().some((h) => h.handler(e))
}

export function installRemote(): void {
  window.addEventListener(
    'keydown',
    (event) => {
      const key = KEY_MAP[event.key]
      if (!key) return
      if (keyDown(key, event.repeat)) {
        event.preventDefault()
        event.stopPropagation()
      } else if (!NAVIGATION_KEYS.has(key)) {
        event.preventDefault()
      }
    },
    true
  )
  window.addEventListener(
    'keyup',
    (event) => {
      const key = KEY_MAP[event.key]
      if (key) held.delete(key)
    },
    true
  )
  // Losing focus can swallow a keyup.
  window.addEventListener('blur', () => held.clear())

  window.addEventListener('tvkey', (event) => {
    const { key, type, repeat } = (
      event as CustomEvent<{ key: RemoteKey; type: 'down' | 'up'; repeat: boolean }>
    ).detail
    if (type === 'down') keyDown(key, repeat)
    else held.delete(key)
  })

  if (Capacitor.isNativePlatform()) {
    void App.addListener('backButton', () => dispatch({ key: 'back', repeat: false }))
  }
}

/**
 * Handles remote keys while the component is mounted; return true when the key was used.
 * Modal handlers (overlays) block the screens below them.
 */
export function useRemote(handler: Handler, { modal = false } = {}): void {
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => {
    const entry = { handler: (e: RemoteEvent) => latest.current(e), modal }
    handlers.push(entry)
    return () => {
      handlers.splice(handlers.indexOf(entry), 1)
    }
  }, [modal])
}
