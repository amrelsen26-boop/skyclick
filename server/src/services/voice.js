import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { getOpenAIClient } from '../config/openai.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const audioDir = path.resolve(__dirname, '../../public/audio')

export async function generateSpeechAudio({
  input,
  instructions = 'Speak in a confident, helpful, natural sales tone.',
}) {
  const client = getOpenAIClient()

  if (!client) {
    throw new Error('OPENAI_API_KEY is not configured yet')
  }

  await fs.mkdir(audioDir, { recursive: true })

  const fileName = `${randomUUID()}.mp3`
  const filePath = path.join(audioDir, fileName)

  const audio = await client.audio.speech.create({
    model: process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts',
    voice: process.env.OPENAI_TTS_VOICE || 'cedar',
    input,
    instructions,
  })

  const buffer = Buffer.from(await audio.arrayBuffer())
  await fs.writeFile(filePath, buffer)

  return {
    fileName,
    filePath,
    publicPath: `/audio/${fileName}`,
  }
}
