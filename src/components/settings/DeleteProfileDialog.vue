<!-- US-10: asks for confirmation before a household profile is deleted. -->
<template>
  <BaseDialog
    :title="`Delete ${profile.name}?`"
    :description="description"
    data-testid="settings-delete-profile-dialog"
    @close="$emit('close')"
  >
    <template #default="{ close }">
      <div class="mt-6 flex gap-3">
        <BaseButton variant="secondary" class="flex-1" @click="close()">Cancel</BaseButton>
        <BaseButton
          variant="danger"
          class="flex-[2]"
          data-testid="settings-confirm-delete-button"
          @click="close(() => $emit('confirm'))"
          >Delete</BaseButton
        >
      </div>
    </template>
  </BaseDialog>
</template>

<script setup>
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseDialog from '@/components/ui/BaseDialog.vue'

defineProps({
  profile: { type: Object, required: true },
  description: { type: String, required: true },
})
defineEmits(['close', 'confirm'])
</script>
