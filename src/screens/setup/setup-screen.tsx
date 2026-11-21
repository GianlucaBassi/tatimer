import AllInclusiveTwoTone from '@mui/icons-material/AllInclusiveTwoTone'
import PlayArrowTwoTone from '@mui/icons-material/PlayArrowTwoTone'
import SettingsTwoTone from '@mui/icons-material/SettingsTwoTone'
import VolumeOffTwoTone from '@mui/icons-material/VolumeOffTwoTone'
import { FocusContext, setFocus, useFocusable } from '@noriginmedia/norigin-spatial-navigation'
import Box from '@mui/material/Box'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { adjustConfig, type ConfigField, type TimerConfig } from '../../core/config'
import { formatClock } from '../../core/format'
import type { Preset } from '../../core/presets'
import { describePreset, useLocalize } from '../../i18n'
import { useRemote } from '../../remote'
import { BrandLogo, Clock, KeyLegend, RemoteKey } from '../../ui/layout'
import { iconSize, PORTRAIT, u, type ThemeMode } from '../../ui/theme'
import { TvButton } from '../../ui/tv-button'
import { SettingsOverlay } from './settings-overlay'

const START_KEY = 'setup-start'

interface Step {
  id: string
  label: ReactNode
  onPress: () => void
  selected?: boolean
  repeat?: boolean
}

function StepperCard({
  label,
  value,
  steps,
  disabled
}: {
  label: string
  value: ReactNode
  steps: Step[]
  disabled?: boolean
}) {
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 1.2,
        p: 1.6,
        textAlign: 'center',
        bgcolor: 'background.paper',
        borderRadius: u(1.4),
        opacity: disabled ? 0.4 : 1
      }}>
      <Box sx={{ fontSize: u(6), fontWeight: 500, lineHeight: 1.05 }}>{value}</Box>
      <Box sx={{ fontSize: u(2.3), color: 'text.secondary' }}>{label}</Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${steps.length}, 1fr)`, gap: 1.2 }}>
        {steps.map((step) => (
          <TvButton
            key={step.id}
            onPress={step.onPress}
            repeat={step.repeat ?? true}
            selected={step.selected}
            disabled={disabled}
            sx={{ height: u(6.6), fontSize: u(2.7) }}>
            {step.label}
          </TvButton>
        ))}
      </Box>
    </Box>
  )
}

function PresetList({
  presets,
  onStart,
  onSave
}: {
  presets: Preset[]
  onStart: (config: TimerConfig) => void
  onSave: (preset: Preset) => void
}) {
  const { t } = useTranslation()
  const localize = useLocalize()
  return (
    <Box sx={{ display: 'grid', alignContent: 'start', gap: 1.1 }}>
      <Box
        sx={{
          pb: 0.6,
          fontSize: u(2),
          letterSpacing: u(0.35),
          textTransform: 'uppercase',
          color: 'primary.main',
          borderBottom: `${u(0.35)} solid`
        }}>
        {t('presets.title')}
      </Box>
      {presets.map((preset) => {
        const { title, subtitle } = describePreset(preset, t, localize)
        return (
          <TvButton
            key={preset.id}
            onPress={() => onStart(preset.config)}
            onLongPress={() => onSave(preset)}
            sx={{
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: 0.3,
              py: 1.1,
              px: 2,
              textAlign: 'left',
              bgcolor: 'background.paper'
            }}>
            <Box sx={{ fontSize: u(2.7) }}>{title}</Box>
            {subtitle && (
              <Box sx={{ fontSize: u(2), fontWeight: 400, color: 'text.secondary' }}>
                {subtitle}
              </Box>
            )}
          </TvButton>
        )
      })}
    </Box>
  )
}

interface SetupScreenProps {
  config: TimerConfig
  onChange: (config: TimerConfig) => void
  onStart: (config: TimerConfig) => void
  presets: Preset[]
  onSavePreset: (preset: Preset, config: TimerConfig) => void
  soundOn: boolean
  onSoundChange: (on: boolean) => void
  themeMode: ThemeMode
  onThemeModeChange: (mode: ThemeMode) => void
}

export function SetupScreen({
  config,
  onChange,
  onStart,
  presets,
  onSavePreset,
  soundOn,
  onSoundChange,
  themeMode,
  onThemeModeChange
}: SetupScreenProps) {
  const { t } = useTranslation()
  const localize = useLocalize()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { ref, focusKey } = useFocusable({ focusKey: 'setup' })

  useEffect(() => {
    void setFocus(START_KEY)
  }, [])

  useRemote((e) => {
    if (e.key === 'playPause') onStart(config)
    else if (e.key === 'menu') setSettingsOpen(true)
    else return false
    return true
  })

  const stopwatch = config.mode === 'stopwatch'
  const step = (field: ConfigField, delta: number, label: string): Step => ({
    id: label,
    label,
    onPress: () => onChange(adjustConfig(config, field, delta))
  })
  const timeSteps = (field: 'workSec' | 'restSec') => [
    step(field, -60, t('steps.minus1m')),
    step(field, -30, t('steps.minus30s')),
    step(field, 30, t('steps.plus30s')),
    step(field, 60, t('steps.plus1m'))
  ]
  const unlimitedIcon = (size: number) => (
    <AllInclusiveTwoTone
      aria-label={t('setup.unlimited')}
      sx={iconSize(size)}
    />
  )

  const savePreset = (preset: Preset) => {
    onSavePreset(preset, config)
    const { title } = describePreset({ id: preset.id, config }, t, localize)
    toast(t('setup.presetSaved', { name: title }))
  }

  return (
    <FocusContext.Provider value={focusKey}>
      <Box
        ref={ref}
        sx={{
          position: 'fixed',
          inset: 0,
          display: 'grid',
          gridTemplateRows: 'auto minmax(0, 1fr) auto',
          gap: 2.5,
          pt: 4.5,
          px: 7,
          pb: 3,
          [PORTRAIT]: { px: 3 }
        }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, height: u(9) }}>
          <BrandLogo height={8} />
          <Box sx={{ flex: 1 }} />
          {!soundOn && (
            <VolumeOffTwoTone
              aria-label={t('setup.soundOff')}
              sx={{ ...iconSize(4), color: 'text.secondary' }}
            />
          )}
          <TvButton
            tone='ghost'
            label={t('settings.title')}
            onPress={() => setSettingsOpen(true)}
            sx={{ p: 1 }}>
            <SettingsTwoTone sx={iconSize(4.4)} />
          </TvButton>
          <Clock size={7} />
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: `${u(42)} 1fr`,
            gap: 5.3,
            minHeight: 0,
            [PORTRAIT]: {
              gridTemplateColumns: '1fr',
              alignContent: 'start',
              overflowY: 'auto',
              scrollbarWidth: 'none'
            }
          }}>
          <PresetList
            presets={presets}
            onStart={onStart}
            onSave={savePreset}
          />

          <Box sx={{ display: 'grid', alignContent: 'start', gap: 2.2, [PORTRAIT]: { order: -1 } }}>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 1.4,
                p: 0.8,
                bgcolor: 'background.paper',
                borderRadius: u(1.4)
              }}>
              <TvButton
                tone='ghost'
                selected={!stopwatch}
                onPress={() => onChange({ ...config, mode: 'rounds' })}
                sx={{ height: u(6.4), fontSize: u(2.8) }}>
                {t('setup.modeRounds')}
              </TvButton>
              <TvButton
                tone='ghost'
                selected={stopwatch}
                onPress={() => onChange({ ...config, mode: 'stopwatch' })}
                sx={{ height: u(6.4), fontSize: u(2.8) }}>
                {t('setup.modeStopwatch')}
              </TvButton>
            </Box>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                rowGap: 2.2,
                columnGap: 2.5,
                [PORTRAIT]: { gridTemplateColumns: '1fr' }
              }}>
              <StepperCard
                label={t('setup.work')}
                value={formatClock(config.workSec)}
                steps={timeSteps('workSec')}
                disabled={stopwatch}
              />
              <StepperCard
                label={t('setup.rest')}
                value={formatClock(config.restSec)}
                steps={timeSteps('restSec')}
                disabled={stopwatch}
              />
              <StepperCard
                label={t('setup.rounds')}
                value={config.unlimitedRounds ? unlimitedIcon(6) : config.rounds}
                disabled={stopwatch}
                steps={[
                  step('rounds', -1, t('steps.minus1')),
                  step('rounds', 1, t('steps.plus1')),
                  {
                    id: 'unlimited',
                    label: unlimitedIcon(3.4),
                    onPress: () =>
                      onChange({ ...config, unlimitedRounds: !config.unlimitedRounds }),
                    selected: config.unlimitedRounds,
                    repeat: false
                  }
                ]}
              />
              <StepperCard
                label={t('setup.prep')}
                value={t('duration.seconds', { s: config.prepSec })}
                steps={[
                  step('prepSec', -5, t('steps.minus5s')),
                  step('prepSec', 5, t('steps.plus5s'))
                ]}
              />
            </Box>

            <TvButton
              tone='primary'
              focusKey={START_KEY}
              onPress={() => onStart(config)}
              sx={{ height: u(9), fontSize: u(4), gap: 1.8 }}>
              <PlayArrowTwoTone sx={iconSize(5)} />
              {t('setup.start')}
            </TvButton>
          </Box>
        </Box>

        <KeyLegend
          items={[
            [RemoteKey.arrows, t('setup.legend.move')],
            [t('keys.ok'), t('setup.legend.select')],
            [t('keys.holdOk'), t('setup.legend.savePreset')],
            [RemoteKey.playPause, t('setup.legend.start')],
            [RemoteKey.menu, t('setup.legend.settings')]
          ]}
        />
      </Box>

      {settingsOpen && (
        <SettingsOverlay
          soundOn={soundOn}
          onSoundChange={onSoundChange}
          themeMode={themeMode}
          onThemeModeChange={onThemeModeChange}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </FocusContext.Provider>
  )
}
