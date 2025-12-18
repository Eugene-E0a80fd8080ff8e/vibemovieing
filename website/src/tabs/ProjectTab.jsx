import ViteReference from './ViteReference'

function ProjectTab({
  projects,
  selectedProject,
  loadingProjects,
  error,
  newProjectName,
  onSelectProject,
  onNewProjectNameChange,
  onCreateProject,
}) {
  return (
    <div className="project-tab">
      <section className="panel">
        <header>
          <p className="eyebrow">Switch to project</p>
          <h2 className="section-title">Pick an existing project</h2>
          <p className="hint">
            Select a project to make its data available to all other tabs.
          </p>
        </header>
        <div className="status-row">
          {loadingProjects ? <p className="hint">Loading projects…</p> : null}
          {error ? <p className="hint error">{error}</p> : null}
        </div>
        <div className="project-list" role="list">
          {projects.map((project) => {
            const isActive = project.name === selectedProject
            return (
              <button
                role="listitem"
                key={project.id}
                className={`project-pill ${isActive ? 'active' : ''}`}
                type="button"
                onClick={() => onSelectProject(project.name)}
              >
                <span className="dot" aria-hidden="true" />
                <span>{project.name}</span>
                {isActive && <span className="pill-tag">Selected</span>}
              </button>
            )
          })}
          {projects.length === 0 && (
            <p className="hint muted">No projects yet — create one below.</p>
          )}
        </div>
      </section>

      <section className="panel">
        <header>
          <p className="eyebrow">Create a new project</p>
          <h2 className="section-title">Start something new</h2>
          <p className="hint">
            Add a project by name; it will be selected automatically.
          </p>
        </header>
        <form className="create-form" onSubmit={onCreateProject}>
          <label className="field">
            <span className="field-label">Project name</span>
            <input
              value={newProjectName}
              onChange={(event) => onNewProjectNameChange(event.target.value)}
              placeholder="Enter a project name"
              required
            />
          </label>
          <button type="submit" className="primary">
            Create & select
          </button>
        </form>
      </section>

      <section className="panel">
        <header>
          <p className="eyebrow">Vite main</p>
          <h2 className="section-title">Reference view</h2>
          <p className="hint">
            The original starter content is kept here for quick reference.
          </p>
        </header>
        <ViteReference />
      </section>
    </div>
  )
}

export default ProjectTab
