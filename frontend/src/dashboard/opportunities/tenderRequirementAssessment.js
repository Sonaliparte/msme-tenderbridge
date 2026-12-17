import { normalizeBusinessProfile } from '../profile/businessProfileModel.js'

const turnoverBounds = {
  'under-5-lakh': [0, 499999],
  '5-to-25-lakh': [500000, 2500000],
  '25-lakh-to-1-crore': [2500000, 10000000],
  '1-to-5-crore': [10000000, 50000000],
  '5-to-25-crore': [50000000, 250000000],
  'over-25-crore': [250000000, Infinity],
}

function result(status, explanation) {
  return { status, explanation }
}

function getExperienceThreshold(requirement) {
  const text = `${requirement.required_value ?? ''} ${requirement.description ?? ''}`
  const match = text.match(/(\d+(?:\.\d+)?)\s*year/i)
  return match ? Number(match[1]) : null
}

function getTurnoverThreshold(requirement) {
  const value = `${requirement.required_value ?? ''} ${requirement.unit ?? ''}`
  const match = value.match(/([\d,]+(?:\.\d+)?)\s*(crore|cr|lakh|lakhs|lac|lacs|rs\.?|₹)?/i)
  if (!match) return null
  const amount = Number(match[1].replace(/,/g, ''))
  const unit = (match[2] ?? '').toLowerCase()
  if (unit === 'crore' || unit === 'cr') return amount * 10000000
  if (['lakh', 'lakhs', 'lac', 'lacs'].includes(unit)) return amount * 100000
  return amount
}

function assessRequirement(profile, requirement) {
  const type = (requirement.requirement_type ?? '').toLowerCase()
  const text = `${requirement.description ?? ''} ${requirement.required_value ?? ''}`
  const normalizedText = text.toLowerCase()

  if (type === 'experience') {
    const yearsValue = profile.financialInformation.yearsOfExperience
    const years = Number(yearsValue)
    if (yearsValue === '' || !Number.isFinite(years)) {
      return result('Not specified', 'The profile does not state years of experience.')
    }
    const threshold = getExperienceThreshold(requirement)
    if (threshold !== null && years < threshold) {
      return result(
        'Does not meet',
        `The profile states ${years} years; the source requirement states ${threshold} years.`,
      )
    }
    return result(
      'Needs verification',
      'The reported experience needs to be checked against the source requirement for same or similar work.',
    )
  }

  if (type === 'turnover') {
    const range = turnoverBounds[profile.financialInformation.annualTurnoverRange]
    if (!range) {
      return result('Not specified', 'The profile does not state an annual turnover range.')
    }
    const threshold = getTurnoverThreshold(requirement)
    if (threshold !== null && range[1] < threshold) {
      return result(
        'Needs verification',
        'The reported turnover range is below the source threshold; verify the separate three-year average before deciding.',
      )
    }
    if (threshold !== null && range[0] >= threshold) {
      return result(
        'Needs verification',
        'The reported turnover range is at or above the source threshold, but the required three-year average and records still need checking.',
      )
    }
    return result(
      'Needs verification',
      threshold === null
        ? 'The profile gives a turnover range, but the source threshold could not be read as a numeric amount.'
        : 'The reported range overlaps the source threshold; verify the three-year average and supporting records.',
    )
  }

  if (type === 'past_performance') {
    const experience = profile.profileDetails.previousGovernmentTenderExperience
    if (experience === 'no') {
      return result(
        'Does not meet',
        'The profile says there is no previous government tender experience; verify the source criterion before bidding.',
      )
    }
    if (experience === 'yes' || profile.profileDetails.previousGovernmentTenderDetails.trim()) {
      return result(
        'Needs verification',
        'The profile reports relevant past work, but the source asks for evidence of qualifying contracts.',
      )
    }
    return result('Not specified', 'The profile does not describe previous government tender work.')
  }

  if (
    type === 'eligibility'
    && /(manufacturer|authori[sz]ed dealer|\boem\b)/i.test(normalizedText)
  ) {
    const role = profile.profileDetails.oemDealerStatus
    if (!role) {
      return result('Not specified', 'The profile does not state OEM or authorized-dealer status.')
    }
    if (role === 'not-sure') {
      return result('Needs verification', 'The profile marks OEM/dealer status as uncertain.')
    }
    if (role === 'neither') {
      return result('Does not meet', 'The profile states that the business is neither an OEM nor an authorized dealer.')
    }
    if (/m\/s\.|named manufacturer/i.test(text)) {
      return result(
        'Needs verification',
        'The profile states an OEM/dealer role; verify authorization for the manufacturer named in the source.',
      )
    }
    return result(
      'Meets',
      'The profile states an OEM/dealer role matching this source criterion; supporting documents still need review.',
    )
  }

  if (type === 'certification') {
    const certifications = [
      ...profile.certifications.selected,
      ...profile.certifications.custom,
    ]
    if (!certifications.length) {
      return result('Not specified', 'The profile does not list certifications or licences.')
    }
    const matchingCertification = certifications.some((certification) =>
      normalizedText.includes(certification.toLowerCase()),
    )
    return matchingCertification
      ? result('Needs verification', 'The profile lists a matching item; verify its current supporting document.')
      : result('Not specified', 'The profile does not identify the certification or licence requested by the source.')
  }

  if (['seller_document', 'statutory_documents', 'affidavit'].includes(type)) {
    return result(
      'Needs verification',
      'The source requests seller documentation that is not uploaded or verified by the business profile.',
    )
  }

  if (['technical', 'technical_compliance', 'quantity'].includes(type)) {
    const hasProductDetails = profile.profileDetails.productDetails.some(
      (product) => product.name.trim() || product.category.trim() || product.specifications.trim(),
    )
    return hasProductDetails
      ? result('Needs verification', 'Compare the listed products and capacity with the source specification and delivery terms.')
      : result('Not specified', 'The profile does not provide product specifications or capacity for comparison.')
  }

  return result('Not specified', 'The profile does not contain a structured field for this source requirement.')
}

export function assessTenderRequirements(businessProfile, requirements) {
  if (!Array.isArray(requirements)) return []
  const profile = normalizeBusinessProfile(businessProfile)
  return requirements.map((requirement, index) => {
    const assessment = assessRequirement(profile, requirement)
    return {
      id: [
        requirement.source_document_id ?? '',
        requirement.clause_reference ?? index,
        requirement.requirement_type ?? '',
      ].join(':'),
      description: requirement.description || 'Requirement text not available in source data.',
      requiredValue: requirement.required_value,
      unit: requirement.unit,
      mandatory: requirement.is_mandatory,
      status: assessment.status,
      explanation: assessment.explanation,
    }
  })
}
