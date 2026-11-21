import CssBaseline from '@mui/material/CssBaseline'
import { ThemeProvider } from '@mui/material/styles'
import { useEffect, useMemo, useState } from 'react'
import { Toaster } from 'sonner'
import { brand } from './brand'
import { DEFAULT_CONFIG, type TimerConfig } from './core/config'
import { withOverrides, type Preset } from './core/presets'
import { SetupScreen } from './screens/setup/setup-screen'
import { TimerScreen } from './screens/timer/timer-screen'
import * as settings from './storage'
import { Stage } from './ui/layout'
import { COLORS, createTvTheme, u, type ThemeMode } from './ui/theme'

const initialConfig = () => settings.loadConfig() ?? brand.presets[0]?.config ?? DEFAULT_CONFIG

export function App() {
  const [config, setConfig] = useState(initialConfig)
  const [overrides, setOverrides] = useState(settings.loadPresetOverrides)
  const [soundOn, setSoundOn] = useState(settings.loadSoundEnabled)
  const [themeMode, setThemeMode] = useState(settings.loadThemeMode)
  const theme = useMemo(() => createTvTheme(brand.primaryColor, themeMode), [themeMode])
  // A new key remounts the timer screen, so "start again" gets a fresh session.
  const [session, setSession] = useState<{ config: TimerConfig; key: number } | null>(null)

  useEffect(() => settings.saveConfig(config), [config])

  const start = (c: TimerConfig) => {
    setConfig(c)
    setSession({ config: c, key: Date.now() })
  }

  const savePreset = (preset: Preset, c: TimerConfig) => {
    const next = { ...overrides, [preset.id]: c }
    setOverrides(next)
    settings.savePresetOverrides(next)
  }

  const changeSound = (on: boolean) => {
    setSoundOn(on)
    settings.saveSoundEnabled(on)
  }

  const changeThemeMode = (mode: ThemeMode) => {
    setThemeMode(mode)
    settings.saveThemeMode(mode)
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Stage>
        {session ? (
          <TimerScreen
            key={session.key}
            config={session.config}
            soundOn={soundOn}
            onExit={() => setSession(null)}
            onRestart={() => start(session.config)}
          />
        ) : (
          <SetupScreen
            config={config}
            onChange={setConfig}
            onStart={start}
            presets={withOverrides(brand.presets, overrides)}
            onSavePreset={savePreset}
            soundOn={soundOn}
            onSoundChange={changeSound}
            themeMode={themeMode}
            onThemeModeChange={changeThemeMode}
          />
        )}
      </Stage>
      <Toaster
        position='bottom-center'
        offset={u(10)}
        theme={themeMode}
        toastOptions={{
          style: {
            width: 'auto',
            padding: `${u(1.8)} ${u(4.3)}`,
            fontSize: u(2.8),
            color: COLORS.text,
            background: COLORS.surfaceHi,
            border: 'none'
          }
        }}
      />
    </ThemeProvider>
  )
}
