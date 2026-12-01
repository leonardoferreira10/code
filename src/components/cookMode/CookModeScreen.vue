<!--
  US-32: Cook Mode. Full screen on mobile, side panel on desktop (opened over the recipe details).
  Shows one cooking step at a time so the user can focus on preparing the meal.
-->
<template>
  <Teleport to="body">
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="cook-mode-title"
      data-testid="cook-mode-screen"
      :data-recipe-name="recipe.name"
      class="fixed inset-0 z-50 flex flex-col bg-canvas font-sans text-ink md:left-auto md:w-full md:max-w-md md:shadow-2xl"
      @keydown.esc.stop="$emit('close')"
    >
      <header class="px-5 pt-[max(1rem,env(safe-area-inset-top))]">
        <div class="relative flex h-10 items-center justify-center">
          <button
            ref="closeButton"
            type="button"
            aria-label="Close Cook Mode"
            class="card pressable absolute left-0 flex h-10 w-10 items-center justify-center rounded-full bg-surface text-xl leading-none"
            @click="$emit('close')"
          >
            ×
          </button>
          <p class="rounded-full bg-lime px-3.5 py-1.5 text-xs font-medium text-lime-ink">
            Cook Mode
          </p>
        </div>
        <p class="mt-6 text-xs text-muted">{{ recipe.name }}</p>
        <h2
          id="cook-mode-title"
          class="text-[30px] leading-[1.1] font-semibold tracking-[-0.04em]"
        >
          Step {{ index + 1 }} <span class="text-muted">of {{ total }}</span>
        </h2>
        <ol class="mt-3 flex gap-1.5" aria-hidden="true">
          <li
            v-for="number in total"
            :key="number"
            class="h-1 flex-1 rounded-full"
            :class="number <= index + 1 ? 'bg-ink' : 'bg-hairline'"
          />
        </ol>
      </header>

      <div class="flex-1 overflow-y-auto px-5 pt-5 pb-6">
        <article
          data-testid="cook-mode-current-step"
          :data-step-number="index + 1"
          aria-live="polite"
          class="card rounded-[26px] bg-surface p-5"
        >
          <span
            class="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white"
            aria-hidden="true"
          >
            {{ index + 1 }}
          </span>
          <p data-testid="cook-mode-step-instruction" class="mt-4 text-lg leading-snug">
            {{ current }}
          </p>
        </article>
      </div>

      <div
        class="glass m-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2 rounded-[28px] p-2"
      >
        <!-- There is no previous step on the first one, so the button is not shown. -->
        <BaseButton
          v-if="!isFirst"
          variant="secondary"
          data-testid="cook-mode-previous-step-button"
          class="flex-1"
          @click="previous"
        >
          ← Previous Step
        </BaseButton>
        <BaseButton
          data-testid="cook-mode-next-step-button"
          class="flex-1"
          :disabled="isLast"
          @click="next"
        >
          Next Step →
        </BaseButton>
      </div>
    </section>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, toRef } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useCookMode } from '@/composables/useCookMode'

const props = defineProps({
  recipe: { type: Object, required: true },
  steps: { type: Array, required: true },
})
defineEmits(['close'])

const { index, total, current, isFirst, isLast, next, previous } = useCookMode(toRef(props, 'steps'))

// Focus goes into Cook Mode and back to "Start Cooking" when it closes.
const closeButton = ref(null)
let previousFocus = null
onMounted(() => {
  previousFocus = document.activeElement
  closeButton.value?.focus()
})
onBeforeUnmount(() => previousFocus?.focus())
</script>
