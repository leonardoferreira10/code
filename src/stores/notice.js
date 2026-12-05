import { ref } from 'vue'
import { defineStore } from 'pinia'

// App-wide toast, shown by the dashboard layout. It stays visible when the page changes
// (e.g. after an import the app opens the pantry and still offers Undo).
export const useNoticeStore = defineStore('notice', () => {
  const toast = ref(null) // { id, message, testId, action?, onAction? }
  let timer
  let lastId = 0

  function show(message, { testId = 'app-toast', action = '', onAction = null } = {}) {
    toast.value = { id: ++lastId, message, testId, action, onAction }
    window.clearTimeout(timer)
    timer = window.setTimeout(hide, action ? 6000 : 3500)
  }

  function hide() {
    window.clearTimeout(timer)
    toast.value = null
  }

  function runAction() {
    const onAction = toast.value?.onAction
    hide()
    onAction?.()
  }

  return { toast, show, hide, runAction }
})
