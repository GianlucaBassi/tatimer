import CloseTwoTone from '@mui/icons-material/CloseTwoTone'
import ContrastTwoTone from '@mui/icons-material/ContrastTwoTone'
import DarkModeTwoTone from '@mui/icons-material/DarkModeTwoTone'
import FormatSizeTwoTone from '@mui/icons-material/FormatSizeTwoTone'
import LightModeTwoTone from '@mui/icons-material/LightModeTwoTone'
import ScheduleTwoTone from '@mui/icons-material/ScheduleTwoTone'
import TranslateTwoTone from '@mui/icons-material/TranslateTwoTone'
import VolumeOffTwoTone from '@mui/icons-material/VolumeOffTwoTone'
import VolumeUpTwoTone from '@mui/icons-material/VolumeUpTwoTone'
import Box from '@mui/material/Box'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LANGS, RESOURCES } from '../../i18n'
import { Overlay } from '../../ui/overlay'
import type { Preferences } from '../../storage'
import { clampTextScale, fs, iconSize, TEXT_SCALE, u } from '../../ui/theme'
import { TvButton } from '../../ui/tv-button'

const button = { height: u(7), fontSize: fs(2.8) }
const buttonIcon = iconSize(3)

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 2fr', alignItems: 'center', gap: 2.7 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          fontSize: fs(2.8),
          whiteSpace: 'nowrap',
          color: 'text.secondary'
        }}>
        {icon}
        {label}
      </Box>
      <Box sx={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: '1fr', gap: 1.4 }}>
        {children}
      </Box>
    </Box>
  )
}

interface SettingsOverlayProps {
  preferences: Preferences
  onChange: (change: Partial<Preferences>) => void
  onAdjustClock: () => void
  onClose: () => void
}

const THEME_ICONS = { dark: DarkModeTwoTone, light: LightModeTwoTone }

export function SettingsOverlay({
  preferences,
  onChange,
  onAdjustClock,
  onClose
}: SettingsOverlayProps) {
  const { t, i18n } = useTranslation()
  const { soundOn, themeMode, textScale } = preferences
  return (
    <Overlay
      title={t('settings.title')}
      defaultFocus='settings-close'
      onBack={onClose}
      backLabel={t('settings.close')}
      width={104}>
      <Row
        icon={<VolumeUpTwoTone sx={iconSize(3.4)} />}
        label={t('settings.sound')}>
        <TvButton
          tone='ghost'
          selected={soundOn}
          onPress={() => onChange({ soundOn: true })}
          sx={button}>
          <VolumeUpTwoTone sx={buttonIcon} />
          {t('settings.on')}
        </TvButton>
        <TvButton
          tone='ghost'
          selected={!soundOn}
          onPress={() => onChange({ soundOn: false })}
          sx={button}>
          <VolumeOffTwoTone sx={buttonIcon} />
          {t('settings.off')}
        </TvButton>
      </Row>
      <Row
        icon={<ContrastTwoTone sx={iconSize(3.4)} />}
        label={t('settings.theme')}>
        {(['dark', 'light'] as const).map((mode) => {
          const Icon = THEME_ICONS[mode]
          return (
            <TvButton
              key={mode}
              tone='ghost'
              selected={themeMode === mode}
              onPress={() => onChange({ themeMode: mode })}
              sx={button}>
              <Icon sx={buttonIcon} />
              {t(`settings.${mode}`)}
            </TvButton>
          )
        })}
      </Row>
      <Row
        icon={<FormatSizeTwoTone sx={iconSize(3.4)} />}
        label={t('settings.textSize')}>
        <TvButton
          onPress={() => onChange({ textScale: clampTextScale(textScale - TEXT_SCALE.step) })}
          sx={button}>
          {t('settings.textSmaller')}
        </TvButton>
        <Box sx={{ alignSelf: 'center', fontSize: fs(3.4), fontWeight: 700 }}>
          {t('settings.percent', { value: Math.round(textScale * 100) })}
        </Box>
        <TvButton
          onPress={() => onChange({ textScale: clampTextScale(textScale + TEXT_SCALE.step) })}
          sx={button}>
          {t('settings.textLarger')}
        </TvButton>
      </Row>
      <Row
        icon={<TranslateTwoTone sx={iconSize(3.4)} />}
        label={t('settings.language')}>
        {LANGS.map((lang) => (
          <TvButton
            key={lang}
            tone='ghost'
            selected={i18n.language === lang}
            onPress={() => void i18n.changeLanguage(lang)}
            sx={button}>
            {RESOURCES[lang].translation.languageName}
          </TvButton>
        ))}
      </Row>
      <Row
        icon={<ScheduleTwoTone sx={iconSize(3.4)} />}
        label={t('settings.time')}>
        <TvButton
          onPress={onAdjustClock}
          sx={button}>
          <ScheduleTwoTone sx={buttonIcon} />
          {t('settings.adjustTime')}
        </TvButton>
      </Row>
      <TvButton
        focusKey='settings-close'
        onPress={onClose}
        sx={{ ...button, mt: 1 }}>
        <CloseTwoTone sx={buttonIcon} />
        {t('settings.close')}
      </TvButton>
    </Overlay>
  )
}
