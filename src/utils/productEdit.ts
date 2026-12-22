import { draftToLabelForm, type ScanLabelErrors, type ScanLabelForm } from './scanOnboarding';
import type { Brand, Category, Product, Unit } from '../types';

/** Fields a stored product can actually hold — only these are required when editing. */
export const PRODUCT_EDIT_REQUIRED = ['product_name', 'category', 'unit'] as const;
const LABEL: Record<string, string> = { product_name: 'Product name', category: 'Category', unit: 'Unit' };

const s = (v: unknown): string => (v == null ? '' : String(v).trim());
const key = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '');

/** Fill the scan-form fields from a stored product (name, SKU, barcode, category, brand, unit, selling price → MRP). */
export function productToLabelForm(p: Product, categories: Category[], brands: Brand[], units: Unit[]): ScanLabelForm {
  return {
    ...draftToLabelForm({}),   // every field starts empty
    product_name: s(p.name),
    sku: s(p.sku),
    barcode_raw: s(p.barcode),
    category: s(p.category_name ?? categories.find((c) => c.id === p.category)?.name),
    brand: s(p.brand_name ?? brands.find((b) => b.id === p.brand)?.name),
    unit: s(p.unit_symbol ?? units.find((u) => u.id === p.unit)?.symbol),
    mrp: s(p.selling_price),
  };
}

/** Id of the existing record whose name (or symbol) equals the typed text; null when there is none. */
export function findIdByText(items: Array<{ id: number; name: string; symbol?: string }>, text: string): number | null {
  const k = key(text);
  if (!k) return null;
  return items.find((i) => key(i.name) === k || (!!i.symbol && key(i.symbol) === k))?.id ?? null;
}

/** Required-field + price checks for the edit screen. Empty object = valid. */
export function validateEditForm(f: ScanLabelForm): ScanLabelErrors {
  const e: ScanLabelErrors = {};
  for (const k of PRODUCT_EDIT_REQUIRED) if (!s(f[k])) e[k] = `${LABEL[k]} is required`;
  if (f.mrp.trim() && (isNaN(Number(f.mrp)) || Number(f.mrp) < 0)) e.mrp = 'Enter a valid price';
  return e;
}

/** How many required fields are filled — drives the progress bar. */
export function editProgress(f: ScanLabelForm): { done: number; total: number } {
  return { total: PRODUCT_EDIT_REQUIRED.length, done: PRODUCT_EDIT_REQUIRED.filter((k) => s(f[k]) !== '').length };
}