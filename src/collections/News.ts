import { CollectionConfig } from 'payload';
import { createRevalidateHooks } from '../utils/revalidateFrontend';
import { Html5EmbedBlock } from '../blocks/layoutBlocks';

export const News: CollectionConfig = {
  slug: 'news',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'publishDate', 'sites'],
  },
  access: {
    read: () => true, // Allow anyone to read news posts
    create: ({ req }) => !!req.user, // Only authenticated users can create
    update: ({ req }) => !!req.user, // Only authenticated users can update
    delete: ({ req }) => !!req.user, // Only authenticated users can delete
  },
  hooks: createRevalidateHooks((doc) => [
    '/',
    '/company/news-and-press',
    ...(doc?.id ? [`/company/news-and-press/${doc.id}`] : []),
  ]),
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
        description: 'Select which site(s) this news article should be displayed on.',
      },
    },
    {
      name: 'category',
      type: 'text',
      required: true,
      admin: {
        description: 'e.g. MATTER SMART HOME, ECO SYSTEM, NEW ARRIVALS',
      },
    },
    {
      name: 'publishDate',
      type: 'date',
      required: true,
      index: true,
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
        },
      },
    },
    {
      name: 'summary',
      type: 'textarea',
      required: true,
    },
    {
      name: 'content',
      type: 'richText',
      label: 'Main Content / Press Release Body',
    },
    {
      name: 'html5Modules',
      type: 'blocks',
      label: 'HTML5 Content Modules',
      blocks: [Html5EmbedBlock],
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'linkText',
      type: 'text',
      defaultValue: 'Read Press Release',
      label: 'CTA Link Text',
    },
    {
      name: 'linkUrl',
      type: 'text',
      defaultValue: '#',
      label: 'CTA Link URL (use absolute paths or external links)',
    },
  ],
};
