import { violatesProfile } from '@/utils/recipes'
import { normalizeRecipe, profileConstraints } from '@/utils/sousChef'

const INCOMPLETE_RECIPE = 'Gemini returned an incomplete recipe. Try again.'

export class SousChefError extends Error {}

export async function generateRecipe(request, { signal } = {}) {
  let response
  try {
    response = await fetch('/api/sous-chef', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ingredients: request.ingredients,
        servings: request.servings,
        note: request.note,
        constraints: profileConstraints(request.profile),
      }),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new SousChefError(
      "The Sous-Chef couldn't reach the server. Check your connection and try again.",
    )
  }

  const data = await response.json().catch(() => null)
  signal?.throwIfAborted()
  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error : 'The Sous-Chef is unavailable.'
    throw new SousChefError(message)
  }

  let recipe
  try {
    recipe = normalizeRecipe(data?.recipe, request, 'genai')
  } catch {
    throw new SousChefError(INCOMPLETE_RECIPE)
  }
  if (violatesProfile(recipe, request.profile)) {
    throw new SousChefError(
      `The Sous-Chef suggested an ingredient that does not fit the ${request.profile.name} profile. Try again.`,
    )
  }
  return recipe
}
