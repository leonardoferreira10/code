<template>
  <Teleport to="body">
    <Transition name="sheet" appear :duration="duration" @after-leave="afterLeave">
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px] sm:items-center sm:p-6"
        @click.self="close()"
      >
        <section
          ref="dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="item-dialog-title"
          data-testid="item-dialog"
          tabindex="-1"
          class="sheet-panel max-h-[94dvh] w-full overflow-y-auto rounded-t-[32px] bg-canvas px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] font-sans text-ink shadow-2xl outline-none sm:max-w-lg sm:rounded-[32px] sm:p-7"
          :style="panelStyle"
          @keydown="onKeydown"
        >
          <div
            class="-mx-5 -mt-3 flex touch-none justify-center pt-3 pb-4 sm:hidden"
            aria-hidden="true"
            v-on="dragHandlers"
          >
            <span class="block h-1.5 w-10 rounded-full bg-ink/15" />
          </div>
          <BarcodeScanner
            v-if="view === 'scanner'"
            @found="fillFromBarcode"
            @manual="changeView('form')"
            @close="changeView('form')"
          />
          <template v-else>
            <div class="mb-5 flex touch-none items-center justify-between" v-on="dragHandlers">
              <h2
                id="item-dialog-title"
                class="text-[28px] leading-[1.05] font-semibold tracking-[-0.04em]"
              >
                {{ item ? 'Edit item' : 'Add item' }}
              </h2>
              <button
                type="button"
                aria-label="Close item form"
                data-testid="close-item-dialog-button"
                class="card pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-xl leading-none"
                @click="close()"
              >
                ×
              </button>
            </div>
            <template v-if="!item">
              <button
                type="button"
                data-testid="scan-barcode-button"
                class="card pressable flex w-full items-center gap-3.5 rounded-[24px] bg-surface p-2.5 pr-4 text-left"
                @click="changeView('scanner')"
              >
                <span
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-[18px] bg-ink text-lime"
                  aria-hidden="true"
                  ><AppIcon name="barcode" class="h-5.5 w-5.5"
                /></span>
                <span class="min-w-0 flex-1">
                  <span class="block text-[15px] font-semibold tracking-tight">Scan barcode</span>
                  <span class="mt-0.5 block text-xs text-muted"
                    >Auto-fill item details using your camera</span
                  >
                </span>
                <span class="text-muted" aria-hidden="true">›</span>
              </button>
              <p
                class="my-5 flex items-center gap-3 text-[11px] tracking-wide text-muted uppercase before:h-px before:flex-1 before:bg-hairline after:h-px after:flex-1 after:bg-hairline"
              >
                or enter item details
              </p>
              <p
                v-if="autoFilled"
                data-testid="barcode-autofill-badge"
                class="mb-4 inline-block rounded-full bg-lime px-3 py-1.5 text-xs font-medium text-lime-ink"
              >
                ✓ Details auto-filled from barcode
              </p>
            </template>
            <form
              novalidate
              data-testid="pantry-item-form"
              class="grid grid-cols-2 gap-4"
              @submit.prevent="save"
            >
              <div
                v-for="field in fields"
                :key="field.key"
                :class="['quantity', 'unit'].includes(field.key) ? 'min-w-0' : 'col-span-2'"
              >
                <label
                  :for="`item-${field.key}`"
                  class="mb-1.5 block px-1 text-xs font-medium text-muted"
                  >{{ field.label }}</label
                >
                <select
                  v-if="field.options"
                  :id="`item-${field.key}`"
                  :data-testid="field.testId"
                  v-model="draft[field.key]"
                  class="field"
                  :aria-invalid="Boolean(errors[field.key])"
                  :aria-describedby="errors[field.key] ? `error-${field.key}` : undefined"
                  @change="field.key === 'category' && categoryChanged()"
                >
                  <option value="" disabled>
                    {{ field.key === 'category' ? 'Select a category' : 'Select' }}
                  </option>
                  <option v-for="option in field.options" :key="option" :value="option">
                    {{ UNIT_LABELS[option] ?? option }}
                  </option>
                  <option v-if="field.key === 'category'" :value="CREATE_CATEGORY">
                    + Create new category
                  </option>
                </select>
                <input
                  v-else
                  :id="`item-${field.key}`"
                  :data-testid="field.testId"
                  v-model="draft[field.key]"
                  :type="field.type || 'text'"
                  :step="field.key === 'quantity' ? 'any' : undefined"
                  :min="field.key === 'quantity' ? 0 : undefined"
                  :placeholder="field.placeholder"
                  class="field"
                  :aria-invalid="Boolean(errors[field.key])"
                  :aria-describedby="errors[field.key] ? `error-${field.key}` : undefined"
                />
                <p
                  v-if="errors[field.key]"
                  :id="`error-${field.key}`"
                  class="mt-1.5 px-1 text-xs text-status-today"
                >
                  {{ errors[field.key] }}
                </p>
                <div
                  v-if="field.key === 'category' && creatingCategory"
                  class="card mt-3 rounded-[22px] bg-surface p-3.5"
                >
                  <label for="new-category" class="mb-2 block px-1 text-sm font-medium"
                    >Create new category</label
                  >
                  <div class="flex gap-2">
                    <input
                      id="new-category"
                      data-testid="new-category-input"
                      v-model="newCategory"
                      class="field min-w-0 flex-1 !bg-tile !ring-transparent focus:!ring-ink"
                      placeholder="e.g. Sauces"
                      :aria-invalid="Boolean(categoryError)"
                      @keydown.enter.prevent="addCategory"
                    /><BaseButton data-testid="add-category-button" @click="addCategory"
                      >Add</BaseButton
                    >
                  </div>
                  <p
                    v-if="categoryError"
                    role="alert"
                    class="mt-1.5 px-1 text-xs text-status-today"
                  >
                    {{ categoryError }}
                  </p>
                  <p class="mt-2 px-1 text-xs text-muted">
                    New categories are saved for future items.
                  </p>
                </div>
              </div>
              <p v-if="saveError" role="alert" class="col-span-2 px-1 text-sm text-status-today">
                {{ saveError }}
              </p>
              <div class="col-span-2 flex gap-3 pt-3">
                <BaseButton
                  variant="secondary"
                  class="flex-1"
                  data-testid="cancel-button"
                  @click="close()"
                  >Cancel</BaseButton
                ><BaseButton
                  type="submit"
                  class="flex-[2]"
                  :data-testid="item ? 'save-changes-button' : 'save-item-button'"
                  >{{ item ? 'Save changes' : 'Save item' }}</BaseButton
                >
              </div>
              <button
                v-if="item"
                type="button"
                data-testid="remove-item-button"
                class="pressable col-span-2 rounded-full py-2.5 text-sm font-medium text-status-today hover:bg-status-today/8"
                @click="confirmingRemove = true"
              >
                Remove from pantry
              </button>
            </form>
          </template>
        </section>
      </div>
    </Transition>
    <!-- Confirms the removal with the app's own dialog (bottom sheet on mobile, card on desktop). -->
    <BaseDialog
      v-if="confirmingRemove"
      :title="`Remove ${item.name}?`"
      description="It will no longer appear in your pantry or expiry alerts."
      data-testid="remove-item-confirmation"
      @close="confirmingRemove = false"
    >
      <template #default="{ close: closeConfirmation }">
        <div class="mt-6 flex gap-3">
          <BaseButton
            variant="secondary"
            class="flex-1"
            data-testid="cancel-remove-item-button"
            @click="closeConfirmation()"
            >Cancel</BaseButton
          ><BaseButton
            variant="danger"
            class="flex-[2]"
            data-testid="confirm-remove-item-button"
            @click="remove(closeConfirmation)"
            >Confirm</BaseButton
          >
        </div>
      </template>
    </BaseDialog>
  </Teleport>
</template>
<script setup>
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
} from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
// Loaded only when "Scan barcode" is opened (the barcode library is large).
const BarcodeScanner = defineAsyncComponent(() => import('@/components/pantry/BarcodeScanner.vue'))
import { useSheet } from '@/composables/useSheet'
import { usePantryStore } from '@/stores/pantry'
import { trapDialogTab } from '@/utils/dialogFocus'
import { PANTRY_UNITS, UNIT_LABELS, validateItem } from '@/utils/pantry'
const props = defineProps({ item: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved', 'removed'])
const { open, close, duration, afterLeave, panelStyle, dragHandlers } = useSheet(() =>
  emit('close'),
)
const store = usePantryStore()
const CREATE_CATEGORY = '__smartpantry_create_category__'
const draft = reactive({
  name: '',
  category: '',
  quantity: '',
  unit: '',
  expirationDate: '',
  ...props.item,
})
const fields = computed(() => [
  { key: 'name', label: 'Item name', testId: 'item-name-input', placeholder: 'e.g. Pesto sauce' },
  { key: 'category', label: 'Category', testId: 'category-select', options: store.categories },
  {
    key: 'quantity',
    label: 'Quantity',
    testId: 'quantity-input',
    type: 'number',
    placeholder: '0',
  },
  { key: 'unit', label: 'Unit', testId: 'unit-select', options: PANTRY_UNITS },
  {
    key: 'expirationDate',
    label: 'Expiration date',
    testId: 'expiration-date-input',
    type: 'date',
  },
])
const errors = ref({})
const dialog = ref(null)
const creatingCategory = ref(false)
const newCategory = ref('')
const categoryError = ref('')
const saveError = ref('')
const view = ref('form') // 'form' | 'scanner'
const autoFilled = ref(false)
let previousFocus, previousOverflow

// US-08: fill the form with the product found by barcode; the user can still change everything.
function fillFromBarcode(product) {
  draft.name = product.name
  if (product.quantity) draft.quantity = product.quantity
  if (product.unit) draft.unit = product.unit
  autoFilled.value = true
  errors.value = {}
  changeView('form')
}
function changeView(nextView) {
  view.value = nextView
  dialog.value?.focus()
}
function categoryChanged() {
  creatingCategory.value = draft.category === CREATE_CATEGORY
  if (creatingCategory.value) {
    draft.category = ''
  }
}
function addCategory() {
  try {
    draft.category = store.addCategory(newCategory.value)
    creatingCategory.value = false
    categoryError.value = ''
    errors.value.category = ''
  } catch (error) {
    categoryError.value = error.message
  }
}
async function save() {
  saveError.value = ''
  errors.value = validateItem(draft, store.categories)
  if (Object.keys(errors.value).length) {
    saveError.value = 'Please check the highlighted fields.'
    await nextTick()
    dialog.value?.querySelector('[aria-invalid="true"]')?.scrollIntoView?.({ block: 'nearest' })
    return
  }
  try {
    const saved = store.saveItem(draft, props.item?.id)
    close(() => emit('saved', saved))
  } catch (error) {
    saveError.value = error.message
  }
}
const confirmingRemove = ref(false)
// The item is removed at once; both sheets slide away and then the page shows the Undo toast.
function remove(closeConfirmation) {
  const removed = store.removeItems([props.item.id])
  closeConfirmation()
  close(() => emit('removed', removed))
}
function onKeydown(event) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    close()
  }
  trapDialogTab(event, dialog.value)
}
onMounted(() => {
  previousFocus = document.activeElement
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  dialog.value.focus()
})
onBeforeUnmount(() => {
  document.body.style.overflow = previousOverflow
  previousFocus?.focus()
})
</script>
<style scoped>
@reference "../../css/index.css";
.field {
  @apply h-12 w-full rounded-2xl bg-surface px-3.5 text-ink ring-1 ring-hairline outline-none placeholder:text-muted focus:ring-2 focus:ring-ink;
}
.field[aria-invalid='true'] {
  @apply ring-status-today;
}
</style>
