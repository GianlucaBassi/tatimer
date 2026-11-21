import i18next, { type TFunction } from 'i18next'
import { useCallback } from 'react'
import { initReactI18next, useTranslation } from 'react-i18next'
import type { TimerConfig } from '../core/config'
import { localize, type LocalizedText, type Preset } from '../core/presets'
import { en } from './en'
import { it, type Messages } from './it'

// Typed keys: t('setup.start') is checked against it.ts.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: { translation: Messages }
  }
}

/** To add a language, create a file typed as `Messages` (see en.ts) and register it here. */
export const RESOURCES = {
  it: { translation: it },
  en: { translation: en }
}

export type Lang = keyof typeof RESOURCES

export const LANGS = Object.keys(RESOURCES) as Lang[]

export const DEFAULT_LANG: Lang = 'it'

export const isLang = (value: unknown): value is Lang =>
  typeof value === 'string' && value in RESOURCES

export function createI18n(lang: Lang) {
  const instance = i18next.createInstance().use(initReactI18next)
  void instance.init({
    resources: RESOURCES,
    lng: lang,
    fallbackLng: DEFAULT_LANG,
    interpolation: { escapeValue: false },
    initAsync: false
  })
  return instance
}

/** Resolves brand texts and translation keys (`LocalizedText`) in the active language. */
export function useLocalize() {
  const { t, i18n } = useTranslation()
  return useCallback(
    (text: LocalizedText) => localize(text, i18n.language, (key) => t(key as never)),
    [t, i18n]
  )
}

export function formatDuration(seconds: number, t: TFunction): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  if (m === 0) return t('duration.seconds', { s })
  return s === 0 ? t('duration.minutes', { m }) : t('duration.minutesSeconds', { m, s })
}

/** Preset description generated from its values, so it never goes stale. */
export function describeConfig(c: TimerConfig, t: TFunction): string[] {
  if (c.mode === 'stopwatch') return [t('preset.stopwatch')]
  const work = formatDuration(c.workSec, t)
  if (!c.unlimitedRounds && c.rounds === 1) {
    return [c.goldenScore ? t('preset.singleGolden', { work }) : t('preset.single', { work })]
  }
  const parts = [
    c.unlimitedRounds
      ? t('preset.unlimited', { work })
      : t('preset.rounds', { count: c.rounds, work })
  ]
  parts.push(
    c.restSec > 0 ? t('preset.rest', { rest: formatDuration(c.restSec, t) }) : t('preset.noRest')
  )
  if (c.goldenScore) parts.push(t('preset.goldenAtEnd'))
  if (c.unlimitedRounds) parts.push(t('preset.endless'))
  return parts
}

/**
 * Card texts: a named preset shows its name over the full description; an unnamed one is
 * titled after its rounds and length, with rest and the rest below.
 */
export function describePreset(
  preset: Preset,
  t: TFunction,
  localizeText: (text: LocalizedText) => string
): { title: string; subtitle: string } {
  const parts = describeConfig(preset.config, t)
  if (preset.name) return { title: localizeText(preset.name), subtitle: parts.join(' · ') }
  const [first, ...rest] = parts
  return { title: first.charAt(0).toUpperCase() + first.slice(1), subtitle: rest.join(' · ') }
}
