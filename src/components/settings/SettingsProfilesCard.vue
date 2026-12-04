<!-- US-10: household profiles in Settings. Each card opens the profile editor. -->
<template>
  <section class="card rounded-[28px] bg-surface p-4" aria-labelledby="settings-profiles-title">
    <div class="flex items-center justify-between px-1">
      <h2 id="settings-profiles-title" class="text-sm font-semibold">Profiles</h2>
      <span class="text-xs text-muted">{{ profiles.length }}</span>
    </div>
    <ul class="mt-3 grid gap-2">
      <li v-for="profile in profiles" :key="profile.id">
        <button
          type="button"
          data-testid="settings-profile-card"
          :data-profile-name="profile.name"
          :aria-label="`Edit ${profile.name}`"
          class="pressable flex w-full items-center gap-3 rounded-[22px] bg-tile p-2.5 pr-3.5 text-left"
          @click="$emit('open', profile)"
        >
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white"
            aria-hidden="true"
            >{{ profile.name.trim().charAt(0).toUpperCase() }}</span
          >
          <span class="min-w-0 flex-1">
            <span class="block truncate text-[15px] font-semibold">{{ profile.name }}</span>
            <span class="mt-0.5 block truncate text-xs text-muted">{{
              getProfileSummary(profile)
            }}</span>
          </span>
          <span
            v-if="profile.id === activeId"
            class="rounded-full bg-lime px-2.5 py-1 text-[11px] font-semibold text-lime-ink"
            >Active</span
          >
          <AppIcon name="right" class="h-4 w-4 text-muted" />
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup>
import AppIcon from '@/components/ui/AppIcon.vue'
import { getProfileSummary } from '@/utils/profile'

defineProps({
  profiles: { type: Array, required: true },
  activeId: { type: String, default: null },
})
defineEmits(['open'])
</script>
