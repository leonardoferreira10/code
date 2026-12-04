<!-- US-10: "Your data" card in Settings, with the backup actions. -->
<template>
  <section class="card rounded-[28px] bg-surface p-4" aria-labelledby="settings-data-title">
    <div class="px-1">
      <h2 id="settings-data-title" class="text-sm font-semibold">Your data</h2>
      <p class="mt-1 text-xs text-muted">
        Pantry, recipes and profiles are only saved on this device.
      </p>
    </div>
    <div class="mt-3 grid gap-2">
      <button
        v-for="action in ACTIONS"
        :key="action.testId"
        type="button"
        :data-testid="action.testId"
        class="pressable flex w-full items-center gap-3 rounded-[22px] bg-tile p-2.5 pr-3.5 text-left"
        @click="action.run()"
      >
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface"
          aria-hidden="true"
          ><AppIcon :name="action.icon" class="h-4.5 w-4.5"
        /></span>
        <span class="min-w-0 flex-1">
          <span class="block text-[15px] font-semibold">{{ action.label }}</span>
          <span class="mt-0.5 block text-xs text-muted">{{ action.hint }}</span>
        </span>
        <AppIcon name="right" class="h-4 w-4 text-muted" />
      </button>
    </div>
    <p
      v-if="importError"
      role="alert"
      data-testid="settings-import-error"
      class="mt-3 px-1 text-xs font-semibold text-status-today"
    >
      {{ importError }}
    </p>
    <!-- "Import Data" opens the file picker of this hidden field (tests send the file to it directly). -->
    <input
      ref="fileInput"
      type="file"
      accept="application/json,.json"
      tabindex="-1"
      aria-hidden="true"
      class="sr-only"
      data-testid="settings-backup-file-input"
      @change="chooseFile"
    />
  </section>
</template>

<script setup>
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'

defineProps({
  importError: { type: String, default: '' },
})
const emit = defineEmits(['export', 'import'])
const fileInput = ref(null)

const ACTIONS = [
  {
    label: 'Export Data',
    hint: 'Save a backup file (JSON)',
    icon: 'download',
    testId: 'export-data-button',
    run: () => emit('export'),
  },
  {
    label: 'Import Data',
    hint: 'Restore from a backup file',
    icon: 'upload',
    testId: 'import-data-button',
    run: () => fileInput.value.click(),
  },
]

function chooseFile(event) {
  const [file] = event.target.files
  // Cleared so that choosing the same file again also triggers "change".
  event.target.value = ''
  if (file) emit('import', file)
}
</script>
