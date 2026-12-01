import { createTheme } from '@mui/material/styles'
import type { TimerView } from '../core/engine'

/**
 * Stage unit: 1% of the stage height (`--u`). Every size is a multiple of it, so the
 * layout keeps its proportions on any screen. Theme spacing uses it too: `p: 2` = u(2).
 */
export const u = (n: number) => `calc(var(--u) * ${n})`
export const iconSize = (n: number) => ({ fontSize: u(n) })
/** Font size: the stage unit times the user's text size (see TEXT_SCALE). */
export const fs = (n: number) => `calc(var(--u) * ${n} * var(--text-scale))`

/** Text size range in the settings; above 1.3 the setup screen no longer fits. */
export const TEXT_SCALE = { min: 0.9, max: 1.3, step: 0.1 }

/** Keeps a text size in range, on a 10% step (no float drift after repeated steps). */
export const clampTextScale = (scale: number) =>
  Math.min(TEXT_SCALE.max, Math.max(TEXT_SCALE.min, Math.round(scale * 10) / 10))

export type ThemeMode = 'dark' | 'light'

const PALETTES = {
  dark: {
    bg: '#0e1013',
    surface: '#1b1e23',
    surfaceHi: '#2c3038',
    focus: '#454b56',
    track: '#24272c',
    text: '#ececec',
    muted: '#9a9a9a',
    dim: '#6f7378',
    key: '#bbbbbb',
    danger: '#f09595',
    outline: '#ffffff',
    scrim: 'rgba(8, 9, 11, 0.78)',
    letterbox: '#000000',
    // Phase colors are tuned for dark backgrounds: darkened as text on light ones.
    phaseTextFilter: 'none'
  },
  light: {
    bg: '#eef0f3',
    surface: '#ffffff',
    surfaceHi: '#dfe3e8',
    focus: '#c9cfd7',
    track: '#dadee4',
    text: '#16181c',
    muted: '#5c636d',
    dim: '#a3aab3',
    key: '#454b56',
    danger: '#c62828',
    outline: '#16181c',
    scrim: 'rgba(22, 24, 28, 0.45)',
    letterbox: '#d3d7dc',
    phaseTextFilter: 'brightness(0.72)'
  }
} as const satisfies Record<ThemeMode, Record<string, string>>

type ColorName = keyof typeof PALETTES.dark

/** Theme colors as CSS variables (set in CssBaseline), so they follow the active theme. */
export const COLORS = Object.fromEntries(
  Object.keys(PALETTES.dark).map((name) => [name, `var(--c-${name})`])
) as Record<ColorName, string>

// Phase colors never depend on the brand, so their meaning is the same in every gym.
type RGB = readonly [number, number, number]

const PHASE_RGB = {
  prep: [239, 159, 39],
  rest: [55, 138, 221],
  gold: [224, 181, 47],
  danger: [226, 75, 74],
  neutral: [154, 154, 154]
} as const satisfies Record<string, RGB>

export const rgba = (c: RGB, alpha = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`

function hslToRgb(h: number, s: number, l: number): RGB {
  const k = (n: number) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)]
}

/** Work ring: green when full, yellow at half, red when empty, blended continuously. */
function workRgb(fraction: number): RGB {
  const f = Math.min(1, Math.max(0, fraction))
  const hue = f >= 0.5 ? 50 + ((f - 0.5) / 0.5) * 75 : 2 + (f / 0.5) * 48
  return hslToRgb(hue, 0.72, 0.5)
}

export const isFinalSeconds = (v: TimerView) => v.phase === 'work' && v.seconds <= 10

export function phaseRgb(v: TimerView): RGB {
  switch (v.phase) {
    case 'prep':
      return PHASE_RGB.prep
    case 'work':
      return isFinalSeconds(v) ? PHASE_RGB.danger : workRgb(v.fraction)
    case 'rest':
      return PHASE_RGB.rest
    case 'golden':
    case 'stopwatch':
      return PHASE_RGB.gold
    case 'timeUp':
      return PHASE_RGB.danger
    default:
      return PHASE_RGB.neutral
  }
}

const FOCUSED = '&:focus, &[data-focused]'

export function createTvTheme(primary: string, mode: ThemeMode, textScale: number) {
  const colors = PALETTES[mode]
  return createTheme({
    spacing: (n: number) => u(n),
    palette: {
      mode,
      primary: { main: primary },
      background: { default: colors.bg, paper: colors.surface },
      text: { primary: colors.text, secondary: colors.muted }
    },
    typography: { fontFamily: '"Atkinson Hyperlegible Next", system-ui, sans-serif' },
    components: {
      // TvButton is the only ButtonBase in the app: its look lives here.
      MuiButtonBase: {
        // Ripples are pointless on a TV and cost frames on low-end sticks.
        defaultProps: { disableRipple: true, disableTouchRipple: true },
        styleOverrides: {
          root: {
            gap: u(1),
            borderRadius: u(1),
            color: COLORS.text,
            backgroundColor: COLORS.surfaceHi,
            fontFamily: 'inherit',
            fontWeight: 700,
            transition: 'background-color 90ms',
            '&[data-tone="ghost"]': { backgroundColor: 'transparent', color: COLORS.muted },
            // `data-focused` comes from the navigation library: focus shows even without window focus.
            // Drawn inside the button, without zoom: focus never sticks out of the layout.
            [FOCUSED]: {
              outline: `${u(0.5)} solid ${COLORS.outline}`,
              outlineOffset: u(-0.9),
              backgroundColor: COLORS.focus
            },
            '&[data-tone="primary"], &[aria-pressed="true"]': {
              color: '#fff',
              backgroundColor: primary,
              [FOCUSED]: { backgroundColor: primary, filter: 'brightness(1.18)' }
            },
            '&.Mui-disabled': { opacity: 0.3 }
          }
        }
      },
      MuiCssBaseline: {
        styleOverrides: {
          ':root': {
            ...Object.fromEntries(Object.entries(colors).map(([name, c]) => [`--c-${name}`, c])),
            '--u': 'min(1vh, 0.5625vw)',
            '--text-scale': textScale
          },
          'html, body, #root': { height: '100%', overflow: 'hidden', background: COLORS.bg },
          body: { userSelect: 'none', fontVariantNumeric: 'tabular-nums' },
          '@keyframes tt-blink': { from: { opacity: 1 }, to: { opacity: 0.3 } },
          '.tt-blink': { animation: 'tt-blink 0.5s ease-in-out infinite alternate' }
        }
      }
    }
  })
}
