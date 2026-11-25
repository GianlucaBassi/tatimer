import { useFocusable } from '@noriginmedia/norigin-spatial-navigation'
import ButtonBase from '@mui/material/ButtonBase'
import type { SxProps, Theme } from '@mui/material/styles'
import { useEffect, useRef, type ReactNode } from 'react'

const REPEAT_DELAY_MS = 450
const REPEAT_EVERY_MS = 140

interface TvButtonProps {
  children: ReactNode
  onPress?: () => void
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
  repeat,
  focusKey,
  tone = 'default',
  selected,
  disabled,
  label,
  sx
}: TvButtonProps) {
  const latest = useRef({ onPress, repeat })
  useEffect(() => {
    latest.current = { onPress, repeat }
  })

  // Hold-to-repeat is timed here: OS key repeat varies by device.
  const timers = useRef<number[]>([])
  const endPress = () => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }
  useEffect(() => endPress, [])

  const { ref, focusSelf } = useFocusable<object, HTMLButtonElement>({
    focusKey,
    focusable: !disabled,
    // Focus does not scroll by itself (preventScroll in main.tsx): bring the button into view.
    onFocus: () => ref.current?.scrollIntoView({ block: 'nearest' }),
    onEnterPress: (_props, { pressedKeys }) => {
      if ((pressedKeys.enter ?? 1) > 1) return
      endPress()
      latest.current.onPress?.()
      if (latest.current.repeat) {
        const startRepeating = () =>
          timers.current.push(window.setInterval(() => latest.current.onPress?.(), REPEAT_EVERY_MS))
        timers.current.push(window.setTimeout(startRepeating, REPEAT_DELAY_MS))
      }
    },
    onEnterRelease: endPress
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
      sx={sx}>
      {children}
    </ButtonBase>
  )
}
