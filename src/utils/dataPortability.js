// US-10: pure helpers for the backup file (no Vue, no browser APIs).

import { DEFAULT_CATEGORIES, dateKey, validateItem } from '@/utils/pantry'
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
