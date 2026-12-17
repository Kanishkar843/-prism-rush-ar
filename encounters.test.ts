import { expect, it } from 'vitest'
import { act, command, room, targets } from './engine'
import { encounters, encounterTargets } from './encounters'

it('widens Halo Crown’s orbit during its second stage', () => {
  expect(encounterTargets(0, 3, Math.PI / 2, 0)[0].x).toBeGreaterThan(encounterTargets(0, 0, Math.PI / 2, 0)[0].x)
})
it('alternates Binary Reef’s vulnerable cores', () => {
  expect(encounterTargets(1, 0, 0, 1).map(target => target.open)).toEqual([true, false])
  expect(encounterTargets(1, 1, 0, 1).map(target => target.open)).toEqual([false, true])
})
it('opens and closes Sun Kite’s shield on a timer', () => {
  expect(encounterTargets(2, 0, 0, 0)[0].open).toBe(true)
  expect(encounterTargets(2, 0, 2, 0)[0].open).toBe(false)
})
it('splits Phase Bloom into three smaller targets', () => {
  const petals = encounterTargets(3, 6, 1, 0)
  expect(petals).toHaveLength(3)
  expect(petals.every(petal => petal.radius < encounterTargets(3, 0, 1, 0)[0].radius)).toBe(true)
})
it('varies Null Spiral’s radius and shields its second stage', () => {
  expect(encounterTargets(4, 0, 0, 0)[0].x).not.toBe(encounterTargets(4, 0, 1, 0)[0].x)
  expect(encounterTargets(4, 7, 0, 0)[0].open).toBe(false)
})
it('advances each boss only after its hit requirement and ends after Null Spiral', () => {
  const state = room('pilot', command.parse({ type: 'create', mode: 3, seq: 1 }), 0)
  state.start = 1000
  for (const [index, encounter] of encounters.entries()) {
    state.bossHits = encounter.hits - 1
    state.bossSince = 1000
    const at = Array.from({length: 50}, (_, step) => 1000 + step * 100)
      .find(time => targets(state, time).some(target => target.open))!
    expect(at).toBeDefined()
    const open = targets(state, at).find(target => target.open)!
    expect(open).toBeDefined()
    const previous = state.players[0].score
    act(state, 'pilot', command.parse({ type: 'pulse', seq: index + 2, target: open.id, x: open.x, y: open.y }), at)
    expect(state.boss).toBe(index + 1)
    expect(state.players[0].score).toBeGreaterThanOrEqual(previous + encounter.reward)
    state.players[0].next = 0
  }
  expect(state.end).toBeGreaterThan(0)
})
