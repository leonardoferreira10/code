<!--
  US-8: once a recipe is saved, adds it to a collection without leaving its details.
  When no collection fits, a new one can be created here and receives the recipe straight away.
-->
<template>
  <section
    v-if="book.isSaved(recipe.id)"
    data-testid="recipe-save-collection-picker"
    :aria-labelledby="labelId"
    class="px-1 pt-1"
  >
    <p :id="labelId" class="px-1 text-xs font-medium text-ink-soft">Add to a collection</p>
    <ul class="mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
      <!-- First, so it is reachable without scrolling through every collection. -->
      <li class="shrink-0">
        <button
          type="button"
          data-testid="recipe-save-new-collection-button"
          :class="chipClass(false)"
          @click="creating = true"
        >
          + New collection
        </button>
      </li>
      <li v-for="collection in book.collections" :key="collection.id" class="shrink-0">
        <button
          type="button"
          data-testid="recipe-book-collection-option"
          :data-collection-name="collection.name"
          :aria-pressed="includes(collection)"
          :disabled="includes(collection)"
          :class="chipClass(includes(collection))"
          @click="add(collection)"
        >
          <AppIcon :name="includes(collection) ? 'check' : 'book'" class="h-4 w-4" />
          {{ collection.name }}
        </button>
      </li>
      <li class="shrink-0">
        <button
          type="button"
          data-testid="recipe-save-new-collection-button"
          :class="chipClass(false)"
          @click="creating = true"
        >
          + New collection
        </button>
      </li>
    </ul>

    <p v-if="error" role="alert" class="mt-1 px-1 text-xs font-semibold text-status-today">
      {{ error }}
    </p>

    <CreateCollectionDialog
      v-if="creating"
      :hint="`${recipe.name} will be added to this collection.`"
      @close="creating = false"
      @created="onCreated"
    />
  </section>
</template>

<script setup>
import { ref, useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import CreateCollectionDialog from '@/components/recipeBook/CreateCollectionDialog.vue'
import { useRecipeBookStore } from '@/stores/recipeBook'

const props = defineProps({
  recipe: { type: Object, required: true },
})

const book = useRecipeBookStore()
const labelId = useId()
const creating = ref(false)
const error = ref('')

const includes = (collection) => collection.recipeIds.includes(String(props.recipe.id))

// A chosen collection stays highlighted, so the user sees where the recipe already is.
const chipClass = (chosen) => [
  'pressable flex h-10 items-center gap-1.5 rounded-full px-4 text-sm whitespace-nowrap disabled:cursor-default',
  chosen ? 'bg-ink font-medium text-white' : 'card bg-surface text-ink-soft hover:text-ink',
]

function add(collection) {
  try {
    book.addToCollection(collection.id, props.recipe.id)
    error.value = ''
  } catch (err) {
    error.value = err.message
  }
}

// The new collection receives the recipe that is being saved.
function onCreated(collection) {
  creating.value = false
  add(collection)
}
</script>
