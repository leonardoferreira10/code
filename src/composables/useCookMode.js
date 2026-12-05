import { computed, ref } from 'vue'

// US-32: step-by-step navigation through the cooking steps of a recipe.
// `steps` is a ref (or computed) with the instruction of each step.
export function useCookMode(steps) {
  const index = ref(0) // position of the current step, starting at 0
  const finished = ref(false) // true after Finish Cooking on the last step
  const total = computed(() => steps.value.length)
  const current = computed(() => steps.value[index.value] ?? '')
  const isFirst = computed(() => index.value === 0)
  const isLast = computed(() => index.value >= total.value - 1)

  function next() {
    if (!isLast.value) index.value++
  }

  function previous() {
    if (!isFirst.value) index.value--
  }

  // Jumps to a step, e.g. when the user taps the timer chip of that step.
  function goTo(position) {
    if (position >= 0 && position < total.value) index.value = position
  }

  function finish() {
    if (isLast.value) finished.value = true
  }

  return { index, total, current, isFirst, isLast, finished, next, previous, goTo, finish }
}
