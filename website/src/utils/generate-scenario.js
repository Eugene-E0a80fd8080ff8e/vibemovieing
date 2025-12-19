
const prompt = `
You are a film scenario generator. 
Write a concise scenario outline suitable for production planning. 
Respond only with the scenario text.

You are given a **story**.
Your task is to **convert the story into a structured scenario** suitable for film, game, animation, or interactive media.

### General Rules

* Do **not** add new plot elements.
* Do **not** reinterpret character motivations unless explicitly stated in the story.
* Preserve the **order of events** from the original story.
* Use clear, neutral, descriptive language.
* Focus on **what is shown and happens**, not internal monologue unless it is externally expressed.

---

### Output Structure

#### 1. Scenario Overview

* Title (if present or inferred from the story)
* Genre
* Time period
* Primary location(s)
* One-paragraph summary of the scenario

---

#### 2. Characters

For each character, provide:

* Name
* Role in the scenario
* Brief physical description (only if relevant/visible)
* Personality traits expressed through actions
* Current goal in the story

---

#### 3. Section Breakdown

Divide the story into **sections** (acts / chapters / scenes), following the story’s natural progression.

For **each section**, use the following structure:

---

### Section X: [Section Title or Short Description]

**Setting**

* Location
* Time of day
* Atmosphere / mood

**Scene Description**

* Visual description of the environment
* Positioning of characters
* Important objects or environmental details

**Timeline of Actions**
Describe actions in **chronological order**, step by step:

1. What happens first
2. How characters react or move
3. Key interactions or conflicts
4. Changes in the scene state

Actions should be:

* Concrete
* Observable
* Written in present tense

**Dialogue (if any)**

* Include only dialogue that appears or is clearly implied in the story
* Attribute dialogue to characters

**Outcome of the Section**

* What changes by the end of the section
* New information revealed
* Shift in tension, goal, or situation

---

#### 4. Continuity Notes (Optional)

* Important details that must remain consistent in later sections
* Unresolved actions or tensions carried forward

`;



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

async function generateScenario({ story, targetLengthSeconds = '30' }) {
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
        content: prompt,
          
      },
      {
        role: 'user',
        content: [
          {
            type: 'input_text',
            text: `Story: \n`+"```"+`\n${trimmedStory}\n`+"```"+`\n\nTarget length (seconds): ${targetLengthSeconds}`,
          },
        ],
      },
    ],
  })

  const outputContent = response.output?.[0]?.content || []
  const textPart = outputContent.find((part) => part.type === 'output_text')
  return (textPart?.text || response.output_text || '').trim()
}

export { generateScenario }
