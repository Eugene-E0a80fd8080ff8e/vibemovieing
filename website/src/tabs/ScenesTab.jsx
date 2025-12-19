import { useEffect, useState } from 'react'

function ScenesTab({ projectName, scenes = '', onSaveScenes, errorMessage }) {
  const [draft, setDraft] = useState(scenes ?? '')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setDraft(scenes ?? '')
    setStatus('')
    setError(null)
  }, [projectName, scenes])

  useEffect(() => {
    if (errorMessage) {
      setError(errorMessage)
      setStatus('Save failed')
    }
  }, [errorMessage])

  const handleGenerate = async () => {
    setGenerating(true)
    setStatus('Generating…')
    setError(null)
    try {
      const response = await fetch('/api/scenes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectName }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to generate scenes')
      }
      const scenesText = data.scenes || ''
      setDraft(scenesText)

      setStatus('Saving…')
      try {
        await onSaveScenes(scenesText)
        setStatus('Generated & saved')
        setTimeout(() => setStatus(''), 2000)
      } catch (err) {
        console.error(err)
        setError('Unable to save scenes.')
        setStatus('Generated (save failed)')
      }
    } catch (err) {
      console.error(err)
      setError('Unable to generate scenes.')
      setStatus('Generate failed')
    } finally {
      setGenerating(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setStatus('Saving…')
    setError(null)
    try {
      await onSaveScenes(draft)
      setStatus('Saved')
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      setStatus('Save failed')
      setError('Unable to save scenes.')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="scenes-tab">
      <div className="scenes-actions">
        <div>
          <p className="eyebrow">Scenes</p>
          <h2 className="section-title">Places & environments</h2>
          <p className="hint">
            Keep a detailed list of places where action is set, with outlook and
            environment notes.
          </p>
        </div>
        <div className="scenes-buttons">
          <button
            type="button"
            className="primary"
            onClick={handleGenerate}
            disabled={generating}
          >
            Generate
          </button>
          <button
            type="button"
            className="primary"
            onClick={handleSave}
            disabled={saving || generating}
          >
            Save
          </button>
          {status ? <span className="hint">{status}</span> : null}
          {error ? <span className="hint error">{error}</span> : null}
        </div>
      </div>

      <textarea
        className="scenes-input"
        rows={20}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="List places and environments with outlook..."
      />

      <div className="scenes-actions bottom">
        <div />
        <div className="scenes-buttons">
          <button
            type="button"
            className="primary"
            onClick={handleGenerate}
            disabled={generating}
          >
            Generate
          </button>
          <button
            type="button"
            className="primary"
            onClick={handleSave}
            disabled={saving || generating}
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

export default ScenesTab
