import assert from 'node:assert/strict'
import test from 'node:test'
import {
  assessTenderRequirements,
} from '../src/dashboard/opportunities/tenderRequirementAssessment.js'
import { createEmptyBusinessProfile } from '../src/dashboard/profile/businessProfileModel.js'

test('requirement comparisons use profile values and keep source-proof requirements unverified', () => {
  const profile = createEmptyBusinessProfile()
  profile.financialInformation.yearsOfExperience = '2'
  profile.financialInformation.annualTurnoverRange = 'under-5-lakh'
  profile.profileDetails.oemDealerStatus = 'oem'

  const assessments = assessTenderRequirements(profile, [
    {
      requirement_type: 'experience',
      description: 'Years of past experience required for same or similar service',
      required_value: '3 Year(s)',
      is_mandatory: true,
    },
    {
      requirement_type: 'turnover',
      description: 'Minimum average annual turnover for the last 3 financial years',
      required_value: '5 Lakh(s)',
    },
    {
      requirement_type: 'eligibility',
      description: 'Vendor shall be OEM or authorized dealer of a manufacturer.',
    },
    {
      requirement_type: 'eligibility',
      description: 'Vendor shall be OEM or authorized dealer of M/s. Example Pumps.',
    },
  ])

  assert.deepEqual(assessments.map(({ status }) => status), [
    'Does not meet',
    'Needs verification',
    'Meets',
    'Needs verification',
  ])
  assert.match(assessments[1].explanation, /three-year average/i)
  assert.match(assessments[3].explanation, /manufacturer named in the source/i)
})

test('missing information is not treated as a failed or successful eligibility check', () => {
  const profile = createEmptyBusinessProfile()
  const assessments = assessTenderRequirements(profile, [
    {
      requirement_type: 'experience',
      description: 'Years of past experience required',
      required_value: '3 Year(s)',
    },
    {
      requirement_type: 'local_content',
      description: 'Minimum 50% local content required',
    },
  ])

  assert.deepEqual(assessments.map(({ status }) => status), [
    'Not specified',
    'Not specified',
  ])
})
