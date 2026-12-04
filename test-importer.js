// Run: node test-importer.js
const assert = require('assert');
const zlib = require('zlib');
const I = require('./importer.js');

(async function () {
  // 1. Exact verbatim AI prompt check
  const expectedPrompt = 'Act as an ADHD study coach. Break down my attached lecture notes or syllabus into bite-sized 15-to-45-minute study tasks for a 15-day cycle. Output ONLY plain lines in this exact format with no intro or bullet points: Subject Name | Task Title | Points (1-5) | Copies (1-5). Use 1 pt for easy 10-min tasks, 2-3 pts for light review/practice, and 4-5 pts for heavy labs/revision.';
  assert.strictEqual(I.AI_PROMPT, expectedPrompt);

  // 2. Forgiving bulk line parser
  const messy = [
    'Sure, here is your study plan:',
    '',
    'Subject Name | Task Title | Points | Copies',
    '---|---',
    '1. KT34302 | Review Lecture Slides | 1 | 3',
    '- Database Systems | Practice SQL Queries | 2 | 2',
    '* Discrete Math | Solve Graph Set | 4',
    '• Physics | Read Chapter 2',
    'Random intro text ignored'
  ].join('\n');

  const parsed = I.parseBulkLines(messy, 'General');
  assert.strictEqual(parsed.length, 4);
  assert.deepStrictEqual(parsed[0], { subject: 'KT34302', name: 'Review Lecture Slides', pts: 1, copies: 3 });
  assert.deepStrictEqual(parsed[1], { subject: 'Database Systems', name: 'Practice SQL Queries', pts: 2, copies: 2 });
  assert.deepStrictEqual(parsed[2], { subject: 'Discrete Math', name: 'Solve Graph Set', pts: 4, copies: 1 });
  assert.deepStrictEqual(parsed[3], { subject: 'Physics', name: 'Read Chapter 2', pts: 2, copies: 1 });

  // Sample AI text check
  const sampleParsed = I.parseBulkLines(I.SAMPLE_AI_TEXT);
  assert.strictEqual(sampleParsed.length, 6);
  assert.strictEqual(sampleParsed[4].copies, 1);

  // Fallback plain bullet lines without pipes
  const plain = I.parseBulkLines('- Skim Chapter 3\n2. Practice Past Paper\n', 'Algorithms');
  assert.strictEqual(plain.length, 2);
  assert.deepStrictEqual(plain[0], { subject: 'Algorithms', name: 'Skim Chapter 3', pts: 2, copies: 1 });

  // 3. Uncompressed PDF text extraction
  const uncompressedPdf = Buffer.from(
    '%PDF-1.4\n1 0 obj\n<< /Length 70 >>\nstream\nBT\n/F1 12 Tf\n72 720 Td\n(Operating Systems | Read Notes | 1 | 2) Tj\nET\nendstream\nendobj\n%%EOF',
    'latin1'
  );
  const txtUncomp = await I.extractTextFromPdfBytes(new Uint8Array(uncompressedPdf));
  assert.ok(txtUncomp.includes('Operating Systems | Read Notes | 1 | 2'), 'Uncompressed PDF text extracted');

  // 4. Compressed (/FlateDecode) PDF text extraction
  const contentStream = Buffer.from(
    'BT\n/F1 12 Tf\n72 720 Td\n(Database Systems | Normalisation Practice | 2 | 3) Tj\n0 -18 Td\n[(KT34302 ) -150 (| Pitch Deck Review | 3 | 1)] TJ\nET\n',
    'latin1'
  );
  const deflated = zlib.deflateSync(contentStream);
  const pdfHead = Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Filter /FlateDecode /Length ${deflated.length} >>\nstream\n`, 'latin1');
  const pdfTail = Buffer.from('\nendstream\nendobj\n%%EOF', 'latin1');
  const compressedPdf = Buffer.concat([pdfHead, deflated, pdfTail]);

  const txtComp = await I.extractTextFromPdfBytes(new Uint8Array(compressedPdf));
  assert.ok(txtComp.includes('Database Systems | Normalisation Practice | 2 | 3'), 'FlateDecode Tj extracted');
  assert.ok(txtComp.includes('KT34302 | Pitch Deck Review | 3 | 1'), 'FlateDecode TJ array extracted');

  console.log('OK: AI prompt, forgiving parser, uncompressed PDF, and FlateDecode PDF extraction all passed');
})();
