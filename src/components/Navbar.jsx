import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { isAdminEmail } from '../lib/authAccess'
import './Navbar.css'

export default function Navbar({ user }) {
  const location = useLocation()
  const searchParams = new URLSearchParams(location.search)
  const isTrueFriendsTab = (searchParams.get('tab') || '').includes('truefriends') || location.search.includes('tab=truefriends')
  const isSharedPuzzleNav = (searchParams.get('share') || '').includes('1') || location.search.includes('share=1')
  const isHome = location.pathname === '/'
  const isPB   = location.pathname.startsWith('/powerball')
  const isMM   = location.pathname.startsWith('/megamillions')
  const isP3   = location.pathname.startsWith('/pick3')
  const isLotto = location.pathname.startsWith('/lotto')
  const isTrueFriendsHub = location.pathname.startsWith('/truefriends')
  const isAdminRoute = location.pathname.startsWith('/admin')
  const isAdmin = isAdminEmail(user?.email || '')
  const isTrueFriendsLotto = location.pathname === '/lotto/hotgrid' && isTrueFriendsTab
  const isTrueFriendsPB = location.pathname === '/powerball/hotgrid' && isTrueFriendsTab
  const isTrueFriendsMM = location.pathname === '/megamillions/hotgrid' && isTrueFriendsTab
  const isTrueFriendsP3 = location.pathname === '/pick3/hotgrid' && isTrueFriendsTab
  const isTrueFriendsP3Fire = location.pathname === '/pick3/fire-hotgrid' && isTrueFriendsTab
  const isPuzzleOnlyNav = isTrueFriendsHub || isSharedPuzzleNav
  const isSharedPuzzlePage = isSharedPuzzleNav && !isTrueFriendsHub
  const brandTarget = isPuzzleOnlyNav ? '/truefriends' : '/'
  const [logoutBusy, setLogoutBusy] = useState(false)

  async function handleLogout() {
    setLogoutBusy(true)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) console.error('Sign-out failed:', error.message)
    } finally {
      setLogoutBusy(false)
    }
  }

  return (
    <nav className="navbar">
      {/* Brand / Home link */}
      <NavLink to={brandTarget} className="navbar-brand">
        <span className="brand-icon">{isPB ? '🔴' : isMM ? '🟡' : isP3 ? '🟣' : isLotto ? '🎱' : '🏠'}</span>
        <span className="brand-name">{isPB ? 'PowerLens' : isMM ? 'MegaLens' : isP3 ? 'PickLens' : isLotto ? 'LottoLens' : 'LensHub'}</span>
      </NavLink>

      {/* Game switcher — hidden on home */}
      {!isHome && !isPuzzleOnlyNav && (
        <div className="navbar-switcher">
          <NavLink to="/lotto" className={`switcher-btn ${isLotto ? 'switcher-active' : ''}`}>
            🎱 LottoLens
          </NavLink>
          <NavLink to="/powerball" className={`switcher-btn ${isPB ? 'switcher-active switcher-active-pb' : ''}`}>
            🔴 Powerball
          </NavLink>
          <NavLink to="/megamillions" className={`switcher-btn ${isMM ? 'switcher-active switcher-active-mm' : ''}`}>
            🟡 Mega Millions
          </NavLink>
          <NavLink to="/pick3" className={`switcher-btn ${isP3 ? 'switcher-active switcher-active-pb' : ''}`}>
            🟣 Pick 3
          </NavLink>
        </div>
      )}

      {/* Nav links */}
      <div className="navbar-links">
        {isHome && (
          <span className="nav-link nav-link-home">Select a game below ↓</span>
        )}
        {isPuzzleOnlyNav && (
          <>
            {isTrueFriendsHub && (
              <>
                <NavLink to="/truefriends" className={isTrueFriendsHub ? 'nav-link active nav-link-truefriends-hub' : 'nav-link nav-link-truefriends-hub'}>
                  🧩 Puzzle Hub
                </NavLink>
                <NavLink to="/lotto/hotgrid?tab=truefriends&share=1" className={isTrueFriendsLotto ? 'nav-link active nav-link-truefriends' : 'nav-link nav-link-truefriends'}>🎱 Lotto Puzzle</NavLink>
                <NavLink to="/powerball/hotgrid?tab=truefriends&share=1" className={isTrueFriendsPB ? 'nav-link active nav-link-truefriends-pb' : 'nav-link nav-link-truefriends-pb'}>🔴 Power Puzzle</NavLink>
                <NavLink to="/megamillions/hotgrid?tab=truefriends&share=1" className={isTrueFriendsMM ? 'nav-link active nav-link-truefriends-mm' : 'nav-link nav-link-truefriends-mm'}>🟡 Mega Puzzle</NavLink>
                <NavLink to="/pick3/hotgrid?tab=truefriends&share=1" className={isTrueFriendsP3 ? 'nav-link active nav-link-truefriends-pb' : 'nav-link nav-link-truefriends-pb'}>🟣 Pick3 Puzzle</NavLink>
                <NavLink to="/pick3/fire-hotgrid?tab=truefriends&share=1" className={isTrueFriendsP3Fire ? 'nav-link active nav-link-truefriends-pb' : 'nav-link nav-link-truefriends-pb'}>💜 Fire Puzzle</NavLink>
              </>
            )}
            {isSharedPuzzlePage && (
              <>
                <NavLink to="/truefriends" className="nav-link nav-link-backhub">← Back to Puzzle Hub</NavLink>
                <span className="nav-link nav-link-home">Puzzle share view</span>
              </>
            )}
          </>
        )}
        {!isPuzzleOnlyNav && (
          <>
        {!isHome && !isAdminRoute && (
          <NavLink to="/truefriends" className={isTrueFriendsHub ? 'nav-link active nav-link-truefriends-hub' : 'nav-link nav-link-truefriends-hub'}>
            🧩 True Friends Hub
          </NavLink>
        )}
        {isLotto && (
          <>
            <NavLink to="/lotto" end className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Dashboard</NavLink>
            <NavLink to="/lotto/auto" className={({ isActive }) => isActive ? 'nav-link active nav-link-predict' : 'nav-link nav-link-predict'}>🧠 Auto Next</NavLink>
            <NavLink to="/lotto/hotgrid?tab=truefriends" className={isTrueFriendsLotto ? 'nav-link active nav-link-truefriends' : 'nav-link nav-link-truefriends'}>💚 True Friends</NavLink>
            <NavLink to="/lotto/predict" className={({ isActive }) => isActive ? 'nav-link active nav-link-predict' : 'nav-link nav-link-predict'}>Predict</NavLink>
            <NavLink to="/lotto/matrix" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Matrix</NavLink>
            <NavLink to="/lotto/hotgrid" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>🔥 Hot Grid</NavLink>
            <NavLink to="/lotto/beam-predict" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>⚡ Beam</NavLink>
            <NavLink to="/lotto/ticket" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Ticket</NavLink>
            <NavLink to="/lotto/history" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>History</NavLink>
            <NavLink to="/lotto/analysis" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Analysis</NavLink>
            <NavLink to="/lotto/inspector" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>🔍 Inspector</NavLink>
            <NavLink to="/lotto/beam" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>⚡ Beam</NavLink>
            <NavLink to="/lotto/add" className={({ isActive }) => isActive ? 'nav-link active nav-link-add' : 'nav-link nav-link-add'}>+ Add</NavLink>
          </>
        )}
        {isPB && (
          <>
            <NavLink to="/powerball" end className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>Dashboard</NavLink>
            <NavLink to="/powerball/hotgrid?tab=truefriends" className={isTrueFriendsPB ? 'nav-link active nav-link-truefriends-pb' : 'nav-link nav-link-truefriends-pb'}>💚 True Friends</NavLink>
            <NavLink to="/powerball/predict" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>🔮 Predict</NavLink>
            <NavLink to="/powerball/beam-predict" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>⚡ Beam</NavLink>
            <NavLink to="/powerball/matrix" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>🗂 Matrix</NavLink>
            <NavLink to="/powerball/hotgrid" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>🔥 Hot Grid</NavLink>
            <NavLink to="/powerball/pb-matrix" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>🔴 PB Matrix</NavLink>
            <NavLink to="/powerball/history" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>History</NavLink>
            <NavLink to="/powerball/add" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb nav-link-add-pb' : 'nav-link nav-link-pb nav-link-add-pb'}>+ Add</NavLink>
          </>
        )}
        {isMM && (
          <>
            <NavLink to="/megamillions" end className={({ isActive }) => isActive ? 'nav-link active nav-link-mm' : 'nav-link nav-link-mm'}>Dashboard</NavLink>
            <NavLink to="/megamillions/hotgrid?tab=truefriends" className={isTrueFriendsMM ? 'nav-link active nav-link-truefriends-mm' : 'nav-link nav-link-truefriends-mm'}>💚 True Friends</NavLink>
            <NavLink to="/megamillions/predict" className={({ isActive }) => isActive ? 'nav-link active nav-link-mm' : 'nav-link nav-link-mm'}>🔮 Predict</NavLink>
            <NavLink to="/megamillions/beam-predict" className={({ isActive }) => isActive ? 'nav-link active nav-link-mm' : 'nav-link nav-link-mm'}>⚡ Beam</NavLink>
            <NavLink to="/megamillions/matrix" className={({ isActive }) => isActive ? 'nav-link active nav-link-mm' : 'nav-link nav-link-mm'}>🗂 Matrix</NavLink>
            <NavLink to="/megamillions/hotgrid" className={({ isActive }) => isActive ? 'nav-link active nav-link-mm' : 'nav-link nav-link-mm'}>🔥 Hot Grid</NavLink>
            <NavLink to="/megamillions/mb-matrix" className={({ isActive }) => isActive ? 'nav-link active nav-link-mm' : 'nav-link nav-link-mm'}>🟡 MB Matrix</NavLink>
            <NavLink to="/megamillions/history" className={({ isActive }) => isActive ? 'nav-link active nav-link-mm' : 'nav-link nav-link-mm'}>History</NavLink>
            <NavLink to="/megamillions/add" className={({ isActive }) => isActive ? 'nav-link active nav-link-mm nav-link-add-mm' : 'nav-link nav-link-mm nav-link-add-mm'}>+ Add</NavLink>
          </>
        )}
        {isP3 && (
          <>
            <NavLink to="/pick3" end className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>Dashboard</NavLink>
            <NavLink to="/pick3/hotgrid?tab=truefriends" className={isTrueFriendsP3 ? 'nav-link active nav-link-truefriends-pb' : 'nav-link nav-link-truefriends-pb'}>💚 True Friends</NavLink>
            <NavLink to="/pick3/predict" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>🔮 Predict</NavLink>
            <NavLink to="/pick3/beam-predict" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>⚡ Beam</NavLink>
            <NavLink to="/pick3/matrix" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>🗂 Matrix</NavLink>
            <NavLink to="/pick3/hotgrid" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>🔥 Hot Grid</NavLink>
            <NavLink to="/pick3/fire-hotgrid?tab=truefriends" className={({ isActive }) => isActive ? 'nav-link active nav-link-truefriends-pb' : 'nav-link nav-link-truefriends-pb'}>💜 Fire True Friends</NavLink>
            <NavLink to="/pick3/fire-hotgrid" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>🔥 Fire Hot Grid</NavLink>
            <NavLink to="/pick3/fire-matrix" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>🟣 Fire Matrix</NavLink>
            <NavLink to="/pick3/history" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb' : 'nav-link nav-link-pb'}>History</NavLink>
            <NavLink to="/pick3/add" className={({ isActive }) => isActive ? 'nav-link active nav-link-pb nav-link-add-pb' : 'nav-link nav-link-pb nav-link-add-pb'}>+ Add</NavLink>
          </>
        )}
        {isAdminRoute && (
          <NavLink to="/admin" className={({ isActive }) => isActive ? 'nav-link active nav-link-admin' : 'nav-link nav-link-admin'}>
            Admin
          </NavLink>
        )}
          </>
        )}
      </div>

      {!isPuzzleOnlyNav && (
        <div className="navbar-auth">
          {user ? (
            <>
              {isAdmin && (
                <NavLink to="/admin" className={({ isActive }) => isActive ? 'nav-link active nav-link-admin' : 'nav-link nav-link-admin'}>
                  Admin
                </NavLink>
              )}
              <span className="navbar-user" title={user.email || 'Signed in user'}>
                {user.email || 'Signed in'}
              </span>
              <button type="button" className="navbar-auth-btn" onClick={handleLogout} disabled={logoutBusy}>
                {logoutBusy ? 'Signing out…' : 'Logout'}
              </button>
            </>
          ) : (
            <NavLink to="/login" className={({ isActive }) => isActive ? 'nav-link active navbar-auth-link' : 'nav-link navbar-auth-link'}>
              Login
            </NavLink>
          )}
        </div>
      )}
    </nav>
  )
}
