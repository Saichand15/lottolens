import { useState, useEffect } from 'react'
import BeamPredictPage from '../../components/BeamPredictPage'
import { fetchAllP3Draws } from '../../lib/supabase'

export default function P3BeamPredict() {
  const [draws, setDraws] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchAllP3Draws().then(setDraws).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-loading"><div className="spinner" /><span>Loading Pick 3 beam predictor…</span></div>
  if (!draws.length) return <div className="page-error">No Pick 3 draws yet.</div>

  return (
    <BeamPredictPage
      draws={draws}
      maxNumber={10}
      bonusField="fire"
      maxBonus={10}
      bonusLabel="Fire"
      gameName="Pick 3"
      accent="#7c3aed"
    />
  )
}
