import { useMemo, useState } from 'react'
import { scanAsOfDraw } from '../utils/neighborAgreement'
import { evaluateProofLearner } from '../utils/puzzleProofLearner'

const location = i => `R${Math.floor(i / 6) + 1}C${i % 6 + 1}`

export default function NeighborAgreement({ draws, drawNumber, windowSize, directions, options }) {
  const maxNumber = options?.maxNumber ?? 45
  const [reported, setReported] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const [showLearner, setShowLearner] = useState(false)
  const learner = useMemo(() => showLearner && Object.values(directions).some(Boolean)
    ? evaluateProofLearner(draws, drawNumber, windowSize, directions, options) : null,
    [showLearner, draws, drawNumber, windowSize, directions, options])
  const scan = useMemo(() => scanAsOfDraw(draws, drawNumber, windowSize, directions, options),
    [draws, drawNumber, windowSize, directions, options])
  const checks = useMemo(() => {
    if (!showHistory) return []
    const rows = []
    for (let d = Math.max(1, drawNumber - 10); d < drawNumber; d++) {
      const { picks } = scanAsOfDraw(draws, d, windowSize, directions, options)
      rows.push({ d, picks, hits: picks.filter(p => draws[d].includes(p.number)) })
    }
    return rows
  }, [draws, drawNumber, windowSize, directions, showHistory, options])
  if (!Object.values(directions).some(Boolean)) return <p>Enable a capture direction to scan neighboring cells.</p>
  const saved = draws[drawNumber]
  const entered = reported.trim().split(/[\s,]+/).map(Number)
  const valid = entered.length === 5 && new Set(entered).size === 5 && entered.every(n => Number.isInteger(n) && n >= 1 && n <= maxNumber)
  const actual = saved || (valid ? entered : [])
  const picks = scan.picks.map(p => p.number)
  const otherSupported = scan.eligible.map(item => item.number).filter(n => !picks.includes(n))
  const visible = [...new Set([...picks, ...otherSupported, ...actual])]
  return <section className="hg-neighbor-check" aria-label="Automatic neighbor check">
    <h3>Automatic neighbor check · D{drawNumber} → D{drawNumber + 1}</h3>
    <p><strong>Shortlist for D{drawNumber + 1}: {picks.join(', ') || 'none'}</strong></p>
    <p><strong>Also supported, below the cutoff:</strong> {otherSupported.join(', ') || 'none'}</p>
    <p>Open a number to see the seed and calculation.</p>
    <details onToggle={e => setShowLearner(e.currentTarget.open)}><summary>Test the learned ranking</summary>
      {learner && <><p>One neuron learns from seed coverage and types of arithmetic matches. Only numbers already supported by two qualifying boxes can appear.</p>
        {learner.count != null && <p>40 training draws, then 10 separate test draws. Hits per suggestion: learned {learner.hits}/{learner.count}, rule shortlist {learner.ruleHits}/{learner.ruleCount}. Chance reference: 5/{maxNumber}.</p>}
        <p>{learner.status}</p><p><strong>Learned suggestions: {learner.picks.join(', ') || 'none'}</strong></p></>}
    </details>
    <details><summary>How the shortlist works</summary>
      <p>A number needs an exact displayed answer or a confirmed three-cell calculation in at least two seed boxes. Each box counts once. If numbers tie across the cutoff, none of those tied numbers is picked.</p>
    </details>
    {!saved && <label>Next draw not recorded. Check a reported result: <input value={reported} placeholder="Five numbers" onChange={e => setReported(e.target.value)} /></label>}
    {!saved && reported && !valid && <p>Enter five different numbers from 1 to {maxNumber}.</p>}
    {!!actual.length && <p>{saved ? 'Recorded' : 'Reported'} result: {actual.join(', ')} · {actual.filter(n => picks.includes(n)).length} shortlist hits.</p>}
    {visible.map(n => {
      const row = scan.ranked.find(item => item.number === n)
      return <details key={n}><summary>{n} — {picks.includes(n) ? 'shortlisted' : otherSupported.includes(n) ? 'supported, below cutoff' : row ? 'match, not qualified' : 'no immediate match'}{row && ` · ${row.confirmedSeeds.size} qualifying boxes`}</summary>
        {row ? <><p>{row.confirmedSeeds.size} qualifying boxes out of {row.seeds.size} with a match.</p>
          <ul>{row.proofs.map(({ seed, i, j, k, last, shape, a, b, exact }) => <li key={`${seed}-${i}-${j}-${k ?? 'pair'}-${last ?? ''}`}>
            Seed {seed}, {[i,j,k,last].filter(index => index != null).map(location).join(' → ')} ({shape || 'pair'}): {a} = {b}{a !== String(n) && b !== String(n) && ` = ${n}`} · {exact ? 'exact displayed answer' : 'calculations agree'}
          </li>)}</ul></> : <p>No immediate path matched {n}.</p>}
      </details>
    })}
    <details onToggle={e => setShowHistory(e.currentTarget.open)}><summary>Last 10 completed checks</summary>
      {checks.length ? checks.map(({ d, picks: list, hits }) => <p key={d}>D{d} → D{d + 1}: picks [{list.map(p => p.number).join(', ')}], result [{draws[d].join(', ')}], hits [{hits.map(p => p.number).join(', ')}].</p>) : <p>No earlier completed checks.</p>}
    </details>
  </section>
}
