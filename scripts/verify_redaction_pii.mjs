import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';
import { extractPagesText } from '../tests/pdfTestUtils.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const FIXTURE_PATH = path.join(REPO_ROOT, 'tests', 'fixtures', 'redaction_pii_fixture.pdf');

const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.png': 'image/png',
  '.txt': 'text/plain',
  '.pdf': 'application/pdf',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml'
};

function startServer() {
  const server = http.createServer((req, res) => {
    const safeUrl = new URL(req.url, 'http://localhost').pathname;
    let localPath = path.join(REPO_ROOT, safeUrl === '/' ? 'index.html' : safeUrl);
    if (fs.existsSync(localPath) && fs.statSync(localPath).isDirectory()) {
      localPath = path.join(localPath, 'index.html');
    }

    if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
      const ext = path.extname(localPath).toLowerCase();
      const mime = mimeTypes[ext] || 'application/octet-stream';
      res.writeHead(200, {
        'Content-Type': mime,
        'Access-Control-Allow-Origin': '*',
        'X-Content-Type-Options': 'nosniff'
      });
      fs.createReadStream(localPath).pipe(res);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end(`404 Not Found: ${safeUrl}`);
    }
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function run() {
  let serverInstance = null;
  let browserInstance = null;

  try {
    const { server, port } = await startServer();
    serverInstance = server;
    const url = `http://127.0.0.1:${port}/pdf-tools/`;

    const browser = await chromium.launch({ headless: true });
    browserInstance = browser;
    const context = await browser.newContext({ acceptDownloads: true });
    const page = await context.newPage();

    let currentPhase = 'initial_asset_loading';
    const allRequests = [];

    page.on('request', req => {
      allRequests.push({
        url: req.url(),
        method: req.method(),
        postData: req.postData(),
        phase: currentPhase
      });
    });

    console.log('1. Loading PDF Studio application assets...');
    await page.goto(url, { waitUntil: 'networkidle' });

    console.log('2. Opening Redaction tab and pre-loading worker asset into memory...');
    await page.click('#tab-redact');
    await page.evaluate(() => import('./pdf.worker.mjs'));

    const initialAssetRequests = allRequests.filter(r => r.phase === 'initial_asset_loading');
    console.log(`Initial static application requests recorded: ${initialAssetRequests.length}`);

    // Transition phase to document processing and enforce strict offline boundary
    currentPhase = 'document_processing';

    console.log('3. Taking browser context offline to verify client-local processing...');
    await context.setOffline(true);

    console.log('4. Loading synthetic PII fixture into file drop zone while offline...');
    await page.locator('#redact-file').setInputFiles(FIXTURE_PATH);

    await page.waitForFunction(() => {
      const text = document.getElementById('redact-page')?.textContent ?? '';
      return text.includes('Page 1 of 3');
    }, { timeout: 10000 });

    console.log('5. Adding redaction blackout boxes over Patient Name, Address, Email, and ID...');
    // Redaction box 1: Name
    await page.fill('#box-x', '45');
    await page.fill('#box-y', '85');
    await page.fill('#box-w', '250');
    await page.fill('#box-h', '25');
    await page.click('#redact-add-box');

    // Redaction box 2: Address
    await page.fill('#box-x', '45');
    await page.fill('#box-y', '115');
    await page.fill('#box-w', '400');
    await page.fill('#box-h', '25');
    await page.click('#redact-add-box');

    // Redaction box 3: Email
    await page.fill('#box-x', '45');
    await page.fill('#box-y', '145');
    await page.fill('#box-w', '350');
    await page.fill('#box-h', '25');
    await page.click('#redact-add-box');

    // Redaction box 4: ID
    await page.fill('#box-x', '45');
    await page.fill('#box-y', '175');
    await page.fill('#box-w', '200');
    await page.fill('#box-h', '25');
    await page.click('#redact-add-box');

    const boxCount = await page.locator('#redact-boxes li').count();
    console.log(`Registered ${boxCount} blackout boxes on Page 1.`);
    assert.equal(boxCount, 4, 'Must register exactly 4 blackout boxes');

    // Test preview zoom controls while offline
    console.log('6. Testing preview zoom controls while offline...');
    await page.click('#redact-zoom-in');
    const zoomVal = await page.locator('#redact-zoom-val').textContent();
    console.log('Zoom value after zoom-in:', zoomVal);
    assert.equal(zoomVal.trim(), '125%', 'Zoom value after zoom-in must be 125%');

    await page.click('#redact-zoom-reset');
    console.log('Reset zoom to 100%.');

    console.log('7. Executing Redact, verify and download while offline...');
    const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
    await page.click('#redact-run');
    const download = await downloadPromise;
    const downloadStream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of downloadStream) chunks.push(chunk);
    const downloadedBytes = Buffer.concat(chunks);

    console.log(`Redacted PDF downloaded successfully (${downloadedBytes.length} bytes).`);
    assert.ok(downloadedBytes.length > 1000, 'Downloaded file must contain valid PDF bytes');

    // Save exported PDF to temporary path and review path
    const outPath = path.join(os.tmpdir(), 'redacted_pii_output.pdf');
    fs.writeFileSync(outPath, downloadedBytes);

    // Also mirror to /tmp for review packaging parity
    if (outPath !== '/tmp/redacted_pii_output.pdf') {
      fs.writeFileSync('/tmp/redacted_pii_output.pdf', downloadedBytes);
    }

    // --- NETWORK ANALYSIS & ASSERTIONS ---
    console.log('\n--- NETWORK ANALYSIS & BOUNDARY ASSERTIONS ---');

    const externalRequests = allRequests.filter(r => !r.url.startsWith(`http://127.0.0.1:${port}`));
    console.log(`External egress HTTP/HTTPS requests during entire session: ${externalRequests.length}`);
    assert.equal(externalRequests.length, 0, 'No external HTTP/HTTPS requests permitted');

    const docProcessingRequests = allRequests.filter(r => r.phase === 'document_processing');
    console.log(`Network requests during document processing & export: ${docProcessingRequests.length}`);
    assert.equal(docProcessingRequests.length, 0, 'Zero network requests allowed while offline during document processing');

    const nonGetRequests = allRequests.filter(r => r.method !== 'GET' && r.method !== 'HEAD');
    console.log(`Non-GET/HEAD HTTP requests: ${nonGetRequests.length}`);
    assert.equal(nonGetRequests.length, 0, 'Zero POST/PUT/PATCH/DELETE requests permitted');

    // Verify no document PII or payloads were transmitted in URLs or payloads
    const sensitiveTokens = ['Alex', 'Morgan', 'Evergreen', '987-65-4321', 'alex.morgan'];
    for (const req of allRequests) {
      for (const token of sensitiveTokens) {
        assert.ok(!req.url.includes(token), `Request URL must not contain sensitive token: ${token}`);
        if (req.postData) {
          assert.ok(!req.postData.includes(token), `Request body must not contain sensitive token: ${token}`);
        }
      }
    }
    console.log('Verified: No document content or sensitive parameters transmitted across network.');

    // --- INDEPENDENT TOOL VERIFICATION ---
    console.log('\n--- INDEPENDENT VERIFICATION & TOOL ASSERTIONS ---\n');

    // A. PDF.js text extraction
    console.log('A. PDF.js text extraction:');
    const pagesText = await extractPagesText(downloadedBytes, [1, 2, 3]);
    console.log('Page 1 extracted text length:', pagesText[1].length, `("${pagesText[1]}")`);
    console.log('Page 2 extracted text snippet:', pagesText[2].slice(0, 70));
    console.log('Page 3 extracted text snippet:', pagesText[3].slice(0, 70));

    assert.equal(pagesText[1].trim().length, 0, 'Page 1 extracted text length must be exactly 0 characters');
    assert.ok(pagesText[2].includes('Page 2: Rotated Appendix'), 'Page 2 unredacted text must be retained');
    assert.ok(pagesText[3].includes('Page 3: General Clinical Guidelines'), 'Page 3 unredacted text must be retained');

    // B. Poppler pdftotext extraction
    console.log('B. Poppler pdftotext extraction:');
    const pdftotextOutput = execFileSync('pdftotext', [outPath, '-'], { encoding: 'utf8' });
    const hasName = pdftotextOutput.includes('Alex Morgan');
    const hasAddress = pdftotextOutput.includes('742 Evergreen Terrace');
    const hasEmail = pdftotextOutput.includes('alex.morgan@synthetic');
    const hasId = pdftotextOutput.includes('ID-987-65-4321');
    const hasPage2 = pdftotextOutput.includes('Page 2: Rotated Appendix and Diagnostic Chart');
    const hasPage3 = pdftotextOutput.includes('Page 3: General Clinical Guidelines & Disclaimers');

    console.log('  Contains "Alex Morgan":', hasName);
    console.log('  Contains "742 Evergreen Terrace":', hasAddress);
    console.log('  Contains "alex.morgan@synthetic":', hasEmail);
    console.log('  Contains "ID-987-65-4321":', hasId);
    console.log('  Contains unredacted Page 2 text:', hasPage2);
    console.log('  Contains unredacted Page 3 text:', hasPage3);

    assert.equal(hasName, false, 'Patient name Alex Morgan must be absent from document');
    assert.equal(hasAddress, false, 'Street address must be absent from document');
    assert.equal(hasEmail, false, 'Email address must be absent from document');
    assert.equal(hasId, false, 'ID number must be absent from document');
    assert.equal(hasPage2, true, 'Unmarked Page 2 text must be preserved');
    assert.equal(hasPage3, true, 'Unmarked Page 3 text must be preserved');

    // C. Poppler pdfinfo inspection
    console.log('C. Poppler pdfinfo inspection:');
    const pdfinfoOutput = execFileSync('pdfinfo', [outPath], { encoding: 'utf8' });
    console.log(pdfinfoOutput.trim());

    assert.ok(pdfinfoOutput.includes('Pages:           3'), 'Page count in pdfinfo must be 3');
    assert.ok(pdfinfoOutput.includes('Page rot:        0'), 'Page 1 rotation in pdfinfo must be 0');
    assert.ok(
      pdfinfoOutput.includes('CreationDate:    Thu Jan  1 00:00:00 1970') ||
      pdfinfoOutput.includes('CreationDate:    1970'),
      'CreationDate must be normalized to 1970 epoch'
    );
    assert.ok(
      pdfinfoOutput.includes('ModDate:         Thu Jan  1 00:00:00 1970') ||
      pdfinfoOutput.includes('ModDate:         1970'),
      'ModDate must be normalized to 1970 epoch'
    );
    assert.ok(/^Title:\s*$/m.test(pdfinfoOutput), 'Title field must be empty in pdfinfo');
    assert.ok(/^Author:\s*$/m.test(pdfinfoOutput), 'Author field must be empty in pdfinfo');
    assert.ok(/^Subject:\s*$/m.test(pdfinfoOutput), 'Subject field must be empty in pdfinfo');
    assert.ok(/^Keywords:\s*$/m.test(pdfinfoOutput), 'Keywords field must be empty in pdfinfo');

    // D. pdf-lib structural verification
    console.log('D. pdf-lib structural verification:');
    const pdfDoc = await PDFDocument.load(downloadedBytes);
    const pageCount = pdfDoc.getPageCount();
    const titleEmpty = (pdfDoc.getTitle() ?? '') === '';
    const authorEmpty = (pdfDoc.getAuthor() ?? '') === '';
    const subjectEmpty = (pdfDoc.getSubject() ?? '') === '';
    const page2Rotation = pdfDoc.getPage(1).getRotation().angle;

    console.log('Page count:', pageCount);
    console.log('Title sanitized:', titleEmpty);
    console.log('Author sanitized:', authorEmpty);
    console.log('Subject sanitized:', subjectEmpty);
    console.log('Page 2 rotation angle:', page2Rotation);

    assert.equal(pageCount, 3, 'Document page count must be exactly 3');
    assert.equal(titleEmpty, true, 'Document title must be sanitized');
    assert.equal(authorEmpty, true, 'Document author must be sanitized');
    assert.equal(subjectEmpty, true, 'Document subject must be sanitized');
    assert.equal(page2Rotation, 90, 'Page 2 rotation angle must be preserved at 90 degrees');

    console.log('\nAll redaction, privacy, and integrity assertions passed successfully!');
  } finally {
    if (browserInstance) {
      await browserInstance.close();
    }
    if (serverInstance) {
      serverInstance.close();
    }
  }
}

run().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
