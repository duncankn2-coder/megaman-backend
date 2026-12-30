import { CollectionConfig } from 'payload';
import { createRevalidateHooks } from '../utils/revalidateFrontend';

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

export const Skus: CollectionConfig = {
  slug: 'skus',
  admin: {
    useAsTitle: 'name',
    listSearchableFields: [
      'name',
      'modelNumber',
      'colour',
      'specialFeatures',
      'wattage',
      'lampBase',
      'colourTemperature',
      'voltage',
      'connector',
      'ip',
      'eanBarcode',
      'innerBoxItf',
      'outerBoxItf',
      'packingMethod',
      'remark',
    ],
  },
  access: {
    read: () => true, // Allow anyone to read SKUs
    create: ({ req }) => !!req.user, // Only authenticated users can create
    update: ({ req }) => !!req.user, // Only authenticated users can update
    delete: ({ req }) => !!req.user, // Only authenticated users can delete
  },
  hooks: {
    ...createRevalidateHooks(() => ['/families/[id]', '/products']),
    beforeChange: [
      ({ data }) => {
        if (data) {
          if (data.lightSpectrumGraphs !== undefined) data.lightSpectrumGraph = null;
          if (data.photometryIesFiles !== undefined) data.photometryIes = null;
          if (data.photometricPolarDiagrams !== undefined) data.photometricPolarDiagram = null;
          if (data.beamAngleDiagrams !== undefined) data.beamAngleDiagram = null;
        }
        return data;
      },
    ],
    afterRead: [
      ({ doc }) => {
        mergeLegacySingleIntoPlural(doc, 'lightSpectrumGraph', 'lightSpectrumGraphs');
        mergeLegacySingleIntoPlural(doc, 'photometryIes', 'photometryIesFiles');
        mergeLegacySingleIntoPlural(doc, 'photometricPolarDiagram', 'photometricPolarDiagrams');
        mergeLegacySingleIntoPlural(doc, 'beamAngleDiagram', 'beamAngleDiagrams');
        return doc;
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      label: 'MM Code (SKU)', // e.g. MM12717
      unique: true,
    },
    {
      name: 'product',
      type: 'relationship',
      relationTo: 'products',
      required: true,
      index: true,
      label: 'Base Product',
    },
    {
      name: 'modelNumber',
      type: 'text',
      index: true,
      label: 'Model No (e.g. FPL71900v1-ex/ta+LD247038-C0900)',
    },
    {
      name: 'colour',
      type: 'text',
      label: 'Luminaire Colour',
    },
    {
      name: 'specialFeatures',
      type: 'text',
      label: 'Special Features',
    },
    {
      name: 'wattage',
      type: 'text',
      label: 'Wattage',
    },
    {
      name: 'lampBase',
      type: 'text',
      label: 'Lamp Base',
    },
    {
      name: 'colourTemperature',
      type: 'text',
      label: 'Colour Temp',
    },
    {
      name: 'voltage',
      type: 'text',
    },
    {
      name: 'connector',
      type: 'text',
      label: 'Connector / Terminal Block',
    },
    {
      name: 'ip',
      type: 'text',
      label: 'IP Rating',
    },
    {
      name: 'eanBarcode',
      type: 'text',
      label: 'EAN13 Barcode',
    },
    {
      name: 'innerBoxItf',
      type: 'text',
      label: 'Inner Box ITF14',
    },
    {
      name: 'outerBoxItf',
      type: 'text',
      label: 'Outer Box ITF14',
    },
    {
      name: 'packingMethod',
      type: 'text',
      label: 'Packing Method',
    },
    {
      name: 'remark',
      type: 'textarea',
    },
    {
      name: 'images',
      type: 'upload',
      relationTo: 'media',
      required: false,
      label: 'Product Shot (SKU Image)',
      admin: {
        description: 'Optional SKU-level product shot (e.g. for different lamp bases sharing a model number). If empty, falls back to the product model image and then the first family photo.',
      },
    },
    {
      name: 'userManual',
      type: 'upload',
      relationTo: 'media',
      label: 'User Manual / Installation Manual (PDF)',
      admin: {
        description: 'Optional SKU-level user manual override. If empty, falls back to product and family default user manuals.',
      },
    },
    {
      name: 'photometryLdt',
      type: 'upload',
      relationTo: 'media',
      label: 'LDT Photometrics File',
    },
    {
      name: 'photometryIes',
      type: 'upload',
      relationTo: 'media',
      label: 'IES Photometrics File',
      admin: {
        hidden: true,
      },
    },
    {
      name: 'photometryIesFiles',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      label: 'IES Photometrics Files (Multiple)',
      admin: {
        description: 'Optional SKU-level multiple IES photometric files override (e.g. for different CCTs or beam angles).',
      },
    },
    {
      name: 'lightSpectrumGraph',
      type: 'upload',
      relationTo: 'media',
      label: 'Light Spectrum Graph Image',
      admin: {
        hidden: true,
      },
    },
    {
      name: 'lightSpectrumGraphs',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      label: 'Light Spectrum Graphs (Multi-CCT)',
      admin: {
        description: 'Optional SKU-level spectrum graphs override (e.g. for Multi-CCT SKUs).',
      },
    },
    {
      name: 'lineDrawing',
      type: 'upload',
      relationTo: 'media',
      label: 'Line Drawing / Dimensional Drawing Image',
    },
    {
      name: 'photometricPolarDiagram',
      type: 'upload',
      relationTo: 'media',
      label: 'Photometric Polar Diagram Image',
      admin: {
        hidden: true,
      },
    },
    {
      name: 'photometricPolarDiagrams',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      label: 'Photometric Polar Diagrams (Multiple)',
      admin: {
        description: 'Optional SKU-level multiple photometric polar diagram images override.',
      },
    },
    {
      name: 'beamAngleDiagram',
      type: 'upload',
      relationTo: 'media',
      label: 'Beam Angle Diagram Image',
      admin: {
        hidden: true,
      },
    },
    {
      name: 'beamAngleDiagrams',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      label: 'Beam Angle Diagrams (Multiple)',
      admin: {
        description: 'Optional SKU-level multiple beam angle diagram images override.',
      },
    },
    {
      name: 'specifications',
      type: 'json',
      label: 'SKU Specifications',
    },
    {
      name: 'productQrCode',
      type: 'ui',
      admin: {
        position: 'sidebar',
        components: {
          Field: '/components/ProductQrDownload#ProductQrDownload',
        },
      },
    },
  ],
};
