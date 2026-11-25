import Box from '@mui/material/Box'
import type { TFunction } from 'i18next'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { TimerConfig } from '../../core/config'
import { isCountUp, type TimerView } from '../../core/engine'
import { formatClock } from '../../core/format'
import { useRemote } from '../../remote'
import type { Preferences } from '../../storage'
import { BrandLogo, Clock, KeyLegend, LEGEND_POSITION, RemoteKey } from '../../ui/layout'
import { TimerDial } from '../../ui/timer-dial'
import { COLORS, fs, isFinalSeconds, phaseRgb, rgba, u } from '../../ui/theme'
import { DoneOverlay, MenuOverlay, TimeUpOverlay } from './timer-overlays'
import { useTimer } from './use-timer'

const EXIT_CONFIRM_MS = 3000

/** A flag that switches itself off `ms` after the last `trigger()`. */
function useTimedFlag(ms: number) {
  const [on, setOn] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const trigger = useCallback(() => {
    setOn(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOn(false), ms)
  }, [ms])

  useEffect(() => () => window.clearTimeout(timer.current), [])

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

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        background: `linear-gradient(${tint}, ${tint}), ${COLORS.bg}`
      }}>
      <Box sx={{ position: 'absolute', top: u(4.5), left: u(7) }}>
        <BrandLogo height={16} />
      </Box>
      <Box sx={{ position: 'absolute', top: u(3.5), right: u(7) }}>
        <Clock size={11} />
      </Box>

      {view.mode === 'rounds' && (
        <Box
          sx={{
            position: 'absolute',
            left: u(7),
            bottom: u(10),
            minWidth: u(20),
            textAlign: 'center'
          }}>
          <Box sx={{ fontSize: fs(14), fontWeight: 700, lineHeight: 1 }}>
            {view.completedRounds}
          </Box>
          <Box sx={{ fontSize: fs(4), letterSpacing: u(0.2), color: 'text.secondary' }}>
            {t('timer.completed')}
          </Box>
        </Box>
      )}

      <Box
        sx={{
          position: 'absolute',
          inset: `${u(7)} 0 ${u(8)}`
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
        sx={LEGEND_POSITION}
      />

      {exitArmed && (
        <Box
          sx={{
            position: 'absolute',
            top: u(4),
            left: '50%',
            transform: 'translateX(-50%)',
            px: 5.3,
            py: 1.6,
            fontSize: fs(3),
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
