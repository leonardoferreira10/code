<!-- US-28: Leftovers → Preferences → Recipe progress shown at the top of the Sous-Chef. -->
<template>
  <ol class="flex gap-4 border-b border-hairline pb-4 text-xs" aria-label="Sous-Chef progress">
    <li
      v-for="(label, index) in STEPS"
      :key="label"
      class="flex items-center gap-1.5"
      :class="index <= current ? 'font-medium text-ink' : 'text-muted'"
      :aria-current="index === current ? 'step' : undefined"
    >
      <span
        class="flex h-6 w-6 items-center justify-center rounded-full text-[11px]"
        :class="index <= current ? 'bg-ink text-white' : 'bg-surface ring-1 ring-hairline'"
        >{{ index < current ? '✓' : index + 1 }}</span
      >
      {{ label }}
    </li>
  </ol>
</template>

<script setup>
defineProps({
  current: { type: Number, required: true },
})

const STEPS = ['Leftovers', 'Preferences', 'Recipe']
</script>
