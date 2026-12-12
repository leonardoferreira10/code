<!--
  US-32: Cook Mode. Full screen on mobile, side panel on desktop (opened over the recipe details).
  Shows one cooking step at a time so the user can focus on preparing the meal.
  Each step with a time has its own timer and all of them count at the same time.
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
        <CookTimerChips
          v-if="!finished"
          :timers="timers"
          :current-step="index"
          :remaining="remaining"
          @select="goTo"
        />
      </header>

      <div v-if="!finished" class="flex-1 overflow-y-auto px-5 pt-5 pb-6">
        <article
          data-testid="cook-mode-current-step"
          :data-step-number="index + 1"
          aria-live="polite"
          class="card rounded-[26px] bg-surface p-5"
        >
          <div class="flex items-center justify-between gap-3">
            <span
              class="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white"
              aria-hidden="true"
            >
              {{ index + 1 }}
            </span>
            <!-- Only steps with a time have a timer, and only one per step. -->
            <button
              v-if="minutes && !stepTimer"
              type="button"
              data-testid="cook-mode-start-timer-button"
              :data-minutes="minutes"
              class="pressable flex items-center gap-1.5 rounded-full bg-lime px-3.5 py-1.5 text-xs font-medium text-lime-ink"
              @click="startTimer"
            >
              <AppIcon name="clock" class="h-3.5 w-3.5" />
              Start {{ minutes }} min timer
            </button>
          </div>
          <p data-testid="cook-mode-step-instruction" class="mt-4 text-lg leading-snug">
            {{ current }}
          </p>
          <CookStepTimer
            v-if="stepTimer"
            :timer="stepTimer"
            :remaining="remaining(stepTimer)"
            @pause="pause(index)"
            @resume="resume(index)"
            @stop="stop(index)"
            @restart="restart(index)"
          />
        </article>

        <section aria-labelledby="cook-mode-ingredients-title" class="mt-6">
          <div class="flex items-center justify-between gap-2 px-1">
            <h3 id="cook-mode-ingredients-title" class="text-sm font-semibold">For this step</h3>
            <span class="text-xs text-ink-soft">
              {{ currentIngredients.length }}
              {{ currentIngredients.length === 1 ? 'ingredient' : 'ingredients' }}
            </span>
          </div>
          <ul
            v-if="currentIngredients.length"
            data-testid="cook-mode-step-ingredients-list"
            class="mt-2.5 grid gap-2"
          >
            <li
              v-for="(ingredient, position) in currentIngredients"
              :key="position"
              data-testid="cook-mode-step-ingredient-item"
              :data-ingredient-name="ingredient.name"
              data-highlighted="true"
              class="flex items-center gap-3 rounded-[20px] bg-lime p-2 pr-3.5 text-base font-semibold text-lime-ink"
            >
              <FoodIcon :name="ingredient.name" size="sm" rounded="rounded-[14px]" />
              <span class="min-w-0 flex-1 wrap-anywhere">{{ ingredient.name }}</span>
              <span class="max-w-[45%] text-right wrap-anywhere">{{ ingredient.measure }}</span>
            </li>
          </ul>
          <p v-else class="mt-2.5 px-1 text-sm text-ink-soft">No ingredients in this step.</p>

          <template v-if="ingredients.length">
            <button
              type="button"
              data-testid="cook-mode-all-ingredients-toggle"
              :aria-expanded="showAllIngredients"
              aria-controls="cook-mode-all-ingredients"
              class="card pressable mt-3 flex min-h-11 w-full items-center justify-between gap-3 rounded-full bg-surface px-4 py-2 text-left text-sm text-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              @click="showAllIngredients = !showAllIngredients"
            >
              All ingredients ({{ ingredients.length }})
              <AppIcon name="down" class="h-4 w-4" :class="{ 'rotate-180': showAllIngredients }" />
            </button>
            <ul
              v-show="showAllIngredients"
              id="cook-mode-all-ingredients"
              class="mt-1 grid gap-0.5"
            >
              <li
                v-for="(ingredient, position) in ingredients"
                :key="position"
                class="flex items-center gap-3 p-2 text-sm"
                :class="ingredient.inStep ? 'font-bold text-ink' : 'text-ink-soft'"
              >
                <FoodIcon :name="ingredient.name" size="sm" rounded="rounded-[14px]" />
                <span class="min-w-0 flex-1 wrap-anywhere">{{ ingredient.name }}</span>
                <span class="max-w-[45%] text-right wrap-anywhere">{{ ingredient.measure }}</span>
              </li>
            </ul>
          </template>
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
          @adjust="adjust"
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
            @click="requestFinish"
          >
            ✓ Finish Cooking
          </BaseButton>
        </template>
      </div>
    </section>

    <!-- Finishing with timers still counting asks first, so no timer is lost by mistake. -->
    <BaseDialog
      v-if="confirmingFinish"
      title="Timers still running"
      :description="finishWarning"
      @close="confirmingFinish = false"
    >
      <template #default="{ close }">
        <div class="mt-5 flex justify-end gap-2">
          <BaseButton variant="secondary" autofocus @click="close()">Keep cooking</BaseButton>
          <BaseButton @click="close(finishCooking)">Finish anyway</BaseButton>
        </div>
      </template>
    </BaseDialog>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, toRef } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import FoodIcon from '@/components/ui/FoodIcon.vue'
import CookStepTimer from '@/components/cookMode/CookStepTimer.vue'
import CookTimerChips from '@/components/cookMode/CookTimerChips.vue'
import MealCompletionSummary from '@/components/cookMode/MealCompletionSummary.vue'
import { useCookMode } from '@/composables/useCookMode'
import { useCookTimers } from '@/composables/useCookTimers'
import { useMealCompletion } from '@/composables/useMealCompletion'
import { stepIngredients } from '@/utils/cookMode'
import { stepMinutes, timerLabel } from '@/utils/cookTimers'

const props = defineProps({
  recipe: { type: Object, required: true },
  steps: { type: Array, required: true },
})
defineEmits(['close'])

const { index, total, current, isFirst, isLast, finished, next, previous, goTo, finish } =
  useCookMode(toRef(props, 'steps'))
const { timers, runningCount, find, remaining, start, pause, resume, stop, restart, stopAll } =
  useCookTimers()

const {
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
} = useMealCompletion(toRef(props, 'recipe'))

const ingredients = computed(() => stepIngredients(props.recipe.ingredients, current.value))
const currentIngredients = computed(() =>
  ingredients.value.filter((ingredient) => ingredient.inStep),
)
const showAllIngredients = ref(false)

// Timer of the current step: its minutes come from the text ("for 6 minutes" gives 6).
const minutes = computed(() => stepMinutes(current.value))
const stepTimer = computed(() => find(index.value))

function startTimer() {
  start(index.value, minutes.value, timerLabel(ingredients.value, index.value + 1))
}

const confirmingFinish = ref(false)
const finishWarning = computed(() => {
  const count = runningCount.value
  return `${count} ${count === 1 ? 'timer is' : 'timers are'} still counting. Finish cooking anyway?`
})

function requestFinish() {
  if (runningCount.value) confirmingFinish.value = true
  else finishCooking()
}

// US-40: the ingredients are taken from the pantry once, when the last step is finished.
function finishCooking() {
  stopAll()
  finish()
  if (finished.value) complete()
}

// Focus goes into Cook Mode and back to "Start Cooking" when it closes.
const closeButton = ref(null)
let previousFocus = null
onMounted(() => {
  previousFocus = document.activeElement
  closeButton.value?.focus()
})
onBeforeUnmount(() => previousFocus?.focus())
</script>
