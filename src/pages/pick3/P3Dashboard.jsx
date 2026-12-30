import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { fetchAllP3Draws } from '../../lib/supabase'
import {
  p3ComputeFullPrediction,
  p3BuildGapMap,
  p3GetHotCold,
  p3GetHotColdFire,
  p3AnalyzeZones,
  p3PredictFire,
  p3AnalyzeSums
} from '../../utils/p3Engine'
import '../powerball/PBDashboard.css'

const d = n => n - 1

export default function P3Dashboard() {
  const [draws, setDraws] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchAllP3Draws()
      .then(setDraws)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-loading"><div className="spinner" /><span>Loading Pick 3 draws…</span></div>
  if (error) return <div className="page-error">⚠ {error}</div>
  if (!draws.length) return <div className="page-error">No Pick 3 draws yet. <Link to="/pick3/add">Add the first draw →</Link></div>

  const latest = draws[draws.length - 1]
  const nextId = latest.id + 1
  const pred = p3ComputeFullPrediction(draws)
  const top3 = pred?.results.slice(0, 3) || []
  const firePred = p3PredictFire(draws)
  const topFire = firePred.slice(0, 5)
  const gaps = p3BuildGapMap(draws)
  const { hot, cold } = p3GetHotCold(draws, 30)
  const { hot: hotFire } = p3GetHotColdFire(draws, 30)
  const zones = p3AnalyzeZones(draws)
  const { avg: sumAvg } = p3AnalyzeSums(draws)
  const mostOverdue = Object.entries(gaps).sort((a, b) => b[1] - a[1])[0]

  return (
    <div className="pb-dashboard">
      <div className="pb-dash-header">
        <div>
          <h1 className="pb-dash-title"><span className="pb-icon">🟣</span> Pick 3 Dashboard</h1>
          <p className="pb-dash-sub">{draws.length} draws loaded · latest #{latest.id}{latest.date ? ` · ${latest.date}` : ''} ({latest.session})</p>
        </div>
        <Link to="/pick3/add" className="pb-btn-add">+ Add Draw #{nextId}</Link>
      </div>

      <div className="pb-cards">
        <div className="pb-card pb-card-latest">
          <div className="pb-card-label">Draw #{latest.id} — Latest</div>
          <div className="pb-ball-row">
            {latest.numbers.map((n, idx) => <span key={`${n}-${idx}`} className="pb-ball pb-ball-white">{d(n)}</span>)}
            <span className="pb-ball pb-ball-red">{d(latest.fire)}</span>
          </div>
          <div className="pb-card-sub">Session: {latest.session} · Sum: {latest.numbers.reduce((a, b) => a + b, 0) - 3} · Fire: {d(latest.fire)}</div>
        </div>

        <div className="pb-card pb-card-pred">
          <div className="pb-card-label">Draw #{nextId} — Predicted Top 3 + Fire</div>
          <div className="pb-ball-row">
            {top3.map(({ number, score }) => (
              <div key={number} className="pb-pred-wrap">
                <span className="pb-ball pb-ball-pred">{d(number)}</span>
                <span className="pb-pred-score">{score}</span>
              </div>
            ))}
            <div className="pb-pred-wrap">
              <span className="pb-ball pb-ball-pred-red">{d(topFire[0]?.number || 1)}</span>
              <span className="pb-pred-score">Fire</span>
            </div>
          </div>
          <Link to="/pick3/predict" className="pb-card-sub pb-link-action">Full prediction →</Link>
        </div>

        <div className="pb-card pb-card-stats">
          <div className="pb-card-label">Quick Stats</div>
          <div className="pb-stats-grid">
            <div className="pb-stat"><span className="pb-stat-val">{draws.length}</span><span className="pb-stat-lbl">Total Draws</span></div>
            <div className="pb-stat"><span className="pb-stat-val">{d(hot[0]?.number || 1)}</span><span className="pb-stat-lbl">Hottest #</span></div>
            <div className="pb-stat"><span className="pb-stat-val">{d(cold[0]?.number || 1)}</span><span className="pb-stat-lbl">Coldest #</span></div>
            <div className="pb-stat"><span className="pb-stat-val">{d(Number(mostOverdue?.[0] || 1))}</span><span className="pb-stat-lbl">Most Overdue</span></div>
            <div className="pb-stat"><span className="pb-stat-val">{sumAvg - 3}</span><span className="pb-stat-lbl">Avg Sum</span></div>
            <div className="pb-stat"><span className="pb-stat-val" style={{ color: '#7c3aed' }}>{d(hotFire[0]?.number || 1)}</span><span className="pb-stat-lbl">Hot Fire</span></div>
          </div>
        </div>
      </div>

      <div className="pb-mid">
        <div className="pb-card">
          <div className="pb-card-label">🔥 Hot Digits (last 30)</div>
          <div className="pb-ball-row pb-ball-row-wrap">
            {hot.map(({ number, count }) => (
              <div key={number} className="pb-num-wrap">
                <span className="pb-ball pb-ball-hot">{d(number)}</span>
                <span className="pb-num-count">{count}x</span>
              </div>
            ))}
          </div>
        </div>

        <div className="pb-card">
          <div className="pb-card-label">❄️ Cold Digits (last 30)</div>
          <div className="pb-ball-row pb-ball-row-wrap">
            {cold.map(({ number, count }) => (
              <div key={number} className="pb-num-wrap">
                <span className="pb-ball pb-ball-cold">{d(number)}</span>
                <span className="pb-num-count">{count}x</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="pb-card">
        <div className="pb-card-label">📊 Zone Distribution (last 20 draws)</div>
        <div className="pb-zones">
          {zones.map(z => (
            <div key={z.label} className="pb-zone">
              <div className="pb-zone-label">{z.label}</div>
              <div className="pb-zone-bar-wrap"><div className="pb-zone-bar" style={{ width: `${Math.min(z.avg / 2 * 100, 100)}%` }} /></div>
              <div className="pb-zone-val">{z.count} <span>({z.avg}/draw)</span></div>
            </div>
          ))}
        </div>
      </div>

      <div className="pb-card">
        <div className="pb-card-label">🟣 Top Fire Predictions</div>
        <div className="pb-ball-row pb-ball-row-wrap">
          {topFire.map(({ number, gap }) => (
            <div key={number} className="pb-pred-wrap">
              <span className="pb-ball pb-ball-pred-red">{d(number)}</span>
              <span className="pb-pred-score">gap:{gap}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pb-quick-links">
        <Link to="/pick3/history" className="pb-ql-btn">📜 History</Link>
        <Link to="/pick3/predict" className="pb-ql-btn">🔮 Full Predict</Link>
        <Link to="/pick3/fire-hotgrid?tab=truefriends" className="pb-ql-btn">💜 Fire True Friends</Link>
        <Link to="/pick3/fire-matrix" className="pb-ql-btn">🟣 Fire Matrix</Link>
        <Link to="/pick3/add" className="pb-ql-btn pb-ql-add">+ Add Result</Link>
      </div>
    </div>
  )
}
