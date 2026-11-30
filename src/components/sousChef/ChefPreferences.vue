<!--
  US-28: who the recipe is for, the profile's dietary constraints, the serving size and an
  optional note for the chef.
-->
<template>
  <section aria-labelledby="chef-preferences-title" class="mt-7 border-t border-hairline pt-6">
    <h2 id="chef-preferences-title" class="text-xl font-semibold tracking-tight">
      Cooking for {{ profile.name }}
    </h2>
    <p class="text-xs text-muted">The recipe will respect this profile.</p>

    <p
      v-for="ingredient in removed"
      :key="ingredient.name"
      data-testid="genai-sous-chef-removed-ingredient"
      class="mt-3 rounded-[18px] bg-status-today/10 px-3.5 py-2.5 text-xs text-ink"
    >
      ⚠ <b>{{ ingredient.name }}</b> was removed: it conflicts with the {{ ingredient.reason }} of
      this profile.
    </p>

    <dl class="card mt-4 rounded-[26px] bg-surface p-4 text-sm">
      <div class="flex items-baseline justify-between">
        <dt class="font-semibold">Dietary constraints</dt>
        <dd class="text-xs text-muted">From active profile</dd>
      </div>
      <div v-for="row in constraints" :key="row.label" class="mt-2 flex gap-3">
        <dt class="w-36 shrink-0 text-xs text-muted">{{ row.label }}</dt>
        <dd class="text-xs font-medium">{{ row.values.join(', ') || row.empty }}</dd>
      </div>
      <p class="mt-3 rounded-[18px] bg-tile px-3 py-2.5 text-xs text-muted">
        ⓘ To cook for someone else, switch profile in the header. Constraints update automatically.
      </p>
    </dl>

    <div class="card mt-3 flex items-center justify-between gap-3 rounded-[26px] bg-surface p-4">
      <div>
        <p class="text-sm font-semibold">Servings</p>
        <p class="text-xs text-muted">
          Profile default: {{ profile.servings }} · portions and quantities scale to this
        </p>
      </div>
      <ServingsCounter v-model="servings" :min="SERVINGS_MIN" :max="SERVINGS_MAX" />
    </div>

    <label
      for="chef-note"
      class="mt-5 flex items-baseline justify-between px-1 text-sm font-semibold"
    >
      Note for the chef <span class="text-xs font-normal text-muted">Optional</span>
    </label>
    <input
      id="chef-note"
      v-model="note"
      type="text"
      autocomplete="off"
      maxlength="120"
      placeholder="e.g. something warm, under 30 minutes"
      class="card mt-2 h-12 w-full rounded-full bg-surface px-4 text-sm ring-1 ring-transparent outline-none placeholder:text-muted focus:ring-2 focus:ring-ink"
    />
  </section>
</template>

<script setup>
import { computed } from 'vue'
import ServingsCounter from '@/components/ui/ServingsCounter.vue'
import { SERVINGS_MAX, SERVINGS_MIN } from '@/constants/profileOptions'
import { profileConstraints } from '@/utils/sousChef'

const props = defineProps({
  profile: { type: Object, required: true },
  // Selected leftovers left out because they break the profile: [{ name, reason }]
  removed: { type: Array, default: () => [] },
})
const servings = defineModel('servings', { type: Number, required: true })
const note = defineModel('note', { type: String, required: true })

const constraints = computed(() => {
  const { lifestyles, allergies, excluded } = profileConstraints(props.profile)
  return [
    { label: 'Lifestyle', values: lifestyles, empty: 'No restriction' },
    { label: 'Allergies', values: allergies, empty: 'None' },
    { label: 'Excluded ingredients', values: excluded, empty: 'None' },
  ]
})
</script>
