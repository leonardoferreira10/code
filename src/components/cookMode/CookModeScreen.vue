<!--
  US-32: Cook Mode. Full screen on mobile, side panel on desktop (opened over the recipe details).
  Shows one cooking step at a time so the user can focus on preparing the meal.
  US-40: Finish Cooking updates the pantry and the last page shows what was used.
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
        <h2 id="cook-mode-title" class="text-[30px] leading-[1.1] font-semibold tracking-[-0.04em]">
          <template v-if="finished">All steps done</template>
          <template v-else>
            Step {{ index + 1 }} <span class="text-muted">of {{ total }}</span>
          </template>
        </h2>
        <ol class="mt-3 flex gap-1.5" aria-hidden="true">
          <li
            v-for="number in total"
            :key="number"
            class="h-1 flex-1 rounded-full"
            :class="finished || number <= index + 1 ? 'bg-ink' : 'bg-hairline'"
          />
        </ol>
      </header>

      <div v-if="!finished" class="flex-1 overflow-y-auto px-5 pt-5 pb-6">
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

        <!-- Only the ingredients used in the current step are highlighted. -->
        <section
          v-if="ingredients.length"
          aria-labelledby="cook-mode-ingredients-title"
          class="mt-6"
        >
          <div class="flex items-center justify-between px-1">
            <h3 id="cook-mode-ingredients-title" class="text-sm font-semibold">Ingredients</h3>
            <span class="text-xs text-muted">{{ usedCount }} used in this step</span>
          </div>
          <ul data-testid="cook-mode-step-ingredients-list" class="mt-2.5 grid gap-2">
            <li
              v-for="ingredient in ingredients"
              :key="ingredient.name"
              data-testid="cook-mode-step-ingredient-item"
              :data-ingredient-name="ingredient.name"
              :data-highlighted="ingredient.inStep"
              class="flex items-center gap-3 rounded-[20px] p-2 pr-3.5 text-sm"
              :class="
                ingredient.inStep
                  ? 'bg-lime font-medium text-lime-ink'
                  : 'card bg-surface text-muted'
              "
            >
              <FoodIcon :name="ingredient.name" size="sm" rounded="rounded-[14px]" />
              <span class="min-w-0 flex-1">{{ ingredient.name }}</span>
              <span
                v-if="ingredient.inStep"
                class="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-semibold"
                >This step</span
              >
              <span class="text-xs">{{ ingredient.measure }}</span>
            </li>
          </ul>
        </section>
      </div>

      <!-- US-40: the pantry is only updated here, after Finish Cooking. -->
      <div v-else class="flex-1 overflow-y-auto px-5 pt-6 pb-6">
        <div class="flex items-center gap-4">
          <span
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-lime text-lime-ink"
          >
            <AppIcon name="check" class="h-6 w-6" stroke-width="2.5" />
          </span>
          <div class="min-w-0">
            <p
              data-testid="cook-mode-completion-message"
              role="status"
              class="text-[22px] leading-tight font-semibold tracking-[-0.03em]"
            >
              Recipe completed
            </p>
            <p class="mt-0.5 text-sm text-muted">
              Enjoy your meal!<template v-if="timesCooked">
                ·
                <span data-testid="recipe-cooking-counter" class="font-medium text-ink"
                  >Cooked {{ timesCooked }} {{ timesCooked === 1 ? 'time' : 'times' }}</span
                ></template
              >
            </p>
          </div>
        </div>
        <MealCompletionSummary
          v-if="summary"
          :summary="summary"
          :undone="undone"
          :added-names="addedNames"
          class="mt-5"
          @undo="undo"
          @add="addMissing"
          @add-all="addAllMissing"
          @remove="removeMissing"
        />
      </div>

      <div
        class="glass m-3 mb-[max(0.75rem,env(safe-area-inset-bottom))] flex gap-2 rounded-[28px] p-2"
      >
        <!-- US-40: leaving adds nothing else to the shopping list ("Continue"). -->
        <BaseButton
          v-if="finished"
          data-testid="meal-completion-continue-button"
          class="w-full"
          @click="$emit('close')"
        >
          Back to recipe
        </BaseButton>
        <template v-else>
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
          <!-- On the last step, Next Step gives way to Finish Cooking. -->
          <BaseButton
            v-if="!isLast"
            data-testid="cook-mode-next-step-button"
            class="flex-1"
            @click="next"
          >
            Next Step →
          </BaseButton>
          <BaseButton
            v-else
            data-testid="cook-mode-finish-cooking-button"
            class="flex-1"
            @click="finishCooking"
          >
            ✓ Finish Cooking
          </BaseButton>
        </template>
      </div>
    </section>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, toRef } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FoodIcon from '@/components/ui/FoodIcon.vue'
import MealCompletionSummary from '@/components/cookMode/MealCompletionSummary.vue'
import { useCookMode } from '@/composables/useCookMode'
import { useMealCompletion } from '@/composables/useMealCompletion'
import { stepIngredients } from '@/utils/cookMode'

const props = defineProps({
  recipe: { type: Object, required: true },
  steps: { type: Array, required: true },
})
defineEmits(['close'])

const { index, total, current, isFirst, isLast, finished, next, previous, finish } = useCookMode(
  toRef(props, 'steps'),
)

const {
  summary,
  timesCooked,
  undone,
  addedNames,
  complete,
  undo,
  addMissing,
  addAllMissing,
  removeMissing,
} = useMealCompletion(toRef(props, 'recipe'))

// US-40: the ingredients are taken from the pantry once, when the last step is finished.
function finishCooking() {
  finish()
  if (finished.value) complete()
}

const ingredients = computed(() => stepIngredients(props.recipe.ingredients, current.value))
const usedCount = computed(() => ingredients.value.filter((ingredient) => ingredient.inStep).length)

// Focus goes into Cook Mode and back to "Start Cooking" when it closes.
const closeButton = ref(null)
let previousFocus = null
onMounted(() => {
  previousFocus = document.activeElement
  closeButton.value?.focus()
})
onBeforeUnmount(() => previousFocus?.focus())
</script>
