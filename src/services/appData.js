// US-10: all the data the app keeps on this device, read and written as one object:
// { profiles: { profiles, activeProfileId }, pantry: { items, categories },
//   recipeBook: { recipes, collections }, shoppingList: { items } }

import { clearAllState } from '@/services/storage'
import { mergeAppData as mergeData, parseBackup } from '@/utils/dataPortability'
import { usePantryStore } from '@/stores/pantry'
import { useProfilesStore } from '@/stores/profiles'
import { useRecipeBookStore } from '@/stores/recipeBook'
import { useShoppingListStore } from '@/stores/shoppingList'

// Reads a backup file chosen by the user. Throws an Error with a message for the user.
export async function readBackupFile(file) {
  return parseBackup(await file.text())
}

export function emptyAppData() {
  return {
    profiles: { profiles: [], activeProfileId: null },
    pantry: { items: [], categories: [] },
    recipeBook: { recipes: [], collections: [] },
    shoppingList: { items: [] },
  }
}

// A plain copy (the stores hold reactive proxies), so later changes in the app do not change it.
export function readAppData() {
  const profiles = useProfilesStore()
  const pantry = usePantryStore()
  const recipeBook = useRecipeBookStore()
  const shoppingList = useShoppingListStore()
  const data = {
    profiles: { profiles: profiles.profiles, activeProfileId: profiles.activeProfileId },
    pantry: { items: pantry.items, categories: pantry.categories },
    recipeBook: { recipes: recipeBook.recipes, collections: recipeBook.collections },
    shoppingList: { items: shoppingList.items },
  }
  return JSON.parse(JSON.stringify(data))
}

export function writeAppData(data) {
  useProfilesStore().replaceAll(data.profiles.profiles, data.profiles.activeProfileId)
  usePantryStore().replaceAll(data.pantry)
  useRecipeBookStore().replaceAll(data.recipeBook)
  useShoppingListStore().replaceAll(data.shoppingList)
}

// The pantry and the Recipe Book are what an import could overwrite.
export function hasStoredData() {
  return usePantryStore().items.length > 0 || useRecipeBookStore().recipes.length > 0
}

// Replaces everything with the backup. Returns the previous data, so the import can be undone.
export function overwriteAppData(data) {
  const previous = readAppData()
  writeAppData(data)
  return previous
}

// Adds the backup to the current data. Returns the previous data (for Undo) and the summary.
export function mergeAppData(data) {
  const previous = readAppData()
  const { data: merged, summary } = mergeData(previous, data)
  writeAppData(merged)
  return { previous, summary }
}

// Deleting the only profile starts the app again, without any data.
export function resetAppData() {
  writeAppData(emptyAppData())
  clearAllState()
}
