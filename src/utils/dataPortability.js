// US-10: pure helpers for the backup file (no Vue, no browser APIs).

import { DEFAULT_CATEGORIES, dateKey, validateItem } from '@/utils/pantry'
import { generateId } from '@/utils/profile'
import { isValidCollection, isValidSavedRecipe } from '@/utils/recipeBook'

export const BACKUP_APP = 'SmartPantry'
export const BACKUP_VERSION = 1

/** Wraps the app data with the information needed to recognise the file when it is imported. */
export function createBackup(data, exportedAt = new Date()) {
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    data,
  }
}

/** e.g. "smartpantry-backup-2026-12-04.json" */
export function backupFileName(date = new Date()) {
  return `smartpantry-backup-${dateKey(date)}.json`
}

const listOf = (value) => (Array.isArray(value) ? value : [])

function isValidProfile(profile) {
  return Boolean(
    profile &&
    typeof profile.id === 'string' &&
    typeof profile.name === 'string' &&
    profile.name.trim() &&
    Number.isFinite(profile.servings) &&
    ['lifestyles', 'allergies', 'excludedIngredients'].every((key) => Array.isArray(profile[key])),
  )
}

function isValidPantryItem(item, categories) {
  return typeof item?.id === 'string' && Object.keys(validateItem(item, categories)).length === 0
}

function isValidShoppingItem(item) {
  return typeof item?.id === 'string' && typeof item.name === 'string'
}

/**
 * Reads a backup file. Returns { exportedAt, data } with only the valid entries,
 * or throws an Error with a message for the user when the file cannot be imported.
 */
export function parseBackup(text) {
  let backup
  try {
    backup = JSON.parse(text)
  } catch {
    throw new Error('This file is not a valid JSON backup.')
  }
  if (backup?.app !== BACKUP_APP || !backup.data) {
    throw new Error('This file is not a SmartPantry backup.')
  }

  const { profiles, pantry, recipeBook, shoppingList } = backup.data
  const categories = listOf(pantry?.categories).filter((name) => typeof name === 'string')
  const allCategories = [...DEFAULT_CATEGORIES, ...categories]
  const data = {
    profiles: {
      profiles: listOf(profiles?.profiles).filter(isValidProfile),
      activeProfileId: profiles?.activeProfileId ?? null,
    },
    pantry: {
      categories,
      items: listOf(pantry?.items).filter((item) => isValidPantryItem(item, allCategories)),
    },
    recipeBook: {
      recipes: listOf(recipeBook?.recipes).filter(isValidSavedRecipe),
      collections: listOf(recipeBook?.collections).filter(isValidCollection),
    },
    shoppingList: { items: listOf(shoppingList?.items).filter(isValidShoppingItem) },
  }
  if (!data.profiles.profiles.length) {
    throw new Error('This backup has no profiles.')
  }
  return { exportedAt: backup.exportedAt ?? null, data }
}

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()
const roundQuantity = (value) => Math.round(value * 1000) / 1000

/**
 * Merges the pantry of a backup into the current one:
 * the same item (same id) does not change; the same name, unit and date adds up the quantities;
 * the same name with another date stays a separate item, next to the other ones (so each batch
 * keeps its own expiry alert); anything else is added.
 * Returns the new items and one summary row per backup item: { item, status, ... }.
 */
export function mergePantryItems(current, incoming) {
  const items = current.map((item) => ({ ...item }))
  const rows = []
  for (const item of incoming) {
    if (items.some((entry) => entry.id === item.id)) {
      rows.push({ item, status: 'unchanged' })
      continue
    }
    const same = items.find(
      (entry) =>
        sameName(entry.name, item.name) &&
        entry.unit === item.unit &&
        entry.expirationDate === item.expirationDate,
    )
    if (same) {
      const previousQuantity = same.quantity
      same.quantity = roundQuantity(Number(same.quantity) + Number(item.quantity))
      rows.push({
        item: { ...same },
        status: 'combined',
        previousQuantity,
        addedQuantity: Number(item.quantity),
      })
      continue
    }
    const others = items.filter((entry) => sameName(entry.name, item.name))
    if (others.length) items.splice(items.indexOf(others.at(-1)) + 1, 0, { ...item })
    else items.push({ ...item })
    rows.push({ item, status: others.length ? 'separate' : 'added', others })
  }
  return { items, rows }
}

// Recipes and collections are merged by id; a collection that exists gets the recipes of both.
function mergeRecipeBook(current, incoming) {
  const added = incoming.recipes.filter(
    (recipe) => !current.recipes.some((entry) => entry.id === recipe.id),
  )
  const collections = current.collections.map((collection) => {
    const other = incoming.collections.find((entry) => entry.id === collection.id)
    const recipeIds = other ? [...new Set([...collection.recipeIds, ...other.recipeIds])] : []
    return other ? { ...collection, recipeIds } : collection
  })
  for (const collection of incoming.collections) {
    if (!collections.some((entry) => entry.id === collection.id)) collections.push(collection)
  }
  return {
    recipeBook: { recipes: [...current.recipes, ...added], collections },
    summary: { added: added.length, existing: incoming.recipes.length - added.length },
  }
}

// Profiles are merged by name, so the same person is never duplicated.
function mergeProfiles(current, incoming) {
  const profiles = [...current.profiles]
  const added = []
  const kept = []
  for (const profile of incoming.profiles) {
    if (profiles.some((entry) => sameName(entry.name, profile.name))) {
      kept.push(profile.name)
      continue
    }
    const idTaken = profiles.some((entry) => entry.id === profile.id)
    profiles.push(idTaken ? { ...profile, id: generateId() } : profile)
    added.push(profile.name)
  }
  return {
    profiles: { profiles, activeProfileId: current.activeProfileId },
    summary: { added, kept },
  }
}

/** Merges a backup into the current data. Returns { data, summary } (nothing is changed in place). */
export function mergeAppData(current, incoming) {
  const pantry = mergePantryItems(current.pantry.items, incoming.pantry.items)
  const recipeBook = mergeRecipeBook(current.recipeBook, incoming.recipeBook)
  const profiles = mergeProfiles(current.profiles, incoming.profiles)
  const shoppingItems = incoming.shoppingList.items.filter(
    (item) => !current.shoppingList.items.some((entry) => sameName(entry.name, item.name)),
  )
  return {
    data: {
      profiles: profiles.profiles,
      pantry: {
        categories: [...new Set([...current.pantry.categories, ...incoming.pantry.categories])],
        items: pantry.items,
      },
      recipeBook: recipeBook.recipeBook,
      shoppingList: { items: [...current.shoppingList.items, ...shoppingItems] },
    },
    summary: { pantry: pantry.rows, recipes: recipeBook.summary, profiles: profiles.summary },
  }
}
