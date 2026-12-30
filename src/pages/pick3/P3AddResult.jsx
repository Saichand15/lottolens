import { useState, useEffect } from 'react'
import { fetchAllP3Draws, insertP3Draw } from '../../lib/supabase'
import '../powerball/PBAddResult.css'

const d = n => n - 1

export default function P3AddResult() {
  const [draws, setDraws] = useState([])
  const [numbers, setNumbers] = useState(['', '', ''])
  const [fire, setFire] = useState('')
  const [session, setSession] = useState('midday')
  const [drawDate, setDrawDate] = useState('')
  const [drawNum, setDrawNum] = useState('')
  const [status, setStatus] = useState(null)
  const [errMsg, setErrMsg] = useState('')
  const [saveNote, setSaveNote] = useState('')

  useEffect(() => {
    fetchAllP3Draws().then(d => {
      setDraws(d)
      setDrawNum(d.length > 0 ? d[d.length - 1].id + 1 : 1)
    })
  }, [])

  const setNum = (i, val) => {
    const v = val.replace(/\D/g, '').slice(0, 1)
    setNumbers(prev => { const n = [...prev]; n[i] = v; return n })
  }

  const validate = () => {
    const nums = numbers.map(Number)
    if (nums.some(n => !Number.isInteger(n) || n < 0 || n > 9)) return 'Digits must be 0–9'
    const f = Number(fire)
    if (!Number.isInteger(f) || f < 0 || f > 9) return 'Fire must be 0–9'
    if (!drawNum || Number(drawNum) < 1) return 'Enter a valid draw number'
    return null
  }

  const handleSave = async () => {
    const err = validate()
    if (err) { setErrMsg(err); return }
    setStatus('saving')
    setErrMsg('')
    setSaveNote('')
    try {
      const saveResult = await insertP3Draw(Number(drawNum), numbers.map(Number), Number(fire), drawDate || null, session)
      const updated = await fetchAllP3Draws()
      setDraws(updated)
      if (saveResult?.supabaseSaved === false) {
        setSaveNote(`Saved in app cache, but Supabase sync failed: ${saveResult.supabaseError || 'unknown error'}`)
      }
      setStatus('ok')
      setDrawNum(n => Number(n) + 1)
      setNumbers(['', '', ''])
      setFire('')
      setDrawDate('')
      setSession('midday')
    } catch (e) {
      setStatus('err')
      setErrMsg(e.message)
    }
  }

  return (
    <div className="pb-add">
      <div className="pb-add-header">
        <h1 className="pb-add-title">🟣 Add Pick 3 Result</h1>
        <p className="pb-add-sub">{draws.length} draws in database</p>
      </div>

      <div className="pb-add-card">
        <div className="pb-add-row">
          <div className="pb-add-field">
            <label>Draw #</label>
            <input type="number" value={drawNum} onChange={e => setDrawNum(e.target.value)} className="pb-add-input pb-add-input-sm" min={1} />
          </div>
          <div className="pb-add-field">
            <label>Draw Date (optional)</label>
            <input type="date" value={drawDate} onChange={e => setDrawDate(e.target.value)} className="pb-add-input pb-add-input-md" />
          </div>
          <div className="pb-add-field">
            <label>Session</label>
            <select className="pb-add-input pb-add-input-sm" value={session} onChange={e => setSession(e.target.value)}>
              <option value="midday">Midday</option>
              <option value="evening">Evening</option>
            </select>
          </div>
        </div>

        <div className="pb-add-section-label">Digits (0–9)</div>
        <div className="pb-balls-input-row">
          {numbers.map((n, i) => (
            <input
              key={i}
              type="text"
              inputMode="numeric"
              value={n}
              onChange={e => setNum(i, e.target.value)}
              placeholder={`D${i + 1}`}
              className={`pb-ball-input ${n && (Number(n) < 0 || Number(n) > 9) ? 'invalid' : ''}`}
            />
          ))}
        </div>

        <div className="pb-add-section-label">Fire (0–9)</div>
        <div className="pb-balls-input-row">
          <input
            type="text"
            inputMode="numeric"
            value={fire}
            onChange={e => setFire(e.target.value.replace(/\D/g, '').slice(0, 1))}
            placeholder="F"
            className={`pb-ball-input pb-ball-input-red ${fire && (Number(fire) < 0 || Number(fire) > 9) ? 'invalid' : ''}`}
          />
        </div>

        {numbers.every(n => n !== '') && fire !== '' && (
          <div className="pb-add-preview">
            <span className="pb-add-preview-label">Preview:</span>
            <div className="pb-preview-balls">
              {numbers.map((n, idx) => <span key={idx} className="pb-ball pb-ball-white">{n}</span>)}
              <span className="pb-ball pb-ball-red">{fire}</span>
            </div>
          </div>
        )}

        {errMsg && <div className="pb-add-err">⚠ {errMsg}</div>}
        {status === 'ok' && <div className="pb-add-ok">✅ Draw saved successfully!</div>}
        {saveNote && <div className="pb-add-err">⚠ {saveNote}</div>}

        <button className="pb-add-btn" onClick={handleSave} disabled={status === 'saving'}>
          {status === 'saving' ? 'Saving…' : '💾 Save Draw'}
        </button>
      </div>

      {draws.length > 0 && (
        <div className="pb-add-recent">
          <div className="pb-add-recent-label">Recent Draws</div>
          {[...draws].reverse().slice(0, 8).map(drw => (
            <div key={drw.id} className="pb-add-recent-row">
              <span className="pb-add-recent-id">#{drw.id}</span>
              {drw.date && <span className="pb-add-recent-date">{drw.date}</span>}
              <span className="pb-add-recent-date">{drw.session}</span>
              <span className="pb-preview-balls">
                {drw.numbers.map((n, idx) => <span key={`${drw.id}-${idx}`} className="pb-ball-sm">{d(n)}</span>)}
                <span className="pb-ball-sm-red">{d(drw.fire)}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
