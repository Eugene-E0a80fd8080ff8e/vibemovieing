import { useEffect, useState } from 'react'

function SettingsTab({ projectName }) {
  const [targetLength, setTargetLength] = useState('30')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true)
      setError(null)
      setStatus('')
      try {
        const response = await fetch(
          `/api/settings?project=${encodeURIComponent(projectName)}`
        )
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data?.error || 'Unable to load settings')
        }
        const settings = data?.settings || {}
        setTargetLength(
          settings.targetLengthSeconds ??
            settings.targetLengthMinutes ??
            '30'
        )
      } catch (err) {
        console.error(err)
        setError('Unable to load settings.')
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
  }, [projectName])

  const handleSave = async () => {
    setSaving(true)
    setStatus('Saving…')
    setError(null)
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project: projectName,
          settings: { targetLengthSeconds: String(targetLength || '30') },
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to save settings')
      }
      const settings = data?.settings || {}
      setTargetLength(
        settings.targetLengthSeconds ??
          settings.targetLengthMinutes ??
          '30'
      )
      setStatus('Saved')
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      console.error(err)
      setStatus('Save failed')
      setError('Unable to save settings.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="settings-tab">
      <div className="settings-actions">
        <div>
          <p className="eyebrow">Settings</p>
          <h2 className="section-title">Project settings</h2>
          <p className="hint">Configure production defaults.</p>
        </div>
        <div className="settings-buttons">
          <button
            type="button"
            className="primary"
            onClick={handleSave}
            disabled={saving}
          >
            Save
          </button>
          {status ? <span className="hint">{status}</span> : null}
          {error ? <span className="hint error">{error}</span> : null}
        </div>
      </div>

      <div className="panel setting-list">
        <div className="setting-row">
          <div className="setting-text">
            <span className="field-label">Target length of the final video</span>
            <p className="hint">Seconds. Default is 30.</p>
          </div>
          <input
            type="number"
            min="1"
            value={targetLength}
            onChange={(event) => setTargetLength(event.target.value)}
            className="setting-input"
            disabled={loading}
          />
        </div>
      </div>

      <div className="settings-actions bottom">
        <div />
        <div className="settings-buttons">
          <button
            type="button"
            className="primary"
            onClick={handleSave}
            disabled={saving}
          >
            Save
          </button>
          {status ? <span className="hint">{status}</span> : null}
          {error ? <span className="hint error">{error}</span> : null}
        </div>
      </div>
    </div>
  )
}

export default SettingsTab
