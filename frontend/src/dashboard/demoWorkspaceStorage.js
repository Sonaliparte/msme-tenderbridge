import {
  createEmptyBusinessProfile,
  normalizeBusinessProfile,
} from './profile/businessProfileModel.js'

export const demoStorageKeys = {
  profile: 'tenderbridge.demo.business-profile.v1',
  savedTenderReferences: 'tenderbridge.demo.saved-tenders.v1',
  preferences: 'tenderbridge.demo.preferences.v1',
}

export const defaultDemoPreferences = {
  useProfileForSearch: false,
  showMatchEvidence: true,
}

function getStorage(storage) {
  if (storage) return storage
  try {
    return globalThis.localStorage
  } catch {
    return null
  }
}

function readJson(key, fallback, storage) {
  const target = getStorage(storage)
  if (!target) {
    return { value: fallback, error: 'Browser storage is unavailable.' }
  }
  try {
    const raw = target.getItem(key)
    if (raw === null) return { value: fallback, error: '' }
    return { value: JSON.parse(raw), error: '' }
  } catch {
    return { value: fallback, error: 'Saved demo data could not be read from this browser.' }
  }
}

function writeJson(key, value, storage) {
  const target = getStorage(storage)
  if (!target) return { error: 'Browser storage is unavailable.' }
  try {
    target.setItem(key, JSON.stringify(value))
    return { error: '' }
  } catch {
    return { error: 'Demo data could not be saved in this browser.' }
  }
}

export function loadDemoProfile(storage) {
  const result = readJson(
    demoStorageKeys.profile,
    null,
    storage,
  )
  if (result.value === null) {
    return {
      value: createEmptyBusinessProfile(),
      isSaved: false,
      error: result.error,
    }
  }
  if (!result.value || typeof result.value !== 'object' || Array.isArray(result.value)) {
    return {
      value: createEmptyBusinessProfile(),
      isSaved: false,
      error: 'Saved demo profile has an invalid format.',
    }
  }
  return {
    value: normalizeBusinessProfile(result.value),
    isSaved: true,
    error: result.error,
  }
}

export function saveDemoProfile(profile, storage) {
  return writeJson(demoStorageKeys.profile, normalizeBusinessProfile(profile), storage)
}

export function loadDemoTenderReferences(storage) {
  const result = readJson(demoStorageKeys.savedTenderReferences, [], storage)
  if (!Array.isArray(result.value)) {
    return { value: [], error: 'Saved demo tender list has an invalid format.' }
  }
  return {
    value: [...new Set(result.value.filter((reference) => typeof reference === 'string'))],
    error: result.error,
  }
}

export function saveDemoTenderReferences(references, storage) {
  const uniqueReferences = [...new Set(references.filter((reference) => typeof reference === 'string'))]
  return writeJson(demoStorageKeys.savedTenderReferences, uniqueReferences, storage)
}

export function loadDemoPreferences(storage) {
  const result = readJson(demoStorageKeys.preferences, defaultDemoPreferences, storage)
  if (!result.value || typeof result.value !== 'object' || Array.isArray(result.value)) {
    return {
      value: { ...defaultDemoPreferences },
      error: 'Saved demo preferences have an invalid format.',
    }
  }
  return {
    value: {
      useProfileForSearch: result.value.useProfileForSearch === true,
      showMatchEvidence: result.value.showMatchEvidence !== false,
    },
    error: result.error,
  }
}

export function saveDemoPreferences(preferences, storage) {
  const value = {
    useProfileForSearch: preferences.useProfileForSearch === true,
    showMatchEvidence: preferences.showMatchEvidence !== false,
  }
  return writeJson(demoStorageKeys.preferences, value, storage)
}
