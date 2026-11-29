import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const FIXTURES_DIR = path.join(ROOT, 'tests/fixtures/latex_compilation');

const EXPECTED_FIXTURES = [
  '01_tightlist_itemize.tex',
  '02_tightlist_enumerate.tex',
  '03_tightlist_duplicate.tex',
  '04_pandocbounded_wide.tex',
  '05_pandocbounded_tall.tex',
  '06_pandocbounded_small.tex',
  '07_pandocbounded_passthrough.tex',
  '08_published_preamble_complete.tex',
  '09_booktabs_table.tex',
  '10_longtable_multipage.tex',
  '11_proportional_table_calc_array.tex',
  '12_twocolumn_table_alternatives.tex',
  '13_relative_image_media_dir.tex',
  '14_pandoc_fragment_integration.tex'
];

function detectTeXEngine() {
  try {
    const out = execSync('which pdflatex', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'], timeout: 3000 }).trim();
    return out || null;
  } catch {
    return null;
  }
}

describe('LaTeX Test Fixtures Static Syntax & Structure Verification', () => {
  it('1. All 14 required compilation fixtures and synthetic images exist on disk', () => {
    assert.ok(fs.existsSync(FIXTURES_DIR), 'Fixtures directory must exist');
    for (const name of EXPECTED_FIXTURES) {
      const fullPath = path.join(FIXTURES_DIR, name);
      assert.ok(fs.existsSync(fullPath), `Fixture must exist: ${name}`);
      const content = fs.readFileSync(fullPath, 'utf-8');
      assert.ok(content.length > 50, `Fixture ${name} must contain content`);
    }

    assert.ok(fs.existsSync(path.join(FIXTURES_DIR, 'small.png')), 'small.png must exist');
    assert.ok(fs.existsSync(path.join(FIXTURES_DIR, 'wide.png')), 'wide.png must exist');
    assert.ok(fs.existsSync(path.join(FIXTURES_DIR, 'tall.png')), 'tall.png must exist');
    assert.ok(fs.existsSync(path.join(FIXTURES_DIR, 'media/image1.png')), 'media/image1.png must exist');
  });

  it('2. Fixtures have well-formed LaTeX syntax with balanced braces (Static Syntax Check Only)', () => {
    for (const name of EXPECTED_FIXTURES) {
      const fullPath = path.join(FIXTURES_DIR, name);
      const content = fs.readFileSync(fullPath, 'utf-8');

      // Check \begin{document} and \end{document}
      assert.ok(content.includes('\\begin{document}'), `${name} must include \\begin{document}`);
      assert.ok(content.includes('\\end{document}'), `${name} must include \\end{document}`);

      // Count unescaped braces
      let depth = 0;
      for (let i = 0; i < content.length; i++) {
        if (content[i] === '\\') {
          i++; // skip escaped char like \{ or \}
          continue;
        }
        if (content[i] === '%') {
          // skip line comment
          while (i < content.length && content[i] !== '\n') i++;
          continue;
        }
        if (content[i] === '{') depth++;
        if (content[i] === '}') depth--;
        assert.ok(depth >= 0, `Unmatched closing brace in ${name} at character ${i}`);
      }
      assert.equal(depth, 0, `Unbalanced braces in ${name}`);
    }
  });

  it('3. Specific fixture requirements: guarded macros, multi-page rows, and table padding', () => {
    // 04, 05, 06 must use exact guarded bounding macro
    for (const boundedFixture of ['04_pandocbounded_wide.tex', '05_pandocbounded_tall.tex', '06_pandocbounded_small.tex']) {
      const c = fs.readFileSync(path.join(FIXTURES_DIR, boundedFixture), 'utf-8');
      assert.ok(c.includes('\\@ifundefined{pandocbounded}'), `${boundedFixture} must use guarded \\@ifundefined{pandocbounded}`);
      assert.ok(c.includes('\\Gscale@div'), `${boundedFixture} must use \\Gscale@div for responsive scaling`);
    }

    // 07 pass-through must test oversized wide.png
    const c07 = fs.readFileSync(path.join(FIXTURES_DIR, '07_pandocbounded_passthrough.tex'), 'utf-8');
    assert.ok(c07.includes('wide.png'), '07 must test oversized wide.png to demonstrate pass-through limitations');

    // 08 complete preamble must exercise lists, images, tables, equations
    const c08 = fs.readFileSync(path.join(FIXTURES_DIR, '08_published_preamble_complete.tex'), 'utf-8');
    assert.ok(c08.includes('\\tightlist'), '08 must exercise \\tightlist');
    assert.ok(c08.includes('\\pandocbounded'), '08 must exercise \\pandocbounded');
    assert.ok(c08.includes('\\begin{equation}'), '08 must exercise math equations');
    assert.ok(c08.includes('tabular'), '08 must exercise tables');

    // 10 multi-page longtable must have at least 150 rows
    const c10 = fs.readFileSync(path.join(FIXTURES_DIR, '10_longtable_multipage.tex'), 'utf-8');
    const rowMatches10 = c10.match(/Row \d+ & Value \d+/g) || [];
    assert.ok(rowMatches10.length >= 150, `10_longtable_multipage.tex must contain at least 150 rows (found ${rowMatches10.length})`);
    assert.ok(c10.includes('\\endfirsthead') && c10.includes('\\endhead'), '10 must include repeated longtable headers');

    // 11 proportional table must use 4\tabcolsep for two columns
    const c11 = fs.readFileSync(path.join(FIXTURES_DIR, '11_proportional_table_calc_array.tex'), 'utf-8');
    assert.ok(c11.includes('4\\tabcolsep'), '11 must subtract 4\\tabcolsep for standard two-column tabular padding');
    assert.ok(c11.includes('\\noindent'), '11 must include \\noindent to prevent paragraph indent box overflow');

    // 14 fragment integration must actually invoke \pandocbounded
    const c14 = fs.readFileSync(path.join(FIXTURES_DIR, '14_pandoc_fragment_integration.tex'), 'utf-8');
    assert.ok(c14.includes('\\pandocbounded{\\includegraphics{'), '14 must invoke \\pandocbounded with an image');
  });

  it('4. LaTeX engine compilation across all 14 fixtures', (t) => {
    const pdflatexPath = detectTeXEngine();
    if (!pdflatexPath) {
      t.skip('No local TeX engine (pdflatex) detected in environment; compilation test skipped');
      return;
    }

    // When engine is available: compile all fixtures into a clean temporary directory outside the repo
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'latex-compilation-'));
    try {
      for (const name of EXPECTED_FIXTURES) {
        const fixturePath = path.join(FIXTURES_DIR, name);
        const cmd = `pdflatex -halt-on-error -interaction=nonstopmode -output-directory="${tmpDir}" "${fixturePath}"`;
        execSync(cmd, {
          cwd: FIXTURES_DIR,
          encoding: 'utf-8',
          timeout: 30000 // 30s timeout per compilation
        });
        const pdfPath = path.join(tmpDir, name.replace('.tex', '.pdf'));
        assert.ok(fs.existsSync(pdfPath), `PDF output must be generated for ${name}`);
        const stat = fs.statSync(pdfPath);
        assert.ok(stat.size > 0, `Generated PDF for ${name} must not be empty`);
      }
    } finally {
      // Clean up temporary compilation artifacts so none leak into repo
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {
        // ignore cleanup error
      }
    }
  });
});
