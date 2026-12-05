import { ref } from 'vue'
import { defineStore } from 'pinia'
import { loadState, saveState } from '@/services/storage'

// US-40: how many times each recipe was cooked to the end in Cook Mode.
export const useCookHistoryStore = defineStore('cookHistory', () => {
  const saved = loadState('cook-history', null)
  const counts = ref(saved?.counts && typeof saved.counts === 'object' ? { ...saved.counts } : {})

  // Catalogue and AI recipes have an id; the name is a fallback for older saved recipes.
  const keyOf = (recipe) => String(recipe.id ?? recipe.name)

  function timesCooked(recipe) {
    return Number(counts.value[keyOf(recipe)]) || 0
  }

  function recordCooked(recipe) {
    counts.value[keyOf(recipe)] = timesCooked(recipe) + 1
    saveState('cook-history', { counts: counts.value })
    return counts.value[keyOf(recipe)]
  }

  return { counts, timesCooked, recordCooked }
})
