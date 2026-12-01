/** Showing and reading ticks as `seconds:ticks`, the way the game's clock counts them. */

/** Ticks in an ordinary second of game time. */
export const TICKS_PER_SECOND = 30

/** The seconds that last one tick longer (31 ticks) on the game's clock. */
export const LONG_SECONDS: readonly number[] = [10]

/** Ticks in second `s` of the game's clock. */
export function secondLength(s: number): number {
  return LONG_SECONDS.includes(s) ? TICKS_PER_SECOND + 1 : TICKS_PER_SECOND
}

/** The first tick of second `s` on the game's clock. */
export function secondStart(s: number): number {
  return s * TICKS_PER_SECOND + LONG_SECONDS.filter((l) => l < s).length
}

/** `tick` as `seconds:ticks` on the game's clock, e.g. 3285 → `109:14`. */
export function formatTime(tick: number): string {
  let seconds = Math.floor(tick / TICKS_PER_SECOND)
  while (secondStart(seconds) > tick) seconds--
  const rest = tick - secondStart(seconds)
  return `${seconds}:${String(rest).padStart(2, '0')}`
}

/** A tick from `seconds:ticks` or a bare tick count; `null` when `text` is neither. */
export function parseTime(text: string): number | null {
  const s = text.trim()
  if (/^\d+$/.test(s)) return Number(s)
  const m = /^(\d+):(\d{1,2})$/.exec(s)
  if (!m) return null
  const seconds = Number(m[1])
  const rest = Number(m[2])
  if (rest >= secondLength(seconds)) return null
  return secondStart(seconds) + rest
}
