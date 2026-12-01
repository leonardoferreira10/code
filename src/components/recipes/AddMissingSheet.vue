<!--
  US-19 / US-8: choose which missing ingredients of a recipe go to the shopping list,
  one by one or all at once. Ingredients already on the list are shown but cannot be chosen.
-->
<template>
  <BaseDialog
    title="Add to shopping list"
    :description="`Choose what you need for ${match.recipe.name}.`"
    data-testid="add-missing-dialog"
    @close="$emit('close')"
  >
    <template #default="{ close }">
      <div class="mt-4 flex min-h-9 items-center justify-between gap-3">
        <p class="text-xs text-muted">
          {{
            choosable.length
              ? `${selected.length} of ${choosable.length} selected`
              : 'Everything is already on your shopping list.'
          }}
        </p>
        <button
          v-if="choosable.length"
          type="button"
          data-testid="add-missing-select-all"
          class="pressable shrink-0 rounded-full bg-tile px-3.5 py-2 text-xs font-semibold text-ink hover:bg-hairline"
          @click="toggleAll"
        >
          {{ allSelected ? 'Deselect all' : 'Select all' }}
        </button>
      </div>

      <ul
        class="-mx-1 mt-3 flex max-h-[46dvh] flex-col gap-2 overflow-y-auto p-1"
        aria-label="Missing ingredients"
      >
        <li v-for="option in options" :key="option.key">
          <label
            class="card flex items-center gap-3 rounded-[20px] bg-surface p-2 pr-3.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ink"
            :class="option.onList ? 'opacity-60' : 'pressable cursor-pointer'"
            :data-testid="`add-missing-option-${option.name}`"
          >
            <input
              v-model="selected"
              type="checkbox"
              class="sr-only"
              :value="option.name"
              :disabled="option.onList"
            />
            <FoodIcon :name="option.name" size="sm" rounded="rounded-[14px]" />
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium">{{ option.name }}</span>
              <span v-if="option.measure && !option.onList" class="block text-xs text-muted">{{
                option.measure
              }}</span>
            </span>
            <span v-if="option.onList" class="shrink-0 text-xs font-medium text-muted"
              >On your list</span
            >
            <span
              v-else
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
              :class="
                selected.includes(option.name)
                  ? 'bg-ink text-white'
                  : 'ring-2 ring-hairline ring-inset'
              "
              aria-hidden="true"
            >
              <AppIcon
                v-if="selected.includes(option.name)"
                name="check"
                class="h-3.5 w-3.5"
                stroke-width="3"
              />
            </span>
          </label>
        </li>
      </ul>

      <div class="mt-5 grid grid-cols-2 gap-2">
        <BaseButton variant="secondary" data-testid="add-missing-cancel-button" @click="close()">
          Cancel
        </BaseButton>
        <BaseButton
          data-testid="add-missing-confirm-button"
          :disabled="!selected.length"
          @click="close(() => $emit('add', [...selected]))"
        >
          {{ selected.length ? `Add ${selected.length} to list` : 'Add to list' }}
        </BaseButton>
      </div>
    </template>
  </BaseDialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FoodIcon from '@/components/ui/FoodIcon.vue'
import { useShoppingListStore } from '@/stores/shoppingList'

const props = defineProps({
  match: { type: Object, required: true },
})
defineEmits(['close', 'add'])

const shoppingList = useShoppingListStore()

// A recipe can list the same ingredient twice ("Milk" and "milk"): it is shown once.
const options = computed(() => {
  const seen = new Set()
  return props.match.missing
    .filter((ingredient) => {
      const key = ingredient.name.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((ingredient) => ({
      key: ingredient.name.toLowerCase(),
      name: ingredient.name,
      measure: ingredient.measure,
      onList: shoppingList.items.some(
        (item) => item.name.toLowerCase() === ingredient.name.toLowerCase(),
      ),
    }))
})
const choosable = computed(() => options.value.filter((option) => !option.onList))

const selected = ref([])
const allSelected = computed(
  () => choosable.value.length > 0 && selected.value.length === choosable.value.length,
)
function toggleAll() {
  selected.value = allSelected.value ? [] : choosable.value.map((option) => option.name)
}
</script>
