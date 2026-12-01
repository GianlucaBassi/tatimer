import FastForwardTwoTone from '@mui/icons-material/FastForwardTwoTone'
import FastRewindTwoTone from '@mui/icons-material/FastRewindTwoTone'
import KeyboardArrowLeftTwoTone from '@mui/icons-material/KeyboardArrowLeftTwoTone'
import KeyboardArrowRightTwoTone from '@mui/icons-material/KeyboardArrowRightTwoTone'
import MenuTwoTone from '@mui/icons-material/MenuTwoTone'
import OpenWithTwoTone from '@mui/icons-material/OpenWithTwoTone'
import PauseTwoTone from '@mui/icons-material/PauseTwoTone'
import PlayArrowTwoTone from '@mui/icons-material/PlayArrowTwoTone'
import UndoTwoTone from '@mui/icons-material/UndoTwoTone'
import UnfoldMoreTwoTone from '@mui/icons-material/UnfoldMoreTwoTone'
import Box from '@mui/material/Box'
import { useTheme, type SxProps, type Theme } from '@mui/material/styles'
import { useEffect, useState, type ReactNode } from 'react'
import { brand } from '../brand'
import { formatTimeOfDay } from '../core/format'
import { COLORS, fs, iconSize, u } from './theme'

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
          transform: 'translateZ(0)'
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
    <Box sx={{ fontSize: fs(height * 0.45), fontWeight: 700, lineHeight: u(height) }}>
      {brand.gymName}
    </Box>
  )
}

/**
 * Correction to the device clock, set on the start-up time check: Fire TV Sticks and TVs often
 * keep the wrong time when they stay offline.
 */
let clockOffsetMs = 0

export const setClockOffset = (ms: number) => {
  clockOffsetMs = ms
}

/** The corrected time of day. */
export const timeOfDay = () => new Date(Date.now() + clockOffsetMs)

/** Time of day, not the timer. */
export function Clock({ size }: { size: number }) {
  const [time, setTime] = useState(() => formatTimeOfDay(timeOfDay()))

  useEffect(() => {
    const id = window.setInterval(() => setTime(formatTimeOfDay(timeOfDay())), 1000)
    return () => window.clearInterval(id)
  }, [])

  return <Box sx={{ fontSize: fs(size), fontWeight: 700, lineHeight: 1 }}>{time}</Box>
}

const keyIcon = iconSize(3.2)

/** Where screens and overlays show their key legend. */
export const LEGEND_POSITION = { position: 'absolute', left: 0, right: 0, bottom: u(2.5) } as const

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
  // Same curved arrow as the Back key on the Fire TV remote.
  back: <UndoTwoTone sx={keyIcon} />
}

/** Remote keys and what they do. */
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
          // Not scaled with the text size: it must stay on one line.
          fontSize: u(2.9),
          color: 'text.secondary'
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
              minHeight: u(3.8),
              px: 0.7,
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
