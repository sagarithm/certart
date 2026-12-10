import type { TextLayerKey } from '@/lib/cert/types';

export interface CertStatusIndicator {
  level: 'good' | 'warn' | 'bad';
  label: string;
  title: string;
}

export interface CertStatusInput {
  recordCount: number;
  duplicateNames: number;
  overflowedLayers: TextLayerKey[];
  actionIssue: CertStatusIndicator | null;
}

export function getCertificateStatus({
  recordCount,
  duplicateNames,
  overflowedLayers,
  actionIssue,
}: CertStatusInput): CertStatusIndicator {
  if (actionIssue?.level === 'bad') {
    return actionIssue;
  }

  if (recordCount === 0) {
    return {
      level: 'bad',
      label: 'Empty roster',
      title: 'Paste at least one recipient name or import CSV to export certificates.',
    };
  }

  if (actionIssue?.level === 'warn') {
    return actionIssue;
  }

  if (overflowedLayers.length > 0) {
    return {
      level: 'warn',
      label: 'Text scaled · check fit',
      title:
        'A text layer was scaled down to fit its max width. Widen the field or shorten long names.',
    };
  }

  if (duplicateNames > 0) {
    return {
      level: 'warn',
      label: `${duplicateNames} duplicate name${duplicateNames > 1 ? 's' : ''}`,
      title: 'Multiple recipients share the exact same name. Review your list before batch export.',
    };
  }

  return { level: 'good', label: '', title: '' };
}
