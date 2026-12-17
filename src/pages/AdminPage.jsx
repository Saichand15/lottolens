import { useEffect, useState } from 'react'
import { addApprovedEmail, listApprovedEmails, removeApprovedEmail } from '../lib/approvalService'
import { getAdminEmail } from '../lib/authAccess'
import './AdminPage.css'

export default function AdminPage() {
  const [approved, setApproved] = useState([])
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  async function loadApproved() {
    setLoading(true)
    setErrorMsg('')
    try {
      const rows = await listApprovedEmails()
      setApproved(rows)
    } catch (error) {
      setErrorMsg(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadApproved()
  }, [])

  async function handleAdd(e) {
    e.preventDefault()
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      await addApprovedEmail(email)
      setEmail('')
      setSuccessMsg('Approved email added.')
      await loadApproved()
    } catch (error) {
      setErrorMsg(error.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove(targetEmail) {
    setBusy(true)
    setErrorMsg('')
    setSuccessMsg('')
    try {
      await removeApprovedEmail(targetEmail)
      setSuccessMsg('Approved email removed.')
      await loadApproved()
    } catch (error) {
      setErrorMsg(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-card">
        <h1 className="admin-title">LottoLens Admin</h1>
        <p className="admin-subtitle">
          Only approved emails can sign up or log in.
        </p>
        <p className="admin-note">
          Admin account: <strong>{getAdminEmail()}</strong>
        </p>

        <form className="admin-form" onSubmit={handleAdd}>
          <label className="admin-label">
            Approve email
            <input
              type="email"
              className="admin-input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="user@example.com"
              required
            />
          </label>
          <button type="submit" className="admin-btn" disabled={busy}>
            {busy ? 'Please wait…' : 'Add approval'}
          </button>
        </form>

        {errorMsg && <p className="admin-msg admin-msg-error">{errorMsg}</p>}
        {successMsg && <p className="admin-msg admin-msg-success">{successMsg}</p>}

        <div className="admin-list-wrap">
          <h2 className="admin-list-title">Approved emails</h2>
          {loading ? (
            <p className="admin-muted">Loading…</p>
          ) : !approved.length ? (
            <p className="admin-muted">No approved emails yet.</p>
          ) : (
            <ul className="admin-list">
              {approved.map(row => (
                <li key={row.email} className="admin-list-item">
                  <span>{row.email}</span>
                  <button
                    type="button"
                    className="admin-remove-btn"
                    onClick={() => handleRemove(row.email)}
                    disabled={busy}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
