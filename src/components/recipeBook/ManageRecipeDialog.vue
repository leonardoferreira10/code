<!--
  US-8: manages a saved recipe from the Recipe Book (opened with the gear in its details):
  its collections, with the same toggles used when saving, and removing it from the Book.
-->
<template>
  <BaseDialog
    title="Manage recipe"
    :description="recipe.name"
    data-testid="recipe-manage-dialog"
    @close="$emit('close')"
  >
    <SaveToCollectionPicker :recipe="recipe" class="mt-5" />

    <div class="mt-5 border-t border-hairline pt-4">
      <BaseButton
        variant="danger"
        class="w-full"
        data-testid="recipe-manage-remove-button"
        @click="remove"
      >
        Remove from Recipe Book
      </BaseButton>
      <p class="mt-2 px-1 text-center text-xs text-muted">
        It also leaves every collection it belongs to.
      </p>
    </div>
  </BaseDialog>
</template>

<script setup>
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import SaveToCollectionPicker from '@/components/recipeBook/SaveToCollectionPicker.vue'
import { useRecipeBookStore } from '@/stores/recipeBook'

const props = defineProps({
  recipe: { type: Object, required: true },
})
const emit = defineEmits(['close', 'removed'])

const book = useRecipeBookStore()

function remove() {
  book.removeRecipe(props.recipe.id)
  emit('removed', props.recipe)
}
</script>
