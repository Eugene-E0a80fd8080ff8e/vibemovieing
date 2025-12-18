import { useEffect, useState } from 'react'
import CharactersTab from './tabs/CharactersTab'
import ProjectTab from './tabs/ProjectTab'
import ScenesTab from './tabs/ScenesTab'
import StoryTab from './tabs/StoryTab'
import './App.css'

const baseTabs = [{ key: 'project', label: 'Project' }]

const gatedTabs = [
  { key: 'story', label: 'Story' },
  { key: 'characters', label: 'Characters' },
  { key: 'scenes', label: 'Scenes' },
]

function App() {
  const [activeTab, setActiveTab] = useState(baseTabs[0].key)
  const [projects, setProjects] = useState([])
  const [selectedProject, setSelectedProject] = useState(null)
  const [newProjectName, setNewProjectName] = useState('')
  const [loadingProjects, setLoadingProjects] = useState(true)
  const [error, setError] = useState(null)

  const tabs = selectedProject ? [...baseTabs, ...gatedTabs] : baseTabs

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
        if (!selectedProject && list.length > 0) {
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
        {activeTab === 'story' && <StoryTab projectName={selectedProject} />}
        {activeTab === 'characters' && (
          <CharactersTab projectName={selectedProject} />
        )}
        {activeTab === 'scenes' && <ScenesTab projectName={selectedProject} />}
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
