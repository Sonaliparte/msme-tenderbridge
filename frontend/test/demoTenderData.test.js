import assert from 'node:assert/strict'
import test from 'node:test'
import { verifiedDemoTenders } from '../src/dashboard/demoTenderData.js'

test('verified demo tenders are bundled independently from the backend', () => {
  assert.equal(verifiedDemoTenders.length, 5)
  for (const tender of verifiedDemoTenders) {
    assert.ok(tender.reference)
    assert.ok(tender.title)
    assert.ok(tender.sourceUrl)
    assert.equal(tender.isDemoData, true)
    assert.equal(tender.liveStatus, 'unverified')
    assert.ok(tender.sourceDocumentFilename)
    assert.ok(tender.missingDetails)
    for (const requirement of tender.requirements) {
      assert.ok(requirement.description)
      assert.ok(requirement.source_document_id)
    }
  }
  assert.equal(
    verifiedDemoTenders.reduce((count, tender) => count + tender.requirements.length, 0),
    24,
  )
})
