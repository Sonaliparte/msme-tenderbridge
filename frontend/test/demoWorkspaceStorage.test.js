import assert from 'node:assert/strict'
import test from 'node:test'
import {
  loadDemoPreferences,
  loadDemoProfile,
  loadDemoTenderReferences,
  saveDemoPreferences,
  saveDemoProfile,
  saveDemoTenderReferences,
} from '../src/dashboard/demoWorkspaceStorage.js'
import { createEmptyBusinessProfile } from '../src/dashboard/profile/businessProfileModel.js'

class MemoryStorage {
  values = new Map()

  getItem(key) {
    return this.values.get(key) ?? null
  }

  setItem(key, value) {
    this.values.set(key, value)
  }
}

test('demo profile saves and reloads in browser storage without sharing mutable arrays', () => {
  const storage = new MemoryStorage()
  const profile = createEmptyBusinessProfile()
  profile.businessInformation.legalName = 'Demo Pump Works'
  profile.profileDetails.productDetails.push({
    name: 'Water pump',
    category: 'Industrial pumps',
    specifications: 'Centrifugal',
  })

  assert.equal(saveDemoProfile(profile, storage).error, '')
  const loaded = loadDemoProfile(storage)
  assert.equal(loaded.isSaved, true)
  assert.equal(loaded.value.businessInformation.legalName, 'Demo Pump Works')
  assert.deepEqual(loaded.value.profileDetails.productDetails, profile.profileDetails.productDetails)
  loaded.value.profileDetails.productDetails[0].name = 'Changed locally'
  assert.equal(loadDemoProfile(storage).value.profileDetails.productDetails[0].name, 'Water pump')
})

test('demo saved tender references are unique and preferences persist', () => {
  const storage = new MemoryStorage()
  assert.equal(saveDemoTenderReferences(['GEM/1', 'GEM/1', 'GEM/2'], storage).error, '')
  assert.deepEqual(loadDemoTenderReferences(storage).value, ['GEM/1', 'GEM/2'])

  assert.equal(saveDemoPreferences({
    useProfileForSearch: true,
    showMatchEvidence: false,
  }, storage).error, '')
  assert.deepEqual(loadDemoPreferences(storage).value, {
    useProfileForSearch: true,
    showMatchEvidence: false,
  })
})

test('invalid saved demo JSON is reported rather than silently treated as a saved profile', () => {
  const storage = new MemoryStorage()
  storage.setItem('tenderbridge.demo.business-profile.v1', '{')
  const loaded = loadDemoProfile(storage)
  assert.equal(loaded.isSaved, false)
  assert.match(loaded.error, /could not be read/i)
})
