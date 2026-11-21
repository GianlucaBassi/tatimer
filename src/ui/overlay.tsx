import {
  doesFocusableExist,
  FocusContext,
  getCurrentFocusKey,
  setFocus,
  useFocusable
} from '@noriginmedia/norigin-spatial-navigation'
import Box from '@mui/material/Box'
import { useEffect, type ReactNode } from 'react'
import { useRemote, type RemoteEvent } from '../remote'
import { COLORS, u } from './theme'

interface OverlayProps {
  title: ReactNode
  children: ReactNode
  /** Focus key of the button focused when the overlay opens. */
  defaultFocus: string
  /** Called on Back and Menu. */
  onBack: () => void
  /** Extra keys, handled before navigation. */
  onKey?: (e: RemoteEvent) => boolean
  width?: number
}

/** Modal panel: traps focus and remote keys, then gives focus back when closed. */
export function Overlay({
  title,
  children,
  defaultFocus,
  onBack,
  onKey,
  width = 82
}: OverlayProps) {
  const { ref, focusKey } = useFocusable({
    isFocusBoundary: true,
    preferredChildFocusKey: defaultFocus
  })

  useEffect(() => {
    const previous = getCurrentFocusKey()
    void setFocus(defaultFocus)
    return () => {
      if (previous && doesFocusableExist(previous)) void setFocus(previous)
    }
  }, [defaultFocus])

  useRemote(
    (e) => {
      if (onKey?.(e)) return true
      if (e.key !== 'back' && e.key !== 'menu') return false
      onBack()
      return true
    },
    { modal: true }
  )

  return (
    <FocusContext.Provider value={focusKey}>
      <Box
        ref={ref}
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: COLORS.scrim
        }}>
        <Box
          sx={{
            width: u(width),
            maxWidth: `calc(100% - ${u(6)})`,
            maxHeight: `calc(100% - ${u(6)})`,
            overflowY: 'auto',
            display: 'grid',
            gap: 2.2,
            py: 5,
            px: 6,
            textAlign: 'center',
            bgcolor: 'background.paper',
            borderRadius: u(2)
          }}>
          <Box sx={{ fontSize: u(4.4), fontWeight: 500 }}>{title}</Box>
          {children}
        </Box>
      </Box>
    </FocusContext.Provider>
  )
}
