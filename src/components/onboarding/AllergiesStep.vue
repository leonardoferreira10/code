<template>
  <div>
    <StepHeading
      title="Allergies and exclusions"
      subtitle="Recipes containing these are filtered out."
    />
    <!-- Alergies -->
    <p class="mb-3 text-sm font-medium text-ink">Food allergies</p>
    <div class="flex flex-wrap gap-2" data-testid="allergy-options">
      <SelectableChip
        v-for="option in FOOD_ALLERGENS"
        :key="option.value"
        :label="option.label"
        :selected="allergies.includes(option.value)"
        :data-testid="`allergy-${option.value}`"
        @click="allergies = toggleValue(allergies, option.value)"
      />
    </div>

    <ExcludedIngredientsField v-model="excludedIngredients" class="mt-8" />
  </div>
</template>

<script setup>
import StepHeading from './StepHeading.vue'
import ExcludedIngredientsField from './ExcludedIngredientsField.vue'
import SelectableChip from '@/components/ui/SelectableChip.vue'
import { FOOD_ALLERGENS } from '@/constants/profileOptions'
import { toggleValue } from '@/utils/profile'

const allergies = defineModel('allergies', { type: Array, required: true })
const excludedIngredients = defineModel('excludedIngredients', {
  type: Array,
  required: true,
})
</script>
