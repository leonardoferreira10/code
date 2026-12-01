<!--
  US-8: once a recipe is saved, adds it to or removes it from collections without leaving its
  details (each collection is a toggle). When no collection fits, a new one can be created here
  and receives the recipe straight away. Removing it from a collection keeps it in the Book.
-->
<template>
  <section
    v-if="book.isSaved(recipe.id)"
    data-testid="recipe-save-collection-picker"
    :aria-labelledby="labelId"
    class="px-1 pt-1"
  >
    <div class="flex items-baseline justify-between gap-2 px-1">
      <p :id="labelId" class="text-xs font-medium text-ink-soft">Collections</p>
      <p class="text-[11px] text-muted">Tap to add or remove</p>
    </div>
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
          :class="chipClass(includes(collection))"
          @click="toggle(collection)"
        >
          <AppIcon :name="includes(collection) ? 'check' : 'book'" class="h-4 w-4" />
          {{ collection.name }}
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
// Both states share size and font weight, so a chip does not change size when tapped.
const chipClass = (chosen) => [
  'pressable flex h-10 items-center gap-1.5 rounded-full px-4 text-sm whitespace-nowrap',
  chosen ? 'bg-ink text-white' : 'card bg-surface text-ink-soft hover:text-ink',
]

// Runs a Recipe Book change and shows its error message, if any.
function update(change) {
  try {
    change()
    error.value = ''
  } catch (err) {
    error.value = err.message
  }
}

const add = (collection) => update(() => book.addToCollection(collection.id, props.recipe.id))
const remove = (collection) =>
  update(() => book.removeFromCollection(collection.id, props.recipe.id))

// Tapping a chosen collection takes the recipe out of it (it stays in the Book).
const toggle = (collection) => (includes(collection) ? remove(collection) : add(collection))

// The new collection receives the recipe that is being saved.
function onCreated(collection) {
  creating.value = false
  add(collection)
}
</script>
