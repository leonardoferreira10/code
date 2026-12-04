<!--
  US-32: the timer of the current step, inside the step card.
  Running: dark, with Pause and ×. Paused: white, with Resume and ×. Done: red, with Again and ×.
-->
<template>
  <div
    data-testid="cook-mode-step-timer"
    :data-state="timer.state"
    role="timer"
    class="mt-5 flex flex-col gap-3 rounded-[22px] p-4"
    :class="STYLES[timer.state].card"
  >
    <div class="flex items-center gap-3">
      <div class="min-w-0 flex-1">
        <p class="flex items-center gap-1.5 text-xs" :class="STYLES[timer.state].caption">
          <span
            v-if="timer.state !== 'done'"
            class="h-1.5 w-1.5 rounded-full"
            :class="timer.state === 'running' ? 'bg-lime' : 'bg-muted'"
            aria-hidden="true"
          />
          {{ caption }}
        </p>
        <p
          data-testid="cook-mode-timer-remaining"
          class="text-[44px] leading-none font-semibold tracking-[-0.04em] tabular-nums"
        >
          {{ formatRemaining(remaining) }}
        </p>
      </div>

      <button
        v-if="timer.state === 'running'"
        type="button"
        data-testid="cook-mode-pause-timer-button"
        aria-label="Pause Timer"
        class="pressable flex h-11 w-11 items-center justify-center rounded-full bg-white/15"
        @click="$emit('pause')"
      >
        <AppIcon name="pause" class="h-4 w-4" stroke-width="0" fill="currentColor" />
      </button>
      <button
        v-else-if="timer.state === 'paused'"
        type="button"
        data-testid="cook-mode-resume-timer-button"
        aria-label="Resume Timer"
        class="pressable flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white"
        @click="$emit('resume')"
      >
        <AppIcon name="play" class="h-4 w-4" stroke-width="0" fill="currentColor" />
      </button>
      <button
        v-else
        type="button"
        data-testid="cook-mode-restart-timer-button"
        class="pressable flex h-11 items-center gap-1.5 rounded-full bg-white/70 px-4 text-sm font-medium"
        @click="$emit('restart')"
      >
        <AppIcon name="restart" class="h-4 w-4" stroke-width="2" /> Again
      </button>

      <button
        type="button"
        data-testid="cook-mode-stop-timer-button"
        aria-label="Stop Timer"
        class="pressable flex h-11 w-11 items-center justify-center rounded-full"
        :class="STYLES[timer.state].stop"
        @click="$emit('stop')"
      >
        <AppIcon name="close" class="h-4 w-4" stroke-width="2.2" />
      </button>
    </div>

    <div v-if="timer.state !== 'done'" class="h-1 rounded-full" :class="STYLES[timer.state].track">
      <div class="h-full rounded-full bg-lime" :style="{ width: `${progress}%` }" />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { formatRemaining } from '@/utils/cookTimers'

const props = defineProps({
  timer: { type: Object, required: true },
  remaining: { type: Number, required: true }, // milliseconds left
})
defineEmits(['pause', 'resume', 'stop', 'restart'])

const STYLES = {
  running: {
    card: 'bg-ink text-white',
    caption: 'text-white/70',
    stop: 'bg-white/15',
    track: 'bg-white/15',
  },
  paused: {
    card: 'bg-tile text-ink ring-1 ring-hairline',
    caption: 'text-muted',
    stop: 'bg-surface ring-1 ring-hairline',
    track: 'bg-hairline',
  },
  done: {
    card: 'bg-status-today-tint text-status-today-ink',
    caption: 'text-status-today-ink/80',
    stop: 'bg-white/70',
    track: '',
  },
}

const caption = computed(() => {
  if (props.timer.state === 'done') return "Time's up"
  const name = props.timer.state === 'paused' ? 'Paused' : 'Timer'
  return `${name} · ${props.timer.minutes} min`
})

// Share of the time still left, for the bar under the count.
const progress = computed(() => (props.remaining / (props.timer.minutes * 60_000)) * 100)
</script>
