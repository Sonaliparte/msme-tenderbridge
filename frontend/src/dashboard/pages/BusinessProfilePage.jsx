import { useState } from 'react'
import {
  AlertCircle,
  Award,
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  Factory,
  FileText,
  Info,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import FormField from '../profile/components/FormField'
import FormSection from '../profile/components/FormSection'
import ProfileCompletionPanel from '../profile/components/ProfileCompletionPanel'
import ProfilePreviewCard from '../profile/components/ProfilePreviewCard'
import TagInput from '../profile/components/TagInput'
import {
  businessTypes,
  certificationOptions,
  currentYear,
  employeeRanges,
  getProfileCompletion,
  industryOptions,
  indianStatesAndTerritories,
  turnoverRanges,
  validateBusinessProfile,
} from '../profile/businessProfileModel'
import Button from '../../components/Button'

const udyamStatuses = [
  { value: 'registered', label: 'Registered' },
  { value: 'not-registered', label: 'Not registered' },
  { value: 'not-sure', label: 'Not sure' },
]
const enterpriseCategories = [
  { value: 'micro', label: 'Micro' },
  { value: 'small', label: 'Small' },
  { value: 'medium', label: 'Medium' },
  { value: 'not-classified', label: 'Not classified / not sure' },
]
const recognitionStatuses = [
  { value: 'recognized', label: 'Recognized' },
  { value: 'not-recognized', label: 'Not recognized' },
  { value: 'not-sure', label: 'Not sure' },
]
const oemDealerStatuses = [
  { value: 'oem', label: 'OEM / manufacturer' },
  { value: 'authorized-dealer', label: 'Authorized dealer' },
  { value: 'both', label: 'OEM and authorized dealer' },
  { value: 'neither', label: 'Neither' },
  { value: 'not-sure', label: 'Not sure' },
]
const tenderExperienceStatuses = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
  { value: 'not-sure', label: 'Not sure' },
]

function fieldA11y(id, error, hasHelp = false, required = false) {
  const describedBy = [
    hasHelp ? `${id}-help` : null,
    error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(' ')

  return {
    'aria-describedby': describedBy || undefined,
    'aria-invalid': error ? 'true' : undefined,
    'aria-required': required ? 'true' : undefined,
  }
}

function BusinessProfilePage() {
  const {
    businessProfileError,
    businessProfileLoading,
    businessProfileDraft,
    businessProfileMode,
    cancelBusinessProfile,
    saveBusinessProfile,
    savedBusinessProfile,
    setBusinessProfileDraft,
  } = useOutletContext()
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState(null)
  const [saving, setSaving] = useState(false)
  const [tagInputs, setTagInputs] = useState({
    rawMaterials: '',
    manufacturingCapabilities: '',
    serviceAreas: '',
    languages: '',
  })
  const completion = getProfileCompletion(businessProfileDraft)

  const updateSection = (section, field, value, errorKey) => {
    setBusinessProfileDraft((current) => ({
      ...current,
      [section]: { ...current[section], [field]: value },
    }))
    if (errorKey) {
      setErrors((current) => {
        const next = { ...current }
        delete next[errorKey]
        return next
      })
    }
    setFeedback(null)
  }

  const updateCertifications = (certifications) => {
    setBusinessProfileDraft((current) => ({
      ...current,
      certifications: {
        ...current.certifications,
        ...certifications,
      },
    }))
    setFeedback(null)
  }

  const updateProfileDetails = (field, value, errorKey) => {
    setBusinessProfileDraft((current) => ({
      ...current,
      profileDetails: { ...current.profileDetails, [field]: value },
    }))
    if (errorKey) {
      setErrors((current) => {
        const next = { ...current }
        delete next[errorKey]
        return next
      })
    }
    setFeedback(null)
  }

  const updateProductDetail = (index, field, value) => {
    setBusinessProfileDraft((current) => {
      const productDetails = current.profileDetails.productDetails.map((product, itemIndex) =>
        itemIndex === index ? { ...product, [field]: value } : product,
      )
      return {
        ...current,
        profileDetails: { ...current.profileDetails, productDetails },
        productsServices: {
          ...current.productsServices,
          products: productDetails.map((product) => product.name.trim()).filter(Boolean),
        },
      }
    })
    setErrors((current) => {
      const next = { ...current }
      delete next[`productDetails_${index}_${field}`]
      delete next.productDetails
      return next
    })
    setFeedback(null)
  }

  const addProductDetail = () => {
    setBusinessProfileDraft((current) => ({
      ...current,
      profileDetails: {
        ...current.profileDetails,
        productDetails: [
          ...current.profileDetails.productDetails,
          { name: '', category: '', specifications: '' },
        ],
      },
    }))
    setFeedback(null)
  }

  const removeProductDetail = (index) => {
    setBusinessProfileDraft((current) => {
      const productDetails = current.profileDetails.productDetails.filter(
        (_, itemIndex) => itemIndex !== index,
      )
      return {
        ...current,
        profileDetails: { ...current.profileDetails, productDetails },
        productsServices: {
          ...current.productsServices,
          products: productDetails.map((product) => product.name.trim()).filter(Boolean),
        },
      }
    })
    setErrors((current) => {
      const next = { ...current }
      delete next.productDetails
      return next
    })
    setFeedback(null)
  }

  const handleDescriptionChange = (description) => {
    setBusinessProfileDraft((current) => ({ ...current, description }))
    setErrors((current) => {
      const next = { ...current }
      delete next.description
      return next
    })
    setFeedback(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const nextErrors = validateBusinessProfile(businessProfileDraft)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length) {
      setFeedback({
        type: 'error',
        message: 'Please review the highlighted fields before saving your profile.',
      })
      requestAnimationFrame(() => {
        document.getElementById(Object.keys(nextErrors)[0])?.focus()
      })
      return
    }

    setSaving(true)
    try {
      const result = await saveBusinessProfile(businessProfileDraft)
      setFeedback({
        type: 'success',
        message: result?.mode === 'demo'
          ? 'Your demo profile was saved in this browser only.'
          : 'Your business profile has been saved to your authenticated account.',
        showDiscoverAction: true,
      })
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error.message || 'The business profile could not be saved.',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    cancelBusinessProfile()
    setErrors({})
    setFeedback({
      type: 'info',
      message: savedBusinessProfile
        ? 'Unsaved changes were discarded. Your last saved profile has been restored.'
        : 'The form was cleared. No profile has been saved.',
    })
  }

  const { businessInformation, location, productsServices, financialInformation } =
    businessProfileDraft
  const { profileDetails } = businessProfileDraft

  return (
    <div className="dashboard-page business-profile-page">
      <section className="dashboard-page-intro business-profile-intro">
        <span className="dashboard-eyebrow">
          {businessProfileMode === 'demo' ? 'Demo workspace · Browser saved' : 'Onboarding · Business details'}
        </span>
        <h2>Business Profile</h2>
        <p>
          Tell us about your business so your opportunity workspace can be tailored
          to your manufacturing capabilities.
        </p>
        <div className="profile-session-note">
          <Info aria-hidden="true" />
          {businessProfileLoading
            ? 'Loading your business profile…'
            : businessProfileError
              ? `Using editable demo profile because the account profile could not load: ${businessProfileError}`
              : businessProfileMode === 'demo'
                ? 'This sample profile stays in this browser. Do not enter real Udyam or tax identifiers in demo mode.'
                : 'Your profile is loaded and saved through the authenticated backend under your account.'}
        </div>
      </section>

      {feedback && (
        <div
          className={`profile-feedback profile-feedback--${feedback.type}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 aria-hidden="true" />
          ) : feedback.type === 'error' ? (
            <AlertCircle aria-hidden="true" />
          ) : (
            <Info aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
          {feedback.showDiscoverAction && (
            <Button
              className="profile-feedback-action"
              to="/dashboard/opportunities"
              variant="secondary"
            >
              Discover My Opportunities
              <ArrowRight aria-hidden="true" size={16} />
            </Button>
          )}
        </div>
      )}

      <div className="business-profile-layout">
        <form
          className="business-profile-form"
          noValidate
          onSubmit={handleSubmit}
        >
          <FormSection
            description="Add the details that identify your business."
            icon={Building2}
            id="business-information"
            title="Business Information"
          >
            <div className="profile-form-grid">
              <FormField
                error={errors.legalName}
                id="legalName"
                label="Legal Business Name"
                required
              >
                <input
                  autoComplete="organization"
                  className="profile-input"
                  id="legalName"
                  required
                  onChange={(event) =>
                    updateSection(
                      'businessInformation',
                      'legalName',
                      event.target.value,
                      'legalName',
                    )
                  }
                  placeholder="e.g. Example Manufacturing Pvt. Ltd."
                  value={businessInformation.legalName}
                  {...fieldA11y('legalName', errors.legalName, false, true)}
                />
              </FormField>
              <FormField
                error={errors.businessType}
                id="businessType"
                label="Business Type"
                required
              >
                <select
                  className="profile-select"
                  id="businessType"
                  required
                  onChange={(event) =>
                    updateSection(
                      'businessInformation',
                      'businessType',
                      event.target.value,
                      'businessType',
                    )
                  }
                  value={businessInformation.businessType}
                  {...fieldA11y('businessType', errors.businessType, false, true)}
                >
                  <option value="">Select business type</option>
                  {businessTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </FormField>
              <FormField
                error={errors.yearEstablished}
                help={`Use a year between 1900 and ${currentYear}.`}
                id="yearEstablished"
                label="Year of Establishment"
                required
              >
                <input
                  className="profile-input"
                  id="yearEstablished"
                  inputMode="numeric"
                  max={currentYear}
                  min="1900"
                  required
                  onChange={(event) =>
                    updateSection(
                      'businessInformation',
                      'yearEstablished',
                      event.target.value,
                      'yearEstablished',
                    )
                  }
                  placeholder="e.g. 2012"
                  type="number"
                  value={businessInformation.yearEstablished}
                  {...fieldA11y('yearEstablished', errors.yearEstablished, true, true)}
                />
              </FormField>
              <FormField
                error={errors.udyamRegistrationNumber}
                help="Optional. Do not enter this on a shared device."
                id="udyamRegistrationNumber"
                label="Udyam Registration Number"
              >
                <input
                  autoComplete="off"
                  className="profile-input"
                  id="udyamRegistrationNumber"
                  onChange={(event) =>
                    updateSection(
                      'businessInformation',
                      'udyamRegistrationNumber',
                      event.target.value.toUpperCase(),
                    )
                  }
                  placeholder="Optional registration reference"
                  value={businessInformation.udyamRegistrationNumber}
                  {...fieldA11y('udyamRegistrationNumber', errors.udyamRegistrationNumber, true)}
                />
              </FormField>
              <FormField
                error={errors.gstin}
                help="Optional. Stored only in page memory in this preview."
                id="gstin"
                label="GSTIN"
              >
                <input
                  autoComplete="off"
                  className="profile-input"
                  id="gstin"
                  maxLength="15"
                  onChange={(event) =>
                    updateSection(
                      'businessInformation',
                      'gstin',
                      event.target.value.toUpperCase().replace(/\s/g, ''),
                      'gstin',
                    )
                  }
                  placeholder="15-character GSTIN"
                  value={businessInformation.gstin}
                  {...fieldA11y('gstin', errors.gstin, true)}
                />
              </FormField>
              <FormField
                error={errors.website}
                help="Optional. Include https:// or http://."
                id="website"
                label="Business Website"
              >
                <input
                  autoComplete="url"
                  className="profile-input"
                  id="website"
                  onChange={(event) =>
                    updateSection(
                      'businessInformation',
                      'website',
                      event.target.value,
                      'website',
                    )
                  }
                  placeholder="https://example.com"
                  type="url"
                  value={businessInformation.website}
                  {...fieldA11y('website', errors.website, true)}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection
            description="Use your registered business address for location-based discovery."
            icon={MapPin}
            id="business-location"
            title="Business Location"
          >
            <div className="profile-form-grid">
              <FormField error={errors.state} id="state" label="State / Union Territory" required>
                <select
                  autoComplete="address-level1"
                  className="profile-select"
                  id="state"
                  required
                  onChange={(event) =>
                    updateSection('location', 'state', event.target.value, 'state')
                  }
                  value={location.state}
                  {...fieldA11y('state', errors.state, false, true)}
                >
                  <option value="">Select state or union territory</option>
                  {indianStatesAndTerritories.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </FormField>
              <FormField error={errors.district} id="district" label="District" required>
                <input
                  autoComplete="address-level2"
                  className="profile-input"
                  id="district"
                  required
                  onChange={(event) =>
                    updateSection('location', 'district', event.target.value, 'district')
                  }
                  placeholder="e.g. Pune"
                  value={location.district}
                  {...fieldA11y('district', errors.district, false, true)}
                />
              </FormField>
              <FormField error={errors.city} id="city" label="City" required>
                <input
                  autoComplete="address-level2"
                  className="profile-input"
                  id="city"
                  required
                  onChange={(event) =>
                    updateSection('location', 'city', event.target.value, 'city')
                  }
                  placeholder="e.g. Pimpri-Chinchwad"
                  value={location.city}
                  {...fieldA11y('city', errors.city, false, true)}
                />
              </FormField>
              <FormField
                error={errors.pinCode}
                help="Enter the six-digit Indian postal PIN code."
                id="pinCode"
                label="PIN Code"
                required
              >
                <input
                  autoComplete="postal-code"
                  className="profile-input"
                  id="pinCode"
                  inputMode="numeric"
                  maxLength="6"
                  required
                  onChange={(event) =>
                    updateSection(
                      'location',
                      'pinCode',
                      event.target.value.replace(/\D/g, '').slice(0, 6),
                      'pinCode',
                    )
                  }
                  placeholder="6-digit PIN"
                  value={location.pinCode}
                  {...fieldA11y('pinCode', errors.pinCode, true, true)}
                />
              </FormField>
              <div className="profile-form-grid__full">
                <FormField
                  error={errors.fullAddress}
                  id="fullAddress"
                  label="Full Business Address"
                  required
                >
                  <textarea
                    autoComplete="street-address"
                    className="profile-textarea profile-textarea--compact"
                    id="fullAddress"
                    required
                    onChange={(event) =>
                      updateSection(
                        'location',
                        'fullAddress',
                        event.target.value,
                        'fullAddress',
                      )
                    }
                    placeholder="Building, street, area, and any other address details"
                    rows="3"
                    value={location.fullAddress}
                    {...fieldA11y('fullAddress', errors.fullAddress, false, true)}
                  />
                </FormField>
              </div>
              <div className="profile-form-grid__full">
                <TagInput
                  help="Add states or regions where your business can deliver or provide services."
                  id="serviceAreas"
                  inputValue={tagInputs.serviceAreas}
                  label="Service Areas"
                  onChange={(values) => updateProfileDetails('serviceAreas', values)}
                  onInputValueChange={(value) =>
                    setTagInputs((current) => ({ ...current, serviceAreas: value }))
                  }
                  placeholder="e.g. Maharashtra, Goa"
                  values={profileDetails.serviceAreas}
                />
              </div>
            </div>
          </FormSection>

          <FormSection
            description="Add the manufacturing sector, exact product names, product categories, and specifications."
            icon={Factory}
            id="products-services"
            title="Products and Services"
          >
            <div className="profile-form-grid">
              <FormField error={errors.industry} id="industry" label="Main Industry" required>
                <select
                  className="profile-select"
                  id="industry"
                  required
                  onChange={(event) =>
                    updateSection(
                      'productsServices',
                      'industry',
                      event.target.value,
                      'industry',
                    )
                  }
                  value={productsServices.industry}
                  {...fieldA11y('industry', errors.industry, false, true)}
                >
                  <option value="">Select main industry</option>
                  {industryOptions.map((industry) => (
                    <option key={industry} value={industry}>{industry}</option>
                  ))}
                </select>
              </FormField>
              <FormField
                error={errors.manufacturingSector}
                id="manufacturingSector"
                label="Manufacturing Sector"
                required
              >
                <input
                  className="profile-input"
                  id="manufacturingSector"
                  onChange={(event) =>
                    updateProfileDetails(
                      'manufacturingSector',
                      event.target.value,
                      'manufacturingSector',
                    )
                  }
                  placeholder="e.g. Water management and industrial pumps"
                  required
                  value={profileDetails.manufacturingSector}
                  {...fieldA11y('manufacturingSector', errors.manufacturingSector, false, true)}
                />
              </FormField>
              <FormField
                error={errors.businessCategory}
                id="businessCategory"
                label="Business Category"
                required
              >
                <input
                  className="profile-input"
                  id="businessCategory"
                  required
                  onChange={(event) =>
                    updateSection(
                      'productsServices',
                      'businessCategory',
                      event.target.value,
                      'businessCategory',
                    )
                  }
                  placeholder="e.g. Pump manufacturer"
                  value={productsServices.businessCategory}
                  {...fieldA11y('businessCategory', errors.businessCategory, false, true)}
                />
              </FormField>
              <div className="profile-form-grid__full">
                <div className="product-details-editor">
                  <div className="product-details-heading">
                    <div>
                      <strong>Manufactured Products</strong>
                      <p className="profile-field-help">
                        Enter the exact name and category. Specifications are optional.
                      </p>
                    </div>
                    <Button onClick={addProductDetail} size="small" type="button" variant="secondary">
                      <Plus aria-hidden="true" size={15} />
                      Add Product
                    </Button>
                  </div>
                  {errors.productDetails && (
                    <p className="profile-field-error" role="alert">{errors.productDetails}</p>
                  )}
                  {profileDetails.productDetails.map((product, index) => {
                    const nameError = errors[`productDetails_${index}_name`]
                    const categoryError = errors[`productDetails_${index}_category`]
                    const specificationError =
                      errors[`productDetails_${index}_specifications`]
                    const productId = `product-${index}`
                    return (
                      <div className="product-detail-row" key={`product-${index}`}>
                        <FormField
                          error={nameError}
                          id={`${productId}-name`}
                          label="Exact Product Name"
                          required
                        >
                          <input
                            className="profile-input"
                            id={`${productId}-name`}
                            maxLength="200"
                            onChange={(event) =>
                              updateProductDetail(index, 'name', event.target.value)
                            }
                            placeholder="e.g. Industrial water pump"
                            value={product.name}
                            {...fieldA11y(`${productId}-name`, nameError, false, true)}
                          />
                        </FormField>
                        <FormField
                          error={categoryError}
                          id={`${productId}-category`}
                          label="Product Category"
                          required
                        >
                          <input
                            className="profile-input"
                            id={`${productId}-category`}
                            maxLength="200"
                            onChange={(event) =>
                              updateProductDetail(index, 'category', event.target.value)
                            }
                            placeholder="e.g. Centrifugal pumps"
                            value={product.category}
                            {...fieldA11y(`${productId}-category`, categoryError, false, true)}
                          />
                        </FormField>
                        <div className="profile-form-grid__full">
                          <FormField
                            error={specificationError}
                            id={`${productId}-specifications`}
                            label="Product Specifications"
                          >
                            <textarea
                              className="profile-textarea profile-textarea--compact"
                              id={`${productId}-specifications`}
                              maxLength="1000"
                              onChange={(event) =>
                                updateProductDetail(index, 'specifications', event.target.value)
                              }
                              placeholder="Materials, models, dimensions, ratings, or other exact specifications"
                              rows="2"
                              value={product.specifications}
                              {...fieldA11y(
                                `${productId}-specifications`,
                                specificationError,
                              )}
                            />
                          </FormField>
                        </div>
                        <Button
                          aria-label={`Remove product ${product.name || index + 1}`}
                          onClick={() => removeProductDetail(index)}
                          size="small"
                          type="button"
                          variant="ghost"
                        >
                          <Trash2 aria-hidden="true" size={15} />
                          Remove
                        </Button>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="profile-form-grid__full">
                <FormField
                  help="Optional. Include installation, maintenance, or other services."
                  id="servicesOffered"
                  label="Services Offered"
                >
                  <textarea
                    className="profile-textarea profile-textarea--compact"
                    id="servicesOffered"
                    onChange={(event) =>
                      updateSection(
                        'productsServices',
                        'servicesOffered',
                        event.target.value,
                      )
                    }
                    placeholder="Describe services your business provides"
                    rows="3"
                    value={productsServices.servicesOffered}
                    {...fieldA11y('servicesOffered', undefined, true)}
                  />
                </FormField>
              </div>
              <div className="profile-form-grid__full">
                <TagInput
                  help="Add materials used in your products. Press Enter or use Add."
                  id="rawMaterials"
                  inputValue={tagInputs.rawMaterials}
                  label="Raw Materials"
                  onChange={(values) => updateProfileDetails('rawMaterials', values)}
                  onInputValueChange={(value) =>
                    setTagInputs((current) => ({ ...current, rawMaterials: value }))
                  }
                  placeholder="e.g. Stainless steel, polypropylene"
                  values={profileDetails.rawMaterials}
                />
              </div>
              <div className="profile-form-grid__full">
                <TagInput
                  help="Add processes or equipment capabilities relevant to your work."
                  id="manufacturingCapabilities"
                  inputValue={tagInputs.manufacturingCapabilities}
                  label="Manufacturing Capabilities"
                  onChange={(values) =>
                    updateProfileDetails('manufacturingCapabilities', values)
                  }
                  onInputValueChange={(value) =>
                    setTagInputs((current) => ({
                      ...current,
                      manufacturingCapabilities: value,
                    }))
                  }
                  placeholder="e.g. CNC machining, pump assembly, testing"
                  values={profileDetails.manufacturingCapabilities}
                />
              </div>
              <div className="profile-form-grid__full">
                <TagInput
                  help="Keywords can help describe product types, materials, and capabilities."
                  id="productKeywords"
                  inputValue={productsServices.keywordInput}
                  label="Product Keywords"
                  onChange={(productKeywords) => {
                    updateSection(
                      'productsServices',
                      'productKeywords',
                      productKeywords,
                    )
                    updateSection('productsServices', 'keywordInput', '')
                  }}
                  onInputValueChange={(value) =>
                    updateSection('productsServices', 'keywordInput', value)
                  }
                  placeholder="e.g. water treatment, pumps, stainless steel"
                  values={productsServices.productKeywords}
                />
              </div>
            </div>
          </FormSection>

          <FormSection
            description="Select ranges where exact figures are not needed. The selected ranges are saved with your business profile."
            icon={Banknote}
            id="financial-information"
            title="Financial Information"
          >
            <div className="profile-form-grid">
              <FormField
                error={errors.annualTurnoverRange}
                help="Select a range. It is not converted into an exact amount."
                id="annualTurnoverRange"
                label="Annual Turnover (INR)"
                required
              >
                <select
                  className="profile-select"
                  id="annualTurnoverRange"
                  required
                  onChange={(event) =>
                    updateSection(
                      'financialInformation',
                      'annualTurnoverRange',
                      event.target.value,
                      'annualTurnoverRange',
                    )
                  }
                  value={financialInformation.annualTurnoverRange}
                  {...fieldA11y('annualTurnoverRange', errors.annualTurnoverRange, true, true)}
                >
                  <option value="">Select annual turnover range</option>
                  {turnoverRanges.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </FormField>
              <FormField
                error={errors.yearsOfExperience}
                id="yearsOfExperience"
                label="Years of Business Experience"
                required
              >
                <input
                  className="profile-input"
                  id="yearsOfExperience"
                  max="100"
                  min="0"
                  required
                  onChange={(event) =>
                    updateSection(
                      'financialInformation',
                      'yearsOfExperience',
                      event.target.value,
                      'yearsOfExperience',
                    )
                  }
                  placeholder="e.g. 8"
                  type="number"
                  value={financialInformation.yearsOfExperience}
                  {...fieldA11y('yearsOfExperience', errors.yearsOfExperience, false, true)}
                />
              </FormField>
              <FormField error={errors.employeeCount} id="employeeCount" label="Employee Count" required>
                <select
                  className="profile-select"
                  id="employeeCount"
                  required
                  onChange={(event) =>
                    updateSection(
                      'financialInformation',
                      'employeeCount',
                      event.target.value,
                      'employeeCount',
                    )
                  }
                  value={financialInformation.employeeCount}
                  {...fieldA11y('employeeCount', errors.employeeCount, false, true)}
                >
                  <option value="">Select employee range</option>
                  {employeeRanges.map((range) => (
                    <option key={range} value={range}>{range}</option>
                  ))}
                </select>
              </FormField>
              <FormField
                error={errors.manufacturingCapacity}
                help="Optional. Enter a number, then provide its unit."
                id="manufacturingCapacity"
                label="Manufacturing Capacity"
              >
                <input
                  className="profile-input"
                  id="manufacturingCapacity"
                  min="0"
                  onChange={(event) =>
                    updateSection(
                      'financialInformation',
                      'manufacturingCapacity',
                      event.target.value,
                      'manufacturingCapacity',
                    )
                  }
                  placeholder="e.g. 500"
                  step="any"
                  type="number"
                  value={financialInformation.manufacturingCapacity}
                  {...fieldA11y('manufacturingCapacity', errors.manufacturingCapacity, true)}
                />
              </FormField>
              <FormField
                error={errors.manufacturingCapacityUnit}
                help="e.g. pieces per month, kilograms per week"
                id="manufacturingCapacityUnit"
                label="Manufacturing Capacity Unit"
              >
                <input
                  className="profile-input"
                  id="manufacturingCapacityUnit"
                  onChange={(event) =>
                    updateSection(
                      'financialInformation',
                      'manufacturingCapacityUnit',
                      event.target.value,
                      'manufacturingCapacityUnit',
                    )
                  }
                  placeholder="Enter unit"
                  value={financialInformation.manufacturingCapacityUnit}
                  {...fieldA11y('manufacturingCapacityUnit', errors.manufacturingCapacityUnit, true)}
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection
            description="Add standards and registrations that apply to your business."
            icon={Award}
            id="certifications"
            title="Certifications"
          >
            <div aria-label="Available certifications" className="certification-options">
              {certificationOptions.map((certification) => (
                <label className="certification-option" key={certification}>
                  <input
                    checked={businessProfileDraft.certifications.selected.includes(certification)}
                    onChange={(event) => {
                      const selected = businessProfileDraft.certifications.selected
                      updateCertifications({
                        selected: event.target.checked
                          ? [...selected, certification]
                          : selected.filter((item) => item !== certification),
                      })
                    }}
                    type="checkbox"
                  />
                  <span className="custom-checkbox">
                    <CheckCircle2 aria-hidden="true" />
                  </span>
                  <span>{certification}</span>
                </label>
              ))}
            </div>
            <p className="profile-field-help certification-help">
              Optional. Select any listed items or add another certification below.
            </p>
            <div className="profile-form-grid__full certification-custom-input">
              <TagInput
                help="Custom certifications are included with the selected items."
                id="customCertifications"
                inputValue={businessProfileDraft.certifications.customInput}
                label="Other Certifications"
                onChange={(custom) => {
                  updateCertifications({ custom })
                  updateCertifications({ customInput: '' })
                }}
                onInputValueChange={(customInput) =>
                  updateCertifications({ customInput })
                }
                placeholder="e.g. Safety or quality certification"
                values={businessProfileDraft.certifications.custom}
              />
            </div>
          </FormSection>

          <FormSection
            description="Select the applicable status or mark it as unknown. Do not treat these selections as verified eligibility."
            icon={Award}
            id="business-status"
            title="Registrations and Business Status"
          >
            <div className="profile-form-grid">
              <FormField id="udyamStatus" label="Udyam / MSME Registration">
                <select
                  className="profile-select"
                  id="udyamStatus"
                  onChange={(event) =>
                    updateProfileDetails('udyamStatus', event.target.value)
                  }
                  value={profileDetails.udyamStatus}
                >
                  <option value="">Select status</option>
                  {udyamStatuses.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </FormField>
              <FormField id="enterpriseCategory" label="MSME Enterprise Category">
                <select
                  className="profile-select"
                  id="enterpriseCategory"
                  onChange={(event) =>
                    updateProfileDetails('enterpriseCategory', event.target.value)
                  }
                  value={profileDetails.enterpriseCategory}
                >
                  <option value="">Select category</option>
                  {enterpriseCategories.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </FormField>
              <FormField id="startupRecognition" label="Startup Recognition">
                <select
                  className="profile-select"
                  id="startupRecognition"
                  onChange={(event) =>
                    updateProfileDetails('startupRecognition', event.target.value)
                  }
                  value={profileDetails.startupRecognition}
                >
                  <option value="">Select status</option>
                  {recognitionStatuses.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </FormField>
              <FormField id="oemDealerStatus" label="OEM / Dealer Status">
                <select
                  className="profile-select"
                  id="oemDealerStatus"
                  onChange={(event) =>
                    updateProfileDetails('oemDealerStatus', event.target.value)
                  }
                  value={profileDetails.oemDealerStatus}
                >
                  <option value="">Select status</option>
                  {oemDealerStatuses.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </FormField>
              <FormField
                id="previousGovernmentTenderExperience"
                label="Previous Government Tender Experience"
              >
                <select
                  className="profile-select"
                  id="previousGovernmentTenderExperience"
                  onChange={(event) =>
                    updateProfileDetails(
                      'previousGovernmentTenderExperience',
                      event.target.value,
                    )
                  }
                  value={profileDetails.previousGovernmentTenderExperience}
                >
                  <option value="">Select status</option>
                  {tenderExperienceStatuses.map(({ value, label }) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </FormField>
              <div className="profile-form-grid__full">
                <FormField
                  help="Optional. Do not enter confidential contract information."
                  id="previousGovernmentTenderDetails"
                  label="Tender Experience Details"
                >
                  <textarea
                    className="profile-textarea profile-textarea--compact"
                    id="previousGovernmentTenderDetails"
                    maxLength="1000"
                    onChange={(event) =>
                      updateProfileDetails(
                        'previousGovernmentTenderDetails',
                        event.target.value,
                      )
                    }
                    placeholder="Describe relevant government tender work at a high level"
                    rows="3"
                    value={profileDetails.previousGovernmentTenderDetails}
                  />
                </FormField>
              </div>
              <div className="profile-form-grid__full">
                <TagInput
                  help="Add languages used for your business descriptions and customer communication."
                  id="businessLanguages"
                  inputValue={tagInputs.languages}
                  label="Languages"
                  onChange={(values) => updateProfileDetails('languages', values)}
                  onInputValueChange={(value) =>
                    setTagInputs((current) => ({ ...current, languages: value }))
                  }
                  placeholder="e.g. Marathi, Hindi, English"
                  values={profileDetails.languages}
                />
              </div>
            </div>
          </FormSection>

          <FormSection
            description="Write naturally in any of 22 languages total, including English. A clear description helps people understand what your business can do."
            icon={FileText}
            id="business-description"
            title="Describe your business in your own language."
          >
            <p className="description-supporting-text">
              You can describe your products, manufacturing capabilities and services
              in any of 22 languages total, including English.
            </p>
            <FormField
              error={errors.description}
              help="Mention the products you make, materials or processes you work with, and services you provide. Avoid sensitive personal or financial details."
              id="description"
              label="Business Description"
              required
            >
              <textarea
                className="profile-textarea profile-business-description"
                id="description"
                maxLength="1000"
                required
                onChange={(event) => handleDescriptionChange(event.target.value)}
                placeholder="We manufacture industrial water pumps and supply equipment for water treatment plants..."
                rows="7"
                value={businessProfileDraft.description}
                {...fieldA11y('description', errors.description, true, true)}
              />
            </FormField>
            <div className="description-character-count">
              <span>{businessProfileDraft.description.trim().length < 30
                ? 'Add at least 30 characters'
                : 'Description length looks good'}</span>
              <span>{businessProfileDraft.description.length} / 1000</span>
            </div>
          </FormSection>

          <div className="profile-form-actions">
            <p>
              {businessProfileMode === 'demo'
                ? 'Demo changes are saved in this browser only.'
                : 'Account changes are sent to the authenticated backend.'}
            </p>
            <div>
              <Button onClick={handleCancel} type="button" variant="secondary">
                <RotateCcw aria-hidden="true" size={16} />
                Cancel
              </Button>
              <Button disabled={saving || businessProfileLoading} type="submit">
                <Save aria-hidden="true" size={16} />
                {saving ? 'Saving…' : 'Save Profile'}
              </Button>
            </div>
          </div>
        </form>

        <aside className="business-profile-aside">
          <ProfileCompletionPanel completion={completion} />
          <ProfilePreviewCard
            demoMode={businessProfileMode === 'demo'}
            profile={businessProfileDraft}
          />
          <div className="profile-privacy-note">
            <Info aria-hidden="true" />
            <p>
              {businessProfileMode === 'demo'
                ? 'Demo profile data is stored in this browser and is not encrypted. Use sample values only; do not enter real registration or tax identifiers.'
                : 'Account profile data is sent through the authenticated backend and protected by database row-level security.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default BusinessProfilePage
