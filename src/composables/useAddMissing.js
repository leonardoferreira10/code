import { onBeforeUnmount, ref } from 'vue'
import { useShoppingListStore } from '@/stores/shoppingList'

// Adds the missing ingredients of a recipe match to the shopping list (US-19, reused by US-8).
// "Add missing" opens a picker (AddMissingSheet) to choose which ones; the ingredients added
// are confirmed with a toast (AppToast) that can undo them.
export function useAddMissing() {
  const shoppingList = useShoppingListStore()
  const picking = ref(null) // recipe match whose missing ingredients are being chosen
  const toast = ref(null)
  let toastTimer
  let toastId = 0

  function showToast(message, added = []) {
    toast.value = { id: ++toastId, message, action: added.length ? 'Undo' : '', added }
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => (toast.value = null), added.length ? 6000 : 3500)
  }

  function addMissing(match) {
    toast.value = null
    picking.value = match
  }

  function closePicker() {
    picking.value = null
  }

  function addSelected(names) {
    const added = []
    for (const name of names) {
      try {
        added.push(shoppingList.addItem(name))
      } catch {
        // Already on the shopping list.
      }
    }
    picking.value = null
    if (!added.length) return showToast('Already on the shopping list')
    showToast(
      added.length === 1
        ? `${added[0].name} added to the shopping list`
        : `${added.length} ingredients added to the shopping list`,
      added,
    )
  }

  function undoAdd() {
    const added = toast.value?.added ?? []
    for (const item of added) shoppingList.removeItem(item.id)
    showToast(
      added.length === 1
        ? `${added[0].name} removed from the shopping list`
        : `${added.length} ingredients removed from the shopping list`,
    )
  }

  onBeforeUnmount(() => window.clearTimeout(toastTimer))

  return { picking, toast, addMissing, closePicker, addSelected, undoAdd }
}
