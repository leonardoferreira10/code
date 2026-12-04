<!--
  US-10: Settings, profile management and data portability.
  Household profiles can be edited or deleted here.
-->
<template>
  <DashboardLayout>
    <div data-testid="settings-screen" class="mt-4 max-w-xl md:mt-2">
      <p class="text-sm text-muted">Your household</p>
      <h1 class="mt-1 text-[40px] leading-[1.02] font-semibold tracking-[-0.045em] md:text-5xl">
        Settings
      </h1>
      <p class="mt-2 text-sm text-muted">Manage profiles and keep a copy of your data.</p>

      <div class="mt-6 grid gap-4">
        <SettingsProfilesCard
          :profiles="profiles.profiles"
          :active-id="profiles.activeProfileId"
          @open="editing = $event"
        />
      </div>
    </div>

    <ProfileEditorDialog
      v-if="editing"
      :key="editing.id"
      :profile="editing"
      @close="editing = null"
      @save="saveProfile"
      @delete="askDelete"
    />
    <DeleteProfileDialog
      v-if="deleting"
      :profile="deleting"
      :description="deleteDescription"
      @close="deleting = null"
      @confirm="deleteProfile"
    />
  </DashboardLayout>
</template>

<script setup>
import { computed, ref } from 'vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import DeleteProfileDialog from '@/components/settings/DeleteProfileDialog.vue'
import ProfileEditorDialog from '@/components/settings/ProfileEditorDialog.vue'
import SettingsProfilesCard from '@/components/settings/SettingsProfilesCard.vue'
import { useNoticeStore } from '@/stores/notice'
import { useProfilesStore } from '@/stores/profiles'

const profiles = useProfilesStore()
const notice = useNoticeStore()
const editing = ref(null) // profile open in the editor
const deleting = ref(null) // profile waiting for the delete confirmation

function saveProfile(changes) {
  const profile = profiles.updateProfile(editing.value.id, changes)
  editing.value = null
  notice.show(`${profile.name} updated`, { testId: 'settings-toast' })
}

const deleteDescription = computed(
  () => `Recipes will no longer use ${deleting.value?.name}'s diet and allergies.`,
)

function askDelete() {
  deleting.value = editing.value
  editing.value = null
}

function deleteProfile() {
  const { id, name } = deleting.value
  deleting.value = null
  profiles.deleteProfile(id)
  notice.show(`${name} deleted`, { testId: 'settings-toast' })
}
</script>
