export const ORDER_STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  confirmed: 'Confirmed',
  packed: 'Packed',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const PO_STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  approved: 'Approved',
  sent: 'Sent',
  partially_received: 'Partial',
  received: 'Received',
  cancelled: 'Cancelled',
};

export const DISPATCH_STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  approved: 'Approved',
  dispatched: 'Dispatched',
  delivered: 'Delivered',
  returned: 'Returned',
};

export const TRANSFER_STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const INVOICE_STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  finalized: 'Finalized',
  partially_paid: 'Partially Paid',
  paid: 'Paid',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cash: 'Cash',
  card: 'Card',
  upi: 'UPI',
  bank: 'Bank Transfer',
  cheque: 'Cheque',
};

export const NOTIFICATION_TYPE_LABEL: Record<string, string> = {
  low_stock: 'Low Stock',
  order_confirmed: 'Order Confirmed',
  order_delivered: 'Order Delivered',
  po_received: 'Stock Received',
  transfer_done: 'Transfer Done',
  invoice_overdue: 'Invoice Overdue',
  general: 'General',
};

// ── Scanning status labels 
export const SCAN_STATUS_LABEL: Record<string, string> = {
  pending: 'Processing…',
  processing: 'Processing…',
  IDENTIFIED: 'Product Found',
  IDENTIFIED_OCR: 'Product Found (Label Text)',
  MULTIPLE_CODES: 'Multiple Codes Found',
  MULTIPLE_PRODUCTS: 'Multiple Matches Found',
  NO_IDENTIFIER: 'No Barcode/Label Detected',
  INVALID_IMAGE: 'Invalid Image',
  ERROR: 'Scan Failed',
};

// ── Scanning tuning values (timings in ms) — one place to change them
export const SCAN_CONFIG = {
  // Polling GET /scanning/<id>/ until the scan is no longer "pending"
  POLL_INTERVAL_MS: 1000,   // first polls — known products come back in well under a second
  POLL_SLOW_INTERVAL_MS: 2000,   // after POLL_SLOW_AFTER_MS — OCR takes ~2–4s
  POLL_SLOW_AFTER_MS: 5000,
  POLL_TIMEOUT_MS: 30000,  // single photo (~8s OCR + one-time model load); failures now arrive as status ERROR
  POLL_TIMEOUT_PER_EXTRA_PHOTO_MS: 10000, // backend OCR is ~8s per image → 4 photos ≈ 60s
  MAX_SCAN_PHOTOS: 5,      // client-side cap for one multi-angle scan
  // Photo capture (backend asked for 0.85–0.9 because OCR can't recover lost detail)     
  CAPTURE_QUALITY: 0.9,
  CAPTURE_RETRY_DELAY_MS: 300,
  CAMERA_SWITCH_DELAY_MS: 300,
  // Live barcode → photo/OCR auto fallback
  AUTO_FALLBACK_ENABLED: false,  // false = after Start Scanning the user chooses Scan Now / Multi-angle (no automatic photo)
  AUTO_FALLBACK_MS: 2500,
  AUTO_RETRY_COOLDOWN_MS: 4000,   // backend asked for 3–5s between automatic calls
  MAX_AUTO_ATTEMPTS: 3,
  // Review queue "pick a product" search
  PRODUCT_SEARCH_DEBOUNCE_MS: 300,
  PRODUCT_SEARCH_PAGE_SIZE: 20,
} as const;

// ── Scan draft → product form: backend draft._meta.needs_review key → form field key
export const SCAN_DRAFT_REVIEW_FIELD_MAP: Record<string, string> = {
  product_name: 'name',
  gtin: 'barcode',
  barcode_raw: 'barcode',
  mrp: 'selling_price',
  brand: 'brand',
  category: 'category',
  unit: 'unit',
  hsn_code: 'hsn_code',
};

// ── Product form field labels used in the scan-draft notice
export const PRODUCT_FIELD_LABEL: Record<string, string> = {
  name: 'Product name', barcode: 'Barcode', selling_price: 'Selling price',
  hsn_code: 'HSN code', brand: 'Brand', category: 'Category', unit: 'Unit',
};

// ── Read-only label details shown on the scan product form (draft key → label)
export const SCAN_LABEL_DETAIL_FIELDS = [
  { key: 'pack_size', label: 'Pack size' },
  { key: 'batch', label: 'Batch no.' },
  { key: 'manufacturing_date', label: 'Manufacturing date' },
  { key: 'expiry_date', label: 'Expiry date' },
] as const;

// ── Scan product form: the 17 label fields (order = display order). `key` matches the backend label key,
// so draft._meta.needs_review can be used directly to highlight a field.
export type ScanLabelFieldKind = 'text' | 'number' | 'date';
export interface ScanLabelFieldDef { key: string; label: string; kind: ScanLabelFieldKind; required: boolean; placeholder?: string }

export const SCAN_LABEL_FIELDS: readonly ScanLabelFieldDef[] = [
  { key: 'product_name', label: 'Product name', kind: 'text', required: true, placeholder: 'e.g. Nixe Tuna in Sunflower Oil' },
  { key: 'category', label: 'Category', kind: 'text', required: true, placeholder: 'e.g. Canned Food' },
  { key: 'unit', label: 'Unit', kind: 'text', required: true, placeholder: 'e.g. g, kg, ml, pcs' },
  { key: 'net_quantity', label: 'Net quantity', kind: 'number', required: true, placeholder: 'e.g. 150' },
  { key: 'manufacturing_date', label: 'Manufacturing date', kind: 'date', required: true, placeholder: 'DD/MM/YYYY' },
  { key: 'expiry_date', label: 'Expiry date', kind: 'date', required: true, placeholder: 'DD/MM/YYYY' },
  { key: 'batch', label: 'Batch / Lot no.', kind: 'text', required: false, placeholder: 'e.g. L2345' },
  { key: 'gtin', label: 'GTIN', kind: 'text', required: false },
  { key: 'barcode_raw', label: 'Barcode', kind: 'text', required: false },
  { key: 'brand', label: 'Brand', kind: 'text', required: false },
  { key: 'mrp', label: 'MRP / Price', kind: 'number', required: false, placeholder: '0.00' },
  { key: 'pack_size', label: 'Pack size', kind: 'text', required: false, placeholder: 'e.g. 1' },
  { key: 'currency', label: 'Currency', kind: 'text', required: false, placeholder: 'INR' },
  { key: 'sku', label: 'SKU', kind: 'text', required: false },
  { key: 'internal_code', label: 'Internal code', kind: 'text', required: false },
  { key: 'manufacturer', label: 'Manufacturer', kind: 'text', required: false },
  { key: 'variant', label: 'Variant', kind: 'text', required: false },
] as const;

// ── Scan form layout: the 17 fields grouped into sections. Each inner array is one row (2 keys = side by side).
export interface ScanLabelSectionDef {
  id: string; title: string; icon: string;
  rows: readonly (readonly string[])[];
  batch?: boolean;         // holds the perishable toggle; its rows show only when the toggle is ON
  collapsible?: boolean;   // starts collapsed unless a field in it already has a value
}
export const SCAN_LABEL_SECTIONS: readonly ScanLabelSectionDef[] = [
  { id: 'basic', title: 'Product details',      icon: '📦', rows: [['product_name'], ['category', 'brand'], ['net_quantity', 'unit']] },
  { id: 'batch', title: 'Expiry & batch',       icon: '⏳', rows: [['manufacturing_date', 'expiry_date'], ['batch']], batch: true },
  { id: 'price', title: 'Price & packaging',    icon: '🏷️', rows: [['mrp', 'currency'], ['pack_size', 'variant']] },
  { id: 'codes', title: 'Codes & manufacturer', icon: '🔖', rows: [['gtin'], ['barcode_raw'], ['sku', 'internal_code'], ['manufacturer']], collapsible: true },
] as const;

// ── Fields that only apply to perishable / batch-tracked products (hidden when the toggle is OFF).
// manufacturing_date and expiry_date are required only while the toggle is ON; batch is always optional.
export const SCAN_BATCH_FIELD_KEYS: readonly string[] = ['manufacturing_date', 'expiry_date', 'batch'];
export const SCAN_BATCH_REQUIRED_KEYS: readonly string[] = ['manufacturing_date', 'expiry_date'];


// ── Unit spellings the scan may return → the symbol used in the Unit dropdown (key: lower-case, letters/digits only)
export const SCAN_UNIT_ALIASES: Record<string, string> = {
  gm: 'g', gms: 'g', gram: 'g', grams: 'g', gr: 'g',
  kgs: 'kg', kilogram: 'kg', kilograms: 'kg', kilo: 'kg',
  milligram: 'mg', milligrams: 'mg',
  ltr: 'l', ltrs: 'l', lt: 'l', liter: 'l', litre: 'l', liters: 'l', litres: 'l',
  millilitre: 'ml', milliliter: 'ml', millilitres: 'ml', milliliters: 'ml', mls: 'ml',
  pc: 'pcs', piece: 'pcs', pieces: 'pcs', nos: 'pcs',
};

// ── Scanning outcome labels
export const SCAN_OUTCOME_LABEL: Record<string, string> = {
  MATCHED: 'Matched',
  POSSIBLE_MATCH: 'Possible Match',
  NEW_PRODUCT: 'New Product',
  NEEDS_REVIEW: 'Needs Review',
};

// ── Role Labels
export const IMS_ROLE_LABELS: Record<string, string> = {
  ims_admin: 'IMS Admin',
  warehouse_mgr: 'Warehouse Manager',
  branch_manager: 'Branch Manager',
  procurement_manager: 'Procurement Manager',
  inventory_controller: 'Inventory Controller',
  receiving_staff: 'Receiving Staff',
  quality_inspector: 'Quality Inspector',
  picker: 'Picker',
  packer: 'Packer',
  dispatcher: 'Dispatcher',
  fleet_manager: 'Fleet Manager',
  driver: 'Driver',
  ims_sales_exec: 'Sales Executive',
  order_manager: 'Order Manager',
  ims_customer_support: 'Customer Support',
  ims_billing_exec: 'Billing Executive',
  ims_accountant: 'Accountant',
  employee: 'Employee',
  // Legacy codes 
  sales_executive: 'Sales Executive',
  accountant: 'Accountant',
};

export function getRoleLabel(roleCode: string): string {
  return IMS_ROLE_LABELS[roleCode] ?? roleCode;
}

export const PAGE_SIZE = 20;

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'dyuksa_access_token',
  REFRESH_TOKEN: 'dyuksa_refresh_token',
  WORKSPACE_ID: 'dyuksa_workspace_id',
  THEME_MODE: 'dyuksa_theme_mode',
  ONBOARDING: 'dyuksa_onboarding_done',
} as const;

export const RETURN_STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  approved: 'Approved',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const DISPOSITION_LABEL: Record<string, string> = {
  inspection: 'Under Inspection',
  restock: 'Restock',
  damaged: 'Damaged',
  scrap: 'Scrap',
};

export const DISPOSITION_ICON: Record<string, string> = {
  inspection: '🔍',
  restock: '📥',
  damaged: '💥',
  scrap: '🗑️',
};

export const MOVEMENT_TYPE_ICON: Record<string, string> = {
  receipt: '📥',
  adjustment_in: '➕',
  return: '🔄',
  transfer_in: '📦',
  dispatch: '🚚',
  delivery: '✅',
  adjustment_out: '➖',
  reservation: '🔒',
  release: '🔓',
  damage: '💥',
  transfer_out: '📤',
};

export const MOVEMENT_TYPE_COLOR: Record<string, { bg: string; text: string }> = {
  receipt: { bg: '#ECFDF5', text: '#10B981' },
  adjustment_in: { bg: '#ECFDF5', text: '#10B981' },
  return: { bg: '#EFF6FF', text: '#3B82F6' },
  transfer_in: { bg: '#EFF6FF', text: '#3B82F6' },
  dispatch: { bg: '#FFFBEB', text: '#F59E0B' },
  delivery: { bg: '#FFFBEB', text: '#F59E0B' },
  adjustment_out: { bg: '#FEE2E2', text: '#DC2626' },
  reservation: { bg: '#F5F3FF', text: '#6366F1' },
  release: { bg: '#F5F3FF', text: '#6366F1' },
  damage: { bg: '#FEE2E2', text: '#DC2626' },
  transfer_out: { bg: '#FEE2E2', text: '#DC2626' },
};

export const MOVEMENT_TYPE_LABEL: Record<string, string> = {
  receipt: 'Receipt',
  adjustment_in: 'Adjustment In',
  adjustment_out: 'Adjustment Out',
  reservation: 'Reservation',
  release: 'Release',
  dispatch: 'Dispatch',
  delivery: 'Delivery',
  return: 'Return',
  damage: 'Damage',
  transfer_out: 'Transfer Out',
  transfer_in: 'Transfer In',
};