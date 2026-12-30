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
          'Add each luminaire Model No. (e.g. FDL78000) along with its compatible Xchange light source module(s) and user manual PDF(s).',
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'modelNo',
              type: 'text',
              required: true,
              label: 'Model No.',
              admin: {
                width: '50%',
                description: 'Typed manually by staff, e.g. FDL78000',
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
          name: 'compatibleLightSources',
          type: 'array',
          label: 'Compatible Light Sources (Xchange Modules)',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'moduleCode',
                  type: 'text',
                  required: true,
                  label: 'Xchange Module Code / Model No.',
                  admin: {
                    width: '50%',
                    description: 'e.g. XCD0108A0v02-dl/ds/sc',
                  },
                },
                {
                  name: 'moduleName',
                  type: 'text',
                  label: 'Specifications / Summary (Optional)',
                  admin: {
                    width: '50%',
                    description: 'e.g. 17.5W · 3000K/4000K/5700K · CRI 80',
                  },
                },
              ],
            },
            {
              name: 'notes',
              type: 'textarea',
              label: 'Compatibility / Replacement Notes (Optional)',
            },
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
              label: 'Module Image (Optional)',
            },
            {
              name: 'datasheet',
              type: 'upload',
              relationTo: 'media',
              label: 'Module Spec / Datasheet PDF (Optional)',
            },
          ],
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
    {
      name: 'technicalSupport',
      type: 'group',
      label: 'Technical Support Contact',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'email',
              type: 'text',
              label: 'Support Email',
              defaultValue: 'info@megaman.cc',
              admin: { width: '50%' },
            },
            {
              name: 'phone',
              type: 'text',
              label: 'Support Phone (Optional)',
              admin: { width: '50%' },
            },
          ],
        },
        {
          name: 'website',
          type: 'text',
          label: 'Website',
          defaultValue: 'https://megaman.cc',
        },
        {
          name: 'notes',
          type: 'textarea',
          label: 'Support Information',
          defaultValue:
            'For installation assistance, compatible Xchange spare modules, or warranty enquiries, please contact MEGAMAN® technical support.',
        },
      ],
    },
  ],
};
