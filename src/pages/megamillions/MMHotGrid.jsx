import { fetchAllMMDraws, invalidateMMCache } from '../../lib/supabase'
import { mmComputeLaserHits, MM_MAIN_MAX } from '../../utils/mmEngine'
import WhiteBallHotGrid from '../shared/WhiteBallHotGrid'

export default function MMHotGrid() {
  return <WhiteBallHotGrid gameName="Mega Millions" maxNumber={MM_MAIN_MAX} fetchDraws={fetchAllMMDraws} invalidateCache={invalidateMMCache} computeLaserHits={mmComputeLaserHits} />
}
