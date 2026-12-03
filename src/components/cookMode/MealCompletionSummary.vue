<!--
  US-40: end of Cook Mode. Shows how the pantry changed (with Undo) and the ingredients that
  were not in the pantry, each with its own cart button to add it to the shopping list.
-->
<template>
  <div class="grid gap-3 text-left">
    <section
      data-testid="meal-completion-summary"
      aria-labelledby="meal-completion-pantry-title"
      class="card rounded-[28px] bg-surface p-3.5"
    >
      <div class="flex items-start justify-between gap-3 px-1">
        <div>
          <h3 id="meal-completion-pantry-title" class="text-sm font-semibold">
            {{ undone ? 'Pantry restored' : 'Pantry updated' }}
          </h3>
          <p class="mt-0.5 text-xs text-muted">
            {{ undone ? 'Nothing was taken from your pantry.' : 'Taken from your pantry.' }}
          </p>
        </div>
        <button
          v-if="rows.length && !undone"
          type="button"
          data-testid="meal-completion-undo-button"
          class="pressable shrink-0 rounded-full bg-tile px-3.5 py-1.5 text-xs font-medium hover:bg-hairline"
          @click="$emit('undo')"
        >
          Undo
        </button>
      </div>
      <p v-if="!rows.length" class="mt-3 px-1 text-xs text-muted">
        None of the ingredients were in your pantry.
      </p>
      <ul v-else-if="!undone" class="mt-3 grid gap-2">
        <li
          v-for="row in rows"
          :key="row.key"
          data-testid="meal-completion-consumed-ingredient-row"
          :data-ingredient-name="row.name"
          :data-status="row.status"
          class="flex items-center gap-3 rounded-[20px] bg-tile p-2 pr-3.5 text-sm"
        >
          <FoodIcon :name="row.name" size="sm" rounded="rounded-[14px]" />
          <span class="min-w-0 flex-1">
            <span
              data-testid="meal-completion-consumed-ingredient-name"
              class="block truncate font-medium"
              >{{ row.name }}</span
            >
            <span class="block truncate text-xs text-muted">{{ row.used }}</span>
          </span>
          <span
            v-if="row.status === 'removed'"
            data-testid="meal-completion-consumed-quantity"
            class="shrink-0 text-xs text-muted"
            >{{ row.before }} →
            <span class="text-sm font-semibold text-ink">{{ row.after }}</span></span
          >
          <span
            v-else
            data-testid="meal-completion-consumed-quantity"
            class="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
            :class="STATUS_STYLES[row.status]"
            >{{ row.after }}</span
          >
        </li>
      </ul>
    </section>

    <section
      v-if="summary.missing.length"
      data-testid="meal-completion-missing-ingredients"
      aria-labelledby="meal-completion-missing-title"
      class="card rounded-[28px] bg-surface p-3.5"
    >
      <div class="flex min-h-8 items-center justify-between gap-3 px-1">
        <h3 id="meal-completion-missing-title" class="text-sm font-semibold">Not in your pantry</h3>
        <!-- Add all appears while two or more ingredients are still to add. -->
        <button
          v-if="toAdd.length >= 2"
          type="button"
          data-testid="meal-completion-add-all-button"
          class="pressable flex shrink-0 items-center gap-1.5 rounded-full bg-tile px-3.5 py-1.5 text-xs font-medium hover:bg-hairline"
          @click="$emit('add-all')"
        >
          <AppIcon name="cart" class="h-3.5 w-3.5" />Add all
        </button>
      </div>
      <ul class="mt-3 grid gap-2">
        <li
          v-for="ingredient in summary.missing"
          :key="ingredient.name"
          data-testid="meal-completion-missing-ingredient-row"
          :data-ingredient-name="ingredient.name"
          class="flex items-center gap-3 rounded-[20px] bg-tile p-2 pr-2.5 text-sm"
        >
          <FoodIcon :name="ingredient.name" size="sm" rounded="rounded-[14px]" />
          <span class="min-w-0 flex-1">
            <span
              data-testid="meal-completion-missing-ingredient-name"
              class="block truncate font-medium"
              >{{ ingredient.name }}</span
            >
            <span v-if="ingredient.measure" class="block truncate text-xs text-muted">{{
              ingredient.measure
            }}</span>
          </span>
          <button
            v-if="isAdded(ingredient)"
            :key="`added-${ingredient.name}`"
            type="button"
            data-testid="meal-completion-add-to-shopping-list-button"
            data-added="true"
            :aria-label="`${ingredient.name} added to the shopping list. Remove it`"
            class="added-in pressable flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-lime px-3.5 text-xs font-semibold text-lime-ink"
            @click="$emit('remove', ingredient.name)"
          >
            <AppIcon name="check" class="h-3.5 w-3.5" stroke-width="2.5" />Added
          </button>
          <button
            v-else
            :key="`add-${ingredient.name}`"
            type="button"
            data-testid="meal-completion-add-to-shopping-list-button"
            data-added="false"
            :aria-label="`Add ${ingredient.name} to the shopping list`"
            class="pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-white hover:bg-ink-soft"
            @click="$emit('add', ingredient.name)"
          >
            <AppIcon name="cart" class="h-4 w-4" />
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FoodIcon from '@/components/ui/FoodIcon.vue'
import { formatQuantity } from '@/utils/mealCompletion'

const props = defineProps({
  // Plan returned by the pantry store: { consumed, skipped, missing }
  summary: { type: Object, required: true },
  // True after Undo put the pantry back.
  undone: { type: Boolean, default: false },
  // Names of the missing ingredients that are already on the shopping list.
  addedNames: { type: Array, default: () => [] },
})
defineEmits(['undo', 'add', 'add-all', 'remove'])

const STATUS_STYLES = {
  depleted: 'bg-status-today-tint text-status-today-ink',
  skipped: 'text-muted ring-1 ring-hairline',
}

// Counted pieces show only the number ("12 → 10"); other units keep theirs ("200 g → 150 g").
const amount = (value, unit) =>
  unit === 'units' ? String(Number(value)) : formatQuantity(value, unit)

// One row per pantry item used, then the ingredients whose measure could not be converted.
const rows = computed(() => [
  ...props.summary.consumed.map((entry, index) => ({
    key: `consumed-${index}`,
    name: entry.name,
    status: entry.depleted ? 'depleted' : 'removed',
    used: `Used ${entry.approximate ? '≈ ' : ''}${amount(entry.removed, entry.unit)}`,
    before: amount(entry.before, entry.unit),
    after: entry.depleted ? 'Used up · removed' : amount(entry.remaining, entry.unit),
  })),
  ...props.summary.skipped.map((entry, index) => ({
    key: `skipped-${index}`,
    name: entry.name,
    status: 'skipped',
    used: entry.measure ? `“${entry.measure}” can't be measured` : 'No amount in the recipe',
    after: 'Not removed',
  })),
])

const isAdded = (ingredient) => props.addedNames.includes(ingredient.name)
const toAdd = computed(() => props.summary.missing.filter((ingredient) => !isAdded(ingredient)))
</script>

<style scoped>
.added-in {
  animation: added-in 0.28s cubic-bezier(0.32, 0.72, 0, 1);
}
@keyframes added-in {
  from {
    transform: scale(0.6);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .added-in {
    animation: none;
  }
}
</style>
