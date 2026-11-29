---
id: proof-pdf-redaction-zero-network-egress
category: privacy
date: 2026-11-29
commit: ffead6dccee9846a12f04dcb75cd375e7cc6485a
status: tested-on-candidate
topics: [pdf-redaction, network-egress, privacy, local-first, client-side]
evidence_source: tests/fixtures/redaction_pii_fixture.pdf
verifier_script: scripts/verify_redaction_pii.mjs
verification_command: node scripts/verify_redaction_pii.mjs
---

# In-Browser PDF Redaction Zero Network Egress Verification

## Verified Mechanics

1. **Client-Side Document Ingestion**:
   - The user selects or drags a local PDF document into the browser drop zone.
   - The document bytes are loaded into an in-memory `ArrayBuffer` via `FileReader.readAsArrayBuffer()`.
   - The document is parsed and rendered locally in memory using `pdfjs-dist`.

2. **In-Browser Redaction and Rebuilding**:
   - User frames blackout boxes on the target canvas.
   - For marked pages, the browser renders the page to a canvas, paints solid black rectangles (`#000000`) over target coordinates with 1px padding, extracts a PNG data URL, and embeds the image into a newly created `PDFDocument` via `pdf-lib`.
   - Unmarked pages are transferred as native vector pages using `pdf-lib` `copyPages()`.
   - Exported PDF bytes are saved locally via browser download (`URL.createObjectURL(blob)`).

3. **Measured Network Egress Trace**:
   - **Target Page**: `http://127.0.0.1:<ephemeral-port>/pdf-tools/` (serving local repository assets).
   - **Tested Commit**: `ffead6dccee9846a12f04dcb75cd375e7cc6485a`.
   - **Test Date**: `2026-11-29`.
   - **Test Fixture**: `tests/fixtures/redaction_pii_fixture.pdf` (3-page synthetic document containing synthetic name, address, email, ID, and rotated content).
   - **Automated Verifier**: `scripts/verify_redaction_pii.mjs` using Playwright continuous network interception.
   - **Phase Separation and Offline Verification**:
     - **Phase 1: Initial Application Asset Loading**: Browser fetches static application assets (HTML, scripts, stylesheets, worker) from the local server. Recorded 0 external requests.
     - **Phase 2: Document Processing and Export (Offline)**: Network connectivity was explicitly disabled via `context.setOffline(true)` before file ingestion. File selection, parsing, 4 coordinate box additions, zoom-in/reset interactions, selective rasterization, metadata sanitization, and PDF download were executed entirely offline.
   - **Measured Assertions**:
     - External HTTP/HTTPS requests across entire session: exactly 0.
     - Document processing network requests (same-origin and external): exactly 0 while offline.
     - Non-GET/HEAD HTTP requests: exactly 0 (zero POST/PUT/PATCH/DELETE endpoints).
     - Payload and query string inspection: zero sensitive tokens (patient name, street address, email, or synthetic ID) appeared in any network request URL or body.

## Known Limitations and Boundaries

1. **Initial Asset Delivery and Offline Scope**:
   - Initial application loading requires network connectivity to retrieve standard static web assets (HTML, JavaScript bundles, CSS stylesheets, web fonts, and worker modules) over HTTPS.
   - Offline processing was demonstrated in automated tests after the application and PDF.js worker were explicitly loaded into browser memory. Simply navigating to the URL without pre-loading these components does not ensure offline availability for every document.

2. **Document Size and Memory Constraints**:
   - In-browser processing depends on client device memory limits.
   - Recommended operational boundaries: maximum file size 25 MB, maximum page count 200 pages.
