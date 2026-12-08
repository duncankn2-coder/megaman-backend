import { Field, GlobalConfig } from 'payload';
import { revalidateFrontend } from '../utils/revalidateFrontend';
import {
  HeroBlock,
  CategoriesGridBlock,
  EditorialBlock,
  HighlightProductsBlock,
  InspirationBlock,
  ScrollVideoBlock,
  Html5EmbedBlock,
  RichTextSectionBlock,
} from '../blocks/layoutBlocks';

function createSiteFields(): Field[] {
  return [
    {
      type: 'collapsible',
      label: 'Hero & System Introduction',
      admin: {
        initCollapsed: false,
      },
      fields: [
        {
          name: 'heroTitle',
          type: 'text',
          label: 'System Title',
        },
        {
          name: 'heroSubtitle',
          type: 'text',
          label: 'Subtitle / Tagline',
        },
        {
          name: 'heroDescription',
          type: 'textarea',
          label: 'System Introduction Summary',
        },
        {
          name: 'heroImage',
          type: 'upload',
          relationTo: 'media',
          label: 'Hero Banner Image',
        },
        {
          type: 'row',
          fields: [
            {
              name: 'heroCtaText',
              type: 'text',
              label: 'Primary Button Text (Optional)',
              admin: { width: '50%' },
            },
            {
              name: 'heroCtaLink',
              type: 'text',
              label: 'Primary Button URL (Optional)',
              admin: { width: '50%' },
            },
          ],
        },
        {
          name: 'brochurePdf',
          type: 'upload',
          relationTo: 'media',
          label: 'System Brochure / Manual PDF',
        },
      ],
    },
    {
      name: 'subNavItems',
      type: 'array',
      label: 'Horizontal Menu Bar Items (Optional)',
      admin: {
        description:
          'Optional custom anchor links displayed in the horizontal menu bar below the hero banner. If left empty, links are generated automatically from page sections (with "Opt-out" pinned on the far right).',
      },
      fields: [
        {
          name: 'label',
          type: 'text',
          required: true,
          label: 'Menu Label',
          admin: {
            placeholder: 'e.g. Overview, Features, Opt-out',
          },
        },
        {
          name: 'anchorId',
          type: 'text',
          required: true,
          label: 'Target Section Anchor ID',
          admin: {
            placeholder: 'e.g. opt-out, features, downloads, compatible-products',
          },
        },
        {
          name: 'align',
          type: 'select',
          defaultValue: 'left',
          label: 'Alignment',
          options: [
            { label: 'Left Side', value: 'left' },
            { label: 'Right Side', value: 'right' },
          ],
        },
      ],
    },
    {
      name: 'highlights',
      type: 'array',
      label: 'Key Features / Highlights',
      fields: [
        {
          name: 'icon',
          type: 'upload',
          relationTo: 'media',
          label: 'Feature Icon / Image (Optional)',
        },
        {
          name: 'title',
          type: 'text',
          required: true,
          label: 'Feature Title',
        },
        {
          name: 'description',
          type: 'textarea',
          label: 'Feature Description',
        },
      ],
    },
    {
      name: 'layout',
      type: 'blocks',
      label: 'System Introduction Content Modules',
      blocks: [
        Html5EmbedBlock,
        EditorialBlock,
        RichTextSectionBlock,
        HeroBlock,
        ScrollVideoBlock,
        CategoriesGridBlock,
        HighlightProductsBlock,
        InspirationBlock,
      ],
    },
    {
      name: 'downloads',
      type: 'array',
      label: 'Downloads & Brochures',
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
          label: 'Document Title',
        },
        {
          name: 'description',
          type: 'text',
          label: 'Short Description (Optional)',
        },
        {
          name: 'file',
          type: 'upload',
          relationTo: 'media',
          required: true,
          label: 'File (PDF / Resource)',
        },
      ],
    },
    {
      type: 'collapsible',
      label: 'Compatible Product Families & Products',
      admin: {
        initCollapsed: false,
      },
      fields: [
        {
          name: 'compatibleTitle',
          type: 'text',
          label: 'Section Title',
          admin: {
            placeholder: 'Compatible Product Families & Products',
          },
        },
        {
          name: 'compatibleSubtitle',
          type: 'text',
          label: 'Section Subtitle',
          admin: {
            placeholder: 'System Ecosystem',
          },
        },
        {
          name: 'compatibleFamilies',
          type: 'relationship',
          relationTo: 'families',
          hasMany: true,
          label: 'Compatible Product Families',
        },
        {
          name: 'compatibleProducts',
          type: 'relationship',
          relationTo: 'products',
          hasMany: true,
          label: 'Compatible Individual Products',
        },
        {
          name: 'viewAllProductsUrl',
          type: 'text',
          label: 'View All Products Button URL (Optional)',
        },
      ],
    },
  ];
}

function createLightManagementGlobal(
  slug: string,
  label: string,
  pagePath: string,
): GlobalConfig {
  return {
    slug,
    label,
    access: {
      read: () => true,
      update: ({ req }) => !!req.user,
    },
    hooks: {
      afterChange: [
        async () => {
          await revalidateFrontend([pagePath]);
        },
      ],
    },
    fields: [
      {
        type: 'tabs',
        tabs: [
          {
            name: 'international',
            label: 'International Site (megaman.cc)',
            description:
              'Primary global system introduction. HK and UK sites automatically fall back to this content if their tabs are left empty.',
            fields: createSiteFields(),
          },
          {
            name: 'hk',
            label: 'Hong Kong Site (hk.megaman.cc)',
            description:
              'Optional Hong Kong override. Leave empty to display the International Site content.',
            fields: createSiteFields(),
          },
          {
            name: 'uk',
            label: 'United Kingdom Site (uk.megaman.cc)',
            description:
              'Optional United Kingdom override. Leave empty to display the International Site content.',
            fields: createSiteFields(),
          },
        ],
      },
    ],
  };
}

export const IngeniumMatterPage = createLightManagementGlobal(
  'ingenium-matter',
  'INGENIUM® Matter Page',
  '/light-management/ingenium-matter',
);

export const InfiniteIotPage = createLightManagementGlobal(
  'infinite-iot-lighting',
  'Infinite IoT Lighting Page',
  '/light-management/infinite-iot-lighting',
);
