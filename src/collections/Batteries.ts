import { CollectionConfig } from 'payload';
import { revalidateFrontend } from '../utils/revalidateFrontend';

export const Batteries: CollectionConfig = {
  slug: 'batteries',
  admin: {
    useAsTitle: 'batteryModelNo',
    defaultColumns: ['batteryModelNo', 'modelName', 'batteryCategory', 'chemistry', 'nominalVoltage', 'capacityAh', 'status', 'updatedAt'],
    description:
      'Manage battery models for Regulation (EU) 2023/1542 QR code landing pages at https://megaman.cc/batteries/[code].',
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
        const cleanModelNo =
          typeof data.batteryModelNo === 'string' ? data.batteryModelNo.trim().replace(/\s+/g, '') : '';
        const cleanCode =
          typeof data.code === 'string' ? data.code.trim().replace(/\s+/g, '') : '';

        if (cleanModelNo) {
          data.batteryModelNo = cleanModelNo;
          data.code = cleanModelNo;
        } else if (cleanCode) {
          data.code = cleanCode;
          data.batteryModelNo = cleanCode;
        }
        return data;
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (req?.context?.skipRevalidate) return doc;
        const paths = ['/batteries'];
        if (doc?.code) paths.push(`/batteries/${doc.code}`);
        await revalidateFrontend(paths);
        return doc;
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        if (req?.context?.skipRevalidate) return doc;
        const paths = ['/batteries'];
        if (doc?.code) paths.push(`/batteries/${doc.code}`);
        await revalidateFrontend(paths);
        return doc;
      },
    ],
  },
  fields: [
    {
      name: 'code',
      type: 'text',
      unique: true,
      index: true,
      label: 'Battery Code (URL Slug)',
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Auto-synced from Battery Model No. Used in https://megaman.cc/batteries/[code] (e.g. LA11158).',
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
      name: 'documentsOnly',
      type: 'checkbox',
      defaultValue: false,
      label: 'Documents Only Mode (Hide All Other Content)',
      admin: {
        position: 'sidebar',
        description:
          'When checked, the frontend page hides all specifications, waste management info, and compatible luminaires, displaying only available documents for download.',
      },
    },
    {
      name: 'qrCodePanel',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: {
          Field: '/components/BatteryQrDownload#BatteryQrDownload',
        },
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'General Information (Annex VI, Part A)',
          fields: [
            {
              name: 'batteryModelNo',
              type: 'text',
              required: true,
              unique: true,
              index: true,
              label: 'Battery Model No.',
              admin: {
                description:
                  'Compulsory. Also used as the Battery Code / URL slug (e.g. LA11158 -> https://megaman.cc/batteries/LA11158).',
              },
            },
            {
              name: 'additionalDocuments',
              type: 'array',
              label: 'Additional PDF Documents',
              admin: {
                description: 'Upload additional PDF files. The Document Name will be shown as the download hyperlink text.',
              },
              fields: [
                {
                  name: 'documentName',
                  type: 'text',
                  required: true,
                  label: 'Document Name',
                  admin: {
                    description: 'Displayed as the hyperlink text for downloading the PDF.',
                  },
                },
                {
                  name: 'file',
                  type: 'upload',
                  relationTo: 'media',
                  required: true,
                  label: 'PDF File',
                },
              ],
            },
            {
              name: 'modelName',
              type: 'text',
              label: 'Battery Model Name (Optional)',
              admin: {
                description: 'e.g. LiFePO4 4IFpR27/71-2 12.8V 8.0Ah 102.4Wh',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'iecDesignation',
                  type: 'text',
                  label: 'IEC / Cell Designation',
                  admin: {
                    width: '50%',
                    description: 'e.g. IFpR27/71[2P4S]M/0+60/80',
                  },
                },
                {
                  name: 'batteryCategory',
                  type: 'select',
                  required: true,
                  defaultValue: 'industrial_under_2kwh',
                  label: 'Battery Category (Annex VI, Part A Item 2)',
                  options: [
                    { label: 'Portable Battery', value: 'portable' },
                    { label: 'Industrial Battery (≤ 2 kWh)', value: 'industrial_under_2kwh' },
                    { label: 'LMT Battery', value: 'lmt' },
                    { label: 'SLI Battery', value: 'sli' },
                  ],
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'image',
              type: 'upload',
              relationTo: 'media',
              label: 'Battery Pack Image (Optional)',
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'nominalVoltage',
                  type: 'text',
                  label: 'Nominal Voltage (V)',
                  admin: { width: '33.33%', description: 'e.g. 12.8 V' },
                },
                {
                  name: 'capacityAh',
                  type: 'text',
                  label: 'Rated Capacity (Ah / mAh)',
                  admin: { width: '33.33%', description: 'e.g. 8.0 Ah' },
                },
                {
                  name: 'nominalEnergyWh',
                  type: 'text',
                  label: 'Nominal Energy (Wh)',
                  admin: { width: '33.33%', description: 'e.g. 102.4 Wh' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'chemistry',
                  type: 'text',
                  label: 'Battery Chemistry (Optional)',
                  admin: { width: '50%', description: 'e.g. LiFePO4 (Lithium Iron Phosphate)' },
                },
                {
                  name: 'weight',
                  type: 'text',
                  label: 'Weight (Annex VI, Part A Item 5)',
                  admin: { width: '50%', description: 'e.g. 760 g' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'placeOfManufacture',
                  type: 'text',
                  label: 'Place of Manufacture (Item 3)',
                  defaultValue: 'China',
                  admin: { width: '50%' },
                },
                {
                  name: 'dateOfManufacture',
                  type: 'text',
                  label: 'Date of Manufacture (Item 4)',
                  defaultValue: 'See MM/YYYY date printed on battery pack',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'hazardousSubstances',
              type: 'textarea',
              label: 'Hazardous Substances Present (Item 8)',
              defaultValue: 'None above EU regulatory thresholds (sealed lithium-ion / LiFePO4 cells).',
              admin: {
                description: 'Hazardous substances present in the battery other than mercury, cadmium, or lead.',
              },
            },
            {
              name: 'extinguishingAgent',
              type: 'text',
              label: 'Usable Extinguishing Agent (Item 9)',
              defaultValue: 'Dry powder (Class D / ABC), CO₂, or water mist',
            },
            {
              name: 'criticalRawMaterials',
              type: 'textarea',
              label: 'Critical Raw Materials > 0.1% w/w (Item 10)',
              admin: {
                description: 'e.g. Lithium, Natural Graphite, Copper, Phosphorus, Aluminum',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'maxCaseTemp',
                  type: 'text',
                  label: 'Max. Case Temp (tc)',
                  admin: { width: '50%', description: 'e.g. 60°C' },
                },
                {
                  name: 'dimensions',
                  type: 'text',
                  label: 'Dimensions (mm)',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'wiringSpec',
              type: 'text',
              label: 'Wiring / Terminal Specification',
              admin: {
                description: 'e.g. +Red Wire, Temp. Detection White Wire, -Black Wire',
              },
            },
            {
              name: 'safetyWarnings',
              type: 'textarea',
              label: 'Safety Warnings',
              defaultValue: 'Do not disassemble, puncture, crush, heat, or burn.',
            },
            {
              name: 'manufacturerOverride',
              type: 'group',
              label: 'Manufacturer / Importer Override (Optional — uses Battery Compliance Settings by default)',
              fields: [
                {
                  name: 'legalEntity',
                  type: 'text',
                  label: 'EU Legal Manufacturer / Importer Name',
                },
                {
                  name: 'euAddress',
                  type: 'textarea',
                  label: 'Postal Address',
                },
                {
                  name: 'contactEmail',
                  type: 'text',
                  label: 'Contact Email',
                },
              ],
            },
          ],
        },
        {
          label: 'Compliance Documents',
          fields: [
            {
              name: 'euDeclarationOfConformity',
              type: 'upload',
              relationTo: 'media',
              label: 'EU Declaration of Conformity (PDF — Article 18)',
            },
            {
              name: 'euDocIssueDate',
              type: 'text',
              label: 'EU DoC Issue / Revision Date',
              admin: { description: 'e.g. 2027-01-15' },
            },
            {
              name: 'dueDiligenceReport',
              type: 'upload',
              relationTo: 'media',
              label: 'Due Diligence Report (PDF — Article 52(3), optional)',
            },
            {
              name: 'safetyDataSheet',
              type: 'upload',
              relationTo: 'media',
              label: 'Safety Data Sheet / SDS (PDF, optional)',
            },
            {
              name: 'transportReport',
              type: 'upload',
              relationTo: 'media',
              label: 'Internal: Cargo Transport Condition Identification Report (PDF)',
              admin: {
                description: 'Internal record only — not displayed publicly on the QR landing page.',
              },
            },
            {
              name: 'transportReportExpiry',
              type: 'text',
              label: 'Internal: Transport Report Expiry Date',
              admin: { description: 'e.g. 2027-12-31' },
            },
          ],
        },
        {
          label: 'Compatible Luminaires & Notes',
          fields: [
            {
              name: 'compatibleFamilies',
              type: 'relationship',
              relationTo: 'families',
              hasMany: true,
              label: 'Compatible Luminaire Families',
            },
            {
              name: 'compatibleProducts',
              type: 'relationship',
              relationTo: 'products',
              hasMany: true,
              label: 'Compatible Luminaire Products / SKUs',
            },
            {
              name: 'internalNotes',
              type: 'textarea',
              label: 'Internal Notes',
              admin: {
                description: 'Internal notes only — not shown publicly.',
              },
            },
          ],
        },
      ],
    },
  ],
};
