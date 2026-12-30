// ─── PICK 3 PREDICTION ENGINE (normalized digits) ────────────────────────────
// Digits are normalized to 1–10 internally (raw 0–9 stored as +1)

export const P3_MAIN_MAX = 10
export const P3_FIRE_MAX = 10

export function p3BuildFreqMap(draws) {
  const freq = {}
  draws.forEach(d => d.numbers.forEach(n => { freq[n] = (freq[n] || 0) + 1 }))
  return freq
}

export function p3BuildFireFreqMap(draws) {
  const freq = {}
  draws.forEach(d => { if (d.fire) freq[d.fire] = (freq[d.fire] || 0) + 1 })
  return freq
}

export function p3BuildGapMap(draws) {
  const gaps = {}
  for (let n = 1; n <= P3_MAIN_MAX; n++) gaps[n] = draws.length
  draws.forEach((d, i) => {
    d.numbers.forEach(n => { gaps[n] = draws.length - 1 - i })
  })
  return gaps
}

export function p3GetHotCold(draws, lastN = 30) {
  const recent = draws.slice(-lastN)
  const freq = p3BuildFreqMap(recent)
  const all = []
  for (let n = 1; n <= P3_MAIN_MAX; n++) all.push({ number: n, count: freq[n] || 0 })
  all.sort((a, b) => b.count - a.count)
  return { hot: all.slice(0, 5), cold: all.slice(-5).reverse() }
}

export function p3GetHotColdFire(draws, lastN = 30) {
  const recent = draws.slice(-lastN)
  const freq = p3BuildFireFreqMap(recent)
  const all = []
  for (let n = 1; n <= P3_FIRE_MAX; n++) all.push({ number: n, count: freq[n] || 0 })
  all.sort((a, b) => b.count - a.count)
  return { hot: all.slice(0, 5), cold: all.slice(-5).reverse() }
}

export function p3AnalyzeZones(draws) {
  const zones = [
    { label: '0–2', min: 1, max: 3 },
    { label: '3–5', min: 4, max: 6 },
    { label: '6–9', min: 7, max: 10 }
  ]
  const last20 = draws.slice(-20)
  const denom = Math.max(last20.length, 1)
  return zones.map(z => {
    const count = last20.reduce((sum, d) =>
      sum + d.numbers.filter(n => n >= z.min && n <= z.max).length, 0)
    return { ...z, count, avg: +(count / denom).toFixed(2) }
  })
}

export function p3AnalyzeSums(draws) {
  const sums = draws.map(d => d.numbers.reduce((a, b) => a + b, 0))
  const avg = Math.round(sums.reduce((a, b) => a + b, 0) / (sums.length || 1))
  const min = sums.length ? Math.min(...sums) : 0
  const max = sums.length ? Math.max(...sums) : 0
  return { sums, avg, min, max }
}

export function p3ComputeFullPrediction(draws, windowSize = 50) {
  if (!draws || draws.length < 2) return null
  const N = draws.length
  const seeds = draws[N - 1].numbers.slice()
  const seedSet = new Set(seeds)

  const trans = {}
  const seedCount = {}
  for (let i = 0; i < N - 1; i++) {
    draws[i].numbers.forEach(from => {
      if (!trans[from]) trans[from] = {}
      seedCount[from] = (seedCount[from] || 0) + 1
      draws[i + 1].numbers.forEach(to => { trans[from][to] = (trans[from][to] || 0) + 1 })
    })
  }

  const wStart = Math.max(0, N - windowSize - 1)
  const t50 = {}
  const sc50 = {}
  for (let i = wStart; i < N - 1; i++) {
    draws[i].numbers.forEach(from => {
      if (!t50[from]) t50[from] = {}
      sc50[from] = (sc50[from] || 0) + 1
      draws[i + 1].numbers.forEach(to => { t50[from][to] = (t50[from][to] || 0) + 1 })
    })
  }

  const appear = {}
  const lastSeen = {}
  for (let n = 1; n <= P3_MAIN_MAX; n++) { appear[n] = 0; lastSeen[n] = -1 }
  draws.forEach((d, i) => d.numbers.forEach(n => { appear[n]++; lastSeen[n] = i }))
  const gap = {}
  for (let n = 1; n <= P3_MAIN_MAX; n++) gap[n] = N - 1 - lastSeen[n]

  const laserDirect = {}
  const laserCorner = {}
  for (let n = 1; n <= P3_MAIN_MAX; n++) { laserDirect[n] = 0; laserCorner[n] = 0 }
  seeds.forEach(seed => {
    for (let step = 1; step <= 6; step++) {
      const up = seed - step
      if (up >= 1) {
        laserDirect[up]++
        if (up - 1 >= 1) laserCorner[up - 1]++
        if (up + 1 <= P3_MAIN_MAX) laserCorner[up + 1]++
      }
      const down = seed + step
      if (down <= P3_MAIN_MAX) {
        laserDirect[down]++
        if (down - 1 >= 1) laserCorner[down - 1]++
        if (down + 1 <= P3_MAIN_MAX) laserCorner[down + 1]++
      }
    }
  })

  const transScore = {}
  const w50Score = {}
  for (let n = 1; n <= P3_MAIN_MAX; n++) { transScore[n] = 0; w50Score[n] = 0 }
  seeds.forEach(seed => {
    const sc = seedCount[seed] || 1
    Object.entries(trans[seed] || {}).forEach(([to, cnt]) => { transScore[+to] += cnt / sc * 100 })
    const sc5 = sc50[seed] || 1
    Object.entries(t50[seed] || {}).forEach(([to, cnt]) => { w50Score[+to] += cnt / sc5 * 100 })
  })

  const maxLaserD = Math.max(...Object.values(laserDirect), 1)
  const maxLaserC = Math.max(...Object.values(laserCorner), 1)
  const maxTrans = Math.max(...Object.values(transScore), 1)
  const maxW50 = Math.max(...Object.values(w50Score), 1)
  const maxFreq = Math.max(...Object.values(appear), 1)
  const maxGap = Math.max(...Object.values(gap), 1)

  const W_LASER = 0.30
  const W_CORNER = 0.16
  const W_TRANS = 0.25
  const W_W50 = 0.17
  const W_GAP = 0.08
  const W_FREQ = 0.04

  const results = []
  for (let n = 1; n <= P3_MAIN_MAX; n++) {
    if (seedSet.has(n)) continue
    const lD = laserDirect[n] / maxLaserD * 100
    const lC = laserCorner[n] / maxLaserC * 100
    const tr = transScore[n] / maxTrans * 100
    const w5 = w50Score[n] / maxW50 * 100
    const fr = appear[n] / maxFreq * 100
    const gp = gap[n] / maxGap * 100
    const final = +(W_LASER * lD + W_CORNER * lC + W_TRANS * tr + W_W50 * w5 + W_GAP * gp + W_FREQ * fr).toFixed(1)
    results.push({ number: n, score: final, freq: +(appear[n] / N * 100).toFixed(1), gap: gap[n] })
  }

  results.sort((a, b) => b.score - a.score)
  const maxScore = results[0]?.score || 1
  results.forEach(r => {
    r.tier = r.score >= maxScore * 0.8 ? 'hot' : r.score >= maxScore * 0.6 ? 'warm' : 'cold'
  })

  return { results, seeds, nextDrawNum: N + 1, drawNum: N, generatedAt: new Date().toISOString() }
}

export function p3PredictFire(draws) {
  if (!draws || draws.length < 2) return []
  const N = draws.length
  const freq = {}
  const lastSeen = {}
  for (let n = 1; n <= P3_FIRE_MAX; n++) { freq[n] = 0; lastSeen[n] = -1 }
  draws.forEach((d, i) => {
    if (d.fire) {
      freq[d.fire]++
      lastSeen[d.fire] = i
    }
  })
  const gap = {}
  for (let n = 1; n <= P3_FIRE_MAX; n++) gap[n] = N - 1 - lastSeen[n]

  const fireTrans = {}
  for (let i = 1; i < N; i++) {
    const from = draws[i - 1].fire
    const to = draws[i].fire
    if (from && to) {
      if (!fireTrans[from]) fireTrans[from] = {}
      fireTrans[from][to] = (fireTrans[from][to] || 0) + 1
    }
  }

  const lastFire = draws[N - 1].fire
  const scores = []
  for (let n = 1; n <= P3_FIRE_MAX; n++) {
    const transScore = lastFire ? (fireTrans[lastFire]?.[n] || 0) * 3 : 0
    const gapBonus = gap[n] > 4 ? gap[n] : 0
    const freqScore = freq[n]
    scores.push({ number: n, score: +(transScore + gapBonus + freqScore).toFixed(1), gap: gap[n], freq: freq[n] })
  }
  return scores.sort((a, b) => b.score - a.score)
}

export function p3ComputeLaserHits(displayDraws, colIdx, rowNum, maxNumber = P3_MAIN_MAX) {
  const rowIdx = rowNum - 1
  const numCols = displayDraws.length
  const drawSets = displayDraws.map(d => new Set(Array.isArray(d) ? d : d.numbers))
  const dirs = {
    NE: { dc: +1, dr: -1 },
    NW: { dc: -1, dr: -1 },
    SE: { dc: +1, dr: +1 },
    SW: { dc: -1, dr: +1 }
  }
  const hits = { NE: [], NW: [], SE: [], SW: [] }
  const cornerTouch = { NE: [], NW: [], SE: [], SW: [] }

  Object.entries(dirs).forEach(([dir, { dc, dr }]) => {
    let step = 1
    while (true) {
      const ci = colIdx + dc * step
      const ri = rowIdx + dr * step
      if (ci < 0 || ci >= numCols || ri < 0 || ri >= maxNumber) break
      const n = ri + 1
      const appeared = drawSets[ci]?.has(n) || false
      cornerTouch[dir].push({ number: n, colIdx: ci, step, appeared, isCornerAdj: false })
      if (appeared) hits[dir].push({ number: n, colIdx: ci, step })
      const adjRi = dr < 0 ? ri - 1 : ri + 1
      const adjN = adjRi + 1
      if (adjRi >= 0 && adjRi < maxNumber) {
        const adjAppeared = drawSets[ci]?.has(adjN) || false
        cornerTouch[dir].push({ number: adjN, colIdx: ci, step, appeared: adjAppeared, isCornerAdj: true })
        if (adjAppeared) hits[dir].push({ number: adjN, colIdx: ci, step })
      }
      step++
    }
  })

  const numDirMap = {}
  Object.entries(hits).forEach(([dir, arr]) => {
    arr.forEach(({ number }) => {
      if (!numDirMap[number]) numDirMap[number] = []
      numDirMap[number].push(dir)
    })
  })
  const multiDir = Object.entries(numDirMap)
    .map(([n, dirsHit]) => ({ number: +n, dirs: dirsHit, count: dirsHit.length }))
    .sort((a, b) => b.count - a.count)
  const allHitNumbers = new Set(Object.keys(numDirMap).map(Number))
  return { hits, multiDir, numDirMap, allHitNumbers, cornerTouch }
}
