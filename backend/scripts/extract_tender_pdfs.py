from __future__ import annotations

import argparse
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import urlparse
from zoneinfo import ZoneInfo

try:
    import pymupdf
except ImportError:
    pymupdf = None


REFERENCE_PATTERN = re.compile(r"\bGEM/\d{4}/[BR]/\d+\b", re.IGNORECASE)
URL_PATTERN = re.compile(r"https?://[^\s<>\"')]+", re.IGNORECASE)
DATE_FORMATS = (
    "%d-%m-%Y %I:%M %p",
    "%d-%m-%Y %H:%M",
    "%d/%m/%Y %I:%M %p",
    "%d/%m/%Y %H:%M",
)
CRITERIA_TERMS = (
    "eligibility",
    "eligible",
    "turnover",
    "experience",
    "certification",
    "certificate",
    "iso ",
    "bis ",
    "udyam",
    "msme",
)
CERTIFICATION_TERMS = ("iso ", "bis ", "udyam", "msme", "certification", "certificate")


def extract_pdf_text(pdf_path: Path) -> str:
    if pymupdf is None:
        raise RuntimeError("PyMuPDF is required to extract PDF text")

    with pymupdf.open(str(pdf_path)) as document:
        return "\n".join(page.get_text("text") for page in document)


def _label_value(text: str, labels: tuple[str, ...]) -> str | None:
    label_pattern = "|".join(re.escape(label) for label in labels)
    pattern = re.compile(rf"^\s*(?:{label_pattern})\s*[:\-]\s*(.*?)\s*$", re.IGNORECASE)
    for line in text.splitlines():
        match = pattern.match(line)
        if match and match.group(1).strip():
            return match.group(1).strip()
    return None


def _normalize_date(value: str | None) -> str | None:
    if not value:
        return None

    cleaned = value.strip()
    for date_format in ("%d-%m-%Y", "%d/%m/%Y", "%Y-%m-%d"):
        try:
            return datetime.strptime(cleaned, date_format).date().isoformat()
        except ValueError:
            continue

    try:
        parsed = datetime.fromisoformat(cleaned.replace("Z", "+00:00"))
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=ZoneInfo("Asia/Kolkata"))
        return parsed.astimezone(timezone.utc).isoformat()
    except ValueError:
        pass

    for date_format in DATE_FORMATS:
        try:
            parsed = datetime.strptime(cleaned, date_format)
            return parsed.replace(tzinfo=ZoneInfo("Asia/Kolkata")).astimezone(timezone.utc).isoformat()
        except ValueError:
            continue

    return None


def _official_gem_url(text: str) -> str | None:
    for candidate in URL_PATTERN.findall(text):
        cleaned = candidate.rstrip(".,;:")
        host = (urlparse(cleaned).hostname or "").lower()
        if host == "gem.gov.in" or host.endswith(".gem.gov.in"):
            return cleaned
    return None


def _numeric_amount(value: str | None) -> float | int | None:
    if not value:
        return None
    match = re.search(r"[\d,]+(?:\.\d+)?", value)
    if not match:
        return None
    amount = float(match.group(0).replace(",", ""))
    lowered = value.lower()
    if "crore" in lowered:
        amount *= 10_000_000
    elif "lakh" in lowered or "lac" in lowered:
        amount *= 100_000
    elif "thousand" in lowered:
        amount *= 1_000
    if not amount.is_integer():
        return amount
    return int(amount)


def _matching_lines(text: str, terms: tuple[str, ...]) -> list[str]:
    matches = []
    seen = set()
    for line in text.splitlines():
        cleaned = " ".join(line.split())
        lowered = cleaned.lower()
        if cleaned and any(term in lowered for term in terms) and lowered not in seen:
            matches.append(cleaned)
            seen.add(lowered)
    return matches


def _structured_requirements(lines: list[str]) -> list[dict[str, Any]]:
    requirements = []
    for line in lines:
        lowered = line.lower()
        if re.search(r"\bnot\s+(?:mandatory|required)\b", lowered):
            mandatory = False
        elif re.search(r"\b(mandatory|required|must|shall)\b", lowered):
            mandatory = True
        else:
            continue

        if "turnover" in lowered:
            requirement_type = "turnover"
        elif "experience" in lowered:
            requirement_type = "experience"
        elif any(term in lowered for term in CERTIFICATION_TERMS):
            requirement_type = "certification"
        else:
            requirement_type = "eligibility"

        numeric_value = re.search(r"(?:₹|INR|Rs\.?)\s*([\d,]+(?:\.\d+)?)", line, re.IGNORECASE)
        duration_value = re.search(
            r"\b(\d+(?:\.\d+)?)\s*(years?|months?)\b", line, re.IGNORECASE
        )
        required_value = None
        unit = None
        if numeric_value:
            required_value = numeric_value.group(1).replace(",", "")
            unit = "INR"
        elif duration_value:
            required_value = duration_value.group(1)
            unit = duration_value.group(2).lower()

        requirements.append({
            "requirement_type": requirement_type,
            "description": line,
            "required_value": required_value,
            "unit": unit,
            "is_mandatory": mandatory,
        })
    return requirements


def parse_tender_text(text: str) -> dict[str, Any]:
    reference_match = REFERENCE_PATTERN.search(text)
    raw_publication_date = _label_value(
        text, ("Published Date", "Publication Date", "Bid Published Date")
    )
    raw_deadline = _label_value(
        text, ("Bid End Date", "Bid Submission Deadline", "Last Date for Submission")
    )
    criteria = _matching_lines(text, CRITERIA_TERMS)
    certifications = _matching_lines(text, CERTIFICATION_TERMS)
    status_text = _label_value(text, ("Bid Status", "Tender Status"))
    status = (status_text or "unknown").strip().lower()
    if status not in {"open", "closed", "cancelled", "unknown"}:
        status = "unknown"
    estimated_value_text = _label_value(text, ("Estimated Value", "Estimated Bid Value"))
    emd_amount_text = _label_value(text, ("EMD Amount", "Earnest Money Deposit"))

    return {
        "official_tender_reference": reference_match.group(0) if reference_match else None,
        "title": _label_value(text, ("Bid Title", "Tender Title", "Name of Work")),
        "description": _label_value(text, ("Bid Description", "Tender Description", "Description")),
        "issuing_organization": _label_value(
            text,
            ("Buyer Name", "Buyer Organization", "Buyer Organisation", "Organisation Name"),
        ),
        "department": _label_value(text, ("Department Name", "Department")),
        "product_category": _label_value(
            text, ("Product Category", "Service Category", "Item Category", "Category")
        ),
        "relevant_keywords": [],
        "location": _label_value(text, ("Location", "Place of Delivery")),
        "state": _label_value(text, ("State",)),
        "estimated_value": _numeric_amount(estimated_value_text),
        "estimated_value_source_text": estimated_value_text,
        "emd_amount": _numeric_amount(emd_amount_text),
        "emd_amount_source_text": emd_amount_text,
        "publication_date": _normalize_date(raw_publication_date),
        "publication_date_source_text": raw_publication_date,
        "deadline": _normalize_date(raw_deadline),
        "deadline_source_text": raw_deadline,
        "eligibility_requirements": criteria,
        "turnover_criteria": _matching_lines(text, ("turnover",)),
        "experience_criteria": _matching_lines(text, ("experience",)),
        "required_certifications": certifications,
        "requirements": _structured_requirements(criteria),
        "official_source_url": _official_gem_url(text),
        "status": status,
    }


def _missing_fields(fields: dict[str, Any]) -> list[str]:
    expected = (
        "official_tender_reference",
        "title",
        "description",
        "issuing_organization",
        "product_category",
        "publication_date",
        "deadline",
        "official_source_url",
    )
    missing = [field for field in expected if not fields.get(field)]
    for field in ("eligibility_requirements", "turnover_criteria", "experience_criteria", "required_certifications"):
        if not fields[field]:
            missing.append(field)
    return missing


def inspect_pdf(pdf_path: Path, root: Path) -> dict[str, Any]:
    relative_path = pdf_path.relative_to(root).as_posix()
    try:
        text = extract_pdf_text(pdf_path)
    except Exception as error:
        return {
            "file": relative_path,
            "text_characters": 0,
            "extracted_fields": None,
            "missing_fields": ["all fields; PDF unreadable"],
            "verification_status": "unreadable",
            "extraction_error": type(error).__name__,
        }

    fields = parse_tender_text(text)
    if not text.strip():
        return {
            "file": relative_path,
            "text_characters": 0,
            "extracted_fields": fields,
            "missing_fields": _missing_fields(fields),
            "verification_status": "unreadable",
            "extraction_error": "PDF contains no extractable text",
        }

    enough_to_identify = bool(
        fields["official_tender_reference"]
        and fields["title"]
        and fields["issuing_organization"]
        and fields["description"]
        and fields["official_source_url"]
    )
    return {
        "file": relative_path,
        "text_characters": len(text.strip()),
        "extracted_fields": fields,
        "missing_fields": _missing_fields(fields),
        "verification_status": (
            "document_identified_source_not_live_checked" if enough_to_identify else "incomplete"
        ),
    }


def find_pdf_files(root: Path) -> list[Path]:
    return sorted(
        path for path in root.rglob("*")
        if path.is_file() and path.suffix.lower() == ".pdf"
    )


def build_report(root: Path) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    pdf_files = find_pdf_files(root)
    records = [inspect_pdf(path, root) for path in pdf_files]
    reference_files: dict[str, list[str]] = {}
    for record in records:
        fields = record.get("extracted_fields")
        reference = fields and fields.get("official_tender_reference")
        if reference:
            reference_files.setdefault(reference.upper(), []).append(record["file"])

    duplicates = [
        {"official_tender_reference": reference, "files": files}
        for reference, files in sorted(reference_files.items())
        if len(files) > 1
    ]
    duplicate_references = {
        duplicate["official_tender_reference"].upper() for duplicate in duplicates
    }
    verification_date = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    document_candidates = []
    for record in records:
        fields = record.get("extracted_fields")
        if (
            fields
            and fields.get("official_tender_reference", "").upper() in duplicate_references
        ):
            record["verification_status"] = "duplicate_bid_number"
            continue
        if (
            record["verification_status"] != "document_identified_source_not_live_checked"
        ):
            continue
        record["seed_candidate"] = map_extracted_fields(fields, verification_date)
        document_candidates.append(record)

    report = {
        "scan_status": "complete",
        "pdf_count": len(records),
        "document_candidate_count": len(document_candidates),
        "verified_record_count": 0,
        "duplicate_bid_numbers": duplicates,
        "records": records,
        "note": (
            "Source URLs in local documents were not checked over the network. "
            "Document candidates are excluded from the verified seed until their "
            "official source URLs have been confirmed."
        ),
    }
    return report, []


def map_extracted_fields(fields: dict[str, Any], verification_date: str) -> dict[str, Any]:
    return {
        "official_tender_reference": fields.get("official_tender_reference"),
        "title": fields.get("title"),
        "description": fields.get("description"),
        "department": fields.get("department"),
        "issuing_organization": fields.get("issuing_organization"),
        "product_category": fields.get("product_category"),
        "relevant_keywords": fields.get("relevant_keywords") or [],
        "location": fields.get("location"),
        "state": fields.get("state"),
        "estimated_value": fields.get("estimated_value"),
        "emd_amount": fields.get("emd_amount"),
        "source_portal": "GeM",
        "source_url": fields.get("official_source_url"),
        "publication_date": fields.get("publication_date"),
        "deadline": fields.get("deadline"),
        "verification_date": verification_date,
        "status": fields.get("status") or "unknown",
        "requirements": fields.get("requirements") or [],
    }


def main() -> None:
    project_root = Path(__file__).resolve().parents[2]
    default_report = project_root / "backend" / "data" / "pdf-extraction-report.json"
    default_seed = project_root / "backend" / "data" / "verified-tenders.json"
    parser = argparse.ArgumentParser(description="Inspect local tender PDFs without network access.")
    parser.add_argument("--root", type=Path, default=project_root)
    parser.add_argument("--report", type=Path, default=default_report)
    parser.add_argument("--seed", type=Path, default=default_seed)
    args = parser.parse_args()

    root = args.root.resolve()
    report, verified_records = build_report(root)
    args.report.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    args.seed.write_text(json.dumps(verified_records, indent=2) + "\n", encoding="utf-8")
    print(f"PDF scan complete: {report['pdf_count']} PDF files, {len(verified_records)} verified records")


if __name__ == "__main__":
    main()
