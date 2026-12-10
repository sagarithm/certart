import type { DateFormatPreset, RecipientRecord, RosterDiagnostics } from '@/lib/cert/types';

export interface ParseRosterOptions {
  defaultSubtitle: string;
  defaultDate: string;
  dateFormat?: DateFormatPreset;
  customDateText?: string;
  includeTime?: boolean;
  defaultTime?: string;
  timezoneLabel?: string;
  idPrefix: string;
  verifyBaseUrl: string;
}

function splitDelimitedRow(line: string, delimiter: ',' | '\t'): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function cleanPlainLine(raw: string): string {
  return raw
    .trim()
    .replace(/^(?:[-*•]\s+|\d+[.)]\s+)/, '')
    .trim();
}

function isHeaderRow(cells: string[]): boolean {
  const normalized = cells.map((c) => c.toLowerCase().replace(/[^a-z0-9]/g, ''));
  return normalized.some((c) =>
    ['name', 'fullname', 'participant', 'recipient', 'student', 'attendee'].includes(c)
  );
}

function resolveColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  return normalized.findIndex((h) => candidates.includes(h));
}

export function formatCredentialId(prefix: string, index: number, padWidth = 4): string {
  const cleanPrefix = prefix.trim() || 'CERT-2026-';
  const seq = String(index + 1).padStart(padWidth, '0');
  return `${cleanPrefix}${seq}`;
}

export function formatTimeDisplay(timeStr: string, timezoneLabel = ''): string {
  const clean = timeStr.trim();
  if (!clean) return '';
  const tz = timezoneLabel.trim();
  return tz ? `${clean} ${tz}` : clean;
}

export function formatDisplayDate(
  isoDate: string,
  options?: {
    format?: DateFormatPreset;
    customText?: string;
    includeTime?: boolean;
    time?: string;
    timezoneLabel?: string;
  }
): string {
  const format = options?.format ?? 'long';
  if (format === 'custom') {
    const rawCustom = options?.customText?.trim() ?? '';
    return rawCustom || isoDate.trim();
  }

  const trimmed = isoDate.trim();
  let dateLabel = trimmed;
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const dt = new Date(Date.UTC(year, month - 1, day));

    if (format === 'iso') {
      dateLabel = trimmed;
    } else if (format === 'dmy') {
      dateLabel = `${match[3]}/${match[2]}/${match[1]}`;
    } else if (format === 'mdy') {
      dateLabel = `${match[2]}/${match[3]}/${match[1]}`;
    } else if (format === 'short') {
      dateLabel = dt.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });
    } else {
      dateLabel = dt.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      });
    }
  }

  if (options?.includeTime && options?.time?.trim()) {
    const timeSuffix = formatTimeDisplay(options.time, options.timezoneLabel);
    if (timeSuffix) {
      return dateLabel ? `${dateLabel} · ${timeSuffix}` : timeSuffix;
    }
  }

  return dateLabel;
}

export function parseRecipientInput(
  rawText: string,
  options: ParseRosterOptions
): RecipientRecord[] {
  const cleanedText = rawText.replace(/^\uFEFF/, '');
  const lines = cleanedText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstHasTab = lines[0].includes('\t');
  const firstHasComma = lines[0].includes(',');
  const delimiter: ',' | '\t' | null = firstHasTab
    ? '\t'
    : firstHasComma && (isHeaderRow(splitDelimitedRow(lines[0], ',')) || lines.every((l) => l.includes(',')))
      ? ','
      : null;

  const formattedDefaultDate = formatDisplayDate(options.defaultDate, {
    format: options.dateFormat,
    customText: options.customDateText,
    includeTime: options.includeTime,
    time: options.defaultTime,
    timezoneLabel: options.timezoneLabel,
  });

  if (!delimiter) {
    return lines
      .map(cleanPlainLine)
      .filter(Boolean)
      .map((name, idx) => {
        const credentialId = formatCredentialId(options.idPrefix, idx);
        return {
          index: idx,
          name,
          subtitle: options.defaultSubtitle,
          date: formattedDefaultDate,
          credentialId,
          verifyUrl: `${options.verifyBaseUrl}${encodeURIComponent(credentialId)}`,
          custom: {},
        };
      });
  }

  const parsedRows = lines.map((line) => splitDelimitedRow(line, delimiter));
  const hasHeader = isHeaderRow(parsedRows[0]);
  const headers = hasHeader
    ? parsedRows[0]
    : ['name', 'subtitle', 'date', 'id', 'url'];
  const dataRows = hasHeader ? parsedRows.slice(1) : parsedRows;

  const nameCol = Math.max(
    0,
    resolveColumnIndex(headers, ['name', 'fullname', 'participant', 'recipient', 'student', 'attendee'])
  );
  const subCol = resolveColumnIndex(headers, [
    'subtitle',
    'track',
    'role',
    'award',
    'course',
    'event',
    'category',
    'organization',
  ]);
  const dateCol = resolveColumnIndex(headers, ['date', 'issuedate', 'issuedon']);
  const idCol = resolveColumnIndex(headers, ['id', 'certid', 'credentialid', 'code']);
  const urlCol = resolveColumnIndex(headers, ['url', 'verify', 'verifyurl', 'verificationurl', 'link']);

  const records: RecipientRecord[] = [];
  for (const cells of dataRows) {
    const rawName = (cells[nameCol] ?? '').trim();
    if (!rawName) continue;

    const idx = records.length;
    const rawId = idCol >= 0 ? (cells[idCol] ?? '').trim() : '';
    const credentialId = rawId || formatCredentialId(options.idPrefix, idx);
    const rawDate = dateCol >= 0 ? (cells[dateCol] ?? '').trim() : '';
    const date = rawDate
      ? formatDisplayDate(rawDate, {
          format: options.dateFormat,
          includeTime: options.includeTime,
          time: options.defaultTime,
          timezoneLabel: options.timezoneLabel,
        })
      : formattedDefaultDate;
    const rawSub = subCol >= 0 ? (cells[subCol] ?? '').trim() : '';
    const rawUrl = urlCol >= 0 ? (cells[urlCol] ?? '').trim() : '';

    const custom: Record<string, string> = {};
    headers.forEach((h, colIdx) => {
      if (cells[colIdx] !== undefined) {
        custom[h] = cells[colIdx];
      }
    });

    records.push({
      index: idx,
      name: rawName,
      subtitle: rawSub || options.defaultSubtitle,
      date,
      credentialId,
      verifyUrl: rawUrl || `${options.verifyBaseUrl}${encodeURIComponent(credentialId)}`,
      custom,
    });
  }

  return records;
}

export function analyzeRoster(records: RecipientRecord[]): RosterDiagnostics {
  if (records.length === 0) {
    return {
      total: 0,
      duplicateNames: 0,
      longestNameIndex: 0,
      longestNameLength: 0,
      shortestNameIndex: 0,
      blankCount: 0,
    };
  }

  const seen = new Set<string>();
  const colSet = new Set<string>();
  let duplicateNames = 0;
  let longestNameIndex = 0;
  let longestNameLength = -1;
  let shortestNameIndex = 0;
  let shortestNameLength = Infinity;
  let blankCount = 0;

  records.forEach((rec, i) => {
    Object.keys(rec.custom).forEach((k) => {
      if (k.trim()) colSet.add(k.trim());
    });
    const clean = rec.name.trim();
    if (!clean) {
      blankCount++;
      return;
    }
    const key = clean.toLowerCase();
    if (seen.has(key)) duplicateNames++;
    seen.add(key);

    if (clean.length > longestNameLength) {
      longestNameLength = clean.length;
      longestNameIndex = i;
    }
    if (clean.length < shortestNameLength) {
      shortestNameLength = clean.length;
      shortestNameIndex = i;
    }
  });

  return {
    total: records.length,
    duplicateNames,
    longestNameIndex,
    longestNameLength: Math.max(0, longestNameLength),
    shortestNameIndex,
    blankCount,
    columns: Array.from(colSet),
  };
}

export const CERT_SAMPLE_CSV_ROSTER = [
  'name,track,hours',
  'Alex Rivera,Product Design,12h',
  'Maya Lin,Applied AI Systems,18h',
  'Arjun Nair,Frontend Architecture,16h',
  'Sofia Lindholm,Security Engineering,24h',
].join('\n');

export function deduplicateRosterInput(rawText: string): { text: string; removed: number } {
  const cleaned = rawText.replace(/^\uFEFF/, '');
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return { text: '', removed: 0 };

  const firstHasTab = lines[0].includes('\t');
  const firstHasComma = lines[0].includes(',');
  const delimiter: ',' | '\t' | null = firstHasTab
    ? '\t'
    : firstHasComma && (isHeaderRow(splitDelimitedRow(lines[0], ',')) || lines.every((l) => l.includes(',')))
      ? ','
      : null;

  const seen = new Set<string>();
  const kept: string[] = [];
  let removed = 0;

  if (!delimiter) {
    for (const line of lines) {
      const name = cleanPlainLine(line);
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) {
        removed++;
        continue;
      }
      seen.add(key);
      kept.push(line);
    }
    return { text: kept.join('\n'), removed };
  }

  const firstCells = splitDelimitedRow(lines[0], delimiter);
  const hasHeader = isHeaderRow(firstCells);
  const nameCol = hasHeader
    ? Math.max(
        0,
        resolveColumnIndex(firstCells, ['name', 'fullname', 'participant', 'recipient', 'student', 'attendee'])
      )
    : 0;

  lines.forEach((line, idx) => {
    if (hasHeader && idx === 0) {
      kept.push(line);
      return;
    }
    const cells = splitDelimitedRow(line, delimiter);
    const name = (cells[nameCol] ?? '').trim();
    if (!name) return;
    const key = name.toLowerCase();
    if (seen.has(key)) {
      removed++;
      return;
    }
    seen.add(key);
    kept.push(line);
  });

  return { text: kept.join('\n'), removed };
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ');
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildManifestCsv(records: RecipientRecord[]): string {
  const header = 'index,name,citation,date,credential_id,verify_url';
  const rows = records.map((r) =>
    [
      String(r.index + 1),
      r.name,
      r.subtitle,
      r.date,
      r.credentialId,
      r.verifyUrl,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header, ...rows].join('\n');
}
