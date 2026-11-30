<!-- US-28: chooses the pantry leftovers (expiring items first) and extra scraps for the chef. -->
<template>
  <section aria-labelledby="chef-leftovers-title">
    <h2 id="chef-leftovers-title" class="text-xl font-semibold tracking-tight">Leftovers</h2>
    <p class="text-xs text-muted">Select the leftovers the chef must combine.</p>

    <p v-if="!items.length" class="mt-3 rounded-[18px] bg-tile p-3.5 text-xs text-muted">
      Your pantry is empty. Add items to the pantry or type the scraps you have below.
    </p>

    <div data-testid="genai-sous-chef-pantry-ingredients-list">
      <div v-for="group in groups" :key="group.title" class="mt-4">
        <div class="flex items-baseline justify-between px-1">
          <h3 class="text-sm font-semibold">{{ group.title }}</h3>
          <span class="text-xs text-muted">{{ group.hint }}</span>
        </div>
        <ul class="mt-2.5 grid gap-2">
          <li v-for="item in group.items" :key="item.id">
            <button
              type="button"
              data-testid="genai-sous-chef-ingredient-option"
              :data-ingredient-name="item.name"
              :aria-pressed="isSelected(item)"
              class="card pressable flex w-full items-center gap-3 rounded-[20px] bg-surface p-3 pr-4 text-left ring-2"
              :class="isSelected(item) ? 'ring-ink' : 'ring-transparent hover:ring-hairline'"
              @click="toggle(item)"
            >
              <span
                aria-hidden="true"
                class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px]"
                :class="isSelected(item) ? 'bg-ink text-white' : 'bg-tile'"
                >{{ isSelected(item) ? '✓' : '' }}</span
              >
              <span class="min-w-0 flex-1">
                <span class="block text-[15px] font-semibold tracking-tight">{{ item.name }}</span>
                <span class="block text-xs text-muted">{{ detail(item) }}</span>
              </span>
              <span class="text-xs text-ink-soft">{{ quantityLabel(item) }}</span>
            </button>
          </li>
        </ul>
      </div>
    </div>

    <form class="mt-6" novalidate @submit.prevent="addScrap">
      <div class="flex items-baseline justify-between px-1">
        <label for="chef-scrap" class="text-sm font-semibold">Other scraps</label>
        <span class="text-xs text-muted">Not in pantry</span>
      </div>
      <div class="mt-2 flex gap-2">
        <input
          id="chef-scrap"
          v-model="scrap"
          type="text"
          autocomplete="off"
          maxlength="40"
          placeholder="e.g. half an onion"
          class="card h-12 min-w-0 flex-1 rounded-full bg-surface px-4 text-sm ring-1 ring-transparent outline-none placeholder:text-muted focus:ring-2 focus:ring-ink"
        />
        <BaseButton type="submit" variant="secondary" :disabled="!scrap.trim()">+ Add</BaseButton>
      </div>
      <ul v-if="scraps.length" class="mt-2.5 flex flex-wrap gap-1.5" aria-label="Other scraps">
        <li v-for="name in scraps" :key="name">
          <button
            type="button"
            class="pressable rounded-full bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
            :aria-label="`Remove ${name}`"
            @click="scraps = scraps.filter((entry) => entry !== name)"
          >
            {{ name }} ✕
          </button>
        </li>
      </ul>
    </form>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { expirationLabel } from '@/utils/pantry'
import { addIngredient, toggleValue } from '@/utils/profile'
import { groupPantryItems, isUseSoon, quantityLabel } from '@/utils/sousChef'

const props = defineProps({
  items: { type: Array, required: true },
  today: { type: Date, default: () => new Date() },
})
const selectedIds = defineModel('selectedIds', { type: Array, required: true })
const scraps = defineModel('scraps', { type: Array, required: true })

const scrap = ref('')

const groups = computed(() => {
  const { useSoon, others } = groupPantryItems(props.items, props.today)
  return [
    { title: '⚠ Use soon', hint: 'Expiring within 48h', items: useSoon },
    { title: 'From your pantry', hint: `${others.length} items`, items: others },
  ].filter((group) => group.items.length)
})

const isSelected = (item) => selectedIds.value.includes(item.id)
const toggle = (item) => (selectedIds.value = toggleValue(selectedIds.value, item.id))

const detail = (item) =>
  isUseSoon(item, props.today)
    ? `Expires ${expirationLabel(item.expirationDate, props.today).toLowerCase()}`
    : item.category

function addScrap() {
  scraps.value = addIngredient(scraps.value, scrap.value)
  scrap.value = ''
}
</script>
