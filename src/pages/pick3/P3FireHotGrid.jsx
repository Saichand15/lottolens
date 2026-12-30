import { fetchAllP3Draws, invalidateP3Cache } from '../../lib/supabase'
import { p3ComputeLaserHits, P3_FIRE_MAX } from '../../utils/p3Engine'
import WhiteBallHotGrid from '../shared/WhiteBallHotGrid'

async function fetchP3FireDraws() {
  const rows = await fetchAllP3Draws()
  return rows.map(r => ({
    id: r.id,
    date: r.date,
    session: r.session,
    numbers: [r.fire],
  }))
}

export default function P3FireHotGrid() {
  return (
    <WhiteBallHotGrid
      gameName="Pick 3 Fireball"
      maxNumber={P3_FIRE_MAX}
      fetchDraws={fetchP3FireDraws}
      invalidateCache={invalidateP3Cache}
      computeLaserHits={p3ComputeLaserHits}
      formatNumber={n => n - 1}
    />
  )
}
