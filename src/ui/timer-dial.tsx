import { COLORS } from './theme'

const RADIUS = 88
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

interface TimerDialProps {
  fraction: number
  color: string
  time: string
  roundLabel: string | null
  phaseLabel: string
  nextLabel: string | null
  blink: boolean
  paused: boolean
}

/** Progress ring with round, time, phase and what comes next. SVG, so it scales with the stage. */
export function TimerDial({
  fraction,
  color,
  time,
  roundLabel,
  phaseLabel,
  nextLabel,
  blink,
  paused
}: TimerDialProps) {
  const fill = Math.min(1, Math.max(0, fraction))
  const blinkClass = blink ? 'tt-blink' : undefined
  return (
    <svg
      viewBox='0 0 200 200'
      style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}
      role='timer'>
      <circle
        cx='100'
        cy='100'
        r={RADIUS}
        fill='none'
        stroke={COLORS.track}
        strokeWidth='10'
      />
      {fill > 0.002 && (
        <circle
          cx='100'
          cy='100'
          r={RADIUS}
          fill='none'
          stroke={color}
          strokeWidth='10'
          strokeLinecap='round'
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - fill)}
          transform='rotate(-90 100 100)'
          opacity={paused ? 0.45 : 1}
          className={blinkClass}
          style={{ transition: 'stroke-dashoffset 120ms linear' }}
        />
      )}
      {roundLabel && (
        <text
          x='100'
          y='60'
          textAnchor='middle'
          fontSize='15'
          fontWeight='700'
          fill={COLORS.text}
          letterSpacing='1'>
          {roundLabel}
        </text>
      )}
      <text
        x='100'
        y='119'
        textAnchor='middle'
        fontSize={time.length > 5 ? 40 : 54}
        fontWeight='700'
        fill={COLORS.text}
        opacity={paused ? 0.6 : 1}
        className={blinkClass}>
        {time}
      </text>
      <text
        x='100'
        y='143'
        textAnchor='middle'
        fontWeight='700'
        letterSpacing='2'
        fill={paused ? COLORS.text : color}
        fontSize='12'
        style={{ filter: COLORS.phaseTextFilter }}
        className={paused ? 'tt-blink' : undefined}>
        {phaseLabel}
      </text>
      {nextLabel && (
        <text
          x='100'
          y='160'
          textAnchor='middle'
          fontSize='9.5'
          fill={COLORS.muted}>
          {nextLabel}
        </text>
      )}
    </svg>
  )
}
