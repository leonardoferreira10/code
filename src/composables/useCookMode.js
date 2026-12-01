import { computed, ref } from 'vue'

// US-32: step-by-step navigation through the cooking steps of a recipe.
// `steps` is a ref (or computed) with the instruction of each step.
export function useCookMode(steps) {
  const index = ref(0) // position of the current step, starting at 0
  const total = computed(() => steps.value.length)
  const current = computed(() => steps.value[index.value] ?? '')
  const isLast = computed(() => index.value >= total.value - 1)

  function next() {
    if (!isLast.value) index.value++
  }

  return { index, total, current, isLast, next }
}
