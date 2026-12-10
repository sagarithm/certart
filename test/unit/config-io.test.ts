import { describe, expect, it } from 'vitest';
import { clonePresetDesign } from '@/lib/cert/batchExport';
import { parseStudioConfig, serializeStudioConfig } from '@/lib/cert/configIO';
import { CERT_PRESETS } from '@/lib/cert/presets';

describe('studio config JSON serialization and validation', () => {
  it('round-trips a full studio configuration cleanly', () => {
    const design = clonePresetDesign(CERT_PRESETS['obsidian-noir']);
    design.layers.name.x = 0.42;
    design.layers.credentialId.visible = true;
    design.qrCode.visible = true;
    design.qrCode.baseUrl = 'https://verify.example.org/?id=';

    const json = serializeStudioConfig({
      presetId: 'obsidian-noir',
      design,
      defaultSubtitle: 'APPLIED SYSTEMS HONORS',
      defaultDate: '2026-12-10',
      dateFormat: 'short',
      customDateText: 'Custom Date',
      includeTime: true,
      defaultTime: '18:00',
      timezoneLabel: 'IST',
      idPrefix: 'CONF-2026-',
    });

    const restored = parseStudioConfig(json);
    expect(restored).not.toBeNull();
    expect(restored!.presetId).toBe('obsidian-noir');
    expect(restored!.design.layers.name.x).toBe(0.42);
    expect(restored!.design.layers.credentialId.visible).toBe(true);
    expect(restored!.design.qrCode.baseUrl).toBe('https://verify.example.org/?id=');
    expect(restored!.includeTime).toBe(true);
    expect(restored!.timezoneLabel).toBe('IST');
    expect(restored!.idPrefix).toBe('CONF-2026-');
  });

  it('clamps out-of-range coordinates and returns null on invalid JSON', () => {
    expect(parseStudioConfig('{invalid-json')).toBeNull();

    const clamped = parseStudioConfig(
      JSON.stringify({
        presetId: 'unknown-preset',
        dateFormat: 'invalid',
        design: {
          layers: {
            name: { x: 99, y: -4, fontSizePct: 500, color: 'not-hex' },
          },
        },
      })
    );

    expect(clamped).not.toBeNull();
    expect(clamped!.presetId).toBe('editorial-lilac');
    expect(clamped!.dateFormat).toBe('long');
    expect(clamped!.design.layers.name.x).toBe(0.95);
    expect(clamped!.design.layers.name.y).toBe(0.05);
    expect(clamped!.design.layers.name.fontSizePct).toBe(7.5);
    expect(clamped!.design.layers.name.color).toBe('#111111');
  });
});
