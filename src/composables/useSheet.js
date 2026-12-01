import { computed, ref } from 'vue'

// Bottom sheet behaviour shared by the dialogs: slides in when opened, slides out when closed
// and, on phones, can be dragged down by its handle (or header) to close it.
// Used with <Transition name="sheet"> (see the "Sheets" styles in css/index.css).
const DISMISS_DISTANCE = 120 // px dragged down that closes the sheet
const DISMISS_SPEED = 0.6 // px per ms: a quick flick down also closes it
const PHONE = '(width < 40rem)' // same breakpoint as Tailwind's sm

export function useSheet(onClose) {
  const open = ref(true)
  const dragY = ref(0)
  const dragging = ref(false)
  let afterClose = onClose
  let start = null

  const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 0
    : { enter: 320, leave: 220 }

  // Starts the closing animation; "then" runs once the sheet is gone (by default onClose).
  function close(then = onClose) {
    afterClose = then
    open.value = false
  }

  function dragStart(event) {
    if (!event.isPrimary || event.button > 0 || !window.matchMedia(PHONE).matches) return
    if (event.target.closest('button, input, select, textarea, a')) return
    start = { y: event.clientY, time: event.timeStamp }
    dragging.value = true
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function dragMove(event) {
    if (start) dragY.value = Math.max(0, event.clientY - start.y)
  }
  function dragEnd(event) {
    if (!start) return
    const speed = dragY.value / Math.max(1, event.timeStamp - start.time)
    start = null
    dragging.value = false
    if (dragY.value > DISMISS_DISTANCE || (dragY.value > 20 && speed > DISMISS_SPEED)) close()
    else dragY.value = 0
  }

  // The sheet follows the finger while dragging and springs back when let go too early.
  const panelStyle = computed(() => ({
    transform: dragY.value ? `translateY(${dragY.value}px)` : undefined,
    transition: dragging.value ? 'none' : undefined,
  }))

  return {
    open,
    close,
    duration,
    afterLeave: () => afterClose(),
    panelStyle,
    dragHandlers: {
      pointerdown: dragStart,
      pointermove: dragMove,
      pointerup: dragEnd,
      pointercancel: dragEnd,
    },
  }
}
