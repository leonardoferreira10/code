<!--
  US-32: shown before Cook Mode starts when the pantry is missing some of the recipe's
  ingredients. The user can go back to the recipe or start cooking anyway.
-->
<template>
  <BaseDialog
    title="Missing ingredients"
    :description="description"
    data-testid="cook-mode-missing-ingredients-dialog"
    @close="$emit('close')"
  >
    <template #default="{ close }">
      <ul class="mt-5 grid max-h-60 gap-2 overflow-y-auto">
        <li
          v-for="ingredient in missing"
          :key="ingredient.name"
          data-testid="cook-mode-missing-ingredient-item"
          :data-ingredient-name="ingredient.name"
          class="card flex items-center gap-3 rounded-[20px] bg-surface p-2 pr-3.5 text-sm"
        >
          <FoodIcon :name="ingredient.name" size="sm" rounded="rounded-[14px]" />
          <span class="min-w-0 flex-1 font-medium">{{ ingredient.name }}</span>
          <span class="text-xs text-muted">{{ ingredient.measure }}</span>
        </li>
      </ul>
      <div class="mt-5 flex justify-end gap-2">
        <BaseButton
          variant="secondary"
          data-testid="cook-mode-go-back-button"
          autofocus
          @click="close()"
        >
          Go back
        </BaseButton>
        <BaseButton
          data-testid="cook-mode-continue-anyway-button"
          @click="close(() => $emit('continue'))"
        >
          Continue anyway
        </BaseButton>
      </div>
    </template>
  </BaseDialog>
</template>

<script setup>
import { computed } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import FoodIcon from '@/components/ui/FoodIcon.vue'

const props = defineProps({
  missing: { type: Array, required: true },
})
defineEmits(['close', 'continue'])

const description = computed(() => {
  const count = props.missing.length
  return `${count} ${count === 1 ? 'ingredient is' : 'ingredients are'} not in your pantry. Do you want to start cooking anyway?`
})
</script>
