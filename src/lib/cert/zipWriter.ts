export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ bytes[i]) & 0xff];
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function safeFileSlug(value: string, fallback = 'certificate'): string {
  const cleaned = value
    .normalize('NFKD')
    .replace(/[^\w-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 72);
  return cleaned || fallback;
}

function getDosTimestamp(date = new Date()): { dosTime: number; dosDate: number } {
  const dosTime =
    (date.getHours() << 11) |
    (date.getMinutes() << 5) |
    Math.floor(date.getSeconds() / 2);
  const dosDate =
    ((Math.max(1980, date.getFullYear()) - 1980) << 9) |
    ((date.getMonth() + 1) << 5) |
    date.getDate();
  return { dosTime, dosDate };
}

/**
 * Pure TypeScript UTF-8 ZIP writer supporting progressive streaming to a WritableStream
 * (File System Access API) or returning an in-memory Blob fallback.
 */
export async function streamZipArchive(
  entries: AsyncIterable<ZipEntry> | Iterable<ZipEntry>,
  writeChunk?: (chunk: Uint8Array) => Promise<void> | void
): Promise<Blob | null> {
  const encoder = new TextEncoder();
  const { dosTime, dosDate } = getDosTimestamp();
  const blobParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;
  let centralSize = 0;
  let entryCount = 0;

  const emit = async (chunk: Uint8Array) => {
    if (writeChunk) {
      await writeChunk(chunk);
    } else {
      blobParts.push(chunk);
    }
  };

  for await (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const checksum = crc32(entry.data);
    const size = entry.data.length;

    const localHeader = new Uint8Array(30);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE method (already compressed PNG/WebP/JPG/PDF)
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);

    await emit(localHeader);
    await emit(nameBytes);
    await emit(entry.data);

    const centralHeader = new Uint8Array(46);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, localOffset, true);

    centralParts.push(centralHeader, nameBytes);
    centralSize += centralHeader.length + nameBytes.length;
    localOffset += localHeader.length + nameBytes.length + size;
    entryCount++;
  }

  for (const part of centralParts) {
    await emit(part);
  }

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entryCount, true);
  ev.setUint16(10, entryCount, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, localOffset, true);
  await emit(endRecord);

  if (writeChunk) return null;
  return new Blob(blobParts as BlobPart[], { type: 'application/zip' });
}
