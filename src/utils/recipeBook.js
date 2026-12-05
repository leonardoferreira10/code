// US-8 (Recipe Book): pure helpers for saved recipes (no Vue, no network).

// Fields only AI recipes (US-28) have; they are kept so the recipe can be cooked offline.
const AI_RECIPE_FIELDS = [
  'source',
  'description',
  'servings',
  'prepMinutes',
  'cookMinutes',
  'totalMinutes',
]

// Keeps only the recipe fields needed to show it again offline.
export function toSavedRecipe(recipe) {
  const saved = {
    id: String(recipe.id),
    name: recipe.name.trim(),
    category: recipe.category ?? '',
    area: recipe.area ?? '',
    image: recipe.image ?? '',
    ingredients: (recipe.ingredients ?? []).map(({ name, measure }) => ({
      name,
      measure: measure ?? '',
    })),
    instructions: recipe.instructions ?? '', // US-32: a saved recipe can be cooked offline
  }
  if (Array.isArray(recipe.steps)) {
    for (const field of AI_RECIPE_FIELDS) saved[field] = recipe[field]
    saved.steps = recipe.steps.map(({ text, minutes }) => ({ text, minutes }))
  }
  return saved
}

export function isValidSavedRecipe(recipe) {
  return Boolean(
    recipe &&
    typeof recipe.id === 'string' &&
    typeof recipe.name === 'string' &&
    Array.isArray(recipe.ingredients),
  )
}

// Case-insensitive search by recipe name.
export function filterRecipesByName(recipes, query) {
  const text = (query ?? '').trim().toLowerCase()
  if (!text) return recipes
  return recipes.filter((recipe) => recipe.name.toLowerCase().includes(text))
}

export function recipeOrigin(recipe) {
  return [recipe.category, recipe.area].filter(Boolean).join(' · ')
}

export const countLabel = (count, singular, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`

export const COLLECTION_NAME_MAX_LENGTH = 40

/**
 * Returns an error message, or an empty string when the collection name is valid.
 * When renaming, ignoreId is the collection being renamed, so it may keep its own name
 * or change only its capitalization.
 */
export function validateCollectionName(name, collections = [], ignoreId = null) {
  const trimmed = (name ?? '').trim()
  if (!trimmed) return 'Collection name is required.'
  if (trimmed.length > COLLECTION_NAME_MAX_LENGTH) {
    return `Collection name must have at most ${COLLECTION_NAME_MAX_LENGTH} characters.`
  }
  const exists = collections.some(
    (collection) =>
      collection.id !== ignoreId && collection.name.toLowerCase() === trimmed.toLowerCase(),
  )
  return exists ? 'A collection with this name already exists.' : ''
}

export function isValidCollection(collection) {
  return Boolean(
    collection &&
    typeof collection.id === 'string' &&
    typeof collection.name === 'string' &&
    Array.isArray(collection.recipeIds),
  )
}

// Confirmation shown after choosing the collections of a recipe ('' when nothing changed).
export function collectionChangesMessage(recipeName, added, removed) {
  const names = (collections) =>
    collections.length === 1 ? collections[0].name : countLabel(collections.length, 'collection')
  if (added.length && removed.length) return `${recipeName} collections updated.`
  if (added.length) return `${recipeName} added to ${names(added)}.`
  if (removed.length) return `${recipeName} removed from ${names(removed)}.`
  return ''
}

// Saved recipes of a collection, in the order they were added.
export function recipesInCollection(collection, recipes) {
  return collection.recipeIds
    .map((id) => recipes.find((recipe) => recipe.id === id))
    .filter(Boolean)
}
