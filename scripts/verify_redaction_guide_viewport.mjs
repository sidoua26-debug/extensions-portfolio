import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const REPORTS_DIR = path.join(REPO_ROOT, 'reports');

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
    fs.makedirs ? fs.makedirs(REPORTS_DIR) : fs.mkdirSync(REPORTS_DIR, { recursive: true });

    const { server, port } = await startServer();
    serverInstance = server;
    const targetUrl = `http://127.0.0.1:${port}/guides/redact-pdf-without-uploading/`;

    const browser = await chromium.launch({ headless: true });
    browserInstance = browser;

    // --- 1. DESKTOP VIEWPORT: 1280 x 800 ---
    console.log('--- 1. Testing Desktop Viewport (1280 x 800) ---');
    const desktopContext = await browser.newContext({
      viewport: { width: 1280, height: 800 }
    });
    const desktopPage = await desktopContext.newPage();
    const desktopConsoleErrors = [];
    desktopPage.on('console', msg => {
      if (msg.type() === 'error') desktopConsoleErrors.push(msg.text());
    });

    await desktopPage.goto(targetUrl, { waitUntil: 'networkidle' });

    // Check console errors
    console.log(`Desktop console errors: ${desktopConsoleErrors.length}`);
    assert.equal(desktopConsoleErrors.length, 0, 'Must have zero console errors on desktop');

    // Check horizontal page overflow
    const desktopOverflow = await desktopPage.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    console.log('Desktop horizontal overflow:', desktopOverflow);
    assert.equal(desktopOverflow, false, 'Desktop must have zero horizontal overflow');

    // Check jump nav and buttons
    const jumpLinksCount = await desktopPage.locator('.jump-links a').count();
    console.log(`Desktop jump links count: ${jumpLinksCount}`);
    assert.ok(jumpLinksCount >= 8, 'Desktop must render all jump navigation links');

    const ctaButton = desktopPage.locator('a[href="../../pdf-tools/"]').first();
    assert.ok(await ctaButton.isVisible(), 'CTA button to PDF Studio must be visible');

    // Capture desktop screenshot
    const desktopScreenshotPath = path.join(REPORTS_DIR, 'redaction-guide-desktop-1280x800.png');
    await desktopPage.screenshot({ path: desktopScreenshotPath, fullPage: false });
    console.log(`Desktop screenshot saved: ${desktopScreenshotPath} (${fs.statSync(desktopScreenshotPath).size} bytes)`);

    await desktopContext.close();

    // --- 2. MOBILE VIEWPORT: 375 x 667 ---
    console.log('\n--- 2. Testing Mobile Viewport (375 x 667) ---');
    const mobileContext = await browser.newContext({
      viewport: { width: 375, height: 667 },
      isMobile: true,
      hasTouch: true
    });
    const mobilePage = await mobileContext.newPage();
    const mobileConsoleErrors = [];
    mobilePage.on('console', msg => {
      if (msg.type() === 'error') mobileConsoleErrors.push(msg.text());
    });

    await mobilePage.goto(targetUrl, { waitUntil: 'networkidle' });

    // Check console errors
    console.log(`Mobile console errors: ${mobileConsoleErrors.length}`);
    assert.equal(mobileConsoleErrors.length, 0, 'Must have zero console errors on mobile');

    // Check horizontal page overflow
    const mobileOverflow = await mobilePage.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    console.log('Mobile horizontal overflow:', mobileOverflow);
    assert.equal(mobileOverflow, false, 'Mobile must have zero horizontal overflow');

    // Verify code block scrolling
    const preScrolls = await mobilePage.evaluate(() => {
      const pres = Array.from(document.querySelectorAll('pre'));
      return pres.every(p => window.getComputedStyle(p).overflowX === 'auto');
    });
    console.log('Pre code blocks overflow-x set to auto:', preScrolls);
    assert.equal(preScrolls, true, 'Code pre blocks must have horizontal scrolling on mobile');

    // Capture mobile screenshot
    const mobileScreenshotPath = path.join(REPORTS_DIR, 'redaction-guide-mobile-375x667.png');
    await mobilePage.screenshot({ path: mobileScreenshotPath, fullPage: false });
    console.log(`Mobile screenshot saved: ${mobileScreenshotPath} (${fs.statSync(mobileScreenshotPath).size} bytes)`);

    await mobileContext.close();

    console.log('\nAll desktop and mobile viewport checks passed successfully!');
  } finally {
    if (browserInstance) await browserInstance.close();
    if (serverInstance) serverInstance.close();
  }
}

run().catch(err => {
  console.error('Viewport verification failed:', err);
  process.exit(1);
});
