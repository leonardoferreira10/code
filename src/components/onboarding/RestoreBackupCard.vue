<!--
  US-10: shown while the app has no profiles. Instead of creating a profile, the household can
  restore everything from a file exported by the app (profiles, pantry, recipes, shopping list).
-->
<template>
  <section class="card mt-8 rounded-[24px] bg-surface p-4" aria-labelledby="restore-backup-title">
    <div class="flex items-center gap-3">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tile"
        aria-hidden="true"
        ><AppIcon name="upload" class="h-4.5 w-4.5"
      /></span>
      <div class="min-w-0 flex-1">
        <h2 id="restore-backup-title" class="text-sm font-semibold text-ink">
          Already have a backup?
        </h2>
        <p class="mt-0.5 text-xs text-muted">Restore your profiles, pantry and recipes.</p>
      </div>
      <BaseButton
        variant="secondary"
        class="shrink-0 !px-4 !py-2.5"
        data-testid="import-data-button"
        @click="fileInput.open()"
      >
        Import Data
      </BaseButton>
    </div>
    <p
      v-if="error"
      role="alert"
      data-testid="onboarding-import-error"
      class="mt-3 px-1 text-xs font-semibold text-status-today"
    >
      {{ error }}
    </p>
    <BackupFileInput
      ref="fileInput"
      data-testid="onboarding-backup-file-input"
      @select="$emit('select', $event)"
    />
  </section>
</template>

<script setup>
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BackupFileInput from '@/components/ui/BackupFileInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

defineProps({
  error: { type: String, default: '' },
})
defineEmits(['select'])

const fileInput = ref(null)
</script>
