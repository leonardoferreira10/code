// US-28: asks a GenAI model for an original recipe through OpenRouter, which uses the
// OpenAI-compatible Chat Completions API. Configure it in `.env.local` (not committed):
//   VITE_GENAI_API_KEY=<key from https://openrouter.ai/keys>
//   VITE_GENAI_BASE_URL=https://openrouter.ai/api/v1   (optional)
//   VITE_GENAI_MODEL=google/gemma-4-31b-it:free        (optional)
// Recipes always come from the GenAI model: without a key or a connection the user gets an
// error and can try again.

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

// Message shown to the user for each HTTP status returned by OpenRouter (the technical reason
// is logged in the browser console).
const UNAVAILABLE = "The Sous-Chef couldn't reach the AI model right now. Try again in a moment."
const ERROR_MESSAGES = {
  400: "The Sous-Chef couldn't find the AI model configured in the app.",
  401: "The Sous-Chef couldn't connect to the AI model: the app's API key was rejected.",
  402: "The Sous-Chef couldn't use the AI model: the account has no credits for it.",
  403: "The Sous-Chef couldn't connect to the AI model: the app's API key was rejected.",
  404: "The Sous-Chef couldn't find the AI model configured in the app.",
  429: 'The AI model is busy at the moment. Wait a few seconds and try again.',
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
      "The Sous-Chef couldn't reach the AI model. Check your internet connection and try again.",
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
  if (!apiKey()) {
    throw new SousChefError(
      "The Sous-Chef couldn't connect to the AI model: the app has no API key configured.",
    )
  }
  const raw = await askGenAi(request, signal)
  let recipe
  try {
    recipe = normalizeRecipe(raw, request, 'genai')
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
