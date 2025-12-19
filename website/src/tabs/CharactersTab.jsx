import { useEffect, useState } from 'react'

function CharactersTab({
  projectName,
  characters = '',
  onSaveCharacters,
  errorMessage,
}) {
  const [draft, setDraft] = useState(characters ?? '')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    setDraft(characters ?? '')
    setStatus('')
    setError(null)
  }, [projectName, characters])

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
      const response = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectName }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to generate characters')
      }
      const charactersText = data.characters || ''
      setDraft(charactersText)

      setStatus('Saving…')
      try {
        await onSaveCharacters(charactersText)
        setStatus('Generated & saved')
        setTimeout(() => setStatus(''), 2000)
      } catch (err) {
        console.error(err)
        setError('Unable to save characters.')
        setStatus('Generated (save failed)')
      }
    } catch (err) {
      console.error(err)
      setError('Unable to generate characters.')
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
      await onSaveCharacters(draft)
      setStatus('Saved')
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      setStatus('Save failed')
      setError('Unable to save characters.')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="characters-tab">
      <div className="characters-actions">
        <div>
          <p className="eyebrow">Characters</p>
          <h2 className="section-title">Character list</h2>
          <p className="hint">
            Keep a detailed list of characters with description and outlook.
          </p>
        </div>
        <div className="characters-buttons">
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
        className="characters-input"
        rows={20}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="List characters with description and outlook..."
      />

      <div className="characters-actions bottom">
        <div />
        <div className="characters-buttons">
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

export default CharactersTab
