<!--
  US-8: once a recipe is saved, adds it to a collection without leaving its details.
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
    </ul>

    <p v-if="error" role="alert" class="mt-1 px-1 text-xs font-semibold text-status-today">
      {{ error }}
    </p>
  </section>
</template>

<script setup>
import { ref, useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useRecipeBookStore } from '@/stores/recipeBook'

const props = defineProps({
  recipe: { type: Object, required: true },
})

const book = useRecipeBookStore()
const labelId = useId()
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
</script>
