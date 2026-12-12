import { computed, ref } from 'vue'
import { useCookHistoryStore } from '@/stores/cookHistory'
import { usePantryStore } from '@/stores/pantry'
import { useShoppingListStore } from '@/stores/shoppingList'
import { sameIngredient } from '@/utils/recipes'

// US-40: completes the meal when Cook Mode finishes. The pantry is updated only once, at the
// end, and the ingredients that were not in the pantry can be added to the shopping list.
// `recipe` is a ref (or getter ref) with the recipe being cooked.
export function useMealCompletion(recipe) {
  const pantry = usePantryStore()
  const shoppingList = useShoppingListStore()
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

  // "Adjust amounts": puts the pantry back and takes the amounts the user typed instead.
  function adjust(rows) {
    if (!summary.value || undone.value) return
    pantry.undoConsumption(summary.value.previous)
    summary.value = { ...summary.value, ...pantry.applyAmounts(rows) }
  }

  const listItemFor = (name) => shoppingList.items.find((item) => sameIngredient(item.name, name))

  // Names of the missing ingredients that are on the shopping list.
  const addedNames = computed(() =>
    (summary.value?.missing ?? []).map(({ name }) => name).filter((name) => listItemFor(name)),
  )

  function addMissing(name) {
    if (!listItemFor(name)) shoppingList.addItem(name)
  }

  function addAllMissing() {
    for (const { name } of summary.value?.missing ?? []) addMissing(name)
  }

  // Tapping "Added" takes the ingredient off the shopping list again.
  function removeMissing(name) {
    const item = listItemFor(name)
    if (item) shoppingList.removeItem(item.id)
  }

  return {
    summary,
    timesCooked,
    undone,
    addedNames,
    complete,
    undo,
    adjust,
    addMissing,
    addAllMissing,
    removeMissing,
  }
}
