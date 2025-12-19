import dotenv from 'dotenv'
import OpenAI from 'openai'

dotenv.config({ override: true })

const apiKey = process.env.OPENAI_API_KEY
const defaultModel = 'gpt-5.2'
const model = process.env.OPENAI_MODEL || defaultModel

function ensureApiKey() {
  if (!apiKey) {
    const error = new Error('OPENAI_API_KEY_REQUIRED')
    error.code = 'OPENAI_API_KEY_REQUIRED'
    throw error
  }
}

async function generateScenes({ story, targetLengthSeconds = '30' }) {
  ensureApiKey()

  const trimmedStory = (story || '').trim()
  if (!trimmedStory) {
    const error = new Error('STORY_REQUIRED')
    error.code = 'STORY_REQUIRED'
    throw error
  }

  const openai = new OpenAI({ apiKey })
  const isDefaultModel = String(model).toLowerCase() === defaultModel

  const response = await openai.responses.create({
    model,
    reasoning: isDefaultModel ? { effort: 'high' } : undefined,
    input: [
      {
        role: 'system',
        content:
          'You are a film production designer assistant. Produce a detailed list of places/locations and environments for a film. Respond only with the list text.',
      },
      {
        role: 'user',
        content: [
          {
            type: 'input_text',
            text: `Story: ${trimmedStory}\nTarget length (seconds): ${targetLengthSeconds}\n\nCreate a detailed list of scenes/locations where the action takes place. For each item include:\n- Location name\n- Environment description (mood, time of day, weather, sounds)\n- Outlook/visual look (colors, textures, key props, lighting)\n- Notes for production (constraints, what must be shown)\n\nFormat as numbered locations with headings and short paragraphs.`,
          },
        ],
      },
    ],
  })

  const outputContent = response.output?.[0]?.content || []
  const textPart = outputContent.find((part) => part.type === 'output_text')
  return (textPart?.text || response.output_text || '').trim()
}

export { generateScenes }
