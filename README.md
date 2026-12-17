# TenderBridge

### Describe your business. Discover your opportunities.

*Built for the BharatGen Embeddathon 2026*

---
Presentation link: [TenderBridge.pptx](https://github.com/user-attachments/files/36494449/TenderBridge.pptx)

> **TenderBridge helps small Indian manufacturers find government tenders that fit their business, in their own language, and shows what they are missing before they apply.**

> "The government buys a lot from small manufacturers, but most owners never find the right tenders. They are spread across portals, written in long English documents, and the eligibility rules are hard to read. With TenderBridge, the owner creates a business profile in their own language. We recommend tenders that match what they actually make, check their profile against the tender's requirements, show what is missing, suggest MSME schemes, and link to the original government source so they can verify everything."
 
**MSME** stands for **Micro, Small and Medium Enterprises**, which is India's name for smaller businesses.

### Who is the customer?
 
Owners and managers of **small manufacturing businesses (MSMEs) in India** who want to sell to the government but find tenders hard to discover and understand.

### How to explain it in 3 steps
 
1. **Create your business profile.** Say what you make, in your own language.
2. **Get recommendations.** See tenders that match your business, with a relevance score.
3. **Check eligibility and verify.** See which requirements you may be missing, then open the original government source to confirm.

---

## Table of contents

1. [What it does](#what-it-does)
2. [How it works](#how-it-works)
3. [Role of BharatGen Param 2 Embedding](#role-of-bharatgen-param-2-embedding)
4. [Architecture](#architecture)
5. [Technology](#technology)
6. [Project status](#project-status)
7. [Getting started](#getting-started)
8. [Security](#security)
9. [Glossary](#glossary)
10. [About this project](#about-this-project)

---

## What it does

| Feature | Description |
|---|---|
| **Multilingual discovery** | Describe your business in any of 22 languages in total, including English. |
| **Semantic tender matching** | Finds tenders by meaning, not only by exact keywords. |
| **Eligibility gap analysis** | Compares business details with structured tender requirements and highlights what needs attention. |
| **Scheme discovery** | Helps businesses find potentially relevant MSME schemes. |
| **Source transparency** | Keeps official tender references and source links available for verification. |

> A relevance score is not a guarantee of eligibility or award. Eligibility results are rule-based guidance and may require verification against the original tender document.

### Illustrative example

> *This example is illustrative. It is not a real tender and not a measured result.*

| | |
|---|---|
| **Business says (Marathi)** | आम्ही स्टील फॅब्रिकेशन, औद्योगिक शेड आणि लोखंडी रचना तयार करतो. |
| **Meaning (for readers)** | We make steel fabrication, industrial sheds and iron structures. |
| **Matches an English tender like** | "Supply and Erection of Fabricated Steel Structures" |
| **Why** | The two texts mean similar things, even though they share no words and are in different languages. |

---

## How it works

1. A business owner describes their products, services and capabilities.
2. **Param 2 Embedding** converts the description into a vector (a list of numbers that captures meaning).
3. TenderBridge compares that vector with the indexed tender-document vectors.
4. Relevant tenders and their source information are shown.
5. A **deterministic rules engine** compares the available business details with the tender requirements.

---

## Role of BharatGen Param 2 Embedding

TenderBridge uses Param 2 Embedding for **vector generation and cross-language semantic matching**.

| Param 2 does | Param 2 does not |
|---|---|
| Returns embeddings (2048-dimensional vectors) | Translate documents |
| Enables matching across languages | Generate explanations |
| | Decide legal eligibility |

Eligibility checks are performed by **application rules**, not by the model.

---

## Architecture

```
                 ┌────────────────────────┐
                 │        Frontend        │
                 │ React · Vite · Tailwind│
                 └───────────┬────────────┘
                             │ REST
                 ┌───────────▼────────────┐        ┌───────────────────────┐
                 │        Backend         │ embed  │  BharatGen Param 2    │
                 │    Node.js · Express   ├───────►│  Embedding API        │
                 │  ┌──────────────────┐  │ text   │  (2048-d vectors)     │
                 │  │ Rules engine     │  │        └───────────────────────┘
                 │  │ (eligibility)    │  │
                 │  └──────────────────┘  │        ┌───────────────────────┐
                 │                        ├───────►│ Supabase PostgreSQL   │
                 └────────────────────────┘ vector │ + pgvector            │
                                            search └───────────▲───────────┘
                 ┌────────────────────────┐                    │
                 │    PDF extraction      ├────────────────────┘
                 │  Python · PyMuPDF      │  tender text and requirements
                 └────────────────────────┘
```

---

## Technology

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| Database | Supabase PostgreSQL, pgvector |
| Embeddings | BharatGen Param 2 Embedding |
| PDF extraction | Python, PyMuPDF |

---

## Getting started

The project has separate **frontend** and **backend** applications. Configure their environment variables using the example files and the project setup instructions before running them.

### Manual Supabase setup

1. Apply these SQL files in the Supabase SQL Editor, **in this order**:
   1. `supabase/migrations/20261216230000_tenderbridge_database_foundation.sql`
   2. `supabase/migrations/20261217033000_tender_identity_and_requirements.sql`
   3. `supabase/migrations/20261217090000_tender_requirement_clause_identity.sql`
   4. `supabase/migrations/20261217100000_tender_documents_and_seed_flags.sql`
   5. `supabase/migrations/20261217110000_business_profile_details.sql`

2. Configure environment variables.

   **`backend/.env`**
   - `PARAM_API_KEY`
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (only for seed ingestion)
   - `FRONTEND_ORIGIN` (the exact frontend origin, if the frontend and backend use different origins)

   **`frontend/.env`**
   - `VITE_SUPABASE_URL` (public)
   - `VITE_SUPABASE_ANON_KEY` (public)
   - `VITE_API_BASE_URL` (if the frontend and backend use different origins)

3. From `backend`, validate and do a dry run:

   ```bash
   npm test
   npm run seed:tenders
   ```

   `npm run seed:tenders` performs the default **no-write** dry run.

4. Only after manually applying the migrations and confirming the private backend credentials, explicitly write the five seed records and their requirements:

   ```bash
   npm run seed:tenders -- --execute
   ```

   This command is **not** run automatically by the app or tests.

The Param 2 API uses **2048-dimensional vectors**. The public demo search uses temporary in-memory vectors. Persistent semantic search requires the migrations, tender seed ingestion, and an authenticated search.

---

## Security

- **Never commit** API keys, Supabase service-role keys, or other secrets.
- Keep privileged credentials (`SUPABASE_SERVICE_ROLE_KEY`, `PARAM_API_KEY`) on the **backend only**.
- Only the public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` belong in `frontend/.env`.

---

## Glossary

| Term | Meaning |
|---|---|
| **MSME** | Micro, Small and Medium Enterprises: India's category for smaller businesses, defined by their size. |
| **Tender** | An official notice in which an organisation asks suppliers to offer goods or services. |
| **GeM** | Government e-Marketplace: India's government procurement portal. |
| **Semantic search** | Searching by meaning, not only by matching exact words. |
| **Embedding / vector** | A list of numbers that represents the meaning of a piece of text. Similar meanings give similar numbers. |
| **pgvector** | A PostgreSQL extension that stores vectors and finds the most similar ones quickly. |
| **Eligibility gap analysis** | A comparison of what a tender requires with what a business has, showing what is missing. |
| **Deterministic rules engine** | Fixed, predictable logic (not AI) that checks requirements the same way every time. |
| **Seed records** | Sample tender records used for demonstration. They are not a live feed. |

---

## About this project

TenderBridge explores how Indian-language embedding technology can make public procurement opportunities more discoverable for India's manufacturing MSMEs.

Built for the **BharatGen Embeddathon 2026**.
