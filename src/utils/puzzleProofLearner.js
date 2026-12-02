import { scanAsOfDraw } from './neighborAgreement.js'

// One sigmoid neuron: each input measures distinct seed coverage, not the candidate's identity.
function inputs(row) {
  const coverage = predicate => new Set(row.proofs.filter(predicate).map(p => p.seed)).size / 5
  return [1, row.confirmedSeeds.size / 5, row.seeds.size / 5,
    coverage(p => p.exact && p.k == null), coverage(p => p.k != null && !p.exact),
    coverage(p => p.last != null), coverage(p => !p.exact && p.k == null)]
}

export function evaluateProofLearner(draws, drawNumber, windowSize, directions, options) {
  const maxNumber = options?.maxNumber ?? 45
  const chance = 5 / maxNumber
  const scanAt = d => scanAsOfDraw(draws, d, windowSize, directions, options)
  if (drawNumber < 51) return { status: 'Needs 50 completed puzzle/result pairs.', picks: [] }
  const outcomes = draws.slice(drawNumber - 50, drawNumber).map(draw => [...draw].sort((a,b) => a-b).join(','))
  if (new Set(outcomes).size !== outcomes.length) {
    return { status: 'Repeated outcomes in the evaluation window; learned suggestions withheld.', picks: [] }
  }
  const weights = [Math.log(5 / (maxNumber - 5)), 0, 0, 0, 0, 0, 0]
  const score = x => 1 / (1 + Math.exp(-weights.reduce((sum,w,i) => sum + w * x[i], 0)))
  const samples = []
  for (let d = drawNumber - 50; d < drawNumber - 10; d++) {
    const scan = scanAt(d)
    for (const row of scan.eligible) samples.push([inputs(row), Number(draws[d].includes(row.number))])
  }
  if (!samples.some(([, y]) => y) || !samples.some(([, y]) => !y)) return { status: 'Not enough labeled puzzle matches to train.', picks: [] }
  for (let epoch = 0; epoch < 80; epoch++) {
    const gradient = weights.map(() => 0)
    for (const [x, y] of samples) {
      const error = score(x) - y
      x.forEach((value,i) => { gradient[i] += error * value })
    }
    weights.forEach((w,i) => { weights[i] -= 0.5 * (gradient[i] / samples.length + (i ? 0.01 * w : 0)) })
  }
  function choose(scan) {
    const sorted = scan.eligible.map(row => ({ number: row.number, score: score(inputs(row)) }))
      .sort((a,b) => b.score - a.score)
    return sorted.slice(0,5).filter(item => item.score > chance && (!sorted[5] || item.score > sorted[5].score))
      .map(item => item.number)
  }
  let hits = 0, count = 0, ruleHits = 0, ruleCount = 0
  for (let d = drawNumber - 10; d < drawNumber; d++) {
    const scan = scanAt(d)
    const picks = choose(scan)
    count += picks.length
    hits += picks.filter(n => draws[d].includes(n)).length
    ruleCount += scan.picks.length
    ruleHits += scan.picks.filter(p => draws[d].includes(p.number)).length
  }
  const passed = count > 0 && hits / count > Math.max(chance, ruleCount ? ruleHits / ruleCount : 0)
  return { hits, count, ruleHits, ruleCount, status: passed ? 'Experimental only; ten draws cannot establish a predictive advantage.' :
    'No improvement over both comparison rates; learned suggestions withheld.',
    picks: passed ? choose(scanAt(drawNumber)) : [] }
}
