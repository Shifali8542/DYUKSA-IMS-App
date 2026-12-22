import { SCAN_BATCH_FIELD_KEYS, SCAN_BATCH_REQUIRED_KEYS, SCAN_LABEL_FIELDS } from '../constants';
import { normalizeDate } from './dateInput';
import type { Brand, ProductCreatePayload, ScanOnboardLabels, ScanOnboardingDraft } from '../types';
/** State of the scan product form: the 17 label fields, all text (category/unit are plain names the backend matches or creates). */
export interface ScanLabelForm {
  product_name: string; net_quantity: string; manufacturing_date: string; expiry_date: string; batch: string;
  gtin: string; barcode_raw: string; brand: string; mrp: string; pack_size: string; currency: string;
  sku: string; internal_code: string; manufacturer: string; variant: string;
  category: string; unit: string;
}

export type ScanLabelKey = keyof ScanLabelForm;
export type ScanLabelErrors = Partial<Record<ScanLabelKey, string>>;


const str = (v: unknown): string => (v == null ? '' : String(v).trim());
// manufacturing date given as month-year → 1st of the month; expiry → last day of the month
const mfg = (v: string) => normalizeDate(v, 'start');
const exp = (v: string) => normalizeDate(v, 'end');

/** Convert a typed date to YYYY-MM-DD when readable (used on blur); otherwise leave the text as typed. */
export function normalizeDateField(key: 'manufacturing_date' | 'expiry_date', value: string): string {
  return (key === 'expiry_date' ? exp(value) : mfg(value)) ?? value;
}

/** Smart default for the perishable toggle: ON when the scan read an expiry date, otherwise OFF. */
export function defaultBatchTracked(draft: ScanOnboardingDraft): boolean {
  return str(draft.expiry_date) !== '';
}

/** Initial form values from the draft (null → ''). */
export function draftToLabelForm(draft: ScanOnboardingDraft): ScanLabelForm {
  return {
    product_name: str(draft.product_name),
    net_quantity: str(draft.net_quantity),
    manufacturing_date: normalizeDateField('manufacturing_date', str(draft.manufacturing_date)),
    expiry_date: normalizeDateField('expiry_date', str(draft.expiry_date)),
    batch: str(draft.batch),
    gtin: str(draft.gtin),
    barcode_raw: str(draft.barcode_raw),
    brand: str(draft.brand),
    mrp: str(draft.mrp),
    pack_size: str(draft.pack_size),
    currency: str(draft.currency),
    sku: str(draft.sku),
    internal_code: str(draft.internal_code),
    manufacturer: str(draft.manufacturer),
    variant: str(draft.variant),
    category: str(draft.category),
    unit: str(draft.unit),
  };
}

/** Required-field + format checks. Empty object = valid. Date/batch fields are skipped when not batch-tracked. */
export function validateLabelForm(f: ScanLabelForm, batchTracked: boolean): ScanLabelErrors {
  const e: ScanLabelErrors = {};
  for (const { key, label, required } of SCAN_LABEL_FIELDS) {
    const isBatchField = SCAN_BATCH_FIELD_KEYS.includes(key);
    if (isBatchField && !batchTracked) continue;
    const needed = required || (batchTracked && SCAN_BATCH_REQUIRED_KEYS.includes(key));
    const v = f[key as ScanLabelKey];
    if (needed && (v == null || str(v) === '')) e[key as ScanLabelKey] = `${label} is required`;
  }

  if (!e.net_quantity && (isNaN(Number(f.net_quantity)) || Number(f.net_quantity) <= 0)) e.net_quantity = 'Enter a valid quantity';
  if (f.mrp.trim() && (isNaN(Number(f.mrp)) || Number(f.mrp) < 0)) e.mrp = 'Enter a valid price';

  if (!batchTracked) return e;

  const m = e.manufacturing_date ? null : mfg(f.manufacturing_date);
  const x = e.expiry_date ? null : exp(f.expiry_date);
  if (!e.manufacturing_date && !m) e.manufacturing_date = 'Enter a valid date, e.g. 16/10/2023';
  if (!e.expiry_date && !x) e.expiry_date = 'Enter a valid date, e.g. 13/10/2029';
  if (m && x && x < m) e.expiry_date = 'Expiry must be after manufacturing date';
  return e;
}

/** Product create payload. The form has no cost price, so it is sent as 0; selling price comes from MRP. */
export function buildProductPayload(f: ScanLabelForm, brands: Brand[]): ProductCreatePayload {
  const brandName = f.brand.trim().toLowerCase();
  const brandId = brandName ? brands.find((b) => b.name.toLowerCase() === brandName)?.id ?? null : null;
  return {
    name: f.product_name.trim(),
    sku: f.sku.trim(),
    category_text: f.category.trim(),
    unit_text: f.unit.trim(),
    brand: brandId,
    cost_price: '0',
    selling_price: f.mrp.trim() || '0',
    reorder_level: '0',
    barcode: f.barcode_raw.trim() || f.gtin.trim() || undefined,
  };
}

/** The 17 final labels for POST /scanning/:id/onboard/ (blanks → null; date/batch → null when not batch-tracked). */
export function buildOnboardLabels(f: ScanLabelForm, batchTracked: boolean): ScanOnboardLabels {
  return {
    gtin: str(f.gtin),
    barcode_raw: str(f.barcode_raw),
    sku: str(f.sku),
    internal_code: str(f.internal_code),
    product_name: str(f.product_name),
    brand: str(f.brand),
    manufacturer: str(f.manufacturer),
    category: str(f.category),
    variant: str(f.variant),
    net_quantity: str(f.net_quantity),
    unit: str(f.unit),
    pack_size: str(f.pack_size),
    mrp: str(f.mrp),
    currency: str(f.currency),
    manufacturing_date: batchTracked ? str(mfg(f.manufacturing_date) ?? f.manufacturing_date) : '',
    expiry_date: batchTracked ? str(exp(f.expiry_date) ?? f.expiry_date) : '',
    batch: batchTracked ? str(f.batch) : '',
  };
}

/** New product id from the create-product response. The API wraps the product under `data`
 *  (body.data.id); handles one extra level of wrapping or a bare product too. Null if not found. */
export function extractProductId(res: any): number | null {
  const candidates = [res?.id, res?.data?.id, res?.data?.data?.id];
  for (const c of candidates) {
    const n = Number(c);
    if (c != null && Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

/** Labels the onboard endpoint rejects when blank (400 "These fields are required"). Returns the blank ones. */
export function missingOnboardLabels(labels: ScanOnboardLabels): string[] {
  return (['product_name', 'net_quantity'] as const).filter((k) => !String(labels[k] ?? '').trim());
}

/** Readable cause of a failed onboard call, e.g. "400 PRODUCT_NOT_FOUND: Product not found". */
export function describeOnboardError(err: any): string {
  const status = err?.response?.status;
  const d = err?.response?.data;
  if (status == null) return err?.message ?? 'No response from server';
  const code = d?.error?.code ?? d?.code;
  const msg = d?.error?.message ?? d?.message;
  const detail = d?.error?.detail ?? d?.detail;
  const detailText = detail ? (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '';
    return [status, code, [msg, detailText].filter(Boolean).join(' — ')].filter(Boolean).join(' ').replace(/^(\d+ [A-Z_]+) /, '$1: ');
}

/** A date/batch field is visible only when the product is batch-tracked; every other field is always visible. */
export function isFieldVisible(key: string, batchTracked: boolean): boolean {
  return batchTracked || !SCAN_BATCH_FIELD_KEYS.includes(key);
}

/** Whether the field must be filled right now (same rule as validateLabelForm). */
export function isFieldRequired(key: string, batchTracked: boolean): boolean {
  if (!isFieldVisible(key, batchTracked)) return false;
  const def = SCAN_LABEL_FIELDS.find((f) => f.key === key);
  return !!def?.required || (batchTracked && SCAN_BATCH_REQUIRED_KEYS.includes(key));
}

/** How many of the currently required fields are filled — drives the progress bar. */
export function requiredProgress(f: ScanLabelForm, batchTracked: boolean): { done: number; total: number } {
  const keys = SCAN_LABEL_FIELDS.map((d) => d.key).filter((k) => isFieldRequired(k, batchTracked));
  return { total: keys.length, done: keys.filter((k) => str(f[k as ScanLabelKey]) !== '').length };
}