import { ref } from 'vue'
import { defineStore } from 'pinia'
import { loadState, saveState } from '@/services/storage'
import {
  isValidCollection,
  isValidSavedRecipe,
  toSavedRecipe,
  validateCollectionName,
} from '@/utils/recipeBook'
import { generateId } from '@/utils/profile'

const STORAGE_KEY = 'recipe-book'

// US-8: recipes saved by the household, available offline from the Book page, and the
// collections used to organize them (a collection only keeps the ids of saved recipes).
export const useRecipeBookStore = defineStore('recipeBook', () => {
  const saved = loadState(STORAGE_KEY, null)
  const recipes = ref(Array.isArray(saved?.recipes) ? saved.recipes.filter(isValidSavedRecipe) : [])
  const collections = ref(
    Array.isArray(saved?.collections) ? saved.collections.filter(isValidCollection) : [],
  )

  function persist() {
    saveState(STORAGE_KEY, { recipes: recipes.value, collections: collections.value })
  }

  function isSaved(recipeId) {
    return recipes.value.some((recipe) => recipe.id === String(recipeId))
  }

  // Saving the same recipe twice keeps a single copy.
  function saveRecipe(recipe) {
    if (isSaved(recipe.id)) return
    recipes.value.unshift(toSavedRecipe(recipe))
    persist()
  }

  // Unsaving a recipe also takes it out of every collection, which only keep saved recipes.
  function removeRecipe(recipeId) {
    const id = String(recipeId)
    recipes.value = recipes.value.filter((recipe) => recipe.id !== id)
    for (const collection of collections.value) {
      collection.recipeIds = collection.recipeIds.filter((entry) => entry !== id)
    }
    persist()
  }

  function createCollection(value) {
    const error = validateCollectionName(value, collections.value)
    if (error) throw new Error(error)
    const collection = { id: generateId(), name: value.trim(), recipeIds: [] }
    collections.value.push(collection)
    persist()
    return collection
  }

  function findCollection(collectionId) {
    const collection = collections.value.find((entry) => entry.id === collectionId)
    if (!collection) throw new Error('This collection no longer exists.')
    return collection
  }

  // Same name rules as creating; the collection may keep its own name (or change its case).
  function renameCollection(collectionId, value) {
    const collection = findCollection(collectionId)
    const error = validateCollectionName(value, collections.value, collectionId)
    if (error) throw new Error(error)
    collection.name = value.trim()
    persist()
    return collection
  }

  // Only the collection is deleted: its recipes stay saved and in any other collection.
  function deleteCollection(collectionId) {
    const collection = findCollection(collectionId)
    collections.value = collections.value.filter((entry) => entry.id !== collectionId)
    persist()
    return collection
  }

  // A recipe can belong to several collections, but only once to each of them.
  function addToCollection(collectionId, recipeId) {
    const collection = findCollection(collectionId)
    if (!isSaved(recipeId)) throw new Error('Save the recipe before adding it to a collection.')
    if (collection.recipeIds.includes(String(recipeId))) return collection
    collection.recipeIds.push(String(recipeId))
    persist()
    return collection
  }

  // The recipe leaves only this collection; it stays in the Recipe Book.
  function removeFromCollection(collectionId, recipeId) {
    const collection = findCollection(collectionId)
    collection.recipeIds = collection.recipeIds.filter((id) => id !== String(recipeId))
    persist()
  }

  // US-10: replaces the saved recipes and the collections (import or reset).
  function replaceAll(data) {
    recipes.value = [...data.recipes]
    collections.value = [...data.collections]
    persist()
  }

  return {
    recipes,
    collections,
    isSaved,
    saveRecipe,
    removeRecipe,
    createCollection,
    renameCollection,
    deleteCollection,
    addToCollection,
    removeFromCollection,
    replaceAll,
  }
})
