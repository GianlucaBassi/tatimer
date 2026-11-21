import ArrowBackTwoTone from '@mui/icons-material/ArrowBackTwoTone'
import FastForwardTwoTone from '@mui/icons-material/FastForwardTwoTone'
import FastRewindTwoTone from '@mui/icons-material/FastRewindTwoTone'
import KeyboardArrowLeftTwoTone from '@mui/icons-material/KeyboardArrowLeftTwoTone'
import KeyboardArrowRightTwoTone from '@mui/icons-material/KeyboardArrowRightTwoTone'
import MenuTwoTone from '@mui/icons-material/MenuTwoTone'
import OpenWithTwoTone from '@mui/icons-material/OpenWithTwoTone'
import PauseTwoTone from '@mui/icons-material/PauseTwoTone'
import PlayArrowTwoTone from '@mui/icons-material/PlayArrowTwoTone'
import UnfoldMoreTwoTone from '@mui/icons-material/UnfoldMoreTwoTone'
import Box from '@mui/material/Box'
import { useTheme, type SxProps, type Theme } from '@mui/material/styles'
import { useEffect, useState, type ReactNode } from 'react'
import { brand } from '../brand'
import { formatTimeOfDay } from '../core/format'
import { COLORS, iconSize, PORTRAIT, TOUCH, u } from './theme'

/**
 * 16:9 stage, letterboxed on landscape screens and full screen in portrait. The transform
 * makes `position: fixed` children relative to the stage instead of the viewport.
 */
export function Stage({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        bgcolor: COLORS.letterbox
      }}>
      <Box
        sx={{
          position: 'relative',
          width: u(177.78),
          height: u(100),
          overflow: 'hidden',
          bgcolor: 'background.default',
          transform: 'translateZ(0)',
          [PORTRAIT]: { width: '100%', height: '100%' }
        }}>
        {children}
      </Box>
    </Box>
  )
}

/** The gym logo, or its name when the brand has no logo. */
export function BrandLogo({ height }: { height: number }) {
  const { mode } = useTheme().palette
  if (brand.logo) {
    return (
      <Box
        component='img'
        src={brand.logo[mode]}
        alt={brand.gymName}
        sx={{ display: 'block', height: u(height) }}
      />
    )
  }
  return (
    <Box sx={{ fontSize: u(height * 0.45), fontWeight: 500, lineHeight: u(height) }}>
      {brand.gymName}
    </Box>
  )
}

/** Time of day, not the timer. */
export function Clock({ size }: { size: number }) {
  const [time, setTime] = useState(() => formatTimeOfDay(new Date()))

  useEffect(() => {
    const id = window.setInterval(() => setTime(formatTimeOfDay(new Date())), 1000)
    return () => window.clearInterval(id)
  }, [])

  return <Box sx={{ fontSize: u(size), fontWeight: 500, lineHeight: 1 }}>{time}</Box>
}

const keyIcon = iconSize(2.4)

/** Remote keys drawn as icons, for the key legends. */
export const RemoteKey = {
  arrows: <OpenWithTwoTone sx={keyIcon} />,
  leftRight: (
    <>
      <KeyboardArrowLeftTwoTone sx={keyIcon} />
      <KeyboardArrowRightTwoTone sx={keyIcon} />
    </>
  ),
  upDown: <UnfoldMoreTwoTone sx={keyIcon} />,
  rewindForward: (
    <>
      <FastRewindTwoTone sx={keyIcon} />
      <FastForwardTwoTone sx={keyIcon} />
    </>
  ),
  playPause: (
    <>
      <PlayArrowTwoTone sx={keyIcon} />
      <PauseTwoTone sx={keyIcon} />
    </>
  ),
  menu: <MenuTwoTone sx={keyIcon} />,
  back: <ArrowBackTwoTone sx={keyIcon} />
}

/** Remote keys and what they do. Hidden on touch screens, which have no remote. */
export function KeyLegend({
  items,
  sx
}: {
  items: [key: ReactNode, action: string][]
  sx?: SxProps<Theme>
}) {
  return (
    <Box
      sx={[
        {
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          rowGap: 0.8,
          columnGap: 4,
          fontSize: u(2.1),
          color: 'text.secondary',
          [TOUCH]: { display: 'none' }
        },
        ...(Array.isArray(sx) ? sx : [sx])
      ]}>
      {items.map(([key, action]) => (
        <Box
          key={action}
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.7, whiteSpace: 'nowrap' }}>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              minHeight: u(2.8),
              px: 0.6,
              color: COLORS.key,
              border: `${u(0.15)} solid ${COLORS.dim}`,
              borderRadius: u(0.6)
            }}>
            {key}
          </Box>
          {action}
        </Box>
      ))}
    </Box>
  )
}
