import { SCAN_LABEL_FIELDS } from '../constants';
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
const orNull = (v: unknown): string | null => str(v) || null;
// manufacturing date given as month-year → 1st of the month; expiry → last day of the month
const mfg = (v: string) => normalizeDate(v, 'start');
const exp = (v: string) => normalizeDate(v, 'end');

/** Convert a typed date to YYYY-MM-DD when readable (used on blur); otherwise leave the text as typed. */
export function normalizeDateField(key: 'manufacturing_date' | 'expiry_date', value: string): string {
  return (key === 'expiry_date' ? exp(value) : mfg(value)) ?? value;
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

/** Required-field + format checks. Empty object = valid. */
export function validateLabelForm(f: ScanLabelForm): ScanLabelErrors {
  const e: ScanLabelErrors = {};
  for (const { key, label, required } of SCAN_LABEL_FIELDS) {
    const v = f[key as ScanLabelKey];
    if (required && (v == null || str(v) === '')) e[key as ScanLabelKey] = `${label} is required`;
  }

  if (!e.net_quantity && (isNaN(Number(f.net_quantity)) || Number(f.net_quantity) <= 0)) e.net_quantity = 'Enter a valid quantity';
  if (f.mrp.trim() && (isNaN(Number(f.mrp)) || Number(f.mrp) < 0)) e.mrp = 'Enter a valid price';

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

/** The 17 final labels for POST /scanning/:id/onboard/ (blanks → null). */
export function buildOnboardLabels(f: ScanLabelForm): ScanOnboardLabels {
  return {
    gtin: orNull(f.gtin),
    barcode_raw: orNull(f.barcode_raw),
    sku: orNull(f.sku),
    internal_code: orNull(f.internal_code),
    product_name: str(f.product_name),
    brand: orNull(f.brand),
    manufacturer: orNull(f.manufacturer),
    category: str(f.category),
    variant: orNull(f.variant),
    net_quantity: str(f.net_quantity),
    unit: str(f.unit),
    pack_size: orNull(f.pack_size),
    mrp: orNull(f.mrp),
    currency: orNull(f.currency),
    manufacturing_date: mfg(f.manufacturing_date) ?? str(f.manufacturing_date),
    expiry_date: exp(f.expiry_date) ?? str(f.expiry_date),
    batch: str(f.batch),
  };
}