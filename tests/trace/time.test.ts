import { describe, it, expect } from 'vitest'
import { formatTime, parseTime } from '../../src/trace/time'

describe('formatTime', () => {
  it.each([
    [0, '0:00'],
    [8, '0:08'],
    [30, '1:00'],
    [299, '9:29'],
    [300, '10:00'],
    [330, '10:30'],
    [331, '11:00'],
    [3285, '109:14'],
  ])('formatTime shall write tick %i as the game clock shows it, %s.', (tick, text) => {
    expect(formatTime(tick)).toBe(text)
  })
})

describe('parseTime', () => {
  it('parseTime shall read seconds:ticks on the game clock, where second 10 lasts 31 ticks.', () => {
    expect(parseTime('9:29')).toBe(299)
    expect(parseTime('10:30')).toBe(330)
    expect(parseTime('11:00')).toBe(331)
    expect(parseTime('109:14')).toBe(3285)
  })

  it('parseTime shall read back every time formatTime writes.', () => {
    for (let t = 0; t < 2000; t++) expect(parseTime(formatTime(t))).toBe(t)
  })

  it('parseTime shall read a bare number as a tick.', () => {
    expect(parseTime('3285')).toBe(3285)
  })

  it('If the text is not a time on the game clock, then parseTime shall return null.', () => {
    expect(parseTime('abc')).toBeNull()
    expect(parseTime('9:30')).toBeNull()
    expect(parseTime('11:30')).toBeNull()
    expect(parseTime('')).toBeNull()
  })
})
