import { describe, expect, it } from 'vitest';
import { getCertificateStatus } from '@/lib/cert/status';

describe('getCertificateStatus (QRArt-style indicator logic)', () => {
  it('stays hidden good when roster, fit, and actions are healthy', () => {
    expect(
      getCertificateStatus({
        recordCount: 12,
        duplicateNames: 0,
        overflowedLayers: [],
        actionIssue: null,
      })
    ).toEqual({ level: 'good', label: '', title: '' });
  });

  it('flags empty roster with bad level', () => {
    const status = getCertificateStatus({
      recordCount: 0,
      duplicateNames: 0,
      overflowedLayers: [],
      actionIssue: null,
    });
    expect(status.level).toBe('bad');
    expect(status.label).toBe('Empty roster');
  });

  it('surfaces overflow and duplicate warnings only when needed', () => {
    expect(
      getCertificateStatus({
        recordCount: 5,
        duplicateNames: 0,
        overflowedLayers: ['name'],
        actionIssue: null,
      }).level
    ).toBe('warn');

    const dup = getCertificateStatus({
      recordCount: 5,
      duplicateNames: 2,
      overflowedLayers: [],
      actionIssue: null,
    });
    expect(dup.level).toBe('warn');
    expect(dup.label).toBe('2 duplicate names');
  });

  it('prioritizes explicit bad action errors over roster warnings', () => {
    const err = getCertificateStatus({
      recordCount: 12,
      duplicateNames: 1,
      overflowedLayers: [],
      actionIssue: {
        level: 'bad',
        label: 'Invalid font',
        title: 'Upload a valid TTF, OTF, or WOFF2 font file.',
      },
    });
    expect(err.level).toBe('bad');
    expect(err.label).toBe('Invalid font');
  });
});
