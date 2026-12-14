import { useState } from 'react'
import './PuzzleBrainEvidence.css'

function Proof({ item, boxes, preferredMethod }) {
  const [selected, setSelected] = useState(0)
  const patterns = (item.patternMatches || []).map(match => ({
      seed: match.seed, formula: match.formula, targetFormula: match.targetFormula,
      operands: [match.left.index, match.right.index], target: match.target.index, kind: 'Neighbor arithmetic',
    }))
  const steps = (item.stepMatches || []).map(match => ({
      seed: match.seed, formula: match.formula,
      operands: [(match.row - 1) * 6 + match.column - 1],
      target: (match.targetRow - 1) * 6 + match.targetColumn - 1, kind: 'Adjacent s-count',
    }))
  const chains = (item.chainMatches || []).map(match => ({
      seed: match.seed, formula: match.formula, targetFormula: match.targetFormula,
      operands: [match.base.index, match.anchor.index], target: match.target.index, kind: 'Carry chain',
    }))
  const triads = (item.triadMatches || []).map(match => ({
      seed: match.seed, formula: match.formula, targetFormula: match.targetFormula,
      operands: [match.left.index, match.right.index], target: match.target.index, kind: 'Triad bridge',
    }))
  const seedIndexed = (item.seedIndexMatches || []).map(match => ({
      seed: match.seed, formula: match.formula, targetFormula: match.targetFormula,
      operands: [match.source.index, ...(match.supporters || []).slice(0, 2).map(cell => cell.index)],
      target: match.source.index, kind: 'Seed-index bridge',
    }))
  const matches = [
    ...(preferredMethod === 'seed-step' ? [...steps, ...patterns] : [...patterns, ...steps]),
    ...chains,
    ...triads,
    ...seedIndexed,
    ...(item.derivedMatches || []).map(match => ({
      seed: match.seed, formula: match.formula, targetFormula: null,
      operands: [match.left.index, match.right.index], target: null, kind: 'Neighbor formula (derived)',
    })),
    ...(item.countMatches || []).map(match => ({
      seed: match.seed, formula: match.formula, targetFormula: match.targetFormula || null,
      operands: [(match.row - 1) * 6 + match.column - 1],
      target: Number.isInteger(match.targetRow) && Number.isInteger(match.targetColumn)
        ? (match.targetRow - 1) * 6 + match.targetColumn - 1
        : null,
      kind: match.targetFormula ? 's-count bridge' : 'Standalone s-count',
    })),
  ]
  if (!matches.length) return <p>No matching calculations in these boxes.</p>
  const active = matches[selected] || matches[0]
  const box = boxes.find(candidate => candidate.seed === active.seed)
  if (!box) return <p>Source seed box is unavailable.</p>

  return (
    <div className="pbe-proof">
      <label className="pbe-select-label">
        Seed box and calculation
        <select value={matches[selected] ? selected : 0} onChange={event => setSelected(Number(event.target.value))}>
          {matches.map((match, index) => (
            <option key={index} value={index}>
              Seed {match.seed} · {match.kind}: {match.formula}
            </option>
          ))}
        </select>
      </label>
      <div className="pbe-formula">
        <strong>Seed {active.seed}</strong> · {active.formula}
        {active.targetFormula && <span> · nearby: {active.targetFormula}</span>}
      </div>
      <div className="pbe-legend">
        <span><i className="pbe-key-input" /> Blue: calculation input</span>
        <span><i className="pbe-key-target" /> Green: matching nearby cell</span>
      </div>
      <div className="pbe-grid" aria-label={`Seed ${active.seed} puzzle for ${item.number}`}>
        {box.values.map((cell, index) => (
          <div key={index} className={`pbe-cell ${active.operands.includes(index) ? 'pbe-cell-input' : ''} ${active.target === index ? 'pbe-cell-target' : ''}`}>
            <strong>{cell.n ?? cell.number}</strong>
            <small>{cell.seedCount}s</small>
          </div>
        ))}
      </div>
      {active.kind === 'Standalone s-count' && <p className="pbe-note">Standalone calculation; no neighboring match is claimed.</p>}
    </div>
  )
}

export default function PuzzleBrainEvidence({ items, boxes, emptyMessage, preferredMethod }) {
  const [number, setNumber] = useState(null)
  if (!items.length) return <p className="pbe-note">{emptyMessage}</p>
  const active = items.find(item => item.number === number) || items[0]
  return (
    <div className="pbe">
      <div className="pbe-numbers" aria-label="Choose a number to inspect">
        {items.map(item => (
          <button key={item.number} type="button" className={`pbe-number ${active.number === item.number ? 'pbe-number-active' : ''}`}
            aria-pressed={active.number === item.number} onClick={() => setNumber(item.number)}>
            <strong>{item.number}</strong>
            <span>{item.patternSeeds || 0} neighbor / {item.chainSeeds || 0} chain / {item.triadSeeds || 0} triad / {item.seedIndexSeeds || 0} seed-index / {item.derivedSeeds || 0} derived / {item.stepSeeds || 0} s-count</span>
          </button>
        ))}
      </div>
      <Proof key={`${active.number}-${preferredMethod}`} item={active} boxes={boxes} preferredMethod={preferredMethod} />
    </div>
  )
}
