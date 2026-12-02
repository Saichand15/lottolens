import { buildPuzzleBoxes } from './puzzleCapture.js'

const directions = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]

function neighborIndex(index, dr, dc, length) {
  const column = index % 6 + dc
  const next = index + 6 * dr + dc
  return column >= 0 && column < 6 && next >= 0 && next < length ? next : -1
}

function cellForms({ n, seedCount }, maxNumber) {
  const forms = new Map([[n, String(n)]])
  if (Number.isInteger(seedCount) && seedCount >= 1 && seedCount <= 5) {
    const steps = seedCount < 5 ? [seedCount, seedCount * 10] : [seedCount]
    for (const step of steps) for (const sign of [1, -1]) {
      const value = n + sign * step
      if (value >= 1 && value <= maxNumber) forms.set(value, `${n} ${sign > 0 ? '+' : '-'} ${step}`)
    }
  }
  const digits = String(n).split('').map(Number)
  const sum = digits.reduce((a, b) => a + b, 0)
  if (!forms.has(sum)) forms.set(sum, digits.join(' + '))
  return forms
}

export function scanNeighborAgreement(boxes, maxNumber = 45) {
  const byNumber = new Map()
  function record(number, proof) {
    if (number < 1 || number > maxNumber) return
    const entry = byNumber.get(number) || { number, seeds: new Set(), confirmedSeeds: new Set(), proofs: [] }
    entry.seeds.add(proof.seed)
    if (proof.exact || proof.k != null) entry.confirmedSeeds.add(proof.seed)
    entry.proofs.push(proof)
    byNumber.set(number, entry)
  }
  for (const { seed, values } of boxes) {
    const cells = values.map(cell => cellForms(cell, maxNumber))
    cells.forEach((left, i) => {
      const col = i % 6
      // Forward edges visit each touching pair once, including on partial rows.
      for (const j of [col < 5 && i + 1, col > 0 && i + 5, i + 6, col < 5 && i + 7]) {
        if (j === false || j >= cells.length) continue
        for (const [number, a] of left) {
          if (!cells[j].has(number)) continue
          const exact = values[i].n === number || values[j].n === number
          record(number, { seed, i, j, a, b: cells[j].get(number), exact })
        }
      }
      const { n, seedCount } = values[i]
      for (const [dr, dc] of directions) {
        const j = neighborIndex(i, dr, dc, values.length)
        if (j < 0) continue
        const k = neighborIndex(j, dr, dc, values.length)
        if (k < 0) continue
        const last = neighborIndex(k, dr, dc, values.length)
        if (last < 0) continue
        const middle = [values[j], values[k]]
        if (!middle.every(cell => Number.isInteger(cell.seedCount) && cell.seedCount >= 1 && cell.seedCount < 5)) continue
        const number = middle.reduce((sum, cell) => sum + cell.n + 10 * cell.seedCount, n)
        if (number === values[last].n && number <= maxNumber) {
          record(number, { seed, i, j, k, last, shape: 'four-cell line', exact: true,
            a: [String(n), ...middle.map(cell => `(${cell.n} + ${10 * cell.seedCount})`)].join(' + '), b: String(number) })
        }
      }
      if (n < 10 || !Number.isInteger(seedCount) || seedCount < 1 || seedCount > 5) return
      const reversed = Number(String(n).split('').reverse().join(''))
      const number = reversed + seedCount
      if (number > maxNumber) return
      for (const [dr, dc] of directions) {
        const j = neighborIndex(i, dr, dc, values.length)
        const pivot = values[j]
        if (!pivot) continue
        const diagonal = dr !== 0 && dc !== 0
        const turns = diagonal ? [[dr, dc, 'diagonal']] :
          [[dr, dc, 'I'], [dc, -dr, 'L'], [-dc, dr, 'L']]
        for (const [vr, vc, shape] of turns) {
          const k = neighborIndex(j, vr, vc, values.length)
          if (k < 0) continue
          const end = values[k].n
          let b
          if (Math.abs(end - pivot.n) === number) {
            b = `${Math.max(end, pivot.n)} - ${Math.min(end, pivot.n)}`
          } else if (Number.isInteger(pivot.seedCount) && pivot.seedCount >= 1 && pivot.seedCount <= 4) {
            const step = 10 * pivot.seedCount
            if (pivot.n + step + end === number) b = `(${pivot.n} + ${step}) + ${end}`
          }
          if (b) record(number, { seed, i, j, k, shape, a: `reverse(${n}) + ${seedCount}`, b })
        }
      }
    })
  }
  // Count each box once per tier; repeated calculations within it are explanations, not votes.
  const compare = (a, b) => b.confirmedSeeds.size - a.confirmedSeeds.size || b.seeds.size - a.seeds.size
  const ranked = [...byNumber.values()].sort((a, b) => compare(a, b) || a.number - b.number)
  const eligible = ranked.filter(item => item.confirmedSeeds.size >= 2)
  const next = eligible[5]
  const picks = eligible.slice(0, 5).filter(item => !next || compare(item, next) !== 0)
  return { ranked, eligible, picks }
}

export function scanAsOfDraw(draws, drawNumber, windowSize, directions, { buildBoxes = buildPuzzleBoxes, maxNumber = 45 } = {}) {
  const start = windowSize === 'ALL' ? 0 : Math.max(0, drawNumber - windowSize)
  const history = draws.slice(start, drawNumber)
  if (!history.length || !Object.values(directions).some(Boolean)) return scanNeighborAgreement([])
  const boxes = buildBoxes(history, history.length - 1, directions, draws.slice(Math.max(0, drawNumber - 5), drawNumber))
  return scanNeighborAgreement(boxes, maxNumber)
}
