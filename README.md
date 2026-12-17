# TenderBridge

### Describe your business. Discover your opportunities.

*Built for the BharatGen Embeddathon 2026*

---
[TenderBridge.pptx](https://github.com/user-attachments/files/36494449/TenderBridge.pptx)
**The problem.** The Government of India buys a huge range of things from businesses: steel structures, uniforms, machine parts, furniture and much more. Each purchase is announced as a **tender**, which is an official notice that says "we need this, who can supply it?"

India's smaller manufacturers are officially called **MSMEs: Micro, Small and Medium Enterprises**. They could win many of these tenders, but they usually never find them, because:

- Tenders are spread across many websites and portals.
- Tender documents are long, formal and mostly in English.
- A shop-floor owner thinks and speaks in Marathi, Hindi or another Indian language, not in official tender wording.
- The eligibility conditions (turnover, experience, certificates) are hidden deep inside long PDFs.

**What TenderBridge does.** The owner types a short description of their business in their own language, for example *"We make steel structures and industrial sheds."* TenderBridge then:

1. Finds government tenders that **match the meaning** of that description, even if the tender uses completely different words or a different language.
2. Shows **why** each tender matched, through a relevance score.
3. Shows **which tender requirements the business may be missing**, so they know what to fix before applying.
4. Suggests **MSME government schemes** that may be useful.
5. Gives a link to the **original government source**, so everything can be verified.

**In one line:** *TenderBridge is a search engine that understands what your business does, in your own language, and points you to government opportunities that fit.*

### What it is NOT (please read before talking to customers or partners)

- A relevance score is **not** a promise that the business is eligible or will win. It only says the tender is *similar in meaning* to the business.
- The eligibility check is **guidance based on fixed rules**. It must always be verified against the original tender document.
- The public demo currently uses **five sample (seed) tenders**, not a live feed from government portals. Never present a demo tender as currently open.
- TenderBridge does **not** yet cover all government portals.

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

## Project status

**This is a hackathon prototype. Please read this section carefully.**

- The public demo bundles the **five existing GeM seed records** into the frontend build, so displaying them does not require the backend or a database to be running. These are seed records, **not a live feed**.
- Login and registration entry points are temporarily disabled. The old `/login` and `/register` URLs return to the public dashboard.
- **Guest Param 2 search** is available through the backend demo endpoint. It requires the backend and its private `PARAM_API_KEY`. It compares queries with the five seed tenders and caches their document vectors in backend memory.
- Account profile and saved-tender actions remain unavailable to guests.
- Do not treat local test results as proof of a live GeM feed, persistent vector storage, or live Supabase writes.

> Tender records and deadlines must always be checked against the original government portal. Seed/demo records should not be treated as confirmation that a tender is currently open.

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
