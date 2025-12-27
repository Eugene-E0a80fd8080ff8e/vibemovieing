import dotenv from 'dotenv'
import OpenAI from 'openai'

dotenv.config({ override: true })

const apiKey = process.env.OPENAI_API_KEY
const defaultModel = 'gpt-image-1'
const model = process.env.OPENAI_IMAGE_MODEL || defaultModel

function ensureApiKey() {
  if (!apiKey) {
    const error = new Error('OPENAI_API_KEY_REQUIRED')
    error.code = 'OPENAI_API_KEY_REQUIRED'
    throw error
  }
}

async function generateCharacterImages({ prompt, count = 3 }) {
  ensureApiKey()

  const trimmedPrompt = (prompt || '').trim()
  if (!trimmedPrompt) {
    const error = new Error('PROMPT_REQUIRED')
    error.code = 'PROMPT_REQUIRED'
    throw error
  }

  const safeCount = Math.max(1, Math.min(4, Number(count) || 1))
  const openai = new OpenAI({ apiKey })

  try {
    const response = await openai.images.generate({
      model,
      prompt: trimmedPrompt,
      n: safeCount,
      size: '1024x1024',
    })

    const images = (response.data || [])
      .map((item) =>
        item?.b64_json ? `data:image/png;base64,${item.b64_json}` : item?.url
      )
      .filter(Boolean)

    if (images.length === 0) {
      const error = new Error('IMAGE_GENERATION_FAILED')
      error.code = 'IMAGE_GENERATION_FAILED'
      throw error
    }

    return images
  } catch (err) {
    const details = err?.response?.data || err?.error || ''
    console.error('[character images] error', err?.message || err, details)
    throw err
  }
}

export { generateCharacterImages }
