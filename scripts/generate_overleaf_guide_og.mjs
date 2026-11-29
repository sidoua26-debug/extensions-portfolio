/**
 * scripts/generate_overleaf_guide_og.mjs
 *
 * Generates the dedicated 1200x630 OpenGraph and Twitter card image for
 * the Pandoc Overleaf compilation guide (/guides/fix-pandoc-latex-errors-in-overleaf/).
 *
 * Requirements:
 * - Uses Playwright to render local typography and SVG brand mark.
 * - Produces exact 1200x630 PNG asset under assets/og/.
 *
 * Usage:
 *   node scripts/generate_overleaf_guide_og.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(REPO_ROOT, 'assets/og/guide-fix-pandoc-latex-errors-in-overleaf-1200x630.png');

const manrope800Path = path.join(REPO_ROOT, 'assets/fonts/manrope-800.woff2');
const manrope500Path = path.join(REPO_ROOT, 'assets/fonts/manrope-500.woff2');

if (!fs.existsSync(manrope800Path) || !fs.existsSync(manrope500Path)) {
  throw new Error('Required font assets missing under assets/fonts/');
}

const manrope800Base64 = fs.readFileSync(manrope800Path).toString('base64');
const manrope500Base64 = fs.readFileSync(manrope500Path).toString('base64');

const cardHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    @font-face {
      font-family: 'Manrope';
      font-weight: 800;
      font-style: normal;
      src: url('data:font/woff2;base64,${manrope800Base64}') format('woff2');
    }
    @font-face {
      font-family: 'Manrope';
      font-weight: 500;
      font-style: normal;
      src: url('data:font/woff2;base64,${manrope500Base64}') format('woff2');
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      width: 1200px;
      height: 630px;
      overflow: hidden;
      background-color: #0f172a;
      font-family: 'Manrope', -apple-system, BlinkMacSystemFont, sans-serif;
      position: relative;
      color: #ffffff;
      -webkit-font-smoothing: antialiased;
    }

    /* Ambient atmospheric glow matching ExtensionGuy brand cards */
    .glow {
      position: absolute;
      top: -80px;
      right: 0px;
      width: 700px;
      height: 600px;
      background: radial-gradient(circle at 65% 40%, rgba(56, 189, 248, 0.16) 0%, rgba(79, 70, 229, 0.14) 40%, rgba(15, 23, 42, 0) 72%);
      pointer-events: none;
    }

    .container {
      width: 1200px;
      height: 630px;
      padding: 64px 80px 42px 80px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
      z-index: 2;
    }

    .main-content {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 36px;
      margin-top: 10px;
    }

    .left-column {
      flex: 1;
      max-width: 620px;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      padding: 6px 18px;
      border-radius: 9999px;
      border: 1px solid rgba(56, 189, 248, 0.4);
      background: rgba(56, 189, 248, 0.08);
      color: #38bdf8;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      margin-bottom: 24px;
    }

    h1 {
      font-size: 48px;
      font-weight: 800;
      line-height: 1.15;
      letter-spacing: -0.025em;
      color: #ffffff;
      margin-bottom: 20px;
    }

    p.subtitle {
      font-size: 22px;
      font-weight: 500;
      line-height: 1.45;
      color: #cbd5e1;
      max-width: 580px;
    }

    /* Right column: Synthetic LaTeX code terminal card */
    .right-column {
      width: 380px;
      flex-shrink: 0;
    }

    .code-card {
      width: 380px;
      background: #1e293b;
      border: 1px solid rgba(148, 163, 184, 0.2);
      border-radius: 14px;
      padding: 20px 22px;
      box-shadow: 0 25px 45px -12px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.06);
      position: relative;
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid rgba(148, 163, 184, 0.15);
    }

    .card-pill {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: #38bdf8;
      background: rgba(56, 189, 248, 0.12);
      padding: 4px 9px;
      border-radius: 4px;
    }

    .card-meta {
      font-size: 12px;
      color: #94a3b8;
      font-weight: 500;
      font-family: monospace;
    }

    .code-body {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12.5px;
      line-height: 1.55;
      color: #e2e8f0;
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 8px;
      padding: 14px 16px;
    }

    .keyword { color: #f43f5e; }
    .cmd { color: #38bdf8; }
    .comment { color: #64748b; }
    .pkg { color: #a78bfa; }

    .card-footer-tag {
      margin-top: 16px;
      padding-top: 12px;
      border-top: 1px solid rgba(148, 163, 184, 0.12);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      color: #94a3b8;
      font-weight: 500;
    }

    .status-dot {
      display: inline-block;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      margin-right: 6px;
    }

    /* Divider */
    .divider {
      width: 1040px;
      height: 1px;
      background: #222b3e;
      margin-bottom: 22px;
    }

    /* Footer */
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      width: 1040px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-mark {
      width: 24px;
      height: 24px;
      border-radius: 6px;
      background: #4f46e5;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .brand-mark svg {
      width: 14px;
      height: 14px;
      fill: #ffffff;
    }

    .brand-text {
      font-size: 20px;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.01em;
    }

    .footer-category {
      font-size: 16px;
      font-weight: 500;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="glow"></div>
  <div class="container">
    <div class="main-content">
      <div class="left-column">
        <div class="badge">Technical Guide</div>
        <h1>Fix Pandoc LaTeX<br>Errors in Overleaf</h1>
        <p class="subtitle">Resolve undefined \\tightlist, \\pandocbounded, missing table packages, and image paths</p>
      </div>

      <div class="right-column">
        <div class="code-card">
          <div class="card-header">
            <span class="card-pill">OVERLEAF PREAMBLE</span>
            <span class="card-meta">main.tex</span>
          </div>
          <div class="code-body">
            <div><span class="comment">% Pandoc list &amp; figure macros</span></div>
            <div><span class="keyword">\\providecommand</span>{<span class="cmd">\\tightlist</span>}{%</div>
            <div>&nbsp;&nbsp;<span class="keyword">\\setlength</span>{<span class="cmd">\\itemsep</span>}{0pt}}</div>
            <div><span class="keyword">\\providecommand</span>{<span class="cmd">\\pandocbounded</span>}[1]{#1}</div>
            <div style="margin-top: 6px;"><span class="comment">% Required packages</span></div>
            <div><span class="keyword">\\usepackage</span>{<span class="pkg">booktabs</span>,<span class="pkg">longtable</span>}</div>
            <div><span class="keyword">\\usepackage</span>{<span class="pkg">graphicx</span>,<span class="pkg">array</span>,<span class="pkg">calc</span>}</div>
          </div>
          <div class="card-footer-tag">
            <span><span class="status-dot"></span>Overleaf &amp; TeX Live</span>
            <span>Clean Compilation</span>
          </div>
        </div>
      </div>
    </div>

    <div>
      <div class="divider"></div>
      <div class="footer">
        <div class="brand">
          <div class="brand-mark">
            <svg viewBox="0 0 32 32">
              <path d="M 8 8 H 24 V 13.5 C 25.5 13.5 27 14.5 27 16 C 27 17.5 25.5 18.5 24 18.5 V 24 H 8 V 18.5 C 9.5 18.5 11 17.5 11 16 C 11 14.5 9.5 13.5 8 13.5 Z"/>
            </svg>
          </div>
          <span class="brand-text">extensionguy.me</span>
        </div>
        <div class="footer-category">ExtensionGuy · Technical Guides</div>
      </div>
    </div>
  </div>
</body>
</html>`;

export async function generateOgCard() {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1
    });

    await page.setContent(cardHtml, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);

    await page.screenshot({
      path: OUTPUT_PATH,
      clip: { x: 0, y: 0, width: 1200, height: 630 }
    });

    const fileBuf = fs.readFileSync(OUTPUT_PATH);
    const hash = crypto.createHash('sha256').update(fileBuf).digest('hex');
    console.log(`Successfully generated: ${path.relative(REPO_ROOT, OUTPUT_PATH)}`);
    console.log(`Dimensions: 1200x630, Size: ${fileBuf.length} bytes, SHA-256: ${hash}`);
    return hash;
  } finally {
    await browser.close();
  }
}

// Execute directly if run as a CLI script
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  generateOgCard().catch(err => {
    console.error('Failed to generate Open Graph card:', err);
    process.exit(1);
  });
}
