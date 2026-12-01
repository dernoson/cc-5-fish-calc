/** Measuring along a walk's path: a polyline in cell units, A's top-left corner at the origin. */

/** A point in cell units: x to the right, y down. */
export type Point = [number, number]

/** The length of the polyline through `points`. */
export function pathLength(points: readonly Point[]): number {
  let total = 0
  for (let i = 1; i < points.length; i++)
    total += Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1])
  return total
}

/**
 * The distance along `points` to the first place where coordinate `axis` (0 for x, 1 for y) reaches
 * `value`; `null` when the polyline never does.
 */
export function distanceTo(points: readonly Point[], axis: 0 | 1, value: number): number | null {
  let total = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!
    const b = points[i]!
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (a[axis] !== b[axis] && (a[axis] - value) * (b[axis] - value) <= 0)
      return total + (length * (a[axis] - value)) / (a[axis] - b[axis])
    total += length
  }
  return null
}

/** The point `distance` along `points`, held at the ends. */
export function pointAt(points: readonly Point[], distance: number): Point {
  let left = Math.max(0, distance)
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!
    const b = points[i]!
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (left <= length && length > 0) {
      const f = left / length
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
    }
    left -= length
  }
  return points[points.length - 1]!
}
