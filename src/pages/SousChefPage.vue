<!--
  US-28: GenAI Sous-Chef. The selected leftovers, the active profile's dietary constraints and
  the serving size are sent to a GenAI API, which returns an original recipe with times,
  portions, measurements and steps, which can be saved to the Recipe Book (US-8).
-->
<template>
  <DashboardLayout>
    <div data-testid="genai-sous-chef-screen" class="mx-auto mt-4 max-w-2xl md:mt-2">
      <RecipesTabs />
      <p class="text-sm text-muted">GenAI Sous-Chef</p>
      <h1 class="mt-1 text-[40px] leading-[1.02] font-semibold tracking-[-0.045em] md:text-5xl">
        {{ TITLES[status] }}
      </h1>
      <p class="mt-2 mb-5 text-sm text-muted">
        Turn leftovers into an original recipe when the catalog has no match.
      </p>
      <ChefProgress :current="PROGRESS[status]" />

      <p role="status" class="sr-only">{{ announcement }}</p>

      <form v-if="status === 'form'" class="mt-5" novalidate @submit.prevent="generate">
        <IngredientPicker
          v-model:selected-ids="selectedIds"
          v-model:scraps="scraps"
          :items="pantry.items"
          :today="today"
        />
        <ChefPreferences
          v-model:servings="servings"
          v-model:note="note"
          :profile="profile"
          :removed="request.removed"
        />

        <p v-if="!canGenerate" class="mt-6 px-1 text-xs text-muted">
          ⓘ Select at least one ingredient that fits the {{ profile.name }} profile to continue.
        </p>
        <BaseButton
          type="submit"
          data-testid="genai-sous-chef-generate-button"
          class="mt-3 w-full"
          :disabled="!canGenerate"
        >
          Generate Recipe · {{ request.ingredients.length }} to use
        </BaseButton>
      </form>

      <section v-else-if="status === 'loading'" class="mt-5 space-y-4" aria-busy="true">
        <div class="rounded-[26px] border border-dashed border-hairline px-5 py-10 text-center">
          <p class="font-semibold">The Sous-Chef is cooking up an idea</p>
          <p class="mt-1 text-xs text-muted">
            Combining your leftovers into an original dish. This usually takes a few seconds.
          </p>
        </div>
        <ChefRequestSummary :request="sentRequest" />
        <BaseButton variant="secondary" class="w-full" @click="cancel">Cancel</BaseButton>
      </section>

      <section v-else-if="status === 'error'" class="mt-5 space-y-4" role="alert">
        <div class="card rounded-[26px] bg-surface p-4 ring-1 ring-status-today/30">
          <p class="font-semibold text-status-today">The Sous-Chef is unavailable</p>
          <p class="mt-1 text-sm text-ink-soft">{{ error }}</p>
          <p class="mt-1 text-xs text-muted">Your selection was kept.</p>
        </div>
        <ChefRequestSummary :request="sentRequest" />
        <p class="px-1 text-xs text-muted">
          ⓘ Catalog recipes stay available in Recipes → Catalog recipes.
        </p>
        <div class="grid grid-cols-2 gap-2">
          <BaseButton variant="secondary" @click="status = 'form'">Edit</BaseButton>
          <BaseButton @click="generate">↻ Try again</BaseButton>
        </div>
      </section>

      <section v-else class="mt-5">
        <GeneratedRecipe :recipe="recipe" :profile-name="sentRequest.profile.name">
          <template #badges>
            <ul class="mt-3 flex flex-wrap gap-1.5" aria-label="Dietary constraints respected">
              <li
                v-for="badge in constraintBadges(sentRequest.profile)"
                :key="badge"
                class="rounded-full bg-surface px-3 py-1 text-xs text-ink-soft ring-1 ring-hairline"
              >
                ✓ {{ badge }}
              </li>
            </ul>
          </template>
        </GeneratedRecipe>
        <p
          v-if="book.isSaved(recipe.id)"
          role="status"
          class="mt-5 flex items-center justify-between rounded-full bg-ink px-4 py-2.5 text-xs font-medium text-white"
        >
          ✓ Saved to Recipe Book · AI creations
          <RouterLink :to="{ name: 'book' }" class="underline underline-offset-2">View</RouterLink>
        </p>
        <SaveRecipeButton :recipe="recipe" class="mt-5 w-full" />
        <div class="mt-2 grid grid-cols-2 gap-2">
          <BaseButton variant="secondary" @click="status = 'form'">Edit</BaseButton>
          <BaseButton variant="secondary" @click="generate">↻ Regenerate</BaseButton>
        </div>
      </section>
    </div>
  </DashboardLayout>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import RecipesTabs from '@/components/recipes/RecipesTabs.vue'
import SaveRecipeButton from '@/components/recipeBook/SaveRecipeButton.vue'
import ChefPreferences from '@/components/sousChef/ChefPreferences.vue'
import ChefProgress from '@/components/sousChef/ChefProgress.vue'
import ChefRequestSummary from '@/components/sousChef/ChefRequestSummary.vue'
import GeneratedRecipe from '@/components/sousChef/GeneratedRecipe.vue'
import IngredientPicker from '@/components/sousChef/IngredientPicker.vue'
import { generateRecipe } from '@/services/sousChef'
import { usePantryStore } from '@/stores/pantry'
import { useProfilesStore } from '@/stores/profiles'
import { useRecipeBookStore } from '@/stores/recipeBook'
import { buildRequest, constraintBadges } from '@/utils/sousChef'

// status: 'form' (choose leftovers) → 'loading' → 'done' (recipe) or 'error'
const TITLES = {
  form: 'What needs using up?',
  loading: 'Creating your recipe…',
  error: "Couldn't create a recipe",
  done: 'Your AI recipe',
}
const PROGRESS = { form: 0, loading: 2, error: 2, done: 2 }

const pantry = usePantryStore()
const profiles = useProfilesStore()
const book = useRecipeBookStore()
const profile = computed(() => profiles.activeProfile)
const today = new Date()

const selectedIds = ref([])
const scraps = ref([])
const servings = ref(profile.value.servings)
const note = ref('')
const status = ref('form')
const recipe = ref(null)
const error = ref('')
const sentRequest = ref(null)
const announcement = ref('')

const request = computed(() =>
  buildRequest({
    pantryItems: pantry.items,
    selectedIds: selectedIds.value,
    scraps: scraps.value,
    servings: servings.value,
    note: note.value,
    profile: profile.value,
  }),
)
const canGenerate = computed(() => request.value.ingredients.length > 0)

let controller = null

// The selection is kept, so "Try again" and "Regenerate" send the same request again.
async function generate() {
  if (!canGenerate.value) return
  controller?.abort()
  controller = new AbortController()
  const { signal } = controller
  sentRequest.value = request.value
  status.value = 'loading'
  announcement.value = 'Creating your recipe…'
  try {
    const result = await generateRecipe(sentRequest.value, { signal })
    if (signal.aborted) return
    recipe.value = result
    status.value = 'done'
    announcement.value = `Recipe ready: ${result.name}.`
  } catch (err) {
    if (signal.aborted) return
    error.value = err.message
    status.value = 'error'
    announcement.value = "Couldn't create a recipe."
  }
}

function cancel() {
  controller?.abort()
  status.value = 'form'
  announcement.value = ''
}

// Switching profile changes the constraints and the default servings, so the user goes
// back to the form (keeping the selected leftovers) to generate a recipe for the new profile.
watch(
  () => profiles.activeProfileId,
  () => {
    if (!profile.value) return
    controller?.abort()
    servings.value = profile.value.servings
    status.value = 'form'
  },
)

onBeforeUnmount(() => controller?.abort())
</script>
