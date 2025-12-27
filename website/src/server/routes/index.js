import { handleProjects } from './projects.js'
import { handleStory } from './story.js'
import { handleSettings } from './settings.js'
import { handleScenario } from './scenario.js'
import { handleCharacters } from './characters.js'
import { handleCharactersOutlook } from './characters-outlook.js'
import { handleScenes } from './scenes.js'

const apiHandlers = [
  handleProjects,
  handleStory,
  handleSettings,
  handleScenario,
  handleCharacters,
  handleCharactersOutlook,
  handleScenes,
]

export { apiHandlers }
