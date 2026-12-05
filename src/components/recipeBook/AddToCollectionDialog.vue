<!--
  US-8: chooses the collections of a saved recipe. Each collection is a toggle, so the recipe
  can be added to several collections (or taken out of one) in the same dialog. The changes
  are only applied when Done is pressed; closing the dialog discards them.
  A new collection can be created here and comes already chosen.
-->
<template>
  <BaseDialog title="Add to collection" @close="$emit('close')">
    <template #default="{ close }">
      <p class="mt-1.5 text-xs text-muted">
        Organize <b class="font-semibold text-ink">{{ recipe.name }}</b> in your recipe book.
      </p>

      <template v-if="book.collections.length">
        <div class="mt-5 flex items-baseline justify-between gap-2 px-1">
          <p id="collection-picker-label" class="text-xs font-medium text-ink-soft">
            Choose collections
          </p>
          <p class="text-[11px] text-muted">Tap to add or remove</p>
        </div>
        <ul
          data-testid="recipe-book-collection-picker"
          aria-labelledby="collection-picker-label"
          class="mt-2 max-h-64 space-y-2 overflow-y-auto p-0.5"
        >
          <li v-for="collection in book.collections" :key="collection.id">
            <button
              type="button"
              data-testid="recipe-book-collection-option"
              :data-collection-name="collection.name"
              :aria-pressed="includes(collection)"
              class="card pressable flex w-full items-center gap-3.5 rounded-[22px] bg-surface p-2.5 pr-4 text-left"
              @click="toggle(collection)"
            >
              <span
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[16px]"
                :class="includes(collection) ? 'bg-ink text-white' : 'bg-tile'"
                aria-hidden="true"
              >
                <AppIcon :name="includes(collection) ? 'check' : 'book'" class="h-5 w-5" />
              </span>
              <span class="min-w-0 flex-1">
                <span class="block text-[15px] font-semibold tracking-tight">
                  {{ collection.name }}
                </span>
                <span class="mt-0.5 block text-xs text-muted">
                  {{ countLabel(collection.recipeIds.length, 'recipe') }}
                </span>
              </span>
              <span v-if="includes(collection)" class="text-xs text-muted">Added</span>
            </button>
          </li>
        </ul>
        <p class="mt-3 rounded-[18px] bg-tile p-3 text-xs text-muted">
          The recipe will remain in All saved recipes, whatever collections it is in.
        </p>
      </template>
      <p v-else class="mt-4 rounded-[18px] bg-tile p-3 text-xs text-muted">
        You have no collections yet. Create one to organize your saved recipes.
      </p>

      <p v-if="error" role="alert" class="mt-3 px-1 text-xs font-semibold text-status-today">
        {{ error }}
      </p>

      <div class="mt-5 flex justify-end gap-2">
        <BaseButton
          variant="secondary"
          data-testid="recipe-book-picker-new-collection-button"
          @click="creating = true"
        >
          + New collection
        </BaseButton>
        <BaseButton data-testid="recipe-book-collection-picker-done-button" @click="save(close)">
          Done
        </BaseButton>
      </div>

      <CreateCollectionDialog
        v-if="creating"
        :hint="`${recipe.name} will be added to this collection.`"
        @close="creating = false"
        @created="onCreated"
      />
    </template>
  </BaseDialog>
</template>

<script setup>
import { ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import CreateCollectionDialog from '@/components/recipeBook/CreateCollectionDialog.vue'
import { useRecipeBookStore } from '@/stores/recipeBook'
import { countLabel } from '@/utils/recipeBook'

const props = defineProps({
  recipe: { type: Object, required: true },
})
const emit = defineEmits(['close', 'saved'])

const book = useRecipeBookStore()
const recipeId = String(props.recipe.id)
const error = ref('')
const creating = ref(false)

// Ids of the chosen collections; it starts with the ones that already have the recipe.
const chosen = ref(
  new Set(
    book.collections
      .filter((collection) => collection.recipeIds.includes(recipeId))
      .map((collection) => collection.id),
  ),
)

const includes = (collection) => chosen.value.has(collection.id)

// Tapping a chosen collection unchooses it; nothing changes in the Book until Done.
function toggle(collection) {
  if (includes(collection)) chosen.value.delete(collection.id)
  else chosen.value.add(collection.id)
}

// A collection created here is chosen for the recipe.
function onCreated(collection) {
  creating.value = false
  chosen.value.add(collection.id)
}

// Applies the changes and reports the collections the recipe joined or left.
function save(close) {
  const added = []
  const removed = []
  try {
    for (const collection of book.collections) {
      const wasIn = collection.recipeIds.includes(recipeId)
      if (includes(collection) && !wasIn) {
        book.addToCollection(collection.id, recipeId)
        added.push(collection)
      } else if (!includes(collection) && wasIn) {
        book.removeFromCollection(collection.id, recipeId)
        removed.push(collection)
      }
    }
  } catch (err) {
    error.value = err.message
    return
  }
  emit('saved', { added, removed })
  close()
}
</script>
