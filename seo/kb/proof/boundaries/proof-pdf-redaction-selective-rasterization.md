---
id: proof-pdf-redaction-selective-rasterization
category: boundaries
date: 2026-11-29
commit: ffead6dccee9846a12f04dcb75cd375e7cc6485a
status: tested-on-candidate
topics: [pdf-redaction, selective-rasterization, metadata-sanitization, pdf-lib, pdfjs]
evidence_source: tests/fixtures/redaction_pii_fixture.pdf
verifier_script: scripts/verify_redaction_pii.mjs
verification_command: node scripts/verify_redaction_pii.mjs
---

# In-Browser PDF Redaction Selective Rasterization and Sanitization

## Verified Mechanics

1. **Selective Page Rasterization**:
   - The engine identifies pages containing user-drawn blackout boxes.
   - Marked pages are rendered to high-density bitmap canvases via `pdfjs-dist`. Black rectangles (`#000000`) with 1px padding are drawn over target coordinates directly onto the canvas pixel matrix.
   - The flattened canvas is exported to a PNG image and embedded into a newly created `PDFDocument` via `pdf-lib` `embedPng()`.
   - Result: All text operators (`Tj`, `TJ`, `BT`...`ET`), font streams, and vector shapes on marked pages are eliminated and replaced with pixel data. Text extraction utilities (`pdfjs-dist` text content extraction, Poppler `pdftotext`) return 0 characters for marked pages.

2. **Unmarked Page Preservation**:
   - Pages without blackout boxes are copied directly from the source document using `pdf-lib` `copyPages()`.
   - Vector typography, searchable character streams, and page attributes (including 90-degree and 270-degree rotation angles) are preserved.

3. **Metadata Sanitization**:
   - In the exported document, standard Document Information dictionary string fields (`Title`, `Author`, `Subject`, `Keywords`, `Creator`, and `Producer`) are reset to empty strings (`""`).
   - Standard date fields (`CreationDate` and `ModDate`) are normalized to Unix epoch (`1970-01-01T00:00:00.000Z`).
   - Catalog-level metadata references (`AcroForm`, `Metadata`, `Names`, `Outlines`, etc.) are omitted from the freshly constructed document structure.

4. **Measured Evidence**:
   - **Tested Target**: Headless Chromium running `pdf-tools/index.html`.
   - **Tested Commit**: `ffead6dccee9846a12f04dcb75cd375e7cc6485a`.
   - **Fixture**: `tests/fixtures/redaction_pii_fixture.pdf` (Page 1: portrait with synthetic PII; Page 2: landscape rotated 90 degrees with unredacted data; Page 3: portrait with unredacted guidelines).
   - **Verification Script**: `scripts/verify_redaction_pii.mjs`.
   - **Results**:
     - Page 1 extracted character count: exactly 0 characters.
     - Poppler `pdftotext`: Synthetic name ("Alex Morgan"), street address ("742 Evergreen Terrace"), email ("alex.morgan@synthetic-test-domain.example"), and ID ("ID-987-65-4321") were absent from the entire exported document.
     - Unmarked pages (Pages 2 and 3): text retained and searchable.
     - Page 2 rotation: verified at 90 degrees in exported PDF (unmarked copied page attribute preservation).
     - Poppler `pdfinfo`: Title, Author, Subject, Keywords, Creator, and Producer were empty; CreationDate and ModDate reflected 1970.

## Known Limitations and Boundaries

1. **OCR Recovery of Visible Pixels**:
   - Rasterization removes the original searchable text layer from marked pages, while blackout boxes cover selected regions in the resulting image.
   - However, visible text characters outside the blackout rectangles remain readable in the exported image and can still be recovered using Optical Character Recognition (OCR). Users must still verify that sensitive information is not visible elsewhere in the exported document.

2. **Text Extraction Limitations**:
   - Zero extracted characters via `pdftotext` or `pdfjs-dist` confirms the removal of digital font streams and text operators on marked pages.
   - However, text extraction checks alone are not sufficient to certify complete document sanitization, as they do not detect visual layout defects, incomplete box positioning, or uninspected structural metadata streams.

3. **Rotated Page Scope**:
   - The test fixture verified that unmarked rotated pages (Page 2 rotated 90 degrees) preserve their orientation and text streams during `pdf-lib` page copying.
   - This demonstrates preservation of unredacted copied pages, not proof of redaction-coordinate accuracy on rotated pages. Coordinate translation and blackout placement on rotated pages were not evaluated in this fixture.

4. **Embedded Images and Interactive Structures**:
   - Redaction rasterizes user-marked page areas to canvas pixels.
   - The tool does not inspect, redact, or sanitize standalone interactive form fields (`AcroForm`), custom annotations, interactive scripts, or raw embedded image streams on unmarked pages. Redaction of embedded image elements was not demonstrated by this text fixture.

5. **Text Searchability and Accessibility on Marked Pages**:
   - Because marked pages are converted to bitmap images, text search (`Ctrl+F`), text selection, and screen-reader accessibility are lost on those pages unless OCR is run by the user.

6. **Unmarked Page Scope**:
   - Content on unmarked pages is copied without redaction. Users must manually review and mark all occurrences of sensitive data across all pages.

7. **Unsupported Structures**:
   - Password-protected or encrypted PDFs must be decrypted prior to processing.
   - Recommended document bounds: maximum 25 MB and 200 pages for stable browser memory execution.
