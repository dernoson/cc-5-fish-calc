/** Where the tour's card goes beside the framed part, so it always stays inside the window. */

export interface Box {
  top: number
  left: number
  width: number
  height: number
}

/** Gap between the card and the framed part, and between the card and the window's edge. */
const GAP = 12

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi))

/**
 * The card's top-left corner: below the target if it fits, else above, right, left; if none fits,
 * over the target's top-right corner. Always within the window.
 */
export function placeCard(
  target: Box,
  card: { width: number; height: number },
  view: { width: number; height: number },
): { top: number; left: number } {
  const maxTop = view.height - card.height - GAP
  const maxLeft = view.width - card.width - GAP
  const alongX = clamp(target.left, GAP, maxLeft)
  const alongY = clamp(target.top, GAP, maxTop)
  const bottom = target.top + target.height
  const right = target.left + target.width

  const fit = (top: number, left: number) => ({
    top: clamp(top, GAP, maxTop),
    left: clamp(left, GAP, maxLeft),
  })
  if (bottom + GAP + card.height <= view.height - GAP) return fit(bottom + GAP, alongX)
  if (target.top - GAP - card.height >= GAP) return fit(target.top - GAP - card.height, alongX)
  if (right + GAP + card.width <= view.width - GAP) return fit(alongY, right + GAP)
  if (target.left - GAP - card.width >= GAP) return fit(alongY, target.left - GAP - card.width)
  return fit(target.top + GAP, right - card.width - GAP)
}
