import { drawVerificationQr } from '@/lib/cert/qrOverlay';
import type {
  FontChoice,
  LayerKey,
  QrConfig,
  RecipientRecord,
  RenderReport,
  SignatureConfig,
  TextLayerConfig,
  TextLayerKey,
} from '@/lib/cert/types';

export interface CertStudioDesign {
  layers: Record<TextLayerKey, TextLayerConfig>;
  signature: SignatureConfig;
  qrCode: QrConfig;
  customFontName: string | null;
}

export interface PreviewOverlayOptions {
  selectedLayer: LayerKey | null;
  dragging: boolean;
  snapX: boolean;
  snapY: boolean;
  accentColor: string;
}

export interface RenderedLayerBox {
  key: LayerKey;
  left: number;
  top: number;
  width: number;
  height: number;
}

export function resolveFontFamily(
  choice: FontChoice,
  customFontName: string | null
): string {
  if (choice === 'custom' && customFontName) {
    return `"${customFontName}", "General Sans", ui-sans-serif, system-ui, sans-serif`;
  }
  if (choice === 'mono') {
    return '"Departure Mono", ui-monospace, monospace';
  }
  if (choice === 'serif' || choice === 'italic-serif') {
    return 'Georgia, "Times New Roman", serif';
  }
  return '"General Sans", ui-sans-serif, system-ui, sans-serif';
}

function formatCanvasFont(
  layer: TextLayerConfig,
  pxSize: number,
  customFontName: string | null
): string {
  const style = layer.font === 'italic-serif' ? 'italic ' : '';
  const family = resolveFontFamily(layer.font, customFontName);
  return `${style}${layer.weight} ${pxSize.toFixed(1)}px ${family}`;
}

export function interpolateTemplateTokens(template: string, record: RecipientRecord): string {
  if (!template.includes('{')) return template;
  const lookup: Record<string, string> = {
    name: record.name,
    subtitle: record.subtitle,
    track: record.subtitle,
    date: record.date,
    id: record.credentialId,
    credentialid: record.credentialId,
    index: String(record.index + 1),
  };
  for (const [k, v] of Object.entries(record.custom)) {
    lookup[k.trim().toLowerCase()] = v;
  }
  return template.replace(/\{([^{}]+)\}/g, (full, rawKey: string) => {
    const key = rawKey.trim().toLowerCase();
    return key in lookup ? lookup[key] : full;
  });
}

export function computeSnapCoordinate(raw: number, threshold = 0.012): { value: number; snapped: boolean } {
  const clamped = Math.max(0.05, Math.min(0.95, raw));
  if (Math.abs(clamped - 0.5) <= threshold) {
    return { value: 0.5, snapped: true };
  }
  return { value: Number(clamped.toFixed(4)), snapped: false };
}

export function hitTestRenderedLayer(
  canvasX: number,
  canvasY: number,
  boxes: RenderedLayerBox[]
): LayerKey | null {
  for (let i = boxes.length - 1; i >= 0; i--) {
    const b = boxes[i];
    if (
      canvasX >= b.left - 8 &&
      canvasX <= b.left + b.width + 8 &&
      canvasY >= b.top - 8 &&
      canvasY <= b.top + b.height + 8
    ) {
      return b.key;
    }
  }
  return null;
}

export function extractTemplateInkColor(image: HTMLImageElement): string {
  const probe = document.createElement('canvas');
  probe.width = 48;
  probe.height = 34;
  const ctx = probe.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '#111111';
  ctx.drawImage(image, 0, 0, 48, 34);
  const data = ctx.getImageData(0, 0, 48, 34).data;
  let lumSum = 0;
  for (let i = 0; i < data.length; i += 4) {
    lumSum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  const avgLum = lumSum / (48 * 34);
  return avgLum < 120 ? '#F2EEE8' : '#111111';
}

export function renderCertificateToCanvas(
  canvas: HTMLCanvasElement,
  options: {
    width: number;
    height: number;
    background: HTMLImageElement | null;
    signatureCanvas: HTMLCanvasElement | null;
    record: RecipientRecord;
    design: CertStudioDesign;
    fallbackBg?: string;
    overlay?: PreviewOverlayOptions;
  }
): { report: RenderReport; boxes: RenderedLayerBox[] } {
  const { width, height, background, signatureCanvas, record, design, fallbackBg, overlay } = options;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { report: { overflowed: [], minFontPxUsed: 999 }, boxes: [] };
  }

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  if (background && background.complete && background.naturalWidth > 0) {
    ctx.drawImage(background, 0, 0, width, height);
  } else {
    ctx.fillStyle = fallbackBg ?? '#F6F5F9';
    ctx.fillRect(0, 0, width, height);
  }

  const overflowed: TextLayerKey[] = [];
  let minFontPxUsed = 999;
  const boxes: RenderedLayerBox[] = [];

  const textMap: Record<TextLayerKey, string> = {
    name: interpolateTemplateTokens(record.name, record),
    subtitle: interpolateTemplateTokens(record.subtitle, record),
    date: interpolateTemplateTokens(record.date, record),
    credentialId: interpolateTemplateTokens(record.credentialId, record),
  };

  (['subtitle', 'date', 'credentialId', 'name'] as TextLayerKey[]).forEach((key) => {
    const layer = design.layers[key];
    if (!layer.visible) return;

    const rawText = (textMap[key] ?? '').trim();
    if (!rawText) return;
    const text = layer.uppercase ? rawText.toUpperCase() : rawText;

    const maxPxWidth = Math.max(40, width * layer.maxWidth);
    const basePx = Math.max(layer.minFontPx, (width * layer.fontSizePct) / 100);
    let fontSize = basePx;

    const ctxWithSpacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if (typeof ctxWithSpacing.letterSpacing === 'string') {
      ctxWithSpacing.letterSpacing = `${layer.letterSpacing}em`;
    }

    ctx.font = formatCanvasFont(layer, fontSize, design.customFontName);
    while (ctx.measureText(text).width > maxPxWidth && fontSize > layer.minFontPx) {
      fontSize = Math.max(layer.minFontPx, fontSize - 2);
      ctx.font = formatCanvasFont(layer, fontSize, design.customFontName);
    }

    const measuredWidth = Math.min(maxPxWidth, ctx.measureText(text).width);
    if (ctx.measureText(text).width > maxPxWidth + 2) {
      overflowed.push(key);
    }
    minFontPxUsed = Math.min(minFontPxUsed, Math.round(fontSize));

    const anchorX = width * layer.x;
    const anchorY = height * layer.y;
    ctx.fillStyle = layer.color;
    ctx.textAlign = layer.align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, anchorX, anchorY, maxPxWidth);

    const boxLeft =
      layer.align === 'center'
        ? anchorX - measuredWidth / 2
        : layer.align === 'right'
          ? anchorX - measuredWidth
          : anchorX;
    boxes.push({
      key,
      left: boxLeft,
      top: anchorY - fontSize * 0.65,
      width: Math.max(36, measuredWidth),
      height: fontSize * 1.3,
    });
  });

  if (design.signature.visible && signatureCanvas && signatureCanvas.width > 0 && signatureCanvas.height > 0) {
    const maxW = width * design.signature.maxWidth;
    const maxH = height * design.signature.maxHeight;
    const ratio = Math.min(maxW / signatureCanvas.width, maxH / signatureCanvas.height);
    const drawW = Math.max(12, signatureCanvas.width * ratio);
    const drawH = Math.max(12, signatureCanvas.height * ratio);
    const cx = width * design.signature.x;
    const cy = height * design.signature.y;
    const left = cx - drawW / 2;
    const top = cy - drawH / 2;

    ctx.drawImage(signatureCanvas, left, top, drawW, drawH);
    boxes.push({
      key: 'signature',
      left,
      top,
      width: drawW,
      height: drawH,
    });
  }

  if (design.qrCode.visible) {
    const sizePx = Math.max(40, (width * design.qrCode.sizePct) / 100);
    const cx = width * design.qrCode.x;
    const cy = height * design.qrCode.y;
    drawVerificationQr(ctx, {
      value: record.verifyUrl || record.credentialId || 'https://certart.sagarithm.me',
      x: cx,
      y: cy,
      sizePx,
      fgColor: design.qrCode.fgColor,
      bgColor: design.qrCode.bgColor,
    });
    boxes.push({
      key: 'qrCode',
      left: cx - sizePx / 2,
      top: cy - sizePx / 2,
      width: sizePx,
      height: sizePx,
    });
  }

  if (overlay?.selectedLayer) {
    const selectedBox = boxes.find((b) => b.key === overlay.selectedLayer);
    if (selectedBox) {
      ctx.save();
      if (overlay.snapX) {
        ctx.strokeStyle = overlay.accentColor;
        ctx.lineWidth = Math.max(1.5, width * 0.0014);
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(width * 0.5, 0);
        ctx.lineTo(width * 0.5, height);
        ctx.stroke();
      }
      if (overlay.snapY) {
        ctx.strokeStyle = overlay.accentColor;
        ctx.lineWidth = Math.max(1.5, width * 0.0014);
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(0, height * 0.5);
        ctx.lineTo(width, height * 0.5);
        ctx.stroke();
      }

      ctx.strokeStyle = overlay.dragging ? overlay.accentColor : 'rgba(111, 95, 242, 0.78)';
      ctx.lineWidth = Math.max(2, width * 0.0018);
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(
        selectedBox.left - 8,
        selectedBox.top - 6,
        selectedBox.width + 16,
        selectedBox.height + 12
      );
      ctx.restore();
    }
  }

  ctx.restore();
  return {
    report: {
      overflowed,
      minFontPxUsed: minFontPxUsed === 999 ? 0 : minFontPxUsed,
    },
    boxes,
  };
}

export function canvasToMimeBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/webp' | 'image/jpeg',
  quality = 0.92
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Could not encode canvas as ${mimeType}.`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}
