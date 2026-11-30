<!-- US-28: switches between catalogue recipes (US-19) and the GenAI Sous-Chef. -->
<template>
  <nav class="card mb-5 grid grid-cols-2 gap-1 rounded-full bg-surface p-1" aria-label="Recipes">
    <RouterLink
      :to="{ name: 'recipes' }"
      class="pressable rounded-full px-3 py-2.5 text-center text-sm text-ink-soft hover:text-ink"
      exact-active-class="!bg-ink font-medium !text-white"
    >
      Catalog recipes
    </RouterLink>
    <RouterLink
      :to="{ name: 'sous-chef' }"
      data-testid="genai-sous-chef-nav-button"
      class="pressable rounded-full px-3 py-2.5 text-center text-sm text-ink-soft hover:text-ink"
      exact-active-class="!bg-ink font-medium !text-white"
    >
      ✦ GenAI Sous-Chef
    </RouterLink>
  </nav>
</template>

<script setup>
import { RouterLink } from 'vue-router'
</script>
