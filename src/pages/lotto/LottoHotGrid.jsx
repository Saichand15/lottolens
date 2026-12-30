import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { fetchAllDraws, invalidateDrawsCache } from '../../lib/supabase'
import { computeLaserHits } from '../../utils/predictionEngine'
import HotGrid from '../HotGrid'
import WhiteBallHotGrid from '../shared/WhiteBallHotGrid'

export default function LottoHotGrid() {
  const { search } = useLocation()
  const isShareTrueFriends = useMemo(() => {
    const params = new URLSearchParams(search)
    const tab = params.get('tab') || ''
    const share = params.get('share') || ''
    return (tab === 'truefriends' || search.includes('tab=truefriends')) &&
      (share === '1' || search.includes('share=1'))
  }, [search])

  if (!isShareTrueFriends) return <HotGrid />

  return (
    <WhiteBallHotGrid
      gameName="Lotto"
      maxNumber={45}
      fetchDraws={fetchAllDraws}
      invalidateCache={invalidateDrawsCache}
      computeLaserHits={computeLaserHits}
    />
  )
}
