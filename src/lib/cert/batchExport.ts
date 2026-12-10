import { buildMultiPagePdf, type PdfPageInput } from '@/lib/cert/pdfExporter';
import {
  canvasToMimeBlob,
  renderCertificateToCanvas,
  type CertStudioDesign,
} from '@/lib/cert/renderer';
import type { CertTemplatePreset, ExportFormat, RecipientRecord } from '@/lib/cert/types';
import { safeFileSlug, streamZipArchive, type ZipEntry } from '@/lib/cert/zipWriter';

export interface WritableStreamLike {
  write: (data: Uint8Array) => Promise<void>;
  close: () => Promise<void>;
}

export interface SaveFileHandleLike {
  createWritable: () => Promise<WritableStreamLike>;
}

export interface DirectoryHandleLike {
  getFileHandle: (name: string, opts: { create: boolean }) => Promise<SaveFileHandleLike>;
}

interface PickerWindow extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
  }) => Promise<SaveFileHandleLike>;
  showDirectoryPicker?: (options?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandleLike>;
}

export function clonePresetDesign(preset: CertTemplatePreset): CertStudioDesign {
  return {
    layers: {
      name: { ...preset.layers.name },
      subtitle: { ...preset.layers.subtitle },
      date: { ...preset.layers.date },
      credentialId: { ...preset.layers.credentialId },
    },
    signature: { ...preset.signature },
    qrCode: { ...preset.qrCode },
    customFontName: null,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    link.remove();
  }, 1500);
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image source.'));
    img.src = src;
  });
}

export function createSyntheticDirectorSignature(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 460;
  canvas.height = 140;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.strokeStyle = '#111111';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4.5;

  ctx.beginPath();
  ctx.moveTo(34, 96);
  ctx.bezierCurveTo(66, 22, 114, 18, 92, 92);
  ctx.bezierCurveTo(80, 122, 134, 64, 166, 74);
  ctx.bezierCurveTo(186, 80, 206, 52, 232, 72);
  ctx.bezierCurveTo(250, 86, 282, 46, 314, 68);
  ctx.bezierCurveTo(334, 82, 370, 56, 422, 64);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(52, 112);
  ctx.bezierCurveTo(160, 102, 280, 98, 404, 106);
  ctx.stroke();
  return canvas;
}

export function supportsDirectoryExport(): boolean {
  return typeof window !== 'undefined' && typeof (window as PickerWindow).showDirectoryPicker === 'function';
}

export async function pickSaveDirectory(): Promise<DirectoryHandleLike | null> {
  const win = window as PickerWindow;
  if (!win.showDirectoryPicker) return null;
  return win.showDirectoryPicker({ mode: 'readwrite' });
}

export async function pickZipFileHandle(suggestedName: string): Promise<SaveFileHandleLike | null> {
  const win = window as PickerWindow;
  if (!win.showSaveFilePicker) return null;
  try {
    return await win.showSaveFilePicker({
      suggestedName,
      types: [{ description: 'ZIP Archive', accept: { 'application/zip': ['.zip'] } }],
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return null;
  }
}

export function getExportFileExtension(format: ExportFormat): string {
  if (format === 'webp') return 'webp';
  if (format === 'jpeg') return 'jpg';
  if (format === 'pdf' || format === 'multipage-pdf') return 'pdf';
  return 'png';
}

export function buildCertificateFilename(
  record: RecipientRecord,
  format: ExportFormat
): string {
  const slugName = safeFileSlug(record.name, `recipient-${record.index + 1}`);
  const slugId = safeFileSlug(record.credentialId, String(record.index + 1));
  return `${slugId}-${slugName}.${getExportFileExtension(format)}`;
}

export async function renderSingleCertificateBlob(options: {
  record: RecipientRecord;
  design: CertStudioDesign;
  width: number;
  height: number;
  format: ExportFormat;
  background: HTMLImageElement | null;
  signatureCanvas: HTMLCanvasElement | null;
  fallbackBg: string;
}): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = options.width;
  canvas.height = options.height;

  renderCertificateToCanvas(canvas, {
    width: options.width,
    height: options.height,
    background: options.background,
    signatureCanvas: options.signatureCanvas,
    record: options.record,
    design: options.design,
    fallbackBg: options.fallbackBg,
  });

  if (options.format === 'webp') {
    return canvasToMimeBlob(canvas, 'image/webp', 0.92);
  }
  if (options.format === 'jpeg') {
    return canvasToMimeBlob(canvas, 'image/jpeg', 0.92);
  }
  if (options.format === 'pdf' || options.format === 'multipage-pdf') {
    const jpegBlob = await canvasToMimeBlob(canvas, 'image/jpeg', 0.9);
    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
    return buildMultiPagePdf([{ jpegBytes, width: options.width, height: options.height }]);
  }
  return canvasToMimeBlob(canvas, 'image/png', 1);
}

export async function runBatchExport(options: {
  records: RecipientRecord[];
  design: CertStudioDesign;
  width: number;
  height: number;
  format: ExportFormat;
  background: HTMLImageElement | null;
  signatureCanvas: HTMLCanvasElement | null;
  fallbackBg: string;
  batchSlug: string;
  directoryHandle?: DirectoryHandleLike | null;
  zipFileHandle?: SaveFileHandleLike | null;
  onProgress: (done: number, total: number, label: string) => void;
  isCancelled: () => boolean;
}): Promise<{ exported: number; cancelled: boolean; mode: 'pdf' | 'folder' | 'zip' }> {
  const { records, format, width, height } = options;
  const total = records.length;
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;

  const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

  if (format === 'multipage-pdf') {
    const pages: PdfPageInput[] = [];
    for (let i = 0; i < total; i++) {
      if (options.isCancelled()) {
        return { exported: i, cancelled: true, mode: 'pdf' };
      }
      const record = records[i];
      renderCertificateToCanvas(offscreen, {
        width,
        height,
        background: options.background,
        signatureCanvas: options.signatureCanvas,
        record,
        design: options.design,
        fallbackBg: options.fallbackBg,
      });
      const jpegBlob = await canvasToMimeBlob(offscreen, 'image/jpeg', 0.88);
      pages.push({
        jpegBytes: new Uint8Array(await jpegBlob.arrayBuffer()),
        width,
        height,
      });
      options.onProgress(i + 1, total, record.name);
      if (i % 4 === 3) await yieldToUi();
    }
    const pdfBlob = buildMultiPagePdf(pages);
    triggerBlobDownload(pdfBlob, `${options.batchSlug}-all-certificates.pdf`);
    return { exported: total, cancelled: false, mode: 'pdf' };
  }

  if (options.directoryHandle) {
    let written = 0;
    for (let i = 0; i < total; i++) {
      if (options.isCancelled()) {
        return { exported: written, cancelled: true, mode: 'folder' };
      }
      const record = records[i];
      const blob = await renderRecordForBatch(offscreen, record, options);
      const filename = buildCertificateFilename(record, format);
      const fileHandle = await options.directoryHandle.getFileHandle(filename, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(new Uint8Array(await blob.arrayBuffer()));
      await writable.close();
      written++;
      options.onProgress(written, total, record.name);
      if (i % 4 === 3) await yieldToUi();
    }
    return { exported: written, cancelled: false, mode: 'folder' };
  }

  const zipWritable = options.zipFileHandle ? await options.zipFileHandle.createWritable() : null;
  let aborted = false;
  let exported = 0;

  async function* generateZipEntries(): AsyncGenerator<ZipEntry> {
    for (let i = 0; i < total; i++) {
      if (options.isCancelled()) {
        aborted = true;
        return;
      }
      const record = records[i];
      const blob = await renderRecordForBatch(offscreen, record, options);
      const data = new Uint8Array(await blob.arrayBuffer());
      exported++;
      options.onProgress(exported, total, record.name);
      yield {
        name: buildCertificateFilename(record, format),
        data,
      };
      if (i % 4 === 3) await yieldToUi();
    }
  }

  try {
    const zipBlob = await streamZipArchive(
      generateZipEntries(),
      zipWritable ? (chunk) => zipWritable.write(chunk) : undefined
    );
    if (zipWritable) {
      await zipWritable.close();
    } else if (zipBlob && !aborted) {
      triggerBlobDownload(zipBlob, `${options.batchSlug}-certificates.zip`);
    }
  } catch (err) {
    if (zipWritable) {
      try {
        await zipWritable.close();
      } catch {
        // Ignore close error on failed stream
      }
    }
    throw err;
  }

  return { exported, cancelled: aborted, mode: 'zip' };
}

async function renderRecordForBatch(
  canvas: HTMLCanvasElement,
  record: RecipientRecord,
  options: {
    design: CertStudioDesign;
    width: number;
    height: number;
    format: ExportFormat;
    background: HTMLImageElement | null;
    signatureCanvas: HTMLCanvasElement | null;
    fallbackBg: string;
  }
): Promise<Blob> {
  renderCertificateToCanvas(canvas, {
    width: options.width,
    height: options.height,
    background: options.background,
    signatureCanvas: options.signatureCanvas,
    record,
    design: options.design,
    fallbackBg: options.fallbackBg,
  });

  if (options.format === 'webp') {
    return canvasToMimeBlob(canvas, 'image/webp', 0.9);
  }
  if (options.format === 'jpeg') {
    return canvasToMimeBlob(canvas, 'image/jpeg', 0.9);
  }
  if (options.format === 'pdf') {
    const jpegBlob = await canvasToMimeBlob(canvas, 'image/jpeg', 0.88);
    return buildMultiPagePdf([
      {
        jpegBytes: new Uint8Array(await jpegBlob.arrayBuffer()),
        width: options.width,
        height: options.height,
      },
    ]);
  }
  return canvasToMimeBlob(canvas, 'image/png', 1);
}
