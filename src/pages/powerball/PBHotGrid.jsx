import { fetchAllPBDraws, invalidatePBCache } from '../../lib/supabase'
import { pbComputeLaserHits, PB_MAIN_MAX } from '../../utils/pbEngine'
import WhiteBallHotGrid from '../shared/WhiteBallHotGrid'

export default function PBHotGrid() {
  return <WhiteBallHotGrid gameName="Powerball" maxNumber={PB_MAIN_MAX} fetchDraws={fetchAllPBDraws} invalidateCache={invalidatePBCache} computeLaserHits={pbComputeLaserHits} />
}
