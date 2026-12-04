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

  // When the active profile is deleted, the first remaining profile becomes active.
  function deleteProfile(id) {
    profiles.value = profiles.value.filter((profile) => profile.id !== id)

    if (activeProfileId.value === id) {
      activeProfileId.value = profiles.value[0]?.id ?? null
    }

    persist()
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

  // US-10: replaces every profile (import or reset). The given profile stays active if it exists.
  function replaceAll(list, activeId = null) {
    profiles.value = [...list]
    activeProfileId.value = list.some((profile) => profile.id === activeId)
      ? activeId
      : (list[0]?.id ?? null)
    persist()
  }

  return {
    profiles,
    activeProfileId,
    hasProfiles,
    activeProfile,
    addProfile,
    setActiveProfile,
    updateProfile,
    deleteProfile,
    replaceAll,
  }
})
