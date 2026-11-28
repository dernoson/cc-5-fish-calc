import { describe, it, expect } from 'vitest'
import { sampleTrace } from '../../src/data/sample-trace'

const { frames } = sampleTrace

describe('sampleTrace', () => {
  it('sampleTrace frames shall be in strictly ascending tick order.', () => {
    const ticks = frames.map((f) => f.tick)
    expect(ticks.every((t, i) => i === 0 || t > ticks[i - 1]!)).toBe(true)
  })

  it('Every frame of sampleTrace shall keep a 兵 on X and Y.', () => {
    expect(frames.every((f) => f.cells.X.mark === 'soldier' && f.cells.Y.mark === 'soldier')).toBe(
      true,
    )
  })

  it('Every frame of sampleTrace shall list the same fish in the same order.', () => {
    const ids = frames[0]!.enemies.map((e) => e.id)
    expect(frames.every((f) => f.enemies.map((e) => e.id).join() === ids.join())).toBe(true)
  })

  it('sampleTrace shall end with two fish having reached Y.', () => {
    const last = frames[frames.length - 1]!
    expect(last.enemies.filter((e) => e.phase === 'arrived').map((e) => e.id)).toEqual(['F3', 'F4'])
  })

  it('When a fish leaves the water onto D, sampleTrace shall show it at A 9 ticks later.', () => {
    const exits = frames.flatMap((f, i) =>
      f.enemies
        .filter((e) => e.phase === 'walking' && e.cell === 'D')
        .filter((e) => frames[i - 1]?.enemies.find((p) => p.id === e.id)?.cell !== 'D')
        .map((e) => ({ id: e.id, tick: f.tick, index: i })),
    )
    expect(exits.length).toBeGreaterThan(0)
    for (const x of exits) {
      const atA = frames
        .slice(x.index + 1)
        .find((f) => f.enemies.find((e) => e.id === x.id)?.cell === 'A')
      expect(atA?.tick).toBe(x.tick + 9)
    }
  })

  it('sampleTrace shall include a fish leaving the water onto D.', () => {
    expect(frames.some((f) => f.enemies.some((e) => e.phase === 'walking' && e.cell === 'D'))).toBe(
      true,
    )
  })
})
