import { computed, onBeforeUnmount, ref } from 'vue'
import { remainingMs, sortTimers } from '@/utils/cookTimers'

const TICK_MS = 250
const VIBRATION = [300, 150, 300]

// US-32: one timer per cooking step, all counting at the same time.
// A timer is { step, minutes, label, state, endsAt, remainingMs, finishedAt },
// where `step` is the position of the step (from 0) and `state` is running, paused or done.
export function useCookTimers({ clock = () => Date.now(), vibrate = defaultVibrate } = {}) {
  const timers = ref([])
  const now = ref(clock())

  const sorted = computed(() => sortTimers(timers.value, now.value))
  const runningCount = computed(() => timers.value.filter((t) => t.state === 'running').length)

  const find = (step) => timers.value.find((timer) => timer.step === step)
  const remaining = (timer) => remainingMs(timer, now.value)

  function start(step, minutes, label) {
    stop(step)
    timers.value.push({
      step,
      minutes,
      label,
      state: 'running',
      endsAt: clock() + minutes * 60_000,
      remainingMs: 0,
      finishedAt: null,
    })
  }

  function pause(step) {
    const timer = find(step)
    if (timer?.state !== 'running') return
    timer.remainingMs = remainingMs(timer, clock())
    timer.state = 'paused'
  }

  function resume(step) {
    const timer = find(step)
    if (timer?.state !== 'paused') return
    timer.endsAt = clock() + timer.remainingMs
    timer.state = 'running'
  }

  function stop(step) {
    timers.value = timers.value.filter((timer) => timer.step !== step)
  }

  function restart(step) {
    const timer = find(step)
    if (timer) start(step, timer.minutes, timer.label)
  }

  function stopAll() {
    timers.value = []
  }

  // Marks the running timers that reached zero as done and vibrates the phone.
  function tick() {
    now.value = clock()
    for (const timer of timers.value) {
      if (timer.state === 'running' && timer.endsAt <= now.value) {
        timer.state = 'done'
        timer.finishedAt = timer.endsAt
        vibrate(VIBRATION)
      }
    }
  }

  const interval = setInterval(tick, TICK_MS)
  onBeforeUnmount(() => clearInterval(interval))

  return {
    timers: sorted,
    runningCount,
    find,
    remaining,
    start,
    pause,
    resume,
    stop,
    restart,
    stopAll,
    tick,
  }
}

function defaultVibrate(pattern) {
  if (typeof navigator !== 'undefined') navigator.vibrate?.(pattern)
}
