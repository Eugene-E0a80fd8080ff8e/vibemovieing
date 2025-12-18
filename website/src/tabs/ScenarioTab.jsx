import { useEffect, useState } from 'react'

function ScenarioTab({ projectName }) {
  const [draft, setDraft] = useState('')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setDraft('')
    setStatus('')
  }, [projectName])

  const handleSave = () => {
    setSaving(true)
    setStatus('Saved locally')
    setTimeout(() => setStatus(''), 2000)
    setSaving(false)
  }

  return (
    <div className="scenario-tab">
      <div className="scenario-actions">
        <div>
          <p className="eyebrow">Scenario</p>
          <h2 className="section-title">Scenario planning</h2>
          <p className="hint">Draft scene flows or sequences.</p>
        </div>
        <div className="scenario-buttons">
          <button type="button" className="primary">
            Generate
          </button>
          <button
            type="button"
            className="primary"
            onClick={handleSave}
            disabled={saving}
          >
            Save
          </button>
          {status ? <span className="hint">{status}</span> : null}
        </div>
      </div>

      <textarea
        className="scenario-input"
        rows={20}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Outline the scenario..."
      />

      <div className="scenario-actions bottom">
        <div />
        <div className="scenario-buttons">
          <button type="button" className="primary">
            Generate
          </button>
          <button
            type="button"
            className="primary"
            onClick={handleSave}
            disabled={saving}
          >
            Save
          </button>
          {status ? <span className="hint">{status}</span> : null}
        </div>
      </div>
    </div>
  )
}

export default ScenarioTab
