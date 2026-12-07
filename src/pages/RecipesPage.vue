<!--
  US-19: recipe discovery. Every TheMealDB recipe is listed and matched against the pantry:
  recipes with expiring items first, then the best pantry match, then the rest, 12 per page.
  Nothing is filtered by the profile here: only the Sous-Chef takes the profile into account.
-->
<template>
  <DashboardLayout>
    <div data-testid="recipe-discovery-screen" class="mt-4 md:mt-2">
      <RecipesTabs />
      <p class="text-sm text-muted">From what you already have</p>
      <h1 class="mt-1 text-[40px] leading-[1.02] font-semibold tracking-[-0.045em] md:text-5xl">
        Discover <em class="font-medium text-ink-soft">recipes</em>
      </h1>
      <p class="mt-2 text-sm text-muted">
        Find meals you can prepare with the ingredients you already have.
      </p>

      <form class="mt-5" novalidate @submit.prevent="search">
        <label for="recipes-query" class="sr-only">Search by recipe or ingredient</label>
        <div class="card flex items-center gap-2 rounded-full bg-surface p-1.5 pl-4">
          <AppIcon name="search" class="h-5 w-5 text-muted" />
          <input
            id="recipes-query"
            v-model="query"
            data-testid="recipes-search-input"
            type="search"
            autocomplete="off"
            placeholder="Search by recipe or ingredient..."
            class="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted"
          />
          <BaseButton
            type="submit"
            data-testid="recipes-search-button"
            class="!px-4 !py-2.5"
            :disabled="status === 'loading'"
          >
            Search Recipes
          </BaseButton>
        </div>
        <p class="mt-2.5 px-1 text-xs text-muted">
          Expiring ingredients first, then best pantry match
        </p>
      </form>

      <section
        class="card mt-5 rounded-[26px] bg-surface p-4"
        aria-labelledby="recipes-pantry-title"
      >
        <h2 id="recipes-pantry-title" class="text-sm font-semibold">
          Available in your pantry
          <span class="font-normal text-muted">({{ pantry.items.length }})</span>
        </h2>
        <p v-if="!pantry.items.length" class="mt-1 text-xs text-muted">
          Your pantry is empty. Add items to find recipes that use them.
        </p>
        <ul v-else class="mt-3 flex flex-wrap gap-1.5">
          <li
            v-for="item in pantry.items"
            :key="item.id"
            class="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs"
            :class="
              isExpiring(item)
                ? 'bg-status-soon-tint font-semibold text-status-soon-ink'
                : 'bg-tile'
            "
          >
            {{ item.name }}
            <span class="font-normal opacity-60">{{ quantityLabel(item) }}</span>
            <span v-if="isExpiring(item)" class="font-normal opacity-75">
              · expires {{ expirationLabel(item.expirationDate, today).toLowerCase() }}</span
            >
          </li>
        </ul>
      </section>

      <p role="status" class="sr-only">{{ announcement }}</p>

      <section
        v-if="status === 'idle'"
        class="mt-5 rounded-[26px] border border-dashed border-hairline px-5 py-10 text-center"
      >
        <span
          class="card mx-auto flex h-14 w-14 items-center justify-center rounded-[20px] bg-surface"
        >
          <AppIcon name="recipes" class="h-6 w-6" />
        </span>
        <p class="mt-4 font-semibold">Find meals with what you have</p>
        <p class="mt-1 text-xs text-muted">
          {{
            pantry.items.length
              ? `Tap Search Recipes to match recipes to the ${pantry.items.length} ingredients in your pantry.`
              : 'Tap Search Recipes to browse recipes. Add items to your pantry to see what you can make.'
          }}
        </p>
      </section>
      <p v-else-if="status === 'loading'" class="mt-6 text-sm text-muted">Searching recipes…</p>
      <p v-else-if="status === 'error'" class="mt-5 rounded-[22px] bg-surface p-4 text-sm">
        {{ error }} Check your connection and try again.
      </p>

      <section
        v-else
        ref="resultsSection"
        class="mt-7 scroll-mt-4"
        data-testid="recipes-search-results"
        aria-labelledby="recipes-results-title"
      >
        <h2 id="recipes-results-title" class="text-xl font-semibold tracking-tight">
          Recipes
          <span class="font-normal text-muted">({{ visibleMatches.length }})</span>
        </h2>
        <p class="text-xs text-muted">{{ resultsNote }}</p>
        <p v-if="!visibleMatches.length" class="mt-4 text-sm text-muted">
          {{ query.trim() ? `No recipes match "${query.trim()}".` : 'No recipes found.' }}
        </p>
        <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <RecipeCard
            v-for="match in pageMatches"
            :key="match.recipe.id"
            :match="match"
            @open="selected = $event"
            @add-missing="addMissing"
          />
        </div>

        <nav
          v-if="pageCount > 1"
          class="mt-6 flex items-center justify-center gap-1.5"
          aria-label="Recipe pages"
          data-testid="recipes-pagination"
        >
          <button
            type="button"
            class="card pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface disabled:pointer-events-none disabled:opacity-40"
            aria-label="Previous page"
            data-testid="recipes-previous-page"
            :disabled="page === 1"
            @click="goToPage(page - 1)"
          >
            <AppIcon name="right" class="h-4 w-4 rotate-180" />
          </button>
          <span class="px-3 text-sm text-ink-soft sm:hidden"
            >Page {{ page }} of {{ pageCount }}</span
          >
          <template v-for="(item, index) in pageItems" :key="index">
            <span
              v-if="item === null"
              class="hidden w-6 text-center text-sm text-muted sm:block"
              aria-hidden="true"
              >…</span
            >
            <button
              v-else
              type="button"
              class="pressable hidden h-10 min-w-10 shrink-0 rounded-full px-3 text-sm sm:block"
              :class="
                item === page
                  ? 'bg-ink font-medium text-white'
                  : 'card bg-surface text-ink-soft hover:text-ink'
              "
              :aria-label="`Page ${item}`"
              :aria-current="item === page ? 'page' : undefined"
              :data-testid="`recipes-page-${item}`"
              @click="goToPage(item)"
            >
              {{ item }}
            </button>
          </template>
          <button
            type="button"
            class="card pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface disabled:pointer-events-none disabled:opacity-40"
            aria-label="Next page"
            data-testid="recipes-next-page"
            :disabled="page === pageCount"
            @click="goToPage(page + 1)"
          >
            <AppIcon name="right" class="h-4 w-4" />
          </button>
        </nav>
      </section>
    </div>

    <RecipeDetailPanel
      v-if="selected"
      :match="selected"
      @close="selected = null"
      @add-missing="addMissing"
    />
    <AddMissingSheet v-if="picking" :match="picking" @close="closePicker" @add="addSelected" />
    <AppToast :toast="listToast" test-id="add-missing-toast" @action="undoAdd" />
  </DashboardLayout>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppToast from '@/components/ui/AppToast.vue'
import RecipeCard from '@/components/recipes/RecipeCard.vue'
import RecipesTabs from '@/components/recipes/RecipesTabs.vue'
import RecipeDetailPanel from '@/components/recipes/RecipeDetailPanel.vue'
import AddMissingSheet from '@/components/recipes/AddMissingSheet.vue'
import { usePantryStore } from '@/stores/pantry'
import { useAddMissing } from '@/composables/useAddMissing'
import { loadCatalogue } from '@/services/recipes'
import { daysUntilExpiration, expirationLabel, UNIT_LABELS } from '@/utils/pantry'
import { matchRecipe, normalizeIngredient, rankMatches } from '@/utils/recipes'

const PAGE_SIZE = 12

const pantry = usePantryStore()
const { picking, toast: listToast, addMissing, closePicker, addSelected, undoAdd } = useAddMissing()

const today = new Date()
const status = ref('idle'),
  error = ref(''),
  matches = ref([]),
  query = ref(''),
  page = ref(1),
  selected = ref(null),
  announcement = ref(''),
  resultsSection = ref(null)

// Same rule as the pantry alert tray: expires today or tomorrow (within 48 hours).
const isExpiring = (item) => {
  const days = daysUntilExpiration(item.expirationDate, today)
  return days >= 0 && days <= 1
}
const quantityLabel = (item) => `${item.quantity} ${UNIT_LABELS[item.unit] ?? item.unit}`

const visibleMatches = computed(() => {
  const text = normalizeIngredient(query.value)
  if (!text) return matches.value
  return matches.value.filter(
    (match) =>
      normalizeIngredient(match.recipe.name).includes(text) ||
      match.recipe.ingredients.some((ingredient) =>
        normalizeIngredient(ingredient.name).includes(text),
      ),
  )
})

const usingPantryCount = computed(
  () => visibleMatches.value.filter((match) => match.available.length).length,
)
const resultsNote = computed(() => {
  if (!pantry.items.length) return 'Add items to your pantry to see which recipes you can make.'
  const count = usingPantryCount.value
  return count === 1
    ? '1 recipe uses ingredients from your pantry and is shown first.'
    : `${count} recipes use ingredients from your pantry and are shown first.`
})

// ---------- pagination ----------
const pageCount = computed(() => Math.max(1, Math.ceil(visibleMatches.value.length / PAGE_SIZE)))
const pageMatches = computed(() =>
  visibleMatches.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)
// First, last and the pages next to the current one; null marks a gap: 1 … 4 5 6 … 66
const pageItems = computed(() => {
  const last = pageCount.value
  const pages = [...new Set([1, page.value - 1, page.value, page.value + 1, last])]
    .filter((number) => number >= 1 && number <= last)
    .sort((a, b) => a - b)
  const items = []
  for (const number of pages) {
    const previous = items.at(-1)
    if (previous && number - previous === 2) items.push(previous + 1)
    else if (previous && number - previous > 2) items.push(null)
    items.push(number)
  }
  return items
})

function goToPage(number) {
  page.value = Math.min(Math.max(1, number), pageCount.value)
  announcement.value = `Page ${page.value} of ${pageCount.value}.`
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  resultsSection.value?.scrollIntoView({
    block: 'start',
    behavior: reduceMotion ? 'auto' : 'smooth',
  })
}

// Typing in the search box filters the results, so the list starts again on the first page.
watch(query, () => {
  page.value = 1
})

let searchId = 0
async function search() {
  const id = ++searchId
  selected.value = null
  announcement.value = ''
  status.value = 'loading'
  const expiringNames = pantry.items.filter(isExpiring).map((item) => item.name)
  try {
    const recipes = await loadCatalogue()
    if (id !== searchId) return
    // Every recipe is shown; the ranking puts the ones that use the pantry first.
    matches.value = rankMatches(
      recipes.map((recipe) => matchRecipe(recipe, pantry.items, expiringNames)),
    )
    page.value = 1
    status.value = 'done'
    announcement.value = `${matches.value.length} recipes found, ${usingPantryCount.value} with ingredients from your pantry.`
  } catch (err) {
    if (id !== searchId) return
    error.value = err.message
    status.value = 'error'
  }
}
</script>
