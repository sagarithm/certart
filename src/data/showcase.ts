import type { TemplatePresetId } from '@/lib/cert/types';
import { SGR_SITE } from '@/lib/tokens';

export interface CertGalleryItem {
  id: string;
  src: string;
  srcSet: string;
  artwork: string;
  presetId: TemplatePresetId;
  industry: string;
  artist: string;
  artistLink: string;
  artworkLink: string;
}

export interface CertFaqItem {
  question: string;
  answer: string;
}

const GALLERY_SPECS: Array<{
  id: string;
  artwork: string;
  presetId: TemplatePresetId;
  industry: string;
}> = [
  { id: 'cert-01-editorial-lilac', artwork: 'Editorial Fellowship', presetId: 'editorial-lilac', industry: 'Design' },
  { id: 'cert-02-obsidian-noir', artwork: 'Systems & AI Laureate', presetId: 'obsidian-noir', industry: 'Tech' },
  { id: 'cert-03-summit-ivory', artwork: 'Executive Strategy', presetId: 'summit-ivory', industry: 'Executive' },
  { id: 'cert-04-hackathon-grid', artwork: 'Global Builders Sprint', presetId: 'hackathon-grid', industry: 'Tech' },
  { id: 'cert-05-fellowship-mint', artwork: 'Climate Tech Cohort', presetId: 'fellowship-mint', industry: 'Community' },
  { id: 'cert-06-terracotta-award', artwork: 'Architecture Biennale', presetId: 'terracotta-award', industry: 'Design' },
  { id: 'cert-07-clinical-medical', artwork: 'Clinical CME Board', presetId: 'clinical-medical', industry: 'Healthcare' },
  { id: 'cert-08-university-chancellor', artwork: 'Chancellor STEM Honors', presetId: 'university-chancellor', industry: 'Education' },
  { id: 'cert-09-fintech-compliance', artwork: 'FinTech Risk Audit', presetId: 'fintech-compliance', industry: 'Finance' },
  { id: 'cert-10-cyber-security', artwork: 'ZeroTrust SOC Tier', presetId: 'cyber-security', industry: 'Tech' },
  { id: 'cert-11-atelier-luxury', artwork: 'Culinary & Hospitality', presetId: 'atelier-luxury', industry: 'Executive' },
  { id: 'cert-12-sports-athletics', artwork: 'Championship Finals', presetId: 'sports-athletics', industry: 'Community' },
  { id: 'cert-13-type-workshop', artwork: 'Typography Residency', presetId: 'editorial-lilac', industry: 'Design' },
  { id: 'cert-14-midnight-merit', artwork: 'Distributed Kernel', presetId: 'obsidian-noir', industry: 'Tech' },
  { id: 'cert-15-board-fellowship', artwork: 'Managing Directors', presetId: 'summit-ivory', industry: 'Executive' },
  { id: 'cert-16-open-source-award', artwork: 'Open Source Maintainer', presetId: 'hackathon-grid', industry: 'Tech' },
  { id: 'cert-17-civic-lab', artwork: 'Clean Energy Grant', presetId: 'fellowship-mint', industry: 'Community' },
  { id: 'cert-18-studio-mentor', artwork: 'Spatial Jury Prize', presetId: 'terracotta-award', industry: 'Design' },
  { id: 'cert-19-biotech-summit', artwork: 'Genomics Symposium', presetId: 'clinical-medical', industry: 'Healthcare' },
  { id: 'cert-20-dean-merit', artwork: 'Graduate Fellowship', presetId: 'university-chancellor', industry: 'Education' },
  { id: 'cert-21-aml-certification', artwork: 'Banking Compliance', presetId: 'fintech-compliance', industry: 'Finance' },
  { id: 'cert-22-cloud-defender', artwork: 'DevSecOps Architect', presetId: 'cyber-security', industry: 'Tech' },
  { id: 'cert-23-sommelier-guild', artwork: 'Atelier Distinction', presetId: 'atelier-luxury', industry: 'Executive' },
  { id: 'cert-24-esports-masters', artwork: 'Pro League Honors', presetId: 'sports-athletics', industry: 'Community' },
];

export const CERT_GALLERY_ITEMS: CertGalleryItem[] = GALLERY_SPECS.map((item) => ({
  ...item,
  src: `/gallery/${item.id}.webp`,
  srcSet: `/gallery/480/${item.id}.webp 480w, /gallery/${item.id}.webp 800w`,
  artist: SGR_SITE.brand,
  artistLink: SGR_SITE.authorUrl,
  artworkLink: `${SGR_SITE.studioUrl}?template=${item.presetId}`,
}));

export const CERT_FAQS: CertFaqItem[] = [
  {
    question: 'Is CertArt really free and open source?',
    answer:
      'Yes. CertArt is MIT open-source and 100% free to use with no accounts, no watermarks, no batch size paywalls, and no recurring subscriptions. Everything runs locally in your browser.',
  },
  {
    question: 'How many certificates can CertArt generate at once?',
    answer:
      'CertArt is engineered for large events. Using fast hardware-encoded /DCTDecode JPEG PDFs and streaming ZIP archives, you can generate hundreds or thousands of certificates—and export them as one merged multi-page PDF, an archive ZIP, or directly into a chosen folder on supported browsers.',
  },
  {
    question: 'Are participant lists, emails, or signature images uploaded to a server?',
    answer:
      'Never. CSV parsing, canvas rendering, signature background removal, verification QR creation, PDF assembly, and ZIP packaging happen 100% on your device. No names, emails, or signatures ever leave your browser.',
  },
  {
    question: 'Can I upload my own certificate background and remove white backgrounds from signatures?',
    answer:
      'Yes. Upload any custom PNG, JPG, WebP, or SVG certificate design. For signatures, upload a photo/scan or draw on the built-in pad, then enable "Knockout White BG" and adjust threshold and ink tint so pen strokes blend seamlessly without a white box.',
  },
  {
    question: 'Which data formats does bulk import support?',
    answer:
      'Paste one recipient name per line (bullets are cleaned automatically) or paste/upload CSV and TSV files with columns like name, track, date, id, and verify URL. CertArt also checks for duplicate names and highlights the longest name before exporting.',
  },
  {
    question: 'What export formats are available in CertArt Studio?',
    answer:
      'You can export individual certificates or full batches in lossless PNG, compact WebP, lightweight JPG, individual print PDFs, or a single combined Multi-Page PDF packet ready for print shops.',
  },
  {
    question: 'Can I upload custom brand fonts?',
    answer:
      'Yes. Choose from built-in Sans (General Sans), Mono (Departure Mono), Classic Serif, or Italic Serif styles, or upload your own .ttf, .otf, or .woff2 font file directly inside your browser.',
  },
  {
    question: 'How do verification QR codes on certificates work?',
    answer:
      'Enable the Verification QR badge to embed a static QR code encoding each certificate’s unique Credential ID or verification URL (for example https://yourdomain.com/verify?id=CERT-2026-0001). Because it is static, it never expires.',
  },
  {
    question: 'Can I reposition text fields, signatures, and QR badges visually?',
    answer:
      'Yes. Click any layer in the preview canvas or sidebar and drag it directly onto your template with automatic horizontal/vertical center snapping guides, or fine-tune percentages with sliders.',
  },
  {
    question: 'Can organizations and universities use CertArt commercially?',
    answer:
      'Yes. Generated certificates belong completely to you for commercial conferences, healthcare CMEs, finance compliance programs, universities, hackathons, and awards under the MIT open-source tool license.',
  },
];
