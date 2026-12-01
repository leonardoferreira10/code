<!--
  US-8: saves a recipe to the Recipe Book (also reused by the GenAI Sous-Chef).
  It is a toggle: tapping it again removes the recipe from the Recipe Book (and its collections).
  Saving turns the button lime, the success colour of the pantry toasts: a short bounce
  and a light sweep across it, without animating the shadow.
-->
<template>
  <BaseButton
    data-testid="save-recipe-button"
    :data-saved="saved"
    :aria-pressed="saved"
    :variant="saved ? 'success' : 'primary'"
    class="relative overflow-hidden"
    :class="{ 'save-pop': justSaved }"
    @click="toggle"
  >
    <template v-if="saved">
      <span
        class="save-check flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-lime-ink text-[11px] text-lime"
        aria-hidden="true"
        >✓</span
      >
      Saved to Recipe Book
    </template>
    <template v-else>Save Recipe</template>
  </BaseButton>
</template>

<script setup>
import { computed, ref } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useRecipeBookStore } from '@/stores/recipeBook'

const props = defineProps({
  recipe: { type: Object, required: true },
})

const book = useRecipeBookStore()
const saved = computed(() => book.isSaved(props.recipe.id))
// Only animates right after saving, not when an already saved recipe is opened.
const justSaved = ref(false)

function toggle() {
  if (saved.value) {
    book.removeRecipe(props.recipe.id)
    justSaved.value = false
  } else {
    book.saveRecipe(props.recipe)
    justSaved.value = true
  }
}
</script>

<style scoped>
/* The colour change itself is the button's background transition (pressable). */
.save-pop {
  animation: save-bounce 0.45s cubic-bezier(0.34, 1.56, 0.64, 1);
}
/* A soft light that crosses the button once, left to right. */
.save-pop::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    100deg,
    transparent 20%,
    rgb(255 255 255 / 0.55) 50%,
    transparent 80%
  );
  transform: translateX(-100%);
  animation: save-sweep 0.7s 0.1s ease-out forwards;
  pointer-events: none;
}
.save-pop .save-check {
  animation: save-check 0.35s 0.15s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}
@keyframes save-bounce {
  0% {
    transform: scale(0.97);
  }
  60% {
    transform: scale(1.015);
  }
  100% {
    transform: scale(1);
  }
}
@keyframes save-sweep {
  to {
    transform: translateX(100%);
  }
}
@keyframes save-check {
  from {
    transform: scale(0.4);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .save-pop,
  .save-pop::after,
  .save-pop .save-check {
    animation: none;
  }
  .save-pop::after {
    content: none;
  }
}
</style>
