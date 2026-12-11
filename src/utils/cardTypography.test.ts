import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeCardText,
  buildBreakableStudySegments,
  getFlashcardTextSizeClass,
  hyphenateLongProseWord,
  isCodeLikeToken,
} from './cardTypography';

test('analyzeCardText measures total length, longest token, and longest solid run', () => {
  const metrics = analyzeCardText(
    'Why must std::os::windows::process::CommandExt be gated with #[cfg(target_os = "windows")]?'
  );
  assert.equal(metrics.longestTokenLength, 'std::os::windows::process::CommandExt'.length);
  assert.equal(metrics.longestSolidRunLength, '"windows")]?'.length);
  assert.ok(metrics.totalLength > 80);
});

test('getFlashcardTextSizeClass dynamically shrinks font size for long tokens and long cards', () => {
  const shortCard = getFlashcardTextSizeClass('What is Raft leader election?');
  const mediumTokenCard = getFlashcardTextSizeClass(
    'Explain how ChemiosmoticPhosphorylation drives ATP synthesis.'
  );
  const rustPathCard = getFlashcardTextSizeClass(
    'Why must std::os::windows::process::CommandExt be gated with #[cfg(target_os = "windows")]?'
  );

  assert.match(shortCard, /^text-lg\s/);
  assert.match(mediumTokenCard, /^text-\[15px\]\s/);
  assert.match(rustPathCard, /^text-sm\s/);
});

test('isCodeLikeToken accurately distinguishes code symbols/keywords from natural prose words', () => {
  assert.equal(isCodeLikeToken('std::os::windows::process::CommandExt'), true);
  assert.equal(isCodeLikeToken('#[cfg(target_os = "windows")]?'), true);
  assert.equal(isCodeLikeToken('CommandExtensionBuilderFactory'), true);
  assert.equal(isCodeLikeToken('CREATE_NO_WINDOW_FLAG'), true);
  assert.equal(isCodeLikeToken('rustls-tls'), true);
  assert.equal(isCodeLikeToken('--no-default-features'), true);
  assert.equal(isCodeLikeToken('sha256Digest'), true);

  assert.equal(isCodeLikeToken('Chemiosmosis'), false);
  assert.equal(isCodeLikeToken('Chemiosmosis?'), false);
  assert.equal(isCodeLikeToken('pneumonoultramicroscopicsilicovolcanoconiosis'), false);
  assert.equal(isCodeLikeToken('Electroencephalographically'), false);
});

test('hyphenateLongProseWord adds soft hyphens only to long prose words and NEVER to code tokens', () => {
  assert.equal(hyphenateLongProseWord('Chemiosmosis'), 'Chemiosmosis');
  assert.equal(hyphenateLongProseWord('CommandExtensionBuilderFactory'), 'CommandExtensionBuilderFactory');
  assert.equal(hyphenateLongProseWord('CREATE_NO_WINDOW_PROCESS_FLAG'), 'CREATE_NO_WINDOW_PROCESS_FLAG');

  const prose = hyphenateLongProseWord('pneumonoultramicroscopicsilicovolcanoconiosis');
  assert.ok(prose.includes('\u00AD'));
  assert.equal(prose.replace(/\u00AD/g, ''), 'pneumonoultramicroscopicsilicovolcanoconiosis');
});

test('buildBreakableStudySegments keeps code tokens hyphen-free with clean wbr break points', () => {
  const prompt =
    'Why must std::os::windows::process::CommandExt and CommandExtensionBuilderFactory avoid synthetic dashes?';
  const segments = buildBreakableStudySegments(prompt);

  assert.equal(segments.map((s) => s.text).join(''), prompt);

  const codeSegments = segments.filter((s) => s.noHyphen);
  assert.ok(codeSegments.length >= 6, 'code path and camelCase identifier should split at clean boundaries');
  for (const seg of codeSegments) {
    assert.equal(seg.text.includes('\u00AD'), false, `code segment "${seg.text}" must never contain a soft hyphen`);
  }
  assert.ok(codeSegments.some((s) => s.text === 'std::' && s.breakAfter));
  assert.ok(codeSegments.some((s) => s.text === 'Command' && s.breakAfter));
});

test('buildBreakableStudySegments allows soft hyphenation for ultra-long prose words alongside code', () => {
  const mixed = 'Explain pneumonoultramicroscopicsilicovolcanoconiosis vs rustls-tls.';
  const segments = buildBreakableStudySegments(mixed);

  const proseSeg = segments.find((s) => !s.noHyphen && s.text.includes('pneumono'));
  const codeSeg = segments.find((s) => s.noHyphen && s.text.includes('rustls-tls'));

  assert.ok(proseSeg?.text.includes('\u00AD'), 'plain long prose word should allow hyphenated wrapping');
  assert.ok(codeSeg, 'kebab-case flag/crate name should be marked noHyphen');
  assert.equal(codeSeg?.text.includes('\u00AD'), false);
});
