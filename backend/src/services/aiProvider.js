import OpenAI from 'openai'
import { aiProvider, env } from '../config/env.js'

/**
 * The Weber AI Assistant's model providers. Google exposes an OpenAI-compatible
 * endpoint, so both are called through the same SDK.
 */
export const AI_PROVIDERS = {
  gemini: {
    label: 'Google Gemini',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    // Tried in order until one works with this key; AI_MODEL pins a single one.
    // The lite models answer in about 2 s; the bigger ones are slower and, on the free
    // tier, often overloaded — so they are the backup, not the first choice.
    models: [
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite',
      'gemini-3.8-flash',
      'gemini-3.6-flash',
      'gemini-3.5-flash',
      'gemini-3-flash',
      'gemini-2.5-flash-lite',
      'gemini-2.5-flash',
      'gemini-2.0-flash',
    ],
  },
  openai: {
    label: 'OpenAI',
    baseURL: 'https://api.openai.com/v1',
    models: ['gpt-4.1-mini', 'gpt-4o-mini'],
  },
}

/** An SDK client for the active provider — call only after aiProvider() returned a name. */
export const createAiClient = () =>
  new OpenAI({
    apiKey: aiProvider() === 'gemini' ? env.geminiApiKey : env.openaiApiKey,
    baseURL: AI_PROVIDERS[aiProvider()].baseURL,
    timeout: 18_000,
    maxRetries: 0,
  })

const rejected = new Set()
let availablePromise

// Google lists its models as "models/gemini-…"; requests use the bare name.
const bareName = (id) => String(id ?? '').replace(/^models\//, '')

/**
 * The models to try, in order: the one AI_MODEL names, or the provider's preferred
 * models that this key can see — minus the ones that already refused to work.
 */
export async function usableModels(client) {
  if (env.aiModel) return [bareName(env.aiModel)]
  if (!availablePromise) {
    availablePromise = client.models
      .list()
      .then((page) => {
        const available = new Set(page.data.map((model) => bareName(model.id)))
        return AI_PROVIDERS[aiProvider()].models.filter((id) => available.has(id))
      })
      .catch((error) => {
        availablePromise = undefined
        throw error
      })
  }
  const usable = (await availablePromise).filter((model) => !rejected.has(model))
  if (!usable.length) {
    throw new Error(`None of the expected ${aiProvider()} chat models is available to this key.`)
  }
  return usable
}

/** True when the key cannot use that model at all, so the next one should be tried. */
export const modelUnusable = (error) => [400, 403, 404].includes(error?.status)

/** True when the model is merely overloaded at the moment ("high demand, try later"). */
export const modelOverloaded = (error) => error?.status === 503

export const rejectModel = (model) => rejected.add(model)
