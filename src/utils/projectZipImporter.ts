import { Payload } from 'payload';
import AdmZip from 'adm-zip';
import path from 'path';
import sharp from 'sharp';
import { SITE_META, normalizeSites } from './edmZipImporter';

export type ProjectApplicationType = 'hospitality' | 'retail' | 'residential' | 'commercial';

export interface ProjectSiteLink {
  site: string;
  label: string;
  url: string;
}

export interface ProjectPreviewImage {
  name: string;
  entryName: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimetype: string;
}

export interface ProjectPreviewRow {
  layoutType: 'full' | 'one-third-two-thirds' | 'two-thirds-one-third' | 'half-half';
  leftImage: string;
  rightImage?: string;
}

export interface ProjectZipPreviewResult {
  success: boolean;
  title: string;
  zhTitle?: string;
  slug: string;
  location: string;
  zhLocation?: string;
  applicationType: ProjectApplicationType;
  sites: string[];
  enDescription: string;
  zhDescription: string;
  bannerImage: ProjectPreviewImage | null;
  listImage: ProjectPreviewImage | null;
  contentRows: ProjectPreviewRow[];
  images: ProjectPreviewImage[];
  detectedProducts: string[];
  hasCustomHtmlInZip: boolean;
  htmlCode: string;
  warnings: string[];
}

export interface ProjectZipPublishOptions {
  zipFilename?: string;
  title?: string;
  slug?: string;
  location?: string;
  applicationType?: string;
  sites?: string[] | string | null;
  description?: string;
  includeHtml5?: boolean;
  htmlCode?: string;
  htmlMinHeight?: number;
}

export interface ProjectZipPublishResult {
  success: boolean;
  id: string;
  action: 'created' | 'updated';
  title: string;
  slug: string;
  location: string;
  applicationType: ProjectApplicationType;
  sites: string[];
  imagesUploaded: number;
  contentRowsCount: number;
  hasHtml5: boolean;
  adminUrl: string;
  links: ProjectSiteLink[];
  warnings: string[];
}

interface ExtractedImageEntry extends ProjectPreviewImage {
  buffer: Buffer;
}

function getImageMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.webp') return 'image/webp';
  return 'application/octet-stream';
}

function isSkippableEntry(entryName: string): boolean {
  const norm = entryName.replace(/\\/g, '/');
  if (!norm || norm.startsWith('__MACOSX/')) return true;
  const parts = norm.split('/').filter(Boolean);
  return parts.some((p) => p.startsWith('.') || p.toLowerCase() === 'thumbs.db');
}

export function slugifyProjectTitle(raw: string): string {
  const slug = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  return slug || `project-${Date.now()}`;
}

export function normalizeApplicationType(raw?: string | null): ProjectApplicationType {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'hospitality' || val === 'retail' || val === 'residential' || val === 'commercial') {
    return val;
  }
  return 'hospitality';
}

export function buildProjectLinks(slug: string, sites: string[]): ProjectSiteLink[] {
  const cleanSlug = encodeURIComponent(slug.replace(/^\/+/, ''));
  return normalizeSites(sites).map((site) => {
    const meta = SITE_META[site] || SITE_META.international;
    return {
      site,
      label: meta.label,
      url: `${meta.baseUrl}/projects/${cleanSlug}`,
    };
  });
}

function countCjk(text: string): number {
  const matches = text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g);
  return matches ? matches.length : 0;
}

function isMostlyCjk(text: string): boolean {
  const trimmed = text.replace(/\s+/g, '');
  if (!trimmed) return false;
  return countCjk(trimmed) / trimmed.length >= 0.2;
}

function titleFromZipFilename(zipFilename?: string): string {
  if (!zipFilename) return 'Untitled Project';
  const base = path.basename(zipFilename, path.extname(zipFilename));
  return base
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase()) || 'Untitled Project';
}

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inferApplicationType(text: string): ProjectApplicationType {
  const lower = text.toLowerCase();
  if (/\b(hotel|resort|restaurant|dining|bar|grill|cafe|lobby|guest room|hospitality|kitchen|lounge|banquet)\b/i.test(lower)) {
    return 'hospitality';
  }
  if (/\b(shop|store|boutique|retail|mall|showroom|supermarket|shopping|flagship)\b/i.test(lower)) {
    return 'retail';
  }
  if (/\b(residential|apartment|villa|penthouse|condo|condominium|home|house|living room)\b/i.test(lower)) {
    return 'residential';
  }
  if (/\b(office|corporate|commercial|workspace|headquarters|hub|bank|museum|gallery|school|university|hospital|clinic|warehouse)\b/i.test(lower)) {
    return 'commercial';
  }
  return 'hospitality';
}

const KNOWN_PRODUCT_PATTERNS: Array<{ label: string; badge: string; descEn: string; descZh: string; regex: RegExp }> = [
  {
    label: 'Highbay KEO',
    badge: 'Highbay',
    descEn: 'High-performance architectural highbay luminaire delivering reliable output and energy efficiency.',
    descZh: '高效能高棚燈具，提供穩定高光效與節能照明表現。',
    regex: /\bhigh[-\s]?bay\s+keo\b/i,
  },
  {
    label: 'LED Crown Silver',
    badge: 'Decorative Mirror-Crown',
    descEn: 'Silver-plated crown design delivering glare-free decorative sparkle for pendants and mirrors.',
    descZh: '獨特銀鍍頂部防眩目設計，適合配搭吊燈與鏡面裝飾應用。',
    regex: /\bcrown\s+silver\b/i,
  },
  {
    label: 'LED Crown Brass',
    badge: 'Decorative Mirror-Crown',
    descEn: 'Warm brass-crown lamp crafted to complement metallic pendants with controlled, non-glare beams.',
    descZh: '典雅銅鍍鏡燈設計，完美配搭金屬質感吊燈並有效抑制眩光。',
    regex: /\bcrown\s+brass\b/i,
  },
  {
    label: 'LED Filament Candle Series',
    badge: '330° • Dimmable',
    descEn: 'Uniform 330° illumination with smooth linear dimming and major energy savings vs. tungsten.',
    descZh: '具備 330 度均勻照明與順滑線性調光，大幅降低能耗。',
    regex: /\b(?:led\s+)?filament\s+candle\b|椒形/i,
  },
  {
    label: 'LED Golden Filament Lamp',
    badge: '2200K Vintage',
    descEn: 'Warm 2200K golden-yellow glow tailored to harmonize with heritage and vintage interior finishes.',
    descZh: '2200K 金黃暖光色溫，與復古金屬及經典室內裝飾相得益彰。',
    regex: /\bgold(?:en)?\s+filament(?:\s+classic)?\b|黃金燈絲/i,
  },
  {
    label: 'LED PAR16 DBT Lamp',
    badge: 'Dual-Beam (DBT)',
    descEn: 'Dual-Beam Technology allowing easy switching between wide ambient and narrow accent beams.',
    descZh: '採用雙光束技術（DBT），一燈兼顧廣角環境照明與窄角重點投射。',
    regex: /\bpar\s*16\s+dbt\b|雙光束/i,
  },
  {
    label: 'AR111 Dimmable LED',
    badge: 'Accent',
    descEn: 'Precision directional accent reflector lamp with smooth dimming for tailored hospitality moods.',
    descZh: '精準重點投射結合順滑調光功能，靈活營造層次光影氛圍。',
    regex: /\bar\s*111\b/i,
  },
  {
    label: '360° Filament Lamps',
    badge: 'Decorative',
    descEn: 'Omni-directional 360° filament sparkle combining classic aesthetics with modern LED efficiency.',
    descZh: '360 度全角度發光設計，結合經典外觀與現代 LED 節能優勢。',
    regex: /\b360[-\s]?degree\s+filament\b|360\s*度\s*filament/i,
  },
  {
    label: 'LED T8 Series',
    badge: 'Linear',
    descEn: 'High-efficiency linear LED tubes delivering reliable, uniform illumination and long service life.',
    descZh: '高能效長壽命線性 LED 燈管，提供均勻穩定的基礎照明。',
    regex: /\bled\s+t8\b/i,
  },
  {
    label: 'LED T5 Series',
    badge: 'Linear',
    descEn: 'Slim-profile linear lighting ideal for architectural coves and continuous indirect illumination.',
    descZh: '纖巧流線型設計，適用於建築暗槽與連續間接照明。',
    regex: /\bled\s+t5\b/i,
  },
  {
    label: 'LED Strips',
    badge: 'Architectural',
    descEn: 'Flexible continuous linear LED strips accentuating architectural contours and interior details.',
    descZh: '靈活連續線性光帶，勾勒建築輪廓與裝飾細節。',
    regex: /\bled\s+strips?\b|led\s*燈帶/i,
  },
];

function detectProducts(text: string): typeof KNOWN_PRODUCT_PATTERNS {
  const found = KNOWN_PRODUCT_PATTERNS.filter((p) => p.regex.test(text));
  if (found.length > 0) return found;

  // Fallback generic regex for MEGAMAN® <Product Name> mentions
  const matches: typeof KNOWN_PRODUCT_PATTERNS = [];
  const seen = new Set<string>();
  const genericRe = /MEGAMAN®?(?:’s|'s)?\s+([A-Z][A-Za-z0-9\s\-®°]{2,36}?(?:LED|Lamp|Lamps|Downlight|Tracklight|Floodlight|Batten|Spot|Panel|Tube|Bulb|Strip))/g;
  let m: RegExpExecArray | null;
  while ((m = genericRe.exec(text)) !== null) {
    const label = m[1].replace(/\s+/g, ' ').trim();
    if (label && !seen.has(label.toLowerCase()) && matches.length < 6) {
      seen.add(label.toLowerCase());
      matches.push({
        label,
        badge: 'MEGAMAN® Solution',
        descEn: `Professional ${label} illumination engineered for architectural performance, visual comfort, and energy efficiency.`,
        descZh: `專業 ${label} 照明方案，兼顧卓越光效、視覺舒適度與節能效益。`,
        regex: new RegExp('', 'i'),
      });
    }
  }
  return matches;
}

export function parseProjectText(
  rawTxt: string,
  zipFilename?: string,
): {
  title: string;
  zhTitle: string;
  slug: string;
  location: string;
  zhLocation: string;
  applicationType: ProjectApplicationType;
  enDescription: string;
  zhDescription: string;
  detectedProducts: typeof KNOWN_PRODUCT_PATTERNS;
} {
  const cleanedRaw = String(rawTxt || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  const blocks = cleanedRaw
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  const enBlocks: string[] = [];
  const zhBlocks: string[] = [];

  for (const block of blocks) {
    if (isMostlyCjk(block)) {
      zhBlocks.push(block);
    } else {
      enBlocks.push(block);
    }
  }

  let location = 'Global';
  let zhLocation = '';
  let title = '';
  let zhTitle = '';

  const cleanEnParagraphs: string[] = [];
  const cleanZhParagraphs: string[] = [];

  // Process English blocks for title + location headers vs body
  for (let i = 0; i < enBlocks.length; i++) {
    const lines = enBlocks[i].split('\n').map((l) => l.trim()).filter(Boolean);
    const remainingLines: string[] = [];

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const locMatch = line.match(/^Location\s*[:：]\s*(.+)$/i);
      if (locMatch) {
        location = locMatch[1].trim();
        // If previous line in the same block was short and looks like title
        if (li > 0 && !title && lines[li - 1].length <= 90 && !lines[li - 1].includes(':')) {
          title = lines[li - 1].replace(/[®™]/g, '').trim();
          remainingLines.pop();
        }
        continue;
      }
      remainingLines.push(line);
    }

    const joined = remainingLines.join('\n').trim();
    if (!joined) continue;

    // Detect standalone short headline/title blocks before body prose (often 1-2 short lines, no trailing period)
    const isShortSingleBlock =
      remainingLines.length <= 2 &&
      joined.length <= 95 &&
      !joined.endsWith('.') &&
      !joined.startsWith('*') &&
      cleanEnParagraphs.length === 0;

    if (isShortSingleBlock) {
      // e.g. First line might be subtitle ("MEGAMAN® used in Tom Dixon's...") and second block might be ("ALTO\nLocation: ...")
      // Only take as title if we don't have one yet, or overwrite if this was directly paired with Location: above
      if (!title) {
        title = remainingLines.join(' ').replace(/\s+/g, ' ').trim();
      }
      continue;
    }

    cleanEnParagraphs.push(joined);
  }

  // Re-check if any English block had Location: paired with a short title directly above it
  for (const block of enBlocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    for (let li = 0; li < lines.length; li++) {
      if (/^Location\s*[:：]\s*(.+)$/i.test(lines[li])) {
        if (li > 0 && lines[li - 1].length <= 90 && !lines[li - 1].includes(':')) {
          title = lines[li - 1].replace(/\s+/g, ' ').trim();
        }
      }
    }
  }

  // Process Chinese blocks for zhTitle + zhLocation + body
  for (const block of zhBlocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const remainingLines: string[] = [];

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const locMatch = line.match(/^地點\s*[:：]\s*(.+)$/);
      if (locMatch) {
        zhLocation = locMatch[1].trim();
        if (li > 0 && !zhTitle && lines[li - 1].length <= 60 && !lines[li - 1].includes(':') && !lines[li - 1].includes('：')) {
          zhTitle = lines[li - 1];
          remainingLines.pop();
        }
        continue;
      }
      remainingLines.push(line);
    }

    const joined = remainingLines.join('\n').trim();
    if (!joined) continue;

    if (
      remainingLines.length <= 2 &&
      joined.length <= 65 &&
      !joined.endsWith('。') &&
      cleanZhParagraphs.length === 0 &&
      !zhTitle
    ) {
      zhTitle = remainingLines.join(' ').trim();
      continue;
    }

    cleanZhParagraphs.push(joined);
  }

  if (!title) {
    title = titleFromZipFilename(zipFilename);
  }
  if (!zhTitle) {
    zhTitle = title;
  }
  if (!zhLocation) {
    zhLocation = location;
  }

  const enDescription = cleanEnParagraphs.join('\n\n').trim() || cleanZhParagraphs.join('\n\n').trim();
  const zhDescription = cleanZhParagraphs.join('\n\n').trim();
  const combined = `${title}\n${enDescription}\n${zhDescription}`;
  const applicationType = inferApplicationType(combined);
  const slug = slugifyProjectTitle(title);
  const detectedProducts = detectProducts(combined);

  return {
    title,
    zhTitle,
    slug,
    location,
    zhLocation,
    applicationType,
    enDescription,
    zhDescription,
    detectedProducts,
  };
}

function summarizeHighlights(paragraphs: string[], count = 3): string[] {
  const clean = paragraphs
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 40 && !p.startsWith('*Based on') && !p.startsWith('*計算') && !p.startsWith('Editor') && !p.startsWith('編按'));
  if (clean.length === 0) return [];
  if (clean.length <= count) return clean;
  return [clean[0], clean[Math.min(2, clean.length - 1)], clean[clean.length - 1]];
}

export function generateProjectHtml5(params: {
  title: string;
  zhTitle?: string;
  location: string;
  zhLocation?: string;
  applicationType: ProjectApplicationType;
  enDescription: string;
  zhDescription?: string;
  detectedProducts: typeof KNOWN_PRODUCT_PATTERNS;
}): string {
  const {
    title,
    zhTitle = title,
    location,
    zhLocation = location,
    applicationType,
    enDescription,
    zhDescription = '',
    detectedProducts,
  } = params;

  const hasZh = Boolean(zhDescription.trim());
  const appLabelMap: Record<ProjectApplicationType, { en: string; zh: string }> = {
    hospitality: { en: 'Hospitality Lighting', zh: '酒店及餐飲照明方案' },
    retail: { en: 'Retail Lighting', zh: '零售空間照明方案' },
    residential: { en: 'Residential Lighting', zh: '住宅照明方案' },
    commercial: { en: 'Commercial Lighting', zh: '商業空間照明方案' },
  };
  const appLabel = appLabelMap[applicationType] || appLabelMap.hospitality;

  const enHighlights = summarizeHighlights(enDescription.split(/\n{2,}/), 3);
  const zhHighlights = hasZh ? summarizeHighlights(zhDescription.split(/\n{2,}/), 3) : [];

  const pillarCardsHtml = enHighlights
    .map((text, idx) => {
      const zhText = zhHighlights[idx] || text;
      const num = String(idx + 1).padStart(2, '0');
      const labelsEn = ['Design & Concept', 'MEGAMAN® Lighting Solution', 'Performance & Ambience'];
      const labelsZh = ['設計與空間理念', '曼佳美® 照明方案', '卓越光效與氛圍'];
      return `        <article class="mm-pillar">
          <div class="mm-pillar-num">${num}</div>
          <h3>
            <span data-lang="en">${escapeHtml(labelsEn[idx] || `Highlight ${num}`)}</span>
            ${hasZh ? `<span data-lang="zh">${escapeHtml(labelsZh[idx] || `項目亮點 ${num}`)}</span>` : ''}
          </h3>
          <p data-lang="en">${escapeHtml(text)}</p>
          ${hasZh ? `<p data-lang="zh">${escapeHtml(zhText)}</p>` : ''}
        </article>`;
    })
    .join('\n\n');

  const productsHtml = detectedProducts
    .map(
      (prod) => `        <div class="mm-product">
          <span class="mm-badge">${escapeHtml(prod.badge)}</span>
          <h4>${escapeHtml(prod.label)}</h4>
          <p data-lang="en">${escapeHtml(prod.descEn)}</p>
          ${hasZh ? `<p data-lang="zh">${escapeHtml(prod.descZh)}</p>` : ''}
        </div>`,
    )
    .join('\n\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    :root {
      --mm-blue: #005288;
      --mm-blue-dark: #002b47;
      --mm-ink: #0f172a;
      --mm-muted: #475569;
      --mm-border: #e2e8f0;
      --mm-bg: #f8fafc;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang TC", "Microsoft JhengHei", sans-serif;
      font-size: 16px;
      color: var(--mm-ink);
      background: transparent;
      line-height: 1.7;
    }
    .mm-wrap {
      border: 1px solid var(--mm-border);
      background: #ffffff;
      overflow: hidden;
    }
    .mm-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 30px 34px;
      background: linear-gradient(135deg, var(--mm-blue-dark) 0%, var(--mm-blue) 100%);
      color: #ffffff;
    }
    .mm-eyebrow {
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      color: #93c5fd;
      margin-bottom: 6px;
    }
    .mm-title {
      font-size: 28px;
      font-weight: 300;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      line-height: 1.25;
    }
    .mm-title strong { font-weight: 700; }
    .mm-lang-switch {
      display: inline-flex;
      border: 1px solid rgba(255,255,255,0.3);
      background: rgba(15,23,42,0.25);
    }
    .mm-lang-btn {
      border: 0;
      background: transparent;
      color: rgba(255,255,255,0.85);
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.1em;
      padding: 9px 16px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .mm-lang-btn.active {
      background: #ffffff;
      color: var(--mm-blue);
    }
    .mm-body { padding: 34px; }
    .mm-section-label {
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: var(--mm-blue);
      border-bottom: 1px solid var(--mm-border);
      padding-bottom: 10px;
      margin-bottom: 22px;
    }
    .mm-pillars {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
      margin-bottom: 36px;
    }
    .mm-pillar {
      background: var(--mm-bg);
      border: 1px solid var(--mm-border);
      border-top: 3px solid var(--mm-blue);
      padding: 22px;
    }
    .mm-pillar-num {
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: var(--mm-blue);
      margin-bottom: 8px;
    }
    .mm-pillar h3 {
      font-size: 18px;
      font-weight: 700;
      margin-bottom: 10px;
      color: var(--mm-ink);
    }
    .mm-pillar p {
      font-size: 15px;
      color: var(--mm-muted);
      line-height: 1.7;
    }
    .mm-products {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
    }
    .mm-product {
      border: 1px solid var(--mm-border);
      padding: 22px;
      background: #ffffff;
      transition: border-color 0.2s ease, transform 0.2s ease;
    }
    .mm-product:hover {
      border-color: var(--mm-blue);
      transform: translateY(-2px);
    }
    .mm-badge {
      display: inline-block;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--mm-blue);
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      padding: 4px 10px;
      margin-bottom: 12px;
    }
    .mm-product h4 {
      font-size: 18px;
      font-weight: 700;
      margin-bottom: 8px;
      color: var(--mm-ink);
    }
    .mm-product p {
      font-size: 15px;
      color: var(--mm-muted);
      line-height: 1.65;
    }
    .mm-footer {
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid var(--mm-border);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 12px;
      font-size: 14px;
      color: var(--mm-muted);
    }
    .mm-footer strong { color: var(--mm-ink); }
    [data-lang="zh"] { display: none; }
    body.lang-zh [data-lang="en"] { display: none; }
    body.lang-zh [data-lang="zh"] { display: block; }
    body.lang-zh span[data-lang="zh"],
    body.lang-zh strong[data-lang="zh"] { display: inline; }
    @media (max-width: 860px) {
      .mm-pillars, .mm-products { grid-template-columns: 1fr; }
      .mm-head, .mm-body { padding: 22px 18px; }
    }
  </style>
</head>
<body>
  <div class="mm-wrap">
    <header class="mm-head">
      <div>
        <div class="mm-eyebrow">
          <span data-lang="en">${escapeHtml(appLabel.en)} • ${escapeHtml(location)}</span>
          ${hasZh ? `<span data-lang="zh">${escapeHtml(appLabel.zh)} • ${escapeHtml(zhLocation)}</span>` : ''}
        </div>
        <h2 class="mm-title">
          <span data-lang="en">MEGAMAN<sup>®</sup> Solutions at <strong>${escapeHtml(title)}</strong></span>
          ${hasZh ? `<span data-lang="zh">曼佳美<sup>®</sup> <strong>${escapeHtml(zhTitle)}</strong> 照明方案</span>` : ''}
        </h2>
      </div>
      ${
        hasZh
          ? `<div class="mm-lang-switch" role="group" aria-label="Language switcher">
        <button type="button" class="mm-lang-btn active" data-set-lang="en">EN</button>
        <button type="button" class="mm-lang-btn" data-set-lang="zh">繁體中文</button>
      </div>`
          : ''
      }
    </header>

    <div class="mm-body">
      ${
        enHighlights.length > 0
          ? `<div class="mm-section-label">
        <span data-lang="en">Project Highlights</span>
        ${hasZh ? `<span data-lang="zh">工程亮點</span>` : ''}
      </div>

      <div class="mm-pillars">
${pillarCardsHtml}
      </div>`
          : ''
      }

      ${
        detectedProducts.length > 0
          ? `<div class="mm-section-label">
        <span data-lang="en">MEGAMAN<sup>®</sup> Lighting Products Deployed</span>
        ${hasZh ? `<span data-lang="zh">採用之曼佳美<sup>®</sup> 照明產品</span>` : ''}
      </div>

      <div class="mm-products">
${productsHtml}
      </div>`
          : ''
      }

      <div class="mm-footer">
        <div>
          <strong data-lang="en">Project:</strong>
          ${hasZh ? `<strong data-lang="zh">項目：</strong>` : ''}
          <span data-lang="en">${escapeHtml(title)}</span>
          ${hasZh ? `<span data-lang="zh">${escapeHtml(zhTitle)}</span>` : ''}
        </div>
        <div>
          <strong data-lang="en">Location:</strong>
          ${hasZh ? `<strong data-lang="zh">地點：</strong>` : ''}
          <span data-lang="en">${escapeHtml(location)}</span>
          ${hasZh ? `<span data-lang="zh">${escapeHtml(zhLocation)}</span>` : ''}
        </div>
      </div>
    </div>
  </div>
  ${
    hasZh
      ? `<script>
    (function () {
      var buttons = document.querySelectorAll('[data-set-lang]');
      function setLang(lang) {
        document.body.classList.toggle('lang-zh', lang === 'zh');
        buttons.forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-set-lang') === lang);
        });
      }
      try {
        var h = (window.top && window.top.location && window.top.location.hostname) || window.location.hostname || '';
        if (h === 'hk.megaman.cc' || h.indexOf('hk.') === 0) {
          setLang('zh');
        }
      } catch (e) {}
      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          setLang(btn.getAttribute('data-set-lang') || 'en');
        });
      });
    })();
  </script>`
      : ''
  }
</body>
</html>`;
}

function classifyProjectImages(images: ExtractedImageEntry[]): {
  bannerImage: ExtractedImageEntry | null;
  listImage: ExtractedImageEntry | null;
  contentRows: ProjectPreviewRow[];
  warnings: string[];
} {
  const warnings: string[] = [];
  if (images.length === 0) {
    return {
      bannerImage: null,
      listImage: null,
      contentRows: [],
      warnings: ['No image files (.jpg, .png, .webp, .gif) found inside the ZIP archive.'],
    };
  }

  const sortedByName = [...images].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }),
  );

  // Banner: widest banner-like image, or widest image overall
  const bannerCandidates = sortedByName.filter((img) => {
    const ratio = img.height > 0 ? img.width / img.height : 1;
    return /banner|1920/i.test(img.name) || img.width >= 1000 || ratio >= 2.2;
  });

  const bannerImage = (bannerCandidates.length > 0 ? bannerCandidates : sortedByName)
    .slice()
    .sort((a, b) => b.width - a.width || b.width / Math.max(1, b.height) - a.width / Math.max(1, a.height))[0];

  const nonBannerImages = sortedByName.filter((img) => img.entryName !== bannerImage.entryName);

  // List image: first square-ish non-banner image, or first non-banner, or banner fallback
  const listImage =
    nonBannerImages.find((img) => {
      const ratio = img.height > 0 ? img.width / img.height : 1;
      return /306x306/i.test(img.name) || (ratio >= 0.8 && ratio <= 1.25);
    }) ||
    nonBannerImages[0] ||
    bannerImage;

  if (nonBannerImages.length === 0) {
    warnings.push('Only 1 image found in ZIP; reusing it as both Banner and List View image.');
  }

  // Gallery rows: pair wide landscape gallery shots with squares (two-thirds-one-third),
  // remaining square/standard shots two per row (half-half), and an odd trailing shot with banner (one-third-two-thirds)
  const contentRows: ProjectPreviewRow[] = [];
  const widePool = nonBannerImages.filter((img) => img.height > 0 && img.width / img.height > 1.25);
  const squarePool = nonBannerImages.filter((img) => !(img.height > 0 && img.width / img.height > 1.25));

  while (widePool.length > 0 && squarePool.length > 0) {
    const wide = widePool.shift()!;
    const sq = squarePool.shift()!;
    contentRows.push({
      layoutType: 'two-thirds-one-third',
      leftImage: wide.entryName,
      rightImage: sq.entryName,
    });
  }

  while (widePool.length > 0) {
    const wide = widePool.shift()!;
    contentRows.push({
      layoutType: 'full',
      leftImage: wide.entryName,
    });
  }

  while (squarePool.length >= 2) {
    const left = squarePool.shift()!;
    const right = squarePool.shift()!;
    contentRows.push({
      layoutType: 'half-half',
      leftImage: left.entryName,
      rightImage: right.entryName,
    });
  }

  if (squarePool.length === 1) {
    const lastSq = squarePool.shift()!;
    if (bannerImage && bannerImage.entryName !== lastSq.entryName) {
      contentRows.push({
        layoutType: 'one-third-two-thirds',
        leftImage: lastSq.entryName,
        rightImage: bannerImage.entryName,
      });
    } else {
      contentRows.push({
        layoutType: 'full',
        leftImage: lastSq.entryName,
      });
    }
  }

  return { bannerImage, listImage, contentRows, warnings };
}

async function parseZipEntries(
  zipBuffer: Buffer,
  zipFilename?: string,
): Promise<{
  images: ExtractedImageEntry[];
  txtContent: string;
  customHtmlContent: string;
  warnings: string[];
}> {
  const zip = new AdmZip(zipBuffer);
  const entries = zip.getEntries();
  const warnings: string[] = [];

  const images: ExtractedImageEntry[] = [];
  const txtFiles: Array<{ name: string; content: string }> = [];
  const htmlFiles: Array<{ name: string; content: string }> = [];

  for (const entry of entries) {
    if (entry.isDirectory) continue;
    const norm = entry.entryName.replace(/\\/g, '/').replace(/^\/+/, '');
    if (isSkippableEntry(norm)) continue;

    const ext = path.extname(norm).toLowerCase();
    const baseName = path.basename(norm);
    const buffer = entry.getData();

    if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) {
      let width = 0;
      let height = 0;
      try {
        const meta = await sharp(buffer).metadata();
        width = meta.width || 0;
        height = meta.height || 0;
      } catch {
        // Fallback to dimension hints in filename like 306x306 or 1920x400
        const dimMatch = baseName.match(/(\d{2,4})x(\d{2,4})/i);
        if (dimMatch) {
          width = Number(dimMatch[1]);
          height = Number(dimMatch[2]);
        }
      }
      images.push({
        name: baseName,
        entryName: norm,
        width,
        height,
        sizeBytes: buffer.length,
        mimetype: getImageMimeType(baseName),
        buffer,
      });
    } else if (ext === '.txt') {
      txtFiles.push({
        name: baseName,
        content: buffer.toString('utf8'),
      });
    } else if (ext === '.html' || ext === '.htm') {
      htmlFiles.push({
        name: baseName,
        content: buffer.toString('utf8'),
      });
    }
  }

  if (txtFiles.length === 0) {
    warnings.push(
      `No .txt description file found in ${zipFilename || 'ZIP'}; using filename as default title.`,
    );
  }

  const txtContent = txtFiles.map((t) => t.content).join('\n\n');
  const preferredHtml =
    htmlFiles.find((h) => h.name.toLowerCase() === 'index.html' || h.name.toLowerCase() === 'index.htm') ||
    htmlFiles[0];

  return {
    images,
    txtContent,
    customHtmlContent: preferredHtml?.content || '',
    warnings,
  };
}

export async function previewProjectZip(
  zipBuffer: Buffer,
  zipFilename?: string,
): Promise<ProjectZipPreviewResult> {
  const { images, txtContent, customHtmlContent, warnings } = await parseZipEntries(zipBuffer, zipFilename);
  const parsed = parseProjectText(txtContent, zipFilename);
  const classified = classifyProjectImages(images);

  const htmlCode = customHtmlContent.trim()
    ? customHtmlContent.trim()
    : generateProjectHtml5({
        title: parsed.title,
        zhTitle: parsed.zhTitle,
        location: parsed.location,
        zhLocation: parsed.zhLocation,
        applicationType: parsed.applicationType,
        enDescription: parsed.enDescription,
        zhDescription: parsed.zhDescription,
        detectedProducts: parsed.detectedProducts,
      });

  const stripBuffer = (img: ExtractedImageEntry | null): ProjectPreviewImage | null => {
    if (!img) return null;
    const { buffer: _b, ...rest } = img;
    return rest;
  };

  return {
    success: true,
    title: parsed.title,
    zhTitle: parsed.zhTitle,
    slug: parsed.slug,
    location: parsed.location,
    zhLocation: parsed.zhLocation,
    applicationType: parsed.applicationType,
    sites: ['international', 'hk', 'uk'],
    enDescription: parsed.enDescription,
    zhDescription: parsed.zhDescription,
    bannerImage: stripBuffer(classified.bannerImage),
    listImage: stripBuffer(classified.listImage),
    contentRows: classified.contentRows,
    images: images.map((img) => stripBuffer(img)!),
    detectedProducts: parsed.detectedProducts.map((p) => p.label),
    hasCustomHtmlInZip: Boolean(customHtmlContent.trim()),
    htmlCode,
    warnings: [...warnings, ...classified.warnings],
  };
}

export async function processProjectZipUpload(
  payload: Payload,
  zipBuffer: Buffer,
  options: ProjectZipPublishOptions,
): Promise<ProjectZipPublishResult> {
  const { images, txtContent, customHtmlContent, warnings } = await parseZipEntries(
    zipBuffer,
    options.zipFilename,
  );
  const parsed = parseProjectText(txtContent, options.zipFilename);
  const classified = classifyProjectImages(images);
  const allWarnings = [...warnings, ...classified.warnings];

  if (!classified.bannerImage || !classified.listImage) {
    throw new Error('At least one valid image (.jpg, .png, .webp, .gif) is required inside the ZIP.');
  }

  const finalTitle = (options.title || parsed.title).trim();
  const finalSlug = slugifyProjectTitle(options.slug || finalTitle);
  const finalLocation = (options.location || parsed.location || 'Global').trim();
  const finalAppType = normalizeApplicationType(options.applicationType || parsed.applicationType);
  const finalSites = normalizeSites(options.sites ?? ['international', 'hk', 'uk']);
  const finalDescription =
    typeof options.description === 'string' && options.description.trim()
      ? options.description.trim()
      : parsed.enDescription;

  const includeHtml5 = options.includeHtml5 !== false;
  const generatedHtml = customHtmlContent.trim()
    ? customHtmlContent.trim()
    : generateProjectHtml5({
        title: finalTitle,
        zhTitle: parsed.zhTitle,
        location: finalLocation,
        zhLocation: parsed.zhLocation,
        applicationType: finalAppType,
        enDescription: finalDescription,
        zhDescription: parsed.zhDescription,
        detectedProducts: parsed.detectedProducts,
      });
  const finalHtmlCode =
    typeof options.htmlCode === 'string' && options.htmlCode.trim()
      ? options.htmlCode.trim()
      : generatedHtml;
  const minHeight = Math.max(200, Number(options.htmlMinHeight) || 520);

  // Upload each unique referenced image once
  const imageByEntry = new Map<string, ExtractedImageEntry>();
  for (const img of images) {
    imageByEntry.set(img.entryName, img);
  }

  const uploadedMediaCache = new Map<string, string>();
  const ensureUploaded = async (entryName: string): Promise<string> => {
    const cached = uploadedMediaCache.get(entryName);
    if (cached) return cached;

    const img = imageByEntry.get(entryName);
    if (!img) {
      throw new Error(`Missing image entry: ${entryName}`);
    }

    const mediaDoc = await payload.create({
      collection: 'media',
      data: {
        alt: `Project ${finalSlug} - ${img.name}`,
        type: 'image',
      },
      file: {
        data: img.buffer,
        name: img.name,
        size: img.sizeBytes,
        mimetype: img.mimetype,
      },
      overrideAccess: true,
    });

    const mediaId = String(mediaDoc.id);
    uploadedMediaCache.set(entryName, mediaId);
    return mediaId;
  };

  const listImageId = await ensureUploaded(classified.listImage.entryName);
  const bannerImageId = await ensureUploaded(classified.bannerImage.entryName);

  const contentRows: Array<{
    layoutType: ProjectPreviewRow['layoutType'];
    leftImage: string;
    rightImage?: string;
  }> = [];

  for (const row of classified.contentRows) {
    const leftId = await ensureUploaded(row.leftImage);
    const rightId = row.rightImage ? await ensureUploaded(row.rightImage) : undefined;
    contentRows.push({
      layoutType: row.layoutType,
      leftImage: leftId,
      ...(rightId ? { rightImage: rightId } : {}),
    });
  }

  const html5Modules =
    includeHtml5 && finalHtmlCode
      ? [
          {
            blockType: 'html5Embed' as const,
            hideTitle: true,
            renderMode: 'iframe' as const,
            htmlCode: finalHtmlCode,
            minHeight,
            fullWidth: false,
          },
        ]
      : [];

  const existing = await payload.find({
    collection: 'projects',
    where: {
      slug: {
        equals: finalSlug,
      },
    },
    limit: 1,
    overrideAccess: true,
  });

  const projectData = {
    title: finalTitle,
    hideTitle: false,
    slug: finalSlug,
    sites: finalSites as ('international' | 'hk' | 'uk')[],
    description: finalDescription,
    location: finalLocation,
    applicationType: finalAppType,
    listImage: listImageId,
    bannerImage: bannerImageId,
    contentRows,
    html5Modules,
  };

  let savedDoc: any;
  let action: 'created' | 'updated';

  if (existing.docs && existing.docs.length > 0) {
    savedDoc = await payload.update({
      collection: 'projects',
      id: existing.docs[0].id,
      data: projectData as any,
      overrideAccess: true,
    });
    action = 'updated';
  } else {
    savedDoc = await payload.create({
      collection: 'projects',
      data: projectData as any,
      overrideAccess: true,
    });
    action = 'created';
  }

  const projectId = String(savedDoc.id);
  return {
    success: true,
    id: projectId,
    action,
    title: finalTitle,
    slug: finalSlug,
    location: finalLocation,
    applicationType: finalAppType,
    sites: finalSites,
    imagesUploaded: uploadedMediaCache.size,
    contentRowsCount: contentRows.length,
    hasHtml5: html5Modules.length > 0,
    adminUrl: `/admin/collections/projects/${projectId}`,
    links: buildProjectLinks(finalSlug, finalSites),
    warnings: allWarnings,
  };
}
