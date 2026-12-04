import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { loadState, saveState } from '@/services/storage'
import { buildProfile, validateProfileName } from '@/utils/profile'

const STORAGE_KEY = 'profiles'

export const useProfilesStore = defineStore('profiles', () => {
  const saved = loadState(STORAGE_KEY, { profiles: [], activeProfileId: null })

  const profiles = ref(saved.profiles)
  const activeProfileId = ref(saved.activeProfileId)

  const hasProfiles = computed(() => profiles.value.length > 0)

  // Recipe searches and AI suggestions should read the constraints from here.
  const activeProfile = computed(
    () => profiles.value.find((profile) => profile.id === activeProfileId.value) ?? null,
  )

  function persist() {
    saveState(STORAGE_KEY, {
      profiles: profiles.value,
      activeProfileId: activeProfileId.value,
    })
  }

  function addProfile(draft) {
    const error = validateProfileName(draft.name, profiles.value)
    if (error) {
      throw new Error(error)
    }

    const profile = buildProfile(draft)
    profiles.value.push(profile)

    if (!activeProfileId.value) {
      activeProfileId.value = profile.id
    }

    persist()
    return profile
  }

  function setActiveProfile(id) {
    if (!profiles.value.some((profile) => profile.id === id)) {
      return
    }

    activeProfileId.value = id
    persist()
  }

  // US-10: only the preferences can change; the id always stays the same.
  function updateProfile(id, changes) {
    const index = profiles.value.findIndex((profile) => profile.id === id)
    if (index === -1) {
      throw new Error('This profile no longer exists.')
    }

    profiles.value[index] = { ...profiles.value[index], ...changes, id }
    persist()
    return profiles.value[index]
  }

  return {
    profiles,
    activeProfileId,
    hasProfiles,
    activeProfile,
    addProfile,
    setActiveProfile,
    updateProfile,
  }
})
