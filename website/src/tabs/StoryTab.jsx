import { useEffect, useState } from 'react'

function StoryTab({ projectName, story = '', onSaveStory, errorMessage }) {
  const [draft, setDraft] = useState(story ?? '')
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setDraft(story ?? '')
    setStatus('')
  }, [story, projectName])

  useEffect(() => {
    if (errorMessage) {
      setStatus(errorMessage)
    }
  }, [errorMessage])

  const handleSave = async () => {
    setSaving(true)
    setStatus('Saving…')
    try {
      await onSaveStory(draft)
      setStatus('Saved')
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      setStatus('Save failed')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="story-tab">
      <div className="story-actions">
        <div>
          <p className="eyebrow">Story</p>
          <h2 className="section-title">Story for {projectName}</h2>
          <p className="hint">Write the narrative outline for this project.</p>
        </div>
        <div className="story-buttons">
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
        className="story-input"
        rows={20}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Describe the story arc, key beats, and tone..."
      />

      <div className="story-actions bottom">
        <div />
        <div className="story-buttons">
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

export default StoryTab
