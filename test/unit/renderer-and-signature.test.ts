import { describe, expect, it } from 'vitest';
import {
  buildCertificateFilename,
  clonePresetDesign,
  getExportFileExtension,
} from '@/lib/cert/batchExport';
import { CERT_PRESETS } from '@/lib/cert/presets';
import {
  computeSnapCoordinate,
  hitTestRenderedLayer,
  interpolateTemplateTokens,
  resolveFontFamily,
} from '@/lib/cert/renderer';
import { knockoutWhitePixels, parseHexColorRgb } from '@/lib/cert/signatureProcessor';
import type { RecipientRecord } from '@/lib/cert/types';

const SAMPLE_RECORD: RecipientRecord = {
  index: 2,
  name: 'Priya Deshmukh',
  subtitle: 'Systems Architecture',
  date: 'December 9, 2026',
  credentialId: 'CERT-2026-0003',
  verifyUrl: 'https://certart.sagarithm.me/verify/CERT-2026-0003',
  custom: {
    hours: '24h',
    Mentor: 'Sagar Kewat',
  },
};

describe('renderer math, interpolation, filenames & signature knockout', () => {
  it('resolves built-in and custom font families accurately', () => {
    expect(resolveFontFamily('sans', null)).toContain('General Sans');
    expect(resolveFontFamily('mono', null)).toContain('Departure Mono');
    expect(resolveFontFamily('serif', null)).toContain('Georgia');
    expect(resolveFontFamily('italic-serif', null)).toContain('Georgia');
    expect(resolveFontFamily('custom', 'Instrument Serif')).toContain('"Instrument Serif"');
    expect(resolveFontFamily('custom', null)).toContain('General Sans');
  });

  it('interpolates built-in and custom CSV column tokens case-insensitively', () => {
    expect(interpolateTemplateTokens('Static Title', SAMPLE_RECORD)).toBe('Static Title');
    expect(
      interpolateTemplateTokens(
        '{name} · {track} · #{index} ({HOURS}) by {mentor} [{unknown}]',
        SAMPLE_RECORD
      )
    ).toBe('Priya Deshmukh · Systems Architecture · #3 (24h) by Sagar Kewat [{unknown}]');
  });

  it('snaps normalized coordinates near 0.5 center and clamps edge bounds', () => {
    expect(computeSnapCoordinate(0.504)).toEqual({ value: 0.5, snapped: true });
    expect(computeSnapCoordinate(0.32)).toEqual({ value: 0.32, snapped: false });
    expect(computeSnapCoordinate(0.01)).toEqual({ value: 0.05, snapped: false });
    expect(computeSnapCoordinate(0.99)).toEqual({ value: 0.95, snapped: false });
  });

  it('hit-tests top-most overlapping layer within 8px tolerance', () => {
    const boxes = [
      { key: 'subtitle' as const, left: 100, top: 200, width: 300, height: 40 },
      { key: 'name' as const, left: 140, top: 205, width: 200, height: 50 },
    ];
    expect(hitTestRenderedLayer(180, 220, boxes)).toBe('name');
    expect(hitTestRenderedLayer(110, 215, boxes)).toBe('subtitle');
    expect(hitTestRenderedLayer(95, 215, boxes)).toBe('subtitle');
    expect(hitTestRenderedLayer(20, 20, boxes)).toBeNull();
  });

  it('builds consistent file extensions, filenames, and cloned presets', () => {
    expect(getExportFileExtension('png')).toBe('png');
    expect(getExportFileExtension('webp')).toBe('webp');
    expect(getExportFileExtension('jpeg')).toBe('jpg');
    expect(getExportFileExtension('pdf')).toBe('pdf');
    expect(getExportFileExtension('multipage-pdf')).toBe('pdf');
    expect(buildCertificateFilename(SAMPLE_RECORD, 'jpeg')).toBe(
      'CERT-2026-0003-Priya_Deshmukh.jpg'
    );

    const cloned = clonePresetDesign(CERT_PRESETS['obsidian-noir']);
    cloned.layers.name.x = 0.25;
    expect(CERT_PRESETS['obsidian-noir'].layers.name.x).toBe(0.5);
  });

  it('removes near-white paper pixels, preserves dark strokes, and applies ink tint', () => {
    expect(parseHexColorRgb('#6F5FF2')).toEqual([111, 95, 242]);
    expect(parseHexColorRgb('invalid')).toBeNull();

    // Pixel 0: bright white paper (252,252,252,255) -> cleared
    // Pixel 1: dark ink stroke (15,20,25,255) -> preserved and tinted
    // Pixel 2: already transparent (0,0,0,0) -> untouched
    // Pixel 3: mid-feather gray (205,205,205,255) -> attenuated alpha < 255 & > 0
    const rgba = new Uint8ClampedArray([
      252, 252, 252, 255,
      15, 20, 25, 255,
      0, 0, 0, 0,
      205, 205, 205, 255,
    ]);

    knockoutWhitePixels(rgba, 225, [111, 95, 242]);

    expect(rgba[3]).toBe(0);
    expect([rgba[4], rgba[5], rgba[6], rgba[7]]).toEqual([111, 95, 242, 255]);
    expect(rgba[11]).toBe(0);
    expect(rgba[15]).toBeGreaterThan(0);
    expect(rgba[15]).toBeLessThan(255);
  });
});
