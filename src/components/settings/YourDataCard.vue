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
        type="button"
        data-testid="export-data-button"
        class="pressable flex w-full items-center gap-3 rounded-[22px] bg-tile p-2.5 pr-3.5 text-left"
        @click="$emit('export')"
      >
        <span
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface"
          aria-hidden="true"
          ><AppIcon name="download" class="h-4.5 w-4.5"
        /></span>
        <span class="min-w-0 flex-1">
          <span class="block text-[15px] font-semibold">Export Data</span>
          <span class="mt-0.5 block text-xs text-muted">Save a backup file (JSON)</span>
        </span>
        <AppIcon name="right" class="h-4 w-4 text-muted" />
      </button>
    </div>
  </section>
</template>

<script setup>
import AppIcon from '@/components/ui/AppIcon.vue'

defineEmits(['export'])
</script>
