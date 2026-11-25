import AllInclusiveTwoTone from '@mui/icons-material/AllInclusiveTwoTone'
import ArrowForwardTwoTone from '@mui/icons-material/ArrowForwardTwoTone'
import CloseTwoTone from '@mui/icons-material/CloseTwoTone'
import EmojiEventsTwoTone from '@mui/icons-material/EmojiEventsTwoTone'
import FlagTwoTone from '@mui/icons-material/FlagTwoTone'
import PauseTwoTone from '@mui/icons-material/PauseTwoTone'
import PlayArrowTwoTone from '@mui/icons-material/PlayArrowTwoTone'
import ReplayTwoTone from '@mui/icons-material/ReplayTwoTone'
import SkipNextTwoTone from '@mui/icons-material/SkipNextTwoTone'
import StopTwoTone from '@mui/icons-material/StopTwoTone'
import TuneTwoTone from '@mui/icons-material/TuneTwoTone'
import Box from '@mui/material/Box'
import { useTranslation } from 'react-i18next'
import { isCountUp, type TimerAction, type TimerView } from '../../core/engine'
import { formatClock } from '../../core/format'
import { BrandLogo } from '../../ui/layout'
import { Overlay } from '../../ui/overlay'
import { COLORS, fs, iconSize, u } from '../../ui/theme'
import { TvButton } from '../../ui/tv-button'
import type { TimerDispatch } from './use-timer'

const button = { height: u(7), fontSize: fs(2.9) }
const icon = iconSize(3.4)
const bigButton = { height: u(9), fontSize: fs(3.4) }
const bigIcon = iconSize(4)

interface MenuOverlayProps {
  view: TimerView
  act: TimerDispatch
  onClose: () => void
  onExit: () => void
}

/** Opened with Menu while the timer keeps running. */
export function MenuOverlay({ view, act, onClose, onExit }: MenuOverlayProps) {
  const { t } = useTranslation()
  const phase = isCountUp(view.phase)
    ? 'countUp'
    : view.canAdjust
      ? (view.phase as 'prep' | 'work' | 'rest')
      : null
  const roundsCountdown = view.mode === 'rounds' && view.canAdjust
  const unlimited = view.totalRounds === null

  const run = (action: TimerAction) => () => {
    act(action)
    onClose()
  }

  return (
    <Overlay
      title={t('menu.title')}
      defaultFocus='menu-close'
      onBack={onClose}
      backLabel={t('menu.close')}>
      <TvButton
        focusKey='menu-close'
        onPress={onClose}
        sx={button}>
        <CloseTwoTone sx={icon} />
        {t('menu.close')}
      </TvButton>
      {phase && (
        <>
          <TvButton
            onPress={run({ type: 'togglePause' })}
            sx={button}>
            {view.paused ? <PlayArrowTwoTone sx={icon} /> : <PauseTwoTone sx={icon} />}
            {view.paused ? t('menu.resume') : t('menu.pause')}
          </TvButton>
          <TvButton
            onPress={run({ type: 'skip' })}
            sx={button}>
            <SkipNextTwoTone sx={icon} />
            {t(`menu.skip.${phase}`)}
          </TvButton>
          <TvButton
            onPress={run({ type: 'restartPhase' })}
            sx={button}>
            <ReplayTwoTone sx={icon} />
            {t(`menu.restart.${phase}`)}
          </TvButton>
        </>
      )}
      {roundsCountdown && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '1fr auto 1fr',
            alignItems: 'center',
            gap: 1.8
          }}>
          <TvButton
            repeat
            onPress={() => act({ type: 'setRest', seconds: view.restSec - 30 })}
            sx={button}>
            {t('steps.minus30s')}
          </TvButton>
          <Box sx={{ minWidth: u(25) }}>
            <Box sx={{ fontSize: fs(2.2), color: 'text.secondary' }}>{t('menu.nextRest')}</Box>
            <Box sx={{ fontSize: fs(4.4), fontWeight: 700 }}>{formatClock(view.restSec)}</Box>
          </Box>
          <TvButton
            repeat
            onPress={() => act({ type: 'setRest', seconds: view.restSec + 30 })}
            sx={button}>
            {t('steps.plus30s')}
          </TvButton>
        </Box>
      )}
      {roundsCountdown && (
        <TvButton
          onPress={run({ type: 'setUnlimited', unlimited: !unlimited })}
          sx={button}>
          <AllInclusiveTwoTone sx={icon} />
          {unlimited
            ? t('menu.unlimitedOff', { count: view.configuredRounds })
            : t('menu.unlimitedOn')}
        </TvButton>
      )}
      {view.phase === 'work' && (
        <TvButton
          onPress={run({ type: 'startGolden' })}
          sx={button}>
          <EmojiEventsTwoTone sx={icon} />
          {t('menu.golden')}
        </TvButton>
      )}
      <TvButton
        onPress={onExit}
        sx={{ ...button, color: COLORS.danger }}>
        <StopTwoTone sx={icon} />
        {t('menu.end')}
      </TvButton>
    </Overlay>
  )
}

interface TimeUpOverlayProps {
  view: TimerView
  act: TimerDispatch
  onExit: () => void
}

/** Shown when a round with golden score ends: a single OK starts the golden score. */
export function TimeUpOverlay({ view, act, onExit }: TimeUpOverlayProps) {
  const { t } = useTranslation()
  const lastRound = view.totalRounds !== null && view.round >= view.totalRounds
  const startGolden = () => act({ type: 'startGolden' })

  return (
    <Overlay
      title={t('timeUp.title')}
      defaultFocus='time-up-golden'
      onBack={onExit}
      backLabel={t('timer.legend.toSetup')}
      onKey={(e) => {
        if (e.key !== 'playPause') return false
        startGolden()
        return true
      }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
        <TvButton
          tone='primary'
          focusKey='time-up-golden'
          onPress={startGolden}
          sx={bigButton}>
          <EmojiEventsTwoTone sx={bigIcon} />
          {t('timeUp.golden')}
        </TvButton>
        <TvButton
          onPress={() => act({ type: 'continue' })}
          sx={bigButton}>
          {lastRound ? <FlagTwoTone sx={bigIcon} /> : <ArrowForwardTwoTone sx={bigIcon} />}
          {lastRound ? t('timeUp.finish') : t('timeUp.next')}
        </TvButton>
      </Box>
    </Overlay>
  )
}

interface DoneOverlayProps {
  view: TimerView
  act: TimerDispatch
  onRestart: () => void
  onExit: () => void
}

export function DoneOverlay({ view, act, onRestart, onExit }: DoneOverlayProps) {
  const { t } = useTranslation()
  const total = formatClock(view.totalMs / 1000)

  return (
    <Overlay
      title={
        <Box sx={{ display: 'grid', justifyItems: 'center', gap: 2.2 }}>
          <BrandLogo height={10} />
          {t('done.title')}
        </Box>
      }
      defaultFocus='done-restart'
      onBack={onExit}
      backLabel={t('timer.legend.toSetup')}
      onKey={(e) => {
        if (e.key !== 'playPause') return false
        onRestart()
        return true
      }}>
      <Box sx={{ fontSize: fs(3.2), color: 'text.secondary' }}>
        {view.mode === 'stopwatch'
          ? t('done.stopwatch', { total })
          : t('done.summary', { count: view.completedRounds, total })}
      </Box>
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        <TvButton
          tone='primary'
          focusKey='done-restart'
          onPress={onRestart}
          sx={bigButton}>
          <ReplayTwoTone sx={bigIcon} />
          {t('done.restart')}
        </TvButton>
        {view.mode === 'rounds' && (
          <TvButton
            onPress={() => act({ type: 'continueUnlimited' })}
            sx={bigButton}>
            <AllInclusiveTwoTone sx={bigIcon} />
            {t('done.continueUnlimited')}
          </TvButton>
        )}
        <TvButton
          onPress={onExit}
          sx={bigButton}>
          <TuneTwoTone sx={bigIcon} />
          {t('done.setup')}
        </TvButton>
      </Box>
    </Overlay>
  )
}
