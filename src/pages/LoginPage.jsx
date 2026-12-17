import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { isEmailApproved } from '../lib/approvalService'
import './LoginPage.css'

export default function LoginPage({ session }) {
  const navigate = useNavigate()
  const user = session?.user ?? null
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [approvedOnlyNotice] = useState('Access is restricted. Only admin-approved emails can sign up or log in.')

  async function handleSubmit(e) {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    if (!email || !password) {
      setErrorMsg('Email and password are required.')
      return
    }

    if (mode === 'signup' && password !== confirmPassword) {
      setErrorMsg('Passwords do not match.')
      return
    }

    setBusy(true)
    try {
      const approved = await isEmailApproved(email)
      if (!approved) {
        setErrorMsg('This email is not approved by admin.')
        return
      }

      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) {
          setErrorMsg(error.message)
          return
        }

        if (!data.session) {
          setErrorMsg('Login failed. Please contact admin.')
          return
        }

        setSuccessMsg('Logged in successfully.')
        navigate('/lotto')
        return
      }

      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) {
        setErrorMsg(error.message)
        return
      }

      if (data.session) {
        setSuccessMsg('Account created and logged in.')
        navigate('/lotto')
        return
      }

      setSuccessMsg('Account created. Check your email to confirm before logging in.')
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    setErrorMsg('')
    setSuccessMsg('')
    setBusy(true)
    try {
      const { error } = await supabase.auth.signOut()
      if (error) {
        setErrorMsg(error.message)
        return
      }
      setSuccessMsg('Logged out successfully.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-head">
          <span className="login-brand-badge">LottoLens</span>
          <h1 className="login-title">Access Portal</h1>
          <p className="login-subtitle">
            Sign in with an admin-approved account to continue.
          </p>
        </div>

        {user ? (
          <div className="login-session-box">
            <p className="login-session-line"><strong>Signed in as:</strong> {user.email}</p>
            <button type="button" className="login-btn" onClick={handleLogout} disabled={busy}>
              {busy ? 'Please wait…' : 'Logout'}
            </button>
          </div>
        ) : (
          <>
            <div className="login-mode-switch">
              <button
                type="button"
                className={`login-mode-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => setMode('login')}
              >
                Login
              </button>
              <button
                type="button"
                className={`login-mode-btn ${mode === 'signup' ? 'active' : ''}`}
                onClick={() => setMode('signup')}
              >
                Sign Up
              </button>
            </div>
            <p className="login-admin-note">{approvedOnlyNotice}</p>

            <form className="login-form" onSubmit={handleSubmit}>
              <label className="login-label">
                Email
                <input
                  type="email"
                  className="login-input"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </label>

              <label className="login-label">
                Password
                <input
                  type="password"
                  className="login-input"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                />
              </label>

              {mode === 'signup' && (
                <label className="login-label">
                  Confirm password
                  <input
                    type="password"
                    className="login-input"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                </label>
              )}

              <button type="submit" className="login-btn" disabled={busy}>
                {busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create account'}
              </button>
            </form>
          </>
        )}

        {errorMsg && <p className="login-msg login-msg-error">{errorMsg}</p>}
        {successMsg && <p className="login-msg login-msg-success">{successMsg}</p>}
      </div>
    </div>
  )
}
