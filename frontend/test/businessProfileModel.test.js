import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createEmptyBusinessProfile,
  fromBusinessesTableRecord,
  toBusinessesTableDraft,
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
  profile.description = 'We manufacture industrial water pumps and related equipment.'

  const record = toBusinessesTableDraft(profile)
  assert.equal(record.year_established, 2001)
  assert.equal(record.annual_turnover_range, '1-to-5-crore')
  assert.deepEqual(record.product_keywords, ['industrial pumps'])
  assert.deepEqual(record.custom_certifications, ['Safety certification'])

  const restored = fromBusinessesTableRecord({ id: 'business-id', ...record })
  assert.equal(restored.businessInformation.legalName, profile.businessInformation.legalName)
  assert.equal(restored.businessInformation.udyamRegistrationNumber, 'UDYAM-MH-12-0000001')
  assert.equal(restored.location.fullAddress, 'Industrial Estate, Pune')
  assert.deepEqual(restored.productsServices.products, ['Water pumps'])
  assert.deepEqual(restored.productsServices.productKeywords, ['industrial pumps'])
  assert.equal(restored.financialInformation.employeeCount, '11–50 employees')
  assert.deepEqual(restored.certifications.custom, ['Safety certification'])
  assert.equal(restored.description, profile.description)
})
