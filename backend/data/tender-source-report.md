# GeM PDF extraction and verification report

**Verification date:** 2026-12-17 09:52 IST  
**Input:** Five task-provided PDFs in `C:\Users\sonal\Downloads`  
**Extraction:** PyMuPDF  
**Source verification:** Each local PDF was SHA-256 compared with the corresponding official GeM document endpoint; all five matched byte-for-byte and returned HTTP 200 `application/pdf`.

## Result summary

| GeM bid number | Source PDF | Document title | Buyer | Document deadline (IST) | Current status |
|---|---|---|---|---|---|
| GEM/2026/B/8359667 | GeM-Bidding-10264920.pdf | MT STORES | Indian Army | 17-12-2026 10:00:00 | Unknown |
| GEM/2026/B/8259585 | GeM-Bidding-10149259.pdf | Polypropylene casing for Leakless centrifugal pump | Directorate Of Purchase And Stores | 17-12-2026 10:00:00 | Unknown |
| GEM/2026/B/8329154 | GeM-Bidding-10229736.pdf | Supply of E and M items as per specification document | Delhi Jal Board (DJB) | 17-12-2026 09:00:00 | Unknown |
| GEM/2026/B/8317504 | GeM-Bidding-10216316.pdf | Repair, Maintenance, and Installation of Plant/ Systems/Equipments (Version 2) - Industry Unit; Power House Equipment; Service Provider | Bhakra Beas Management Board | 17-12-2026 09:00:00 | Unknown |
| GEM/2026/B/8344822 | GeM-Bidding-10247995.pdf | TSS BOQ | Indian Army | 14-12-2026 10:00:00 | Unknown |

All five records are in [verified-tenders.json](./verified-tenders.json) and [verified-tenders.csv](./verified-tenders.csv). The official bid number/source-portal pairs and source URLs are unique.

## Extracted requirements and missing details

### GEM/2026/B/8359667 — Indian Army

- Item category lists Adblue Pump Module ATS Silencer, Fuel Filter, LU Release Bearing, Radial Shaft Sealing Ring, V Ribbed Belt, LU Engine Wiring Harness, Propeller Shaft, Air Filter, Rear View Mirror, and Brake Shoe Rear; total quantity is 11.
- Seller documents: `Certificate (Requested in ATC)` and `Compliance of BoQ specification and supporting document`.
- Experience/turnover relaxation is marked `No` for MSE and `No` for Startup.
- The item Specification Document and BOQ Detail Document are referenced as separate “View File” documents and were not part of the supplied PDF. No publication date or estimated value was identified.

### GEM/2026/B/8259585 — Directorate Of Purchase And Stores

- Item: polypropylene injection-moulded casing suitable for Leakless centrifugal pump; the document also states model `LCP – 70`; quantity 4.
- Seller document: `OEM Authorization Certificate`.
- Buyer ATC: vendor must be the OEM or authorized dealer of M/s. Leakless (India) Engineering and submit a valid dealership certificate.
- MSE and Startup experience/turnover relaxation are both marked `Yes | Complete`.
- The Buyer Specification Document is referenced separately; its detailed specification contents were not included. No numeric experience/turnover threshold, publication date, or estimated value was identified.

### GEM/2026/B/8329154 — Delhi Jal Board

- Item categories include double-flanged 50 mm G I pipe, 4 sq mm three-core submersible-motor cable, nut bolts, 50 mm rubber packing, and lowering/lifting submersible pump sets; total quantity 575.
- Minimum average annual turnover: `5 Lakh (s)` for the last 3 financial years.
- Same/similar service experience: `3 Year (s)`.
- Past performance: `50 %`.
- EMD amount: `20000`.
- Buyer ATC includes appropriate registration and similar-work eligibility, a notarized non-debarment/no-relative undertaking, latest ITR/GST/PAN documents, no overdue work certificate, an electrical contractor licence where applicable, rejection of conditional/ambiguous bids, legible mandatory documents, manufacturer/authorized-dealer proof, and approved makes.
- Item Specification Documents are separately referenced and not included. No publication date or estimated bid value was identified.

### GEM/2026/B/8317504 — Bhakra Beas Management Board

- GeM category: repair, maintenance, and installation service for Industry Unit / Power House Equipment; contract period `6 Month(s)`.
- The PDF references three buyer files not included with the supplied document: `1795672706.pdf` (scope of work), `1795672717.pdf` (terms and conditions/deductions), and `1795672803.pdf` (repair-work details).
- The detailed scope, eligibility conditions, and technical requirements in those attachments remain unknown; no requirements were inferred from the category alone.

### GEM/2026/B/8344822 — Indian Army

- BOQ title `TSS BOQ`; items are VANE PUMP, SERVICE KIT, BEARING PIN, ROLLER, and OIL SEAL; total quantity 10. Primary product category is `VANE PUMP`.
- Same/similar service experience: `2 Year (s)`.
- Past performance: 20% of bid quantity in at least one of the last three financial years, supported by relevant contracts.
- Seller documents list `Experience Criteria,Past Performance,Bidder Turnover,Certificate (Requested in ATC)`. A numeric turnover threshold is not stated in the supplied PDF.
- Make in India terms state that only Class-I and Class-II local suppliers are eligible (with the stated MSE exception); the document lists minimum local content of 50% and 20% for Class I and Class II respectively.
- Item Specification Documents and BOQ Detail Document are referenced separately and were not included. No publication date or estimated value was identified.

## Status and deadline cautions

Every seed record has `status: "unknown"`; a verified PDF does not establish a tender’s live status. At the verification time, three document deadlines had elapsed: GEM/2026/B/8329154, GEM/2026/B/8317504, and GEM/2026/B/8344822. They are flagged for review, not marked closed. The two 10:00 deadlines had not yet elapsed at verification. Any portal extension, cancellation, or status change remains unverified.

Detailed field-level extraction status and missing fields are recorded in [pdf-extraction-report.json](./pdf-extraction-report.json). No Supabase connection, migration, ingestion, or Param 2 request was made.
