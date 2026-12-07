// @vitest-environment node

import { afterEach, expect, it, vi } from 'vitest'
import { handleSousChef } from '../../server/sousChef.js'
import { generateRecipe } from '@/services/sousChef'

const request = {
  ingredients: [{ name: 'Rice', quantity: 200, unit: 'g' }],
  servings: 2,
  note: 'Keep it quick',
  profile: {
    name: 'Family',
    lifestyles: ['vegetarian'],
    allergies: [],
    excludedIngredients: ['Mushrooms'],
  },
}

const recipe = {
  title: 'Quick rice bowl',
  description: 'A quick meal from leftover rice.',
  prepMinutes: 5,
  cookMinutes: 10,
  ingredients: [{ name: 'Rice', quantity: '200 g' }],
  steps: [{ text: 'Heat the rice for 10 minutes.', minutes: 10 }],
}

function geminiResponse(raw) {
  return Response.json({
    candidates: [
      {
        finishReason: 'STOP',
        content: { parts: [{ thought: true, text: 'Planning' }, { text: JSON.stringify(raw) }] },
      },
    ],
  })
}

function connectToMockGemini(respond) {
  const google = vi.fn(respond)
  vi.stubGlobal('fetch', (url, init) => {
    if (url === '/api/sous-chef') {
      expect(init.headers).not.toHaveProperty('x-goog-api-key')
      return handleSousChef(new Request('http://localhost/api/sous-chef', init), 'server-test-key')
    }
    return google(url, init)
  })
  return google
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('generates and normalizes a recipe using the server-side Gemini key', async () => {
  const google = connectToMockGemini(() => geminiResponse(recipe))

  await expect(generateRecipe(request)).resolves.toMatchObject({
    name: recipe.title,
    servings: 2,
    source: 'genai',
    ingredients: [{ name: 'Rice', measure: '200 g', leftover: true }],
    steps: recipe.steps,
  })

  expect(google).toHaveBeenCalledOnce()
  const [url, options] = google.mock.calls[0]
  expect(url).toBe(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent',
  )
  expect(options.headers['x-goog-api-key']).toBe('server-test-key')
  const body = JSON.parse(options.body)
  expect(body.generationConfig).toMatchObject({
    responseMimeType: 'application/json',
    responseJsonSchema: { required: expect.arrayContaining(['title', 'ingredients', 'steps']) },
    thinkingConfig: { thinkingLevel: 'MINIMAL' },
  })
  expect(JSON.parse(body.contents[0].parts[0].text)).toEqual({
    ingredients: request.ingredients,
    servings: 2,
    note: request.note,
    constraints: { lifestyles: ['Vegetarian'], allergies: [], excluded: ['Mushrooms'] },
  })
})

it('rejects a recipe that conflicts with the active profile', async () => {
  connectToMockGemini(() =>
    geminiResponse({ ...recipe, ingredients: [{ name: 'Chicken', quantity: '200 g' }] }),
  )
  await expect(generateRecipe(request)).rejects.toThrow('does not fit the Family profile')
})

it('reports Gemini quota exhaustion without returning provider details', async () => {
  const google = connectToMockGemini(() =>
    Response.json({ error: { message: 'provider detail' } }, { status: 429 }),
  )
  await expect(generateRecipe(request)).rejects.toThrow('The Gemini quota has been reached')
  expect(google).toHaveBeenCalledOnce()
})

it.each([503, 504])('uses the alternative model after an upstream %s', async (status) => {
  const google = connectToMockGemini(() => geminiResponse(recipe))
  google.mockResolvedValueOnce(Response.json({ error: {} }, { status }))

  await expect(generateRecipe(request)).resolves.toMatchObject({ name: recipe.title })
  expect(google).toHaveBeenCalledTimes(2)
  expect(google.mock.calls[0][0]).toContain('/gemini-3.6-flash:generateContent')
  expect(google.mock.calls[1][0]).toContain('/gemini-3.1-flash-lite:generateContent')
  expect(google.mock.calls[1][1].body).toBe(google.mock.calls[0][1].body)
})

it('gives the alternative model its own deadline after the main model times out', async () => {
  const primaryDeadline = new AbortController()
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(primaryDeadline.signal)
  const google = connectToMockGemini((_, { signal }) => {
    expect(signal.aborted).toBe(false)
    return geminiResponse(recipe)
  })
  google.mockImplementationOnce((_, { signal }) => {
    primaryDeadline.abort(new DOMException('The main model timed out', 'TimeoutError'))
    signal.throwIfAborted()
  })

  await expect(generateRecipe(request)).resolves.toMatchObject({ name: recipe.title })
  expect(google).toHaveBeenCalledTimes(2)
  expect(timeout.mock.calls.map(([duration]) => duration)).toEqual([25_000, 20_000])
})

it('reports when both attempts time out', async () => {
  const primaryDeadline = new AbortController()
  const fallbackDeadline = new AbortController()
  vi.spyOn(AbortSignal, 'timeout')
    .mockReturnValueOnce(primaryDeadline.signal)
    .mockReturnValueOnce(fallbackDeadline.signal)
  const google = connectToMockGemini(() => geminiResponse(recipe))
  for (const deadline of [primaryDeadline, fallbackDeadline]) {
    google.mockImplementationOnce((_, { signal }) => {
      deadline.abort(new DOMException('Gemini timed out', 'TimeoutError'))
      signal.throwIfAborted()
    })
  }

  await expect(generateRecipe(request)).rejects.toThrow('Gemini took too long.')
  expect(google).toHaveBeenCalledTimes(2)
})

it('does not retry after the browser cancels the request', async () => {
  const controller = new AbortController()
  const google = connectToMockGemini(() => {
    controller.abort()
    return Response.json({ error: {} }, { status: 503 })
  })

  await expect(generateRecipe(request, { signal: controller.signal })).rejects.toHaveProperty(
    'name',
    'AbortError',
  )
  expect(google).toHaveBeenCalledOnce()
})

it('reports when both Gemini models are at capacity', async () => {
  const google = connectToMockGemini(() =>
    Response.json({ error: { status: 'UNAVAILABLE' } }, { status: 503 }),
  )

  await expect(generateRecipe(request)).rejects.toThrow('Gemini is at capacity right now.')
  expect(google).toHaveBeenCalledTimes(2)
})

it('reports an incomplete or blocked Gemini response', async () => {
  connectToMockGemini(() => Response.json({ promptFeedback: { blockReason: 'SAFETY' } }))
  await expect(generateRecipe(request)).rejects.toThrow('Gemini returned an incomplete recipe')
})

it('returns a configuration error without calling Gemini when the key is missing', async () => {
  const google = vi.fn()
  vi.stubGlobal('fetch', google)
  const response = await handleSousChef(
    new Request('http://localhost/api/sous-chef', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        ingredients: request.ingredients,
        servings: request.servings,
        note: request.note,
        constraints: { lifestyles: [], allergies: [], excluded: [] },
      }),
    }),
    '',
  )
  expect(response.status).toBe(503)
  expect(google).not.toHaveBeenCalled()
})
