import { ref } from 'vue'
import { useCookHistoryStore } from '@/stores/cookHistory'
import { usePantryStore } from '@/stores/pantry'

// US-40: completes the meal when Cook Mode finishes. The pantry is updated only once, at the end.
// `recipe` is a ref (or getter ref) with the recipe being cooked.
export function useMealCompletion(recipe) {
  const pantry = usePantryStore()
  const history = useCookHistoryStore()
  const summary = ref(null) // what the pantry gave, null until the meal is completed
  const timesCooked = ref(0)
  const undone = ref(false) // true after Undo put the pantry back

  function complete() {
    if (summary.value) return
    summary.value = pantry.consumeIngredients(recipe.value.ingredients)
    timesCooked.value = history.recordCooked(recipe.value)
  }

  function undo() {
    if (!summary.value || undone.value) return
    pantry.undoConsumption(summary.value.previous)
    undone.value = true
  }

  return { summary, timesCooked, undone, complete, undo }
}
