import { CollectionConfig } from 'payload';
import { createRevalidateHooks } from '../utils/revalidateFrontend';
import { edmUploadHtml } from '../utils/edmUploadHtml';
import {
  buildEdmLinks,
  normalizeEdmPath,
  normalizeSites,
  processEdmZipUpload,
} from '../utils/edmZipImporter';

export const Edms: CollectionConfig = {
  slug: 'edms',
  labels: {
    singular: 'eDM',
    plural: 'eDMs',
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'path', 'sites', 'marketingUrl', 'updatedAt'],
  },
  access: {
    read: () => true,
    create: ({ req }) => !!req.user,
    update: ({ req }) => !!req.user,
    delete: ({ req }) => !!req.user,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data) return data;
        if (typeof data.path === 'string' && data.path.trim()) {
          data.path = normalizeEdmPath(data.path);
          const sites = normalizeSites(data.sites);
          data.sites = sites;
          data.marketingUrl = buildEdmLinks(data.path, sites)
            .map((l) => l.url)
            .join(', ');
        }
        return data;
      },
    ],
    ...createRevalidateHooks((doc) =>
      doc?.path ? [`/edm${doc.path}`, `/edm${doc.path}/index.html`] : ['/edm'],
    ),
  },
  endpoints: [
    {
      path: '/upload',
      method: 'get',
      handler: async () => {
        return new Response(edmUploadHtml, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        });
      },
    },
    {
      path: '/upload',
      method: 'post',
      handler: async (req) => {
        if (!req.user) {
          return new Response(JSON.stringify({ error: 'Unauthorized. Please log in to CMS first.' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        try {
          const formData = await (req as any).formData();
          const zipFile = formData.get('zip');
          const rawPath = String(formData.get('path') || '').trim();
          const rawSites = formData.getAll('sites').map((v: any) => String(v));
          const titleOverride = String(formData.get('title') || '').trim() || undefined;

          if (!(zipFile instanceof Blob) || zipFile.size === 0) {
            return new Response(JSON.stringify({ error: 'A .zip file is required.' }), {
              status: 400,
              headers: { 'Content-Type': 'application/json' },
            });
          }

          const zipBuffer = Buffer.from(await zipFile.arrayBuffer());
          const result = await processEdmZipUpload(
            req.payload,
            zipBuffer,
            rawPath,
            rawSites,
            titleOverride,
          );

          return new Response(JSON.stringify(result), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        } catch (error: any) {
          console.error('Error in /api/edms/upload POST handler:', error);
          return new Response(
            JSON.stringify({ error: error?.message || 'Failed to process eDM ZIP upload.' }),
            {
              status: 400,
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
      label: 'eDM Title',
    },
    {
      name: 'path',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: 'eDM Path (e.g. /2026/12)',
      admin: {
        description: 'URL path segment under /edm (for example: /2026/12 -> /edm/2026/12).',
      },
    },
    {
      name: 'sites',
      type: 'select',
      hasMany: true,
      index: true,
      label: 'Display on Sites',
      defaultValue: ['hk'],
      options: [
        { label: 'Hong Kong Website (hk.megaman.cc)', value: 'hk' },
        { label: 'United Kingdom Website (uk.megaman.cc)', value: 'uk' },
        { label: 'Global / International Website (megaman.cc)', value: 'international' },
      ],
      admin: {
        position: 'sidebar',
        description: 'Select which site(s) this eDM link should be accessible on.',
      },
    },
    {
      name: 'marketingUrl',
      type: 'text',
      label: 'Generated Marketing Link(s)',
      admin: {
        readOnly: true,
        description: 'Shareable URL(s) generated from Path and Target Site(s).',
      },
    },
    {
      name: 'ogDescription',
      type: 'textarea',
      label: 'Share Description (og:description)',
    },
    {
      name: 'ogImageUrl',
      type: 'text',
      label: 'Share Thumbnail URL (og:image)',
    },
    {
      name: 'htmlContent',
      type: 'code',
      required: true,
      label: 'Published HTML Content',
      admin: {
        language: 'html',
        description: 'Dreamweaver HTML with image URLs automatically rewritten to Vercel Blob HTTPS URLs.',
      },
    },
    {
      name: 'uploadedAssets',
      type: 'array',
      label: 'Uploaded Media Assets Mapping',
      admin: {
        readOnly: true,
        initCollapsed: true,
      },
      fields: [
        {
          name: 'originalPath',
          type: 'text',
          label: 'Original ZIP Path',
        },
        {
          name: 'blobUrl',
          type: 'text',
          label: 'Hosted URL',
        },
      ],
    },
  ],
};
