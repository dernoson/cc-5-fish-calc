/** Showing and reading ticks as `seconds:ticks`, at the game's 30 ticks per second. */

/** Ticks in one second of game time. */
export const TICKS_PER_SECOND = 30

/** `tick` as `seconds:ticks`, e.g. 3285 → `109:15`. */
export function formatTime(tick: number): string {
  const seconds = Math.floor(tick / TICKS_PER_SECOND)
  const rest = tick % TICKS_PER_SECOND
  return `${seconds}:${String(rest).padStart(2, '0')}`
}

/** A tick from `seconds:ticks` or a bare tick count; `null` when `text` is neither. */
export function parseTime(text: string): number | null {
  const s = text.trim()
  if (/^\d+$/.test(s)) return Number(s)
  const m = /^(\d+):(\d{1,2})$/.exec(s)
  if (!m) return null
  const rest = Number(m[2])
  if (rest >= TICKS_PER_SECOND) return null
  return Number(m[1]) * TICKS_PER_SECOND + rest
}
