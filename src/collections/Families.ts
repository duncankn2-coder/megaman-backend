import { CollectionConfig } from 'payload'
import { revalidateFrontend } from '../utils/revalidateFrontend'
import { EditorialBlock, HighlightProductsBlock, InspirationBlock, ScrollVideoBlock } from '../blocks/layoutBlocks'
import {
  DATASHEET_PARAMETER_OPTIONS,
  DatasheetTableBlock,
  DatasheetCustomContentBlock,
  DatasheetTextBlock,
  DatasheetDrawingBlock,
  DatasheetPhotometryBlock,
  DatasheetFeaturesBlock,
  DatasheetSymbolsBlock,
  DatasheetPageBreakBlock,
} from '../blocks/datasheetBlocks'

export { DATASHEET_PARAMETER_OPTIONS };

const mergeLegacySingleIntoPlural = (doc: any, singleKey: string, pluralKey: string) => {
  const single = doc?.[singleKey];
  if (!single) return;
  const getId = (v: any) => (typeof v === 'object' && v !== null ? String(v.id ?? v._id ?? '') : String(v ?? ''));
  const singleId = getId(single);
  if (!singleId) return;
  const existing = Array.isArray(doc[pluralKey]) ? doc[pluralKey] : [];
  if (!existing.some((item: any) => getId(item) === singleId)) {
    doc[pluralKey] = [single, ...existing];
  }
};

export const Families: CollectionConfig = {
  slug: 'families',
  admin: {
    useAsTitle: 'name', // Displays family name in admin UI
    defaultColumns: ['name', 'slug', 'priority', 'categories', 'updatedAt'],
  },
  defaultSort: '-priority',
  access: {
    read: () => true, // Allow anyone to read products
    create: ({ req }) => !!req.user, // Only authenticated users can create
    update: ({ req }) => !!req.user, // Only authenticated users can update
    delete: ({ req }) => !!req.user, // Only authenticated users can delete
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && data.name) {
          data.slug = data.name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)+/g, '');
        }
        return data;
      },
    ],
    beforeChange: [
      ({ data }) => {
        if (data && data.lightSpectrumGraphs !== undefined) data.lightSpectrumGraph = null;
        if (data && data.photometryIesFiles !== undefined) data.photometryIes = null;
        return data;
      },
    ],
    afterRead: [
      ({ doc }) => {
        mergeLegacySingleIntoPlural(doc, 'lightSpectrumGraph', 'lightSpectrumGraphs');
        mergeLegacySingleIntoPlural(doc, 'photometryIes', 'photometryIesFiles');
        return doc;
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (req?.context?.skipRevalidate) return doc;
        const paths = ['/', '/products', '/families/[id]'];
        if (doc?.slug) paths.push(`/families/${doc.slug}`);
        if (doc?.id) paths.push(`/families/${doc.id}`);
        await revalidateFrontend(paths);
        return doc;
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        if (req?.context?.skipRevalidate) return doc;
        const paths = ['/', '/products', '/families/[id]'];
        if (doc?.slug) paths.push(`/families/${doc.slug}`);
        if (doc?.id) paths.push(`/families/${doc.id}`);
        await revalidateFrontend(paths);
        return doc;
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'URL-friendly identifier (e.g. "fonda-xchange"). Auto-generated from name if left blank.',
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
        description: 'Display priority on the catalog page. Higher numbers appear first (e.g. 100 before 10). Default is 0.',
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
        description: 'Select which site(s) this family should be displayed on.',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      admin: {
        description: 'Supports Markdown hyperlinks, e.g. [Learn more](/light-management/ingenium-matter) or [Website](https://example.com).',
      },
    },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      required: true,
      index: true,
    },
    {
      name: 'media',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      required: true,
    },
    {
      name: 'products',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
    },
    {
      name: 'accessoryProducts',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      label: 'Accessories / Optional Parts',
      admin: {
        description: 'Select existing accessory products directly (just like Products above). Selected items are displayed in the Accessories table below Technical Configurations on the website.',
      },
    },
    {
      name: 'accessories',
      type: 'array',
      label: 'Manual Accessories / Optional Parts',
      labels: {
        singular: 'Accessory',
        plural: 'Accessories',
      },
      admin: {
        description: 'Optionally add custom accessories manually if they are not in Products, or override display details.',
        initCollapsed: true,
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'modelNumber',
              type: 'text',
              label: 'Model No.',
              admin: {
                width: '30%',
                placeholder: 'e.g. LA10217, LA6043',
              },
            },
            {
              name: 'mmCode',
              type: 'text',
              label: 'MM Code / Order Code',
              admin: {
                width: '30%',
                placeholder: 'e.g. MM10555, 710555',
              },
            },
            {
              name: 'colour',
              type: 'text',
              label: 'Colour / Finish',
              admin: {
                width: '40%',
                placeholder: 'e.g. White, Black, Silver',
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'name',
              type: 'text',
              label: 'Title / Item Name',
              admin: {
                width: '50%',
                placeholder: 'e.g. Battery for Emergency Module, Microwave Sensor',
              },
            },
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
              label: 'Accessory Image (Optional)',
              admin: {
                width: '50%',
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'product',
              type: 'relationship',
              relationTo: 'products',
              hasMany: false,
              label: 'Linked Product (Optional)',
              admin: {
                width: '50%',
                description: 'Optionally link an existing product model in the database.',
              },
            },
            {
              name: 'description',
              type: 'textarea',
              label: 'Detailed Description / Notes (Optional)',
              admin: {
                width: '50%',
              },
            },
          ],
        },
      ],
    },
    {
      name: 'features',
      type: 'array',
      label: 'Key Features',
      fields: [
        {
          name: 'feature',
          type: 'text',
          required: true,
          label: 'Feature Description',
        }
      ]
    },
    {
      name: 'applications',
      type: 'array',
      label: 'Applications',
      fields: [
        {
          name: 'application',
          type: 'text',
          required: true,
          label: 'Application Item',
        }
      ]
    },
    {
      name: 'symbols',
      type: 'relationship',
      relationTo: 'symbols',
      hasMany: true,
      label: 'Symbols / Certifications',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'userManual',
          type: 'upload',
          relationTo: 'media',
          label: 'Default User Manual / Installation Manual (PDF)',
          admin: {
            width: '50%',
            description: 'Default user manual or installation guide for this product family. Automatically used across all product models if a product does not have its own manual attached.',
          },
        },
        {
          name: 'dismantleInstructionPdf',
          type: 'upload',
          relationTo: 'media',
          label: 'Dismantle Instruction PDF ([family_name]_di.pdf)',
          admin: {
            width: '50%',
            description: 'Uploaded PDF for Market Surveillance Dismantle Instruction. Automatically merged into Technical Document - Light Source and Technical Document - Control Gear for all products in this family.',
          },
        },
      ],
    },
    {
      name: 'lineDrawing',
      type: 'upload',
      relationTo: 'media',
      label: 'Default Line Drawing / CAD Image',
      admin: {
        description: 'Default dimensional line drawing image for this family. Automatically used in the product drawer if not individually specified on a product model.',
      },
    },
    {
      name: 'lightSpectrumGraph',
      type: 'upload',
      relationTo: 'media',
      label: 'Default Spectrum Image / Light Spectrum Graph',
      admin: {
        hidden: true,
        description: 'Default visible light spectrum (SPD) image for this family. Automatically used in the product drawer if not individually specified on a product model.',
      },
    },
    {
      name: 'lightSpectrumGraphs',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      label: 'Default Light Spectrum Graphs (Multi-CCT)',
      admin: {
        description: 'Upload or select multiple visible light spectrum (SPD) graphs for Multi-CCT / switchable color temperature luminaires (e.g. 3000K, 4000K, 6500K). Automatically displayed in the product drawer.',
      },
    },
    {
      name: 'photometryLdt',
      type: 'upload',
      relationTo: 'media',
      label: 'DIALux LDT Photometrics File (.ZIP)',
      admin: {
        description: 'Upload DIALux LDT photometric files packaged in a .ZIP archive for customer download. Automatically used in product downloads if not individually specified on a product model.',
      },
    },
    {
      name: 'photometryIes',
      type: 'upload',
      relationTo: 'media',
      label: 'IES Photometrics File (.ZIP)',
      admin: {
        hidden: true,
        description: 'Upload IES photometric calculation files packaged in a .ZIP archive for customer download. Automatically used in product downloads if not individually specified on a product model.',
      },
    },
    {
      name: 'photometryIesFiles',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      label: 'Default IES Photometrics Files (Multiple)',
      admin: {
        description: 'Upload or select multiple default IES photometric files for this family.',
      },
    },
    {
      name: 'photometricPolarDiagrams',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      label: 'Default Photometric Polar Diagrams (Multiple)',
      admin: {
        description: 'Upload or select multiple default photometric polar diagram images for this family.',
      },
    },
    {
      name: 'beamAngleDiagrams',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      label: 'Default Beam Angle Diagrams (Multiple)',
      admin: {
        description: 'Upload or select multiple default beam angle diagram images for this family.',
      },
    },
    {
      name: 'selectedParameters',
      type: 'select',
      label: 'Visible Parameters (Filters & Columns)',
      hasMany: true,
      admin: {
        description: 'Select which parameters/specifications are active for this family. This controls both the visible dropdown filters and the Technical Configuration spreadsheet columns.',
      },
      options: DATASHEET_PARAMETER_OPTIONS,
      defaultValue: ['mmCode', 'modelNo', 'colour', 'wattage', 'luminousFlux', 'colourTemperature', 'cri', 'efficacy', 'ip', 'connector', 'symbols'],
    },
    {
      name: 'layout',
      type: 'blocks',
      label: 'Page Layout Sections (Rendered above Technical Configurations)',
      blocks: [
        EditorialBlock,
        HighlightProductsBlock,
        InspirationBlock,
        ScrollVideoBlock,
      ],
    },
    {
      name: 'datasheet',
      type: 'group',
      label: 'Family Datasheet Layout & Contents',
      admin: {
        description: 'Configure multi-page family datasheet layouts, tables, parameters, and content for this family.',
      },
      fields: [
        {
          name: 'enabled',
          type: 'checkbox',
          label: 'Enable Family Datasheet',
          defaultValue: false,
          admin: {
            description: 'Enable or disable the Family Datasheet button on the family page.',
          },
        },
        {
          name: 'mode',
          type: 'radio',
          label: 'Family Datasheet Mode',
          defaultValue: 'editor',
          options: [
            { label: 'Edit Family Datasheet (Custom Layout Builder)', value: 'editor' },
            { label: 'Upload Family Datasheet Directly (PDF)', value: 'upload' },
          ],
          admin: {
            layout: 'horizontal',
            description: 'Choose whether to build the family datasheet using the editor below or upload a ready-made PDF directly.',
          },
        },
        {
          name: 'uploadedPdf',
          type: 'upload',
          relationTo: 'media',
          label: 'Upload Family Datasheet (PDF)',
          admin: {
            condition: (_, siblingData) => siblingData?.mode === 'upload',
            description: 'Upload a PDF file for visitors to download directly from the Family Datasheet button.',
          },
        },
        {
          type: 'row',
          admin: {
            condition: (_, siblingData) => siblingData?.mode !== 'upload',
          },
          fields: [
            {
              name: 'title',
              type: 'text',
              label: 'Datasheet Title Override',
              admin: {
                width: '50%',
                description: 'Leave blank to use Family Name by default.',
              },
            },
            {
              name: 'subtitle',
              type: 'text',
              label: 'Datasheet Subtitle / Tagline',
              admin: {
                width: '50%',
                description: 'Optional series tagline (e.g. "Compact Integrated LED Downlights with High IP Protection")',
              },
            },
          ],
        },
        {
          name: 'headerImage',
          type: 'upload',
          relationTo: 'media',
          label: 'Datasheet Hero / Header Image (Optional)',
          admin: {
            condition: (_, siblingData) => siblingData?.mode !== 'upload',
            description: 'Main product / application image displayed on the cover or header of the datasheet.',
          },
        },
        {
          name: 'sections',
          type: 'blocks',
          label: 'Datasheet Sections (Tables & Content Blocks)',
          labels: {
            singular: 'Section',
            plural: 'Sections',
          },
          admin: {
            condition: (_, siblingData) => siblingData?.mode !== 'upload',
            description: 'Add specification tables, custom Word editor content, drawings, photometrics, or page breaks freely in any order. Drag to reorder sections.',
            initCollapsed: false,
          },
          blocks: [
            DatasheetTableBlock,
            DatasheetCustomContentBlock,
            DatasheetDrawingBlock,
            DatasheetPhotometryBlock,
            DatasheetFeaturesBlock,
            DatasheetSymbolsBlock,
            DatasheetTextBlock,
            DatasheetPageBreakBlock,
          ],
        },
        {
          name: 'pages',
          type: 'array',
          label: 'Legacy Multi-Page Layout (Optional Fallback)',
          labels: {
            singular: 'Page',
            plural: 'Pages',
          },
          admin: {
            condition: (_, siblingData) => siblingData?.mode !== 'upload',
            description: 'Older multi-page layout. The unified "Datasheet Sections" field above is recommended.',
            initCollapsed: true,
          },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'pageNumber',
                  type: 'number',
                  label: 'Page Number',
                  admin: { width: '25%' },
                },
                {
                  name: 'sectionOrder',
                  type: 'select',
                  label: 'Section Display Order / Priority',
                  defaultValue: 'tablesFirst',
                  admin: {
                    width: '75%',
                    description: 'Choose whether Specification Tables or Custom Word Editor content appears first on this page.',
                  },
                  options: [
                    {
                      label: 'Specification Tables First, Custom Word Editor Content Below (Default)',
                      value: 'tablesFirst',
                    },
                    {
                      label: 'Custom Word Editor Content First, Specification Tables Below',
                      value: 'customContentFirst',
                    },
                    {
                      label: 'Sort by Priority Numbers (Lowest number appears first)',
                      value: 'byPriority',
                    },
                  ],
                },
              ],
            },
            {
              name: 'tables',
              type: 'array',
              label: 'Specification Tables',
              labels: {
                singular: 'Table',
                plural: 'Tables',
              },
              admin: {
                description: 'Add technical tables to this page, set their names, and select which parameters are displayed.',
                initCollapsed: false,
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'tableType',
                      type: 'select',
                      label: 'Table Type',
                      defaultValue: 'horizontal',
                      required: true,
                      admin: {
                        width: '50%',
                        description: 'Horizontal (top header matrix) or Vertical (1st column header).',
                      },
                      options: [
                        {
                          label: 'Horizontal Table (Parameter headers in 1st row, multiple models)',
                          value: 'horizontal',
                        },
                        {
                          label: 'Vertical Table (Parameter headers in 1st column, single value column)',
                          value: 'vertical',
                        },
                      ],
                    },
                    {
                      name: 'displayPriority',
                      type: 'number',
                      label: 'Table Priority / Order (Optional)',
                      admin: {
                        width: '50%',
                        placeholder: 'e.g. 10, 20...',
                        description: 'Lower number appears first relative to other sections.',
                      },
                    },
                  ],
                },
                {
                  name: 'tableName',
                  type: 'text',
                  required: true,
                  label: 'Table Name / Title',
                  admin: {
                    description: 'e.g. "Standard Luminaires", "Technical & Electrical Specifications", "General Characteristics"',
                  },
                },
                {
                  name: 'tableDescription',
                  type: 'textarea',
                  label: 'Table Subtitle / Note',
                  admin: {
                    description: 'Optional note displayed below the table title (e.g. "Operating at 220-240V, 50/60Hz, Ra80")',
                  },
                },
                {
                  name: 'selectedParameters',
                  type: 'select',
                  hasMany: true,
                  label: 'Selected Parameters',
                  admin: {
                    description: 'Select parameters to display. For horizontal tables, these are the column headers. For vertical tables, these are the row headers in the first column.',
                  },
                  defaultValue: [
                    'mmCode',
                    'modelNo',
                    'colour',
                    'wattage',
                    'luminousFlux',
                    'colourTemperature',
                    'cri',
                    'efficacy',
                    'ip',
                    'controlGear',
                    'symbols',
                  ],
                  options: DATASHEET_PARAMETER_OPTIONS,
                },
                {
                  name: 'customRows',
                  type: 'array',
                  label: 'Custom Parameter Rows',
                  labels: {
                    singular: 'Custom Row',
                    plural: 'Custom Rows',
                  },
                  admin: {
                    condition: (data, siblingData) => siblingData?.tableType === 'vertical',
                    description: 'Optional custom parameter-value rows for vertical tables (Parameter header in 1st column, Value in 2nd column).',
                  },
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'parameter',
                          type: 'text',
                          required: true,
                          label: 'Parameter Header (1st Column)',
                          admin: { width: '50%' },
                        },
                        {
                          name: 'value',
                          type: 'text',
                          required: true,
                          label: 'Value (2nd Column)',
                          admin: { width: '50%' },
                        },
                      ],
                    },
                  ],
                },
                {
                  name: 'tableFootnote',
                  type: 'text',
                  label: 'Table Footnote / Legend',
                  admin: {
                    description: 'Optional footnote at the bottom of the table (e.g. "*Tolerance +/- 10% on luminous flux")',
                  },
                },
              ],
            },
            {
              name: 'pageContents',
              type: 'blocks',
              label: 'Additional Page Content Sections (Optional)',
              admin: {
                description: 'Add optional diagrams, drawings, feature highlights, or notes to this datasheet page.',
              },
              blocks: [
                DatasheetCustomContentBlock,
                DatasheetTextBlock,
                DatasheetDrawingBlock,
                DatasheetPhotometryBlock,
                DatasheetFeaturesBlock,
                DatasheetSymbolsBlock,
              ],
            },
          ],
        },
        {
          name: 'notes',
          type: 'textarea',
          label: 'General Datasheet Footnote / Disclaimer',
          admin: {
            description: 'General footer note or disclaimer displayed at the end of the datasheet document.',
          },
        },
      ],
    },
  ],
}

