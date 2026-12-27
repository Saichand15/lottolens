import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { scanAsOfDraw, scanNeighborAgreement } from '../src/utils/neighborAgreement.js'
import { evaluateProofLearner } from '../src/utils/puzzleProofLearner.js'
import { analyzePuzzleBrain, analyzePuzzleBoxes, buildPuzzleBoxCloseFriends, findCarryChainMatches, findCountCalculations, findDerivedNeighborMatches, findPuzzlePatternMatches, findSecondHopMatches, findSeedIndexedSupportMatches, findSeedStepMatches, findTriadBridgeMatches, rankPatternEvidence } from '../src/utils/puzzleBrain.js'

const box = (seed, values) => ({ seed, values: values.map(n => ({ n, seedCount: 1 })) })
const directions = { NE: true, NW: true, SE: true, SW: true }

test('MegaLens as-of scan uses its configured boxes and admits 70 but not 71', () => {
  const history = [[1,2,3,69,70], [2,3,4,5,6]]
  const buildBoxes = (window, index, active, recent) => {
    assert.deepEqual(window, history.slice(0, 1))
    assert.deepEqual(recent, window)
    assert.equal(index, 0)
    assert.equal(active, directions)
    return [box(1, [69,70,71]), box(2, [70,69])]
  }
  const scan = scanAsOfDraw(history, 1, 100, directions, { buildBoxes, maxNumber: 70 })
  assert.ok(scan.eligible.some(p => p.number === 70))
  assert.ok(scan.ranked.every(p => p.number <= 70))
})

test('learned suggestions are as-of, proof-gated, and withheld on repeated outcomes', async () => {
  const draws = JSON.parse(await readFile(new URL('../public/all_draws.json', import.meta.url), 'utf8')).slice(0, 100)
  const result = evaluateProofLearner(draws, 100, 100, directions)
  assert.ok(result.count > 0)
  assert.deepEqual(evaluateProofLearner([...draws, [3,11,22,31,39]], 100, 100, directions), result)
  const eligible = scanAsOfDraw(draws, 100, 100, directions).eligible
  assert.ok(result.picks.every(n => eligible.some(row => row.number === n)))
  const repeat = evaluateProofLearner([...draws, draws[99]], 101, 100, directions)
  assert.match(repeat.status, /Repeated outcomes/)
  assert.deepEqual(repeat.picks, [])
})

test('D720 touching pairs separate shortlist hits from explanations and unsupported results', () => {
  const rows = [
    [12,10,18,17,6,14,5,7,4,20,31,30,2,34,37,3,38,43,39,44],
    [4,3,5,10,6,12,2,30,20,7,17,31,41,14,34,39,38,43,18,37],
    [5,10,41,4,6,3,7,39,43,12,14,2,38,44,30,37],
    [10,7,6,12,5,14,4,18,3,17,30,31,37,38,34,39,20,41,2,43],
    [10,6,7,17,3,12,14,5,20,18,2,4,38,34,37,31,39,30,41,43],
  ]
  const boxes = rows.map((row, i) => box([2,18,30,37,44][i], row))
  const before = structuredClone(boxes)
  const { ranked, eligible, picks } = scanNeighborAgreement(boxes)
  for (const n of [22,31,39]) {
    assert.ok(eligible.some(item => item.number === n))
    assert.ok(!picks.some(item => item.number === n))
  }
  assert.ok(picks.every(item => item.confirmedSeeds.size >= 2))
  assert.ok(ranked.find(item => item.number === 31).proofs.some(p => p.seed === 2 && p.exact && p.i === 10 && p.j === 11))
  assert.ok(ranked.find(item => item.number === 39).proofs.some(p => p.seed === 2 && p.i === 0 && p.j === 6 && p.k === 12 && p.last === 18 && p.exact))
  const proof22 = ranked.find(item => item.number === 22).proofs
  assert.ok(proof22.some(p => p.seed === 2 && p.i === 0 && p.j === 6 && p.k === 7 &&
    p.a === 'reverse(12) + 1' && p.b === '(5 + 10) + 7'))
  for (const [seed, i, j, k, shape] of [[37, 3, 9, 15, 'I'], [18, 5, 10, 15, 'diagonal']]) {
    assert.ok(proof22.some(p => p.seed === seed && p.i === i && p.j === j && p.k === k &&
      p.shape === shape && p.a === 'reverse(12) + 1' && p.b === '39 - 17'))
  }
  assert.deepEqual(ranked.find(item => item.number === 11).proofs, [{ seed: 2, i: 0, j: 1, a: '12 - 1', b: '10 + 1', exact: false }])
  assert.deepEqual(boxes, before)
})

test('derived pairs alone cannot fill empty slots; both qualifying boxes must be distinct', () => {
  const rows = [box(2, [12,10]), box(18, [12,10])]
  assert.ok(!scanNeighborAgreement(rows).picks.some(p => p.number === 11))
  const exact = box(2, [30,31])
  assert.equal(scanNeighborAgreement([exact, exact]).picks.length, 0)
  assert.ok(scanNeighborAgreement([exact, box(18, [31,30])]).picks.some(p => p.number === 31))
  const wrapped = scanNeighborAgreement([box(2, [40,40,40,40,12,5,2,39])])
  assert.ok(!wrapped.ranked.some(p => p.proofs.some(proof => proof.last != null)))
})

test('reverse/count L uses displayed counts and cannot wrap the horizontal leg', () => {
  const make = row => scanNeighborAgreement([box(2, row)]).ranked
  const matches = rows => rows.find(r => r.number === 22)?.proofs.filter(p => p.k != null) ?? []
  assert.equal(matches(make([1,1,1,1,1,12,1,1,1,1,1,5,7])).length, 0)
  const sample = box(2, [12,1,1,1,1,1,5,7])
  sample.values[6].seedCount = 2
  assert.equal(matches(scanNeighborAgreement([sample]).ranked).length, 0)
})

test('12, 5, 7 confirms 22 through every immediate rotation and reading direction', () => {
  const paths = {
    L: [[8,14],[8,2],[6,12],[6,0],[13,12],[13,14],[1,0],[1,2]],
    I: [[7,6],[7,8],[7,1],[7,13]],
    diagonal: [[7,0],[7,2],[7,12],[7,14]],
  }
  for (const [shape, positions] of Object.entries(paths)) for (const [j, k] of positions) {
    // For straight paths reflect the endpoint across the pivot to find the start.
    const i = shape === 'L' ? 7 : 2 * j - k
    const row = Array(18).fill(40)
    row[i] = 12; row[j] = 5; row[k] = 7
    const found = scanNeighborAgreement([box(2, row)]).ranked.find(r => r.number === 22)
    assert.ok(found?.proofs.some(p => p.shape === shape && p.i === i && p.j === j && p.k === k), `${shape}: ${i},${j},${k}`)
  }
})

test('neighbor scan cannot use tomorrow’s cells or wrap into the next row', async () => {
  const draws = JSON.parse(await readFile(new URL('../public/all_draws.json', import.meta.url), 'utf8')).slice(0, 100)
  const scan = scanAsOfDraw(draws, 100, 50, directions)
  assert.ok(scan.ranked.length)
  assert.deepEqual(scanAsOfDraw([...draws, [3,11,22,31,39]], 100, 50, directions), scan)
  const { ranked } = scanNeighborAgreement([box(1, [1,2,3,4,5,12,10])])
  assert.ok(!ranked.find(item => item.number === 11)?.proofs.some(p => p.i === 5 && p.j === 6))
})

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

test('finds triad bridge proofs with adjacent/diagonal three-box combinations', () => {
  const boxes = [
    { seed: 5, values: [{ n: 25, seedCount: 1 }, { n: 3, seedCount: 1 }, { n: 38, seedCount: 1 }] },
    { seed: 8, values: [{ n: 5, seedCount: 1 }, { n: 10, seedCount: 1 }, { n: 25, seedCount: 1 }] },
  ]
  const before = structuredClone(boxes)
  const matches = findTriadBridgeMatches(boxes)
  assert.ok(matches.some(match =>
    match.seed === 5 &&
    match.number === 28 &&
    (match.formula === '25 + 3 = 28' || match.formula === '3 + 25 = 28') &&
    match.targetFormula === '38 - 10 = 28'))
  assert.ok(matches.some(match =>
    match.seed === 8 &&
    match.number === 15 &&
    (match.formula === '5 + 10 = 15' || match.formula === '10 + 5 = 15') &&
    match.targetFormula === '25 - 10 = 15'))
  assert.deepEqual(boxes, before)
})

test('finds seed-index bridge with two nearby confirmations and filters fake single support', () => {
  const boxes = [
    { seed: 1, values: [{ n: 9, seedCount: 1 }] },
    { seed: 2, values: [{ n: 9, seedCount: 1 }] },
    { seed: 3, values: [{ n: 9, seedCount: 1 }] },
    { seed: 4, values: [{ n: 9, seedCount: 1 }] },
    { seed: 42, values: [{ n: 24, seedCount: 1 }, { n: 30, seedCount: 5 }, { n: 26, seedCount: 1 }, { n: 5, seedCount: 1 }] },
  ]
  const matches = findSeedIndexedSupportMatches(boxes)
  assert.ok(matches.some(match =>
    match.seed === 42 &&
    match.seedIndex === 5 &&
    match.number === 25 &&
    match.formula === '30 - 5 = 25' &&
    match.targetFormula.includes('24 + 1s = 25') &&
    match.targetFormula.includes('26 - 1s = 25')))
  assert.ok(!matches.some(match => match.number === 15 && match.targetFormula.includes('5 + 10 = 15') && !match.targetFormula.includes('|')))
})

test('second hop: 15 - (3 + 2) = 10 lands on touching 10, so 10 -/+ 1s gives 9 and 11', () => {
  const values = [10, 12, 13, 5, 6, 16, 15, 20, 21, 31, 4, 22, 32, 25, 30, 37, 28].map(n => ({ n, seedCount: 1 }))
  const matches = findSecondHopMatches([{ seed: 10, values }])
  const nine = matches.find(match => match.number === 9 && match.formula.startsWith('15 - (3 + 2) = 10'))
  assert.ok(nine)
  assert.equal(nine.targetFormula, '10 - 1s = 9')
  assert.deepEqual(nine.supporters.map(cell => cell.number), [15, 32])
  assert.ok(matches.some(match => match.number === 11 && match.targetFormula === '10 + 1s = 11'))
  assert.ok(!matches.some(match => match.supporters.some(cell => cell.number === 37) && match.supporters.some(cell => cell.number === 10)))
})

test('supportStep makes second-seed supporters use 2s/20 instead of the displayed 1s', () => {
  const box = values => ({ seed: 12, values: values.map(n => ({ n, seedCount: 1 })) })
  // 20 - 2 = 18 is only supported by 16 + 2 and 20 - 2 when supporters use the seed step (2s)
  const boxes = [
    { seed: 1, values: [{ n: 9, seedCount: 1 }] },
    box([20, 16, 17, 24]),
  ]
  const legacy = findSeedIndexedSupportMatches(boxes).filter(match => match.seed === 12 && match.number === 18)
  const auto = findSeedIndexedSupportMatches(boxes, { supportStep: 'auto' }).filter(match => match.seed === 12 && match.number === 18)
  assert.equal(legacy.length, 0)
  assert.ok(auto.length > 0)
})

test('finds carry-chain proof (37 + carry(7) = 44 with nearby 43 + 1s = 44)', () => {
  const boxes = [{ seed: 10, values: [{ n: 7, seedCount: 1 }, { n: 43, seedCount: 1 }, { n: 12, seedCount: 1 }, { n: 13, seedCount: 1 }, { n: 14, seedCount: 1 }, { n: 15, seedCount: 1 }, { n: 37, seedCount: 1 }] }]
  const chains = findCarryChainMatches(boxes, { maxNumber: 45 })
  assert.ok(chains.some(match => match.number === 44 &&
    match.formula.includes('37 + 7 (carry of 7) = 44') &&
    match.targetFormula === '43 + 1s = 44'))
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

test('pattern ranking rewards same-seed multi-proof consensus', () => {
  const ranked = rankPatternEvidence([
    {
      number: 57, patternSeeds: 2, puzzleSeeds: 1, stepSeeds: 0, countSeeds: 1, derivedSeeds: 1,
      patternMatches: [
        { seed: 2, formula: '64 - (6 + 1) = 57', targetFormula: '57 = 57' },
        { seed: 4, formula: '59 - 2 = 57', targetFormula: '57 = 57' },
      ],
      derivedMatches: [
        { seed: 2, formula: '64 - (6 + 1) = 57' },
      ],
      countMatches: [
        { seed: 2, formula: '55 + 2 = 57', targetFormula: '57 = 57' },
      ],
      stepMatches: [],
    },
    {
      number: 57, patternSeeds: 2, puzzleSeeds: 1, stepSeeds: 0, countSeeds: 1, derivedSeeds: 1,
      patternMatches: [
        { seed: 2, formula: '64 - (6 + 1) = 57', targetFormula: '57 = 57' },
        { seed: 4, formula: '59 - 2 = 57', targetFormula: '57 = 57' },
      ],
      derivedMatches: [],
      countMatches: [],
      stepMatches: [],
    },
  ])
  assert.ok(ranked[0].score > ranked[1].score)
  assert.ok(ranked[0].consensusSeedCount > ranked[1].consensusSeedCount)
})

test('pattern ranking allows strong chain/bridge candidates even with low pattern seeds', () => {
  const ranked = rankPatternEvidence([
    {
      number: 44,
      patternSeeds: 0,
      puzzleSeeds: 0,
      stepSeeds: 0,
      countSeeds: 1,
      derivedSeeds: 0,
      chainSeeds: 1,
      patternMatches: [],
      derivedMatches: [],
      stepMatches: [],
      chainMatches: [
        { seed: 10, formula: '37 + 7 (carry of 7) = 44', targetFormula: '43 + 1s = 44' },
      ],
      countMatches: [
        { seed: 10, formula: '43 + 1 = 44', targetFormula: '43 + 1s = 44' },
      ],
    },
  ])
  assert.equal(ranked[0].number, 44)
  assert.ok(ranked[0].score > 0)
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

test('builds close-friend proof for count-bridge outputs not already in captured values', () => {
  const boxes = [
    { seed: 58, values: [{ n: 10, seedCount: 3 }, { n: 58, seedCount: 1 }, { n: 61, seedCount: 1 }, { n: 64, seedCount: 1 }] },
  ]
  const closeFriends = buildPuzzleBoxCloseFriends(boxes, { perNumberProofs: 4, maxNumbersPerSeed: 200, maxNumber: 69 })
  const seed58 = closeFriends.find(item => item.seed === 58)
  const proof13 = seed58.items.find(item => item.number === 13)
  assert.ok(proof13)
  assert.ok(proof13.friends.includes(10))
  assert.ok(proof13.friends.includes(58))
  assert.ok(proof13.proofs.some(proof => proof.includes('10 + 3 = 13') && proof.includes('(count rule)')))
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

test('supports configurable max number for non-lotto games', () => {
  const draws = [
    [61, 62, 63, 64, 65],
    [60, 62, 64, 66, 68],
    [55, 57, 59, 61, 63],
    [52, 54, 56, 58, 60],
    [50, 53, 56, 59, 62],
    [45, 50, 55, 60, 65],
    [44, 49, 54, 59, 64],
    [43, 48, 53, 58, 63],
    [42, 47, 52, 57, 62],
    [41, 46, 51, 56, 61],
    [40, 45, 50, 55, 60],
  ]
  const result = analyzePuzzleBrain(draws, { directions, maxNumber: 69, windowSize: 10 })
  assert.ok(['insufficient-evidence', 'duplicate-data', 'experimental'].includes(result.status))
})

test('brain ranking keeps immediate-proof candidates ahead of weak random-looking ones', () => {
  const draws = [
    [1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15], [16, 17, 18, 19, 20], [21, 22, 23, 24, 25],
    [26, 27, 28, 29, 30], [31, 32, 33, 34, 35], [36, 37, 38, 39, 40], [41, 42, 43, 44, 45], [1, 6, 11, 16, 21],
    [2, 7, 12, 17, 22], [3, 8, 13, 18, 23], [4, 9, 14, 19, 24], [5, 10, 15, 20, 25], [26, 31, 36, 41, 45],
    [27, 32, 37, 42, 44], [28, 33, 38, 43, 40], [29, 34, 39, 41, 35], [30, 35, 40, 42, 32], [1, 12, 23, 34, 45],
    [2, 13, 24, 35, 41], [3, 14, 25, 36, 42], [4, 15, 26, 37, 43], [5, 16, 27, 38, 44], [6, 17, 28, 39, 45],
    [7, 18, 29, 34, 40], [8, 19, 30, 33, 41], [9, 20, 31, 32, 42], [10, 21, 22, 43, 44], [11, 12, 23, 24, 45],
  ]
  const result = analyzePuzzleBrain(draws, { directions, windowSize: 20 })
  assert.ok(result.ranked.length > 0)
  assert.ok(result.ranked.slice(0, 5).every(item =>
    (item.directSeedCount || 0) > 0 || (item.stepSeeds || 0) > 0 || (item.chainSeedCount || item.chainSeeds || 0) > 0 || (item.countBridgeSeedCount || 0) > 0))
})
