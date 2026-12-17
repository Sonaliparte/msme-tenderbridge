export const currentYear = new Date().getFullYear()

export const indianStatesAndTerritories = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
]

export const businessTypes = [
  'Proprietorship',
  'Partnership',
  'LLP',
  'Private Limited',
  'Other',
]

export const industryOptions = [
  'Industrial Equipment',
  'Electrical and Electronics',
  'Automotive and Components',
  'Textiles and Apparel',
  'Food Processing',
  'Chemicals and Materials',
  'Construction Materials',
  'Medical Devices',
  'Other Manufacturing',
]

export const turnoverRanges = [
  { value: 'under-5-lakh', label: 'Below ₹5 lakh' },
  { value: '5-to-25-lakh', label: '₹5 lakh – ₹25 lakh' },
  { value: '25-lakh-to-1-crore', label: '₹25 lakh – ₹1 crore' },
  { value: '1-to-5-crore', label: '₹1 crore – ₹5 crore' },
  { value: '5-to-25-crore', label: '₹5 crore – ₹25 crore' },
  { value: 'over-25-crore', label: 'Above ₹25 crore' },
]

export const employeeRanges = [
  '1–10 employees',
  '11–50 employees',
  '51–100 employees',
  '101–250 employees',
  '251–500 employees',
  'More than 500 employees',
]

export const certificationOptions = [
  'ISO 9001',
  'ISO 14001',
  'MSME / Udyam',
  'BIS',
]

export function createEmptyBusinessProfile() {
  return {
    businessInformation: {
      legalName: '',
      businessType: '',
      yearEstablished: '',
      udyamRegistrationNumber: '',
      gstin: '',
      website: '',
    },
    location: {
      state: '',
      district: '',
      city: '',
      pinCode: '',
      fullAddress: '',
    },
    productsServices: {
      industry: '',
      businessCategory: '',
      products: [],
      productInput: '',
      servicesOffered: '',
      productKeywords: [],
      keywordInput: '',
    },
    financialInformation: {
      annualTurnoverRange: '',
      yearsOfExperience: '',
      employeeCount: '',
      manufacturingCapacity: '',
      manufacturingCapacityUnit: '',
    },
    certifications: {
      selected: [],
      custom: [],
      customInput: '',
    },
    description: '',
  }
}

export function cloneBusinessProfile(profile) {
  return {
    ...profile,
    businessInformation: { ...profile.businessInformation },
    location: { ...profile.location },
    productsServices: {
      ...profile.productsServices,
      products: [...profile.productsServices.products],
      productKeywords: [...profile.productsServices.productKeywords],
    },
    financialInformation: { ...profile.financialInformation },
    certifications: {
      selected: [...profile.certifications.selected],
      custom: [...profile.certifications.custom],
      customInput: profile.certifications.customInput,
    },
  }
}

export function getProfileCompletion(profile) {
  const sections = [
    {
      key: 'businessInformation',
      label: 'Business information',
      required: true,
      complete: Boolean(
        profile.businessInformation.legalName.trim() &&
          profile.businessInformation.businessType &&
          profile.businessInformation.yearEstablished,
      ),
      guidance: 'Add your legal business name, type, and year of establishment.',
    },
    {
      key: 'location',
      label: 'Business location',
      required: true,
      complete: Boolean(
        profile.location.state &&
          profile.location.district.trim() &&
          profile.location.city.trim() &&
          /^\d{6}$/.test(profile.location.pinCode) &&
          profile.location.fullAddress.trim(),
      ),
      guidance: 'Complete your state, district, city, six-digit PIN, and address.',
    },
    {
      key: 'productsServices',
      label: 'Products and services',
      required: true,
      complete: Boolean(
        profile.productsServices.industry &&
          profile.productsServices.businessCategory.trim() &&
          profile.productsServices.products.length,
      ),
      guidance: 'Choose an industry and category, then add a manufactured product.',
    },
    {
      key: 'financialInformation',
      label: 'Financial information',
      required: true,
      complete: Boolean(
        profile.financialInformation.annualTurnoverRange &&
          profile.financialInformation.yearsOfExperience !== '' &&
          profile.financialInformation.employeeCount,
      ),
      guidance: 'Select a turnover range and provide experience and employee count.',
    },
    {
      key: 'certifications',
      label: 'Certifications',
      required: false,
      complete: Boolean(
        profile.certifications.selected.length || profile.certifications.custom.length,
      ),
      guidance: 'Add certifications if they apply to your business.',
    },
    {
      key: 'description',
      label: 'Business description',
      required: true,
      complete: profile.description.trim().length >= 30,
      guidance: 'Write at least 30 characters about your products and capabilities.',
    },
  ]

  const requiredSections = sections.filter((section) => section.required)
  const completedRequired = requiredSections.filter((section) => section.complete).length

  return {
    percent: Math.round((completedRequired / requiredSections.length) * 100),
    completedRequired,
    requiredCount: requiredSections.length,
    sections,
    nextStep: requiredSections.find((section) => !section.complete)?.guidance ?? '',
  }
}

export function validateBusinessProfile(profile) {
  const errors = {}
  const { businessInformation, location, productsServices, financialInformation } = profile

  if (!businessInformation.legalName.trim()) {
    errors.legalName = 'Enter the legal business name.'
  }
  if (!businessInformation.businessType) {
    errors.businessType = 'Select a business type.'
  }
  const yearEstablished = Number(businessInformation.yearEstablished)
  if (
    !businessInformation.yearEstablished ||
    !Number.isInteger(yearEstablished) ||
    yearEstablished < 1900 ||
    yearEstablished > currentYear
  ) {
    errors.yearEstablished = `Enter a year from 1900 to ${currentYear}.`
  }
  if (businessInformation.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(businessInformation.gstin)) {
    errors.gstin = 'Enter a valid 15-character GSTIN or leave this optional field blank.'
  }
  if (businessInformation.website && !/^https?:\/\/\S+\.\S+/i.test(businessInformation.website)) {
    errors.website = 'Enter a complete website URL starting with http:// or https://.'
  }

  if (!location.state) errors.state = 'Select a state or union territory.'
  if (!location.district.trim()) errors.district = 'Enter the district.'
  if (!location.city.trim()) errors.city = 'Enter the city.'
  if (!/^\d{6}$/.test(location.pinCode)) {
    errors.pinCode = 'Enter a valid six-digit Indian PIN code.'
  }
  if (!location.fullAddress.trim()) errors.fullAddress = 'Enter the full business address.'

  if (!productsServices.industry) errors.industry = 'Select the main industry.'
  if (!productsServices.businessCategory.trim()) {
    errors.businessCategory = 'Enter a business category.'
  }
  if (!productsServices.products.length) {
    errors.products = 'Add at least one product manufactured.'
  }

  if (!financialInformation.annualTurnoverRange) {
    errors.annualTurnoverRange = 'Select an annual turnover range.'
  }
  const experience = Number(financialInformation.yearsOfExperience)
  if (
    financialInformation.yearsOfExperience === '' ||
    !Number.isFinite(experience) ||
    experience < 0 ||
    experience > 100
  ) {
    errors.yearsOfExperience = 'Enter a number of years from 0 to 100.'
  }
  if (!financialInformation.employeeCount) {
    errors.employeeCount = 'Select an employee-count range.'
  }
  if (
    financialInformation.manufacturingCapacity &&
    (!Number.isFinite(Number(financialInformation.manufacturingCapacity)) ||
      Number(financialInformation.manufacturingCapacity) < 0)
  ) {
    errors.manufacturingCapacity = 'Enter a non-negative capacity value.'
  }
  if (
    financialInformation.manufacturingCapacity &&
    !financialInformation.manufacturingCapacityUnit.trim()
  ) {
    errors.manufacturingCapacityUnit = 'Enter the unit for your manufacturing capacity.'
  }
  if (profile.description.trim().length < 30) {
    errors.description = 'Add at least 30 characters describing your business.'
  }

  return errors
}

export function toBusinessesTableDraft(profile) {
  const { businessInformation, location, productsServices, financialInformation } = profile
  const capacity =
    financialInformation.manufacturingCapacity === ''
      ? null
      : Number(financialInformation.manufacturingCapacity)

  // Turnover is collected as a range and cannot be truthfully mapped to the schema's numeric amount.
  return {
    business_name: businessInformation.legalName.trim(),
    location: [location.fullAddress, location.city, location.pinCode]
      .filter(Boolean)
      .join(', '),
    district: location.district.trim() || null,
    state: location.state || null,
    description: profile.description.trim() || null,
    products: [...productsServices.products],
    industry: productsServices.industry || null,
    years_of_experience:
      financialInformation.yearsOfExperience === ''
        ? null
        : Number(financialInformation.yearsOfExperience),
    certifications: [...profile.certifications.selected, ...profile.certifications.custom],
    monthly_production_capacity: capacity,
    monthly_production_capacity_unit:
      financialInformation.manufacturingCapacityUnit.trim() || null,
  }
}
