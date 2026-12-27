import { buildPuzzleBoxes, splitPairDigits } from './puzzleCapture.js'

// Read-only explainer: compares each seed's puzzle at draw D with the same seed one draw earlier
// and says why numbers joined, left or moved. It never changes how a puzzle is built: both boxes
// come from the page's own box builder.

function pairRecipes(aRaw, bRaw) {
  const a = Math.min(aRaw, bRaw)
  const b = Math.max(aRaw, bRaw)
  const A = splitPairDigits(a)
  const B = splitPairDigits(b)
  return [
    [a + b, `${a} + ${b}`], [a + b - 1, `${a} + ${b} - 1`], [a + b + 1, `${a} + ${b} + 1`],
    [A.tens + A.ones + B.tens + B.ones, `${A.tens} + ${A.ones} + ${B.tens} + ${B.ones}`],
    [A.tens + B.tens + A.ones, `${A.tens} + ${B.tens} + ${A.ones}`],
    [A.tens + B.ones, `${A.tens} + ${B.ones}`], [A.ones + B.tens, `${A.ones} + ${B.tens}`], [A.ones + B.ones, `${A.ones} + ${B.ones}`],
    [b - A.ones, `${b} - ${A.ones}`], [b - A.tens, `${b} - ${A.tens}`],
    [a - B.ones - B.tens, `${a} - ${B.ones} - ${B.tens}`], [b - A.ones - A.tens, `${b} - ${A.ones} - ${A.tens}`],
    [b - a, `${b} - ${a}`], [b + A.ones + A.tens, `${b} + ${A.ones} + ${A.tens}`], [a + B.ones + B.tens, `${a} + ${B.ones} + ${B.tens}`],
    [a + B.tens, `${a} + ${B.tens}`], [b + A.tens, `${b} + ${A.tens}`], [b + A.ones, `${b} + ${A.ones}`], [a + B.ones, `${a} + ${B.ones}`],
    [B.ones + A.ones + A.tens, `${B.ones} + ${A.ones} + ${A.tens}`],
    [b - a - 1, `${b} - ${a} - 1`], [b - a + 1, `${b} - ${a} + 1`],
  ].filter(([value]) => Number.isFinite(value) && value >= 1)
}

function tripleRecipes(x, y, z) {
  const [a, b, c] = [x, y, z].sort((p, q) => p - q)
  const A = splitPairDigits(a)
  const B = splitPairDigits(b)
  const C = splitPairDigits(c)
  return [
    [a + b + c, `${a} + ${b} + ${c}`], [a + b + c - 1, `${a} + ${b} + ${c} - 1`], [a + b + c + 1, `${a} + ${b} + ${c} + 1`],
    [c - b - a, `${c} - ${b} - ${a}`], [c - b + a, `${c} - ${b} + ${a}`],
    [c - A.ones - B.ones, `${c} - ${A.ones} - ${B.ones}`], [c + A.ones + B.ones, `${c} + ${A.ones} + ${B.ones}`],
    [A.tens + B.ones + C.ones, `${A.tens} + ${B.ones} + ${C.ones}`], [A.ones + B.ones + C.ones, `${A.ones} + ${B.ones} + ${C.ones}`],
    [a + B.tens + C.tens, `${a} + ${B.tens} + ${C.tens}`], [b - A.ones - C.tens, `${b} - ${A.ones} - ${C.tens}`],
  ].filter(([value]) => Number.isFinite(value) && value >= 1)
}

// value -> { pairs: Map(key -> expr), triples: Map(key -> expr) } for one set of touched numbers
export function buildSupports(touched) {
  const map = new Map()
  const entryFor = value => {
    if (!map.has(value)) map.set(value, { pairs: new Map(), triples: new Map() })
    return map.get(value)
  }
  for (let i = 0; i < touched.length; i++) for (let j = i + 1; j < touched.length; j++) {
    for (const [value, expr] of pairRecipes(touched[i], touched[j])) entryFor(value).pairs.set(`${touched[i]}-${touched[j]}`, expr)
  }
  for (let i = 0; i < touched.length; i++) for (let j = i + 1; j < touched.length; j++) for (let k = j + 1; k < touched.length; k++) {
    for (const [value, expr] of tripleRecipes(touched[i], touched[j], touched[k])) entryFor(value).triples.set(`${touched[i]}-${touched[j]}-${touched[k]}`, expr)
  }
  return map
}

// Where a touched number came from. A beam from `seed` probes the draw k draws back at
// seed -/+ k (or one cell further out), so every older draw is probed one number further each new draw.
export function findBeamOrigins(number, seed, drawNumber, allDraws, maxSteps) {
  const origins = []
  for (let k = 1; k <= maxSteps; k++) {
    const e = drawNumber - k
    if (e < 1) break
    if (!allDraws[e - 1]?.includes(number)) continue
    if (number === seed - k || number === seed - k - 1) origins.push({ drawNumber: e, dir: 'NW', step: k, corner: number === seed - k - 1 })
    if (number === seed + k || number === seed + k + 1) origins.push({ drawNumber: e, dir: 'SW', step: k, corner: number === seed + k + 1 })
  }
  return origins
}

const describeOrigin = origin => origin ? `D${origin.drawNumber} ${origin.dir} step ${origin.step}${origin.corner ? ' (corner)' : ''}` : 'older draw'

function countIn(draws, number) {
  return draws.filter(draw => draw.includes(number)).length
}

function lastDrawWith(allDraws, number, upTo) {
  for (let d = upTo; d >= 1; d--) if (allDraws[d - 1]?.includes(number)) return d
  return null
}

function sliceHistory(allDraws, drawNumber, windowSize) {
  return allDraws.slice(windowSize === 'ALL' ? 0 : Math.max(0, drawNumber - windowSize), drawNumber)
}

// Next-draw forecast for puzzles. The beams of the NEXT puzzle only read draws that already exist,
// so its touched numbers and every pair/triple recipe are known today. Only the 5 numbers of the
// next draw are unknown, and they only matter through the "last 5 draws" rule:
//   puzzle(next) = numbers with >= 2 supporting pairs AND drawn in (last 4 known draws OR next draw).
export function forecastNextPuzzles(allDraws, drawNumber, {
  windowSize = 100,
  directions = { NE: true, NW: true, SE: true, SW: true },
  buildBoxes = buildPuzzleBoxes,
  maxNumber = 45,
  seeds,
} = {}) {
  if (!Array.isArray(allDraws) || drawNumber < 2 || drawNumber > allDraws.length) return []
  const known = sliceHistory(allDraws, drawNumber, windowSize)
  if (known.length < 2) return []
  const seedList = [...new Set(seeds?.length ? seeds : allDraws[drawNumber - 1])]
  const recent4 = known.slice(-4)
  // origin column holds the seeds; beams never read it. Window mirrors the real as-of-next-draw slice.
  const nextHistory = sliceHistory([...allDraws.slice(0, drawNumber), seedList], drawNumber + 1, windowSize)
  const maxSteps = nextHistory.length - 1
  const nextBoxes = buildBoxes(nextHistory, nextHistory.length - 1, directions, recent4)
  const currentBoxes = buildBoxes([...known.slice(0, -1), seedList], known.length - 1, directions, known.slice(-5))

  return seedList.map(seed => {
    const nextBox = nextBoxes.find(box => box.seed === seed)
    const currentBox = currentBoxes.find(box => box.seed === seed)
    const curNumbers = (currentBox?.values || []).map(item => item.n ?? item.number)
    const curSet = new Set(curNumbers)
    const curTouched = new Set(currentBox?.touched || [])
    const supports = buildSupports(nextBox?.touched || [])
    const pairsOf = n => supports.get(n)?.pairs.size || 0
    const triplesOf = n => supports.get(n)?.triples.size || 0

    const locked = []
    const ifDrawn = []
    const cannotJoin = []
    for (let n = 1; n <= maxNumber; n++) {
      const seenRecently = countIn(recent4, n) > 0
      if (pairsOf(n) >= 2) (seenRecently ? locked : ifDrawn).push(n)
      else if (!seenRecently) cannotJoin.push(n)
    }
    const strength = n => pairsOf(n) + triplesOf(n)
    const bySupport = (a, b) => strength(b) - strength(a) || a - b
    const lockedSet = new Set(locked)

    const lockedJoiners = locked.filter(n => !curSet.has(n)).sort(bySupport).map(number => {
      const examples = [...(supports.get(number)?.pairs || [])].slice(0, 2).map(([key, expr]) => {
        const members = key.split('-').map(Number)
        const fresh = members.filter(m => !curTouched.has(m))
        return `${members[0]} + ${members[1]} -> ${expr} = ${number}${fresh.length ? `; newly touched: ${fresh.map(m => `${m} <- ${describeOrigin(findBeamOrigins(m, seed, drawNumber + 1, allDraws, maxSteps)[0])}`).join(', ')}` : ''}`
      })
      const lastSeen = lastDrawWith(allDraws, number, drawNumber)
      return { number, pairs: pairsOf(number), triples: triplesOf(number), lastSeen, examples }
    })
    const lockedKeep = locked.filter(n => curSet.has(n)).sort(bySupport)
    const leavingIfNotDrawn = curNumbers.filter(n => !lockedSet.has(n) && pairsOf(n) >= 2)
    const leavingAnyway = curNumbers.filter(n => !lockedSet.has(n) && pairsOf(n) < 2).map(number => ({
      number, pairs: pairsOf(number), recent: countIn(recent4, number) > 0,
    }))

    return {
      seed,
      nextDraw: drawNumber + 1,
      curNumbers,
      lockedJoiners,
      lockedKeep,
      leavingIfNotDrawn,
      leavingAnyway,
      ifDrawn: ifDrawn.sort(bySupport),
      cannotJoin,
      // locked-in numbers plus the ~5 numbers of the next draw can exceed the 20-number cap
      crowded: locked.length + 5 > 20,
      lockedCount: locked.length,
    }
  })
}

export function analyzePuzzleChanges(allDraws, drawNumber, {
  windowSize = 100,
  directions = { NE: true, NW: true, SE: true, SW: true },
  buildBoxes = buildPuzzleBoxes,
} = {}) {
  if (!Array.isArray(allDraws) || drawNumber < 2 || drawNumber > allDraws.length) return []

  const nowHistory = sliceHistory(allDraws, drawNumber, windowSize)
  const prevBase = sliceHistory(allDraws, drawNumber - 1, windowSize)
  if (nowHistory.length < 2 || !prevBase.length) return []

  const recentNow = nowHistory.slice(-5)
  const recentPrev = prevBase.slice(-5)
  const nowBoxes = buildBoxes(nowHistory, nowHistory.length - 1, directions, recentNow)
  // Same seeds one draw earlier: the origin column is never read by the beams, so swapping it in
  // lets the page's own builder produce those seeds' puzzles as of the previous draw.
  const prevHistory = [...prevBase.slice(0, -1), allDraws[drawNumber - 1]]
  const prevBoxes = buildBoxes(prevHistory, prevHistory.length - 1, directions, recentPrev)
  const maxStepsNow = nowHistory.length - 1
  const maxStepsPrev = prevHistory.length - 1

  return nowBoxes.map(nowBox => {
    const prevBox = prevBoxes.find(box => box.seed === nowBox.seed) || { values: [], touched: [] }
    const seed = nowBox.seed
    const nowNumbers = nowBox.values.map(item => item.n ?? item.number)
    const prevNumbers = prevBox.values.map(item => item.n ?? item.number)
    const prevSet = new Set(prevNumbers)
    const nowSet = new Set(nowNumbers)
    const nowTouched = new Set(nowBox.touched || [])
    const prevTouched = new Set(prevBox.touched || [])
    const supportsNow = buildSupports(nowBox.touched || [])
    const supportsPrev = buildSupports(prevBox.touched || [])
    const pairsOf = (supports, n) => supports.get(n)?.pairs.size || 0
    const entryOf = (box, n) => box.values.find(item => (item.n ?? item.number) === n)

    const joined = nowNumbers.filter(n => !prevSet.has(n)).map(number => {
      const recentBefore = countIn(recentPrev, number)
      const recentAfter = countIn(recentNow, number)
      const pairsBefore = pairsOf(supportsPrev, number)
      const pairsAfter = pairsOf(supportsNow, number)
      const drawnNow = allDraws[drawNumber - 1].includes(number)
      const recentGate = recentBefore === 0 && recentAfter > 0
      const pairGate = pairsBefore < 2 && pairsAfter >= 2
      const gained = [...(supportsNow.get(number)?.pairs || [])].filter(([key]) => !supportsPrev.get(number)?.pairs.has(key)).slice(0, 2)
      const examples = gained.map(([key, expr]) => {
        const members = key.split('-').map(Number)
        const fresh = members.filter(m => !prevTouched.has(m))
        return `${members[0]} + ${members[1]} -> ${expr} = ${number}${fresh.length ? `; newly touched: ${fresh.map(m => `${m} <- ${describeOrigin(findBeamOrigins(m, seed, drawNumber, allDraws, maxStepsNow)[0])}`).join(', ')}` : ''}`
      })
      const reasons = []
      if (recentGate) reasons.push(`drawn in D${drawNumber}, so it passes the last-5-draws rule`)
      if (pairGate) reasons.push(`supporting pairs ${pairsBefore} -> ${pairsAfter} because the touched numbers changed`)
      if (!reasons.length) reasons.push('already eligible and supported; moved into the top 20 as others dropped')
      return {
        number, place: nowNumbers.indexOf(number) + 1,
        kind: recentGate && pairGate ? 'both' : recentGate ? 'newest-draw' : pairGate ? 'support' : 'top20',
        reason: reasons.join(' and '), examples, drawnNow, recentBefore, recentAfter, pairsBefore, pairsAfter,
      }
    })

    const left = prevNumbers.filter(n => !nowSet.has(n)).map(number => {
      const recentBefore = countIn(recentPrev, number)
      const recentAfter = countIn(recentNow, number)
      const pairsBefore = pairsOf(supportsPrev, number)
      const pairsAfter = pairsOf(supportsNow, number)
      const aged = recentBefore > 0 && recentAfter === 0
      const lostSupport = pairsBefore >= 2 && pairsAfter < 2
      const lost = [...(supportsPrev.get(number)?.pairs || [])].filter(([key]) => !supportsNow.get(number)?.pairs.has(key)).slice(0, 2)
      const examples = lost.map(([key, expr]) => {
        const members = key.split('-').map(Number)
        const gone = members.filter(m => !nowTouched.has(m))
        return `${members[0]} + ${members[1]} -> ${expr} = ${number}${gone.length ? `; no longer touched: ${gone.map(m => `${m} (was ${describeOrigin(findBeamOrigins(m, seed, drawNumber - 1, allDraws, maxStepsPrev)[0])})`).join(', ')}` : ''}`
      })
      const reasons = []
      if (aged) reasons.push(`last drawn D${lastDrawWith(allDraws, number, drawNumber) ?? '?'}, now older than 5 draws`)
      if (lostSupport) reasons.push(`supporting pairs ${pairsBefore} -> ${pairsAfter} because the touched numbers changed`)
      if (!reasons.length) reasons.push('still eligible but outranked for the 20 places')
      return {
        number, place: prevNumbers.indexOf(number) + 1,
        kind: aged && lostSupport ? 'both' : aged ? 'aged-out' : lostSupport ? 'support-lost' : 'top20',
        reason: reasons.join(' and '), examples, recentBefore, recentAfter, pairsBefore, pairsAfter,
      }
    })

    const moved = nowNumbers.filter(n => prevSet.has(n)).map(number => {
      const from = prevNumbers.indexOf(number) + 1
      const to = nowNumbers.indexOf(number) + 1
      const before = entryOf(prevBox, number)
      const after = entryOf(nowBox, number)
      const delta = {
        pair: (after.pairCount || 0) - (before.pairCount || 0),
        triple: (after.tripleCount || 0) - (before.tripleCount || 0),
        recent: (after.recentCount || 0) - (before.recentCount || 0),
      }
      const score = item => (item.pairCount || 0) + (item.tripleCount || 0) + (item.recentCount || 0)
      const biggest = Object.entries(delta).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0]
      return {
        number, from, to, move: from - to, delta,
        driver: Math.abs(biggest[1]) === 0 ? 'others' : biggest[0],
        scoreBefore: score(before), scoreAfter: score(after),
        pairs: [before.pairCount || 0, after.pairCount || 0],
        triples: [before.tripleCount || 0, after.tripleCount || 0],
        recent: [before.recentCount || 0, after.recentCount || 0],
      }
    }).filter(item => item.from !== item.to).sort((a, b) => Math.abs(b.move) - Math.abs(a.move) || a.number - b.number)

    return {
      seed,
      repeatSeed: allDraws[drawNumber - 2].includes(seed),
      prevNumbers, nowNumbers, joined, left, moved,
      touchedAdded: [...nowTouched].filter(n => !prevTouched.has(n)).sort((a, b) => a - b),
      touchedDropped: [...prevTouched].filter(n => !nowTouched.has(n)).sort((a, b) => a - b),
    }
  })
}
