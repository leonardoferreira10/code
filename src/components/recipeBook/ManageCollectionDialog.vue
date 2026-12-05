<!--
  US-8: manages a collection of the Recipe Book (opened with Manage next to its name):
  renames it with the same rules used to create one, or deletes it after a confirmation.
  Deleting only removes the collection; its recipes stay in All saved recipes.
-->
<template>
  <BaseDialog
    v-if="confirmingDelete"
    title="Delete collection?"
    :description="collection.name"
    data-testid="recipe-book-collection-delete-dialog"
    @close="confirmingDelete = false"
  >
    <template #default="{ close: keepCollection }">
      <p class="mt-5 rounded-[18px] bg-surface px-4 py-3.5 text-sm text-ink-soft">
        <strong class="font-semibold text-ink">{{ collection.name }}</strong> will be deleted.
        {{ recipesStayMessage }}
      </p>
      <div class="mt-5 flex gap-3">
        <BaseButton
          variant="secondary"
          class="flex-1"
          data-testid="recipe-book-collection-delete-cancel-button"
          @click="keepCollection()"
        >
          Keep it
        </BaseButton>
        <BaseButton
          variant="danger"
          class="flex-1"
          data-testid="recipe-book-collection-delete-confirm-button"
          @click="remove"
        >
          Delete
        </BaseButton>
      </div>
    </template>
  </BaseDialog>

  <BaseDialog
    v-else
    title="Manage collection"
    :description="collection.name"
    data-testid="recipe-book-manage-collection-dialog"
    @close="$emit('close')"
  >
    <template #default="{ close }">
      <form class="mt-5" novalidate @submit.prevent="save">
        <label for="collection-rename" class="block px-1 text-xs font-medium text-ink-soft">
          Collection name
        </label>
        <input
          id="collection-rename"
          v-model="name"
          data-testid="recipe-book-collection-rename-input"
          type="text"
          autocomplete="off"
          autofocus
          :maxlength="COLLECTION_NAME_MAX_LENGTH"
          :aria-invalid="Boolean(error)"
          aria-describedby="collection-rename-hint"
          class="mt-1.5 h-12 w-full rounded-2xl bg-surface px-3.5 text-ink ring-1 outline-none placeholder:text-muted focus:ring-2 focus:ring-ink"
          :class="error ? 'ring-status-today' : 'ring-hairline'"
        />
        <p
          id="collection-rename-hint"
          class="mt-1.5 px-1 text-xs"
          :class="error ? 'font-semibold text-status-today' : 'text-muted'"
          :role="error ? 'alert' : undefined"
        >
          {{ error || `${recipeCount} in this collection` }}
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <BaseButton variant="secondary" @click="close()">Cancel</BaseButton>
          <BaseButton type="submit" data-testid="recipe-book-collection-save-button">
            Save changes
          </BaseButton>
        </div>
      </form>

      <div class="mt-5 border-t border-hairline pt-4">
        <button
          type="button"
          data-testid="recipe-book-collection-delete-button"
          class="pressable flex w-full items-center justify-center gap-2 rounded-full bg-surface py-3 text-sm font-medium text-status-today ring-1 ring-hairline hover:bg-status-today/8"
          @click="confirmingDelete = true"
        >
          <AppIcon name="trash" class="h-4 w-4" />
          Delete collection
        </button>
        <p class="mt-2 px-1 text-center text-xs text-muted">
          The recipes stay in All saved recipes.
        </p>
      </div>
    </template>
  </BaseDialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import { useRecipeBookStore } from '@/stores/recipeBook'
import { COLLECTION_NAME_MAX_LENGTH, countLabel } from '@/utils/recipeBook'

const props = defineProps({
  collection: { type: Object, required: true },
})
const emit = defineEmits(['close', 'renamed', 'deleted'])

const book = useRecipeBookStore()
const name = ref(props.collection.name)
const error = ref('')
const confirmingDelete = ref(false)

const recipeCount = computed(() => countLabel(props.collection.recipeIds.length, 'recipe'))
const recipesStayMessage = computed(() => {
  const count = props.collection.recipeIds.length
  if (count === 0) return 'It has no recipes.'
  return count === 1
    ? 'Its recipe stays saved in All saved recipes.'
    : `Its ${count} recipes stay saved in All saved recipes.`
})

function save() {
  try {
    emit('renamed', book.renameCollection(props.collection.id, name.value))
  } catch (err) {
    error.value = err.message
  }
}

function remove() {
  emit('deleted', book.deleteCollection(props.collection.id))
}
</script>
