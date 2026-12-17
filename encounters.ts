export const encounters = [
  { name: 'Halo Crown', color: '#63f8d5', hits: 6, reward: 8, cue: 'Follow the crown around its orbit.' },
  { name: 'Binary Reef', color: '#6ebaff', hits: 8, reward: 12, cue: 'Alternate between the two cores.' },
  { name: 'Sun Kite', color: '#ffae65', hits: 10, reward: 16, cue: 'Tap the kite when its shield opens.' },
  { name: 'Phase Bloom', color: '#e294fc', hits: 12, reward: 22, cue: 'Break the bloom into smaller petals.' },
  { name: 'Null Spiral', color: '#f8749b', hits: 14, reward: 30, cue: 'Follow the spiral as its radius changes.' },
] as const

export function encounterTargets(index: number, progress: number, elapsed: number, seed: number) {
  const stage = progress >= encounters[index].hits / 2 ? 1 : 0
  const t = elapsed * Math.min(1.8, 1 + stage * .14 + seed * .035)
  const point = (id: string, x: number, y: number, open = true, radius = 14) => ({ id, x, y, open, radius, i: 0 })
  switch (index) {
    case 0:
      return [point('crown', 50 + (22 + stage * 7) * Math.sin(t), 48 + 24 * Math.cos(t))]
    case 1:
      return [
        point('reef-left', 34 + 15 * Math.sin(t), 50 + 21 * Math.sin(t * 1.4), progress % 2 === 0),
        point('reef-right', 66 - 15 * Math.sin(t), 50 - 21 * Math.sin(t * 1.4), progress % 2 === 1),
      ]
    case 2:
      return [point('kite', 50 + 31 * Math.sin(t), 50 + 23 * Math.sin(2 * t), t % 3 < (stage ? 1.35 : 1.8))]
    case 3:
      return stage
        ? [0, 1, 2].map(i => point('petal-' + i, 50 + 27 * Math.cos(t + i * 2.09), 50 + 25 * Math.sin(t + i * 2.09), true, 11))
        : [point('bloom', 50 + 18 * Math.sin(t), 50 + 18 * Math.cos(.7 * t))]
    default: {
      const radius = 10 + 17 * (1 + Math.sin(t * .8)) / 2
      return [point('spiral', 50 + radius * Math.cos(t * 1.7), 50 + radius * Math.sin(t * 1.7), !stage || t % 2 > .4, 11)]
    }
  }
}
