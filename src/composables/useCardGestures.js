import { ref } from 'vue'

// Touch gestures on list cards: swipe left (touch only) and press and hold (touch or mouse).
// A normal tap or click still works as before, so the click-based tests are not affected.
const HOLD_MS = 500 // press and hold time that starts the selection
const MOVE_TOLERANCE = 8 // px a finger can move before the gesture counts as a drag
export const SWIPE_THRESHOLD = 96 // px swiped left that asks to remove the item

export function useCardGestures({ onSwipe, onHold, canSwipe = () => true }) {
  const offsets = ref({}) // item id -> px swiped left (negative)
  const swipingId = ref(null) // card that follows the finger right now (no transition)
  let gesture = null
  let suppressClick = false
  let lastWasTouch = false

  function down(event, item) {
    if (!event.isPrimary || event.button > 0) return
    suppressClick = false
    lastWasTouch = event.pointerType !== 'mouse'
    gesture = { item, x: event.clientX, y: event.clientY, mode: null }
    gesture.timer = window.setTimeout(() => {
      if (gesture?.mode !== null) return
      gesture.mode = 'hold'
      suppressClick = true
      navigator.vibrate?.(10)
      onHold(item)
    }, HOLD_MS)
  }

  function move(event) {
    if (!gesture) return
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (gesture.mode === null && Math.hypot(dx, dy) > MOVE_TOLERANCE) {
      window.clearTimeout(gesture.timer)
      const horizontal = Math.abs(dx) > Math.abs(dy) && dx < 0
      gesture.mode = lastWasTouch && horizontal && canSwipe() ? 'swipe' : 'scroll'
      if (gesture.mode === 'swipe') swipingId.value = gesture.item.id
    }
    if (gesture.mode === 'swipe') {
      // Past the threshold the card slows down, so it feels like it "locks" in place.
      const offset = dx > -SWIPE_THRESHOLD ? dx : -SWIPE_THRESHOLD + (dx + SWIPE_THRESHOLD) * 0.35
      offsets.value[gesture.item.id] = Math.min(0, offset)
    }
  }

  function up() {
    if (!gesture) return
    window.clearTimeout(gesture.timer)
    const { item, mode } = gesture
    gesture = null
    swipingId.value = null
    if (mode !== 'swipe') return
    suppressClick = true
    if ((offsets.value[item.id] ?? 0) <= -SWIPE_THRESHOLD) {
      offsets.value[item.id] = -SWIPE_THRESHOLD // stays open while the removal is confirmed
      navigator.vibrate?.(10)
      onSwipe(item)
    } else reset(item.id)
  }

  // Scrolling (pointercancel) or leaving the card with the mouse stops the gesture.
  function cancel() {
    if (!gesture) return
    window.clearTimeout(gesture.timer)
    if (gesture.mode === 'swipe') reset(gesture.item.id)
    gesture = null
    swipingId.value = null
  }

  // The card slides back to its place (CSS transition).
  function reset(id) {
    delete offsets.value[id]
  }

  // Runs the tap action unless the click comes right after a swipe or a press and hold.
  function click(action) {
    if (suppressClick) {
      suppressClick = false
      return
    }
    action()
  }

  // Phones open a context menu (or a callout on iOS) on press and hold: not on these cards.
  function contextmenu(event) {
    if (lastWasTouch) event.preventDefault()
  }

  return { offsets, swipingId, down, move, up, cancel, reset, click, contextmenu }
}
