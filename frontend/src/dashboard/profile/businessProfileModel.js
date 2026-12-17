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
    profileDetails: {
      manufacturingSector: '',
      productDetails: [],
      rawMaterials: [],
      manufacturingCapabilities: [],
      serviceAreas: [],
      udyamStatus: '',
      enterpriseCategory: '',
      startupRecognition: '',
      oemDealerStatus: '',
      previousGovernmentTenderExperience: '',
      previousGovernmentTenderDetails: '',
      languages: [],
    },
    description: '',
  }
}

export function cloneBusinessProfile(profile) {
  const defaults = createEmptyBusinessProfile()
  const stringArray = (value) => (
    Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []
  )
  return {
    ...defaults,
    ...profile,
    businessInformation: {
      ...defaults.businessInformation,
      ...profile.businessInformation,
    },
    location: {
      ...defaults.location,
      ...profile.location,
    },
    productsServices: {
      ...defaults.productsServices,
      ...profile.productsServices,
      products: stringArray(profile.productsServices?.products),
      productKeywords: stringArray(profile.productsServices?.productKeywords),
    },
    financialInformation: {
      ...defaults.financialInformation,
      ...profile.financialInformation,
    },
    certifications: {
      ...defaults.certifications,
      ...profile.certifications,
      selected: stringArray(profile.certifications?.selected),
      custom: stringArray(profile.certifications?.custom),
    },
    profileDetails: {
      ...defaults.profileDetails,
      ...profile.profileDetails,
      manufacturingSector: typeof profile.profileDetails?.manufacturingSector === 'string'
        ? profile.profileDetails.manufacturingSector
        : '',
      productDetails: Array.isArray(profile.profileDetails?.productDetails)
        ? profile.profileDetails.productDetails.map((product) => ({
          name: typeof product?.name === 'string' ? product.name : '',
          category: typeof product?.category === 'string' ? product.category : '',
          specifications: typeof product?.specifications === 'string'
            ? product.specifications
            : '',
        }))
        : [],
      rawMaterials: stringArray(profile.profileDetails?.rawMaterials),
      manufacturingCapabilities: stringArray(
        profile.profileDetails?.manufacturingCapabilities,
      ),
      serviceAreas: stringArray(profile.profileDetails?.serviceAreas),
      languages: stringArray(profile.profileDetails?.languages),
    },
  }
}

export function normalizeBusinessProfile(profile) {
  return cloneBusinessProfile(profile && typeof profile === 'object' ? profile : {})
}

export function buildStructuredProfileQuery(profile, userQuery = '') {
  const normalizedProfile = normalizeBusinessProfile(profile)
  const { location, productsServices, financialInformation, profileDetails } =
    normalizedProfile
  const products = profileDetails.productDetails
    .map(({ name, category, specifications }) => [name, category, specifications]
      .filter(Boolean)
      .join(' — '))
  const fields = [
    userQuery,
    normalizedProfile.description,
    productsServices.industry,
    profileDetails.manufacturingSector,
    productsServices.businessCategory,
    ...products,
    ...profileDetails.rawMaterials,
    ...profileDetails.manufacturingCapabilities,
    productsServices.servicesOffered,
    financialInformation.manufacturingCapacity
      ? `${financialInformation.manufacturingCapacity} ${financialInformation.manufacturingCapacityUnit}`
      : '',
    [location.city, location.district, location.state, ...profileDetails.serviceAreas]
      .filter(Boolean)
      .join(', '),
    profileDetails.enterpriseCategory,
    profileDetails.udyamStatus,
    profileDetails.startupRecognition,
    profileDetails.oemDealerStatus,
    ...profile.certifications.selected,
    ...profile.certifications.custom,
    financialInformation.annualTurnoverRange,
    financialInformation.yearsOfExperience
      ? `${financialInformation.yearsOfExperience} years experience`
      : '',
    profileDetails.previousGovernmentTenderExperience,
    profileDetails.previousGovernmentTenderDetails,
    ...profileDetails.languages,
    ...productsServices.productKeywords,
  ]
  const uniqueFields = [...new Set(fields.map((value) => value.trim()).filter(Boolean))]
  return uniqueFields.join('\n').slice(0, 9000)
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
          profile.profileDetails.manufacturingSector.trim() &&
          profile.profileDetails.productDetails.some(
            (product) => product.name.trim() && product.category.trim(),
          ),
      ),
      guidance: 'Choose an industry and sector, then add a product name and category.',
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
    {
      key: 'profileDetails',
      label: 'Additional business details',
      required: false,
      complete: Boolean(
        profile.profileDetails.rawMaterials.length
          || profile.profileDetails.manufacturingCapabilities.length
          || profile.profileDetails.serviceAreas.length
          || profile.profileDetails.languages.length
          || profile.profileDetails.udyamStatus
          || profile.profileDetails.enterpriseCategory
          || profile.profileDetails.startupRecognition
          || profile.profileDetails.oemDealerStatus
          || profile.profileDetails.previousGovernmentTenderExperience,
      ),
      guidance: 'Add optional registrations, capabilities, languages, or service areas.',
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
  const details = profile.profileDetails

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
  if (!details.manufacturingSector.trim()) {
    errors.manufacturingSector = 'Enter the manufacturing sector.'
  }
  if (!productsServices.businessCategory.trim()) {
    errors.businessCategory = 'Enter a business category.'
  }
  if (!details.productDetails.length) {
    errors.productDetails = 'Add at least one product with its exact name and category.'
  }
  details.productDetails.forEach((product, index) => {
    if (!product.name.trim()) {
      errors[`productDetails_${index}_name`] = 'Enter the exact product name.'
    }
    if (!product.category.trim()) {
      errors[`productDetails_${index}_category`] = 'Enter the product category.'
    }
    if (product.name.length > 200 || product.category.length > 200
      || product.specifications.length > 1000) {
      errors[`productDetails_${index}_specifications`] =
        'Product details must be shorter than the allowed limits.'
    }
  })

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
  const details = profile.profileDetails
  const capacity =
    financialInformation.manufacturingCapacity === ''
      ? null
      : Number(financialInformation.manufacturingCapacity)

  // Turnover is collected as a range and cannot be truthfully mapped to the schema's numeric amount.
  return {
    business_name: businessInformation.legalName.trim(),
    business_type: businessInformation.businessType || null,
    year_established: businessInformation.yearEstablished
      ? Number(businessInformation.yearEstablished)
      : null,
    udyam_registration_number:
      businessInformation.udyamRegistrationNumber.trim() || null,
    gstin: businessInformation.gstin.trim() || null,
    website: businessInformation.website.trim() || null,
    location: [location.fullAddress, location.city, location.pinCode]
      .filter(Boolean)
      .join(', '),
    district: location.district.trim() || null,
    state: location.state || null,
    city: location.city.trim() || null,
    pin_code: location.pinCode.trim() || null,
    full_address: location.fullAddress.trim() || null,
    description: profile.description.trim() || null,
    products: details.productDetails.length
      ? details.productDetails.map((product) => product.name.trim()).filter(Boolean)
      : [...productsServices.products],
    industry: productsServices.industry || null,
    business_category: productsServices.businessCategory.trim() || null,
    services_offered: productsServices.servicesOffered.trim() || null,
    product_keywords: [...productsServices.productKeywords],
    years_of_experience:
      financialInformation.yearsOfExperience === ''
        ? null
        : Number(financialInformation.yearsOfExperience),
    annual_turnover_range: financialInformation.annualTurnoverRange || null,
    employee_count_range: financialInformation.employeeCount || null,
    certifications: [...profile.certifications.selected],
    custom_certifications: [...profile.certifications.custom],
    monthly_production_capacity: capacity,
    monthly_production_capacity_unit:
      financialInformation.manufacturingCapacityUnit.trim() || null,
    profile_details: {
      manufacturingSector: details.manufacturingSector.trim(),
      productDetails: details.productDetails.map((product) => ({
        name: product.name.trim(),
        category: product.category.trim(),
        specifications: product.specifications.trim(),
      })),
      rawMaterials: [...details.rawMaterials],
      manufacturingCapabilities: [...details.manufacturingCapabilities],
      serviceAreas: [...details.serviceAreas],
      udyamStatus: details.udyamStatus,
      enterpriseCategory: details.enterpriseCategory,
      startupRecognition: details.startupRecognition,
      oemDealerStatus: details.oemDealerStatus,
      previousGovernmentTenderExperience: details.previousGovernmentTenderExperience,
      previousGovernmentTenderDetails: details.previousGovernmentTenderDetails.trim(),
      languages: [...details.languages],
    },
  }
}

export function fromBusinessesTableRecord(record) {
  const profile = createEmptyBusinessProfile()
  if (!record) return profile
  const details = record.profile_details && typeof record.profile_details === 'object'
    ? record.profile_details
    : {}
  const storedProducts = Array.isArray(record.products) ? [...record.products] : []
  const productDetails = Array.isArray(details.productDetails)
    ? details.productDetails.map((product) => ({
      name: product.name ?? '',
      category: product.category ?? '',
      specifications: product.specifications ?? '',
    }))
    : storedProducts.map((name) => ({ name, category: '', specifications: '' }))
  const products = storedProducts.length
    ? storedProducts
    : productDetails.map((product) => product.name).filter(Boolean)

  return {
    businessInformation: {
      legalName: record.business_name ?? '',
      businessType: record.business_type ?? '',
      yearEstablished: record.year_established == null
        ? ''
        : String(record.year_established),
      udyamRegistrationNumber: record.udyam_registration_number ?? '',
      gstin: record.gstin ?? '',
      website: record.website ?? '',
    },
    location: {
      state: record.state ?? '',
      district: record.district ?? '',
      city: record.city ?? '',
      pinCode: record.pin_code ?? '',
      fullAddress: record.full_address ?? record.location ?? '',
    },
    productsServices: {
      industry: record.industry ?? '',
      businessCategory: record.business_category ?? '',
      products,
      productInput: '',
      servicesOffered: record.services_offered ?? '',
      productKeywords: Array.isArray(record.product_keywords)
        ? [...record.product_keywords]
        : [],
      keywordInput: '',
    },
    financialInformation: {
      annualTurnoverRange: record.annual_turnover_range ?? '',
      yearsOfExperience: record.years_of_experience == null
        ? ''
        : String(record.years_of_experience),
      employeeCount: record.employee_count_range ?? '',
      manufacturingCapacity: record.monthly_production_capacity == null
        ? ''
        : String(record.monthly_production_capacity),
      manufacturingCapacityUnit: record.monthly_production_capacity_unit ?? '',
    },
    certifications: {
      selected: Array.isArray(record.certifications) ? [...record.certifications] : [],
      custom: Array.isArray(record.custom_certifications)
        ? [...record.custom_certifications]
        : [],
      customInput: '',
    },
    profileDetails: {
      ...profile.profileDetails,
      ...details,
      productDetails,
      rawMaterials: Array.isArray(details.rawMaterials) ? [...details.rawMaterials] : [],
      manufacturingCapabilities: Array.isArray(details.manufacturingCapabilities)
        ? [...details.manufacturingCapabilities]
        : [],
      serviceAreas: Array.isArray(details.serviceAreas) ? [...details.serviceAreas] : [],
      languages: Array.isArray(details.languages) ? [...details.languages] : [],
    },
    description: record.description ?? '',
  }
}
