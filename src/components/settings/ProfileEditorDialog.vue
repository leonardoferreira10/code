<!--
  US-10: changes the typical servings, the diet, the allergies and the excluded ingredients of a
  household profile, or deletes it.
-->
<template>
  <BaseDialog
    :title="profile.name"
    description="Recipes are adapted to these preferences."
    data-testid="settings-profile-editor"
    @close="$emit('close')"
  >
    <template #default="{ close }">
      <div class="mt-6 flex items-center justify-between gap-4 px-1">
        <div>
          <h3 class="text-sm font-semibold">Typical servings</h3>
          <p class="mt-0.5 text-xs text-muted">People usually eating</p>
        </div>
        <ServingsCounter v-model="servings" :min="SERVINGS_MIN" :max="SERVINGS_MAX" />
      </div>

      <h3 class="mt-6 px-1 text-sm font-semibold">Diet</h3>
      <div class="mt-2.5 flex flex-wrap gap-2">
        <SelectableChip
          :label="NO_RESTRICTIONS_LABEL"
          :selected="lifestyles.length === 0"
          data-testid="lifestyle-none"
          @click="lifestyles = []"
        />
        <SelectableChip
          v-for="option in DIETARY_LIFESTYLES"
          :key="option.value"
          :label="option.label"
          :selected="lifestyles.includes(option.value)"
          :data-testid="`lifestyle-${option.value}`"
          @click="lifestyles = toggleLifestyle(lifestyles, option.value)"
        />
      </div>

      <h3 class="mt-6 px-1 text-sm font-semibold">Allergies</h3>
      <div class="mt-2.5 flex flex-wrap gap-2">
        <SelectableChip
          v-for="option in FOOD_ALLERGENS"
          :key="option.value"
          :label="option.label"
          :selected="allergies.includes(option.value)"
          :data-testid="`allergy-${option.value}`"
          @click="allergies = toggleValue(allergies, option.value)"
        />
      </div>

      <ExcludedIngredientsField v-model="excludedIngredients" class="mt-6" />

      <div class="mt-7 flex gap-3">
        <BaseButton variant="secondary" class="flex-1" @click="close()">Cancel</BaseButton>
        <BaseButton class="flex-[2]" data-testid="save-button" @click="save(close)"
          >Save</BaseButton
        >
      </div>
      <BaseButton
        variant="ghost"
        class="mt-2 w-full !text-status-today"
        data-testid="delete-profile-button"
        @click="close(() => emit('delete'))"
      >
        <AppIcon name="trash" class="h-4 w-4" />Delete Profile
      </BaseButton>
    </template>
  </BaseDialog>
</template>

<script setup>
import { ref } from 'vue'
import ExcludedIngredientsField from '@/components/onboarding/ExcludedIngredientsField.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import SelectableChip from '@/components/ui/SelectableChip.vue'
import ServingsCounter from '@/components/ui/ServingsCounter.vue'
import {
  DIETARY_LIFESTYLES,
  FOOD_ALLERGENS,
  NO_RESTRICTIONS_LABEL,
  SERVINGS_MAX,
  SERVINGS_MIN,
} from '@/constants/profileOptions'
import { toggleLifestyle, toggleValue } from '@/utils/profile'

const props = defineProps({
  profile: { type: Object, required: true },
})
const emit = defineEmits(['close', 'save', 'delete'])

// The editor works on a copy: nothing changes until "Save".
const servings = ref(props.profile.servings)
const lifestyles = ref([...props.profile.lifestyles])
const allergies = ref([...props.profile.allergies])
const excludedIngredients = ref([...props.profile.excludedIngredients])

function save(close) {
  close(() =>
    emit('save', {
      servings: servings.value,
      lifestyles: lifestyles.value,
      allergies: allergies.value,
      excludedIngredients: excludedIngredients.value,
    }),
  )
}
</script>
