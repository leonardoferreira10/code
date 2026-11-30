// US-28: asks a GenAI model for an original recipe through OpenRouter, which uses the
// OpenAI-compatible Chat Completions API. Configure it in `.env.local` (not committed):
//   VITE_GENAI_API_KEY=<key from https://openrouter.ai/keys>
//   VITE_GENAI_BASE_URL=https://openrouter.ai/api/v1   (optional)
//   VITE_GENAI_MODEL=google/gemma-4-31b-it:free        (optional)
// Without a key the built-in generator (src/utils/localChef.js) answers instead.

import { createLocalRecipe } from '@/utils/localChef'
import { violatesProfile } from '@/utils/recipes'
import { buildPrompt, extractJson, normalizeRecipe } from '@/utils/sousChef'

const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1'
const DEFAULT_MODEL = 'google/gemma-4-31b-it:free'
// Free models can be slow, so the request waits longer than a normal API call.
const TIMEOUT_MS = 45000

export class SousChefError extends Error {}

const env = import.meta.env
const apiKey = () => env.VITE_GENAI_API_KEY ?? ''
const baseUrl = () => (env.VITE_GENAI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '')
const model = () => env.VITE_GENAI_MODEL || DEFAULT_MODEL

export const usesGenAiApi = () => Boolean(apiKey())

// Message shown to the user for each HTTP status returned by OpenRouter.
const UNAVAILABLE = 'The AI service is not available right now. Try again in a moment.'
const ERROR_MESSAGES = {
  401: 'The AI service rejected the API key. Check the GenAI configuration of the app.',
  402: 'The AI service account has no credits for this model. Choose a free model.',
  404: 'The configured AI model is not available. Choose another model.',
  429: 'The free AI model received too many requests. Wait a moment and try again.',
}

export const errorMessage = (status) => ERROR_MESSAGES[status] ?? UNAVAILABLE

async function askGenAi(request, signal) {
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  let response
  try {
    response = await fetch(`${baseUrl()}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey()}` },
      body: JSON.stringify({
        model: model(),
        messages: [{ role: 'user', content: buildPrompt(request) }],
        // Ignored by models that do not support it; the prompt also asks for JSON.
        response_format: { type: 'json_object' },
        temperature: 0.8,
      }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new SousChefError(
      "The AI service didn't respond. Check your internet connection and try again.",
    )
  }

  const data = await response.json().catch(() => null)
  // OpenRouter can also report an error with status 200, in the body.
  if (!response.ok || data?.error) {
    const status = response.ok ? data.error.code : response.status
    console.warn('[Sous-Chef] GenAI request failed:', status, data?.error?.message ?? '')
    throw new SousChefError(errorMessage(status))
  }

  const recipe = extractJson(data?.choices?.[0]?.message?.content ?? '')
  if (!recipe) throw new SousChefError('The Sous-Chef returned an incomplete recipe. Try again.')
  return recipe
}

/**
 * Returns a structured recipe for the request, or throws a SousChefError. The recipe is
 * checked against the profile too, because the GenAI model may ignore a constraint.
 */
export async function generateRecipe(request, { signal } = {}) {
  const online = usesGenAiApi()
  const raw = online ? await askGenAi(request, signal) : createLocalRecipe(request)
  let recipe
  try {
    recipe = normalizeRecipe(raw, request, online ? 'genai' : 'local')
  } catch {
    throw new SousChefError('The Sous-Chef returned an incomplete recipe. Try again.')
  }
  if (violatesProfile(recipe, request.profile)) {
    throw new SousChefError(
      `The Sous-Chef suggested an ingredient that does not fit the ${request.profile.name} profile. Try again.`,
    )
  }
  return recipe
}
