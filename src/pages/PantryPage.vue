<template>
  <DashboardLayout>
    <div class="mt-4 md:mt-2">
      <p v-if="store.items.length" class="text-sm text-muted">
        {{ store.items.length }} {{ store.items.length === 1 ? 'item' : 'items' }} in stock
      </p>
      <div class="mt-1 flex flex-wrap items-end justify-between gap-4">
        <h1
          data-testid="pantry-title"
          class="text-[40px] leading-[1.02] font-semibold tracking-[-0.045em] md:text-5xl"
        >
          My <em class="font-medium text-ink-soft">Pantry</em>
        </h1>
        <BaseButton v-if="store.items.length" data-testid="add-item-button" @click="openItem()"
          >+ Add item</BaseButton
        >
      </div>
    </div>
    <p role="status" class="sr-only">{{ announcement }}</p>
    <section
      v-if="!store.items.length"
      class="flex min-h-[60vh] flex-col items-center justify-center text-center"
      data-testid="pantry-empty"
    >
      <span
        class="card flex h-20 w-20 items-center justify-center rounded-[28px] bg-surface text-ink"
      >
        <AppIcon name="pantry" class="h-9 w-9" stroke-width="1.5" />
      </span>
      <h2 class="mt-6 text-2xl font-semibold tracking-tight">Your pantry is empty</h2>
      <p class="mt-2 max-w-xs text-sm text-muted">
        Add your first item to start tracking quantities and expiration dates.
      </p>
      <BaseButton class="mt-7" data-testid="add-item-button" @click="openItem()"
        >+ Add item</BaseButton
      >
    </section>
    <template v-else>
      <section
        v-for="tray in alertTrays"
        :key="tray.title"
        class="mt-5 rounded-[30px] p-4"
        :class="
          tray.testId === 'expiring-tray'
            ? 'bg-status-soon-tint text-status-soon-ink'
            : 'bg-status-today-tint text-status-today-ink'
        "
        :aria-label="tray.title"
        :data-testid="tray.testId"
      >
        <div class="flex items-center justify-between gap-3">
          <h2 class="flex items-center gap-2.5 text-[17px] font-semibold tracking-tight">
            <span class="flex h-9 w-9 items-center justify-center rounded-full bg-white/60">
              <AppIcon
                :name="tray.testId === 'expiring-tray' ? 'clock' : 'alert'"
                class="h-4.5 w-4.5"
              />
            </span>
            {{ tray.title }}
          </h2>
          <span class="rounded-full bg-white/60 px-3 py-1 text-[13px] font-semibold">{{
            tray.items.length
          }}</span>
        </div>
        <!-- The 1 spacing of padding on every side keeps the ring of a selected chip from being clipped by the scroll. -->
        <div
          class="mt-2 -mr-4 -ml-1 flex gap-2 overflow-x-auto py-1 pr-4 pl-1 [scrollbar-width:none]"
        >
          <button
            v-for="item in tray.items"
            :key="item.id"
            type="button"
            class="pressable flex shrink-0 items-center gap-2.5 rounded-[18px] bg-white/70 py-1.5 pr-4 pl-1.5 text-left hover:bg-white"
            :class="isSelected(item) && 'ring-2 ring-ink'"
            :aria-label="`${selecting ? (isSelected(item) ? 'Deselect' : 'Select') : 'Edit'} ${item.name}`"
            :data-testid="`${tray.testId}-item-${item.name}`"
            @click="tapItem(item)"
          >
            <FoodIcon
              :name="item.name"
              :category="item.category"
              size="sm"
              rounded="rounded-xl"
              class="!bg-white"
            /><span
              ><span class="block text-[13.5px] font-semibold text-ink">{{ item.name }}</span
              ><span class="mt-0.5 block text-xs">{{
                days(item) < 0 ? label(item) : `Expires ${label(item).toLowerCase()}`
              }}</span></span
            >
          </button>
        </div>
      </section>
      <div
        class="-mr-5 my-5 flex gap-2 overflow-x-auto pr-5 pb-1 [scrollbar-width:none]"
        role="group"
        aria-label="Filter by category"
      >
        <button
          v-for="category in ['All', ...store.categories]"
          :key="category"
          type="button"
          :aria-pressed="selectedCategory === category"
          class="pressable h-10 shrink-0 rounded-full px-4 text-sm"
          :class="
            selectedCategory === category
              ? 'bg-ink font-medium text-white'
              : 'card bg-surface text-ink-soft hover:text-ink'
          "
          @click="selectedCategory = category"
        >
          {{ category }}
        </button>
      </div>
      <ul v-if="filteredItems.length" class="grid gap-2.5 md:grid-cols-2" aria-label="Pantry items">
        <li
          v-for="item in filteredItems"
          :key="item.id"
          data-testid="pantry-item-card"
          class="relative"
        >
          <!-- Revealed behind the card while it is swiped left. -->
          <div
            class="absolute inset-0 flex items-center justify-end gap-2 rounded-[26px] bg-status-today pr-6 text-sm font-semibold text-white transition-opacity duration-150"
            :class="gestures.offsets[item.id] ? 'opacity-100' : 'opacity-0'"
            aria-hidden="true"
          >
            <AppIcon name="trash" class="h-4.5 w-4.5" />Remove
          </div>
          <button
            type="button"
            class="card pressable relative flex w-full touch-pan-y items-center gap-3.5 rounded-[26px] bg-surface p-2 pr-4 text-left select-none [-webkit-touch-callout:none]"
            :class="isSelected(item) && 'ring-2 ring-ink'"
            :style="cardStyle(item)"
            :aria-label="
              selecting
                ? `${isSelected(item) ? 'Deselect' : 'Select'} ${item.name}`
                : `Edit ${item.name}, ${item.quantity} ${item.unit}, ${label(item)}`
            "
            :aria-pressed="selecting ? isSelected(item) : undefined"
            :data-testid="`pantry-item-${item.name}`"
            :data-highlighted="days(item) <= 1"
            @pointerdown="gestures.down($event, item)"
            @pointermove="gestures.move"
            @pointerup="gestures.up"
            @pointercancel="gestures.cancel"
            @pointerleave="gestures.cancel"
            @contextmenu="gestures.contextmenu"
            @click="gestures.click(() => tapItem(item))"
          >
            <FoodIcon :name="item.name" :category="item.category" rounded="rounded-[20px]" /><span
              class="min-w-0 flex-1"
              ><span
                class="block truncate text-base font-semibold tracking-tight"
                data-testid="pantry-item-name"
                >{{ item.name }}</span
              ><span class="mt-0.5 block truncate text-[13px] text-muted"
                ><span>{{ item.category }}</span
                ><span class="before:mx-1.5 before:content-['·']"
                  ><span :data-testid="`pantry-item-quantity-${item.name}`">{{
                    item.quantity
                  }}</span>
                  {{ item.unit === 'units' && item.quantity === 1 ? 'unit' : item.unit }}</span
                ></span
              ></span
            ><span
              class="flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-ink-soft before:h-1.5 before:w-1.5 before:rounded-full before:content-['']"
              :class="statusDot(item)"
              >{{ label(item) }}</span
            ><span v-if="!selecting" class="text-muted" aria-hidden="true">›</span
            ><span
              v-else
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
              :class="isSelected(item) ? 'bg-ink text-white' : 'ring-2 ring-hairline ring-inset'"
              aria-hidden="true"
              ><AppIcon v-if="isSelected(item)" name="check" class="h-3.5 w-3.5" stroke-width="3"
            /></span>
          </button>
        </li>
      </ul>
      <p
        v-else
        class="rounded-[26px] border border-dashed border-hairline p-10 text-center text-sm text-muted"
      >
        No items in {{ selectedCategory }} yet.
      </p>
      <p
        v-if="filteredItems.length && !selecting"
        class="mt-4 hidden text-center text-xs text-muted pointer-coarse:block"
      >
        Swipe left to remove · Hold to select several
      </p>
      <!-- Keeps the last cards above the selection bar. -->
      <div v-if="selecting" class="h-20" aria-hidden="true" />
    </template>
    <ItemDialog
      v-if="dialogOpen"
      :item="editingItem"
      @close="dialogOpen = false"
      @saved="itemSaved"
      @removed="itemsRemoved"
    />
    <!-- Selection mode (press and hold a card): remove several items at once. -->
    <div
      v-if="selecting"
      data-testid="pantry-selection-bar"
      class="toast-in glass fixed inset-x-4 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.5rem)] z-20 mx-auto flex max-w-md items-center gap-2 rounded-[28px] p-2 md:bottom-6"
    >
      <button
        type="button"
        aria-label="Cancel selection"
        data-testid="pantry-selection-cancel-button"
        class="card pressable flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface text-xl leading-none"
        @click="endSelection"
      >
        ×
      </button>
      <p class="min-w-0 flex-1 px-1 text-sm font-semibold" role="status">
        {{ selected.size }} selected
      </p>
      <BaseButton
        variant="danger"
        data-testid="pantry-selection-remove-button"
        @click="askRemove(selectedItems)"
        >Remove</BaseButton
      >
    </div>
    <!-- Confirms a removal started by a swipe or by the selection bar. -->
    <BaseDialog
      v-if="pendingRemoval"
      :title="removalTitle"
      :description="removalDescription"
      data-testid="remove-items-confirmation"
      @close="cancelRemoval"
    >
      <template #default="{ close }">
        <div class="mt-6 flex gap-3">
          <BaseButton
            variant="secondary"
            class="flex-1"
            data-testid="cancel-remove-items-button"
            @click="close()"
            >Cancel</BaseButton
          ><BaseButton
            variant="danger"
            class="flex-[2]"
            data-testid="confirm-remove-items-button"
            @click="confirmRemoval(close)"
            >Confirm</BaseButton
          >
        </div>
      </template>
    </BaseDialog>
    <!-- Success toast for add, edit and remove. Clicks pass through it, except on Undo. -->
    <div
      v-if="toast"
      :key="toast.id"
      data-testid="pantry-toast"
      class="toast-in pointer-events-none fixed inset-x-4 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.5rem)] z-20 mx-auto flex min-h-[52px] max-w-md items-center gap-3 rounded-[22px] bg-lime p-3 pl-3.5 text-lime-ink shadow-[0_18px_40px_-16px_rgb(0_0_0/0.35)] md:bottom-6"
    >
      <span
        class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lime-ink text-sm text-lime"
        aria-hidden="true"
        >✓</span
      >
      <p data-testid="pantry-toast-message" class="min-w-0 flex-1 truncate text-sm font-semibold">
        {{ toast.message }}
      </p>
      <button
        v-if="toast.removed"
        type="button"
        data-testid="pantry-undo-button"
        class="pressable pointer-events-auto rounded-full bg-lime-ink/10 px-3.5 py-2 text-xs font-semibold hover:bg-lime-ink/15"
        @click="undoRemove"
      >
        Undo
      </button>
    </div>
  </DashboardLayout>
</template>
<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FoodIcon from '@/components/ui/FoodIcon.vue'
import ItemDialog from '@/components/pantry/ItemDialog.vue'
import { useCardGestures } from '@/composables/useCardGestures'
import { usePantryStore } from '@/stores/pantry'
import { daysUntilExpiration, expirationLabel } from '@/utils/pantry'
const store = usePantryStore()
const selectedCategory = ref('All'),
  dialogOpen = ref(false),
  editingItem = ref(null),
  announcement = ref(''),
  today = ref(new Date())
const days = (item) => daysUntilExpiration(item.expirationDate, today.value)
const label = (item) => expirationLabel(item.expirationDate, today.value)
// Status dot next to the expiration label: red today or expired, amber tomorrow, green later.
const statusDot = (item) => {
  const left = days(item)
  if (left <= 0) return 'before:bg-status-today'
  if (left === 1) return 'before:bg-status-soon'
  return 'before:bg-status-ok'
}
const filteredItems = computed(() =>
  store.items.filter(
    (item) => selectedCategory.value === 'All' || item.category === selectedCategory.value,
  ),
)
const alertTrays = computed(() =>
  [
    {
      title: 'Expired items',
      testId: 'expired-tray',
      items: store.items.filter((item) => days(item) < 0),
    },
    {
      title: 'Expiring within 48 hours',
      testId: 'expiring-tray',
      items: store.items.filter((item) => days(item) >= 0 && days(item) <= 1),
    },
  ].filter((tray) => tray.items.length),
)
function openItem(item = null) {
  endSelection()
  editingItem.value = item
  dialogOpen.value = true
}

// Selection mode (press and hold a card): a tap selects cards instead of opening them.
const selecting = ref(false)
const selected = ref(new Set())
const isSelected = (item) => selected.value.has(item.id)
const selectedItems = computed(() => store.items.filter(isSelected))
function startSelection(item) {
  toast.value = null
  selecting.value = true
  selected.value = new Set([item.id])
}
function endSelection() {
  selecting.value = false
  selected.value = new Set()
}
function toggleSelected(item) {
  const next = new Set(selected.value)
  if (next.has(item.id)) next.delete(item.id)
  else next.add(item.id)
  selected.value = next
  if (!next.size) endSelection()
}
const tapItem = (item) => (selecting.value ? toggleSelected(item) : openItem(item))
const holdItem = (item) => (selecting.value ? toggleSelected(item) : startSelection(item))

// Swipe left (touch) asks to remove the card; press and hold starts the selection.
const gestures = reactive(
  useCardGestures({
    onSwipe: (item) => askRemove([item]),
    onHold: holdItem,
    canSwipe: () => !selecting.value,
  }),
)
const cardStyle = (item) =>
  gestures.offsets[item.id]
    ? {
        transform: `translateX(${gestures.offsets[item.id]}px)`,
        transition: gestures.swipingId === item.id ? 'none' : undefined,
      }
    : undefined

// Removal started by a swipe or by the selection bar, confirmed in a dialog.
const pendingRemoval = ref(null) // items waiting for the confirmation
const nameList = (names) =>
  names.length <= 3
    ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
    : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`
const removalTitle = computed(() => {
  const items = pendingRemoval.value ?? []
  return items.length === 1 ? `Remove ${items[0].name}?` : `Remove ${items.length} items?`
})
const removalDescription = computed(() => {
  const items = pendingRemoval.value ?? []
  return items.length === 1
    ? 'It will no longer appear in your pantry or expiry alerts.'
    : `${nameList(items.map((item) => item.name))} will no longer appear in your pantry or expiry alerts.`
})
function askRemove(items) {
  pendingRemoval.value = items
}
function cancelRemoval() {
  for (const item of pendingRemoval.value ?? []) gestures.reset(item.id)
  pendingRemoval.value = null
}
function confirmRemoval(close) {
  const removed = store.removeItems(pendingRemoval.value.map((item) => item.id))
  close(() => {
    for (const { item } of removed) gestures.reset(item.id)
    pendingRemoval.value = null
    endSelection()
    itemsRemoved(removed)
  })
}
function onKeydown(event) {
  if (event.key === 'Escape' && selecting.value) endSelection()
}
// toast: { id, message, removed } where "removed" (only after a removal) enables Undo.
const toast = ref(null)
let toastTimer
let toastId = 0
function showToast(message, removed = null) {
  toast.value = { id: ++toastId, message, removed }
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (toast.value = null), removed ? 6000 : 3500)
}
function itemSaved(item) {
  const message = `${item.name} ${editingItem.value ? 'updated' : 'added to pantry'}`
  announcement.value = `${message}.`
  showToast(message)
  selectedCategory.value = 'All'
  dialogOpen.value = false
}
function itemsRemoved(removed) {
  dialogOpen.value = false
  const message =
    removed.length === 1 ? `${removed[0].item.name} removed` : `${removed.length} items removed`
  announcement.value = `${message} from pantry.`
  showToast(message, removed)
}
function undoRemove() {
  store.restoreItems(toast.value.removed)
  announcement.value = 'Removal undone.'
  toast.value = null
  window.clearTimeout(toastTimer)
}
let timer
function refreshDate() {
  today.value = new Date()
}
onMounted(() => {
  timer = window.setInterval(refreshDate, 60000)
  window.addEventListener('focus', refreshDate)
  window.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  window.clearInterval(timer)
  window.clearTimeout(toastTimer)
  window.removeEventListener('focus', refreshDate)
  window.removeEventListener('keydown', onKeydown)
})
</script>
<style scoped>
.toast-in {
  animation: toast-in 0.32s cubic-bezier(0.32, 0.72, 0, 1);
}
@keyframes toast-in {
  from {
    transform: translateY(16px);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .toast-in {
    animation: none;
  }
}
</style>
