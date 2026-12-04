<!--
  US-10: shown when the device already has pantry items or saved recipes.
  The backup can be merged with them (recommended) or replace them.
-->
<template>
  <BaseDialog
    title="Import backup"
    :description="description"
    data-testid="settings-import-conflict-dialog"
    @close="$emit('close')"
  >
    <template #default="{ close }">
      <dl class="mt-5 grid grid-cols-3 gap-2">
        <div v-for="stat in stats" :key="stat.label" class="card rounded-[20px] bg-surface p-3">
          <dt class="text-[11px] text-muted">{{ stat.label }}</dt>
          <dd class="mt-1 text-2xl leading-none font-semibold tracking-tight">{{ stat.value }}</dd>
        </div>
      </dl>
      <p class="mt-4 px-1 text-xs text-muted">
        You already have data on this device. How do you want to import it?
      </p>
      <div class="mt-3 grid gap-2">
        <button
          v-for="option in OPTIONS"
          :key="option.event"
          type="button"
          :data-testid="option.testId"
          class="card pressable flex w-full items-start gap-3 rounded-[22px] bg-surface p-3.5 text-left"
          @click="close(() => $emit(option.event))"
        >
          <span
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            :class="option.iconClass"
            aria-hidden="true"
            ><AppIcon :name="option.icon" class="h-4.5 w-4.5"
          /></span>
          <span class="min-w-0 flex-1">
            <span class="flex items-center gap-2 text-[15px] font-semibold">
              {{ option.label }}
              <span
                v-if="option.recommended"
                class="rounded-full bg-lime px-2 py-0.5 text-[10px] font-semibold text-lime-ink"
                >Recommended</span
              >
            </span>
            <span class="mt-1 block text-xs leading-relaxed text-muted">{{ option.hint }}</span>
          </span>
        </button>
      </div>
    </template>
  </BaseDialog>
</template>

<script setup>
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'

const props = defineProps({
  // Result of parseBackup: { exportedAt, data }
  backup: { type: Object, required: true },
  fileName: { type: String, required: true },
})
defineEmits(['close', 'merge', 'overwrite'])

const OPTIONS = [
  {
    label: 'Merge',
    event: 'merge',
    testId: 'settings-merge-button',
    icon: 'merge',
    iconClass: 'bg-lime text-lime-ink',
    recommended: true,
    hint: 'Keeps your data and adds the backup. The same item with the same date is added up; a different date stays a separate item.',
  },
  {
    label: 'Overwrite',
    event: 'overwrite',
    testId: 'settings-overwrite-button',
    icon: 'alert',
    iconClass: 'bg-status-today-tint text-status-today-ink',
    hint: 'Replaces your pantry, recipes and profiles with the backup. You can undo it right after.',
  },
]

const description = computed(() => {
  const date = new Date(props.backup.exportedAt)
  if (Number.isNaN(date.getTime())) return props.fileName
  const exported = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(date)
  return `${props.fileName} · exported ${exported}`
})

const stats = computed(() => {
  const { data } = props.backup
  return [
    { label: 'Pantry items', value: data.pantry.items.length },
    { label: 'Recipes', value: data.recipeBook.recipes.length },
    { label: 'Profiles', value: data.profiles.profiles.length },
  ]
})
</script>
