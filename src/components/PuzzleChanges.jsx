import { useMemo, useState } from 'react'
import { analyzePuzzleChanges, forecastNextPuzzles } from '../utils/puzzleChanges'
import { buildPuzzleBoxes } from '../utils/puzzleCapture'
import './PuzzleChanges.css'

const JOIN_LABEL = { 'newest-draw': 'new draw', support: 'new support', both: 'new draw + support', top20: 'climbed in' }
const LEAVE_LABEL = { 'aged-out': 'aged out', 'support-lost': 'support lost', both: 'aged out + support lost', top20: 'pushed out' }
const DRIVER_LABEL = { triple: 'triple count', pair: 'pair count', recent: 'recent count', others: 'others joining/leaving' }

function NumberRow({ label, numbers, joined = [], left = [] }) {
  return (
    <div className="pc-row">
      <span className="pc-row-label">{label}</span>
      <div className="pc-chips">
        {numbers.map((n, index) => (
          <span key={`${label}-${n}`} className={`pc-chip ${joined.includes(n) ? 'pc-chip-join' : ''} ${left.includes(n) ? 'pc-chip-left' : ''}`} title={`place ${index + 1}`}>{n}</span>
        ))}
        {!numbers.length && <span className="pc-muted">empty</span>}
      </div>
    </div>
  )
}

function ChangeList({ title, items, labels, tone }) {
  if (!items.length) return null
  return (
    <div className="pc-block">
      <h4 className={`pc-block-title pc-${tone}`}>{title} ({items.length})</h4>
      {items.map(item => (
        <details key={`${tone}-${item.number}`} className="pc-item">
          <summary>
            <span className={`pc-num pc-num-${tone}`}>{item.number}</span>
            <span className="pc-tag">{labels[item.kind]}</span>
            <span className="pc-place">place {item.place}</span>
          </summary>
          <p className="pc-reason">{item.reason}</p>
          {item.examples.map((example, index) => <code key={index} className="pc-code">{example}</code>)}
        </details>
      ))}
    </div>
  )
}

const DEFAULT_RELIABILITY = [
  'Locked-in joiners and leavers come straight from the puzzle rules, so they are exact except when the 20-number cap cuts the lowest ones.',
  'Which of the "joins only if drawn" numbers really joins is decided by the lottery draw.',
  'The forecast predicts the PUZZLE, not the lottery draw: being in a puzzle has not been shown to make a number more likely to be drawn.',
]

function Chips({ numbers, tone }) {
  return (
    <div className="pc-chips">
      {numbers.map(n => <span key={`${tone}-${n}`} className={`pc-chip ${tone ? `pc-chip-${tone}` : ''}`}>{n}</span>)}
    </div>
  )
}

function ForecastSection({ draws, drawNumber, windowSize, directions, buildBoxes, maxNumber, reliability }) {
  const [extra, setExtra] = useState([])
  const [input, setInput] = useState('')
  const currentSeeds = useMemo(() => draws[drawNumber - 1] || [], [draws, drawNumber])
  const seeds = useMemo(() => [...new Set([...currentSeeds, ...extra])], [currentSeeds, extra])
  const forecasts = useMemo(
    () => forecastNextPuzzles(draws, drawNumber, { windowSize, directions, buildBoxes, maxNumber, seeds }),
    [draws, drawNumber, windowSize, directions, buildBoxes, maxNumber, seeds],
  )

  const consensus = useMemo(() => {
    const bySeed = new Map()
    forecasts.filter(f => currentSeeds.includes(f.seed)).forEach(f => f.lockedJoiners.forEach(item => bySeed.set(item.number, [...(bySeed.get(item.number) || []), f.seed])))
    return [...bySeed.entries()].sort((a, b) => b[1].length - a[1].length || a[0] - b[0])
  }, [forecasts, currentSeeds])

  function addSeed(event) {
    event.preventDefault()
    const n = Number(input)
    if (Number.isInteger(n) && n >= 1 && n <= maxNumber && !seeds.includes(n)) setExtra(prev => [...prev, n])
    setInput('')
  }

  if (!forecasts.length) return null
  const next = drawNumber + 1

  return (
    <section className="pc-forecast" aria-label={`Forecast for D${next}`}>
      <h3 className="pc-section-title">Next draw forecast - D{next}</h3>
      <p className="hg-history-note">
        The beams of the next puzzle only read draws that already exist, so which numbers will be touched and every recipe result are known now.
        Only the 5 numbers of D{next} are unknown: a number is in a puzzle when 2+ pairs produce it and it is drawn in the last 5 draws.
        <strong> Will join for sure</strong> = already drawn in the last 4 draws and gets 2+ pairs. <strong>Joins only if drawn</strong> = gets 2+ pairs but must appear in D{next}.
      </p>

      <div className="pc-summary">
        <span><strong>{consensus.length}</strong> numbers will newly join at least one of the 5 current seeds</span>
        {!!consensus.length && (
          <span>sure joiners by seed count: {consensus.slice(0, 12).map(([n, list]) => <span key={n} className="pc-chip pc-chip-join" title={`seeds ${list.join(', ')}`}>{n} x{list.length}</span>)}</span>
        )}
      </div>

      <form className="pc-seed-form" onSubmit={addSeed}>
        <label>
          Check another seed (if this number is drawn next)
          <input type="number" min="1" max={maxNumber} value={input} onChange={event => setInput(event.target.value)} className="hg-history-input" placeholder={`1-${maxNumber}`} />
        </label>
        <button type="submit" className="pc-btn">Add</button>
        {!!extra.length && <button type="button" className="pc-btn pc-btn-ghost" onClick={() => setExtra([])}>Clear extra seeds</button>}
      </form>

      <div className="pc-grid">
        {forecasts.map(f => (
          <article key={`forecast-${f.seed}`} className="pc-card" aria-label={`Forecast for seed ${f.seed}`}>
            <h3 className="pc-card-title">
              Seed <span className="hg-num-badge">{f.seed}</span> at D{f.nextDraw}
              {!currentSeeds.includes(f.seed) && <span className="pc-tag pc-tag-repeat">extra seed</span>}
            </h3>
            <NumberRow label={`D${drawNumber}`} numbers={f.curNumbers} left={[...f.leavingAnyway.map(item => item.number), ...f.leavingIfNotDrawn]} />

            <div className="pc-block">
              <h4 className="pc-block-title pc-join">Will join for sure ({f.lockedJoiners.length})</h4>
              {!f.lockedJoiners.length && <span className="pc-muted">no new number is locked in</span>}
              {f.lockedJoiners.map(item => (
                <details key={`fj-${f.seed}-${item.number}`} className="pc-item">
                  <summary>
                    <span className="pc-num pc-num-join">{item.number}</span>
                    <span className="pc-tag">{item.pairs} pairs / {item.triples} triples</span>
                    <span className="pc-place">last drawn D{item.lastSeen ?? '?'}</span>
                  </summary>
                  <p className="pc-reason">Drawn in the last 4 draws and the next touched numbers make 2+ pairs for it.</p>
                  {item.examples.map((example, index) => <code key={index} className="pc-code">{example}</code>)}
                </details>
              ))}
            </div>

            {!!f.lockedKeep.length && (
              <div className="pc-block">
                <h4 className="pc-block-title">Stays ({f.lockedKeep.length})</h4>
                <Chips numbers={f.lockedKeep} />
              </div>
            )}

            {(!!f.leavingAnyway.length || !!f.leavingIfNotDrawn.length) && (
              <div className="pc-block">
                <h4 className="pc-block-title pc-left">Leaves</h4>
                {!!f.leavingAnyway.length && (
                  <div className="pc-reason">Leaves even if drawn (under 2 pairs next draw or not drawn recently): <Chips numbers={f.leavingAnyway.map(item => item.number)} tone="left" /></div>
                )}
                {!!f.leavingIfNotDrawn.length && (
                  <div className="pc-reason">Leaves unless drawn in D{f.nextDraw} (aged past 5 draws): <Chips numbers={f.leavingIfNotDrawn} tone="warn" /></div>
                )}
              </div>
            )}

            <details className="pc-item">
              <summary>
                <span className="pc-tag">Joins only if drawn</span>
                <span className="pc-place">{f.ifDrawn.length} numbers</span>
              </summary>
              <p className="pc-reason">Strongest first. Any of these joins this puzzle if it appears in D{f.nextDraw}.</p>
              <Chips numbers={f.ifDrawn.slice(0, 15)} tone="warn" />
              {!!f.cannotJoin.length && (
                <>
                  <p className="pc-reason">Would NOT join even if drawn (under 2 pairs):</p>
                  <Chips numbers={f.cannotJoin} />
                </>
              )}
            </details>
            {f.crowded && <p className="pc-muted">{f.lockedCount} numbers are already locked in, close to the 20-number cap, so the lowest-ranked may be cut when D{f.nextDraw} adds its numbers.</p>}
          </article>
        ))}
      </div>

      <details className="pc-rules">
        <summary>How reliable is this forecast?</summary>
        <ol>{reliability.map((line, index) => <li key={index}>{line}</li>)}</ol>
      </details>
    </section>
  )
}

export default function PuzzleChanges({ draws, drawNumber, windowSize, directions, buildBoxes = buildPuzzleBoxes, maxNumber = 45, reliability = DEFAULT_RELIABILITY }) {
  const changes = useMemo(
    () => analyzePuzzleChanges(draws, drawNumber, { windowSize, directions, buildBoxes }),
    [draws, drawNumber, windowSize, directions, buildBoxes],
  )

  const summary = useMemo(() => {
    const joinedBySeed = new Map()
    let joined = 0
    let left = 0
    let fromNewest = 0
    let agedOut = 0
    changes.forEach(change => {
      joined += change.joined.length
      left += change.left.length
      fromNewest += change.joined.filter(item => item.drawnNow).length
      agedOut += change.left.filter(item => item.kind === 'aged-out' || item.kind === 'both').length
      change.joined.forEach(item => joinedBySeed.set(item.number, [...(joinedBySeed.get(item.number) || []), change.seed]))
    })
    const repeated = [...joinedBySeed.entries()].filter(([, seeds]) => seeds.length >= 2).sort((a, b) => b[1].length - a[1].length || a[0] - b[0])
    return { joined, left, fromNewest, agedOut, repeated }
  }, [changes])

  if (!changes.length) return <p className="hg-tab-empty">Pick a draw that has a previous draw to compare.</p>

  return (
    <div className="pc-wrap">
      <ForecastSection draws={draws} drawNumber={drawNumber} windowSize={windowSize} directions={directions} buildBoxes={buildBoxes} maxNumber={maxNumber} reliability={reliability} />

      <h3 className="pc-section-title">What changed in D{drawNumber}</h3>
      <p className="hg-history-note">
        Compares each seed&apos;s puzzle in D{drawNumber} with the same seed one draw earlier (D{drawNumber - 1}). The puzzle numbers themselves are untouched; this only explains the difference.
      </p>

      <div className="pc-summary">
        <span><strong>{summary.joined}</strong> joined ({summary.fromNewest} are numbers drawn in D{drawNumber})</span>
        <span><strong>{summary.left}</strong> left ({summary.agedOut} simply aged past 5 draws)</span>
        {!!summary.repeated.length && (
          <span>joined in 2+ seeds: {summary.repeated.map(([n, seeds]) => <span key={n} className="pc-chip pc-chip-join" title={`seeds ${seeds.join(', ')}`}>{n} x{seeds.length}</span>)}</span>
        )}
      </div>

      <details className="pc-rules">
        <summary>How a puzzle changes between two draws</summary>
        <ol>
          <li>The beam from the seed probes the draw k draws back at seed -/+ k (or one cell further). Each new draw pushes every older draw one step further out, so about 60% of the touched numbers are different every draw.</li>
          <li>Every pair and triple of touched numbers runs through the digit recipes. A recipe never changes; what changes is which numbers are touched.</li>
          <li>A number can only be in a puzzle if it was drawn in the last 5 draws and at least 2 pairs produce it. New draw = 5 numbers become eligible and the ones from 5 draws ago stop.</li>
          <li>Up to 20 are kept (most recent first), then shown by pair + triple + recent count. Triples multiply fast, so one touched number joining or leaving moves many places.</li>
        </ol>
      </details>

      <div className="pc-grid">
        {changes.map(change => (
          <article key={change.seed} className="pc-card" aria-label={`Changes in seed ${change.seed}`}>
            <h3 className="pc-card-title">
              Seed <span className="hg-num-badge">{change.seed}</span>
              {change.repeatSeed && <span className="pc-tag pc-tag-repeat">drawn again</span>}
            </h3>
            <NumberRow label={`D${drawNumber - 1}`} numbers={change.prevNumbers} left={change.left.map(item => item.number)} />
            <NumberRow label={`D${drawNumber}`} numbers={change.nowNumbers} joined={change.joined.map(item => item.number)} />
            <ChangeList title="Joined" items={change.joined} labels={JOIN_LABEL} tone="join" />
            <ChangeList title="Left" items={change.left} labels={LEAVE_LABEL} tone="left" />
            {!!change.moved.length && (
              <div className="pc-block">
                <h4 className="pc-block-title">Biggest position jumps</h4>
                {change.moved.slice(0, 5).map(item => (
                  <details key={`move-${item.number}`} className="pc-item">
                    <summary>
                      <span className="pc-num">{item.number}</span>
                      <span className="pc-tag">{item.move > 0 ? `up ${item.move}` : `down ${-item.move}`}</span>
                      <span className="pc-place">place {item.from} to {item.to}</span>
                    </summary>
                    <p className="pc-reason">
                      Score (pair + triple + recent) {item.scoreBefore} to {item.scoreAfter}. Biggest driver: {DRIVER_LABEL[item.driver]}.
                    </p>
                    <code className="pc-code">pair {item.pairs[0]} to {item.pairs[1]} | triple {item.triples[0]} to {item.triples[1]} | recent {item.recent[0]} to {item.recent[1]}</code>
                  </details>
                ))}
              </div>
            )}
            <p className="pc-touched">
              Touched numbers: {change.touchedAdded.length ? <span className="pc-plus">+{change.touchedAdded.join(' +')}</span> : <span className="pc-muted">none added</span>}
              {' '}
              {change.touchedDropped.length ? <span className="pc-minus">-{change.touchedDropped.join(' -')}</span> : <span className="pc-muted">none dropped</span>}
            </p>
          </article>
        ))}
      </div>
    </div>
  )
}
