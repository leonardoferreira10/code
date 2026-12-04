<!-- US-10: what changed after a backup was merged. "Undo" puts the previous data back. -->
<template>
  <BaseDialog
    title="Backup imported"
    description="Merged with what you already had."
    data-testid="settings-import-summary-dialog"
    @close="$emit('close')"
  >
    <template #default="{ close }">
      <h3 class="mt-5 px-1 text-xs font-semibold">Pantry</h3>
      <ul class="mt-2 grid gap-2">
        <li
          v-for="(row, index) in summary.pantry"
          :key="index"
          data-testid="settings-import-pantry-row"
          :data-ingredient-name="row.item.name"
          :data-status="row.status"
          class="card flex items-center gap-3 rounded-[20px] bg-surface p-2 pr-3"
        >
          <FoodIcon :name="row.item.name" :category="row.item.category" size="sm" />
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-semibold">{{ row.item.name }}</span>
            <span class="block text-xs text-muted">{{ details(row) }}</span>
            <span v-if="row.status === 'separate'" class="block text-xs text-muted">
              You also have {{ alsoHave(row) }}
            </span>
          </span>
          <span
            class="shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-semibold"
            :class="BADGES[row.status].class"
            >{{ BADGES[row.status].label }}</span
          >
        </li>
      </ul>

      <dl class="mt-3 grid grid-cols-2 gap-2">
        <div class="rounded-[18px] bg-tile p-3">
          <dt class="text-xs font-semibold">Recipes</dt>
          <dd class="mt-0.5 text-[11px] text-muted">{{ recipesText }}</dd>
        </div>
        <div class="rounded-[18px] bg-tile p-3">
          <dt class="text-xs font-semibold">Profiles</dt>
          <dd class="mt-0.5 text-[11px] text-muted">{{ profilesText }}</dd>
        </div>
      </dl>

      <div class="mt-5 flex gap-3">
        <BaseButton
          variant="secondary"
          class="flex-1"
          data-testid="settings-import-undo-button"
          @click="close(() => $emit('undo'))"
          >Undo</BaseButton
        >
        <BaseButton class="flex-1" data-testid="done-button" @click="close(() => $emit('done'))"
          >Done</BaseButton
        >
      </div>
    </template>
  </BaseDialog>
</template>

<script setup>
import { computed } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import FoodIcon from '@/components/ui/FoodIcon.vue'
import { expirationLabel } from '@/utils/pantry'

const props = defineProps({
  // Result of mergeAppData: { pantry: rows, recipes: { added, existing }, profiles: { added, kept } }
  summary: { type: Object, required: true },
})
defineEmits(['close', 'undo', 'done'])

const BADGES = {
  combined: { label: 'Added up', class: 'bg-ink text-white' },
  separate: { label: 'New date', class: 'bg-status-soon-tint text-status-soon-ink' },
  added: { label: 'New', class: 'bg-lime text-lime-ink' },
  unchanged: { label: 'Already there', class: 'text-muted' },
}

const amount = (quantity, item) => `${quantity} ${item.unit}`

function details(row) {
  const { item } = row
  const date = expirationLabel(item.expirationDate)
  if (row.status === 'unchanged') return 'Same item, nothing changed'
  if (row.status === 'combined') {
    return `${amount(row.previousQuantity, item)} + ${amount(row.addedQuantity, item)} = ${amount(item.quantity, item)} · ${date}`
  }
  return `${amount(item.quantity, item)} · ${date}`
}

const alsoHave = (row) =>
  row.others
    .map((other) => `${amount(other.quantity, other)} for ${expirationLabel(other.expirationDate)}`)
    .join(', ')

const recipesText = computed(() => {
  const { added, existing } = props.summary.recipes
  return [`${added} added`, existing && `${existing} already saved`].filter(Boolean).join(' · ')
})

const profilesText = computed(() => {
  const { added, kept } = props.summary.profiles
  return [added.length && `${added.join(', ')} added`, kept.length && `${kept.join(', ')} kept`]
    .filter(Boolean)
    .join(' · ')
})
</script>
