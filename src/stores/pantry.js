import { ref } from 'vue'
import { defineStore } from 'pinia'
import { loadState, saveState } from '@/services/storage'
import { DEFAULT_CATEGORIES, validateItem } from '@/utils/pantry'
import { planMealCompletion } from '@/utils/mealCompletion'
import { generateId } from '@/utils/profile'

// Household inventory is shared; profiles describe who is eating.
export const usePantryStore = defineStore('pantry', () => {
  const saved = loadState('pantry', null)
  const categories = ref([...DEFAULT_CATEGORIES])
  if (Array.isArray(saved?.categories)) {
    for (const name of saved.categories) {
      if (
        typeof name === 'string' &&
        name.trim() &&
        !categories.value.some((category) => category.toLowerCase() === name.trim().toLowerCase())
      )
        categories.value.push(name.trim())
    }
  }
  const items = ref(
    Array.isArray(saved?.items)
      ? saved.items.filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            !Object.keys(validateItem(item, categories.value)).length,
        )
      : [],
  )

  function persist() {
    saveState('pantry', { categories: categories.value, items: items.value })
  }

  function addCategory(value) {
    const name = value.trim()
    if (!name) throw new Error('Category name is required.')
    if (name === '__smartpantry_create_category__')
      throw new Error('Please choose another category name.')
    if (
      name.toLowerCase() === 'all' ||
      categories.value.some((category) => category.toLowerCase() === name.toLowerCase())
    )
      throw new Error('A category with this name already exists.')
    categories.value.push(name)
    persist()
    return name
  }

  function saveItem(draft, id = null) {
    if (Object.keys(validateItem(draft, categories.value)).length)
      throw new Error('Please check the item details.')
    const item = {
      id: id ?? generateId(),
      name: draft.name.trim(),
      category: draft.category,
      quantity: Number(draft.quantity),
      unit: draft.unit,
      expirationDate: draft.expirationDate,
    }
    if (id) {
      const index = items.value.findIndex((entry) => entry.id === id)
      if (index === -1) throw new Error('This item no longer exists.')
      items.value[index] = item
    } else items.value.unshift(item)
    persist()
    return item
  }

  // Removes the items and keeps their position, so Undo can put them back in place.
  function removeItems(ids) {
    const removed = items.value
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => ids.includes(item.id))
    items.value = items.value.filter((item) => !ids.includes(item.id))
    persist()
    return removed
  }

  function restoreItems(removed) {
    for (const { item, index } of [...removed].sort((a, b) => a.index - b.index))
      if (!items.value.some((entry) => entry.id === item.id))
        items.value.splice(Math.min(index, items.value.length), 0, item)
    persist()
  }

  // US-10: replaces the whole pantry (import or reset). The default categories always stay.
  function replaceAll(data) {
    categories.value = [
      ...DEFAULT_CATEGORIES,
      ...(data.categories ?? []).filter((name) => !DEFAULT_CATEGORIES.includes(name)),
    ]
    items.value = [...data.items]
    persist()
  }

  // US-40: takes what a cooked recipe used out of the pantry. Used-up items are removed.
  // Returns the plan, so the end of Cook Mode can show what was removed, with the items as
  // they were before (`previous`), so Undo can put them back.
  function consumeIngredients(ingredients) {
    const plan = planMealCompletion(ingredients, items.value)
    const changed = plan.updates.map(({ id }) => id)
    const previous = items.value
      .map((item, index) => ({ item: { ...item }, index }))
      .filter(({ item }) => changed.includes(item.id))
    for (const { id, quantity } of plan.updates) {
      const item = items.value.find((entry) => entry.id === id)
      if (item) item.quantity = quantity
    }
    items.value = items.value.filter((item) => item.quantity > 0)
    persist()
    return { ...plan, previous }
  }

  // US-40: Undo at the end of Cook Mode. Quantities go back and used-up items return in place.
  function undoConsumption(previous) {
    for (const { item } of previous) {
      const current = items.value.find((entry) => entry.id === item.id)
      if (current) current.quantity = item.quantity
    }
    restoreItems(previous)
  }

  // US-40 "Adjust amounts": takes the amounts the user typed, after Undo put the pantry back.
  // `rows` are { id, name, measure, unit, value, estimated, typical, changed }, with the value in
  // the unit of the pantry item. Returns the same shape as consumeIngredients (without missing).
  function applyAmounts(rows) {
    // A recipe can list the same ingredient twice, so every row takes from the same stock.
    const stock = new Map(items.value.map((item) => [item.id, item.quantity]))
    const consumed = [],
      skipped = []
    for (const row of rows) {
      const before = stock.get(row.id) ?? 0
      const used = Math.min(Math.max(Number(row.value) || 0, 0), before)
      if (used <= 0) {
        skipped.push({
          id: row.id,
          name: row.name,
          measure: row.measure,
          unit: row.unit,
          before,
          adjusted: row.changed,
        })
        continue
      }
      const remaining = Math.round((before - used) * 1000) / 1000
      stock.set(row.id, remaining)
      consumed.push({
        id: row.id,
        name: row.name,
        measure: row.measure,
        unit: row.unit,
        before,
        removed: used,
        remaining,
        depleted: remaining <= 0,
        // Amounts left as they were stay estimates; typed ones are the user's.
        approximate: row.estimated && !row.changed,
        typical: row.typical ?? null,
        adjusted: row.changed,
      })
    }
    const previous = items.value
      .map((item, index) => ({ item: { ...item }, index }))
      .filter(({ item }) => stock.get(item.id) !== item.quantity)
    for (const item of items.value) item.quantity = stock.get(item.id)
    items.value = items.value.filter((item) => item.quantity > 0)
    persist()
    return { consumed, skipped, previous }
  }

  return {
    items,
    categories,
    addCategory,
    saveItem,
    removeItems,
    restoreItems,
    consumeIngredients,
    undoConsumption,
    applyAmounts,
    replaceAll,
  }
})
