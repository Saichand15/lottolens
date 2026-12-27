import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { analyzePuzzleChanges, buildSupports, forecastNextPuzzles } from '../src/utils/puzzleChanges.js'
import { buildPuzzleBoxes } from '../src/utils/puzzleCapture.js'

const directions = { NE: true, NW: true, SE: true, SW: true }
const loadDraws = async () => JSON.parse(await readFile(new URL('../public/all_draws.json', import.meta.url), 'utf8')).map(draw => [...draw].sort((a, b) => a - b))

test('what-changed panel reuses the real puzzle: "now" boxes and repeated-seed "before" boxes are identical', async () => {
  const draws = await loadDraws()
  let repeatsChecked = 0
  for (let d = draws.length - 60; d <= draws.length; d++) {
    const changes = analyzePuzzleChanges(draws, d, { windowSize: 100, directions })
    const nowHistory = draws.slice(Math.max(0, d - 100), d)
    const realNow = buildPuzzleBoxes(nowHistory, nowHistory.length - 1, directions, nowHistory.slice(-5))
    const prevHistory = draws.slice(Math.max(0, d - 1 - 100), d - 1)
    const realPrev = buildPuzzleBoxes(prevHistory, prevHistory.length - 1, directions, prevHistory.slice(-5))
    for (const change of changes) {
      assert.deepEqual(change.nowNumbers, realNow.find(b => b.seed === change.seed).values.map(v => v.n))
      const prevReal = realPrev.find(b => b.seed === change.seed)
      if (prevReal) {
        repeatsChecked++
        assert.deepEqual(change.prevNumbers, prevReal.values.map(v => v.n))
      }
    }
  }
  assert.ok(repeatsChecked > 5)
})

test('joined / left / kept partition both boxes and every change has a reason', async () => {
  const draws = await loadDraws()
  const changes = analyzePuzzleChanges(draws, draws.length, { windowSize: 100, directions })
  assert.equal(changes.length, 5)
  for (const change of changes) {
    const kept = change.nowNumbers.filter(n => change.prevNumbers.includes(n))
    assert.equal(change.joined.length + kept.length, change.nowNumbers.length)
    assert.equal(change.left.length + kept.length, change.prevNumbers.length)
    ;[...change.joined, ...change.left].forEach(item => assert.ok(item.reason.length > 0))
    change.moved.forEach(item => assert.notEqual(item.from, item.to))
  }
})

test('support recipes reproduce the engine pair/triple counts', async () => {
  const draws = await loadDraws()
  const history = draws.slice(-100)
  const boxes = buildPuzzleBoxes(history, history.length - 1, directions, history.slice(-5))
  for (const box of boxes) {
    const supports = buildSupports(box.touched)
    for (const value of box.values) {
      assert.equal(supports.get(value.n).pairs.size, value.pairCount)
      assert.equal(supports.get(value.n).triples.size, value.tripleCount)
    }
  }
})

test('returns nothing when there is no previous draw', () => {
  assert.deepEqual(analyzePuzzleChanges([[1, 2, 3, 4, 5]], 1), [])
  assert.deepEqual(forecastNextPuzzles([[1, 2, 3, 4, 5]], 1), [])
})

test('next-draw forecast: real next puzzle = locked-in numbers + the "if drawn" numbers that really were drawn', async () => {
  const draws = await loadDraws()
  let puzzles = 0
  for (let d = draws.length - 80; d < draws.length; d++) {
    const seeds = [...draws[d - 1], 3, 17, 30, 44]
    const forecast = forecastNextPuzzles(draws, d, { windowSize: 100, directions, seeds })
    const hist = draws.slice(Math.max(0, d + 1 - 100), d + 1)
    const real = buildPuzzleBoxes([...hist.slice(0, -1), [...new Set(seeds)]], hist.length - 1, directions, hist.slice(-5))
    for (const f of forecast) {
      puzzles++
      const locked = [...f.lockedJoiners.map(item => item.number), ...f.lockedKeep]
      const expected = new Set([...locked, ...f.ifDrawn.filter(n => draws[d].includes(n))])
      const actual = new Set(real.find(box => box.seed === f.seed).values.map(v => v.n))
      if (expected.size <= 20) assert.deepEqual([...actual].sort((a, b) => a - b), [...expected].sort((a, b) => a - b), `seed ${f.seed} after D${d}`)
      else locked.forEach(n => assert.ok(actual.size <= 20))
      f.leavingAnyway.forEach(item => assert.ok(!actual.has(item.number), `leaving-anyway ${item.number} stayed in seed ${f.seed} after D${d}`))
      assert.ok(f.lockedJoiners.every(item => !f.curNumbers.includes(item.number)))
    }
  }
  assert.ok(puzzles >= 80 * 5)
})
