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

async function extractCharactersOutlook({ charactersText }) {
  ensureApiKey()

  const trimmed = (charactersText || '').trim()
  if (!trimmed) {
    const error = new Error('CHARACTERS_REQUIRED')
    error.code = 'CHARACTERS_REQUIRED'
    throw error
  }

  const openai = new OpenAI({ apiKey })
  const isDefaultModel = String(model).toLowerCase() === defaultModel

  let response
  try {
    response = await openai.responses.create({
      model,
      reasoning: isDefaultModel ? { effort: 'high' } : undefined,
      text: {
        format: {
          type: 'json_schema',
          name: 'character_outlook_list',
          schema: {
            type: 'object',
            additionalProperties: false,
            properties: {
              characters: {
                type: 'array',
                items: {
                  type: 'object',
                  additionalProperties: false,
                  properties: {
                    name: { type: 'string' },
                    prompt: { type: 'string' },
                  },
                  required: ['name', 'prompt'],
                },
              },
            },
            required: ['characters'],
          },
        },
      },
      input: [
        {
          role: 'system',
          content:
            'You extract character visuals from a character list. Only use characters explicitly mentioned. Produce one entry per unique character name. Each prompt is a detailed visual description for image generation (appearance, clothing, age range, distinctive features). Do not add new characters or extra fields.',
        },
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: `Character list text:\n${trimmed}`,
            },
          ],
        },
      ],
    })
  } catch (err) {
    const details = err?.response?.data || err?.error || ''
    console.error('[extract characters outlook] error', err?.message || err, details)
    throw err
  }

  const outputContent = response.output?.[0]?.content || []
  const jsonPart = outputContent.find((part) => part.type === 'output_json')
  if (jsonPart?.json) {
    return Array.isArray(jsonPart.json?.characters)
      ? jsonPart.json.characters
      : []
  }

  const textPart = outputContent.find((part) => part.type === 'output_text')
  const payloadText = (textPart?.text || response.output_text || '').trim()

  try {
    const parsed = JSON.parse(payloadText)
    return Array.isArray(parsed?.characters) ? parsed.characters : []
  } catch (err) {
    const error = new Error('CHARACTER_PARSE_FAILED')
    error.code = 'CHARACTER_PARSE_FAILED'
    throw error
  }
}

export { extractCharactersOutlook }
