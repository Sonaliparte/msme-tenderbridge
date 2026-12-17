TenderBridge
Describe your business. Discover your opportunities.

TenderBridge helps small Indian manufacturing businesses discover relevant government tenders without needing to understand complex tender language or search portals manually.

A business owner can describe what they make or supply in any of 22 languages total, including English. TenderBridge uses BharatGen Param 2 Embedding to find semantically related opportunities, including cross-language matches between business descriptions and tender documents.
Why it matters
Government tenders can be difficult for smaller manufacturers to discover and assess. Relevant opportunities are spread across portals, documents are lengthy, and eligibility conditions can be hard to interpret.

TenderBridge aims to make discovery more accessible by connecting a business's capabilities with relevant tender information and showing the requirements that need attention.
What it does
- Multilingual discovery: Search using a business description in any of 22 languages total, including English.
- Semantic tender matching: Find tenders by meaning, not only exact keywords.
- Eligibility gap analysis: Compare business details with structured tender requirements.
- Scheme discovery: Help businesses find potentially relevant MSME schemes.
- Source transparency: Keep official tender references and source links available for verification.
A relevance score is not a guarantee of eligibility or award. Eligibility results are rule-based guidance and may require verification against the original tender document.

How it works
1. A business owner describes products, services, and capabilities.
2. Param 2 Embedding converts the description into a vector.
3. TenderBridge compares it with indexed tender-document vectors.
4. Relevant tenders and their source information are shown.
5. A deterministic rules engine compares available business details with tender requirements.
Architecture

Technology
Layer	Technology
Frontend	React, Vite, Tailwind CSS
Backend	Node.js, Express
Database	Supabase PostgreSQL, pgvector
Embeddings	BharatGen Param 2 Embedding
PDF extraction	Python, PyMuPDF
Role of Param 2
TenderBridge uses Param 2 Embedding for vector generation and cross-language semantic matching. The model returns embeddings; it does not translate documents, generate explanations, or decide legal eligibility. Eligibility checks are performed by application rules.
Project status
The public demo bundles the five existing GeM seed records into the frontend build, so browsing and all dashboard pages work without login or Supabase. These are seed records, not a live feed. Demo profiles, saved tenders, and search preferences are stored in the browser only; use sample values and do not enter real registration or tax identifiers in demo mode. Authenticated account writes continue to use the protected backend APIs. After saving a profile, Discover My Opportunities sends a structured profile query to the existing backend Param 2 demo-search endpoint. Tender results include source excerpts, relevance scores, and conservative comparisons against extracted requirements; these are not eligibility decisions. No verified scheme dataset is connected, so scheme recommendations remain empty rather than illustrative. Param 2 search requires the backend and its private `PARAM_API_KEY`; tender vectors are cached in backend memory. Do not treat demo data as a live GeM feed or as proof of persistent vector storage or Supabase writes.

Tender records and deadlines must always be checked against the original government portal. Seed/demo records should not be treated as confirmation that a tender is currently open.
Getting started
The project has separate frontend and backend applications. Configure their environment variables using the example files and the project setup instructions before running them.

Never commit API keys, Supabase service-role keys, or other secrets. Keep privileged credentials on the backend only.

Manual Supabase setup
1. Apply these SQL files in Supabase SQL Editor, in this order:
   - supabase/migrations/20261216230000_tenderbridge_database_foundation.sql
   - supabase/migrations/20261217033000_tender_identity_and_requirements.sql
   - supabase/migrations/20261217090000_tender_requirement_clause_identity.sql
   - supabase/migrations/20261217100000_tender_documents_and_seed_flags.sql
   - supabase/migrations/20261217110000_business_profile_details.sql
   - supabase/migrations/20261217153000_business_profile_search_details.sql
2. Configure backend/.env with PARAM_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY, and (for seed ingestion) SUPABASE_SERVICE_ROLE_KEY. Keep service-role and Param 2 keys backend-only. Configure VITE_API_BASE_URL if the frontend and backend use different origins; in that case, set backend FRONTEND_ORIGIN to the exact frontend origin. Configure only public VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.
3. From backend, run `npm test` and `npm run seed:tenders` to validate the backend and perform the default no-write seed dry-run.
4. Only after manually applying the migrations and confirming the private backend credentials, `npm run seed:tenders -- --execute` explicitly writes the five seed records and their requirements. This command is not run automatically by the app or tests.

The Param 2 API uses 2048-dimensional vectors. The public demo search uses temporary in-memory vectors; persistent semantic search requires the migrations, tender seed ingestion, and an authenticated search.

Matching evaluation
Run `npm run evaluate:demo-search` from `backend` to execute the curated Marathi, Hindi, and English evaluation set against the five bundled tender documents using BharatGen Param 2. This makes real embedding API requests, requires `PARAM_API_KEY`, does not connect to Supabase, and writes measured Precision@3/Precision@5 results to `backend/data/param2-evaluation-results.json`. Labels are manual and the small synthetic evaluation set is illustrative, not a general accuracy benchmark.
Built for BharatGen Embeddathon 2026
TenderBridge explores how Indian-language embedding technology can make public procurement opportunities more discoverable for India's manufacturing MSMEs.