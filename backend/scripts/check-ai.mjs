// Sends one real question to the Weber AI Assistant's model provider, so a key can be
// checked before the storefront depends on it. It prints which models the key can use,
// the answer of the first one that works and what the others said:
//
//   npm run check:ai
//
// Run it from backend/ (it reads backend/.env).
import 'dotenv/config'
import { aiProvider, env } from '../src/config/env.js'
import { AI_PROVIDERS, createAiClient, usableModels } from '../src/services/aiProvider.js'

const provider = aiProvider()
if (!provider) {
  console.error('No AI key is set. Add GEMINI_API_KEY to backend/.env (see .env.example).')
  process.exit(1)
}

const settings = AI_PROVIDERS[provider]
console.log(`Provider : ${settings.label}${env.aiModel ? ` (model pinned by AI_MODEL=${env.aiModel})` : ''}`)

let answered = false
try {
  const client = createAiClient()
  const models = await usableModels(client)
  console.log(`Models   : ${models.join(', ')}`)

  for (const model of models) {
    const started = Date.now()
    try {
      const completion = await client.chat.completions.create({
        model,
        messages: [{ role: 'user', content: 'Reply with exactly the word OK.' }],
        max_tokens: 4_000,
      })
      const seconds = ((Date.now() - started) / 1000).toFixed(1)
      console.log(`✓ ${model} answered in ${seconds} s (${completion.usage?.total_tokens ?? '?'} tokens): ${JSON.stringify(completion.choices?.[0]?.message?.content)}`)
      if (model !== models[0]) console.log(`  → add AI_MODEL=${model} to backend/.env to make the assistant use it`)
      answered = true
      break
    } catch (error) {
      console.error(`✗ ${model}: HTTP ${error.status ?? '—'} — ${error.message}`)
    }
  }
} catch (error) {
  console.error(`✗ ${settings.label} could not be asked — ${error.message}`)
}

if (!answered) {
  console.error('\nThe assistant cannot answer with this key yet.')
  process.exit(1)
}
