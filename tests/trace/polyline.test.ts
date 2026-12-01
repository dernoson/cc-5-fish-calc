import { describe, it, expect } from 'vitest'
import { distanceTo, pathLength, pointAt, type Point } from '../../src/trace/polyline'

const bend: Point[] = [
  [2, 2],
  [2, 1],
  [1, 1],
]

describe('polyline', () => {
  it('pathLength shall add up the length of every segment.', () => {
    expect(pathLength(bend)).toBe(2)
  })

  it('distanceTo shall give the distance along the path to the first place a coordinate reaches a value.', () => {
    expect(distanceTo(bend, 1, 1.5)).toBe(0.5)
    expect(distanceTo(bend, 0, 1.5)).toBe(1.5)
  })

  it('If the path never reaches the value, then distanceTo shall return null.', () => {
    expect(distanceTo(bend, 0, 3)).toBeNull()
  })

  it('pointAt shall give the point a distance along the path, held at both ends.', () => {
    expect(pointAt(bend, 1.5)).toEqual([1.5, 1])
    expect(pointAt(bend, -1)).toEqual([2, 2])
    expect(pointAt(bend, 5)).toEqual([1, 1])
  })
})
