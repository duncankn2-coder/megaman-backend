import { CollectionConfig } from 'payload';
import { revalidateFrontend } from '../utils/revalidateFrontend';
import { Html5EmbedBlock } from '../blocks/layoutBlocks';
import { projectUploadHtml } from '../utils/projectUploadHtml';
import { previewProjectZip, processProjectZipUpload } from '../utils/projectZipImporter';

// Projects Collection
export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'priority', 'applicationType', 'location', 'updatedAt'],
  },
  defaultSort: '-priority',
  access: {
    read: () => true, // Allow anyone to read projects
    create: ({ req }) => !!req.user, // Only authenticated users can create
    update: ({ req }) => !!req.user, // Only authenticated users can update
    delete: ({ req }) => !!req.user, // Only authenticated users can delete
  },
  endpoints: [
    {
      path: '/upload',
      method: 'get',
      handler: async () => {
        return new Response(projectUploadHtml, {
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
          return new Response(
            JSON.stringify({ error: 'Unauthorized. Please log in to CMS first.' }),
            {
              status: 401,
              headers: { 'Content-Type': 'application/json' },
            },
          );
        }

        try {
          const parsedUrl = new URL(
            req.url || '/api/projects/upload',
            'https://megaman-backend.vercel.app',
          );
          const formData = await (req as any).formData();
          const mode = String(
            parsedUrl.searchParams.get('mode') || formData.get('mode') || 'publish',
          ).toLowerCase();

          const zipFile = formData.get('zip');
          if (!(zipFile instanceof Blob) || zipFile.size === 0) {
            return new Response(JSON.stringify({ error: 'A .zip file is required.' }), {
              status: 400,
              headers: { 'Content-Type': 'application/json' },
            });
          }

          const zipFilename =
            typeof (zipFile as any).name === 'string' ? (zipFile as any).name : 'project.zip';
          const zipBuffer = Buffer.from(await zipFile.arrayBuffer());

          if (mode === 'preview') {
            const preview = await previewProjectZip(zipBuffer, zipFilename);
            return new Response(JSON.stringify(preview), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }

          const rawSites = formData.getAll('sites').map((v: any) => String(v));
          const title = String(formData.get('title') || '').trim() || undefined;
          const slug = String(formData.get('slug') || '').trim() || undefined;
          const location = String(formData.get('location') || '').trim() || undefined;
          const applicationType =
            String(formData.get('applicationType') || '').trim() || undefined;
          const description = String(formData.get('description') || '').trim() || undefined;
          const includeHtml5Raw = String(formData.get('includeHtml5') ?? 'true').toLowerCase();
          const includeHtml5 = includeHtml5Raw !== 'false' && includeHtml5Raw !== '0';
          const htmlCode = formData.has('htmlCode')
            ? String(formData.get('htmlCode') || '')
            : undefined;
          const htmlMinHeight = formData.has('htmlMinHeight')
            ? Number(formData.get('htmlMinHeight'))
            : undefined;

          const result = await processProjectZipUpload(req.payload, zipBuffer, {
            zipFilename,
            title,
            slug,
            location,
            applicationType,
            sites: rawSites,
            description,
            includeHtml5,
            htmlCode,
            htmlMinHeight,
          });

          return new Response(JSON.stringify(result), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        } catch (error: any) {
          console.error('Error in /api/projects/upload POST handler:', error);
          return new Response(
            JSON.stringify({ error: error?.message || 'Failed to process Project ZIP upload.' }),
            {
              status: 400,
              headers: { 'Content-Type': 'application/json' },
            },
          );
        }
      },
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.title) {
          data.slug = data.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)+/g, '');
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc }) => {
        await revalidateFrontend([
          '/',
          '/projects',
          ...(doc?.slug ? [`/projects/${doc.slug}`] : []),
        ]);
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        await revalidateFrontend([
          '/',
          '/projects',
          ...(doc?.slug ? [`/projects/${doc.slug}`] : []),
        ]);
      },
    ],
  },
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
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description: 'URL-friendly identifier (auto-generated from title if left blank)',
      },
    },
    {
      name: 'priority',
      type: 'number',
      label: 'Priority',
      defaultValue: 0,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Display priority on the Projects page. Higher numbers appear first (e.g. 100 before 10). Default is 0.',
      },
    },
    {
      name: 'sites',
      type: 'select',
      hasMany: true,
      index: true,
      label: 'Display on Sites',
      defaultValue: ['international', 'uk'],
      options: [
        { label: 'International Website (megaman.cc)', value: 'international' },
        { label: 'Hong Kong Website (hk.megaman.cc)', value: 'hk' },
        { label: 'United Kingdom Website (uk.megaman.cc)', value: 'uk' },
      ],
      admin: {
        position: 'sidebar',
        description: 'Select which site(s) this project should be displayed on.',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      admin: {
        description: 'Supports Markdown hyperlinks, e.g. [Learn more](/products) or [Website](https://example.com).',
      },
    },
    {
      name: 'location',
      type: 'text',
      required: true,
    },
    {
      name: 'applicationType',
      type: 'select',
      required: true,
      index: true,
      options: [
        { label: 'Hospitality', value: 'hospitality' },
        { label: 'Retail', value: 'retail' },
        { label: 'Residential', value: 'residential' },
        { label: 'Commercial', value: 'commercial' },
      ],
    },
    {
      name: 'listImage',
      type: 'upload',
      relationTo: 'media',
      required: true,
      label: 'List View Image (Square)',
    },
    {
      name: 'bannerImage',
      type: 'upload',
      relationTo: 'media',
      required: true,
      label: 'Detail Banner Image',
    },
    {
      name: 'contentRows',
      type: 'array',
      label: 'Detail Content Rows',
      fields: [
        {
          name: 'layoutType',
          type: 'select',
          required: true,
          defaultValue: 'full',
          options: [
            { label: 'Full Width', value: 'full' },
            { label: '1/3 Left, 2/3 Right', value: 'one-third-two-thirds' },
            { label: '2/3 Left, 1/3 Right', value: 'two-thirds-one-third' },
            { label: '1/2 Left, 1/2 Right', value: 'half-half' },
          ],
        },
        {
          name: 'leftImage',
          type: 'upload',
          relationTo: 'media',
          required: true,
          label: 'Left Image (or Full Width Image)',
        },
        {
          name: 'rightImage',
          type: 'upload',
          relationTo: 'media',
          label: 'Right Image (conditionally visible)',
          admin: {
            condition: (data, siblingData) => siblingData?.layoutType !== 'full',
          },
        },
      ],
    },
    {
      name: 'html5Modules',
      type: 'blocks',
      label: 'HTML5 Content Modules',
      blocks: [Html5EmbedBlock],
    },
  ],
};

