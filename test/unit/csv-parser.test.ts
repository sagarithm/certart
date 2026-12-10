import { describe, expect, it } from 'vitest';
import {
  analyzeRoster,
  buildManifestCsv,
  deduplicateRosterInput,
  formatCredentialId,
  formatDisplayDate,
  parseRecipientInput,
} from '@/lib/cert/csvParser';
import { interpolateTemplateTokens } from '@/lib/cert/renderer';

describe('parseRecipientInput & diagnostics', () => {
  const defaults = {
    defaultSubtitle: 'FOR DISTINGUISHED WORK',
    defaultDate: '2026-12-09',
    idPrefix: 'CERT-2026-',
    verifyBaseUrl: 'https://certart.sagarithm.me/about?id=',
  };

  it('parses plain line list with bullets and numbered prefixes', () => {
    const raw = `
      - Alex Rivera
      2. Maya Lin
      * Rohan Kulkarni
      Priya Deshmukh
    `;
    const records = parseRecipientInput(raw, defaults);
    expect(records).toHaveLength(4);
    expect(records[0].name).toBe('Alex Rivera');
    expect(records[1].name).toBe('Maya Lin');
    expect(records[2].name).toBe('Rohan Kulkarni');
    expect(records[3].credentialId).toBe('CERT-2026-0004');
    expect(records[3].date).toBe('December 9, 2026');
    expect(records[0].verifyUrl).toBe('https://certart.sagarithm.me/about?id=CERT-2026-0001');
  });

  it('parses RFC-quoted CSV with mapped track, date, id, and verify columns', () => {
    const csv = [
      'name,track,date,id,verify',
      '"Rivera, Alex","Systems, Core",2026-11-28,CA-901,https://example.org/v/CA-901',
      'Maya Lin,Design Track,,CA-902,',
    ].join('\n');

    const records = parseRecipientInput(csv, defaults);
    expect(records).toHaveLength(2);
    expect(records[0].name).toBe('Rivera, Alex');
    expect(records[0].subtitle).toBe('Systems, Core');
    expect(records[0].date).toBe('November 28, 2026');
    expect(records[0].credentialId).toBe('CA-901');
    expect(records[0].verifyUrl).toBe('https://example.org/v/CA-901');

    expect(records[1].name).toBe('Maya Lin');
    expect(records[1].subtitle).toBe('Design Track');
    expect(records[1].date).toBe('December 9, 2026');
    expect(records[1].credentialId).toBe('CA-902');
    expect(records[1].verifyUrl).toBe('https://certart.sagarithm.me/about?id=CA-902');
  });

  it('parses TSV columns accurately without headers', () => {
    const tsv = 'Kenji Takahashi\tRobotics Finalist\nElena Popescu\tProduct Jury';
    const records = parseRecipientInput(tsv, defaults);
    expect(records).toHaveLength(2);
    expect(records[0].name).toBe('Kenji Takahashi');
    expect(records[0].subtitle).toBe('Robotics Finalist');
    expect(records[1].credentialId).toBe('CERT-2026-0002');
  });

  it('returns empty array on whitespace-only input', () => {
    expect(parseRecipientInput('   \n  \t ', defaults)).toEqual([]);
  });

  it('detects duplicate names and longest/shortest recipient indices', () => {
    const records = parseRecipientInput(
      'Bo Li\nalex rivera\nAlex Rivera\nDr. Christopher-Alexander Montgomery III',
      defaults
    );
    const diag = analyzeRoster(records);
    expect(diag.total).toBe(4);
    expect(diag.duplicateNames).toBe(1);
    expect(diag.longestNameIndex).toBe(3);
    expect(diag.longestNameLength).toBeGreaterThan(25);
    expect(diag.shortestNameIndex).toBe(0);
    expect(diag.blankCount).toBe(0);
  });

  it('formats sequential credential IDs and custom dates/times stably in UTC', () => {
    expect(formatCredentialId('SUMMIT-', 0)).toBe('SUMMIT-0001');
    expect(formatCredentialId('SUMMIT-', 41)).toBe('SUMMIT-0042');
    expect(formatDisplayDate('2026-01-05')).toBe('January 5, 2026');
    expect(formatDisplayDate('2026-12-09', { format: 'short' })).toBe('Dec 9, 2026');
    expect(formatDisplayDate('2026-12-09', { format: 'iso' })).toBe('2026-12-09');
    expect(formatDisplayDate('2026-12-09', { format: 'dmy' })).toBe('09/12/2026');
    expect(formatDisplayDate('2026-12-09', { format: 'mdy' })).toBe('12/09/2026');
    expect(
      formatDisplayDate('2026-12-09', {
        format: 'short',
        includeTime: true,
        time: '14:30',
        timezoneLabel: 'IST',
      })
    ).toBe('Dec 9, 2026 · 14:30 IST');
    expect(
      formatDisplayDate('2026-12-09', { format: 'custom', customText: 'Winter Cohort 2026' })
    ).toBe('Winter Cohort 2026');
  });

  it('interpolates custom CSV merge tokens, deduplicates names, and builds issuer manifest CSV', () => {
    const csv = 'name,track,hours\nAlex Rivera,Systems AI,24 CME\nalex rivera,Duplicate,24 CME';
    const recs = parseRecipientInput(csv, defaults);
    expect(analyzeRoster(recs).columns).toEqual(['name', 'track', 'hours']);
    expect(interpolateTemplateTokens('{track} · {HOURS} ({id})', recs[0])).toBe(
      'Systems AI · 24 CME (CERT-2026-0001)'
    );

    const deduped = deduplicateRosterInput(csv);
    expect(deduped.removed).toBe(1);
    expect(deduped.text).toBe('name,track,hours\nAlex Rivera,Systems AI,24 CME');

    const manifest = buildManifestCsv([recs[0]]);
    expect(manifest).toContain('index,name,citation,date,credential_id,verify_url');
    expect(manifest).toContain('1,Alex Rivera,Systems AI,"December 9, 2026",CERT-2026-0001');
  });
});
