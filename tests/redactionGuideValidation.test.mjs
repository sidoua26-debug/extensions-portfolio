import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';

describe('PDF Redaction Guide & Proof Validation Suite (Phase 2.1)', () => {
  const guidePath = path.resolve('guides/redact-pdf-without-uploading/index.html');
  const guideContent = fs.readFileSync(guidePath, 'utf8');

  describe('1. Redaction Guide Metadata and Anti-Slop Gates', () => {
    it('has required title and meta description (110-155 characters)', () => {
      const titleMatch = guideContent.match(/<title>([^<]+)<\/title>/);
      assert.ok(titleMatch, 'Title tag must exist');
      assert.equal(
        titleMatch[1].trim(),
        'How to Redact a PDF Without Uploading It | ExtensionGuy',
        'Title matches required pattern'
      );

      const descMatch = guideContent.match(/<meta name="description" content="([^"]+)">/);
      assert.ok(descMatch, 'Meta description tag must exist');
      const desc = descMatch[1].trim();
      assert.ok(
        desc.length >= 110 && desc.length <= 155,
        `Meta description length (${desc.length}) must be between 110 and 155 characters`
      );
    });

    it('contains valid JSON-LD TechArticle and BreadcrumbList without FAQPage', () => {
      const jsonLdMatch = guideContent.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
      assert.ok(jsonLdMatch, 'JSON-LD block must exist');
      const parsed = JSON.parse(jsonLdMatch[1]);
      assert.equal(parsed['@context'], 'https://schema.org');
      assert.ok(Array.isArray(parsed['@graph']), '@graph array exists');

      const article = parsed['@graph'].find(item => {
        const t = item['@type'];
        return Array.isArray(t) ? (t.includes('Article') && t.includes('TechArticle')) : t === 'TechArticle';
      });
      assert.ok(article, 'TechArticle schema present');
      assert.equal(article.headline, 'How to Redact a PDF Without Uploading It');
      assert.equal(article.dateModified, '2026-11-29');

      const breadcrumb = parsed['@graph'].find(item => item['@type'] === 'BreadcrumbList');
      assert.ok(breadcrumb, 'BreadcrumbList schema present');
      assert.equal(breadcrumb.itemListElement.length, 3);
      assert.equal(breadcrumb.itemListElement[2].item, 'https://extensionguy.me/guides/redact-pdf-without-uploading/');

      assert.ok(!parsed['@graph'].some(item => item['@type'] === 'FAQPage'), 'FAQPage is forbidden');
      assert.ok(!parsed['@graph'].some(item => item.aggregateRating), 'aggregateRating is forbidden');
    });

    it('contains zero forbidden absolute claim words in visible prose', () => {
      const textOnly = guideContent
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<pre\b[^<]*(?:(?!<\/pre>)<[^<]*)*<\/pre>/gi, '')
        .replace(/<code\b[^<]*(?:(?!<\/code>)<[^<]*)*<\/code>/gi, '')
        .replace(/<[^>]+>/g, ' ');

      const absoluteRegex = /\b(zero|never|always|100%|completely|entirely|permanent|guarantee|unlimited|nothing|no one)\b/i;
      const match = textOnly.match(absoluteRegex);
      assert.equal(
        match,
        null,
        `Found forbidden absolute claim word "${match ? match[0] : ''}" in visible text`
      );
    });

    it('does not contain em dashes (—) or en dashes (–) in visible prose', () => {
      const textOnly = guideContent
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<pre\b[^<]*(?:(?!<\/pre>)<[^<]*)*<\/pre>/gi, '')
        .replace(/<code\b[^<]*(?:(?!<\/code>)<[^<]*)*<\/code>/gi, '')
        .replace(/<[^>]+>/g, ' ');

      assert.ok(!textOnly.includes('—'), 'Visible text must not contain em dash (—)');
      assert.ok(!textOnly.includes('–'), 'Visible text must not contain en dash (–)');
    });

    it('provides a direct answer in opening 40 words', () => {
      const leadMatch = guideContent.match(/<header[^>]*>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/i);
      assert.ok(leadMatch, 'Lead paragraph must exist in header');
      const leadText = leadMatch[1].replace(/<[^>]+>/g, '').trim();
      const words = leadText.split(/\s+/);
      const opening = words.slice(0, 40).join(' ');
      assert.ok(
        /To redact a PDF without uploading it/i.test(opening),
        'Opening words must provide immediate procedural answer'
      );
    });
  });

  describe('2. Required Technical Sections & Evidence Alignment', () => {
    it('covers all 9 required structured sections with sentence-case headings', () => {
      const requiredHeadings = [
        'Why visual black rectangles fail to protect sensitive data',
        'Step-by-step redaction workflow in Offline PDF Studio',
        'Common redaction scenarios: names, addresses, and account numbers',
        'Searchable text PDFs versus scanned document images',
        'What the exported document contains and metadata boundaries',
        'Practical verification checklist for exported files',
        'Operational limits and legal compliance considerations',
        'Frequently asked questions about PDF redaction',
        'Primary documentation references'
      ];

      for (const heading of requiredHeadings) {
        assert.ok(
          guideContent.includes(heading),
          `Guide must contain heading: "${heading}"`
        );
      }
    });

    it('documents actual UI controls: Undo, Cover whole page, Coordinate Entry, zoom toolbar, and Redact/verify/download', () => {
      assert.ok(guideContent.includes('Coordinate Entry'), 'Mentions Coordinate Entry');
      assert.ok(guideContent.includes('Undo'), 'Mentions Undo button');
      assert.ok(guideContent.includes('Cover whole page'), 'Mentions Cover whole page button');
      assert.ok(guideContent.includes('Redact, verify and download'), 'Mentions primary action button');
      assert.ok(guideContent.includes('Fit'), 'Mentions Fit zoom');
    });

    it('cites authoritative primary references', () => {
      assert.ok(guideContent.includes('https://poppler.freedesktop.org/'), 'Links to Poppler');
      assert.ok(guideContent.includes('https://www.iso.org/standard/75839.html'), 'Links to ISO 32000-2');
      assert.ok(guideContent.includes('https://html.spec.whatwg.org/multipage/canvas.html'), 'Links to WHATWG Canvas');
    });
  });

  describe('3. First-Hand Proof KB Knowledge Base Cards', () => {
    const egressProofPath = path.resolve('seo/kb/proof/privacy/proof-pdf-redaction-zero-network-egress.md');
    const rasterProofPath = path.resolve('seo/kb/proof/boundaries/proof-pdf-redaction-selective-rasterization.md');
    const brandSsotPath = path.resolve('seo/kb/brand-ssot.md');
    const pagesIndexPath = path.resolve('seo/kb/pages-index.md');

    it('proof cards exist on disk with valid frontmatter', () => {
      assert.ok(fs.existsSync(egressProofPath), 'Egress proof card must exist');
      assert.ok(fs.existsSync(rasterProofPath), 'Selective rasterization proof card must exist');

      const egressContent = fs.readFileSync(egressProofPath, 'utf8');
      const rasterContent = fs.readFileSync(rasterProofPath, 'utf8');

      assert.ok(egressContent.includes('id: proof-pdf-redaction-zero-network-egress'));
      assert.ok(egressContent.includes('category: privacy'));
      assert.ok(egressContent.includes('verifier_script: scripts/verify_redaction_pii.mjs'));

      assert.ok(rasterContent.includes('id: proof-pdf-redaction-selective-rasterization'));
      assert.ok(rasterContent.includes('category: boundaries'));
      assert.ok(rasterContent.includes('verifier_script: scripts/verify_redaction_pii.mjs'));
    });

    it('brand-ssot.md and pages-index.md link the new proof cards', () => {
      const brandSsot = fs.readFileSync(brandSsotPath, 'utf8');
      const pagesIndex = fs.readFileSync(pagesIndexPath, 'utf8');

      assert.ok(brandSsot.includes('proof-pdf-redaction-zero-network-egress'));
      assert.ok(brandSsot.includes('proof-pdf-redaction-selective-rasterization'));

      assert.ok(pagesIndex.includes('proof-pdf-redaction-zero-network-egress'));
      assert.ok(pagesIndex.includes('proof-pdf-redaction-selective-rasterization'));
    });
  });

  describe('4. Synthetic Test Fixture and Verification Harness', () => {
    const fixturePath = path.resolve('tests/fixtures/redaction_pii_fixture.pdf');
    const verifierPath = path.resolve('scripts/verify_redaction_pii.mjs');

    it('synthetic PII fixture exists and has valid PDF header', () => {
      assert.ok(fs.existsSync(fixturePath), 'Fixture must exist');
      const buffer = fs.readFileSync(fixturePath);
      assert.ok(buffer.length > 500, 'Fixture must have realistic size');
      const header = buffer.subarray(0, 5).toString('ascii');
      assert.equal(header, '%PDF-', 'Must start with PDF signature');
    });

    it('verifier script exists on disk', () => {
      assert.ok(fs.existsSync(verifierPath), 'Verifier script must exist');
    });
  });
});
