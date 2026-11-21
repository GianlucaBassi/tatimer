import { brandAssets, brandData } from 'virtual:brand'
import { DEFAULT_PRESETS, parsePresets, type Preset } from './core/presets'

/** Image URLs per background: `dark` for the dark theme, `light` for the light one. */
export interface BrandImage {
  dark: string
  light: string
}

export interface Brand {
  gymName: string
  appName: string
  primaryColor: string
  logo: BrandImage | null
  mark: BrandImage | null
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
    appName: text(raw.appName, gymName),
    primaryColor: HEX_COLOR.test(primary) ? primary : '#2E7D32',
    logo: image(brandAssets.logoDarkBg, brandAssets.logoLightBg),
    mark: image(brandAssets.markDarkBg, brandAssets.markLightBg),
    presets: parsePresets(raw.presets) ?? DEFAULT_PRESETS,
    defaultLanguage: text(raw.defaultLanguage, 'it')
  }
}

/** The gym branding from `brand/brand.json`: the only source of gym-specific data. */
export const brand: Brand = loadBrand()
