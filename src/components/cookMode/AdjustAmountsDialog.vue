<!--
  US-40 "Adjust amounts": opened from the end of Cook Mode to change what each ingredient used,
  in the unit of its pantry item. Estimated amounts start in lime, like the prefilled fields of
  Move to pantry, and nothing can take more than the pantry had before cooking.
-->
<template>
  <BaseDialog
    title="Adjust amounts"
    description="Change what you used and the pantry is updated again. Amounts are in the unit of each pantry item."
    data-testid="meal-completion-confirmation-dialog"
    @close="$emit('close')"
  >
    <template #default="{ close }">
      <ul class="mt-5 grid gap-2">
        <li
          v-for="(row, index) in rows"
          :key="row.key"
          class="card rounded-[20px] bg-surface p-2 pr-2.5 text-sm"
        >
          <div class="flex items-center gap-3">
            <FoodIcon :name="row.name" size="sm" rounded="rounded-[14px]" />
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium">{{ row.name }}</span>
              <span class="block truncate text-xs text-muted"
                >Recipe: {{ row.measure || 'no amount'
                }}<template v-if="row.estimated"> · ≈ estimate</template></span
              >
              <span class="block truncate text-xs text-muted"
                >{{ row.stockLabel }} before cooking</span
              >
            </span>
            <label class="relative block w-[124px] shrink-0">
              <span class="sr-only">Amount of {{ row.name }} used</span>
              <input
                v-model="row.value"
                type="number"
                inputmode="decimal"
                min="0"
                step="any"
                placeholder="0"
                data-testid="meal-completion-consumed-quantity-input"
                :data-ingredient-name="row.name"
                class="field"
                :class="{ prefilled: row.estimated && !row.touched }"
                :aria-invalid="Boolean(row.error)"
                :aria-describedby="row.error ? `adjust-amount-${index}-error` : undefined"
                @focus="$event.target.select()"
                @input="((row.error = ''), (row.touched = true))"
              />
              <span
                class="pointer-events-none absolute inset-y-0 right-1.5 flex w-9 items-center text-xs text-muted"
                >{{ row.unit === 'units' ? 'Units' : row.unit }}</span
              >
            </label>
          </div>
          <p
            v-if="row.error"
            :id="`adjust-amount-${index}-error`"
            data-testid="meal-completion-adjust-error"
            class="mt-1.5 pl-[52px] text-xs font-medium text-status-today"
          >
            {{ row.error }}
          </p>
        </li>
      </ul>
      <div class="mt-5 flex gap-2">
        <BaseButton variant="secondary" class="flex-1" @click="close()">Cancel</BaseButton>
        <BaseButton
          class="flex-1"
          data-testid="meal-completion-confirm-button"
          @click="confirm(close)"
        >
          ✓ Confirm
        </BaseButton>
      </div>
    </template>
  </BaseDialog>
</template>

<script setup>
import { reactive } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'
import FoodIcon from '@/components/ui/FoodIcon.vue'
import { formatQuantity } from '@/utils/mealCompletion'

const props = defineProps({
  // Plan shown at the end of Cook Mode: { consumed, skipped }, each entry with its pantry item id.
  summary: { type: Object, required: true },
})
const emit = defineEmits(['close', 'confirm'])

const row = (entry, key, value, estimated) => ({
  key,
  id: entry.id,
  name: entry.name,
  measure: entry.measure,
  unit: entry.unit,
  before: entry.before,
  value,
  original: Number(value) || 0,
  estimated,
  typical: entry.typical ?? null,
  stockLabel: formatQuantity(entry.before, entry.unit),
  touched: false,
  error: '',
})

// What was taken (prefilled), then the ingredients the app could not weigh (empty).
const rows = reactive([
  ...props.summary.consumed.map((entry, index) =>
    row(entry, `consumed-${index}`, entry.removed, entry.approximate),
  ),
  ...props.summary.skipped
    .filter((entry) => entry.id)
    .map((entry, index) => row(entry, `skipped-${index}`, '', false)),
])

function confirm(close) {
  let valid = true
  for (const entry of rows) {
    const value = entry.value === '' || entry.value === null ? 0 : Number(entry.value)
    if (!Number.isFinite(value) || value < 0) entry.error = 'Type 0 or more.'
    else if (value > entry.before) entry.error = `You only had ${entry.stockLabel}.`
    else continue
    valid = false
  }
  if (!valid) return
  const amounts = rows.map((entry) => {
    const value = Number(entry.value) || 0
    return { ...entry, value, changed: value !== entry.original }
  })
  close(() => emit('confirm', amounts))
}
</script>

<style scoped>
@reference "../../css/index.css";
/* Same field as Move to pantry, with room on the right for the unit. */
.field {
  @apply h-12 w-full rounded-2xl bg-tile pr-12 pl-3.5 text-right font-semibold text-ink ring-1 ring-transparent outline-none focus:bg-surface focus:ring-2 focus:ring-ink;
  appearance: textfield;
}
.field::-webkit-inner-spin-button,
.field::-webkit-outer-spin-button {
  appearance: none;
  margin: 0;
}
.field.prefilled {
  @apply bg-lime/45;
}
.field[aria-invalid='true'] {
  @apply ring-status-today;
}
</style>
