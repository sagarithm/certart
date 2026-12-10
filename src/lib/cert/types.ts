export type ExportFormat = 'png' | 'webp' | 'jpeg' | 'pdf' | 'multipage-pdf';

export type TemplatePresetId =
  | 'editorial-lilac'
  | 'obsidian-noir'
  | 'summit-ivory'
  | 'hackathon-grid'
  | 'fellowship-mint'
  | 'terracotta-award'
  | 'clinical-medical'
  | 'university-chancellor'
  | 'fintech-compliance'
  | 'cyber-security'
  | 'atelier-luxury'
  | 'sports-athletics';

export type CertIndustry =
  | 'Design'
  | 'Tech'
  | 'Executive'
  | 'Education'
  | 'Healthcare'
  | 'Finance'
  | 'Community';

export type LayerKey = 'name' | 'subtitle' | 'date' | 'credentialId' | 'signature' | 'qrCode';
export type TextLayerKey = 'name' | 'subtitle' | 'date' | 'credentialId';
export type TextAlign = 'left' | 'center' | 'right';
export type FontChoice = 'sans' | 'mono' | 'serif' | 'italic-serif' | 'custom';
export type DateFormatPreset = 'long' | 'short' | 'iso' | 'dmy' | 'mdy' | 'custom';

export interface TextLayerConfig {
  visible: boolean;
  x: number;
  y: number;
  maxWidth: number;
  fontSizePct: number;
  minFontPx: number;
  align: TextAlign;
  color: string;
  font: FontChoice;
  weight: 400 | 500 | 700;
  uppercase: boolean;
  letterSpacing: number;
}

export interface SignatureConfig {
  visible: boolean;
  x: number;
  y: number;
  maxWidth: number;
  maxHeight: number;
  removeWhiteBg: boolean;
  whiteThreshold: number;
  inkTint: string;
}

export interface QrConfig {
  visible: boolean;
  x: number;
  y: number;
  sizePct: number;
  baseUrl: string;
  fgColor: string;
  bgColor: string;
}

export interface CertTemplatePreset {
  id: TemplatePresetId;
  name: string;
  subtitle: string;
  industry: CertIndustry;
  isDark?: boolean;
  image: string;
  defaultInk: string;
  accentHex: string;
  defaultSubtitle: string;
  layers: Record<TextLayerKey, TextLayerConfig>;
  signature: SignatureConfig;
  qrCode: QrConfig;
}

export interface RecipientRecord {
  index: number;
  name: string;
  subtitle: string;
  date: string;
  credentialId: string;
  verifyUrl: string;
  custom: Record<string, string>;
}

export interface RosterDiagnostics {
  total: number;
  duplicateNames: number;
  longestNameIndex: number;
  longestNameLength: number;
  shortestNameIndex: number;
  blankCount: number;
  columns?: string[];
}

export interface RenderReport {
  overflowed: TextLayerKey[];
  minFontPxUsed: number;
}
