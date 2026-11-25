import AllInclusiveTwoTone from '@mui/icons-material/AllInclusiveTwoTone'
import CloseTwoTone from '@mui/icons-material/CloseTwoTone'
import DeleteTwoTone from '@mui/icons-material/DeleteTwoTone'
import PlayArrowTwoTone from '@mui/icons-material/PlayArrowTwoTone'
import SaveTwoTone from '@mui/icons-material/SaveTwoTone'
import SettingsTwoTone from '@mui/icons-material/SettingsTwoTone'
import VolumeOffTwoTone from '@mui/icons-material/VolumeOffTwoTone'
import { FocusContext, setFocus, useFocusable } from '@noriginmedia/norigin-spatial-navigation'
import Box from '@mui/material/Box'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { adjustConfig, type ConfigField, type TimerConfig } from '../../core/config'
import { formatClock } from '../../core/format'
import { findTwin, type Preset } from '../../core/presets'
import { describePreset, useLocalize } from '../../i18n'
import { useRemote } from '../../remote'
import { BrandLogo, Clock, KeyLegend, RemoteKey } from '../../ui/layout'
import type { Preferences } from '../../storage'
import { Overlay } from '../../ui/overlay'
import { COLORS, fs, iconSize, u } from '../../ui/theme'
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
        gap: 0.9,
        p: 1.3,
        textAlign: 'center',
        bgcolor: 'background.paper',
        borderRadius: u(1.4),
        opacity: disabled ? 0.4 : 1
      }}>
      <Box sx={{ fontSize: fs(6), fontWeight: 700, lineHeight: 1.05 }}>{value}</Box>
      <Box sx={{ fontSize: fs(2.3), color: 'text.secondary' }}>{label}</Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${steps.length}, 1fr)`, gap: 1.2 }}>
        {steps.map((step) => (
          <TvButton
            key={step.id}
            onPress={step.onPress}
            repeat={step.repeat ?? true}
            selected={step.selected}
            disabled={disabled}
            sx={{ height: u(6.6), fontSize: fs(2.7) }}>
            {step.label}
          </TvButton>
        ))}
      </Box>
    </Box>
  )
}

const SAVE_KEY = 'preset-save'

function PresetList({
  presets,
  onStart,
  onDelete
}: {
  presets: Preset[]
  onStart: (config: TimerConfig) => void
  onDelete: (preset: Preset) => void
}) {
  const { t } = useTranslation()
  const localize = useLocalize()
  return (
    <Box
      sx={{
        display: 'grid',
        alignContent: 'start',
        gap: 1.1,
        minHeight: 0,
        overflowY: 'auto',
        scrollbarWidth: 'none',
        // Room for the focus outline and zoom.
        p: 1,
        m: -1
      }}>
      <Box
        sx={{
          pb: 0.6,
          fontSize: fs(2.4),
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
          <Box
            key={preset.id}
            sx={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 1 }}>
            <TvButton
              onPress={() => onStart(preset.config)}
              sx={{
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 0.4,
                py: 1.3,
                px: 2.2,
                textAlign: 'left',
                bgcolor: 'background.paper'
              }}>
              <Box sx={{ fontSize: fs(3.4) }}>{title}</Box>
              {subtitle && (
                <Box sx={{ fontSize: fs(2.6), fontWeight: 400, color: 'text.secondary' }}>
                  {subtitle}
                </Box>
              )}
            </TvButton>
            <TvButton
              tone='ghost'
              label={t('presets.delete', { name: title })}
              onPress={() => onDelete(preset)}
              sx={{ px: 1.6 }}>
              <DeleteTwoTone sx={iconSize(3.6)} />
            </TvButton>
          </Box>
        )
      })}
    </Box>
  )
}

/** Asks before deleting: a preset is gone for good. */
function DeleteOverlay({
  title,
  onConfirm,
  onClose
}: {
  title: string
  onConfirm: () => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const button = { height: u(7), fontSize: fs(2.8) }
  return (
    <Overlay
      title={t('presets.deleteTitle')}
      defaultFocus='delete-cancel'
      onBack={onClose}
      backLabel={t('presets.cancel')}
      width={70}>
      <Box sx={{ fontSize: fs(3.2), color: 'text.secondary' }}>{title}</Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.4, mt: 1 }}>
        <TvButton
          focusKey='delete-cancel'
          onPress={onClose}
          sx={button}>
          <CloseTwoTone sx={iconSize(3)} />
          {t('presets.cancel')}
        </TvButton>
        <TvButton
          onPress={onConfirm}
          sx={{ ...button, color: COLORS.danger }}>
          <DeleteTwoTone sx={iconSize(3)} />
          {t('presets.deleteConfirm')}
        </TvButton>
      </Box>
    </Overlay>
  )
}

interface SetupScreenProps {
  config: TimerConfig
  onChange: (config: TimerConfig) => void
  onStart: (config: TimerConfig) => void
  presets: Preset[]
  onPresetsChange: (presets: Preset[]) => void
  preferences: Preferences
  onPreferencesChange: (change: Partial<Preferences>) => void
}

export function SetupScreen({
  config,
  onChange,
  onStart,
  presets,
  onPresetsChange,
  preferences,
  onPreferencesChange
}: SetupScreenProps) {
  const { t } = useTranslation()
  const localize = useLocalize()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [deleting, setDeleting] = useState<Preset | null>(null)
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

  const titleOf = (preset: Preset) => describePreset(preset, t, localize).title

  const savePreset = () => {
    const twin = findTwin(presets, config)
    if (twin) {
      toast(t('presets.exists', { name: titleOf(twin) }))
      return
    }
    const preset = { id: `preset-${Date.now()}`, config }
    onPresetsChange([...presets, preset])
    toast(t('presets.saved', { name: titleOf(preset) }))
  }

  const deletePreset = (preset: Preset) => {
    onPresetsChange(presets.filter((p) => p.id !== preset.id))
    setDeleting(null)
    toast(t('presets.deleted', { name: titleOf(preset) }))
    // The focused button is gone with the preset.
    window.setTimeout(() => void setFocus(START_KEY))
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
          pb: 3
        }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, height: u(15) }}>
          <BrandLogo height={15} />
          <Box sx={{ flex: 1 }} />
          {!preferences.soundOn && (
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
            gridTemplateColumns: `${u(50)} 1fr`,
            gap: 5.3,
            minHeight: 0
          }}>
          <PresetList
            presets={presets}
            onStart={onStart}
            onDelete={setDeleting}
          />

          <Box sx={{ display: 'grid', alignContent: 'start', gap: 1.8 }}>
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
                sx={{ height: u(6.4), fontSize: fs(2.8) }}>
                {t('setup.modeRounds')}
              </TvButton>
              <TvButton
                tone='ghost'
                selected={stopwatch}
                onPress={() => onChange({ ...config, mode: 'stopwatch' })}
                sx={{ height: u(6.4), fontSize: fs(2.8) }}>
                {t('setup.modeStopwatch')}
              </TvButton>
            </Box>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                rowGap: 1.8,
                columnGap: 2.5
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

            <Box sx={{ display: 'grid', gridTemplateColumns: `1fr ${u(10)}`, gap: 1.8 }}>
              <TvButton
                tone='primary'
                focusKey={START_KEY}
                onPress={() => onStart(config)}
                sx={{ height: u(8.4), fontSize: fs(4), gap: 1.8 }}>
                <PlayArrowTwoTone sx={iconSize(5)} />
                {t('setup.start')}
              </TvButton>
              <TvButton
                focusKey={SAVE_KEY}
                label={t('presets.save')}
                onPress={savePreset}
                sx={{ height: u(8.4) }}>
                <SaveTwoTone sx={iconSize(4.6)} />
              </TvButton>
            </Box>
          </Box>
        </Box>

        <KeyLegend
          items={[
            [RemoteKey.arrows, t('setup.legend.move')],
            [t('keys.ok'), t('setup.legend.select')],
            [RemoteKey.playPause, t('setup.legend.start')],
            [RemoteKey.menu, t('setup.legend.settings')]
          ]}
        />
      </Box>

      {deleting && (
        <DeleteOverlay
          title={titleOf(deleting)}
          onConfirm={() => deletePreset(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
      {settingsOpen && (
        <SettingsOverlay
          preferences={preferences}
          onChange={onPreferencesChange}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </FocusContext.Provider>
  )
}
