import fs from 'fs';
import path from 'path';
import { CollectionConfig } from 'payload';
import { createRevalidateHooks, revalidateFrontend } from '../utils/revalidateFrontend';
import { findAwardLogoFilename, getImageMimeType } from '../utils/awardLogosMap';
import { awardRestoreHtml } from '../utils/awardRestoreHtml';

export const Awards: CollectionConfig = {
  slug: 'awards',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'year', 'institution'],
  },
  access: {
    read: () => true, // Allow anyone to read awards
    create: ({ req }) => !!req.user, // Only authenticated users can create
    update: ({ req }) => !!req.user, // Only authenticated users can update
    delete: ({ req }) => !!req.user, // Only authenticated users can delete
  },
  hooks: createRevalidateHooks(() => ['/company/awards']),
  endpoints: [
    {
      path: '/restore-logos',
      method: 'get',
      handler: async () => {
        return new Response(awardRestoreHtml, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      },
    },
    {
      path: '/restore-logos',
      method: 'post',
      handler: async (req) => {
        if (!req.user) {
          return new Response(JSON.stringify({ error: 'Unauthorized. Please log in to CMS first.' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        try {
          const fallbackOrigin = 'https://megaman-backend.vercel.app';
          const parsedUrl = new URL(req.url || '/api/awards/restore-logos', fallbackOrigin);
          const origin = parsedUrl.origin || fallbackOrigin;
          const rawLimit = Number(parsedUrl.searchParams.get('limit') || '15');
          const batchLimit = Number.isFinite(rawLimit)
            ? Math.min(54, Math.max(1, Math.floor(rawLimit)))
            : 15;

          const awardsRes = await req.payload.find({
            collection: 'awards',
            depth: 1,
            limit: 200,
            overrideAccess: true,
          });

          const allAwards = awardsRes.docs || [];
          const totalAwards = allAwards.length;

          const missingAwards: any[] = [];
          let alreadyValid = 0;

          for (const award of allAwards) {
            const logo = (award as any).logo;
            const hasValidLogo =
              logo && typeof logo === 'object' && typeof logo.url === 'string' && logo.url.length > 0;
            if (hasValidLogo) {
              alreadyValid++;
            } else {
              missingAwards.push(award);
            }
          }

          const matchedMissing: Array<{ award: any; filename: string }> = [];
          let unmatchedCount = 0;

          for (const award of missingAwards) {
            const filename = findAwardLogoFilename(award);
            if (filename) {
              matchedMissing.push({ award, filename });
            } else {
              unmatchedCount++;
            }
          }

          const batch = matchedMissing.slice(0, batchLimit);
          const mediaCache = new Map<string, string>();
          let restoredInBatch = 0;
          const failed: Array<{ id: string; title: string; error: string }> = [];

          for (const { award, filename } of batch) {
            try {
              let mediaId = mediaCache.get(filename);

              if (!mediaId) {
                const mediaAlt = `Award logo: ${filename}`;
                const existingMedia = await req.payload.find({
                  collection: 'media',
                  where: {
                    alt: {
                      equals: mediaAlt,
                    },
                  },
                  limit: 1,
                  overrideAccess: true,
                });

                const existingDoc = existingMedia.docs?.[0] as any;
                if (existingDoc?.id && typeof existingDoc.url === 'string' && existingDoc.url.length > 0) {
                  mediaId = String(existingDoc.id);
                  mediaCache.set(filename, mediaId);
                } else {
                  let buffer: Buffer | null = null;
                  const localPath = path.join(process.cwd(), 'public', 'media', filename);
                  if (fs.existsSync(localPath)) {
                    buffer = fs.readFileSync(localPath);
                  } else {
                    const encoded = encodeURIComponent(filename);
                    const candidateUrls = Array.from(
                      new Set([`${origin}/media/${encoded}`, `${fallbackOrigin}/media/${encoded}`]),
                    );
                    for (const url of candidateUrls) {
                      const imgRes = await fetch(url, { cache: 'no-store' });
                      if (imgRes.ok) {
                        buffer = Buffer.from(await imgRes.arrayBuffer());
                        break;
                      }
                    }
                  }

                  if (!buffer) {
                    throw new Error(`Logo file not found on disk or /media/${encodeURIComponent(filename)}`);
                  }

                  const createdMedia = await req.payload.create({
                    collection: 'media',
                    data: {
                      alt: mediaAlt,
                      type: 'image',
                    },
                    file: {
                      data: buffer,
                      name: filename,
                      size: buffer.length,
                      mimetype: getImageMimeType(filename),
                    },
                    overrideAccess: true,
                  });

                  mediaId = String(createdMedia.id);
                  mediaCache.set(filename, mediaId);
                }
              }

              await req.payload.update({
                collection: 'awards',
                id: award.id,
                data: {
                  logo: mediaId,
                },
                context: {
                  skipRevalidate: true,
                },
                overrideAccess: true,
              });

              restoredInBatch++;
            } catch (err: any) {
              failed.push({
                id: String(award.id),
                title: String(award.title || ''),
                error: err?.message || 'Failed to restore award logo',
              });
            }
          }

          const remaining = Math.max(0, matchedMissing.length - restoredInBatch - failed.length);

          if (restoredInBatch > 0 && remaining === 0) {
            await revalidateFrontend(['/company/awards']);
          }

          return new Response(
            JSON.stringify({
              totalAwards,
              alreadyValid,
              restoredInBatch,
              remaining,
              unmatchedCount,
              failed,
            }),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            },
          );
        } catch (error: any) {
          console.error('Error in /api/awards/restore-logos POST handler:', error);
          return new Response(
            JSON.stringify({ error: error?.message || 'Failed to restore award logos.' }),
            {
              status: 500,
              headers: { 'Content-Type': 'application/json' },
            },
          );
        }
      },
    },
  ],
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'hideTitle',
      type: 'checkbox',
      label: 'Hide Title',
      defaultValue: false,
    },
    {
      name: 'year',
      type: 'text',
      required: true,
      admin: {
        description: 'e.g. 2025, 2013-17',
      },
    },
    {
      name: 'institution',
      type: 'text',
      required: true,
      admin: {
        description: 'e.g. Hong Kong Commercial Daily, BATIBOUW, Belgium',
      },
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      options: [
        { label: 'Environmental', value: 'environmental' },
        { label: 'Quality Recognition', value: 'quality' },
        { label: 'Technology', value: 'technological' },
        { label: 'Other Endorsements', value: 'other' },
      ],
      admin: {
        description: 'Awards category to filter by on the website',
      },
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      required: false,
      admin: {
        description: 'Image file for the award brand logo',
      },
    },
  ],
};
