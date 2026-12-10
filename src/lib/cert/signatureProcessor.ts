export function parseHexColorRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Removes near-white paper backgrounds from scanned signatures and optionally
 * tints remaining ink strokes for clean contrast on light or dark certificates.
 */
export function knockoutWhitePixels(
  rgba: Uint8ClampedArray,
  whiteThreshold: number,
  tintRgb: [number, number, number] | null = null
): void {
  const clampThreshold = Math.max(80, Math.min(254, whiteThreshold));
  const softFloor = Math.max(20, clampThreshold - 42);
  const band = Math.max(1, clampThreshold - softFloor);

  for (let i = 0; i < rgba.length; i += 4) {
    const origAlpha = rgba[i + 3];
    if (origAlpha === 0) continue;

    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;

    if (luma >= clampThreshold) {
      rgba[i + 3] = 0;
      continue;
    }

    let factor = 1;
    if (luma > softFloor) {
      factor = 1 - (luma - softFloor) / band;
      factor = Math.pow(Math.max(0, Math.min(1, factor)), 1.3);
    }

    rgba[i + 3] = Math.round(origAlpha * factor);
    if (tintRgb) {
      rgba[i] = tintRgb[0];
      rgba[i + 1] = tintRgb[1];
      rgba[i + 2] = tintRgb[2];
    }
  }
}

export function buildProcessedSignatureCanvas(
  source: HTMLImageElement | HTMLCanvasElement,
  options: { removeWhiteBg: boolean; whiteThreshold: number; inkTint: string }
): HTMLCanvasElement {
  const srcW = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const srcH = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const out = document.createElement('canvas');
  out.width = Math.max(1, srcW);
  out.height = Math.max(1, srcH);

  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (!ctx || srcW < 1 || srcH < 1) return out;

  ctx.drawImage(source, 0, 0, srcW, srcH);
  if (!options.removeWhiteBg && !options.inkTint) {
    return out;
  }

  const imageData = ctx.getImageData(0, 0, srcW, srcH);
  const tintRgb = options.inkTint && options.inkTint !== 'original'
    ? parseHexColorRgb(options.inkTint)
    : null;

  if (options.removeWhiteBg) {
    knockoutWhitePixels(imageData.data, options.whiteThreshold, tintRgb);
  } else if (tintRgb) {
    const d = imageData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 8) {
        d[i] = tintRgb[0];
        d[i + 1] = tintRgb[1];
        d[i + 2] = tintRgb[2];
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return out;
}
