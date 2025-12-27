import { useEffect, useState } from 'react'
import CharactersOutlookTab from './tabs/CharactersOutlookTab'
import CharactersTab from './tabs/CharactersTab'
import ProjectTab from './tabs/ProjectTab'
import ScenesTab from './tabs/ScenesTab'
import ScenarioTab from './tabs/ScenarioTab'
import SettingsTab from './tabs/SettingsTab'
import StoryTab from './tabs/StoryTab'
import './App.css'

const baseTabs = [{ key: 'project', label: 'Project' }]
const SELECTED_PROJECT_KEY = 'vibemovieing:selectedProject'

const gatedTabs = [
  { key: 'story', label: 'Story' },
  { key: 'settings', label: 'Settings' },
  { key: 'scenario', label: 'Scenario' },
  { key: 'characters', label: 'Characters' },
  { key: 'characters-outlook', label: 'Characters Outlook' },
  { key: 'scenes', label: 'Scenes' },
]

const getStoredProject = () => {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(SELECTED_PROJECT_KEY)
  } catch (err) {
    console.error('Unable to read stored project', err)
    return null
  }
}

function App() {
  const [activeTab, setActiveTab] = useState(baseTabs[0].key)
  const [projects, setProjects] = useState([])
  const [selectedProject, setSelectedProject] = useState(() => getStoredProject())
  const [newProjectName, setNewProjectName] = useState('')
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [error, setError] = useState(null)
  const [storyError, setStoryError] = useState(null)
  const [scenarioError, setScenarioError] = useState(null)
  const [charactersError, setCharactersError] = useState(null)
  const [scenesError, setScenesError] = useState(null)

  const tabs = selectedProject ? [...baseTabs, ...gatedTabs] : baseTabs
  const selectedProjectData = projects.find((p) => p.name === selectedProject)

  useEffect(() => {
    const loadProjects = async () => {
      setLoadingProjects(true)
      setError(null)
      try {
        const response = await fetch('/api/projects')
        if (!response.ok) {
          throw new Error(`Request failed (${response.status})`)
        }
        const data = await response.json()
        const list = data?.projects || []
        setProjects(list)
        const hasStored = selectedProject && list.some((p) => p.name === selectedProject)
        if (!hasStored && list.length > 0) {
          setSelectedProject(list[0].name)
        }
      } catch (err) {
        setError('Unable to load projects from the database.')
        console.error(err)
      } finally {
        setLoadingProjects(false)
      }
    }

    loadProjects()
  }, [])

  useEffect(() => {
    if (!selectedProject && activeTab !== 'project') {
      setActiveTab('project')
    }
  }, [selectedProject, activeTab])

  useEffect(() => {
    setStoryError(null)
    setScenarioError(null)
    setCharactersError(null)
    setScenesError(null)
  }, [selectedProject])

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      if (selectedProject) {
        window.localStorage.setItem(SELECTED_PROJECT_KEY, selectedProject)
      } else {
        window.localStorage.removeItem(SELECTED_PROJECT_KEY)
      }
    } catch (err) {
      console.error('Unable to persist selected project', err)
    }
  }, [selectedProject])

  const handleSelectProject = (name) => {
    setSelectedProject(name)
  }

  const handleCreateProject = async (event) => {
    event.preventDefault()
    if (!newProjectName.trim()) return

    const trimmedName = newProjectName.trim()
    setError(null)

    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmedName }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to create project')
      }

      const project = data.project
      setProjects((prev) => {
        const filtered = prev.filter((p) => p.id !== project.id)
        return [project, ...filtered]
      })
      setSelectedProject(project.name)
      setActiveTab('project')
      setNewProjectName('')
    } catch (err) {
      const message =
        err?.message === 'PROJECT_NAME_TAKEN'
          ? 'Project name already exists.'
          : 'Unable to create project.'
      setError(message)
      console.error(err)
    }
  }

  const handleSaveStory = async (text) => {
    if (!selectedProject) return
    setStoryError(null)
    const response = await fetch('/api/story', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: selectedProject, story: text }),
    })
    const data = await response.json()
    if (!response.ok) {
      const code = data?.error
      const errorMessage =
        code === 'PROJECT_NOT_FOUND'
          ? 'Project not found.'
          : 'Unable to save story.'
      setStoryError(errorMessage)
      throw new Error(code || 'Unable to save story')
    }

    const updated = data.project
    setProjects((prev) =>
      prev.map((project) => (project.id === updated.id ? updated : project))
    )
  }

  const handleSaveScenario = async (text) => {
    if (!selectedProject) return
    setScenarioError(null)
    const response = await fetch('/api/scenario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: selectedProject, scenario: text }),
    })
    const data = await response.json()
    if (!response.ok) {
      const code = data?.error
      const errorMessage =
        code === 'PROJECT_NOT_FOUND'
          ? 'Project not found.'
          : 'Unable to save scenario.'
      setScenarioError(errorMessage)
      throw new Error(code || 'Unable to save scenario')
    }

    const updated = data.project
    setProjects((prev) =>
      prev.map((project) => (project.id === updated.id ? updated : project))
    )
  }

  const handleSaveCharacters = async (text) => {
    if (!selectedProject) return
    setCharactersError(null)
    const response = await fetch('/api/characters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: selectedProject, characters: text }),
    })
    const data = await response.json()
    if (!response.ok) {
      const code = data?.error
      const errorMessage =
        code === 'PROJECT_NOT_FOUND'
          ? 'Project not found.'
          : 'Unable to save characters.'
      setCharactersError(errorMessage)
      throw new Error(code || 'Unable to save characters')
    }

    const updated = data.project
    setProjects((prev) =>
      prev.map((project) => (project.id === updated.id ? updated : project))
    )
  }

  const handleSaveScenes = async (text) => {
    if (!selectedProject) return
    setScenesError(null)
    const response = await fetch('/api/scenes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project: selectedProject, scenes: text }),
    })
    const data = await response.json()
    if (!response.ok) {
      const code = data?.error
      const errorMessage =
        code === 'PROJECT_NOT_FOUND'
          ? 'Project not found.'
          : 'Unable to save scenes.'
      setScenesError(errorMessage)
      throw new Error(code || 'Unable to save scenes')
    }

    const updated = data.project
    setProjects((prev) =>
      prev.map((project) => (project.id === updated.id ? updated : project))
    )
  }

  const renderContent = () => {
    if (activeTab === 'project') {
      return (
        <ProjectTab
          projects={projects}
          selectedProject={selectedProject}
          loadingProjects={loadingProjects}
          error={error}
          newProjectName={newProjectName}
          onSelectProject={handleSelectProject}
          onNewProjectNameChange={setNewProjectName}
          onCreateProject={handleCreateProject}
        />
      )
    }

    if (!selectedProject) {
      return (
        <div className="empty-tab">
          <p className="hint">Select or create a project to unlock this tab.</p>
        </div>
      )
    }

    return (
      <>
        {activeTab === 'story' && (
          <StoryTab
            projectName={selectedProject}
            story={selectedProjectData?.story ?? ''}
            onSaveStory={handleSaveStory}
            errorMessage={storyError}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsTab projectName={selectedProject} />
        )}
        {activeTab === 'scenario' && (
          <ScenarioTab
            projectName={selectedProject}
            scenario={selectedProjectData?.scenario ?? ''}
            onSaveScenario={handleSaveScenario}
            errorMessage={scenarioError}
          />
        )}
        {activeTab === 'characters' && (
          <CharactersTab
            projectName={selectedProject}
            characters={selectedProjectData?.characters ?? ''}
            onSaveCharacters={handleSaveCharacters}
            errorMessage={charactersError}
          />
        )}
        {activeTab === 'characters-outlook' && (
          <CharactersOutlookTab projectName={selectedProject} />
        )}
        {activeTab === 'scenes' && (
          <ScenesTab
            projectName={selectedProject}
            scenes={selectedProjectData?.scenes ?? ''}
            onSaveScenes={handleSaveScenes}
            errorMessage={scenesError}
          />
        )}
      </>
    )
  }

  return (
    <div className="app-shell">
      <aside className="tab-rail">
        <div className="brand">
          
          <div>
            <p className="eyebrow">VibeMovieing</p>
            
            <p className="hint">
              {selectedProject ? (
                <>
                  Project: <strong>{selectedProject}</strong>
                </>
              ) : (
                'No project selected'
              )}
            </p>
          </div>
        </div>

        <nav className="tab-list" aria-label="Main tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="tab-panel" role="region" aria-live="polite">
        {renderContent()}
      </main>
    </div>
  )
}

export default App
