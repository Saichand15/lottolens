import { useState, useEffect } from 'react'
import { fetchAllP3Draws } from '../../lib/supabase'
import { p3ComputeFullPrediction, p3PredictFire } from '../../utils/p3Engine'
import '../powerball/PBPredict.css'

const d = n => n - 1

export default function P3Predict() {
  const [draws, setDraws] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('main')
  const [pickedNums, setPickedNums] = useState([])
  const [pickedFire, setPickedFire] = useState(null)

  useEffect(() => {
    fetchAllP3Draws()
      .then(setDraws)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-loading"><div className="spinner" /><span>Loading…</span></div>
  if (error) return <div className="page-error">⚠ {error}</div>
  if (!draws.length) return <div className="page-error">No draws yet.</div>

  const pred = p3ComputeFullPrediction(draws)
  const firePred = p3PredictFire(draws)

  const togglePick = n => {
    setPickedNums(prev =>
      prev.includes(n) ? prev.filter(x => x !== n)
        : prev.length < 3 ? [...prev, n].sort((a, b) => a - b)
          : prev
    )
  }

  const tierColor = t => t === 'hot' ? '#ef4444' : t === 'warm' ? '#f59e0b' : '#6b7280'

  return (
    <div className="pb-predict">
      <div className="pb-pred-header">
        <div>
          <h1 className="pb-pred-title">🔮 Pick 3 Predictor</h1>
          <p className="pb-pred-sub">Seeds: {pred?.seeds.map(d).join(', ')} · Draw #{pred?.nextDrawNum}</p>
        </div>
        <div className="pb-pred-tabs">
          <button className={`pb-tab ${tab === 'main' ? 'active' : ''}`} onClick={() => setTab('main')}>Digits</button>
          <button className={`pb-tab ${tab === 'fire' ? 'active' : ''}`} onClick={() => setTab('fire')}>🟣 Fire</button>
        </div>
      </div>

      {(pickedNums.length > 0 || pickedFire) && (
        <div className="pb-ticket">
          <div className="pb-ticket-label">🎟 Your Ticket</div>
          <div className="pb-ticket-balls">
            {Array.from({ length: 3 }).map((_, i) => <span key={i} className={`pb-ball ${pickedNums[i] ? 'pb-ball-white' : 'pb-ball-empty'}`}>{pickedNums[i] != null ? d(pickedNums[i]) : '?'}</span>)}
            <span className={`pb-ball ${pickedFire ? 'pb-ball-red' : 'pb-ball-empty-red'}`}>{pickedFire ? d(pickedFire) : '?'}</span>
          </div>
          <button className="pb-clear-btn" onClick={() => { setPickedNums([]); setPickedFire(null) }}>Clear</button>
        </div>
      )}

      {tab === 'main' && (
        <div className="pb-pred-main">
          <div className="pb-pred-legend">
            <span className="pb-legend-dot" style={{ background: '#ef4444' }} /> Hot &nbsp;
            <span className="pb-legend-dot" style={{ background: '#f59e0b' }} /> Warm &nbsp;
            <span className="pb-legend-dot" style={{ background: '#6b7280' }} /> Cold &nbsp;
            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>· Click to pick (max 3)</span>
          </div>
          <div className="pb-pred-grid">
            {pred?.results.map(({ number, score, tier, gap }) => (
              <div key={number} className={`pb-pred-card ${pickedNums.includes(number) ? 'picked' : ''}`} onClick={() => togglePick(number)} style={{ '--tier-color': tierColor(tier) }}>
                <div className="ppc-tier-bar" />
                <div className="ppc-number">{d(number)}</div>
                <div className="ppc-score">{score}</div>
                <div className="ppc-gap">gap {gap}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'fire' && (
        <div className="pb-pred-pblist">
          <p className="pb-pb-sub">Click a Fire number to select it for your ticket</p>
          <div className="pb-pb-grid">
            {firePred.map(({ number, score, gap, freq }) => (
              <div key={number} className={`pb-pb-card ${pickedFire === number ? 'picked' : ''}`} onClick={() => setPickedFire(prev => prev === number ? null : number)}>
                <span className="pb-ball pb-ball-red">{d(number)}</span>
                <div className="pb-pb-info">
                  <span className="pb-pb-score">Score: {score}</span>
                  <span className="pb-pb-gap">Gap: {gap} · {freq}x</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
