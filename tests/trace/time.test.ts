import { describe, it, expect } from 'vitest'
import { formatTime, parseTime } from '../../src/trace/time'

describe('formatTime', () => {
  it.each([
    [0, '0:00'],
    [8, '0:08'],
    [30, '1:00'],
    [3285, '109:15'],
  ])('formatTime shall write tick %i as seconds:ticks %s.', (tick, text) => {
    expect(formatTime(tick)).toBe(text)
  })
})

describe('parseTime', () => {
  it('parseTime shall read seconds:ticks as a tick.', () => {
    expect(parseTime('109:15')).toBe(3285)
  })

  it('parseTime shall read a bare number as a tick.', () => {
    expect(parseTime('3285')).toBe(3285)
  })

  it('If the text is not a time, then parseTime shall return null.', () => {
    expect(parseTime('abc')).toBeNull()
    expect(parseTime('1:30')).toBeNull()
    expect(parseTime('')).toBeNull()
  })
})
