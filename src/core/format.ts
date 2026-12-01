const pad = (n: number) => String(n).padStart(2, '0')

/** 245 → "4:05"; over an hour → "1:02:03". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}

/** Time of day, 24-hour format: "19:42". */
export function formatTimeOfDay(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Offset (ms) that makes a clock read hours:minutes now; seconds stay as they are. */
export function clockOffset(now: Date, hours: number, minutes: number): number {
  const target = new Date(now)
  target.setHours(hours, minutes)
  return target.getTime() - now.getTime()
}
