import { describe, it, expect } from 'vitest';
import { normalizeVietnamese, matchesVietnamese } from '@/lib/search';

describe('Vietnamese accent-insensitive search', () => {
  it('strips diacritics and normalizes đ/Đ to d', () => {
    expect(normalizeVietnamese('Toán học lớp 5')).toBe('toan hoc lop 5');
    expect(normalizeVietnamese('Đường thẳng vuông góc')).toBe('duong thang vuong goc');
  });

  it('matches accented Vietnamese strings from unaccented queries', () => {
    expect(matchesVietnamese('Toán học', 'toan')).toBe(true);
    expect(matchesVietnamese('Đường tròn', 'duong')).toBe(true);
    expect(matchesVietnamese('Tiếng Việt', 'tieng viet')).toBe(true);
    expect(matchesVietnamese('Lịch sử', 'toan')).toBe(false);
  });
});
