import { describe, it, expect } from 'vitest'
import { placeCard } from '../../src/tour/place'

const view = { width: 944, height: 789 }
const card = { width: 360, height: 185 }
const inside = (p: { top: number; left: number }) =>
  p.top >= 0 &&
  p.left >= 0 &&
  p.top + card.height <= view.height &&
  p.left + card.width <= view.width

describe('placeCard', () => {
  it('When there is room below the target, placeCard shall put the card below it.', () => {
    const p = placeCard({ top: 40, left: 20, width: 700, height: 40 }, card, view)
    expect(p.top).toBe(40 + 40 + 12)
  })

  it('When there is room only above the target, placeCard shall put the card above it.', () => {
    const p = placeCard({ top: 600, left: 20, width: 300, height: 150 }, card, view)
    expect(p.top).toBe(600 - 12 - card.height)
  })

  it('When there is no room above or below but room to the left, placeCard shall put the card left of the target.', () => {
    const p = placeCard({ top: 126, left: 400, width: 500, height: 559 }, card, view)
    expect(p.left).toBe(400 - 12 - card.width)
    expect(inside(p)).toBe(true)
  })

  it('When there is no room on any side, placeCard shall keep the card inside the window over the target.', () => {
    const p = placeCard({ top: 126, left: 354, width: 567, height: 559 }, card, view)
    expect(inside(p)).toBe(true)
  })

  it('placeCard shall never put the card past an edge of the window.', () => {
    for (const r of [
      { top: -200, left: -50, width: 100, height: 100 },
      { top: 700, left: 900, width: 300, height: 300 },
      { top: 0, left: 0, width: 944, height: 789 },
    ])
      expect(inside(placeCard(r, card, view))).toBe(true)
  })
})
