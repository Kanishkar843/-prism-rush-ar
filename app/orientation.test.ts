import { expect, it } from 'vitest'
import { cameraOrientation, relativeAim } from './orientation'

it('calibrates portrait and landscape poses to a neutral view', () => {
  for (const angle of [0, 90, -90]) {
    const pose = cameraOrientation(140, 78, 10, angle)
    const relative = relativeAim(pose, pose)
    expect(Math.hypot(relative.x, relative.y, relative.z)).toBeLessThan(1e-8)
  }
})

it('crosses the north heading without making a full turn', () => {
  const from = cameraOrientation(359, 90, 0, 0)
  const to = cameraOrientation(1, 90, 0, 0)
  expect(from.angleTo(to)).toBeCloseTo(Math.PI / 90)
})
