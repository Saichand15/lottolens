import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { analyzePuzzleBrain, analyzePuzzleBoxes, buildPuzzleBoxCloseFriends, findCountCalculations, findDerivedNeighborMatches, findPuzzlePatternMatches, findSeedStepMatches, rankPatternEvidence } from '../src/utils/puzzleBrain.js'

const box = (seed, values) => ({ seed, values: values.map(n => ({ n, seedCount: 1 })) })
const directions = { NE: true, NW: true, SE: true, SW: true }

test('finds adjacent +/- displayed s-count and tens matches without changing cells', () => {
  const boxes = [
    { seed: 9, values: [{ n: 1, seedCount: 1 }, { n: 11, seedCount: 1 }] },
    { seed: 12, values: [{ n: 5, seedCount: 2 }, { n: 7, seedCount: 2 }, { n: 27, seedCount: 1 }] },
    { seed: 18, values: [{ n: 4, seedCount: 3 }, { n: 7, seedCount: 1 }, { n: 10, seedCount: 3 }] },
    { seed: 25, values: [{ n: 4, seedCount: 4 }, { n: 44, seedCount: 1 }] },
    { seed: 38, values: [{ n: 5, seedCount: 5 }, { n: 10, seedCount: 1 }] },
  ]
  const before = structuredClone(boxes)
  const matches = findSeedStepMatches(boxes)
  const has = (position, formula) => matches.some(item => item.position === position && item.formula === formula)
  assert.ok(has(1, '1 + 10 = 11'))
  assert.ok(has(2, '5 + 2 = 7'))
  assert.ok(has(2, '7 + 20 = 27'))
  assert.ok(!matches.some(item => item.seed === 12 && item.formula === '27 - 20 = 7'))
  assert.ok(has(3, '4 + 3 = 7'))
  assert.ok(has(3, '10 - 3 = 7'))
  assert.ok(has(4, '4 + 40 = 44'))
  assert.ok(has(5, '5 + 5 = 10'))
  assert.ok(matches.filter(item => item.count === 5).every(item => item.step === 5))
  assert.deepEqual(boxes, before)
})

test('explains the observed D718 puzzle without changing its cells', () => {
  const values = [
    [7,10,6,4,31,5,12,27,34,35,37,14,29,39,17,20,43,42],
    [6,7,4,5,10,12,20,17,14,29,39,27,34,35,37,31,43,42],
    [20,10,12,4,6,5,17,31,34,14,35,39,42,29,37,43,7],
    [12,10,14,17,20,7,6,5,27,35,37,29,34,4,43,31,42,39],
    [20,10,12,14,17,31,39,4,5,27,37,6,29,42,7,35],
  ]
  const boxes = values.map((numbers, index) => box([6,10,20,34,43][index], numbers))
  const before = structuredClone(boxes)
  const matches = findPuzzlePatternMatches(boxes)
  const has = (number, seed, formula, targetFormula) => matches.some(match =>
    match.number === number && match.seed === seed && match.formula === formula && match.targetFormula === targetFormula)
  assert.ok(has(3, 10, '(2 + 7) - (4 + 2) = 3', '(1 + 2) = 3'))
  assert.ok(has(10, 6, '7 + 12 = 19; digit sum = 10', '10 = 10'))
  assert.ok(has(14, 10, '(3 + 7) + (3 + 1) = 14', '14 = 14'))
  assert.ok(has(38, 10, '31 + (4 + 3) = 38', '37 + 1s = 38'))
  assert.ok(has(41, 10, '37 + (3 + 1) = 41', 'reverse(14) = 41'))
  assert.ok(matches.some(match => match.number === 19 && / - 1s = 19$/.test(match.targetFormula || '')))
  const counts = findCountCalculations(boxes)
  assert.ok(counts.length > 0)
  assert.ok(counts.every(match => typeof match.targetFormula === 'string' && match.targetFormula.length > 0))
  const explained = analyzePuzzleBoxes(boxes)
  for (const [number, seed, formula] of [
    [3, 10, '(2 + 7) - (4 + 2) = 3'],
    [10, 6, '7 + 12 = 19; digit sum = 10'],
    [14, 10, '(3 + 7) + (3 + 1) = 14'],
    [38, 10, '31 + (4 + 3) = 38'],
    [41, 10, '37 + (3 + 1) = 41'],
  ]) {
    assert.ok(explained.find(item => item.number === number).patternMatches.some(match => match.seed === seed && match.formula === formula))
  }
  assert.ok(explained.find(item => item.number === 41).patternSeeds >= 2)
  const derived = findDerivedNeighborMatches([
    box(20, [12, 10, 17, 14, 20, 31, 4, 34, 3, 5, 37, 38, 6, 7, 42, 39, 41, 43, 27])
  ])
  assert.ok(derived.some(match => match.number === 11 &&
    (match.formula === '(3 + 4) + 4 = 11' || match.formula === '4 + (3 + 4) = 11')))
  assert.ok(explained.find(item => item.number === 11).derivedSeeds >= 1)
  assert.deepEqual(boxes, before)
})

test('recognizes vertical adjacency but not row wrapping or diagonal cells', () => {
  const boxes = [box(1, [1, 30, 31, 32, 33, 5, 6, 40, 41, 42, 43, 7, 11])]
  const matches = findSeedStepMatches(boxes)
  assert.ok(matches.some(item => item.from === 1 && item.number === 11 &&
    item.row === 1 && item.column === 1 && item.targetRow === 3 && item.targetColumn === 1) === false)
  assert.ok(matches.some(item => item.from === 6 && item.number === 7 &&
    item.row === 2 && item.column === 1 && item.targetRow === 2 && item.targetColumn === 6) === false)
  assert.ok(!matches.some(item => item.from === 5 && item.number === 6))
  const vertical = findSeedStepMatches([box(1, [5, 30, 31, 32, 33, 34, 6])])
  assert.ok(vertical.some(item => item.formula === '5 + 1 = 6' && item.targetRow === 2 && item.targetColumn === 1))
})

test('links s-count transforms to nearby target-count forms (38 -> 28 beside 27 + 1s)', () => {
  const boxes = [{ seed: 41, values: [{ n: 39, seedCount: 1 }, { n: 27, seedCount: 1 }, { n: 38, seedCount: 1 }] }]
  const calculations = findCountCalculations(boxes)
  assert.ok(calculations.some(match =>
    match.seed === 41 &&
    match.number === 28 &&
    match.formula === '38 - 10 = 28' &&
    match.targetFormula === '27 + 1s = 28'))
})

test('walk-forward picks cannot see the outcome and duplicated tails use unvalidated puzzle matches', async () => {
  const allDraws = JSON.parse(await readFile(new URL('../public/all_draws.json', import.meta.url), 'utf8'))
  const draws = allDraws.slice(0, 60)
  const original = structuredClone(draws)
  const first = analyzePuzzleBrain(draws, { directions, windowSize: 50 })
  assert.equal(first.test.length, 10)
  const index = first.test[0].drawNum - 1
  const changed = structuredClone(draws)
  changed[index] = [41, 42, 43, 44, 45]
  const second = analyzePuzzleBrain(changed, { directions, windowSize: 50 })
  assert.equal(second.test[0].method, first.test[0].method)
  assert.deepEqual(second.test[0].picks, first.test[0].picks)
  assert.deepEqual(draws, original)
  const repeated = analyzePuzzleBrain([...draws, ...draws.slice(-3)], { directions, windowSize: 50 })
  assert.equal(repeated.status, 'duplicate-data')
  assert.equal(repeated.duplicateTail, 3)
  assert.equal(repeated.rankingMethod, 'pattern')
  assert.ok(repeated.ranked.length > 0)
  assert.ok(repeated.ranked.every(item => item.patternSeeds > 0 && item.patternMatches.length > 0))
  assert.ok(repeated.ranked.every(item => item.patternMatches.every(match =>
    repeated.boxes.some(box => box.seed === match.seed &&
      box.values[match.left.index]?.n === match.left.number &&
      box.values[match.target.index]?.n === match.target.number))))
})

test('reports disabled directions and insufficient history without claiming validation', () => {
  const draws = [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10]]
  assert.equal(analyzePuzzleBrain(draws, { directions: {} }).status, 'no-directions')
  const result = analyzePuzzleBrain(draws, { directions })
  assert.equal(result.status, 'insufficient-evidence')
  assert.equal(result.rankingMethod, 'pattern')
  assert.ok(result.ranked.every(item => item.patternSeeds > 0))
  assert.throws(() => analyzePuzzleBrain([[1, 1, 3, 4, 5]], { directions }), /five distinct/)
})

test('pattern ranking prefers richer whole-puzzle proof over numeric tie order', () => {
  const evidence = [
    {
      number: 2, patternSeeds: 5, puzzleSeeds: 4, stepSeeds: 0, countSeeds: 0,
      derivedSeeds: 0,
      patternMatches: Array.from({ length: 5 }, (_, i) => ({ seed: i + 1, formula: '(1 + 1) = 2', targetFormula: '2 = 2' })),
      stepMatches: [],
      derivedMatches: [],
    },
    {
      number: 38, patternSeeds: 5, puzzleSeeds: 4, stepSeeds: 2, countSeeds: 1, derivedSeeds: 0,
      patternMatches: [
        { seed: 1, formula: '31 + 7 = 38', targetFormula: '37 + 1s = 38' },
        { seed: 2, formula: '34 + 4 = 38', targetFormula: '38 = 38' },
        { seed: 3, formula: '39 - 1 = 38', targetFormula: '38 = 38' },
        { seed: 4, formula: '30 + 8 = 38', targetFormula: '38 = 38' },
        { seed: 5, formula: '40 - 2 = 38', targetFormula: '38 = 38' },
      ],
      stepMatches: [{ seed: 1 }, { seed: 3 }],
      derivedMatches: [],
    },
  ]
  const ranked = rankPatternEvidence(evidence)
  assert.equal(ranked[0].number, 38)
  assert.ok(ranked[0].score > ranked[1].score)
})

test('pattern ranking does not heavily crush count-anchored targets outside visible box values', () => {
  const ranked = rankPatternEvidence([
    {
      number: 19, patternSeeds: 4, puzzleSeeds: 0, stepSeeds: 0, countSeeds: 0, derivedSeeds: 0,
      patternMatches: [
        { seed: 1, formula: '14 + 5 = 19', targetFormula: '20 - 1s = 19' },
        { seed: 2, formula: '14 + 5 = 19', targetFormula: '20 - 1s = 19' },
        { seed: 3, formula: '24 - 5 = 19', targetFormula: '20 - 1s = 19' },
        { seed: 4, formula: '17 + 2 = 19', targetFormula: '20 - 1s = 19' },
      ],
      stepMatches: [],
      derivedMatches: [],
    },
  ])
  assert.ok(ranked[0].score > 15)
})

test('builds close-friend proofs for numbers inside each seed box', () => {
  const boxes = [
    { seed: 10, values: [{ n: 31, seedCount: 1 }, { n: 7, seedCount: 1 }, { n: 38, seedCount: 1 }, { n: 37, seedCount: 1 }] },
    { seed: 20, values: [{ n: 4, seedCount: 3 }, { n: 7, seedCount: 1 }, { n: 10, seedCount: 3 }] },
  ]
  const closeFriends = buildPuzzleBoxCloseFriends(boxes, { perNumberProofs: 3, maxNumbersPerSeed: 6 })
  const seed10 = closeFriends.find(item => item.seed === 10)
  const seed20 = closeFriends.find(item => item.seed === 20)
  assert.ok(seed10.items.some(item => item.number === 38 && item.friends.includes(31) && item.friends.includes(7)))
  assert.ok(seed10.items.find(item => item.number === 38).proofs.some(proof => proof.includes('31 + 7 = 38')))
  assert.ok(seed20.items.some(item => item.number === 7 && item.proofs.some(proof => proof.includes('4 + 3 = 7'))))
})

test('walk-forward rows include miss diagnostics for why numbers were not picked', () => {
  const draws = [
    [1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15], [16, 17, 18, 19, 20], [21, 22, 23, 24, 25],
    [26, 27, 28, 29, 30], [31, 32, 33, 34, 35], [36, 37, 38, 39, 40], [41, 42, 43, 44, 45], [1, 6, 11, 16, 21],
    [2, 7, 12, 17, 22], [3, 8, 13, 18, 23], [4, 9, 14, 19, 24], [5, 10, 15, 20, 25], [26, 31, 36, 41, 45],
    [27, 32, 37, 42, 44], [28, 33, 38, 43, 40], [29, 34, 39, 41, 35], [30, 35, 40, 42, 32], [1, 12, 23, 34, 45],
    [2, 13, 24, 35, 41], [3, 14, 25, 36, 42], [4, 15, 26, 37, 43], [5, 16, 27, 38, 44], [6, 17, 28, 39, 45],
    [7, 18, 29, 34, 40], [8, 19, 30, 33, 41], [9, 20, 31, 32, 42], [10, 21, 22, 43, 44], [11, 12, 23, 24, 45],
    [13, 14, 25, 26, 27],
  ]
  const result = analyzePuzzleBrain(draws, { directions, windowSize: 20 })
  assert.ok(result.test.length > 0)
  assert.ok(result.test.every(row => Array.isArray(row.missed)))
  assert.ok(result.test.every(row => row.missed.every(miss => typeof miss.reason === 'string' && miss.reason.length > 0)))
})
