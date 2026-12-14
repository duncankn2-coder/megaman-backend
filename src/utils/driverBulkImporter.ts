import { Payload } from 'payload';
import * as xlsx from 'xlsx';
import { ObjectId } from 'mongodb';
import { getMongoClient } from './mongoClient';
import { fetchSpecifications } from './fetchSpecifications';
import { revalidateFrontend } from './revalidateFrontend';
import type { ImportResult } from './skuBulkImporter';

export interface ParsedDriverSkuRow {
  rowNum: number;
  modelNumber?: string;
  mmCode?: string;
  colour?: string;
  specialFeatures?: string;
  wattage?: string;
  lampBase?: string;
  colourTemperature?: string;
  voltage?: string;
  connector?: string;
  ip?: string;
  packingMethod?: string;
  eanBarcode?: string;
  innerBoxItf?: string;
  outerBoxItf?: string;
  remark?: string;
}

const DRIVER_NUMERIC_KEYS = new Set<string>([
  'input_current_ma',
  'input_current_15pct_dimming_ma',
  'max_input_power_w',
  'on_mode_power_w',
  'scg_efficiency_full_load',
  'power_factor',
  'scg_standby_power',
  'inrush_current_a',
  'inrush_current_duration_uS',
  'temperature_of_ambient',
  'norminal_life_h',
  'lifetime_tc75_ta40_h',
  'lifetime_tc80_ta45_h',
  'mcb_b10',
  'mcb_b16',
  'mcb_c10',
  'mcb_c16',
  'length_mm',
  'width_mm',
  'height_mm',
  'net_weight_g',
]);

const DRIVER_HEADER_ALIASES: Array<{ key: string; patterns: string[] }> = [
  { key: 'technical_manager', patterns: ['技术经理', 'technical manager'] },
  { key: 'product_manager', patterns: ['pm', '产品经理', 'product manager'] },
  { key: 'product_type', patterns: ['product type', '产品类型'] },
  { key: 'series_name', patterns: ['series name', 'series', 'family', '系列名'] },
  { key: 'zone', patterns: ['zone', '区域'] },
  { key: 'customer', patterns: ['customer', '客户'] },
  { key: 'data_status', patterns: ['data status', '状态'] },
  { key: 'customer_model_no_new', patterns: ['customer model no', 'new erp', '客户型号'] },
  { key: 'yk_model_no', patterns: ['yk model no', 'yankon型号', 'yk model'] },
  { key: 'mm_code', patterns: ['mm code', 'mm代码'] },
  { key: 'description', patterns: ['description', '描述'] },
  { key: 'gn', patterns: ['gn data', 'gn'] },
  { key: 'rated_voltage_v', patterns: ['input voltage', '输入电压'] },
  { key: 'frequency_hz', patterns: ['frequency', '频率'] },
  { key: 'ac_wide_voltage_v', patterns: ['ac wide voltage', '交流电压范围'] },
  { key: 'dc_wide_voltage_v', patterns: ['dc wide voltage', '直流电压范围'] },
  { key: 'overvoltage_protection', patterns: ['overvoltage protection', '过压保护'] },
  { key: 'max_input_power_w', patterns: ['max. input power', 'max input power', '最大输入功率'] },
  { key: 'scg_efficiency_full_load', patterns: ['efficiency', 'at 230 v, 50 hz, full load'] },
  { key: 'power_factor', patterns: ['power factor', '功率因素'] },
  { key: 'scg_standby_power', patterns: ['power input on stand-by', 'stand-by', '待机输入功率'] },
  { key: 'no_load_input_current', patterns: ['input current in no-load', '空载时输入电流'] },
  { key: 'scg_no_load_power', patterns: ['input power in no-load', '空载时输入功率'] },
  { key: 'thd', patterns: ['total harmonic distortion', 'thd'] },
  { key: 'output_current_fixture_ma', patterns: ['output current (ma)', 'output current', '输出电流'] },
  { key: 'output_votage_fixture_v', patterns: ['output voltage (v)', 'output voltage', '输出电压'] },
  { key: 'output_current_tolerance', patterns: ['output current tolerance', '输出电流容差'] },
  { key: 'max_output_voltage_v', patterns: ['max. output voltage', 'max output voltage', 'no-load voltage'] },
  { key: 'surge_protection', patterns: ['surge protection', '浪涌保护'] },
  { key: 'inrush_current_a', patterns: ['inrush current', '浪涌电流'] },
  { key: 'inrush_current_duration_uS', patterns: ['inrush duration', '浪涌持续时间'] },
  { key: 'dimmable', patterns: ['dimmable', '是否调光'] },
  { key: 'tunable_white', patterns: ['tunable white', '可调白光'] },
  { key: 'colour_changing', patterns: ['colour changing', 'color changing', '可调彩色'] },
  { key: 'dimming_type', patterns: ['dimming type', '调光方式'] },
  { key: 'dimming_range', patterns: ['dimming range', '调光范围'] },
  { key: 'protocol', patterns: ['protocol', '通讯协议'] },
  { key: 'wireless', patterns: ['wireless', '是否无线'] },
  { key: 'radio_frequency', patterns: ['radio frequency', '无线电频率'] },
  { key: 'remote_distance', patterns: ['maximum distance', '最大距离'] },
  { key: 'max_tc_point', patterns: ['max. tc point', 'max tc point', '最高外壳温度'] },
  { key: 'temperature_of_ambient', patterns: ['ambient temperature', '环境温度'] },
  { key: 'operating_temperature', patterns: ['operating temperature', '工作温度'] },
  { key: 'storage_temperature', patterns: ['temperature range for storage', '允许储存温度范围'] },
  { key: 'storage_humidity', patterns: ['humidity range for storage', '允许储存湿度范围'] },
  { key: 'lifetime_tc75_ta40_h', patterns: ['lifetime tc 75', 'tc 75'] },
  { key: 'lifetime_tc80_ta45_h', patterns: ['lifetime tc 80', 'tc 80'] },
  { key: 'ip', patterns: ['ip rating', 'ip等级', 'ipxx'] },
  { key: 'protection_class', patterns: ['protection class', '防触电保护类型'] },
  { key: 'approvals', patterns: ['approvals'] },
  { key: 'standards', patterns: ['standards', '安全标准'] },
  { key: 'input_wire_cross_section', patterns: ['input wire cross-section', '输入线横截面'] },
  { key: 'output_wire_cross_section', patterns: ['output wire cross-section', '输出线横截面'] },
  { key: 'max_terminal_current', patterns: ['maximum allowable current to the terminal', '最大允许电流到终端'] },
  { key: 'type_terminal block', patterns: ['type of connection', '连接类型'] },
  { key: 'looping_in_out', patterns: ['looping in / looping out', 'looping in'] },
  { key: 'mcb_b10', patterns: ['mcb:b10', 'mcb b10'] },
  { key: 'mcb_b16', patterns: ['mcb:b16', 'mcb b16'] },
  { key: 'mcb_c10', patterns: ['mcb:c10', 'mcb c10'] },
  { key: 'mcb_c16', patterns: ['mcb:c16', 'mcb c16'] },
  { key: 'housing_material', patterns: ['housing material', '主要材质'] },
  { key: 'fitting_colour', patterns: ['housing color', 'housing colour', '颜色'] },
  { key: 'length_mm', patterns: ['length (mm)', 'length', '长度'] },
  { key: 'width_mm', patterns: ['width (mm)', 'width', '宽度'] },
  { key: 'height_mm', patterns: ['height (mm)', 'height', '高度'] },
  { key: 'net_weight_g', patterns: ['net weight', '净重'] },
  { key: 'remark', patterns: ['remark', '包装信息'] },
  { key: 'launch_time', patterns: ['launch time', 'ep:2015'] },
];

function toObjectId(id: any): ObjectId {
  if (id instanceof ObjectId) return id;
  const str = String(typeof id === 'object' && id !== null ? (id._id || id.id || id) : id).trim();
  return ObjectId.isValid(str) ? new ObjectId(str) : (id as any);
}

function cleanUndefined(obj: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result;
}

function normalizeHeaderText(val: any): string {
  return String(val ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function collapseSpaces(val: string): string {
  return val.replace(/\s+/g, ' ').trim();
}

function isEmptyPlaceholder(val: any): boolean {
  if (val === undefined || val === null) return true;
  const str = collapseSpaces(String(val));
  if (!str || str === '/' || str === '-' || str === '--') return true;
  const lower = str.toLowerCase();
  return (
    lower === 'n/a' ||
    lower === 'na' ||
    lower === 'not applicable' ||
    lower === 'null' ||
    lower === 'undefined'
  );
}

function formatExcelDate(val: number): string {
  const date = new Date(Math.round((val - 25569) * 86400 * 1000));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/**
 * Cleans a raw Driver spreadsheet cell into the normalized specification value.
 */
export function cleanDriverValue(val: any, key: string, cellObj?: xlsx.CellObject): any {
  if (isEmptyPlaceholder(val)) return null;

  if (key === 'gn' || key === 'launch_time') {
    if (typeof val === 'number' && val > 20000) {
      return formatExcelDate(val);
    }
    return collapseSpaces(String(val));
  }

  if (key === 'thd') {
    if (typeof val === 'number') {
      const formatted = cellObj?.w ? String(cellObj.w).trim() : '';
      if (formatted && formatted.includes('%')) {
        return formatted;
      }
      if (val > 0 && val <= 1) {
        return `${Math.round(val * 10000) / 100}%`;
      }
      return `${val}%`;
    }
    return collapseSpaces(String(val));
  }

  if (key === 'ip') {
    const str = collapseSpaces(String(val));
    const parts = str.split(/[\/,;]/).map(p => p.trim()).filter(Boolean);
    const normalized = parts.map(p => (/^ip\d+/i.test(p) ? p.toUpperCase() : p));
    const unique = Array.from(new Set(normalized));
    return unique.length > 0 ? unique.join('/') : null;
  }

  if (DRIVER_NUMERIC_KEYS.has(key)) {
    if (typeof val === 'number') {
      return Number.isFinite(val) ? val : null;
    }
    const str = collapseSpaces(String(val));
    if (/^-?\d+(?:\.\d+)?$/.test(str)) {
      const num = Number(str);
      if (Number.isFinite(num)) return num;
    }
    return str;
  }

  return typeof val === 'string' ? collapseSpaces(val) : val;
}

function findDriverHeaderRowIndex(rawRows: any[][]): number {
  const candidates = [
    'customer model no',
    'yk model no',
    'input voltage',
    'output current',
    'output voltage',
    'mm code',
  ];
  let bestIdx = 2;
  let bestScore = -1;
  const limit = Math.min(6, rawRows.length);

  for (let r = 0; r < limit; r++) {
    const row = rawRows[r] || [];
    let score = 0;
    for (const cell of row) {
      const text = normalizeHeaderText(cell);
      if (!text) continue;
      if (candidates.some(c => text.includes(c))) score++;
    }
    if (score > bestScore && score > 0) {
      bestScore = score;
      bestIdx = r;
    }
  }
  return bestIdx;
}

function isDriverInstructionRow(row: any[]): boolean {
  const sampleText = row
    .slice(0, 20)
    .map(v => String(v ?? ''))
    .join(' ');
  return (
    sampleText.includes('可选项') ||
    sampleText.includes('下拉菜单') ||
    sampleText.includes('按亮度填写') ||
    sampleText.includes('维护范围') ||
    sampleText.includes('直流:AC')
  );
}

function buildDriverColumnMap(headers: string[], subHeaders: string[]): Map<string, number> {
  const colMap = new Map<string, number>();

  // Handle the two Input Current (mA) columns and unlabeled Technical Manager column explicitly via sub-headers
  for (let c = 0; c < headers.length; c++) {
    const h = headers[c];
    const sub = subHeaders[c] || '';

    if (!colMap.has('technical_manager') && (h === '' || h.includes('technical manager')) && sub.includes('技术经理')) {
      colMap.set('technical_manager', c);
      continue;
    }

    if (h.startsWith('input current') && h.includes('ma')) {
      if (sub.includes('15%') || sub.includes('dimming')) {
        colMap.set('input_current_15pct_dimming_ma', c);
      } else if (!colMap.has('input_current_ma') || sub.includes('full load')) {
        colMap.set('input_current_ma', c);
      }
    }
  }

  for (const { key, patterns } of DRIVER_HEADER_ALIASES) {
    if (colMap.has(key)) continue;
    let matchedIdx = -1;

    // 1. Exact match on primary header or sub-header
    for (const pat of patterns) {
      matchedIdx = headers.findIndex((h, idx) => h === pat && !Array.from(colMap.values()).includes(idx));
      if (matchedIdx !== -1) break;
    }

    // 2. Substring match on primary header (handling special cases for short patterns like 'gn' or 'ip')
    if (matchedIdx === -1) {
      for (const pat of patterns) {
        matchedIdx = headers.findIndex((h, idx) => {
          if (Array.from(colMap.values()).includes(idx)) return false;
          if (!h) return subHeaders[idx]?.includes(pat);
          if (pat === 'gn') return h === 'gn' || h.startsWith('gn ');
          if (pat === 'ip' || pat === 'pm') return new RegExp(`\\b${pat}\\b`, 'i').test(h);
          if (pat === 'approvals') return h === 'approvals' || (h.includes('approvals') && !h.includes('standards'));
          if (pat === 'standards') return h === 'standards' || h.startsWith('standards');
          if (pat === 'output voltage (v)' || pat === 'output voltage') {
            return h.startsWith('output voltage') && !h.includes('max');
          }
          if (pat === 'output current (ma)' || pat === 'output current') {
            return h.startsWith('output current') && !h.includes('tolerance');
          }
          return h.includes(pat) || Boolean(subHeaders[idx]?.includes(pat));
        });
        if (matchedIdx !== -1) break;
      }
    }

    if (matchedIdx !== -1) {
      colMap.set(key, matchedIdx);
    }
  }

  return colMap;
}

function extractSurgeVoltages(surgeText: string | null): { ln?: number; lng?: number } {
  if (!surgeText) return {};
  const result: { ln?: number; lng?: number } = {};
  const lnMatch = surgeText.match(/L-N\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(k?V)?/i);
  if (lnMatch) {
    const val = Number(lnMatch[1]);
    if (Number.isFinite(val)) {
      result.ln = /^k/i.test(lnMatch[2] || '') ? val * 1000 : val;
    }
  }
  const lngMatch = surgeText.match(/L\/?N-?(?:PE|G)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(k?V)?/i);
  if (lngMatch) {
    const val = Number(lngMatch[1]);
    if (Number.isFinite(val)) {
      result.lng = /^k/i.test(lngMatch[2] || '') ? val * 1000 : val;
    }
  }
  return result;
}

function parseDriverColorFromDesc(spec: Record<string, any>): string {
  if (spec?.fitting_colour && !isEmptyPlaceholder(spec.fitting_colour)) {
    return String(spec.fitting_colour).trim();
  }
  if (spec?.description) {
    const m = String(spec.description).match(/Colou?r\s*:\s*([^/,\r\n]+)/i);
    if (m) return m[1].trim();
  }
  return '';
}

/**
 * Parses a Driver General Data Excel workbook (.xlsx) into normalized specification objects.
 */
export function parseDriverGeneralDataXlsx(xlsxBuffer: Buffer): Record<string, any>[] {
  const workbook = xlsx.read(xlsxBuffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('Driver General Data spreadsheet does not contain any sheets.');
  }

  const sheet = workbook.Sheets[sheetName];
  const rawRows: any[][] = xlsx.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  if (rawRows.length < 4) {
    throw new Error('Driver General Data spreadsheet structure invalid: too few rows.');
  }

  const headerRowIdx = findDriverHeaderRowIndex(rawRows);
  const subHeaderRowIdx = Math.min(headerRowIdx + 1, rawRows.length - 1);
  const headers = (rawRows[headerRowIdx] || []).map(normalizeHeaderText);
  const subHeaders = (rawRows[subHeaderRowIdx] || []).map(normalizeHeaderText);
  const colMap = buildDriverColumnMap(headers, subHeaders);

  const idxModel = colMap.get('customer_model_no_new') ?? -1;
  const idxYk = colMap.get('yk_model_no') ?? -1;
  if (idxModel === -1 && idxYk === -1) {
    throw new Error('Could not locate Customer Model No. or YK Model No. column in Driver General Data spreadsheet.');
  }

  const specsList: Record<string, any>[] = [];
  for (let r = headerRowIdx + 2; r < rawRows.length; r++) {
    const row = rawRows[r] || [];
    if (row.length === 0 || isDriverInstructionRow(row)) continue;

    const rawModel = idxModel !== -1 ? collapseSpaces(String(row[idxModel] ?? '')) : '';
    const rawYk = idxYk !== -1 ? collapseSpaces(String(row[idxYk] ?? '')) : '';
    if (!rawModel && !rawYk) continue;

    const obj: Record<string, any> = {};
    for (const [key, colIdx] of colMap.entries()) {
      const addr = xlsx.utils.encode_cell({ r, c: colIdx });
      const cellObj = sheet[addr] as xlsx.CellObject | undefined;
      obj[key] = cleanDriverValue(row[colIdx], key, cellObj);
    }

    if (!obj.product_type) {
      obj.product_type = 'Driver';
    }
    obj.categories = obj.product_type;

    if (obj.max_input_power_w !== null && obj.max_input_power_w !== undefined) {
      obj.on_mode_power_w = obj.max_input_power_w;
    }

    if (!obj.norminal_life_h) {
      obj.norminal_life_h = obj.lifetime_tc75_ta40_h ?? obj.lifetime_tc80_ta45_h ?? null;
    }

    if (obj.standards && !obj.scg_standards_compliance) {
      obj.scg_standards_compliance = obj.standards;
    }

    if (typeof obj.surge_protection === 'string') {
      const parsedSurge = extractSurgeVoltages(obj.surge_protection);
      if (parsedSurge.ln !== undefined) obj.surge_voltage_l_n_v = parsedSurge.ln;
      if (parsedSurge.lng !== undefined) obj.surge_voltage_ln_g_v = parsedSurge.lng;
    }

    specsList.push(obj);
  }

  return specsList;
}

/**
 * Parses a Driver SKU MM Code Excel workbook (.xlsx) into normalized SKU rows.
 */
export function parseDriverSkuSheet(skuXlsxBuffer: Buffer): ParsedDriverSkuRow[] {
  const workbook = xlsx.read(skuXlsxBuffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('Driver SKU MM Code spreadsheet does not contain any sheets.');
  }

  const sheet = workbook.Sheets[sheetName];
  const skuRows = xlsx.utils.sheet_to_json<any>(sheet, { defval: null });
  const rawSkuRows: any[][] = xlsx.utils.sheet_to_json(sheet, { header: 1 });
  const headerRow = (rawSkuRows[0] || []).map(normalizeHeaderText);
  const useColCForModel = headerRow.length > 2 && (headerRow[2].includes('model') || headerRow[2] === '');
  const useColJForMmCode = headerRow.length > 9 && (headerRow[9].includes('mm') || headerRow[9].includes('code'));

  const getField = (row: any, candidates: string[]): string | undefined => {
    for (const cand of candidates) {
      if (row[cand] !== undefined && row[cand] !== null) {
        const cleaned = collapseSpaces(String(row[cand]));
        return isEmptyPlaceholder(cleaned) ? undefined : cleaned;
      }
      for (const key of Object.keys(row)) {
        const cleanKey = normalizeHeaderText(key);
        const cleanCand = normalizeHeaderText(cand);
        if (cleanKey === cleanCand || cleanKey.includes(cleanCand)) {
          const cleaned = collapseSpaces(String(row[key] ?? ''));
          return isEmptyPlaceholder(cleaned) ? undefined : cleaned;
        }
      }
    }
    return undefined;
  };

  const results: ParsedDriverSkuRow[] = [];

  for (let i = 0; i < skuRows.length; i++) {
    const row = skuRows[i];
    const rawRow = rawSkuRows[i + 1] || [];
    const rowNum = i + 2;

    let modelNumber: string | undefined;
    if (useColCForModel && rawRow[2] !== undefined && rawRow[2] !== null && !isEmptyPlaceholder(rawRow[2])) {
      modelNumber = collapseSpaces(String(rawRow[2]));
    } else {
      modelNumber = getField(row, ['Model No', 'ModelNo', 'model']);
    }

    let rawMm: string | undefined;
    if (useColJForMmCode && rawRow[9] !== undefined && rawRow[9] !== null && !isEmptyPlaceholder(rawRow[9])) {
      rawMm = collapseSpaces(String(rawRow[9]));
    } else {
      rawMm = getField(row, ['MM CODE', 'mm_code', 'MMCODE']);
    }
    const mmCode = rawMm && /^\d{6}\//.test(rawMm) ? rawMm.substring(7).trim() : rawMm;

    let packingMethod = getField(row, ['update packing method', 'packing method']);
    let remark = getField(row, ['备注']);
    const remarkField = getField(row, ['Remark']);
    if (remarkField) {
      const isPackingLike = /pcs|盒|箱|box|pack/i.test(remarkField);
      if (isPackingLike && !packingMethod) {
        packingMethod = remarkField;
      } else {
        remark = remark ? `${remark} (Remark: ${remarkField})` : remarkField;
      }
    }

    if (!modelNumber && !mmCode) continue;

    results.push({
      rowNum,
      modelNumber,
      mmCode,
      colour: getField(row, ['Luminaires color', 'Colour', 'Color', '灯具颜色']),
      specialFeatures: getField(row, ['Special features', '灯特色']),
      wattage: getField(row, ['watt', 'Wattage']),
      lampBase: getField(row, ['Lamp base', 'lamp base']),
      colourTemperature: getField(row, ['Colortemp.', 'Color Temp', 'colour_temp']),
      voltage: getField(row, ['Voltage', 'voltage']),
      connector: getField(row, ['Connector', 'Terminal Block', '端子台']),
      ip: getField(row, ['IPXX', 'IP']),
      packingMethod,
      eanBarcode: getField(row, ['EAN13 barcode', 'barcode']),
      innerBoxItf: getField(row, ['Inner box ITF14', 'inner_itf']),
      outerBoxItf: getField(row, ['Outer box ITF14', 'outer_itf']),
      remark,
    });
  }

  return results;
}

/**
 * Bulk-imports Driver General Data and Driver SKU MM Code spreadsheets into MongoDB and Payload CMS.
 */
export async function processDriverBulkImport(
  payload: Payload,
  generalXlsxBuffer?: Buffer,
  skuXlsxBuffer?: Buffer,
  options?: { defaultFamily?: string }
): Promise<ImportResult> {
  const warnings: string[] = [];
  const logs: string[] = [];
  let productsCreated = 0;
  let productsUpdated = 0;
  let skusCreated = 0;
  let skusUpdated = 0;

  const mongoClient = await getMongoClient();
  const payloadDb = (payload.db as any)?.connection?.db || mongoClient.db();
  const productsCollection = payloadDb.collection('products');
  const skusCollection = payloadDb.collection('skus');
  const familiesCollection = payloadDb.collection('families');
  const categoriesCollection = payloadDb.collection('categories');
  const mediaCollection = payloadDb.collection('media');

  let placeholderImageId: string | null = null;
  try {
    const existingPlaceholder = await mediaCollection.findOne(
      { alt: 'Placeholder Image' },
      { projection: { _id: 1 } }
    );
    if (existingPlaceholder) {
      placeholderImageId = String(existingPlaceholder._id);
    } else {
      const base64Png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
      const buffer = Buffer.from(base64Png, 'base64');
      const newMedia = await payload.create({
        collection: 'media',
        data: { alt: 'Placeholder Image', type: 'image' },
        file: { data: buffer, name: 'placeholder.png', size: buffer.length, mimetype: 'image/png' },
      });
      placeholderImageId = String(newMedia.id);
    }
  } catch (e: any) {
    warnings.push(`Could not check or create placeholder media: ${e.message}`);
  }

  const parentProductsMap = new Map<string, string>();
  const parentProductNamesMap = new Map<string, string>();
  const productSpecsByIdMap = new Map<string, Record<string, any>>();
  const driverSpecsListMap = new Map<string, Record<string, any>[]>();
  const touchedFamilyIds = new Set<string>();
  const embeddedMmRows: Array<{ modelNo: string; mmCode: string; specs: Record<string, any> }> = [];
  const defaultFamilyName = options?.defaultFamily?.trim() || '';

  // ==========================================
  // PHASE 1: Driver General Data -> general_data.driver + Products
  // ==========================================
  if (generalXlsxBuffer && generalXlsxBuffer.length > 0) {
    logs.push('Parsing Driver General Data spreadsheet...');
    const driverSpecs = parseDriverGeneralDataXlsx(generalXlsxBuffer);
    logs.push(`Parsed ${driverSpecs.length} Driver specification row(s).`);

    for (const spec of driverSpecs) {
      const modelNo = String(spec.customer_model_no_new || spec.yk_model_no || '').trim();
      if (!modelNo) continue;
      const key = modelNo.toLowerCase();
      const list = driverSpecsListMap.get(key) || [];
      list.push(spec);
      driverSpecsListMap.set(key, list);

      if (spec.mm_code) {
        embeddedMmRows.push({ modelNo, mmCode: String(spec.mm_code).trim(), specs: spec });
      }
    }

    try {
      const driverDb = mongoClient.db('general_data');
      const driverCollection = driverDb.collection('driver');
      const seenDriverModels = new Set<string>();
      const specBulkOps: any[] = [];

      for (const spec of driverSpecs) {
        const modelNumber = spec.customer_model_no_new || spec.yk_model_no;
        if (!modelNumber) continue;
        const normKey = String(modelNumber).toLowerCase().trim();
        if (seenDriverModels.has(normKey)) continue;
        seenDriverModels.add(normKey);

        specBulkOps.push({
          updateOne: {
            filter: { customer_model_no_new: modelNumber },
            update: { $set: spec },
            upsert: true,
          },
        });
      }

      if (specBulkOps.length > 0) {
        await driverCollection.bulkWrite(specBulkOps, { ordered: false });
        logs.push(`Synced ${specBulkOps.length} Driver model spec row(s) to general_data.driver.`);
      }
    } catch (err: any) {
      warnings.push(`Could not sync Driver specifications to general_data.driver: ${err.message}`);
    }

    const familyCache = new Map<string, any>();
    const categoryCache = new Map<string, string>();
    const existingProductsMap = new Map<string, any>();
    const allModelNos = Array.from(
      new Set(
        driverSpecs
          .map(s => String(s.customer_model_no_new || s.yk_model_no || '').trim())
          .filter(Boolean)
      )
    );

    try {
      const [existingFams, existingCats, existingProds] = await Promise.all([
        familiesCollection.find({}, { projection: { _id: 1, name: 1 } }).toArray(),
        categoriesCollection.find({}, { projection: { _id: 1, name: 1 } }).toArray(),
        allModelNos.length > 0
          ? productsCollection
              .find(
                { name: { $in: allModelNos } },
                { projection: { _id: 1, name: 1, images: 1, families: 1, power: 1, colour: 1, specifications: 1 } }
              )
              .toArray()
          : Promise.resolve([]),
      ]);

      existingFams.forEach((f: any) => {
        if (f.name) familyCache.set(String(f.name).toLowerCase().trim(), { ...f, id: String(f._id) });
      });
      existingCats.forEach((c: any) => {
        if (c.name) categoryCache.set(String(c.name).toLowerCase().trim(), String(c._id));
      });
      existingProds.forEach((p: any) => {
        if (p.name) existingProductsMap.set(String(p.name).toLowerCase().trim(), { ...p, id: String(p._id) });
      });
    } catch (e: any) {
      warnings.push(`Pre-fetch cache warning: ${e.message}`);
    }

    const seenModels = new Set<string>();
    const productBulkOps: any[] = [];
    const now = new Date();

    for (const spec of driverSpecs) {
      const modelNo = String(spec.customer_model_no_new || spec.yk_model_no || '').trim();
      if (!modelNo) continue;
      const modelKey = modelNo.toLowerCase();
      if (seenModels.has(modelKey)) continue;
      seenModels.add(modelKey);

      const desc = spec.description ? String(spec.description) : '';
      const categoryName = String(spec.product_type || 'Driver').trim();
      const familyName = String(spec.series_name || defaultFamilyName || '').trim();

      const categoryIds: string[] = [];
      if (categoryName) {
        const catKey = categoryName.toLowerCase();
        let catId = categoryCache.get(catKey);
        if (!catId) {
          const newCatId = new ObjectId();
          await categoriesCollection.insertOne({
            _id: newCatId,
            name: categoryName,
            createdAt: now,
            updatedAt: now,
            __v: 0,
          });
          catId = String(newCatId);
          categoryCache.set(catKey, catId);
        }
        categoryIds.push(catId);
      }

      let familyId: string | null = null;
      if (familyName) {
        const famKey = familyName.toLowerCase();
        const famDoc = familyCache.get(famKey);
        if (famDoc) {
          familyId = String(famDoc.id || famDoc._id);
        } else {
          const famSlug = familyName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)+/g, '');
          const newFamId = new ObjectId();
          const newFamDoc = {
            _id: newFamId,
            name: familyName,
            slug: famSlug,
            priority: 0,
            sites: ['international', 'uk'],
            description: `A collection of Megaman ${familyName} drivers.`,
            media: placeholderImageId ? [toObjectId(placeholderImageId)] : [],
            categories: categoryIds.map(id => toObjectId(id)),
            products: [],
            createdAt: now,
            updatedAt: now,
            __v: 0,
          };
          await familiesCollection.insertOne(newFamDoc);
          familyId = String(newFamId);
          familyCache.set(famKey, { ...newFamDoc, id: familyId });
          logs.push(`Created new Family "${familyName}" (ID: ${familyId}).`);
        }
      }

      const existing = existingProductsMap.get(modelKey);
      const setFields: Record<string, any> = {
        name: modelNo,
        description: desc,
        specifications: spec,
        updatedAt: now,
      };

      if (spec.on_mode_power_w) {
        setFields.power = String(spec.on_mode_power_w);
      }
      const color = parseDriverColorFromDesc(spec);
      if (color) {
        setFields.colour = color;
      }
      if (!existing?.images && placeholderImageId) {
        setFields.images = toObjectId(placeholderImageId);
      }
      if (familyId) {
        setFields.families = toObjectId(familyId);
        touchedFamilyIds.add(familyId);
      }

      if (existing) {
        const prodIdStr = String(existing._id || existing.id);
        productBulkOps.push({
          updateOne: {
            filter: { _id: toObjectId(prodIdStr) },
            update: { $set: cleanUndefined(setFields) },
          },
        });
        parentProductsMap.set(modelKey, prodIdStr);
        parentProductNamesMap.set(prodIdStr, modelNo);
        productSpecsByIdMap.set(prodIdStr, spec);
        productsUpdated++;
      } else {
        const newProdId = new ObjectId();
        const prodIdStr = String(newProdId);
        productBulkOps.push({
          updateOne: {
            filter: { _id: newProdId },
            update: {
              $set: cleanUndefined({
                ...setFields,
                sites: ['international', 'uk'],
              }),
              $setOnInsert: {
                createdAt: now,
                __v: 0,
              },
            },
            upsert: true,
          },
        });
        parentProductsMap.set(modelKey, prodIdStr);
        parentProductNamesMap.set(prodIdStr, modelNo);
        productSpecsByIdMap.set(prodIdStr, spec);
        productsCreated++;
      }
    }

    if (productBulkOps.length > 0) {
      await productsCollection.bulkWrite(productBulkOps, { ordered: false });
    }
    logs.push(`Driver base products processed: Created=${productsCreated}, Updated=${productsUpdated}.`);
  } else {
    logs.push('No Driver General Data spreadsheet provided. Matching SKUs against existing CMS products.');
  }

  // ==========================================
  // PHASE 2: Driver SKU MM Code Sheet -> SKUs
  // ==========================================
  const skuBulkOps: any[] = [];
  const productPowerBackfills = new Map<string, string>();
  const now = new Date();

  if (skuXlsxBuffer && skuXlsxBuffer.length > 0) {
    logs.push('Parsing Driver SKU MM Code spreadsheet...');
    const parsedSkuRows = parseDriverSkuSheet(skuXlsxBuffer);
    logs.push(`Found ${parsedSkuRows.length} Driver SKU row(s) to process.`);

    const missingModelNos = Array.from(
      new Set(
        parsedSkuRows
          .map(r => r.modelNumber)
          .filter((m): m is string => Boolean(m && !parentProductsMap.has(m.toLowerCase().trim())))
      )
    );

    if (missingModelNos.length > 0) {
      const dbMatches = await productsCollection
        .find(
          { name: { $in: missingModelNos } },
          { projection: { _id: 1, name: 1, specifications: 1, power: 1 } }
        )
        .toArray();
      for (const p of dbMatches) {
        const pid = String(p._id);
        parentProductsMap.set(String(p.name).toLowerCase().trim(), pid);
        parentProductNamesMap.set(pid, String(p.name));
        if (p.specifications) productSpecsByIdMap.set(pid, p.specifications);
      }
    }

    const allMmCodes = Array.from(new Set(parsedSkuRows.map(r => r.mmCode).filter(Boolean) as string[]));
    const existingSkusMap = new Map<string, any>();
    if (allMmCodes.length > 0) {
      const existingSkus = await skusCollection
        .find({ name: { $in: allMmCodes } }, { projection: { _id: 1, name: 1 } })
        .toArray();
      existingSkus.forEach((s: any) => {
        if (s.name) existingSkusMap.set(String(s.name).toLowerCase().trim(), s);
      });
    }

    for (const row of parsedSkuRows) {
      if (!row.mmCode) {
        warnings.push(`SKU Row ${row.rowNum}: Skipped because "MM CODE" is missing.`);
        continue;
      }
      if (!row.modelNumber) {
        warnings.push(`SKU Row ${row.rowNum} (${row.mmCode}): Skipped because "Model No" is missing.`);
        continue;
      }

      const exactModelKey = row.modelNumber.toLowerCase().trim();
      const parentProductId = parentProductsMap.get(exactModelKey);
      if (!parentProductId) {
        warnings.push(`SKU Row ${row.rowNum} (${row.mmCode}): Model "${row.modelNumber}" not found in Driver General Data or CMS Products. Skipped SKU.`);
        continue;
      }

      const parentProductName = parentProductNamesMap.get(parentProductId) || row.modelNumber;
      let matchingSpecs: Record<string, any> | null =
        (driverSpecsListMap.get(exactModelKey) || [])[0] ||
        productSpecsByIdMap.get(parentProductId) ||
        null;

      if (!matchingSpecs) {
        try {
          matchingSpecs = await fetchSpecifications(row.modelNumber, row.mmCode);
        } catch {
          // Non-fatal
        }
      }

      const finalWattage =
        (matchingSpecs?.on_mode_power_w ? String(matchingSpecs.on_mode_power_w) : '') ||
        row.wattage ||
        undefined;

      const finalSpecs = matchingSpecs ? { ...matchingSpecs } : {};
      if (!finalSpecs.on_mode_power_w && row.wattage) {
        finalSpecs.on_mode_power_w = row.wattage;
        productPowerBackfills.set(parentProductId, row.wattage);
      }

      const finalColour = parseDriverColorFromDesc(matchingSpecs || {}) || row.colour || undefined;
      const finalVoltage =
        (matchingSpecs?.rated_voltage_v ? String(matchingSpecs.rated_voltage_v) : '') ||
        row.voltage ||
        undefined;
      const finalIp = (matchingSpecs?.ip ? String(matchingSpecs.ip) : '') || row.ip || undefined;
      const finalConnector =
        (matchingSpecs?.['type_terminal block'] || matchingSpecs?.dimming_type
          ? String(matchingSpecs['type_terminal block'] || matchingSpecs.dimming_type)
          : '') ||
        row.connector ||
        undefined;

      const skuSetFields: Record<string, any> = {
        name: row.mmCode,
        product: toObjectId(parentProductId),
        modelNumber: parentProductName,
        colour: finalColour,
        specialFeatures: row.specialFeatures || undefined,
        wattage: finalWattage,
        lampBase: row.lampBase || undefined,
        colourTemperature: row.colourTemperature || undefined,
        voltage: finalVoltage,
        ip: finalIp,
        connector: finalConnector,
        packingMethod: row.packingMethod || undefined,
        eanBarcode: row.eanBarcode || undefined,
        innerBoxItf: row.innerBoxItf || undefined,
        outerBoxItf: row.outerBoxItf || undefined,
        remark: row.remark || undefined,
        specifications: Object.keys(finalSpecs).length > 0 ? finalSpecs : undefined,
        updatedAt: now,
      };

      const skuKey = row.mmCode.toLowerCase().trim();
      const existing = existingSkusMap.get(skuKey);
      if (existing) {
        skuBulkOps.push({
          updateOne: {
            filter: { _id: existing._id },
            update: { $set: cleanUndefined(skuSetFields) },
          },
        });
        skusUpdated++;
      } else {
        const newSkuId = new ObjectId();
        skuBulkOps.push({
          updateOne: {
            filter: { name: row.mmCode },
            update: {
              $set: cleanUndefined(skuSetFields),
              $setOnInsert: {
                _id: newSkuId,
                createdAt: now,
                __v: 0,
              },
            },
            upsert: true,
          },
        });
        existingSkusMap.set(skuKey, { _id: newSkuId, name: row.mmCode });
        skusCreated++;
      }

      logs.push(`Linked Driver SKU "${row.mmCode}" -> "${parentProductName}".`);
    }
  } else if (embeddedMmRows.length > 0) {
    // Auto-create SKUs from embedded Col J MM Code in General Data when no separate MM Code XLSX is uploaded
    logs.push(`Found ${embeddedMmRows.length} embedded MM Code(s) in Driver General Data; syncing SKUs...`);
    const allEmbeddedMms = Array.from(new Set(embeddedMmRows.map(e => e.mmCode)));
    const existingSkus = await skusCollection
      .find({ name: { $in: allEmbeddedMms } }, { projection: { _id: 1, name: 1 } })
      .toArray();
    const existingSkusMap = new Map<string, any>();
    existingSkus.forEach((s: any) => {
      if (s.name) existingSkusMap.set(String(s.name).toLowerCase().trim(), s);
    });

    for (const item of embeddedMmRows) {
      const parentProductId = parentProductsMap.get(item.modelNo.toLowerCase());
      if (!parentProductId) continue;

      const skuSetFields: Record<string, any> = {
        name: item.mmCode,
        product: toObjectId(parentProductId),
        modelNumber: item.modelNo,
        colour: parseDriverColorFromDesc(item.specs) || undefined,
        wattage: item.specs.on_mode_power_w ? String(item.specs.on_mode_power_w) : undefined,
        voltage: item.specs.rated_voltage_v ? String(item.specs.rated_voltage_v) : undefined,
        ip: item.specs.ip ? String(item.specs.ip) : undefined,
        connector: item.specs['type_terminal block'] || item.specs.dimming_type || undefined,
        specifications: item.specs,
        updatedAt: now,
      };

      const skuKey = item.mmCode.toLowerCase();
      const existing = existingSkusMap.get(skuKey);
      if (existing) {
        skuBulkOps.push({
          updateOne: {
            filter: { _id: existing._id },
            update: { $set: cleanUndefined(skuSetFields) },
          },
        });
        skusUpdated++;
      } else {
        const newSkuId = new ObjectId();
        skuBulkOps.push({
          updateOne: {
            filter: { name: item.mmCode },
            update: {
              $set: cleanUndefined(skuSetFields),
              $setOnInsert: {
                _id: newSkuId,
                createdAt: now,
                __v: 0,
              },
            },
            upsert: true,
          },
        });
        skusCreated++;
      }
    }
  } else {
    logs.push('No Driver SKU MM Code spreadsheet or embedded MM Codes provided; SKU phase skipped.');
  }

  if (skuBulkOps.length > 0) {
    await skusCollection.bulkWrite(skuBulkOps, { ordered: true });
  }

  // Backfill parent product power when General Data omitted max input power but MM Code sheet supplied wattage
  if (productPowerBackfills.size > 0) {
    const backfillOps: any[] = [];
    for (const [prodId, wattVal] of productPowerBackfills.entries()) {
      backfillOps.push({
        updateOne: {
          filter: { _id: toObjectId(prodId), $or: [{ power: { $exists: false } }, { power: null }, { power: '' }] },
          update: {
            $set: {
              power: wattVal,
              'specifications.on_mode_power_w': wattVal,
              updatedAt: now,
            },
          },
        },
      });
    }
    if (backfillOps.length > 0) {
      await productsCollection.bulkWrite(backfillOps, { ordered: false });
    }
  }

  // ==========================================
  // PHASE 3: Sync Family -> Products relationships & Revalidate
  // ==========================================
  for (const familyId of touchedFamilyIds) {
    try {
      const famObjId = toObjectId(familyId);
      const [familyDoc, familyProducts] = await Promise.all([
        familiesCollection.findOne({ _id: famObjId }, { projection: { _id: 1, name: 1, products: 1 } }),
        productsCollection.find({ families: { $in: [famObjId, familyId] } }, { projection: { _id: 1 } }).toArray(),
      ]);
      if (!familyDoc) continue;

      const currentIds: string[] = ((familyDoc as any).products || []).map((v: any) =>
        String(typeof v === 'object' && v !== null ? v._id || v.id || v : v)
      );
      const merged = new Set<string>(currentIds);
      for (const p of familyProducts) merged.add(String(p._id));

      const nextArr = Array.from(merged);
      const unchanged =
        nextArr.length === currentIds.length && nextArr.every((id, idx) => id === currentIds[idx]);

      if (!unchanged) {
        await familiesCollection.updateOne(
          { _id: famObjId },
          { $set: { products: nextArr.map(id => toObjectId(id)), updatedAt: new Date() } }
        );
        logs.push(`Synchronized family "${(familyDoc as any).name}" (${nextArr.length} products).`);
      }
    } catch (err: any) {
      warnings.push(`Could not synchronize family "${familyId}": ${err.message}`);
    }
  }

  try {
    await revalidateFrontend(['/', '/products', '/families/[id]']);
  } catch {
    // Non-fatal
  }

  logs.push(
    `Driver Bulk Import completed: Products (Created: ${productsCreated}, Updated: ${productsUpdated}), SKUs (Created: ${skusCreated}, Updated: ${skusUpdated}).`
  );

  return {
    success: true,
    productsCreated,
    productsUpdated,
    skusCreated,
    skusUpdated,
    warnings,
    logs,
  };
}
