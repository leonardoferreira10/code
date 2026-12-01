// US-19: catalogue recipes from TheMealDB (free public API, test key "1", CORS enabled).
// The free API has no call that lists every recipe, so the whole catalogue (about 800 recipes,
// already with their ingredients) is loaded with one search per first letter and kept in memory.

const BASE_URL = 'https://www.themealdb.com/api/json/v1/1'
const TIMEOUT_MS = 8000
const MAX_INGREDIENTS = 20
const LETTERS = [...'abcdefghijklmnopqrstuvwxyz']

export class RecipeServiceError extends Error {}

async function request(path) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch {
    throw new RecipeServiceError('Could not reach the recipe service.')
  }
  if (!response.ok) throw new RecipeServiceError('The recipe service is not available.')
  const data = await response.json()
  return Array.isArray(data?.meals) ? data.meals : []
}

function toRecipe(meal) {
  const ingredients = []
  for (let index = 1; index <= MAX_INGREDIENTS; index++) {
    const name = (meal[`strIngredient${index}`] ?? '').trim()
    if (name) ingredients.push({ name, measure: (meal[`strMeasure${index}`] ?? '').trim() })
  }
  return {
    id: meal.idMeal,
    name: meal.strMeal.trim(),
    category: meal.strCategory ?? '',
    area: meal.strArea && meal.strArea !== 'Unknown' ? meal.strArea : '',
    image: meal.strMealThumb ?? '',
    ingredients,
    instructions: (meal.strInstructions ?? '').trim(), // US-32: split into steps by Cook Mode
  }
}

let catalogue = null

/** Every recipe in the catalogue, with its ingredient list. Loaded on the first search only. */
export function loadCatalogue() {
  catalogue ??= Promise.all(LETTERS.map((letter) => request(`/search.php?f=${letter}`)))
    .then((lists) => {
      const recipes = new Map()
      for (const meal of lists.flat()) recipes.set(meal.idMeal, toRecipe(meal))
      return [...recipes.values()]
    })
    .catch((error) => {
      catalogue = null // try again on the next search
      throw error
    })
  return catalogue
}
