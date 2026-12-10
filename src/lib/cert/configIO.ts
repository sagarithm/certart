import { clonePresetDesign } from '@/lib/cert/batchExport';
import { CERT_PRESETS } from '@/lib/cert/presets';
import type { CertStudioDesign } from '@/lib/cert/renderer';
import type {
  DateFormatPreset,
  TemplatePresetId,
  TextLayerConfig,
  TextLayerKey,
} from '@/lib/cert/types';

export interface CertStudioSettingsPayload {
  presetId: TemplatePresetId;
  design: CertStudioDesign;
  defaultSubtitle: string;
  defaultDate: string;
  dateFormat: DateFormatPreset;
  customDateText: string;
  includeTime: boolean;
  defaultTime: string;
  timezoneLabel: string;
  idPrefix: string;
}

const VALID_DATE_FORMATS = new Set<DateFormatPreset>([
  'long',
  'short',
  'iso',
  'dmy',
  'mdy',
  'custom',
]);

const VALID_ALIGNS = new Set(['left', 'center', 'right']);
const VALID_FONTS = new Set(['sans', 'mono', 'serif', 'italic-serif']);

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function sanitizeLayer(raw: unknown, fallback: TextLayerConfig): TextLayerConfig {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const obj = raw as Record<string, unknown>;
  const weight = obj.weight === 400 || obj.weight === 500 || obj.weight === 700 ? obj.weight : fallback.weight;
  return {
    visible: typeof obj.visible === 'boolean' ? obj.visible : fallback.visible,
    x: clampNum(obj.x, 0.05, 0.95, fallback.x),
    y: clampNum(obj.y, 0.05, 0.95, fallback.y),
    maxWidth: clampNum(obj.maxWidth, 0.15, 0.92, fallback.maxWidth),
    fontSizePct: clampNum(obj.fontSizePct, 0.9, 7.5, fallback.fontSizePct),
    minFontPx: clampNum(obj.minFontPx, 8, 48, fallback.minFontPx),
    align:
      typeof obj.align === 'string' && VALID_ALIGNS.has(obj.align)
        ? (obj.align as TextLayerConfig['align'])
        : fallback.align,
    color: typeof obj.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.color.trim())
      ? obj.color.trim()
      : fallback.color,
    font:
      typeof obj.font === 'string' && VALID_FONTS.has(obj.font)
        ? (obj.font as TextLayerConfig['font'])
        : fallback.font,
    weight,
    uppercase: typeof obj.uppercase === 'boolean' ? obj.uppercase : fallback.uppercase,
    letterSpacing: clampNum(obj.letterSpacing, -0.1, 0.4, fallback.letterSpacing),
  };
}

export function serializeStudioConfig(payload: CertStudioSettingsPayload): string {
  return JSON.stringify(
    {
      version: 1,
      presetId: payload.presetId,
      design: {
        layers: payload.design.layers,
        signature: payload.design.signature,
        qrCode: payload.design.qrCode,
      },
      defaultSubtitle: payload.defaultSubtitle,
      defaultDate: payload.defaultDate,
      dateFormat: payload.dateFormat,
      customDateText: payload.customDateText,
      includeTime: payload.includeTime,
      defaultTime: payload.defaultTime,
      timezoneLabel: payload.timezoneLabel,
      idPrefix: payload.idPrefix,
    },
    null,
    2
  );
}

export function parseStudioConfig(raw: string): CertStudioSettingsPayload | null {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    const rawPreset = parsed.presetId;
    const presetId: TemplatePresetId =
      typeof rawPreset === 'string' && rawPreset in CERT_PRESETS
        ? (rawPreset as TemplatePresetId)
        : 'editorial-lilac';

    const basePreset = CERT_PRESETS[presetId];
    const baseDesign = clonePresetDesign(basePreset);
    const rawDesign =
      parsed.design && typeof parsed.design === 'object'
        ? (parsed.design as Record<string, unknown>)
        : {};
    const rawLayers =
      rawDesign.layers && typeof rawDesign.layers === 'object'
        ? (rawDesign.layers as Record<string, unknown>)
        : {};

    (['name', 'subtitle', 'date', 'credentialId'] as TextLayerKey[]).forEach((key) => {
      baseDesign.layers[key] = sanitizeLayer(rawLayers[key], baseDesign.layers[key]);
    });

    if (rawDesign.signature && typeof rawDesign.signature === 'object') {
      const sig = rawDesign.signature as Record<string, unknown>;
      baseDesign.signature = {
        visible: typeof sig.visible === 'boolean' ? sig.visible : baseDesign.signature.visible,
        x: clampNum(sig.x, 0.05, 0.95, baseDesign.signature.x),
        y: clampNum(sig.y, 0.05, 0.95, baseDesign.signature.y),
        maxWidth: clampNum(sig.maxWidth, 0.06, 0.45, baseDesign.signature.maxWidth),
        maxHeight: clampNum(sig.maxHeight, 0.04, 0.3, baseDesign.signature.maxHeight),
        removeWhiteBg:
          typeof sig.removeWhiteBg === 'boolean'
            ? sig.removeWhiteBg
            : baseDesign.signature.removeWhiteBg,
        whiteThreshold: clampNum(sig.whiteThreshold, 110, 250, baseDesign.signature.whiteThreshold),
        inkTint:
          typeof sig.inkTint === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(sig.inkTint.trim())
            ? sig.inkTint.trim()
            : baseDesign.signature.inkTint,
      };
    }

    if (rawDesign.qrCode && typeof rawDesign.qrCode === 'object') {
      const qr = rawDesign.qrCode as Record<string, unknown>;
      baseDesign.qrCode = {
        visible: typeof qr.visible === 'boolean' ? qr.visible : baseDesign.qrCode.visible,
        x: clampNum(qr.x, 0.05, 0.95, baseDesign.qrCode.x),
        y: clampNum(qr.y, 0.05, 0.95, baseDesign.qrCode.y),
        sizePct: clampNum(qr.sizePct, 4, 16, baseDesign.qrCode.sizePct),
        baseUrl: typeof qr.baseUrl === 'string' ? qr.baseUrl : baseDesign.qrCode.baseUrl,
        fgColor:
          typeof qr.fgColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(qr.fgColor.trim())
            ? qr.fgColor.trim()
            : baseDesign.qrCode.fgColor,
        bgColor:
          typeof qr.bgColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(qr.bgColor.trim())
            ? qr.bgColor.trim()
            : baseDesign.qrCode.bgColor,
      };
    }

    const rawDateFormat = parsed.dateFormat;
    const dateFormat: DateFormatPreset =
      typeof rawDateFormat === 'string' && VALID_DATE_FORMATS.has(rawDateFormat as DateFormatPreset)
        ? (rawDateFormat as DateFormatPreset)
        : 'long';

    return {
      presetId,
      design: baseDesign,
      defaultSubtitle:
        typeof parsed.defaultSubtitle === 'string'
          ? parsed.defaultSubtitle
          : basePreset.defaultSubtitle,
      defaultDate:
        typeof parsed.defaultDate === 'string' && parsed.defaultDate.trim()
          ? parsed.defaultDate.trim()
          : '2026-12-09',
      dateFormat,
      customDateText:
        typeof parsed.customDateText === 'string'
          ? parsed.customDateText
          : 'December 9, 2026 · 02:30 PM IST',
      includeTime: typeof parsed.includeTime === 'boolean' ? parsed.includeTime : false,
      defaultTime:
        typeof parsed.defaultTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.defaultTime)
          ? parsed.defaultTime
          : '14:30',
      timezoneLabel:
        typeof parsed.timezoneLabel === 'string' ? parsed.timezoneLabel : 'UTC',
      idPrefix: typeof parsed.idPrefix === 'string' ? parsed.idPrefix : 'CERT-2026-',
    };
  } catch {
    return null;
  }
}
