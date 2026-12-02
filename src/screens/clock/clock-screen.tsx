import KeyboardArrowDownTwoTone from '@mui/icons-material/KeyboardArrowDownTwoTone'
import KeyboardArrowUpTwoTone from '@mui/icons-material/KeyboardArrowUpTwoTone'
import Box from '@mui/material/Box'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { clockOffset } from '../../core/format'
import { useRemote } from '../../remote'
import {
  BrandLogo,
  KeyLegend,
  LEGEND_POSITION,
  RemoteKey,
  setClockOffset,
  timeOfDay
} from '../../ui/layout'
import { fs, iconSize, u } from '../../ui/theme'

type Field = 'hours' | 'minutes'

const LIMIT: Record<Field, number> = { hours: 24, minutes: 60 }
const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Time check, at start-up and from settings. OK confirms the time shown, the arrows correct it
 * (seconds are kept), and the correction applies to every clock in the app.
 */
export function ClockScreen({ onConfirm }: { onConfirm: () => void }) {
  const { t } = useTranslation()
  const [field, setField] = useState<Field>('hours')
  // Follows the device clock until the user changes something.
  const [edited, setEdited] = useState<{ hours: number; minutes: number } | null>(null)
  const [now, setNow] = useState(timeOfDay)

  useEffect(() => {
    if (edited) return undefined
    const id = window.setInterval(() => setNow(timeOfDay()), 1000)
    return () => window.clearInterval(id)
  }, [edited])

  const value = edited ?? { hours: now.getHours(), minutes: now.getMinutes() }
  const change = (f: Field, delta: number) =>
    setEdited({ ...value, [f]: (value[f] + delta + LIMIT[f]) % LIMIT[f] })
  const confirm = () => {
    if (edited) setClockOffset(clockOffset(new Date(), edited.hours, edited.minutes))
    onConfirm()
  }

  useRemote((e) => {
    switch (e.key) {
      case 'up':
      case 'down':
        change(field, e.key === 'up' ? 1 : -1)
        break
      case 'left':
      case 'right':
        if (!e.repeat) setField(field === 'hours' ? 'minutes' : 'hours')
        break
      case 'ok':
      case 'playPause':
        if (!e.repeat) confirm()
        break
      default:
        return false
    }
    return true
  })

  const part = (f: Field) => {
    const active = field === f
    const arrow = (delta: number) => {
      const Icon = delta > 0 ? KeyboardArrowUpTwoTone : KeyboardArrowDownTwoTone
      return (
        <Box
          component='button'
          aria-label={t(delta > 0 ? 'clock.increase' : 'clock.decrease')}
          onClick={() => {
            setField(f)
            change(f, delta)
          }}
          sx={{
            display: 'grid',
            placeItems: 'center',
            p: 0,
            border: 0,
            bgcolor: 'transparent',
            color: active ? 'primary.main' : 'text.secondary',
            cursor: 'pointer'
          }}>
          <Icon sx={iconSize(10)} />
        </Box>
      )
    }
    return (
      <Box sx={{ display: 'grid', justifyItems: 'center' }}>
        {arrow(1)}
        <Box
          onClick={() => setField(f)}
          sx={{
            px: 2,
            fontSize: u(24),
            fontWeight: 700,
            lineHeight: 1.1,
            borderRadius: u(2),
            outline: active ? `${u(0.6)} solid` : 'none',
            outlineColor: 'primary.main'
          }}>
          {pad(value[f])}
        </Box>
        {arrow(-1)}
      </Box>
    )
  }

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        display: 'grid',
        placeContent: 'center',
        justifyItems: 'center',
        gap: 3,
        pb: 8
      }}>
      <Box sx={{ position: 'absolute', top: u(4.5), left: u(7) }}>
        <BrandLogo height={15} />
      </Box>
      <Box sx={{ fontSize: fs(5), fontWeight: 700 }}>{t('clock.title')}</Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        {part('hours')}
        <Box sx={{ fontSize: u(24), fontWeight: 700, lineHeight: 1.1 }}>:</Box>
        {part('minutes')}
      </Box>
      <Box sx={{ fontSize: fs(3), color: 'text.secondary' }}>{t('clock.hint')}</Box>
      <KeyLegend
        items={[
          [RemoteKey.upDown, t('clock.legend.change')],
          [RemoteKey.leftRight, t('clock.legend.field')],
          [t('keys.ok'), t('clock.legend.confirm')]
        ]}
        sx={LEGEND_POSITION}
      />
    </Box>
  )
}
