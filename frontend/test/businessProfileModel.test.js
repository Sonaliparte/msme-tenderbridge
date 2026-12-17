import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildStructuredProfileQuery,
  createEmptyBusinessProfile,
  fromBusinessesTableRecord,
  getProfileCompletion,
  toBusinessesTableDraft,
  validateBusinessProfile,
} from '../src/dashboard/profile/businessProfileModel.js'

test('business profile fields map to and from the persisted business record', () => {
  const profile = createEmptyBusinessProfile()
  profile.businessInformation = {
    legalName: 'Example Pumps Pvt Ltd',
    businessType: 'Private Limited',
    yearEstablished: '2001',
    udyamRegistrationNumber: 'UDYAM-MH-12-0000001',
    gstin: '27AAPFU0939F1ZV',
    website: 'https://example.test',
  }
  profile.location = {
    state: 'Maharashtra',
    district: 'Pune',
    city: 'Pune',
    pinCode: '411001',
    fullAddress: 'Industrial Estate, Pune',
  }
  profile.productsServices = {
    industry: 'Industrial Equipment',
    businessCategory: 'Water equipment',
    products: ['Water pumps'],
    productInput: '',
    servicesOffered: 'Pump maintenance',
    productKeywords: ['industrial pumps'],
    keywordInput: '',
  }
  profile.financialInformation = {
    annualTurnoverRange: '1-to-5-crore',
    yearsOfExperience: '8',
    employeeCount: '11–50 employees',
    manufacturingCapacity: '200',
    manufacturingCapacityUnit: 'units/month',
  }
  profile.certifications = {
    selected: ['ISO 9001'],
    custom: ['Safety certification'],
    customInput: '',
  }
  profile.profileDetails = {
    manufacturingSector: 'Water management equipment',
    productDetails: [{
      name: 'Water pumps',
      category: 'Industrial pumps',
      specifications: 'Centrifugal, stainless-steel impeller',
    }],
    rawMaterials: ['stainless steel'],
    manufacturingCapabilities: ['pump assembly'],
    serviceAreas: ['Maharashtra'],
    udyamStatus: 'registered',
    enterpriseCategory: 'small',
    startupRecognition: 'not-recognized',
    oemDealerStatus: 'manufacturer',
    previousGovernmentTenderExperience: 'yes',
    previousGovernmentTenderDetails: 'Supplied municipal pump systems',
    languages: ['Marathi', 'Hindi', 'English'],
  }
  profile.description = 'We manufacture industrial water pumps and related equipment.'

  const record = toBusinessesTableDraft(profile)
  assert.equal(record.year_established, 2001)
  assert.equal(record.annual_turnover_range, '1-to-5-crore')
  assert.deepEqual(record.product_keywords, ['industrial pumps'])
  assert.deepEqual(record.custom_certifications, ['Safety certification'])
  assert.deepEqual(record.products, ['Water pumps'])
  assert.deepEqual(record.profile_details.productDetails, profile.profileDetails.productDetails)

  const restored = fromBusinessesTableRecord({ id: 'business-id', ...record })
  assert.equal(restored.businessInformation.legalName, profile.businessInformation.legalName)
  assert.equal(restored.businessInformation.udyamRegistrationNumber, 'UDYAM-MH-12-0000001')
  assert.equal(restored.location.fullAddress, 'Industrial Estate, Pune')
  assert.deepEqual(restored.productsServices.products, ['Water pumps'])
  assert.deepEqual(restored.productsServices.productKeywords, ['industrial pumps'])
  assert.equal(restored.financialInformation.employeeCount, '11–50 employees')
  assert.deepEqual(restored.certifications.custom, ['Safety certification'])
  assert.deepEqual(restored.profileDetails.productDetails, profile.profileDetails.productDetails)
  assert.deepEqual(restored.profileDetails.rawMaterials, ['stainless steel'])
  assert.equal(restored.description, profile.description)

  const query = buildStructuredProfileQuery(profile, 'industrial water tenders')
  assert.match(query, /industrial water tenders/)
  assert.match(query, /Centrifugal, stainless-steel impeller/)
  assert.match(query, /Marathi/)
  assert.doesNotMatch(query, /UDYAM-MH-12-0000001|27AAPFU0939F1ZV/)
})

test('profile validation and completeness require structured product details', () => {
  const profile = createEmptyBusinessProfile()
  profile.businessInformation = {
    ...profile.businessInformation,
    legalName: 'Example Pumps',
    businessType: 'Private Limited',
    yearEstablished: '2001',
  }
  profile.location = {
    state: 'Maharashtra',
    district: 'Pune',
    city: 'Pune',
    pinCode: '411001',
    fullAddress: 'Industrial Estate, Pune',
  }
  profile.productsServices.industry = 'Industrial Equipment'
  profile.productsServices.businessCategory = 'Water equipment'
  profile.profileDetails.manufacturingSector = 'Water management equipment'
  profile.profileDetails.productDetails = [{
    name: 'Water pumps',
    category: '',
    specifications: 'Centrifugal',
  }]
  profile.financialInformation = {
    ...profile.financialInformation,
    annualTurnoverRange: '1-to-5-crore',
    yearsOfExperience: '8',
    employeeCount: '11–50 employees',
  }
  profile.description = 'We manufacture industrial water pumps and related equipment.'

  const errors = validateBusinessProfile(profile)
  assert.equal(errors.productDetails_0_category, 'Enter the product category.')
  assert.equal(getProfileCompletion(profile).percent < 100, true)

  profile.profileDetails.productDetails[0].category = 'Industrial pumps'
  assert.equal(validateBusinessProfile(profile).productDetails_0_category, undefined)
  assert.equal(getProfileCompletion(profile).percent, 100)
})
