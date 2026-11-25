import { brandAssets, brandData } from 'virtual:brand'
import { DEFAULT_PRESETS, parsePresets, type Preset } from './core/presets'

/** Image URLs per background: `dark` for the dark theme, `light` for the light one. */
export interface BrandImage {
  dark: string
  light: string
}

export interface BrandSounds {
  roundStart: string | null
  roundEnd: string | null
}

export interface Brand {
  gymName: string
  primaryColor: string
  logo: BrandImage | null
  mark: BrandImage | null
  /** Recorded sounds; the missing ones are synthesized. */
  sounds: BrandSounds
  presets: Preset[]
  /** Language used until the user picks one in the settings. */
  defaultLanguage: string
}

const HEX_COLOR = /^#[0-9a-f]{6}$/i

function text(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function image(dark: string | null, light: string | null): BrandImage | null {
  const any = dark ?? light
  return any ? { dark: dark ?? any, light: light ?? any } : null
}

function loadBrand(): Brand {
  const raw = (typeof brandData === 'object' && brandData !== null ? brandData : {}) as Record<
    string,
    unknown
  >
  const gymName = text(raw.gymName, 'Tatimer')
  const primary = text(raw.primaryColor, '')
  return {
    gymName,
    primaryColor: HEX_COLOR.test(primary) ? primary : '#2E7D32',
    logo: image(brandAssets.logoDarkBg, brandAssets.logoLightBg),
    mark: image(brandAssets.markDarkBg, brandAssets.markLightBg),
    sounds: {
      roundStart: brandAssets.soundRoundStart,
      roundEnd: brandAssets.soundRoundEnd
    },
    presets: parsePresets(raw.presets) ?? DEFAULT_PRESETS,
    defaultLanguage: text(raw.defaultLanguage, 'it')
  }
}

/** The gym branding from `brand/brand.json`: the only source of gym-specific data. */
export const brand: Brand = loadBrand()
