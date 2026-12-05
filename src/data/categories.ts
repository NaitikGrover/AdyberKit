import type { CategoryId, CategoryMeta } from '../types/tool';

export const CATEGORY_ICON_BADGE: Record<CategoryId, { bg: string; fg: string }> = {
  images: { bg: '#60a5fa', fg: '#141414' },
  pdf: { bg: '#ff6b6b', fg: '#141414' },
  data: { bg: '#4ade80', fg: '#141414' },
  developer: { bg: '#a78bfa', fg: '#141414' },
  text: { bg: '#facc15', fg: '#141414' },
  design: { bg: '#f472b6', fg: '#141414' },
  files: { bg: '#34d399', fg: '#141414' },
  utilities: { bg: '#fb923c', fg: '#141414' },
  business: { bg: '#22d3ee', fg: '#141414' },
  social: { bg: '#fb7185', fg: '#141414' },
  security: { bg: '#2dd4bf', fg: '#141414' },
  media: { bg: '#c084fc', fg: '#141414' },
};

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'images',
    index: '01',
    name: 'Images',
    description: 'Compress, resize, convert, crop, filter, strip EXIF, and build mockups locally.',
    iconName: 'Image',
  },
  {
    id: 'pdf',
    index: '02',
    name: 'PDF',
    description: 'Merge, split, rotate, reorder, watermark, inspect, and convert PDFs in-browser.',
    iconName: 'FileText',
  },
  {
    id: 'data',
    index: '03',
    name: 'Data',
    description: 'Format, validate, diff, convert, and analyze JSON, CSV, YAML, and tabular data.',
    iconName: 'Database',
  },
  {
    id: 'developer',
    index: '04',
    name: 'Developer',
    description: 'Regex, JWT, encoders, hashes, SQL, UUIDs, HTTP helpers, and code utilities.',
    iconName: 'Code2',
  },
  {
    id: 'text',
    index: '05',
    name: 'Text',
    description: 'Markdown editing, text cleaning, diffing, extractors, and case transforms.',
    iconName: 'Type',
  },
  {
    id: 'design',
    index: '06',
    name: 'Design',
    description: 'Color palettes, contrast checks, gradients, shadows, SVG tools, and CSS scales.',
    iconName: 'Palette',
  },
  {
    id: 'files',
    index: '07',
    name: 'Files',
    description: 'Create and extract ZIP archives, inspect file types, checksums, and batch rename.',
    iconName: 'FolderArchive',
  },
  {
    id: 'utilities',
    index: '08',
    name: 'Utilities',
    description: 'Unit converters, calculators, finance, QR codes, timers, and date math.',
    iconName: 'Wrench',
  },
  {
    id: 'business',
    index: '09',
    name: 'Business',
    description: 'Invoice builder, margin, ROI, freelance rates, and UTM link builders.',
    iconName: 'Briefcase',
  },
  {
    id: 'social',
    index: '10',
    name: 'Social',
    description: 'Platform image presets, thread splitters, Open Graph previews, and captions.',
    iconName: 'Share2',
  },
  {
    id: 'security',
    index: '11',
    name: 'Security',
    description: 'Passwords, AES-GCM encryption, TOTP 2FA, hashes, redaction, and key generation.',
    iconName: 'ShieldCheck',
  },
  {
    id: 'media',
    index: '12',
    name: 'Media',
    description: 'Audio waveform, tone & noise generators, metronome, voice recorder, and video frames.',
    iconName: 'Film',
  },
];

export const CATEGORY_MAP = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c])
) as Record<CategoryMeta['id'], CategoryMeta>;
