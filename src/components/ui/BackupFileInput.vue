<!--
  Hidden field that opens the system file picker for a JSON backup (US-10).
  The button next to it calls open(); tests send the file to this field directly.
-->
<template>
  <input
    ref="input"
    type="file"
    accept="application/json,.json"
    tabindex="-1"
    aria-hidden="true"
    class="sr-only"
    @change="choose"
  />
</template>

<script setup>
import { ref } from 'vue'

const emit = defineEmits(['select'])
const input = ref(null)

function choose(event) {
  const [file] = event.target.files
  // Cleared so that choosing the same file again also triggers "change".
  event.target.value = ''
  if (file) emit('select', file)
}

defineExpose({ open: () => input.value.click() })
</script>
