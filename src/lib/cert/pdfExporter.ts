export interface PdfPageInput {
  jpegBytes: Uint8Array;
  width: number;
  height: number;
}

function asciiBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/**
 * Pure TypeScript PDF 1.4 builder supporting fast native JPEG (/DCTDecode) streams
 * for both single-page certificates and combined multi-page print packets.
 */
export function buildMultiPagePdf(pages: PdfPageInput[]): Blob {
  if (pages.length === 0) {
    throw new Error('At least one rendered page is required to build a PDF.');
  }

  const parts: Uint8Array[] = [asciiBytes('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n')];
  const offsets: number[] = [0];
  let byteLength = parts[0].length;

  function appendObject(objNum: number, segments: Uint8Array[]) {
    offsets[objNum] = byteLength;
    for (const seg of segments) {
      parts.push(seg);
      byteLength += seg.length;
    }
  }

  const pageObjectIds: number[] = [];
  let nextObjId = 3;
  for (let i = 0; i < pages.length; i++) {
    pageObjectIds.push(nextObjId);
    nextObjId += 3;
  }

  appendObject(1, [asciiBytes('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')]);
  const kidsList = pageObjectIds.map((id) => `${id} 0 R`).join(' ');
  appendObject(2, [
    asciiBytes(`2 0 obj\n<< /Type /Pages /Kids [ ${kidsList} ] /Count ${pages.length} >>\nendobj\n`),
  ]);

  pages.forEach((page, idx) => {
    const pageId = pageObjectIds[idx];
    const imageId = pageId + 1;
    const contentId = pageId + 2;

    const landscape = page.width >= page.height;
    const ptWidth = landscape ? 842 : 595;
    const ptHeight = (ptWidth * page.height) / Math.max(1, page.width);
    const contentStream = asciiBytes(
      `q\n${ptWidth.toFixed(3)} 0 0 ${ptHeight.toFixed(3)} 0 0 cm\n/Im${idx} Do\nQ\n`
    );

    appendObject(pageId, [
      asciiBytes(
        `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptWidth.toFixed(3)} ${ptHeight.toFixed(3)}] /Resources << /XObject << /Im${idx} ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
      ),
    ]);

    appendObject(imageId, [
      asciiBytes(
        `${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${Math.round(page.width)} /Height ${Math.round(page.height)} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
      ),
      page.jpegBytes,
      asciiBytes('\nendstream\nendobj\n'),
    ]);

    appendObject(contentId, [
      asciiBytes(`${contentId} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n`),
      contentStream,
      asciiBytes('\nendstream\nendobj\n'),
    ]);
  });

  const xrefStart = byteLength;
  let xref = `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < offsets.length; id++) {
    xref += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  parts.push(asciiBytes(xref));

  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}
