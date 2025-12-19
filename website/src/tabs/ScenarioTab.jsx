import { useEffect, useState } from 'react'

function ScenarioTab({
  projectName,
  scenario = '',
  onSaveScenario,
  errorMessage,
}) {
  const [draft, setDraft] = useState(scenario ?? '')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setDraft(scenario ?? '')
    setStatus('')
    setError(null)
  }, [projectName, scenario])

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
      const response = await fetch('/api/scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectName }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to generate scenario')
      }
      const scenario = data.scenario || ''
      setDraft(scenario)

      setStatus('Saving…')
      try {
        await onSaveScenario(scenario)
        setStatus('Generated & saved')
        setTimeout(() => setStatus(''), 2000)
      } catch (err) {
        console.error(err)
        setError('Unable to save scenario.')
        setStatus('Generated (save failed)')
      }
    } catch (err) {
      console.error(err)
      setError('Unable to generate scenario.')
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
      await onSaveScenario(draft)
      setStatus('Saved')
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      setStatus('Save failed')
      setError('Unable to save scenario.')
      console.error(err)
    } finally {
      setSaving(false)
    }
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
        className="scenario-input"
        rows={20}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Outline the scenario..."
      />

      <div className="scenario-actions bottom">
        <div />
        <div className="scenario-buttons">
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

export default ScenarioTab
