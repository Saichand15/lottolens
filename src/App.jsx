import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import { supabase } from './lib/supabase'
import { isAdminEmail } from './lib/authAccess'
import { isEmailApproved } from './lib/approvalService'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import AdminPage from './pages/AdminPage'
import Dashboard from './pages/Dashboard'
import MatrixPage from './pages/MatrixPage'
import LottoHotGrid from './pages/lotto/LottoHotGrid'
import TicketBuilder from './pages/TicketBuilder'
import History from './pages/History'
import Analysis from './pages/Analysis'
import AddResult from './pages/AddResult'
import NumberInspector from './pages/NumberInspector'
import PredictPage from './pages/PredictPage'
import AutoSequence from './pages/AutoSequence'
import BeamConsensus from './pages/BeamConsensus'
import TrueFriendsHub from './pages/TrueFriendsHub'
import PBDashboard from './pages/powerball/PBDashboard'
import PBPredict from './pages/powerball/PBPredict'
import PBHistory from './pages/powerball/PBHistory'
import PBAddResult from './pages/powerball/PBAddResult'
import PBMatrixPage from './pages/powerball/PBMatrixPage'
import PBBallMatrixPage from './pages/powerball/PBBallMatrixPage'
import PBBeamPredict from './pages/powerball/PBBeamPredict'
import PBHotGrid from './pages/powerball/PBHotGrid'
import LottoBeamPredict from './pages/LottoBeamPredict'
import MMBeamPredict from './pages/megamillions/MMBeamPredict'
import MMDashboard from './pages/megamillions/MMDashboard'
import MMPredict from './pages/megamillions/MMPredict'
import MMHistory from './pages/megamillions/MMHistory'
import MMAddResult from './pages/megamillions/MMAddResult'
import MMMatrixPage from './pages/megamillions/MMMatrixPage'
import MMBallMatrixPage from './pages/megamillions/MMBallMatrixPage'
import MMHotGrid from './pages/megamillions/MMHotGrid'
import P3Dashboard from './pages/pick3/P3Dashboard'
import P3Predict from './pages/pick3/P3Predict'
import P3History from './pages/pick3/P3History'
import P3AddResult from './pages/pick3/P3AddResult'
import P3MatrixPage from './pages/pick3/P3MatrixPage'
import P3FireMatrixPage from './pages/pick3/P3FireMatrixPage'
import P3BeamPredict from './pages/pick3/P3BeamPredict'
import P3HotGrid from './pages/pick3/P3HotGrid'
import P3FireHotGrid from './pages/pick3/P3FireHotGrid'
import './App.css'

function RequireAuth({ session, loading }) {
  const location = useLocation()
  const search = new URLSearchParams(location.search)
  const isTrueFriendsTab = (search.get('tab') || '').includes('truefriends') || location.search.includes('tab=truefriends')
  const isShareView = (search.get('share') || '').includes('1') || location.search.includes('share=1')
  const isSharedTrueFriendsRoute =
    isShareView &&
    isTrueFriendsTab &&
    (
      location.pathname === '/lotto/hotgrid' ||
      location.pathname === '/powerball/hotgrid' ||
      location.pathname === '/megamillions/hotgrid' ||
      location.pathname === '/pick3/hotgrid' ||
      location.pathname === '/pick3/fire-hotgrid'
    )

  if (loading) return null
  if (isSharedTrueFriendsRoute) return <Outlet />
  if (!session) return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

function PublicLoginOnly({ session, loading, children }) {
  if (loading) return null
  if (session) return <Navigate to="/lotto" replace />
  return children
}

function RequireAdmin({ session, loading }) {
  if (loading) return null
  if (!session) return <Navigate to="/login" replace />
  if (!isAdminEmail(session?.user?.email || '')) return <Navigate to="/lotto" replace />
  return <Outlet />
}

function AppRoutes() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const location = useLocation()
  const isMatrixRoute = location.pathname.includes('/matrix')

  useEffect(() => {
    let active = true

    async function applySessionAccess(nextSession) {
      if (!nextSession) {
        setSession(null)
        return
      }

      const email = nextSession?.user?.email || ''
      if (isAdminEmail(email)) {
        setSession(nextSession)
        return
      }

      const approved = await isEmailApproved(email)
      if (!approved) {
        await supabase.auth.signOut()
        setSession(null)
        return
      }

      setSession(nextSession)
    }

    supabase.auth.getSession()
      .then(({ data }) => {
        if (active) {
          return applySessionAccess(data.session ?? null)
        }
      })
      .catch(() => {
        if (active) {
          setSession(null)
        }
      })
      .finally(() => {
        if (active) {
          setAuthLoading(false)
        }
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        applySessionAccess(nextSession ?? null).finally(() => setAuthLoading(false))
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  if (authLoading) {
    return (
      <>
        <Navbar user={null} />
        <main className="app-main app-main-loading">
          <div className="app-loading">Loading LottoLens…</div>
        </main>
      </>
    )
  }

  return (
    <>
      <Navbar user={session?.user ?? null} />
      <main className={`app-main ${isMatrixRoute ? 'app-main--matrix' : ''}`}>
        <Routes>
          <Route path="/login"  element={<PublicLoginOnly session={session} loading={authLoading}><LoginPage session={session} /></PublicLoginOnly>} />
          <Route path="/truefriends" element={<TrueFriendsHub />} />
          <Route element={<RequireAdmin session={session} loading={authLoading} />}>
            <Route path="/admin" element={<AdminPage />} />
          </Route>
          <Route element={<RequireAuth session={session} loading={authLoading} />}>
            {/* Home — game selector */}
            <Route path="/"  element={<HomePage />} />
            {/* LottoLens routes */}
            <Route path="/lotto"           element={<Dashboard />} />
            <Route path="/lotto/auto"      element={<AutoSequence />} />
            <Route path="/lotto/predict"   element={<PredictPage />} />
            <Route path="/lotto/matrix"    element={<MatrixPage />} />
            <Route path="/lotto/hotgrid"   element={<LottoHotGrid />} />
            <Route path="/lotto/ticket"    element={<TicketBuilder />} />
            <Route path="/lotto/history"   element={<History />} />
            <Route path="/lotto/analysis"  element={<Analysis />} />
            <Route path="/lotto/add"       element={<AddResult />} />
            <Route path="/lotto/inspector" element={<NumberInspector />} />
            <Route path="/lotto/beam"         element={<BeamConsensus />} />
            <Route path="/lotto/beam-predict"  element={<LottoBeamPredict />} />
            {/* Powerball routes */}
            <Route path="/powerball"          element={<PBDashboard />} />
            <Route path="/powerball/predict"    element={<PBPredict />} />
            <Route path="/powerball/beam-predict" element={<PBBeamPredict />} />
            <Route path="/powerball/matrix"   element={<PBMatrixPage />} />
            <Route path="/powerball/hotgrid"  element={<PBHotGrid />} />
            <Route path="/powerball/pb-matrix" element={<PBBallMatrixPage />} />
            <Route path="/powerball/history"  element={<PBHistory />} />
            <Route path="/powerball/add"      element={<PBAddResult />} />
            {/* Mega Millions routes */}
            <Route path="/megamillions"           element={<MMDashboard />} />
            <Route path="/megamillions/predict"      element={<MMPredict />} />
            <Route path="/megamillions/beam-predict" element={<MMBeamPredict />} />
            <Route path="/megamillions/matrix"    element={<MMMatrixPage />} />
            <Route path="/megamillions/hotgrid"   element={<MMHotGrid />} />
            <Route path="/megamillions/mb-matrix" element={<MMBallMatrixPage />} />
            <Route path="/megamillions/history"   element={<MMHistory />} />
            <Route path="/megamillions/add"       element={<MMAddResult />} />
            {/* Pick 3 routes */}
            <Route path="/pick3"            element={<P3Dashboard />} />
            <Route path="/pick3/predict"    element={<P3Predict />} />
            <Route path="/pick3/beam-predict" element={<P3BeamPredict />} />
            <Route path="/pick3/matrix"     element={<P3MatrixPage />} />
            <Route path="/pick3/hotgrid"    element={<P3HotGrid />} />
            <Route path="/pick3/fire-matrix" element={<P3FireMatrixPage />} />
            <Route path="/pick3/fire-hotgrid" element={<P3FireHotGrid />} />
            <Route path="/pick3/history"    element={<P3History />} />
            <Route path="/pick3/add"        element={<P3AddResult />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}