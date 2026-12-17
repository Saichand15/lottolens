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
import HotGrid from './pages/HotGrid'
import TicketBuilder from './pages/TicketBuilder'
import History from './pages/History'
import Analysis from './pages/Analysis'
import AddResult from './pages/AddResult'
import NumberInspector from './pages/NumberInspector'
import PredictPage from './pages/PredictPage'
import AutoSequence from './pages/AutoSequence'
import BeamConsensus from './pages/BeamConsensus'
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
import './App.css'

function RequireAuth({ session, loading }) {
  const location = useLocation()
  if (loading) return null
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
            <Route path="/lotto/hotgrid"   element={<HotGrid />} />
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