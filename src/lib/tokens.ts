export const SGR_SITE = {
  name: 'CertArt',
  brand: 'sagarithm',
  creatorName: 'Sagar Kewat',
  domain: 'https://certart.sagarithm.me',
  studioUrl: 'https://certart.sagarithm.me/studio',
  aboutUrl: 'https://certart.sagarithm.me/about',
  contactPageUrl: 'https://certart.sagarithm.me/contact',
  faqUrl: 'https://certart.sagarithm.me/faq',
  privacyUrl: 'https://certart.sagarithm.me/privacy',
  termsUrl: 'https://certart.sagarithm.me/terms',
  authorUrl: 'https://sagarithm.me',
  contactUrl: 'https://sagarithm.me/contact',
  contactEmail: 'certart@sagarithm.me',
  githubUrl: 'https://github.com/sagarithm',
  repoUrl: 'https://github.com/sagarithm/certart',
  xUrl: 'https://x.com/thesagarithm',
  kitUrl: 'https://kit.sagarithm.in',
  version: '1.0.0',
  copyright: '©2026',
} as const;

export const SGR_COLORS = {
  ink: '#111111',
  bone: '#F2EEE8',
  muted: '#8E8A84',
  lilac: '#E0DDEB',
  studioMuted: '#625E6A',
  revealBg: '#EEECF3',
  glitchBar: '#FFFFFF',
  spark: '#6F5FF2',
} as const;

export const SGR_BACKDROP_COLORS: readonly [string, string, string, string] = [
  'rgb(234, 230, 226)',
  'rgb(214, 207, 232)',
  'rgb(208, 214, 230)',
  'rgb(226, 214, 228)',
];

export const SGR_AURA_COLORS: readonly [string, string, string, string] = [
  '#E14455',
  '#00E090',
  '#0059E0',
  'rgb(67, 38, 255)',
];

export const SGR_GALLERY_REVEALED_EVENT = 'sgr-gallery-revealed';
export const SGR_INTRO_STORAGE_KEY = 'sgr-certart-intro-seen';
export const SGR_DRAFT_STORAGE_KEY = 'sgr-certart-draft-v1';
