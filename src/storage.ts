import { sanitizeConfig, type TimerConfig } from './core/config'
import { TEXT_SCALES, type TextScale, type ThemeMode } from './ui/theme'

/** localStorage. Failures are ignored: the app works without storage. */

const key = (name: string) => `tatimer.${name}.v1`

function read(name: string): unknown {
  try {
    const raw = localStorage.getItem(key(name))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function write(name: string, value: unknown): void {
  try {
    localStorage.setItem(key(name), JSON.stringify(value))
  } catch {
    // Storage full or blocked: settings simply won't persist.
  }
}

export function loadConfig(): TimerConfig | null {
  const raw = read('config')
  return raw ? sanitizeConfig(raw) : null
}

export function saveConfig(config: TimerConfig): void {
  write('config', config)
}

export function loadPresetOverrides(): Record<string, TimerConfig> {
  const raw = read('presets')
  if (typeof raw !== 'object' || raw === null) return {}
  return Object.fromEntries(Object.entries(raw).map(([id, c]) => [id, sanitizeConfig(c)]))
}

export function savePresetOverrides(overrides: Record<string, TimerConfig>): void {
  write('presets', overrides)
}

export function loadLanguage(): string | null {
  const raw = read('language')
  return typeof raw === 'string' ? raw : null
}

export function saveLanguage(lang: string): void {
  write('language', lang)
}

export interface Preferences {
  soundOn: boolean
  themeMode: ThemeMode
  textScale: TextScale
}

export function loadPreferences(): Preferences {
  const raw = read('preferences')
  const p = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Preferences>
  return {
    soundOn: p.soundOn !== false,
    themeMode: p.themeMode === 'light' ? 'light' : 'dark',
    textScale: TEXT_SCALES.find((s) => s === p.textScale) ?? 1
  }
}

export function savePreferences(preferences: Preferences): void {
  write('preferences', preferences)
}
