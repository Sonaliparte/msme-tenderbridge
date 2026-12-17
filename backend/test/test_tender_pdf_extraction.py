import tempfile
import unittest
from pathlib import Path
import sys
from unittest.mock import patch

import pymupdf

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from extract_tender_pdfs import (
    build_report,
    extract_pdf_text,
    inspect_pdf,
    map_extracted_fields,
    parse_tender_text,
)


class TenderPdfExtractionTests(unittest.TestCase):
    def test_extracts_text_from_a_local_pdf(self):
        with tempfile.TemporaryDirectory(prefix="tender-pdf-test-") as directory:
            pdf_path = Path(directory) / "parser-test.pdf"
            document = pymupdf.open()
            page = document.new_page()
            page.insert_text((72, 72), "Local PDF extraction test; not a tender record")
            document.save(str(pdf_path))
            document.close()

            extracted = extract_pdf_text(pdf_path)

        self.assertIn("Local PDF extraction test", extracted)

    def test_parser_keeps_absent_tender_fields_unverified(self):
        fields = parse_tender_text("Local PDF extraction test; not a tender record")

        self.assertIsNone(fields["official_tender_reference"])
        self.assertIsNone(fields["title"])
        self.assertIsNone(fields["issuing_organization"])
        self.assertEqual(fields["status"], "unknown")

    def test_extracts_explicit_criteria_without_inventing_values(self):
        fields = parse_tender_text(
            "Minimum annual turnover is mandatory.\n"
            "Prior experience is required.\n"
            "ISO 9001 certification is mandatory."
        )

        self.assertEqual(
            fields["turnover_criteria"],
            ["Minimum annual turnover is mandatory."]
        )
        self.assertEqual(
            fields["experience_criteria"],
            ["Prior experience is required."]
        )
        self.assertEqual(
            fields["required_certifications"],
            ["ISO 9001 certification is mandatory."]
        )
        self.assertTrue(all(item["required_value"] is None for item in fields["requirements"]))

    def test_normalizes_explicit_dates_and_amounts(self):
        fields = parse_tender_text(
            "Published Date: 17-12-2026 8:00 AM\n"
            "Bid End Date: 31-12-2026 5:00 PM\n"
            "Estimated Value: INR 1.5 Crore\n"
            "Minimum turnover of INR 2,50,000 is mandatory."
        )

        self.assertEqual(fields["publication_date"], "2026-12-17T02:30:00+00:00")
        self.assertEqual(fields["deadline"], "2026-12-31T11:30:00+00:00")
        self.assertEqual(fields["estimated_value"], 15_000_000)
        self.assertEqual(fields["requirements"][0]["required_value"], "250000")
        self.assertEqual(fields["requirements"][0]["unit"], "INR")

    def test_maps_extracted_fields_to_the_seed_schema(self):
        mapped = map_extracted_fields({
            "official_tender_reference": "TEST-ONLY-REFERENCE",
            "title": "Test-only title",
            "description": "Test-only description",
            "issuing_organization": "Test-only organization",
            "department": None,
            "product_category": "Test-only category",
            "relevant_keywords": [],
            "location": None,
            "state": None,
            "estimated_value": None,
            "emd_amount": None,
            "official_source_url": "https://example.test/not-an-official-source",
            "publication_date": None,
            "deadline": None,
            "status": "unknown",
            "requirements": [],
        }, "2026-12-17T00:00:00+00:00")

        self.assertEqual(mapped["official_tender_reference"], "TEST-ONLY-REFERENCE")
        self.assertEqual(mapped["source_portal"], "GeM")
        self.assertEqual(mapped["source_url"], "https://example.test/not-an-official-source")
        self.assertEqual(mapped["requirements"], [])
        self.assertEqual(mapped["verification_date"], "2026-12-17T00:00:00+00:00")

    def test_marks_unreadable_pdf_without_using_its_filename_as_evidence(self):
        with tempfile.TemporaryDirectory(prefix="tender-pdf-test-") as directory:
            root = Path(directory)
            pdf_path = root / "GeM-Bidding-TEST-ONLY.pdf"
            pdf_path.write_bytes(b"not a PDF")

            record = inspect_pdf(pdf_path, root)

        self.assertEqual(record["verification_status"], "unreadable")
        self.assertIsNone(record["extracted_fields"])
        self.assertIn("all fields; PDF unreadable", record["missing_fields"])

    def test_reports_duplicate_references_and_excludes_both_from_seed(self):
        with tempfile.TemporaryDirectory(prefix="tender-pdf-test-") as directory:
            root = Path(directory)
            first = root / "first.pdf"
            second = root / "second.pdf"
            first.touch()
            second.touch()
            reports = [
                {
                    "file": "first.pdf",
                    "extracted_fields": {"official_tender_reference": "TEST-ONLY-REFERENCE"},
                    "verification_status": "incomplete",
                },
                {
                    "file": "second.pdf",
                    "extracted_fields": {"official_tender_reference": "test-only-reference"},
                    "verification_status": "incomplete",
                },
            ]

            with patch("extract_tender_pdfs.inspect_pdf", side_effect=reports):
                report, seed_records = build_report(root)

        self.assertEqual(len(report["duplicate_bid_numbers"]), 1)
        self.assertEqual(seed_records, [])
        self.assertEqual(
            [record["verification_status"] for record in report["records"]],
            ["duplicate_bid_number", "duplicate_bid_number"],
        )


if __name__ == "__main__":
    unittest.main()
