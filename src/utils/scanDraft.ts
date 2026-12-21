import { SCAN_DRAFT_REVIEW_FIELD_MAP } from '../constants';
import type { ScanFormDraft, ScanOnboardingDraft, ScanProductDraft, ScanRequest } from '../types';

/** Bundle a finished scan into the param ProductForm needs to pre-fill itself. */
export function toScanProductDraft(scan: ScanRequest): ScanProductDraft {
  return {
        scanId: scan.id,
    reviewId: scan.review_id ?? null,
    draft: scan.onboarding_draft ?? {},
  };
}

/** A barcode decoded on-device (no backend scan): open the scan form with only the barcode/GTIN pre-filled. */
export function barcodeToScanFormDraft(barcode: string): ScanFormDraft {
  return { scanId: null, reviewId: null, draft: { gtin: barcode, barcode_raw: barcode } };
}

/** Plain-text draft fields → product form fields. FK fields (brand/category/unit) are matched separately. */
export function draftToFormValues(draft: ScanOnboardingDraft) {
  const values: { name?: string; barcode?: string; selling_price?: string; hsn_code?: string } = {};
  if (draft.product_name) values.name = draft.product_name;
  const code = draft.barcode_raw || draft.gtin;
  if (code) values.barcode = code;
  if (draft.mrp != null) values.selling_price = String(draft.mrp);
  if (draft.custom?.hsn_code) values.hsn_code = String(draft.custom.hsn_code);
  return values;
}


/** Form field keys the OCR is least sure about (to highlight in the form). */
export function draftReviewFields(draft: ScanOnboardingDraft): string[] {
  const mapped = (draft._meta?.needs_review ?? [])
    .map((key) => SCAN_DRAFT_REVIEW_FIELD_MAP[key])
    .filter((f): f is string => !!f);
  return Array.from(new Set(mapped));
}

/** Lower-case, drop punctuation/spaces and a trailing plural "s" so "Canned Foods" ≈ "canned food". */
const matchKey = (v: string) => {
  const k = v.toLowerCase().replace(/[^a-z0-9]+/g, '');
  return k.length > 3 ? k.replace(/s$/, '') : k;
};

/**
 * The draft gives brand/category/unit as plain text — match it (case-insensitive, plural/punctuation-tolerant)
 * to an existing record's name or symbol. `aliases` maps spellings to a canonical one (e.g. "gms" → "g").
 * No match → null, so the dropdown stays empty for the user to pick.
 */
export function matchIdByName(
  items: Array<{ id: number; name: string; symbol?: string }>,
  text?: string | null,
  aliases?: Record<string, string>,
): number | null {
  const raw = text?.trim().toLowerCase();
  if (!raw) return null;
  const needles = new Set([matchKey(raw)]);
  const alias = aliases?.[raw.replace(/[^a-z0-9]+/g, '')];
  if (alias) needles.add(matchKey(alias));

  const hit = items.find((i) => needles.has(matchKey(i.name)) || (!!i.symbol && needles.has(matchKey(i.symbol))));
  return hit ? hit.id : null;
}