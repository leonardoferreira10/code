<!--
  Ingredients the profile does not want in recipes (e.g. Mushrooms).
  Used in the onboarding and in the profile editor of the Settings (US-10).
-->
<template>
  <div>
    <label :for="inputId" class="mb-3 block text-sm font-medium text-ink">
      Excluded ingredients
    </label>
    <form class="card flex gap-2 rounded-full bg-surface p-1.5 pl-4" @submit.prevent="addExcluded">
      <input
        :id="inputId"
        v-model="newIngredient"
        data-testid="excluded-ingredient-input"
        type="text"
        maxlength="40"
        placeholder="e.g. Mushrooms"
        class="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-muted"
      />
      <BaseButton
        type="submit"
        data-testid="excluded-ingredient-add"
        class="!px-5 !py-2.5"
        :disabled="!newIngredient.trim()"
      >
        Add
      </BaseButton>
    </form>
    <p
      v-if="error"
      data-testid="excluded-ingredient-error"
      class="mt-2 px-1 text-xs text-status-today"
    >
      {{ error }}
    </p>

    <ul class="mt-3 flex flex-wrap gap-2" data-testid="excluded-ingredient-list">
      <li
        v-for="ingredient in excludedIngredients"
        :key="ingredient"
        :data-testid="`excluded-${ingredient}`"
        class="flex h-10 items-center gap-1 rounded-full bg-ink/[0.06] pr-1.5 pl-4 text-sm text-ink"
      >
        <span>{{ ingredient }}</span>
        <button
          type="button"
          class="pressable flex h-7 w-7 items-center justify-center rounded-full text-base text-muted hover:bg-surface hover:text-ink"
          :aria-label="`Remove ${ingredient}`"
          :data-testid="`remove-excluded-${ingredient}`"
          @click="removeExcluded(ingredient)"
        >
          &times;
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, useId } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { addIngredient, hasIngredient } from '@/utils/profile'

const excludedIngredients = defineModel({ type: Array, required: true })

const inputId = useId()
const newIngredient = ref('')
const error = ref('')

function addExcluded() {
  if (hasIngredient(excludedIngredients.value, newIngredient.value)) {
    error.value = 'This ingredient is already excluded.'
    return
  }

  excludedIngredients.value = addIngredient(excludedIngredients.value, newIngredient.value)
  newIngredient.value = ''
  error.value = ''
}

function removeExcluded(ingredient) {
  excludedIngredients.value = excludedIngredients.value.filter((item) => item !== ingredient)
}
</script>
