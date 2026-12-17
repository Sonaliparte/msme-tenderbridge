TenderBridge
Describe your business. Discover your opportunities.

TenderBridge helps small Indian manufacturing businesses discover relevant government tenders without needing to understand complex tender language or search portals manually.

A business owner can describe what they make or supply in Marathi, Hindi, or English. TenderBridge uses BharatGen Param 2 Embedding to find semantically related opportunities, including matches between an Indian-language business description and an English tender document.
Why it matters
Government tenders can be difficult for smaller manufacturers to discover and assess. Relevant opportunities are spread across portals, documents are lengthy, and eligibility conditions can be hard to interpret.

TenderBridge aims to make discovery more accessible by connecting a business's capabilities with relevant tender information and showing the requirements that need attention.
What it does
- Multilingual discovery: Search using a business description in an Indian language or English.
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
TenderBridge is under active development. The frontend and backend foundations, Param 2 API integration, PDF extraction pipeline, and a five-document GeM seed dataset have been prepared. Live database migrations, data ingestion, authenticated end-to-end testing, and complete frontend-to-backend integration are still being verified.

Tender records and deadlines must always be checked against the original government portal. Seed/demo records should not be treated as confirmation that a tender is currently open.
Getting started
The project has separate frontend and backend applications. Configure their environment variables using the example files and the project setup instructions before running them.

Never commit API keys, Supabase service-role keys, or other secrets. Keep privileged credentials on the backend only.
Built for BharatGen Embeddathon 2026
TenderBridge explores how Indian-language embedding technology can make public procurement opportunities more discoverable for India's manufacturing MSMEs.