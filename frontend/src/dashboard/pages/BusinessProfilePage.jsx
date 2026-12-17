import { useState } from 'react'
import {
  AlertCircle,
  Award,
  Banknote,
  Building2,
  CheckCircle2,
  Factory,
  FileText,
  Info,
  MapPin,
  RotateCcw,
  Save,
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
    cancelBusinessProfile,
    saveBusinessProfile,
    savedBusinessProfile,
    setBusinessProfileDraft,
  } = useOutletContext()
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState(null)
  const [saving, setSaving] = useState(false)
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
      await saveBusinessProfile(businessProfileDraft)
      setFeedback({
        type: 'success',
        message: 'Your business profile has been saved to your authenticated account.',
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

  return (
    <div className="dashboard-page business-profile-page">
      <section className="dashboard-page-intro business-profile-intro">
        <span className="dashboard-eyebrow">Onboarding · Business details</span>
        <h2>Business Profile</h2>
        <p>
          Tell us about your business so your opportunity workspace can be tailored
          to your manufacturing capabilities.
        </p>
        <div className="profile-session-note">
          <Info aria-hidden="true" />
          {businessProfileLoading
            ? 'Loading your saved business profile…'
            : businessProfileError
              ? `Could not load your saved profile: ${businessProfileError}`
              : 'Your profile is loaded and saved through the backend under your authenticated account.'}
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
            </div>
          </FormSection>

          <FormSection
            description="Describe the products you make and services your team can provide."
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
                <TagInput
                  error={errors.products}
                  help="Add one or more products. Press Enter or use Add."
                  id="products"
                  inputValue={productsServices.productInput}
                  label="Products Manufactured"
                  onChange={(products) => {
                    updateSection('productsServices', 'products', products, 'products')
                    updateSection('productsServices', 'productInput', '')
                  }}
                  onInputValueChange={(value) =>
                    updateSection('productsServices', 'productInput', value)
                  }
                  placeholder="e.g. Industrial water pumps"
                  required
                  values={productsServices.products}
                />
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
            <p>Your changes are sent to the backend when you save.</p>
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
          <ProfilePreviewCard profile={businessProfileDraft} />
          <div className="profile-privacy-note">
            <Info aria-hidden="true" />
            <p>
              The preview reflects this form only. Sensitive profile data is protected
              by the authenticated backend and Supabase row-level security.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default BusinessProfilePage
