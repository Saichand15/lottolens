import { fetchAllP3Draws, invalidateP3Cache } from '../../lib/supabase'
import { p3ComputeLaserHits, P3_MAIN_MAX } from '../../utils/p3Engine'
import WhiteBallHotGrid from '../shared/WhiteBallHotGrid'

export default function P3HotGrid() {
  return (
    <WhiteBallHotGrid
      gameName="Pick 3"
      maxNumber={P3_MAIN_MAX}
      fetchDraws={fetchAllP3Draws}
      invalidateCache={invalidateP3Cache}
      computeLaserHits={p3ComputeLaserHits}
      formatNumber={n => n - 1}
      bonusField="fire"
      bonusLabel="Fireball"
    />
  )
}
