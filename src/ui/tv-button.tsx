import { useFocusable } from '@noriginmedia/norigin-spatial-navigation'
import ButtonBase from '@mui/material/ButtonBase'
import type { SxProps, Theme } from '@mui/material/styles'
import { useEffect, useRef, type ReactNode } from 'react'

const LONG_PRESS_MS = 700
const REPEAT_DELAY_MS = 450
const REPEAT_EVERY_MS = 140

interface TvButtonProps {
  children: ReactNode
  onPress?: () => void
  /** Long OK press on the remote, long tap or right click elsewhere. */
  onLongPress?: () => void
  /** Holding OK repeats `onPress`. */
  repeat?: boolean
  focusKey?: string
  tone?: 'default' | 'primary' | 'ghost'
  selected?: boolean
  disabled?: boolean
  label?: string
  sx?: SxProps<Theme>
}

/** The only interactive element: focused with the D-pad, pressed with OK or a tap. Styled in the theme. */
export function TvButton({
  children,
  onPress,
  onLongPress,
  repeat,
  focusKey,
  tone = 'default',
  selected,
  disabled,
  label,
  sx
}: TvButtonProps) {
  const latest = useRef({ onPress, onLongPress, repeat })
  useEffect(() => {
    latest.current = { onPress, onLongPress, repeat }
  })

  // Long press and hold-to-repeat are timed here: OS key repeat varies by device.
  const press = useRef<{ timers: number[]; longFired: boolean } | null>(null)
  const endPress = () => {
    press.current?.timers.forEach((id) => window.clearTimeout(id))
    press.current = null
  }
  useEffect(() => endPress, [])

  const { ref, focusSelf } = useFocusable<object, HTMLButtonElement>({
    focusKey,
    focusable: !disabled,
    onEnterPress: (_props, { pressedKeys }) => {
      if ((pressedKeys.enter ?? 1) > 1) return
      endPress()
      const current = { timers: [] as number[], longFired: false }
      press.current = current
      const handlers = latest.current
      if (handlers.onLongPress) {
        const fire = () => {
          current.longFired = true
          latest.current.onLongPress?.()
        }
        current.timers.push(window.setTimeout(fire, LONG_PRESS_MS))
        return
      }
      handlers.onPress?.()
      if (handlers.repeat) {
        const startRepeating = () =>
          current.timers.push(window.setInterval(() => latest.current.onPress?.(), REPEAT_EVERY_MS))
        current.timers.push(window.setTimeout(startRepeating, REPEAT_DELAY_MS))
      }
    },
    onEnterRelease: () => {
      const current = press.current
      endPress()
      if (current && !current.longFired && latest.current.onLongPress) latest.current.onPress?.()
    }
  })

  return (
    <ButtonBase
      ref={ref}
      disabled={disabled}
      data-tone={tone}
      aria-pressed={selected}
      aria-label={label}
      onClick={() => {
        focusSelf()
        onPress?.()
      }}
      onContextMenu={(e) => {
        if (!onLongPress) return
        e.preventDefault()
        onLongPress()
      }}
      sx={sx}>
      {children}
    </ButtonBase>
  )
}
