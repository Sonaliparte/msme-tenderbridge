import records from '../../../backend/data/verified-tenders.json' with { type: 'json' }

export const verifiedDemoTenders = records.map((record) => ({
  id: record.official_tender_reference,
  reference: record.official_tender_reference,
  title: record.title,
  buyer: record.issuing_organization ?? record.department ?? null,
  location: record.location ?? record.state ?? null,
  category: record.product_category ?? null,
  description: record.description ?? null,
  deadline: record.deadline ?? null,
  sourcePortal: record.source_portal,
  sourceUrl: record.source_url,
  verificationDate: record.verification_date ?? null,
  sourceDocumentFilename: record.source_metadata?.source_document_filename ?? null,
  requirements: Array.isArray(record.requirements) ? record.requirements : [],
  missingDetails: Array.isArray(record.source_metadata?.missing_details)
    ? record.source_metadata.missing_details
    : [],
  verificationStatus: record.source_metadata?.official_document_verified === true
    ? 'verified_official_document'
    : 'unverified',
  liveStatus: 'unverified',
  isDemoData: true,
}))
