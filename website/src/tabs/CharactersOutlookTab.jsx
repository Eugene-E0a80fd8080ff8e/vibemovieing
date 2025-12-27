import { useEffect, useState } from 'react'

function CharactersOutlookTab({ projectName }) {
  const [characters, setCharacters] = useState([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState(false)
  const [pulling, setPulling] = useState(false)
  const [generatingId, setGeneratingId] = useState(null)
  const [savingId, setSavingId] = useState(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    const loadCharacters = async () => {
      setLoading(true)
      setError(null)
      setStatus('')
      try {
        const response = await fetch(
          `/api/characters-outlook?project=${encodeURIComponent(projectName)}`
        )
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data?.error || 'Unable to load characters')
        }
        setCharacters(data?.characters || [])
      } catch (err) {
        console.error(err)
        setError('Unable to load characters.')
      } finally {
        setLoading(false)
      }
    }

    loadCharacters()
  }, [projectName])

  const updateCharacter = (updated) => {
    if (!updated) return
    setCharacters((prev) =>
      prev.map((character) =>
        character.id === updated.id ? updated : character
      )
    )
  }

  const handleAddCharacter = async () => {
    setAdding(true)
    setStatus('Adding character...')
    setError(null)
    try {
      const response = await fetch('/api/characters-outlook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectName, name: '', prompt: '' }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to add character')
      }
      if (data?.character) {
        setCharacters((prev) => [data.character, ...prev])
      }
      setStatus('Character added')
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      console.error(err)
      setStatus('Add failed')
      setError('Unable to add character.')
    } finally {
      setAdding(false)
    }
  }

  const handlePullFromAbove = async () => {
    setPulling(true)
    setStatus('Pulling characters...')
    setError(null)
    try {
      const response = await fetch('/api/characters-outlook/pull', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: projectName }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to pull characters')
      }
      setCharacters(data?.characters || [])
      setStatus('Characters updated')
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      const code = err?.message
      const message =
        code === 'OPENAI_API_KEY_REQUIRED'
          ? 'Missing OpenAI API key.'
          : code === 'CHARACTERS_REQUIRED'
            ? 'Add characters in the Characters tab first.'
            : code === 'CHARACTER_PARSE_FAILED'
              ? 'Unable to parse the character list.'
              : 'Unable to pull characters.'
      console.error(err)
      setStatus('Pull failed')
      setError(message)
    } finally {
      setPulling(false)
    }
  }

  const handlePromptChange = (id, value) => {
    setCharacters((prev) =>
      prev.map((character) =>
        character.id === id ? { ...character, prompt: value } : character
      )
    )
  }

  const handleNameChange = (id, value) => {
    setCharacters((prev) =>
      prev.map((character) =>
        character.id === id ? { ...character, name: value } : character
      )
    )
  }

  const handleNameBlur = async (id) => {
    const current = characters.find((character) => character.id === id)
    if (!current) return
    setSavingId(id)
    setError(null)
    try {
      const response = await fetch('/api/characters-outlook/name', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name: current.name }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to save name')
      }
      updateCharacter(data?.character)
    } catch (err) {
      console.error(err)
      setError('Unable to save name.')
    } finally {
      setSavingId(null)
    }
  }

  const handlePromptBlur = async (id) => {
    const current = characters.find((character) => character.id === id)
    if (!current) return
    setSavingId(id)
    setError(null)
    try {
      const response = await fetch('/api/characters-outlook/prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, prompt: current.prompt }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to save prompt')
      }
      updateCharacter(data?.character)
    } catch (err) {
      console.error(err)
      setError('Unable to save prompt.')
    } finally {
      setSavingId(null)
    }
  }

  const handleGenerateImages = async (id) => {
    const current = characters.find((character) => character.id === id)
    if (!current) return
    setGeneratingId(id)
    setStatus('Generating images...')
    setError(null)
    try {
      const response = await fetch('/api/characters-outlook/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          prompt: current.prompt,
          name: current.name,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to generate images')
      }
      updateCharacter(data?.character)
      setStatus('Images generated')
      setTimeout(() => setStatus(''), 2000)
    } catch (err) {
      console.error(err)
      setStatus('Generate failed')
      setError('Unable to generate images.')
    } finally {
      setGeneratingId(null)
    }
  }

  const handleSelectImage = async (imageId) => {
    setError(null)
    try {
      const response = await fetch('/api/characters-outlook/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageId }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to select image')
      }
      updateCharacter(data?.character)
    } catch (err) {
      console.error(err)
      setError('Unable to select image.')
    }
  }

  const handleRemoveImage = async (imageId) => {
    setError(null)
    try {
      const response = await fetch('/api/characters-outlook/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageId }),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to remove image')
      }
      updateCharacter(data?.character)
    } catch (err) {
      console.error(err)
      setError('Unable to remove image.')
    }
  }

  const handleRemoveCharacter = async (id) => {
    setError(null)
    try {
      const response = await fetch('/api/characters-outlook/remove-character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      let data = null
      try {
        data = await response.json()
      } catch (parseError) {
        data = null
      }
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to remove character')
      }
      setCharacters((prev) =>
        prev.filter((character) => character.id !== id)
      )
    } catch (err) {
      console.error(err)
      setError('Unable to remove character.')
    }
  }

  return (
    <div className="characters-outlook-tab">
      <div className="characters-outlook-actions">
        <div>
          <p className="eyebrow">Characters Outlook</p>
          <h2 className="section-title">Character visuals</h2>
          <p className="hint">
            Draft prompts and curate images for each character.
          </p>
        </div>
        <div className="characters-outlook-buttons">
          <button
            type="button"
            className="primary"
            onClick={handlePullFromAbove}
            disabled={pulling || adding || loading}
          >
            Pull from above
          </button>
          <button
            type="button"
            className="primary"
            onClick={handleAddCharacter}
            disabled={adding || pulling || loading}
          >
            Add character
          </button>
          {status ? <span className="hint">{status}</span> : null}
          {error ? <span className="hint error">{error}</span> : null}
        </div>
      </div>

      {loading ? <p className="hint">Loading characters...</p> : null}
      {!loading && characters.length === 0 ? (
        <div className="panel characters-outlook-empty">
          <p className="hint">No characters yet. Add one to begin.</p>
        </div>
      ) : null}

      <div className="characters-outlook-list">
        {characters.map((character, index) => {
          const isGenerating = generatingId === character.id
          const isSaving = savingId === character.id
          return (
            <section className="panel character-card" key={character.id}>
              <div className="character-card-header">
                <div>
                  <p className="eyebrow">Character {index + 1}</p>
                  <h3 className="section-title">
                    {character.name?.trim() || 'Character details'}
                  </h3>
                  <p className="hint">
                    Describe how the character looks for image generation.
                  </p>
                </div>
                <div className="character-card-actions">
                  <button
                    type="button"
                    className="primary"
                    onClick={() => handleGenerateImages(character.id)}
                    disabled={isGenerating}
                  >
                    Generate images
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => handleRemoveCharacter(character.id)}
                    disabled={isGenerating}
                  >
                    Remove
                  </button>
                  {isGenerating ? (
                    <span className="hint">Generating...</span>
                  ) : null}
                  {isSaving ? <span className="hint">Saving...</span> : null}
                </div>
              </div>

              <div className="character-name-row">
                <label className="field-label" htmlFor={`name-${character.id}`}>
                  Character name
                </label>
                <input
                  id={`name-${character.id}`}
                  type="text"
                  className="character-name"
                  value={character.name || ''}
                  onChange={(event) =>
                    handleNameChange(character.id, event.target.value)
                  }
                  onBlur={() => handleNameBlur(character.id)}
                  placeholder="Name"
                />
              </div>

              <textarea
                className="character-prompt"
                rows={4}
                value={character.prompt || ''}
                onChange={(event) =>
                  handlePromptChange(character.id, event.target.value)
                }
                onBlur={() => handlePromptBlur(character.id)}
                placeholder="Example: A lean, sharp-eyed detective with a worn leather coat..."
              />

              <div className="character-images">
                {character.images?.length ? (
                  character.images.map((image) => (
                    <div
                      key={image.id}
                      className={`character-image${
                        image.selected ? ' selected' : ''
                      }`}
                    >
                      <img
                        src={image.url}
                        alt={`Character ${
                          character.name?.trim() || index + 1
                        } preview`}
                      />
                      <div className="image-actions">
                        <button
                          type="button"
                          className={`image-toggle${
                            image.selected ? ' active' : ''
                          }`}
                          onClick={() => handleSelectImage(image.id)}
                          aria-pressed={image.selected}
                        >
                          {image.selected ? 'Selected' : 'Select'}
                        </button>
                        <button
                          type="button"
                          className="image-remove"
                          onClick={() => handleRemoveImage(image.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="characters-outlook-empty">
                    <p className="hint">
                      No images yet. Generate images to see previews.
                    </p>
                  </div>
                )}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

export default CharactersOutlookTab
