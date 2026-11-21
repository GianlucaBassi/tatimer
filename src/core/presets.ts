import { DEFAULT_CONFIG, sanitizeConfig, type TimerConfig } from './config'

/**
 * Text shown in the UI that does not live in the app code:
 * - `{ i18nKey }`: a key of the translation files (used by the built-in presets);
 * - a per-language map, e.g. `{ "it": "...", "en": "..." }` in brand.json;
 * - a plain string, used as is in every language (brand.json).
 */
export type LocalizedText = string | { i18nKey: string } | Record<string, string>

export const isI18nKey = (text: LocalizedText): text is { i18nKey: string } =>
  typeof text === 'object' && typeof (text as { i18nKey?: unknown }).i18nKey === 'string'

/** Resolves plain strings and per-language maps; `translate` handles i18n keys. */
export function localize(
  text: LocalizedText,
  lang: string,
  translate: (key: string) => string,
  fallbackLang = 'it'
): string {
  if (typeof text === 'string') return text
  if (isI18nKey(text)) return translate(text.i18nKey)
  const map = text as Record<string, string>
  return map[lang] ?? map[fallbackLang] ?? Object.values(map).find(Boolean) ?? ''
}

export function parseLocalizedText(raw: unknown): LocalizedText | null {
  if (typeof raw === 'string') return raw.trim() || null
  if (typeof raw !== 'object' || raw === null) return null
  const entries = Object.entries(raw).filter(([, v]) => typeof v === 'string' && v.trim()) as [
    string,
    string
  ][]
  return entries.length > 0 ? Object.fromEntries(entries.map(([k, v]) => [k, v.trim()])) : null
}

export interface Preset {
  id: string
  /** Optional: without a name the card is titled after its values. */
  name?: LocalizedText
  config: TimerConfig
}

const preset = (id: string, config: Partial<TimerConfig>, name?: LocalizedText): Preset => ({
  id,
  name,
  config: { ...DEFAULT_CONFIG, ...config }
})

/** Presets used when the brand defines none. */
export const DEFAULT_PRESETS: Preset[] = [
  preset('rounds-4', { workSec: 240, restSec: 90, rounds: 5 }),
  preset('rounds-5', { workSec: 300, restSec: 90, rounds: 5 }),
  preset(
    'open-mat',
    { workSec: 300, restSec: 90, rounds: 5, unlimitedRounds: true },
    { i18nKey: 'presets.openMat' }
  )
]

/** Reads `presets` from brand.json. Returns null when missing or without valid presets. */
export function parsePresets(raw: unknown): Preset[] | null {
  if (!Array.isArray(raw)) return null
  const presets = raw.flatMap((p: unknown, i): Preset[] => {
    if (typeof p !== 'object' || p === null) return []
    const item = p as Record<string, unknown>
    return [
      {
        id: typeof item.id === 'string' && item.id ? item.id : `preset-${i}`,
        name: parseLocalizedText(item.name) ?? undefined,
        config: sanitizeConfig(item.config)
      }
    ]
  })
  return presets.length > 0 ? presets : null
}

/**
 * Applies the user's saved versions (long OK press) to the presets. A saved preset drops its
 * name, so its title always describes its new values.
 */
export function withOverrides(presets: Preset[], overrides: Record<string, TimerConfig>): Preset[] {
  return presets.map((p) => (overrides[p.id] ? { id: p.id, config: overrides[p.id] } : p))
}
