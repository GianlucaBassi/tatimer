import MenuTwoTone from '@mui/icons-material/MenuTwoTone'
import PauseTwoTone from '@mui/icons-material/PauseTwoTone'
import PlayArrowTwoTone from '@mui/icons-material/PlayArrowTwoTone'
import Box from '@mui/material/Box'
import type { TFunction } from 'i18next'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { TimerConfig } from '../../core/config'
import { isCountUp, type TimerView } from '../../core/engine'
import { formatClock } from '../../core/format'
import { useRemote } from '../../remote'
import { BrandLogo, Clock, KeyLegend, RemoteKey } from '../../ui/layout'
import type { Preferences } from '../../storage'
import { TimerDial } from '../../ui/timer-dial'
import {
  COLORS,
  iconSize,
  isFinalSeconds,
  phaseRgb,
  PORTRAIT,
  rgba,
  TOUCH,
  u
} from '../../ui/theme'
import { TvButton } from '../../ui/tv-button'
import { DoneOverlay, MenuOverlay, TimeUpOverlay } from './timer-overlays'
import { useTimer } from './use-timer'

const LEGEND_MS = 4000
const EXIT_CONFIRM_MS = 3000

/** A flag that switches itself off `ms` after the last `trigger()`. */
function useTimedFlag(ms: number, startOn = false) {
  const [on, setOn] = useState(startOn)
  const timer = useRef<number | undefined>(undefined)

  const trigger = useCallback(() => {
    setOn(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOn(false), ms)
  }, [ms])

  useEffect(() => {
    if (startOn) timer.current = window.setTimeout(() => setOn(false), ms)
    return () => window.clearTimeout(timer.current)
  }, [ms, startOn])

  return [on, trigger] as const
}

function dialLabels(view: TimerView, t: TFunction) {
  const showRound = view.mode === 'rounds' && !isCountUp(view.phase)
  const roundLabel = !showRound
    ? null
    : view.totalRounds
      ? t('timer.roundOf', { round: view.round, total: view.totalRounds })
      : t('timer.round', { round: view.round })

  const { next } = view
  const nextLabel = !next
    ? null
    : next.kind === 'round'
      ? t('timer.next.round', { round: next.round })
      : next.kind === 'rest'
        ? t('timer.next.rest', { time: formatClock(next.seconds) })
        : t(`timer.next.${next.kind}`)

  const phaseLabel = view.paused ? t('timer.paused') : t(`timer.phase.${view.phase}`)
  return { roundLabel, phaseLabel, nextLabel }
}

function formatDelta(seconds: number, t: TFunction) {
  const sign = seconds < 0 ? '−' : '+'
  const abs = Math.abs(seconds)
  return abs % 60 === 0
    ? t('delta.minutes', { sign, m: abs / 60 })
    : t('delta.seconds', { sign, s: abs })
}

const showToast = (text: string) => toast(text, { id: 'adjust', duration: 1500 })

interface TimerScreenProps {
  config: TimerConfig
  preferences: Preferences
  onExit: () => void
  onRestart: () => void
}

export function TimerScreen({ config, preferences, onExit, onRestart }: TimerScreenProps) {
  const { t } = useTranslation()
  const { view, act } = useTimer(config, preferences.soundOn)
  const [menuOpen, setMenuOpen] = useState(false)
  const [legendVisible, showLegend] = useTimedFlag(LEGEND_MS, true)
  const [exitArmed, armExit] = useTimedFlag(EXIT_CONFIRM_MS)

  // Quick adjustments touch only the current phase, or only the next rest.
  const adjust = (seconds: number) => {
    if (!view.canAdjust) return
    act({ type: 'adjust', seconds })
    showToast(
      t(`timer.adjusted.${view.phase as 'prep' | 'work' | 'rest'}`, {
        delta: formatDelta(seconds, t)
      })
    )
  }
  const adjustNextRest = (seconds: number) => {
    if (!view.canAdjustNextRest) return
    act({ type: 'adjustNextRest', seconds })
    showToast(
      t('timer.adjusted.nextRest', { time: formatClock(Math.max(0, view.nextRestSec + seconds)) })
    )
  }
  const togglePause = () => act({ type: 'togglePause' })
  const back = () => {
    if (exitArmed) {
      onExit()
      return
    }
    if (!view.paused) togglePause()
    armExit()
  }

  useRemote((e) => {
    showLegend()
    if (e.repeat) return true
    switch (e.key) {
      case 'ok':
      case 'playPause':
        togglePause()
        break
      case 'left':
      case 'right':
        adjust(e.key === 'left' ? -30 : 30)
        break
      case 'rewind':
      case 'fastForward':
        adjust(e.key === 'rewind' ? -60 : 60)
        break
      case 'up':
      case 'down':
        adjustNextRest(e.key === 'up' ? 30 : -30)
        break
      case 'menu':
        setMenuOpen(true)
        break
      case 'back':
        back()
        break
      // no default
    }
    return true
  })

  const color = phaseRgb(view)
  const tint = rgba(color, 0.09)
  const touchButton = { flex: 1, maxWidth: u(18), height: u(9), fontSize: u(3.4) }

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        background: `linear-gradient(${tint}, ${tint}), ${COLORS.bg}`
      }}>
      <Box sx={{ position: 'absolute', top: u(4.5), left: u(7), [PORTRAIT]: { left: u(3) } }}>
        <BrandLogo height={8} />
      </Box>
      <Box sx={{ position: 'absolute', top: u(3.5), right: u(7), [PORTRAIT]: { right: u(3) } }}>
        <Clock size={11} />
      </Box>

      {view.mode === 'rounds' && (
        <Box
          sx={{
            position: 'absolute',
            left: u(7),
            bottom: u(10),
            minWidth: u(20),
            textAlign: 'center',
            [PORTRAIT]: { left: u(3), bottom: u(13), minWidth: 0 }
          }}>
          <Box
            sx={{
              fontSize: u(14),
              fontWeight: 500,
              lineHeight: 1,
              [PORTRAIT]: { fontSize: u(9) }
            }}>
            {view.completedRounds}
          </Box>
          <Box sx={{ fontSize: u(2.8), letterSpacing: u(0.2), color: 'text.secondary' }}>
            {t('timer.completed')}
          </Box>
        </Box>
      )}

      <Box
        sx={{
          position: 'absolute',
          inset: `${u(7)} 0 ${u(6)}`,
          [TOUCH]: { bottom: u(14) },
          [PORTRAIT]: { top: u(16), bottom: u(22), left: u(3), right: u(3) }
        }}>
        <TimerDial
          {...dialLabels(view, t)}
          fraction={view.fraction}
          color={rgba(color)}
          time={formatClock(view.seconds)}
          blink={isFinalSeconds(view) && !view.paused}
          paused={view.paused}
        />
      </Box>

      <KeyLegend
        items={[
          [
            <>
              {t('keys.ok')} / {RemoteKey.playPause}
            </>,
            t('timer.legend.pause')
          ],
          [RemoteKey.leftRight, t('timer.legend.seek')],
          [RemoteKey.rewindForward, t('timer.legend.skip')],
          [RemoteKey.upDown, t('timer.legend.nextRest')],
          [RemoteKey.menu, t('timer.legend.menu')],
          [RemoteKey.back, t('timer.legend.exit')]
        ]}
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: u(2.5),
          opacity: legendVisible || view.paused ? 1 : 0,
          transition: 'opacity 400ms'
        }}
      />

      {/* Touch screens have no remote: the same actions as on-screen buttons. */}
      <Box
        sx={{
          display: 'none',
          position: 'absolute',
          left: u(3),
          right: u(3),
          bottom: u(3),
          justifyContent: 'center',
          gap: 1.5,
          [TOUCH]: { display: 'flex' }
        }}>
        <TvButton
          onPress={() => adjust(-30)}
          sx={touchButton}>
          {t('steps.minus30s')}
        </TvButton>
        <TvButton
          tone='primary'
          label={view.paused ? t('menu.resume') : t('menu.pause')}
          onPress={togglePause}
          sx={touchButton}>
          {view.paused ? <PlayArrowTwoTone sx={iconSize(5)} /> : <PauseTwoTone sx={iconSize(5)} />}
        </TvButton>
        <TvButton
          onPress={() => adjust(30)}
          sx={touchButton}>
          {t('steps.plus30s')}
        </TvButton>
        <TvButton
          label={t('menu.title')}
          onPress={() => setMenuOpen(true)}
          sx={touchButton}>
          <MenuTwoTone sx={iconSize(4.4)} />
        </TvButton>
      </Box>

      {exitArmed && (
        <Box
          sx={{
            position: 'absolute',
            top: u(4),
            left: '50%',
            transform: 'translateX(-50%)',
            px: 5.3,
            py: 1.6,
            fontSize: u(3),
            bgcolor: COLORS.surfaceHi,
            borderRadius: u(1.2)
          }}>
          {t('timer.exitHint')}
        </Box>
      )}

      {menuOpen && (
        <MenuOverlay
          view={view}
          act={act}
          onClose={() => setMenuOpen(false)}
          onExit={onExit}
        />
      )}
      {view.phase === 'timeUp' && (
        <TimeUpOverlay
          view={view}
          act={act}
          onExit={onExit}
        />
      )}
      {view.phase === 'done' && (
        <DoneOverlay
          view={view}
          act={act}
          onRestart={onRestart}
          onExit={onExit}
        />
      )}
    </Box>
  )
}
