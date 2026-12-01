import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Toaster } from 'sonner'
import { brand } from './brand'
import { DEFAULT_CONFIG, type TimerConfig } from './core/config'
import type { Preset } from './core/presets'
import { ClockScreen } from './screens/clock/clock-screen'
import { SetupScreen } from './screens/setup/setup-screen'
import { TimerScreen } from './screens/timer/timer-screen'
import * as settings from './storage'
import { setClockOffset, Stage } from './ui/layout'
import { COLORS, createTvTheme, fs, u } from './ui/theme'

const initialConfig = () => settings.loadConfig() ?? brand.presets[0]?.config ?? DEFAULT_CONFIG

export function App() {
  const [config, setConfig] = useState(initialConfig)
  const [presets, setPresets] = useState(() => settings.loadPresets() ?? brand.presets)
  const [preferences, setPreferences] = useState(settings.loadPreferences)
  const { themeMode, textScale } = preferences
  const theme = useMemo(
    () => createTvTheme(brand.primaryColor, themeMode, textScale),
    [themeMode, textScale]
  )
  // A new key remounts the timer screen, so "start again" gets a fresh session.
  // TVs and Fire TV Sticks offline keep the wrong time: it is checked at every start.
  const [clockChecked, setClockChecked] = useState(false)
  const [session, setSession] = useState<{ config: TimerConfig; key: number } | null>(null)

  useEffect(() => settings.saveConfig(config), [config])

  const start = (c: TimerConfig) => {
    setConfig(c)
    setSession({ config: c, key: Date.now() })
  }

  const changePresets = (next: Preset[]) => {
    setPresets(next)
    settings.savePresets(next)
  }

  const changePreferences = (change: Partial<settings.Preferences>) => {
    const next = { ...preferences, ...change }
    setPreferences(next)
    settings.savePreferences(next)
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Stage>
        {!clockChecked ? (
          <ClockScreen
            onConfirm={(offset) => {
              setClockOffset(offset)
              setClockChecked(true)
            }}
          />
        ) : session ? (
          <TimerScreen
            key={session.key}
            config={session.config}
            preferences={preferences}
            onExit={() => setSession(null)}
            onRestart={() => start(session.config)}
          />
        ) : (
          <SetupScreen
            config={config}
            onChange={setConfig}
            onStart={start}
            presets={presets}
            onPresetsChange={changePresets}
            preferences={preferences}
            onPreferencesChange={changePreferences}
          />
        )}
      </Stage>
      <Toaster
        position='bottom-center'
        offset={u(10)}
        theme={themeMode}
        // Room for one-line messages; each toast shrinks to its text and stays centered.
        style={{ '--width': u(110) } as CSSProperties}
        toastOptions={{
          style: {
            width: 'fit-content',
            left: 0,
            right: 0,
            marginInline: 'auto',
            padding: `${u(1.8)} ${u(4.3)}`,
            fontSize: fs(2.8),
            color: COLORS.text,
            background: COLORS.surfaceHi,
            border: 'none'
          }
        }}
      />
    </ThemeProvider>
  )
}
