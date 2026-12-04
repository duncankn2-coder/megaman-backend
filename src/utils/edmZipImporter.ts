import { Payload } from 'payload';
import AdmZip from 'adm-zip';
import path from 'path';
import { revalidateFrontend } from './revalidateFrontend';

export const SITE_META: Record<string, { label: string; baseUrl: string }> = {
  hk: {
    label: 'Hong Kong Site',
    baseUrl: 'https://hk.megaman.cc',
  },
  international: {
    label: 'Global Site',
    baseUrl: 'https://megaman.cc',
  },
  uk: {
    label: 'UK Site',
    baseUrl: 'https://uk.megaman.cc',
  },
};

export interface EdmLink {
  site: string;
  label: string;
  url: string;
  indexUrl: string;
}

export interface EdmUploadResult {
  success: boolean;
  id: string;
  title: string;
  path: string;
  sites: string[];
  links: EdmLink[];
  assetsUploaded: number;
  replacedCount: number;
  warnings: string[];
}

export function normalizeEdmPath(raw: string): string {
  if (!raw || typeof raw !== 'string') {
    throw new Error('eDM path is required (e.g. /2026/12).');
  }
  let cleaned = raw.trim().replace(/\\/g, '/');
  cleaned = cleaned.replace(/^\/+/, '');
  cleaned = cleaned.replace(/^edm\/+/i, '');
  cleaned = cleaned.replace(/\/index\.html?$/i, '');
  cleaned = cleaned.replace(/^\/+|\/+$/g, '');
  cleaned = cleaned.replace(/\/{2,}/g, '/');

  if (!cleaned) {
    throw new Error('eDM path cannot be empty (e.g. /2026/12).');
  }
  if (!/^[a-zA-Z0-9/_-]+$/.test(cleaned) || cleaned.includes('..')) {
    throw new Error(
      'Invalid eDM path. Use only letters, numbers, "/", "-", and "_" (e.g. /2026/12).',
    );
  }
  return `/${cleaned}`;
}

export function normalizeSites(rawSites?: string[] | string | null): string[] {
  const valid = new Set(['hk', 'international', 'uk']);
  const arr = (Array.isArray(rawSites) ? rawSites : typeof rawSites === 'string' ? [rawSites] : [])
    .flatMap((entry) => String(entry || '').split(','))
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const filtered = Array.from(new Set(arr.filter((s) => valid.has(s))));
  return filtered.length > 0 ? filtered : ['hk'];
}

export function buildEdmLinks(normalizedPath: string, sites: string[]): EdmLink[] {
  const cleanPath = normalizedPath.startsWith('/') ? normalizedPath : `/${normalizedPath}`;
  return normalizeSites(sites).map((site) => {
    const meta = SITE_META[site] || SITE_META.hk;
    const url = `${meta.baseUrl}/edm${cleanPath}`;
    return {
      site,
      label: meta.label,
      url,
      indexUrl: `${url}/index.html`,
    };
  });
}

function getMimeType(filename: string): { mimetype: string; mediaType: 'image' | 'video' | 'document' } {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return { mimetype: 'image/jpeg', mediaType: 'image' };
  if (ext === '.png') return { mimetype: 'image/png', mediaType: 'image' };
  if (ext === '.gif') return { mimetype: 'image/gif', mediaType: 'image' };
  if (ext === '.webp') return { mimetype: 'image/webp', mediaType: 'image' };
  if (ext === '.svg') return { mimetype: 'image/svg+xml', mediaType: 'image' };
  if (ext === '.avif') return { mimetype: 'image/avif', mediaType: 'image' };
  if (ext === '.ico') return { mimetype: 'image/x-icon', mediaType: 'image' };
  if (ext === '.mp4') return { mimetype: 'video/mp4', mediaType: 'video' };
  if (ext === '.webm') return { mimetype: 'video/webm', mediaType: 'video' };
  if (ext === '.css') return { mimetype: 'text/css', mediaType: 'document' };
  if (ext === '.js') return { mimetype: 'application/javascript', mediaType: 'document' };
  if (ext === '.pdf') return { mimetype: 'application/pdf', mediaType: 'document' };
  return { mimetype: 'application/octet-stream', mediaType: 'document' };
}

function resolveAbsoluteMediaUrl(rawUrl: string | null | undefined, filename: string): string {
  const baseUrl = (
    process.env.PAYLOAD_PUBLIC_SERVER_URL || 'https://megaman-backend.vercel.app'
  ).replace(/\/+$/, '');

  let url = (rawUrl || '').trim();
  if (url.includes('%25')) {
    url = url.replace(/%25([0-9A-Fa-f]{2})/g, '%$1');
  }
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  if (url.startsWith('/')) {
    return `${baseUrl}${url}`;
  }
  return `${baseUrl}/api/media/file/${encodeURIComponent(filename)}`;
}

function extractMetaContent(html: string, keyName: string): string {
  const escaped = keyName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re1 = new RegExp(
    `<meta\\b[^>]*\\b(?:name|property)=["']${escaped}["'][^>]*\\bcontent=["']([^"']*)["'][^>]*>`,
    'i',
  );
  const re2 = new RegExp(
    `<meta\\b[^>]*\\bcontent=["']([^"']*)["'][^>]*\\b(?:name|property)=["']${escaped}["'][^>]*>`,
    'i',
  );
  const m = html.match(re1) || html.match(re2);
  return m ? m[1].trim() : '';
}

function escapeHtmlAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function lookupAssetUrl(
  rawRef: string,
  assetMap: Map<string, string>,
  baseNameMap: Map<string, string>,
): string | null {
  const trimmed = rawRef.trim();
  if (
    !trimmed ||
    trimmed.startsWith('#') ||
    /^data:/i.test(trimmed) ||
    /^mailto:/i.test(trimmed) ||
    /^tel:/i.test(trimmed) ||
    /^javascript:/i.test(trimmed)
  ) {
    return null;
  }

  let candidatePath = trimmed.split('#')[0].split('?')[0].replace(/\\/g, '/').trim();
  let isMegamanHost = false;

  if (/^https?:\/\//i.test(candidatePath) || candidatePath.startsWith('//')) {
    try {
      const parsed = new URL(
        candidatePath.startsWith('//') ? `https:${candidatePath}` : candidatePath,
      );
      const host = parsed.hostname.toLowerCase();
      isMegamanHost =
        host === 'megaman.cc' ||
        host.endsWith('.megaman.cc') ||
        host === 'megamanuk.com' ||
        host.endsWith('.megamanuk.com') ||
        host === 'megamanlighting.com' ||
        host.endsWith('.megamanlighting.com');
      if (!isMegamanHost) {
        return null;
      }
      candidatePath = parsed.pathname;
    } catch {
      return null;
    }
  }

  const normalizedRel = candidatePath
    .replace(/^(\.\/)+/, '')
    .replace(/^\/+/, '')
    .toLowerCase();

  if (assetMap.has(normalizedRel)) {
    return assetMap.get(normalizedRel)!;
  }

  // Try matching any uploaded relative path that appears at the end of the URL path (e.g. edm/2026/12/img/top.jpg -> img/top.jpg)
  for (const [relKey, blobUrl] of assetMap.entries()) {
    if (normalizedRel === relKey || normalizedRel.endsWith(`/${relKey}`)) {
      return blobUrl;
    }
  }

  const baseName = path.posix.basename(normalizedRel).toLowerCase();
  if (baseName && baseNameMap.has(baseName)) {
    return baseNameMap.get(baseName)!;
  }

  return null;
}

export function rewriteEdmHtmlAssets(
  rawHtml: string,
  assetMap: Map<string, string>,
  baseNameMap: Map<string, string>,
  primaryUrl: string,
  titleOverride?: string,
): {
  html: string;
  title: string;
  ogDescription: string;
  ogImageUrl: string;
  replacedCount: number;
} {
  let replacedCount = 0;

  // Rewrite HTML attributes: src, href, background, poster
  let html = rawHtml.replace(
    /(\b(?:src|href|background|poster)\s*=\s*)(["'])([^"']*)(["'])/gi,
    (full, prefix, q1, val, q2) => {
      const resolved = lookupAssetUrl(val, assetMap, baseNameMap);
      if (!resolved) return full;
      replacedCount++;
      return `${prefix}${q1}${resolved}${q2}`;
    },
  );

  // Rewrite CSS url(...) references inside <style> blocks or inline style attributes
  html = html.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (full, quote, val) => {
    const resolved = lookupAssetUrl(val, assetMap, baseNameMap);
    if (!resolved) return full;
    replacedCount++;
    return `url(${quote}${resolved}${quote})`;
  });

  // Rewrite og:image meta content
  html = html.replace(
    /(<meta\b[^>]*\b(?:name|property)=["']og:image["'][^>]*\bcontent=)(["'])([^"']*)(["'])/gi,
    (full, prefix, q1, val, q2) => {
      const resolved = lookupAssetUrl(val, assetMap, baseNameMap);
      if (!resolved) return full;
      replacedCount++;
      return `${prefix}${q1}${resolved}${q2}`;
    },
  );
  html = html.replace(
    /(<meta\b[^>]*\bcontent=)(["'])([^"']*)(["'])([^>]*\b(?:name|property)=["']og:image["'])/gi,
    (full, prefix, q1, val, q2, suffix) => {
      const resolved = lookupAssetUrl(val, assetMap, baseNameMap);
      if (!resolved) return full;
      replacedCount++;
      return `${prefix}${q1}${resolved}${q2}${suffix}`;
    },
  );

  // Rewrite og:url to the live marketing URL
  if (primaryUrl) {
    html = html.replace(
      /(<meta\b[^>]*\b(?:name|property)=["']og:url["'][^>]*\bcontent=)(["'])([^"']*)(["'])/gi,
      `$1$2${escapeHtmlAttr(primaryUrl)}$4`,
    );
  }

  const titleFromOg = extractMetaContent(html, 'og:title');
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const titleFromTag = titleMatch ? titleMatch[1].trim() : '';
  const finalTitle = (titleOverride || titleFromOg || titleFromTag || 'MEGAMAN® eDM').trim();
  const ogDescription =
    extractMetaContent(html, 'og:description') || extractMetaContent(html, 'description');
  let ogImageUrl = extractMetaContent(html, 'og:image');

  if (!ogImageUrl) {
    const preferredKey =
      Array.from(assetMap.keys()).find((k) => /main[-_]?photo\.(jpg|jpeg|png)$/i.test(k)) ||
      Array.from(assetMap.keys()).find((k) => /\.(jpg|jpeg|png)$/i.test(k));
    if (preferredKey) {
      ogImageUrl = assetMap.get(preferredKey) || '';
    }
  }

  // Ensure standard property="og:*" tags exist in <head> for WhatsApp/Facebook/LinkedIn previews
  const extraOgTags: string[] = [];
  if (finalTitle && !/property=["']og:title["']/i.test(html)) {
    extraOgTags.push(`<meta property="og:title" content="${escapeHtmlAttr(finalTitle)}" />`);
  }
  if (ogDescription && !/property=["']og:description["']/i.test(html)) {
    extraOgTags.push(
      `<meta property="og:description" content="${escapeHtmlAttr(ogDescription)}" />`,
    );
  }
  if (ogImageUrl && !/property=["']og:image["']/i.test(html)) {
    extraOgTags.push(`<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`);
  }
  if (primaryUrl && !/property=["']og:url["']/i.test(html)) {
    extraOgTags.push(`<meta property="og:url" content="${escapeHtmlAttr(primaryUrl)}" />`);
  }
  if (extraOgTags.length > 0 && /<\/head>/i.test(html)) {
    html = html.replace(/<\/head>/i, `${extraOgTags.join('\n')}\n</head>`);
  }

  return {
    html,
    title: finalTitle,
    ogDescription,
    ogImageUrl,
    replacedCount,
  };
}

export async function processEdmZipUpload(
  payload: Payload,
  zipBuffer: Buffer,
  rawPath: string,
  rawSites?: string[] | string | null,
  titleOverride?: string,
): Promise<EdmUploadResult> {
  const normalizedPath = normalizeEdmPath(rawPath);
  const sites = normalizeSites(rawSites);
  const links = buildEdmLinks(normalizedPath, sites);
  const primaryUrl = links[0]?.url || `https://hk.megaman.cc/edm${normalizedPath}`;
  const warnings: string[] = [];

  let zip: AdmZip;
  try {
    zip = new AdmZip(zipBuffer);
  } catch (err: any) {
    throw new Error(`Failed to parse ZIP file: ${err.message}`);
  }

  const allFiles = zip.getEntries().filter((entry) => {
    if (entry.isDirectory) return false;
    const norm = entry.entryName.replace(/\\/g, '/');
    if (norm.startsWith('__MACOSX/') || path.posix.basename(norm) === '.DS_Store') {
      return false;
    }
    return true;
  });

  if (allFiles.length === 0) {
    throw new Error('The uploaded ZIP archive does not contain any files.');
  }

  // Strip a single common wrapper folder if the designer zipped a folder (e.g. 12/index.html -> index.html)
  const firstSegments = new Set(
    allFiles
      .map((e) => e.entryName.replace(/\\/g, '/').split('/').filter(Boolean))
      .filter((parts) => parts.length > 1)
      .map((parts) => parts[0]),
  );
  const hasRootFiles = allFiles.some(
    (e) => !e.entryName.replace(/\\/g, '/').replace(/^\/+/, '').includes('/'),
  );
  const sharedRootFolder =
    !hasRootFiles && firstSegments.size === 1 ? Array.from(firstSegments)[0] : '';

  const getRelPath = (entryName: string): string => {
    const norm = entryName.replace(/\\/g, '/').replace(/^\/+/, '');
    if (sharedRootFolder && norm.startsWith(`${sharedRootFolder}/`)) {
      return norm.slice(sharedRootFolder.length + 1);
    }
    return norm;
  };

  // Locate main HTML entry
  const htmlEntries = allFiles.filter((e) => /\.html?$/i.test(e.entryName));
  if (htmlEntries.length === 0) {
    throw new Error('Could not find an HTML file (e.g. index.html) inside the ZIP archive.');
  }

  const mainHtmlEntry =
    htmlEntries.find((e) => /^index\.html?$/i.test(getRelPath(e.entryName))) ||
    htmlEntries.find((e) => /^index\.html?$/i.test(path.posix.basename(e.entryName))) ||
    htmlEntries[0];

  const assetEntries = allFiles.filter((e) => e.entryName !== mainHtmlEntry.entryName);
  const assetMap = new Map<string, string>();
  const baseNameMap = new Map<string, string>();
  const uploadedAssets: { originalPath: string; blobUrl: string }[] = [];

  const pathPrefixSlug = normalizedPath.replace(/^\/+/, '').replace(/\//g, '-');
  const BATCH_SIZE = 5;

  for (let i = 0; i < assetEntries.length; i += BATCH_SIZE) {
    const batch = assetEntries.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (entry) => {
        const relPath = getRelPath(entry.entryName);
        const origBaseName = path.posix.basename(relPath);
        const fileBuffer = entry.getData();
        const { mimetype, mediaType } = getMimeType(origBaseName);
        const uploadName = `edm-${pathPrefixSlug}-${origBaseName}`;

        try {
          const mediaDoc = await payload.create({
            collection: 'media',
            data: {
              alt: `eDM ${normalizedPath} - ${origBaseName}`,
              type: mediaType,
            },
            file: {
              data: fileBuffer,
              name: uploadName,
              size: fileBuffer.length,
              mimetype,
            },
          });

          const resolvedUrl = resolveAbsoluteMediaUrl(mediaDoc?.url, mediaDoc?.filename || uploadName);
          const fullZipKey = entry.entryName.replace(/\\/g, '/').replace(/^\/+/, '').toLowerCase();
          const relKey = relPath.toLowerCase();
          const baseKey = origBaseName.toLowerCase();

          assetMap.set(relKey, resolvedUrl);
          if (fullZipKey !== relKey) {
            assetMap.set(fullZipKey, resolvedUrl);
          }
          if (!baseNameMap.has(baseKey)) {
            baseNameMap.set(baseKey, resolvedUrl);
          }

          uploadedAssets.push({
            originalPath: relPath,
            blobUrl: resolvedUrl,
          });
        } catch (err: any) {
          warnings.push(`Failed to upload asset "${relPath}": ${err.message}`);
        }
      }),
    );
  }

  const rawHtml = mainHtmlEntry.getData().toString('utf8');
  const rewritten = rewriteEdmHtmlAssets(
    rawHtml,
    assetMap,
    baseNameMap,
    primaryUrl,
    titleOverride,
  );

  const marketingUrlSummary = links.map((l) => l.url).join(', ');

  // Upsert by normalized path inside Edms collection
  const existing = await payload.find({
    collection: 'edms' as any,
    where: { path: { equals: normalizedPath } },
    limit: 1,
    depth: 0,
  });

  const edmData = {
    title: rewritten.title,
    path: normalizedPath,
    sites,
    marketingUrl: marketingUrlSummary,
    ogDescription: rewritten.ogDescription,
    ogImageUrl: rewritten.ogImageUrl,
    htmlContent: rewritten.html,
    uploadedAssets,
  };

  let savedDoc: any;
  if (existing.docs.length > 0) {
    savedDoc = await payload.update({
      collection: 'edms' as any,
      id: existing.docs[0].id,
      data: edmData as any,
    });
  } else {
    savedDoc = await payload.create({
      collection: 'edms' as any,
      data: edmData as any,
    });
  }

  try {
    await revalidateFrontend([`/edm${normalizedPath}`, `/edm${normalizedPath}/index.html`]);
  } catch {
    // Non-fatal
  }

  return {
    success: true,
    id: String(savedDoc.id),
    title: rewritten.title,
    path: normalizedPath,
    sites,
    links,
    assetsUploaded: uploadedAssets.length,
    replacedCount: rewritten.replacedCount,
    warnings,
  };
}
