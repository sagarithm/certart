import { describe, expect, it } from 'vitest';
import { buildMultiPagePdf } from '@/lib/cert/pdfExporter';
import { knockoutWhitePixels, parseHexColorRgb } from '@/lib/cert/signatureProcessor';
import { crc32, safeFileSlug, streamZipArchive } from '@/lib/cert/zipWriter';

describe('signature background knockout & ink tint', () => {
  it('knocks out pure and near-white pixels and preserves dark strokes with optional tint', () => {
    const pixels = new Uint8ClampedArray([
      255, 255, 255, 255, // pure white paper -> transparent
      240, 240, 240, 255, // light paper threshold -> transparent
      16, 16, 16, 255, // dark ink stroke -> kept & tinted
      0, 0, 0, 0, // already transparent -> untouched
    ]);

    const tint = parseHexColorRgb('#6F5FF2');
    expect(tint).toEqual([111, 95, 242]);

    knockoutWhitePixels(pixels, 230, tint);

    expect(pixels[3]).toBe(0);
    expect(pixels[7]).toBe(0);
    expect(pixels[8]).toBe(111);
    expect(pixels[9]).toBe(95);
    expect(pixels[10]).toBe(242);
    expect(pixels[11]).toBe(255);
    expect(pixels[15]).toBe(0);
  });
});

describe('multi-page PDF builder (/DCTDecode)', () => {
  it('builds a valid multi-page PDF 1.4 packet with exact page count and JPEG streams', async () => {
    const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0xff, 0xd9]);
    const pdfBlob = buildMultiPagePdf([
      { jpegBytes: fakeJpeg, width: 1600, height: 1130 },
      { jpegBytes: fakeJpeg, width: 1600, height: 1130 },
      { jpegBytes: fakeJpeg, width: 1600, height: 1130 },
    ]);

    expect(pdfBlob.type).toBe('application/pdf');
    const text = new TextDecoder('latin1').decode(new Uint8Array(await pdfBlob.arrayBuffer()));

    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text).toContain('/Type /Catalog /Pages 2 0 R');
    expect(text).toContain('/Count 3');
    expect(text).toContain('/Filter /DCTDecode');
    expect(text).toContain('/MediaBox [0 0 842.000 594.663]');
    expect(text).toContain('xref\n');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
  });
});

describe('streaming ZIP writer & file slug helper', () => {
  it('computes standard CRC32 and sanitizes UTF-8 filenames safely', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
    expect(safeFileSlug('Rivera, Alex / Track #1!')).toBe('Rivera_Alex_Track_1');
  });

  it('produces valid PKZIP container in both buffered Blob and chunk streaming modes', async () => {
    const entries = [
      { name: 'CERT-001.txt', data: new TextEncoder().encode('Certificate One') },
      { name: 'CERT-002.txt', data: new TextEncoder().encode('Certificate Two') },
    ];

    const zipBlob = await streamZipArchive(entries);
    expect(zipBlob).not.toBeNull();
    const bytes = new Uint8Array(await zipBlob!.arrayBuffer());
    const dv = new DataView(bytes.buffer);

    expect(dv.getUint32(0, true)).toBe(0x04034b50); // Local header PK\x03\x04
    expect(dv.getUint16(6, true)).toBe(0x0800); // UTF-8 filename flag
    const eocdOffset = bytes.length - 22;
    expect(dv.getUint32(eocdOffset, true)).toBe(0x06054b50); // EOCD PK\x05\x06
    expect(dv.getUint16(eocdOffset + 8, true)).toBe(2);

    const streamedChunks: Uint8Array[] = [];
    const nullResult = await streamZipArchive(entries, (chunk) => {
      streamedChunks.push(chunk);
    });
    expect(nullResult).toBeNull();
    const totalStreamedLen = streamedChunks.reduce((acc, c) => acc + c.length, 0);
    expect(totalStreamedLen).toBe(bytes.length);
  });
});
