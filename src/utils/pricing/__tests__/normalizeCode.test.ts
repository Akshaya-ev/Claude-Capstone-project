import { normalizeCode } from '../normalizeCode';

describe('[pricing] - normalizeCode', () => {
  test('ignores case and leading/trailing spaces (REQ-02, P-01)', () => {
    expect(normalizeCode(' save10 ')).toBe('SAVE10');
    expect(normalizeCode('Flat5')).toBe('FLAT5');
    expect(normalizeCode('\tfreeship\n')).toBe('FREESHIP');
  });

  test('leaves an already normalized code unchanged', () => {
    expect(normalizeCode('SAVE10')).toBe('SAVE10');
  });

  test('returns an empty string for empty or whitespace-only input', () => {
    expect(normalizeCode('')).toBe('');
    expect(normalizeCode('   ')).toBe('');
  });

  test('does not remove spaces inside the code', () => {
    expect(normalizeCode('save 10')).toBe('SAVE 10');
  });
});
