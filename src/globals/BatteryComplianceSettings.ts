import { GlobalConfig } from 'payload';
import { revalidateFrontend } from '../utils/revalidateFrontend';

export const BatteryComplianceSettings: GlobalConfig = {
  slug: 'battery-compliance-settings',
  label: 'Battery Compliance Settings',
  admin: {
    description:
      'Shared EU Battery Regulation (EU) 2023/1542 legal manufacturer identity and Article 74(1) waste battery management information displayed on all /batteries/[code] QR landing pages.',
  },
  access: {
    read: () => true,
    update: ({ req }) => !!req.user,
  },
  hooks: {
    afterChange: [
      async ({ req }) => {
        if (req?.context?.skipRevalidate) return;
        await revalidateFrontend(['/batteries']);
      },
    ],
  },
  fields: [
    {
      name: 'manufacturer',
      type: 'group',
      label: 'EU Manufacturer / Importer Identity (Annex VI, Part A Item 1)',
      fields: [
        {
          name: 'companyName',
          type: 'text',
          label: 'Brand / Company Name',
          defaultValue: 'MEGAMAN®',
        },
        {
          name: 'legalEntity',
          type: 'text',
          label: 'EU Legal Manufacturer / Importer Name',
          admin: {
            description: 'Legal entity placing the battery or emergency luminaire on the EU market under Article 44.',
          },
        },
        {
          name: 'euAddress',
          type: 'textarea',
          label: 'Postal Address',
        },
        {
          type: 'row',
          fields: [
            {
              name: 'website',
              type: 'text',
              label: 'Website',
              defaultValue: 'https://megaman.cc',
              admin: { width: '50%' },
            },
            {
              name: 'contactEmail',
              type: 'text',
              label: 'Compliance Contact Email',
              defaultValue: 'info@megaman.cc',
              admin: { width: '50%' },
            },
          ],
        },
      ],
    },
    {
      name: 'wasteManagement',
      type: 'group',
      label: 'Waste Battery Prevention & Management (Article 74(1)(a)–(f))',
      fields: [
        {
          name: 'wastePrevention',
          type: 'textarea',
          label: '(a) Role of End-Users in Waste Prevention',
          defaultValue:
            'End-users can help reduce battery waste by operating and storing emergency luminaires and battery packs within rated ambient temperatures, completing recommended commissioning and periodic functional tests, and replacing batteries only at end of service life or when capacity falls below rated emergency duration.',
        },
        {
          name: 'separateCollection',
          type: 'textarea',
          label: '(b) Separate Collection & Disposal Prohibition',
          defaultValue:
            'Waste batteries must NOT be disposed of as unsorted municipal waste. End-users are legally required to collect waste batteries separately from household or general commercial waste so that hazardous materials are safely controlled and valuable materials can be recycled.',
        },
        {
          name: 'collectionSchemes',
          type: 'textarea',
          label: '(c) Available Take-Back, Collection & Recycling Schemes',
          defaultValue:
            'Spent emergency lighting batteries can be returned free of charge to authorized municipal collection points, commercial WEEE/battery take-back schemes, electrical wholesalers, or designated MEGAMAN® distribution partners for environmentally sound recycling and recovery.',
        },
        {
          name: 'safetyInstructions',
          type: 'textarea',
          label: '(d) Safety Instructions for Handling & Storing Waste Batteries',
          defaultValue:
            'Before removal or disposal, disconnect the luminaire from mains power. Do not disassemble, puncture, crush, incinerate, or expose battery packs to temperatures above rated limits. Insulate exposed leads or terminals with non-conductive tape to prevent short circuits during storage and transport. Handle damaged or swollen batteries with appropriate protective equipment and store in a dry, well-ventilated area away from flammable materials.',
        },
        {
          name: 'labelsAndSymbols',
          type: 'textarea',
          label: '(e) Meaning of Labels & Symbols',
          defaultValue:
            'The crossed-out wheeled bin symbol indicates that the battery must be collected separately and not placed in unsorted municipal waste. Where present, chemical symbols (Hg, Cd, Pb) below the bin indicate the presence of regulated substances above statutory thresholds. The CE marking confirms conformity with applicable EU legislation, and the QR code provides direct access to statutory battery compliance and safety information.',
        },
        {
          name: 'environmentalImpact',
          type: 'textarea',
          label: '(f) Environmental & Human Health Impact of Battery Substances',
          defaultValue:
            'Batteries contain active chemical substances, electrolytes, and metals (such as lithium compounds, phosphates, copper, and aluminum) that can pose fire, chemical burn, or environmental contamination risks if crushed, burned, or landfilled. Proper separate collection and recycling prevent soil and water pollution and enable safe recovery of critical raw materials.',
        },
      ],
    },
    {
      name: 'additionalNotes',
      type: 'textarea',
      label: 'Additional Compliance Notes (Optional)',
    },
  ],
};
