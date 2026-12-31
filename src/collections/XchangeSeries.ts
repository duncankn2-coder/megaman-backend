import { CollectionConfig } from 'payload';
import { revalidateFrontend } from '../utils/revalidateFrontend';

const slugify = (val: string): string =>
  val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

export const XchangeSeries: CollectionConfig = {
  slug: 'xchange-series',
  labels: {
    singular: 'Xchange Info',
    plural: 'Xchange Info',
  },
  admin: {
    useAsTitle: 'seriesName',
    defaultColumns: ['seriesName', 'slug', 'status', 'updatedAt'],
    description:
      'Create Xchange series service portal pages (e.g. Milena Xchange, Fonda Xchange) with QR codes at https://megaman.cc/xchange/[slug].',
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
        if (typeof data.slug === 'string' && data.slug.trim()) {
          data.slug = slugify(data.slug);
        } else if (typeof data.seriesName === 'string' && data.seriesName.trim()) {
          data.slug = slugify(data.seriesName);
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (req?.context?.skipRevalidate) return doc;
        const paths = ['/xchange'];
        if (doc?.slug) paths.push(`/xchange/${doc.slug}`);
        await revalidateFrontend(paths);
        return doc;
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        if (req?.context?.skipRevalidate) return doc;
        const paths = ['/xchange'];
        if (doc?.slug) paths.push(`/xchange/${doc.slug}`);
        await revalidateFrontend(paths);
        return doc;
      },
    ],
  },
  fields: [
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: 'URL Slug',
      admin: {
        position: 'sidebar',
        description:
          'Auto-generated from Series Name if left blank. Used in https://megaman.cc/xchange/[slug] (e.g. milena-xchange).',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'published',
      options: [
        { label: 'Published', value: 'published' },
        { label: 'Draft', value: 'draft' },
      ],
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'qrCodePanel',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: {
          Field: '/components/XchangeQrDownload#XchangeQrDownload',
        },
      },
    },
    {
      name: 'seriesName',
      type: 'text',
      required: true,
      label: 'Series Name',
      admin: {
        description: 'e.g. Milena Xchange, Fonda Xchange',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'subtitle',
          type: 'text',
          label: 'Series Subtitle (Optional)',
          admin: {
            width: '50%',
            description: 'e.g. LED Downlight Luminaire',
          },
        },
        {
          name: 'badgeText',
          type: 'text',
          label: 'Status Badge',
          defaultValue: 'Serviceable luminaire',
          admin: {
            width: '50%',
          },
        },
      ],
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      label: 'Series Thumbnail Image (Optional)',
    },
    {
      name: 'models',
      type: 'array',
      required: true,
      label: 'Luminaire Models',
      admin: {
        description:
          'Select the luminaire model(s) from Products, then select their compatible Xchange light source module(s) and upload user manual PDF(s).',
      },
      fields: [
        {
          name: 'luminaireModels',
          type: 'relationship',
          relationTo: 'products',
          hasMany: true,
          label: 'Products (Luminaire Models)',
          admin: {
            description: 'Select one or more luminaire models from the Products database.',
          },
        },
        {
          type: 'row',
          fields: [
            {
              name: 'modelNo',
              type: 'text',
              label: 'Custom Model No. (Optional)',
              admin: {
                width: '50%',
                description: 'Optional fallback if a model is not yet in Products (e.g. FDL78000).',
              },
            },
            {
              name: 'modelSummary',
              type: 'text',
              label: 'Short Description (Optional)',
              admin: {
                width: '50%',
                description: 'e.g. 9.5/11.5/17.5W · 3CCT · dimLINK',
              },
            },
          ],
        },
        {
          name: 'compatibleModules',
          type: 'relationship',
          relationTo: 'products',
          hasMany: true,
          label: 'Compatible Light Sources (Xchange Modules)',
          admin: {
            description: 'Select the compatible Xchange light source module(s) from the Products database.',
          },
        },
        {
          name: 'userManuals',
          type: 'array',
          label: 'User Manuals (PDF)',
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
              defaultValue: 'User Manual',
              label: 'Document Name',
              admin: {
                description: 'Shown as the download button / hyperlink text.',
              },
            },
            {
              name: 'file',
              type: 'upload',
              relationTo: 'media',
              required: true,
              label: 'User Manual PDF File',
            },
            {
              name: 'notes',
              type: 'textarea',
              label: 'Summary / Instructions (Optional)',
              admin: {
                description: 'e.g. Installation & operating instructions, safety isolation, LED module replacement procedure.',
              },
            },
          ],
        },
        {
          name: 'userManualImages',
          type: 'array',
          label: 'User Manuals (Images — JPG, PNG, GIF) (Optional)',
          admin: {
            description: 'Optional visual instruction sheets or animated GIFs displayed inside the User Manual section.',
          },
          fields: [
            {
              name: 'title',
              type: 'text',
              label: 'Image Title / Caption (Optional)',
            },
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
              required: true,
              label: 'Image File (JPG / PNG / GIF)',
            },
            {
              name: 'notes',
              type: 'textarea',
              label: 'Notes / Instructions (Optional)',
            },
          ],
        },
        {
          name: 'instructionVideos',
          type: 'array',
          label: 'Instruction Videos (YouTube) (Optional)',
          admin: {
            description: 'Add one or more YouTube links (watch, youtu.be, shorts, or embed URLs) to show an Instruction Video window.',
          },
          fields: [
            {
              name: 'title',
              type: 'text',
              defaultValue: 'Instruction Video',
              label: 'Video Title (Optional)',
            },
            {
              name: 'youtubeUrl',
              type: 'text',
              required: true,
              label: 'YouTube Video URL',
              admin: {
                description: 'e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...',
              },
            },
            {
              name: 'notes',
              type: 'textarea',
              label: 'Video Description (Optional)',
            },
          ],
        },
        {
          name: 'replacementDrivers',
          type: 'array',
          label: 'Replacement Drivers (Optional)',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'driverModel',
                  type: 'text',
                  required: true,
                  label: 'Driver Model No.',
                  admin: { width: '50%' },
                },
                {
                  name: 'driverSpecs',
                  type: 'text',
                  label: 'Driver Specifications (Optional)',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'file',
              type: 'upload',
              relationTo: 'media',
              label: 'Driver Datasheet / Manual PDF (Optional)',
            },
          ],
        },
      ],
    },
  ],
};
