<!--
  Success toast in the app's lime palette (same look as the pantry toast). Clicks pass through
  it, except on the action button (e.g. Undo). The message is also read out through a live
  region that is always on the page.
-->
<template>
  <Teleport to="body">
    <p role="status" class="sr-only">{{ toast?.message }}</p>
    <div
      v-if="toast"
      :key="toast.id"
      :data-testid="testId"
      class="toast-in pointer-events-none fixed inset-x-4 bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.5rem)] z-[60] mx-auto flex min-h-[52px] max-w-md items-center gap-3 rounded-[22px] bg-lime p-3 pl-3.5 font-sans text-lime-ink shadow-[0_18px_40px_-16px_rgb(0_0_0/0.35)] md:bottom-6"
    >
      <span
        class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-lime-ink text-sm text-lime"
        aria-hidden="true"
        >✓</span
      >
      <p
        :data-testid="`${testId}-message`"
        class="line-clamp-2 min-w-0 flex-1 text-sm leading-snug font-semibold"
      >
        {{ toast.message }}
      </p>
      <button
        v-if="toast.action"
        type="button"
        :data-testid="`${testId}-action`"
        class="pressable pointer-events-auto rounded-full bg-lime-ink/10 px-3.5 py-2 text-xs font-semibold hover:bg-lime-ink/15"
        @click="$emit('action')"
      >
        {{ toast.action }}
      </button>
    </div>
  </Teleport>
</template>

<script setup>
defineProps({
  // { id, message, action? }: a new id plays the entrance again.
  toast: { type: Object, default: null },
  testId: { type: String, default: 'toast' },
})
defineEmits(['action'])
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
