import { getMongoClient } from './mongoClient';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getModelPrefix(model: string): string {
  if (!model) return '';
  const base = model.replace(/v\d+/gi, '');
  const match = base.match(/^[a-zA-Z0-9]+/);
  return match ? match[0] : base.substring(0, 6);
}

function cleanModel(model: string): string {
  if (!model) return '';
  return model
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[-_]/g, '')
    .replace(/\//g, '')
    .replace(/dl/g, '')
    .replace(/ds/g, '')
    .replace(/sc/g, '');
}

export async function fetchSpecifications(modelNumber: string, mmCode?: string) {
  const client = await getMongoClient();
  try {
    const db = client.db('general_data');

    // 1. Try to find by MM Code first if provided
    if (mmCode) {
      const cleanMm = mmCode.trim().toUpperCase();
      // Search in light_source by mm_code (regex lookup, e.g. matching MM11760 in 711760/MM11760)
      const lightSourceCollection = db.collection('light_source');
      let specDoc = await lightSourceCollection.findOne({
        mm_code: { $regex: new RegExp(escapeRegex(cleanMm), 'i') }
      });
      if (specDoc) {
        const { _id, __v, ...specs } = specDoc;
        if (specDoc.category1 !== undefined) {
          specs.categories = specDoc.category1;
        }
        return specs;
      }

      // Search in luminaire by Art_Nr or customer_model_no_new
      const luminaireCollection = db.collection('luminaire');
      specDoc = await luminaireCollection.findOne({
        $or: [
          { Art_Nr: cleanMm },
          { customer_model_no_new: cleanMm }
        ]
      });
      if (specDoc) {
        const { _id, __v, ...specs } = specDoc;
        if (specDoc.product_type !== undefined) {
          specs.categories = specDoc.product_type;
        }
        return specs;
      }

      // Search in driver by mm_code or customer_model_no_new
      const driverCollection = db.collection('driver');
      specDoc = await driverCollection.findOne({
        $or: [
          { mm_code: { $regex: new RegExp(escapeRegex(cleanMm), 'i') } },
          { customer_model_no_new: cleanMm }
        ]
      });
      if (specDoc) {
        const { _id, __v, ...specs } = specDoc;
        if (specDoc.product_type !== undefined) {
          specs.categories = specDoc.product_type;
        }
        return specs;
      }
    }

    // 2. Try exact match on customer_model_no_new in luminaire collection
    const luminaireCollection = db.collection('luminaire');
    let specDoc = await luminaireCollection.findOne({ customer_model_no_new: modelNumber });

    // 3. Fallback: Try exact match in light_source collection
    if (!specDoc) {
      const lightSourceCollection = db.collection('light_source');
      specDoc = await lightSourceCollection.findOne({ new_erp_model_no: modelNumber });

      if (!specDoc) {
        specDoc = await lightSourceCollection.findOne({ yk_model_no: modelNumber });
      }
    }

    // 3b. Fallback: Try exact match in driver collection
    if (!specDoc) {
      const driverCollection = db.collection('driver');
      specDoc = await driverCollection.findOne({ customer_model_no_new: modelNumber });
      if (!specDoc) {
        specDoc = await driverCollection.findOne({ yk_model_no: modelNumber });
      }
    }

    // 4. Fuzzy database-level fallback (using prefix + cleanModel matching)
      // Note: Do not fuzzy match XCD products as versions (v00, v01) must remain distinct and have no MM code match
      if (!specDoc && !modelNumber.toLowerCase().startsWith('xcd')) {
        const prefix = getModelPrefix(modelNumber);
        if (prefix) {
          const cleanTarget = cleanModel(modelNumber);

          // Search luminaire candidates
          const safePrefix = escapeRegex(prefix);
          const lumCandidates = await luminaireCollection.find({
            customer_model_no_new: { $regex: new RegExp('^' + safePrefix, 'i') }
          }).limit(500).toArray();

          specDoc = lumCandidates.find(c => cleanModel(c.customer_model_no_new) === cleanTarget) || null;

          // Search light_source candidates if still not found
          if (!specDoc) {
            const lightSourceCollection = db.collection('light_source');
            const lsCandidates = await lightSourceCollection.find({
              $or: [
                { new_erp_model_no: { $regex: new RegExp('^' + safePrefix, 'i') } },
                { yk_model_no: { $regex: new RegExp('^' + safePrefix, 'i') } }
              ]
            }).limit(500).toArray();

            specDoc = lsCandidates.find(c =>
              cleanModel(c.new_erp_model_no) === cleanTarget ||
              cleanModel(c.yk_model_no) === cleanTarget
            ) || null;
          }

          // Search driver candidates if still not found
          if (!specDoc) {
            const driverCollection = db.collection('driver');
            const driverCandidates = await driverCollection.find({
              $or: [
                { customer_model_no_new: { $regex: new RegExp('^' + safePrefix, 'i') } },
                { yk_model_no: { $regex: new RegExp('^' + safePrefix, 'i') } }
              ]
            }).limit(500).toArray();

            specDoc = driverCandidates.find(c =>
              cleanModel(c.customer_model_no_new) === cleanTarget ||
              cleanModel(c.yk_model_no) === cleanTarget
            ) || null;
          }
        }
      }

      if (!specDoc) {
        console.warn(`No specifications found in database for: ${modelNumber} (mmCode: ${mmCode})`);
        return null;
      }

      // Extract all specifications, removing MongoDB internal fields
      const { _id, __v, ...specs } = specDoc;

      // Map product_type or Category/Subcategory to categories for backward compatibility
      if (specDoc.product_type !== undefined) {
        specs.categories = specDoc.product_type;
      } else if (specDoc.category1 !== undefined) {
        specs.categories = specDoc.category1;
      }

      return specs;
    } catch (error) {
      console.error('Error fetching specifications:', error);
      return null;
    }
  }
