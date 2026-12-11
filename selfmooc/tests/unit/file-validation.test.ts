import { describe, it, expect } from 'vitest';
import { validateFileMagicBytes, MAX_UPLOAD_BYTES } from '@/lib/file-validation';

describe('validateFileMagicBytes', () => {
  it('accepts valid PDF, PNG, and JPEG buffers', () => {
    const pdf = Buffer.from('%PDF-1.7\n1 0 obj\n', 'ascii');
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);

    expect(validateFileMagicBytes(pdf)).toMatchObject({
      valid: true,
      detectedType: 'application/pdf',
    });
    expect(validateFileMagicBytes(png)).toMatchObject({
      valid: true,
      detectedType: 'image/png',
    });
    expect(validateFileMagicBytes(jpg)).toMatchObject({
      valid: true,
      detectedType: 'image/jpeg',
    });
  });

  it('rejects spoofed HTML, SVG, executable binaries, and oversized buffers', () => {
    const html = Buffer.from('<!DOCTYPE html><html><script>alert(1)</script></html>', 'utf8');
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>', 'utf8');
    const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00]);
    const oversized = Buffer.alloc(MAX_UPLOAD_BYTES + 1);

    expect(validateFileMagicBytes(html).valid).toBe(false);
    expect(validateFileMagicBytes(svg).valid).toBe(false);
    expect(validateFileMagicBytes(exe).valid).toBe(false);
    expect(validateFileMagicBytes(oversized).valid).toBe(false);
  });
});
