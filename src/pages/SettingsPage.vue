<!--
  US-10: Settings, profile management and data portability.
  Household profiles can be edited or deleted here, and all the data can be exported
  to a backup file and imported again. When the device already has data, the backup can be
  merged with it or replace it.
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
        <YourDataCard :import-error="importError" @export="exportData" @import="importFile" />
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
    <ImportConflictDialog
      v-if="pendingImport"
      :backup="pendingImport.backup"
      :file-name="pendingImport.fileName"
      @close="pendingImport = null"
      @merge="mergeImport"
      @overwrite="overwriteImport"
    />
    <ImportSummaryDialog
      v-if="merged"
      :summary="merged.summary"
      @close="merged = null"
      @undo="undoMerge"
      @done="finishMerge"
    />
  </DashboardLayout>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import DeleteProfileDialog from '@/components/settings/DeleteProfileDialog.vue'
import ImportConflictDialog from '@/components/settings/ImportConflictDialog.vue'
import ImportSummaryDialog from '@/components/settings/ImportSummaryDialog.vue'
import ProfileEditorDialog from '@/components/settings/ProfileEditorDialog.vue'
import SettingsProfilesCard from '@/components/settings/SettingsProfilesCard.vue'
import YourDataCard from '@/components/settings/YourDataCard.vue'
import {
  hasStoredData,
  mergeAppData,
  overwriteAppData,
  readAppData,
  readBackupFile,
  resetAppData,
  writeAppData,
} from '@/services/appData'
import { downloadJson } from '@/services/download'
import { useNoticeStore } from '@/stores/notice'
import { useProfilesStore } from '@/stores/profiles'
import { backupFileName, createBackup } from '@/utils/dataPortability'

const profiles = useProfilesStore()
const notice = useNoticeStore()
const router = useRouter()
const editing = ref(null) // profile open in the editor
const deleting = ref(null) // profile waiting for the delete confirmation
const importError = ref('')
const pendingImport = ref(null) // { backup, fileName } waiting for Merge or Overwrite
const merged = ref(null) // { previous, summary } after a merge, until Done or Undo

function saveProfile(changes) {
  const profile = profiles.updateProfile(editing.value.id, changes)
  editing.value = null
  notice.show(`${profile.name} updated`, { testId: 'settings-toast' })
}

// Deleting the only profile deletes all the data and starts the app again.
const isLastProfile = computed(() => profiles.profiles.length === 1)
const deleteDescription = computed(() =>
  isLastProfile.value
    ? 'This is the only profile. All pantry items, recipes and profiles on this device will be deleted and the app will start again.'
    : `Recipes will no longer use ${deleting.value?.name}'s diet and allergies.`,
)

function askDelete() {
  deleting.value = editing.value
  editing.value = null
}

function deleteProfile() {
  const { id, name } = deleting.value
  deleting.value = null
  if (isLastProfile.value) {
    resetAppData()
    router.replace({ name: 'welcome' })
    return
  }
  profiles.deleteProfile(id)
  notice.show(`${name} deleted`, { testId: 'settings-toast' })
}

function exportData() {
  const now = new Date()
  downloadJson(backupFileName(now), createBackup(readAppData(), now))
  notice.show('Data exported successfully', { testId: 'settings-export' })
}

async function importFile(file) {
  importError.value = ''
  let backup
  try {
    backup = await readBackupFile(file)
  } catch (error) {
    importError.value = error.message
    return
  }
  // With an empty pantry and Recipe Book there is nothing to lose, so it is imported at once.
  if (hasStoredData()) pendingImport.value = { backup, fileName: file.name }
  else {
    overwriteAppData(backup.data)
    showPantry('Backup imported')
  }
}

// The imported data is shown in the pantry.
function showPantry(message, options = {}) {
  router.push({ name: 'pantry' })
  notice.show(message, { testId: 'settings-import', ...options })
}

function overwriteImport() {
  const previous = overwriteAppData(pendingImport.value.backup.data)
  pendingImport.value = null
  showPantry('Backup imported. Your previous data was replaced.', {
    action: 'Undo',
    onAction: () => undoImport(previous),
  })
}

function undoImport(previous) {
  writeAppData(previous)
  notice.show('Import undone', { testId: 'settings-import' })
}

function mergeImport() {
  merged.value = mergeAppData(pendingImport.value.backup.data)
  pendingImport.value = null
}

function undoMerge() {
  undoImport(merged.value.previous)
  merged.value = null
}

function finishMerge() {
  merged.value = null
  showPantry('Backup merged')
}
</script>
