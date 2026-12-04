<!--
  US-32: one chip per step timer, at the top of Cook Mode. Tapping a chip goes to its step.
  Colours: dark while running, lime on the current step, white when paused, red when done.
  With more than three timers the row scrolls sideways.
-->
<template>
  <ul v-if="timers.length" class="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
    <li v-for="timer in timers" :key="timer.step" class="shrink-0">
      <button
        type="button"
        data-testid="cook-mode-timer-chip"
        :data-step-number="timer.step + 1"
        :data-state="timer.state"
        :data-current="timer.step === currentStep"
        :aria-label="`${timer.label} timer, step ${timer.step + 1}`"
        class="pressable flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap"
        :class="chipClass(timer)"
        @click="$emit('select', timer.step)"
      >
        <AppIcon :name="timer.state === 'done' ? 'alert' : 'clock'" class="h-3.5 w-3.5" />
        <span>
          {{ timer.label }}
          <span class="font-semibold tabular-nums">{{ time(timer) }}</span>
        </span>
      </button>
    </li>
  </ul>
</template>

<script setup>
import AppIcon from '@/components/ui/AppIcon.vue'
import { formatRemaining } from '@/utils/cookTimers'

const props = defineProps({
  timers: { type: Array, required: true },
  currentStep: { type: Number, required: true },
  remaining: { type: Function, required: true },
})
defineEmits(['select'])

const time = (timer) =>
  timer.state === 'done' ? "Time's up" : formatRemaining(props.remaining(timer))

function chipClass(timer) {
  if (timer.state === 'done') return 'bg-status-today text-white'
  if (timer.step === props.currentStep) return 'bg-lime text-lime-ink'
  if (timer.state === 'paused') return 'card bg-surface text-ink'
  return 'bg-ink text-white'
}
</script>
