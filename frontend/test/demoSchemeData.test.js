import assert from 'node:assert/strict'
import test from 'node:test'
import { demoGovernmentSchemes } from '../src/dashboard/demoSchemeData.js'

test('government schemes demo directory has 20 labeled entries and official references', () => {
  assert.equal(demoGovernmentSchemes.length, 20)
  assert.equal(new Set(demoGovernmentSchemes.map((scheme) => scheme.id)).size, 20)
  for (const scheme of demoGovernmentSchemes) {
    assert.ok(scheme.name)
    assert.ok(scheme.category)
    assert.ok(scheme.description)
    assert.equal(scheme.isDemoData, true)
    assert.equal(new URL(scheme.sourceUrl).hostname, 'www.myscheme.gov.in')
  }
})
