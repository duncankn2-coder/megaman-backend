import { CollectionConfig } from 'payload';
import { revalidateFrontend } from '../utils/revalidateFrontend';
import { Html5EmbedBlock } from '../blocks/layoutBlocks';

// Projects Collection
export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: {
    useAsTitle: 'title',
  },
  access: {
    read: () => true, // Allow anyone to read projects
    create: ({ req }) => !!req.user, // Only authenticated users can create
    update: ({ req }) => !!req.user, // Only authenticated users can update
    delete: ({ req }) => !!req.user, // Only authenticated users can delete
  },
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

