# Search-Intent Matrix: ExtensionGuy Word to LaTeX Ecosystem

Last updated: 2026-11-29  
Author: Technical SEO & Pandoc Engineering Team  
Scope: ExtensionGuy (`https://extensionguy.me`)

---

## 1. Executive Summary and Architecture Overview

ExtensionGuy's Word to LaTeX ecosystem addresses distinct stages of the scholarly, technical, and engineering document authoring workflow. Each page serves an unambiguous search intent, providing clear topic ownership and navigational routing between educational guides, web-based tools, interactive diagnostic checkers, and installable browser extensions.

Empirical evaluation of keyword intent separation requires ongoing monitoring of page-query search performance data in Google Search Console once changes are indexed.

```
+-----------------------------------------------------------------------------------+
|                                 Homepage (/)                                      |
|          Brand authority, privacy-first portfolio, product discovery              |
+------------------------------------------+----------------------------------------+
                                           |
         +---------------------------------+--------------------------------+
         |                                                                  |
         v                                                                  v
+----------------------------------+              +----------------------------------+
|  /word-to-latex-converter/       |              |  /word-to-latex/                 |
|  Transactional Web Converter     |              |  Installable Browser Extension   |
|  - In-browser Pandoc WASM        |<------------>|  - Edge & Chrome toolbar         |
|  - On-device file processing     | (Cross-Promo)|  - Bundled local WASM engine     |
|  - Fragment vs Document modes    |              |  - Clipboard table conversion    |
|  - Automatic media ZIP delivery  |              |  - Offline without web requests  |
+-----------------+----------------+              +-----------------+----------------+
                  ^                                                 ^
                  |                                                 |
         +--------+------------------------+                        |
         |                                 |                        |
         v                                 v                        |
+----------------------------------+  +----------------------------------+
|  /guides/docx-to-latex-offline/  |  |  /guides/word-tables-to-latex/   |
|  Educational Comparison Guide    |  |  Technical Formatting Guide      |
|  - Pandoc CLI vs WebAssembly     |  |  - longtable & booktabs syntax   |
|  - Client-side memory model      |  |  - Multi-column merged cells     |
|  - Network egress verification   |  |  - Package requirements          |
+-----------------+----------------+  +-----------------+----------------+
                  |                                     |
                  +----------------+--------------------+
                                   |
                                   v
+-----------------------------------------------------------------------------------+
|  /guides/fix-pandoc-latex-errors-in-overleaf/                                     |
|  Technical Troubleshooting & Compiler Guide                                       |
|  - Resolving \tightlist, \pandocbounded, missing table packages                   |
|  - Overleaf project integration, preamble setup, and TeX Live verification        |
+------------------------------------------+----------------------------------------+
                                           |
                                           v
+-----------------------------------------------------------------------------------+
|  /demos/overleaf-preamble-checker/                                                |
|  Interactive Diagnostic Playground                                                |
|  - Live client-side static analysis of LaTeX snippets and package dependencies    |
+-----------------------------------------------------------------------------------+
```

---

## 2. Six-Page Intent Ownership Matrix

| Page URL | Page Classification | Primary Search Intent | Supporting Topics & Entities | Conversion Objective |
| :--- | :--- | :--- | :--- | :--- |
| **`/`**<br>`(index.html)` | Brand & Discovery Hub | ExtensionGuy brand queries, privacy-first browser tools, developer extension portfolio. | Published extensions on Microsoft Edge Add-ons and Chrome Web Store, local processing architecture, open-source repositories, developer background. | Direct users to flagship tools (`/word-to-latex-converter/`), extension store listings, and technical guides. |
| **`/word-to-latex-converter/`**<br>`(word-to-latex-converter/index.html)` | Principal Transactional Web Tool | "word to latex converter", "docx to latex online", "convert word to latex without uploading", "free browser-based word to latex conversion", "docx to overleaf converter online". | In-browser Pandoc 3.10 WebAssembly, Web Worker memory isolation, text-only `.tex` download vs ZIP archive with extracted `media/` folder (`fflate`), LaTeX Fragment vs Complete Document modes, math equations (OMML), tables (`booktabs`, `longtable`), Overleaf workflow steps, on-device document processing. | Immediate document conversion (primary action), downloading `.tex`/`.zip`, copying LaTeX to Overleaf, and secondary discovery of the installable extension for offline toolbar access. |
| **`/word-to-latex/`**<br>`(word-to-latex/index.html)` | Extension Product Landing Page | "word to latex browser extension", "offline word to latex converter extension", "docx to latex chrome extension", "word to latex edge extension", "offline pandoc extension". | Persistent browser toolbar access, bundled WebAssembly execution without web requests, clipboard table paste conversion directly in browser popup, experimental math image OCR (Tesseract.js), no external telemetry SDKs. | Install extension from Microsoft Edge Add-ons or Chrome Web Store; secondary referral to web converter for one-time web visitors. |
| **`/guides/docx-to-latex-offline/`**<br>`(guides/docx-to-latex-offline/index.html)` | Educational Comparison Guide | "convert docx to latex offline", "how to convert word to latex without pandoc installed", "offline pandoc vs browser tools", "local docx to latex conversion". | Pandoc CLI installation packages and syntax (`pandoc -s input.docx -o output.tex`), native command-line options vs browser WebAssembly, Web Worker memory isolation, DevTools network egress verification, document sanity checking. | Educate readers on local conversion architecture; contextually route users needing instant browser tools to `/word-to-latex-converter/` and `/word-to-latex/`. |
| **`/guides/word-tables-to-latex/`**<br>`(guides/word-tables-to-latex/index.html)` | Technical Formatting Guide | "convert word table to latex", "word table to longtable", "word table booktabs", "convert docx tables to overleaf". | Pandoc table rendering engines, `longtable` multi-page environments, `booktabs` rules (`\toprule`, `\midrule`, `\bottomrule`), column width calculations with `calc`, multi-column merged cells, escaping reserved LaTeX characters (`%`, `&`, `_`, `#`). | Teach proper LaTeX table structure; direct users to test sample DOCX files in `/word-to-latex-converter/` and check package preambles in `/demos/overleaf-preamble-checker/`. |
| **`/guides/fix-pandoc-latex-errors-in-overleaf/`**<br>`(guides/fix-pandoc-latex-errors-in-overleaf/index.html)` | Technical Troubleshooting Guide | "fix pandoc latex errors in overleaf", "undefined control sequence tightlist overleaf", "pandocbounded error overleaf", "pandoc latex fragment in overleaf". | Resolving undefined `\tightlist` and `\pandocbounded` macros in TeX Live / Overleaf, adding required preamble packages (`booktabs`, `longtable`, `graphicx`), Fragment vs Complete Document upload rules, uploading extracted `media/` folders. | Resolve compilation errors; guide users to clean conversions in `/word-to-latex-converter/` and live diagnostic validation in `/demos/overleaf-preamble-checker/`. |

---

## 3. Verified Competitor Analysis and Practical Advantages

Independent primary-source verification was conducted on 2026-11-29 across key competing tools and official documentation.

### Primary Competitor Sources Evaluated

1. **LaTeX.to**:
   - *Primary Sources*:
     - Product page: `https://latex.to/word-to-latex/` (accessed 2026-11-29)
     - Privacy policy: `https://latex.to/privacy/` (accessed 2026-11-29)
   - *Self-Reported Capabilities*:
     - Advertises browser-local DOCX-to-LaTeX conversion where files are processed locally.
     - Offers project ZIP download containing `.tex` source and extracted images.
     - Advertises optional in-browser PDF compilation via WebAssembly TeX engines.
   - *Independent Technical Observations*:
     - Focuses on single-document standalone generation. Specific workflow options for fragment-only output tailored for existing Overleaf preambles were not identified in public documentation.
     - Web-only tool; installable browser extensions for toolbar access or clipboard table pasting were not identified in public documentation.

2. **FileFlip**:
   - *Primary Sources*:
     - Product page: `https://www.fileflip.app/convert-docx-to-tex` (accessed 2026-11-29)
     - Architecture documentation: `https://www.fileflip.app/how-it-works` (accessed 2026-11-29)
   - *Self-Reported Capabilities*:
     - Explicitly documents using Pandoc compiled to WebAssembly running directly inside the user's browser.
     - States that files are processed directly in client memory without server-side file transmission.
   - *Independent Technical Observations*:
     - Acts as a multi-format file utility supporting various input and output formats. Dedicated academic LaTeX authoring workflows were not identified in public documentation.
     - Specialized LaTeX post-processing for Overleaf compilation artifacts (such as automated macro cleanup or Overleaf preamble diagnostics) were not identified in public documentation.
     - An installable browser extension was not identified in public documentation.

3. **Official Pandoc CLI**:
   - *Primary Source*:
     - Installation guide: `https://pandoc.org/installing.html` (accessed 2026-11-29)
   - *Technical Facts*:
     - Pandoc provides precompiled, self-contained binary packages across major operating systems (Windows MSI/zip, macOS pkg/Homebrew, Linux deb/tarball).
     - Installing and executing precompiled Pandoc does not require users to install a separate Haskell compiler (GHC) or Haskell runtime. GHC is only required when compiling Pandoc from source.
   - *Independent Technical Observations*:
     - Highly authoritative, full-featured document translation tool with extensive command-line flags (`--extract-media`, `--standalone`, custom templates).
     - Requires local installation, terminal familiarity, and file path management, which presents friction for researchers, non-technical authors, or users on locked-down organizational machines where installing local executables is restricted.

---

### Genuine Competitive Strengths of ExtensionGuy

Rather than claiming generic capabilities as unique advantages, ExtensionGuy's value rests on specific, verifiable technical implementations:

| Feature / Seam | ExtensionGuy Implementation | Verification / Code Reference |
| :--- | :--- | :--- |
| **Dedicated LaTeX Workflow** | Focused specifically on scholarly Word-to-LaTeX authoring rather than generic file format conversion. | Verified in [`word-to-latex-converter/index.html`](../word-to-latex-converter/index.html) and [`word-to-latex/index.html`](../word-to-latex/index.html). |
| **Installable Browser Extension** | Published on Microsoft Edge Add-ons and Chrome Web Store. Bundles Pandoc WASM locally, enabling instant popup conversion and clipboard table conversion without visiting a website. | Store IDs verified in [`tests/contentAccuracy.test.mjs`](../tests/contentAccuracy.test.mjs) and [`tests/cspAndSiteInteractions.test.mjs`](../tests/cspAndSiteInteractions.test.mjs). |
| **Dual Output Modes (Fragment vs Document)** | Explicit UI toggle: **LaTeX Fragment** for pasting body markup directly into existing Overleaf papers; **Complete Document** with standalone preamble (`\documentclass`, packages) for fresh compiling. | Verified in [`src/converter/worker.ts`](../src/converter/worker.ts#L180-L183) and [`tests/converterUi.test.mjs`](../tests/converterUi.test.mjs#L132-L150). |
| **In-Memory Image ZIP Delivery** | Documents with embedded images automatically package the `.tex` file and extracted `media/` folder together in memory using `fflate`. Single `.tex` files download directly without unnecessary archiving. | Verified in [`src/converter/worker.ts`](../src/converter/worker.ts#L184-L194) and [`tests/converterUi.test.mjs`](../tests/converterUi.test.mjs#L782-L815). |
| **Transparent Open-Source Code** | Public GitHub repositories for the portfolio and extension with third-party software notices, licenses, and reproducible build scripts. | Verified in [`tests/contentAccuracy.test.mjs`](../tests/contentAccuracy.test.mjs#L688-L701). |
| **Overleaf Diagnostic Support** | Companion interactive tool ([`/demos/overleaf-preamble-checker/`](../demos/overleaf-preamble-checker/index.html)) parses LaTeX snippets to identify missing packages (`booktabs`, `longtable`, `graphicx`). | Verified in [`tests/overleafPreambleChecker.test.mjs`](../tests/overleafPreambleChecker.test.mjs). |
| **Independently Compiled Examples** | Technical guide ([`/guides/fix-pandoc-latex-errors-in-overleaf/`](../guides/fix-pandoc-latex-errors-in-overleaf/index.html)) accompanied by 14 real LaTeX fixtures compiled in TeX Live. | Verified in [`tests/latexFixturesValidation.test.mjs`](../tests/latexFixturesValidation.test.mjs). |
| **Local-First Privacy Architecture** | No document content transmitted over the network; strict Content Security Policy; no telemetry SDKs attached to document processing. | Verified in [`tests/cspAndSiteInteractions.test.mjs`](../tests/cspAndSiteInteractions.test.mjs) and [`tests/plausibleAnalytics.test.mjs`](../tests/plausibleAnalytics.test.mjs). |

---

## 4. Intent Separation & Internal Linking Rules

To maintain search-intent clarity across all 6 pages:

1. **Contextual navigation anchors**:
   - Use "Online Word to LaTeX Converter" or "Web Converter" when linking to `/word-to-latex-converter/`.
   - Use "Word to LaTeX Extension" or "Offline Browser Extension" when linking to `/word-to-latex/`.
   - Use "How Offline DOCX to LaTeX Works" when linking to `/guides/docx-to-latex-offline/`.
   - Use "Converting Word Tables to LaTeX" when linking to `/guides/word-tables-to-latex/`.
   - Use "Fixing Pandoc Errors in Overleaf" when linking to `/guides/fix-pandoc-latex-errors-in-overleaf/`.

2. **Contextual user journeys**:
   - *Web Converter visitors* who need offline access or toolbar convenience are directed to the browser extension ([`/word-to-latex/`](../word-to-latex/index.html)).
   - *Web Converter visitors* who experience Overleaf compile issues are guided to the Overleaf troubleshooting guide ([`/guides/fix-pandoc-latex-errors-in-overleaf/`](../guides/fix-pandoc-latex-errors-in-overleaf/index.html)) or the interactive preamble checker ([`/demos/overleaf-preamble-checker/`](../demos/overleaf-preamble-checker/index.html)).
   - *Guide readers* learning about Pandoc mechanics are offered the web converter for instant browser conversion and the extension for frequent offline use.
   - *Extension users* who want to convert a file on an unsupported browser or guest device are linked to the web converter.
