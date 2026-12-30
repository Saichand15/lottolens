import { useState, useEffect } from 'react'
import { fetchAllP3Draws } from '../../lib/supabase'
import '../powerball/PBHistory.css'

const d = n => n - 1

export default function P3History() {
  const [draws, setDraws] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const PER_PAGE = 30

  useEffect(() => {
    fetchAllP3Draws()
      .then(d => setDraws([...d].reverse()))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="page-loading"><div className="spinner" /><span>Loading…</span></div>
  if (error) return <div className="page-error">⚠ {error}</div>

  const q = search.trim()
  const filtered = q
    ? draws.filter(drw =>
      drw.numbers.some(n => String(d(n)).includes(q)) ||
      String(d(drw.fire)).includes(q) ||
      String(drw.id).includes(q) ||
      String(drw.session || '').toLowerCase().includes(q.toLowerCase())
    )
    : draws

  const totalPages = Math.ceil(filtered.length / PER_PAGE)
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  return (
    <div className="pb-history">
      <div className="pb-hist-header">
        <div>
          <h1 className="pb-hist-title">🟣 Pick 3 History</h1>
          <p className="pb-hist-sub">{draws.length} total draws</p>
        </div>
        <input className="pb-hist-search" placeholder="Search digit, draw # or session…" value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </div>

      {filtered.length === 0 ? (
        <div className="pb-hist-empty">No draws match your search.</div>
      ) : (
        <>
          <div className="pb-hist-table">
            <div className="pb-hist-thead">
              <span>Draw #</span>
              <span>Date</span>
              <span>Session</span>
              <span className="pb-hist-nums-col">Digits</span>
              <span>Fire</span>
              <span>Sum</span>
            </div>
            {paginated.map(drw => (
              <div key={drw.id} className="pb-hist-row">
                <span className="pb-hist-id">#{drw.id}</span>
                <span className="pb-hist-date">{drw.date || '—'}</span>
                <span className="pb-hist-date">{drw.session || '—'}</span>
                <span className="pb-hist-nums">
                  {drw.numbers.map((n, idx) => <span key={`${drw.id}-${idx}`} className={`pb-ball-sm ${search && String(d(n)) === q ? 'pb-ball-sm-match' : ''}`}>{d(n)}</span>)}
                </span>
                <span className={`pb-ball-sm-red ${search && String(d(drw.fire)) === q ? 'pb-ball-sm-match-red' : ''}`}>{d(drw.fire)}</span>
                <span className="pb-hist-sum">{drw.numbers.reduce((a, b) => a + b, 0) - 3}</span>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pb-hist-pagination">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>←</button>
              <span>Page {page} / {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>→</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
