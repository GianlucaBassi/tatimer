import {
  doesFocusableExist,
  FocusContext,
  getCurrentFocusKey,
  setFocus,
  useFocusable
} from '@noriginmedia/norigin-spatial-navigation'
import Box from '@mui/material/Box'
import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useRemote, type RemoteEvent } from '../remote'
import { KeyLegend, LEGEND_POSITION, RemoteKey } from './layout'
import { COLORS, fs, u } from './theme'

interface OverlayProps {
  title: ReactNode
  children: ReactNode
  /** Focus key of the button focused when the overlay opens. */
  defaultFocus: string
  /** Called on Back and Menu. */
  onBack: () => void
  /** What Back does, for the key legend. */
  backLabel: string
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
  backLabel,
  onKey,
  width = 82
}: OverlayProps) {
  const { t } = useTranslation()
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
          pt: 3,
          pb: 9, // room for the key legend
          bgcolor: COLORS.scrim
        }}>
        <Box
          sx={{
            width: u(width),
            maxWidth: `calc(100% - ${u(6)})`,
            maxHeight: '100%',
            overflowY: 'auto',
            display: 'grid',
            gap: 1.8,
            py: 3.5,
            px: 6,
            textAlign: 'center',
            bgcolor: 'background.paper',
            borderRadius: u(2)
          }}>
          <Box sx={{ fontSize: fs(4.4), fontWeight: 700 }}>{title}</Box>
          {children}
        </Box>
        <KeyLegend
          items={[
            [RemoteKey.arrows, t('setup.legend.move')],
            [t('keys.ok'), t('setup.legend.select')],
            [RemoteKey.back, backLabel]
          ]}
          // Opaque, so it covers the legend of the screen underneath.
          sx={{ ...LEGEND_POSITION, bottom: 0, pt: 1.5, pb: 2.5, bgcolor: 'background.default' }}
        />
      </Box>
    </FocusContext.Provider>
  )
}
