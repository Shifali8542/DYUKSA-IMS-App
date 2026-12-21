import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { tokenStorage } from '../utils/tokenStorage';
import type {
  LoginResponse, RefreshResponse, DashboardData, Product, ProductCreatePayload, ProductImage, ProductStockResponse, StockAdjustmentPayload, StockAdjustmentResponse, Warehouse, SalesOrder, CreateOrderPayload,
  PurchaseOrder, Invoice, InvoicePayment, InvoiceSettings, Notification, Customer, CustomerCreatePayload, Supplier, Category, Brand, Unit, PaginatedResponse, IMSResponse, User, SalesReturn, PurchaseReturn,
    DispatchNote, StockMovement, Batch, LowStockItem, InvoiceRow, InvoiceExtractResult, InvoiceImportSummary, SalesReportRow, SalesReportSummary, InventoryReportRow, PurchaseReportRow, PurchaseReportSummary, WarehouseTransfer,
  ImsDirectoryUser, ScanRequest, StartScanResponse, ReviewQueueItem, ResolveReviewPayload, ScanOnboardPayload, ScanUploadFile,
} from '../types';

const CENTRAL_URL = process.env.EXPO_PUBLIC_CENTRAL_URL;
const IMS_URL = process.env.EXPO_PUBLIC_IMS_URL;
if (!CENTRAL_URL || !IMS_URL) {
  throw new Error('Missing EXPO_PUBLIC_CENTRAL_URL or EXPO_PUBLIC_IMS_URL in .env');
}

// const CENTRAL_URL = process.env.EXPO_PUBLIC_CENTRAL_URL || 'https://www.dyuksa.com';
// const IMS_URL = process.env.EXPO_PUBLIC_IMS_URL || 'http://172.24.246.68:8000';

// ── Axios instances
export const centralClient = axios.create({
  baseURL: CENTRAL_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

export const imsClient = axios.create({
  baseURL: IMS_URL,
  timeout: 15000,
});

// ── Session expiry: lets the app go back to Login when the session can't be refreshed
let onSessionExpired: () => void = () => { };
export function setOnSessionExpired(fn: () => void) { onSessionExpired = fn; }

// ── Request interceptor: attach Bearer token 
imsClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await tokenStorage.getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  const wsId = await tokenStorage.getWorkspaceId();
  if (wsId) config.headers['X-Workspace-ID'] = wsId;
  const isFormData = config.data instanceof FormData
    || (config.data && config.data.constructor && config.data.constructor.name === 'FormData');
  if (!isFormData) {
    config.headers['Content-Type'] = config.headers['Content-Type'] || 'application/json';
  } else {
    // Let axios/RN set multipart boundary automatically
    delete config.headers['Content-Type'];
  }
  return config;
});

// ── Response interceptor
let isRefreshing = false;
let pendingQueue: Array<(token: string | null) => void> = [];

function resolveQueue(token: string | null) {
  pendingQueue.forEach((cb) => cb(token));
  pendingQueue = [];
}

imsClient.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const orig = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    if (error.response?.status === 401 && orig && !orig._retry) {
      const refresh = await tokenStorage.getRefreshToken();
      if (!refresh) { await tokenStorage.clear(); onSessionExpired(); return Promise.reject(error); }
      orig._retry = true;
      if (isRefreshing) {
        return new Promise((res, rej) => {
          pendingQueue.push((t) => t
            ? (orig.headers.Authorization = `Bearer ${t}`, res(imsClient(orig)))
            : rej(error));
        });
      }
      isRefreshing = true;
      try {
        const { data } = await centralClient.post<RefreshResponse>('/api/v1/auth/refresh/', { refresh });
        await tokenStorage.setAccessToken(data.access);
        resolveQueue(data.access);
        orig.headers.Authorization = `Bearer ${data.access}`;
        return imsClient(orig);
      } catch (e) { resolveQueue(null); await tokenStorage.clear(); onSessionExpired(); return Promise.reject(e); }
      finally { isRefreshing = false; }
    }
    return Promise.reject(error);
  }
);


// AUTH — Central

export const AuthApi = {
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const { data } = await centralClient.post<LoginResponse>('/api/v1/auth/login/', { username, password });
    return data;
  },
  logout: async (refresh: string): Promise<void> => {
    await centralClient.post('/api/v1/auth/logout/', { refresh });
  },
  forgotPassword: async (email: string): Promise<void> => {
    await centralClient.post('/api/v1/auth/forgot-password/', { email });
  },
  verifyOtp: async (email: string, otp: string): Promise<void> => {
    await centralClient.post('/api/v1/auth/verify-otp/', { email, otp });
  },
  setNewPassword: async (email: string, otp: string, password: string): Promise<void> => {
    await centralClient.post('/api/v1/auth/set-new-password/', { email, otp, password });
  },
};


// DASHBOARD — /api/v1/reports/
export const DashboardApi = {
  getSummary: async (): Promise<DashboardData> => {
    const { data } = await imsClient.get<IMSResponse<DashboardData>>('/api/v1/reports/dashboard/');
    return data.data;
  },
  getLowStockProducts: async (limit = 5): Promise<LowStockItem[]> => {
    const { data } = await imsClient.get<IMSResponse<any>>(
      `/api/v1/reports/inventory/?low_stock=true&page_size=${limit}`
    );
    return data.data?.results ?? [];
  },
};


// REPORTS — /api/v1/reports/
export const ReportApi = {
  getSalesReport: async (params?: {
    date_from?: string; date_to?: string;
    warehouse?: number; page?: number;
  }): Promise<{ results: SalesReportRow[]; summary: SalesReportSummary; count: number }> => {
    const { data } = await imsClient.get<IMSResponse<any>>('/api/v1/reports/sales/', { params });
    return data.data;
  },

  getInventoryReport: async (params?: {
    warehouse?: number; category?: number;
    low_stock?: boolean; page?: number;
  }): Promise<{ results: InventoryReportRow[]; total_stock_value: string; count: number }> => {
    const { data } = await imsClient.get<IMSResponse<any>>('/api/v1/reports/inventory/', { params });
    return { ...data.data, total_stock_value: data.data.total_stock_value ?? '0' };
  },

  getPurchaseReport: async (params?: {
    date_from?: string; date_to?: string;
    supplier?: number; page?: number;
   }): Promise<{ results: PurchaseReportRow[]; summary: PurchaseReportSummary; count: number }> => {
    const { data } = await imsClient.get<IMSResponse<any>>('/api/v1/reports/purchase/', { params });
    return data.data;
  },
};

// PRODUCT — /api/v1/products/
export const ProductApi = {
  getProducts: async (params?: {
    search?: string; category?: number; brand?: number;
    is_active?: boolean; low_stock?: boolean; ordering?: string; page?: number; page_size?: number;
  }): Promise<PaginatedResponse<Product>> => {
    const { data } = await imsClient.get('/api/v1/products/', { params });
    return data;
  },

  getProduct: async (id: number): Promise<Product> => {
    const { data } = await imsClient.get(`/api/v1/products/${id}/`);
    return data.data ?? data;
  },

  getProductStock: async (id: number): Promise<ProductStockResponse> => {
    const { data } = await imsClient.get(`/api/v1/products/${id}/stock/`);
    return data.data ?? data;
  },

  createProduct: async (payload: ProductCreatePayload): Promise<Product> => {
    const { data } = await imsClient.post('/api/v1/products/', payload);
    return data.data ?? data;
  },

  updateProduct: async (id: number, payload: Partial<ProductCreatePayload>): Promise<Product> => {
    const { data } = await imsClient.patch(`/api/v1/products/${id}/`, payload);
    return data.data ?? data;
  },

  deleteProduct: async (id: number): Promise<void> => {
    await imsClient.delete(`/api/v1/products/${id}/`).catch((e) => {
      if (e?.response?.status === 204) return;
      throw e;
    });
  },
  extractDocument: async (file: { uri: string; name: string; type: string }): Promise<InvoiceExtractResult> => {
    // fetch is used because axios breaks with RN file URIs
    const form = new FormData();
    form.append('file', file as any);
    const token = await tokenStorage.getAccessToken();
    const wsId = await tokenStorage.getWorkspaceId();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (wsId) headers['X-Workspace-ID'] = wsId;
    const response = await fetch(`${IMS_URL}/api/v1/products/extract-document/`, { method: 'POST', headers, body: form });
    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw { response: { status: response.status, data: errBody }, message: errBody?.error?.message || response.statusText };
    }
    const data = await response.json();
    return data.data ?? data;
  },
  importInvoice: async (payload: {
    rows: Pick<InvoiceRow, 'name' | 'sku' | 'quantity' | 'cost_price' | 'tax_rate'>[];
    warehouse: number | null;
    reference: string;
    dry_run: boolean;
  }): Promise<InvoiceImportSummary> => {
    const { data } = await imsClient.post('/api/v1/products/import-invoice/', payload);
    return data.data ?? data;
  },
  deleteProducts: async (ids: number[]): Promise<{ done: number; failed: number }> => {
    let done = 0;
    for (let i = 0; i < ids.length; i += 5) {
      const res = await Promise.allSettled(ids.slice(i, i + 5).map((id) => ProductApi.deleteProduct(id)));
      done += res.filter((r) => r.status === 'fulfilled').length;
    }
    return { done, failed: ids.length - done };
  },
  getBatches: async (productId: number): Promise<Batch[]> => {
    const { data } = await imsClient.get(`/api/v1/products/${productId}/batches/`);
    return data.data ?? data;
  },

  addBatch: async (productId: number, payload: {
    batch_number: string; warehouse: number; quantity: string;
    manufacturing_date?: string; expiry_date?: string;
  }): Promise<Batch> => {
    const { data } = await imsClient.post(`/api/v1/products/${productId}/batches/add/`, payload);
    return data.data ?? data;
  },

  generateBarcode: async (id: number): Promise<{ barcode: string; generated: boolean }> => {
    const { data } = await imsClient.post(`/api/v1/products/${id}/generate-barcode/`);
    return data.data ?? data;
  },

  getStockMovements: async (productId: number, page = 1): Promise<PaginatedResponse<StockMovement>> => {
    const { data } = await imsClient.get('/api/v1/stock-movements/', {
      params: { product: productId, ordering: '-created_at', page, page_size: 20 },
    });
    return data;
  },

  getAllStockMovements: async (params?: {
    movement_type?: string; warehouse?: number;
    search?: string; page?: number;
  }): Promise<PaginatedResponse<StockMovement>> => {
    const { data } = await imsClient.get('/api/v1/stock-movements/', {
      params: { ordering: '-created_at', page_size: 25, ...params },
    });
    return data;
  },
};


// PRODUCT IMAGES — /api/v1/products/:id/images/
export const ProductImageApi = {
  getImages: async (productId: number): Promise<ProductImage[]> => {
    const { data } = await imsClient.get(`/api/v1/products/${productId}/images/`);
    return data.data ?? data;
  },

  upload: async (
    productId: number,
    file: { uri: string; name: string; type: string },
    opts?: { alt_text?: string; sort_order?: number; is_primary?: boolean },
  ): Promise<ProductImage> => {
    // Use fetch instead of axios — axios breaks with RN FormData file URIs
    const form = new FormData();
    form.append('image', file as any);
    if (opts?.alt_text) form.append('alt_text', opts.alt_text);
    if (opts?.sort_order != null) form.append('sort_order', String(opts.sort_order));
    if (opts?.is_primary) form.append('is_primary', 'true');

    const token = await tokenStorage.getAccessToken();
    const wsId = await tokenStorage.getWorkspaceId();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (wsId) headers['X-Workspace-ID'] = wsId;

    const response = await fetch(`${IMS_URL}/api/v1/products/${productId}/images/`, {
      method: 'POST',
      headers,
      body: form,
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw { response: { status: response.status, data: errBody }, message: errBody?.error?.message || response.statusText };
    }

    const data = await response.json();
    return data.data ?? data;
  },

  update: async (
    productId: number,
    imageId: number,
    payload: { alt_text?: string; sort_order?: number; is_primary?: boolean },
  ): Promise<ProductImage> => {
    const { data } = await imsClient.patch(
      `/api/v1/products/${productId}/images/${imageId}/`,
      payload,
    );
    return data.data ?? data;
  },

  delete: async (productId: number, imageId: number): Promise<void> => {
    await imsClient.delete(`/api/v1/products/${productId}/images/${imageId}/`);
  },

  reorder: async (productId: number, order: number[]): Promise<void> => {
    await imsClient.post(`/api/v1/products/${productId}/images/reorder/`, { order });
  },
};


export const InvoiceApi = {
  getInvoices: async (params?: {
    status?: string; search?: string; page?: number;
  }): Promise<PaginatedResponse<Invoice>> => {
    const { data } = await imsClient.get('/api/v1/invoices/', { params });
    return data;
  },

  createInvoice: async (payload: {
    customer: number;
    invoice_date: string;
    due_date: string;
    notes?: string;
    items: { product: number; description: string; quantity: string; unit_price: string; discount: string; tax_rate: string }[];
  }): Promise<Invoice> => {
    const { data } = await imsClient.post('/api/v1/invoices/', payload);
    return data.data ?? data;
  },
  getInvoice: async (id: number): Promise<Invoice> => {
    const { data } = await imsClient.get(`/api/v1/invoices/${id}/`);
    return data.data ?? data;
  },


  recordPayment: async (invoiceId: number, payload: {
    amount: string; payment_date: string; method: string;
    transaction_reference?: string; notes?: string;
  }): Promise<InvoicePayment> => {
    const { data } = await imsClient.post(`/api/v1/invoices/${invoiceId}/record-payment/`, payload);
    return data.data ?? data;
  },
};

export const InvoiceSettingsApi = {
  getSettings: async (): Promise<InvoiceSettings> => {
    const { data } = await imsClient.get('/api/v1/invoices/settings/');
    return data.data ?? data;
  },

  updateSettings: async (payload: Partial<InvoiceSettings>): Promise<InvoiceSettings> => {
    const settings = await InvoiceSettingsApi.getSettings();
    const { data } = await imsClient.put(
      `/api/v1/invoices/settings/${settings.organisation}/`,
      payload,
    );
    return data.data ?? data;
  },
};

export const DispatchApi = {
  getDispatches: async (params?: {
    status?: string; search?: string; page?: number; dispatched_today?: boolean;
  }): Promise<PaginatedResponse<DispatchNote>> => {
    const { data } = await imsClient.get('/api/v1/dispatch/', { params });
    return data;
  },

  getDispatch: async (id: number): Promise<DispatchNote> => {
    const { data } = await imsClient.get(`/api/v1/dispatch/${id}/`);
    return data.data ?? data;
  },

  createDispatch: async (payload: {
    order: number; warehouse: number; delivery_address?: string; carrier?: string; notes?: string;
  }): Promise<DispatchNote> => {
    const { data } = await imsClient.post('/api/v1/dispatch/', payload);
    return data.data ?? data;
  },

  transition: async (id: number, payload: {
    status: string; tracking_number?: string; carrier?: string;
  }): Promise<DispatchNote> => {
    const { data } = await imsClient.post(`/api/v1/dispatch/${id}/transition/`, payload);
    return data.data ?? data;
  },
};

// INVENTORY — /api/v1/inventory/
export const InventoryApi = {
  adjustStock: async (payload: StockAdjustmentPayload): Promise<StockAdjustmentResponse> => {
    const { data } = await imsClient.post('/api/v1/inventory/adjust/', payload);
    return data.data ?? data;
  },
};


// CATEGORY — /api/v1/categories/
export const CategoryApi = {
  getCategories: async (): Promise<Category[]> => {
    const { data } = await imsClient.get('/api/v1/categories/');
    return data.results ?? data.data ?? data;
  },

  createCategory: async (payload: { name: string; parent?: number }): Promise<Category> => {
    const base = payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const slug = `${base}-${Date.now().toString(36)}`;
    const { data } = await imsClient.post('/api/v1/categories/', { ...payload, slug });
    return data.data ?? data;
  },

  deleteCategory: async (id: number): Promise<void> => {
    await imsClient.delete(`/api/v1/categories/${id}/`);
  },
};


// BRAND — /api/v1/brands/
export const BrandApi = {
  getBrands: async (): Promise<Brand[]> => {
    const { data } = await imsClient.get('/api/v1/brands/');
    return data.results ?? data.data ?? data;
  },

  createBrand: async (payload: { name: string }): Promise<Brand> => {
    const { data } = await imsClient.post('/api/v1/brands/', payload);
    return data.data ?? data;
  },

  deleteBrand: async (id: number): Promise<void> => {
    await imsClient.delete(`/api/v1/brands/${id}/`);
  },
};


// UNIT — /api/v1/units/
export const UnitApi = {
  getUnits: async (): Promise<Unit[]> => {
    const { data } = await imsClient.get('/api/v1/units/');
    return data.results ?? data.data ?? data;
  },

  createUnit: async (payload: { name: string; symbol: string }): Promise<Unit> => {
    const { data } = await imsClient.post('/api/v1/units/', { ...payload, decimal_places: 0 });
    return data.data ?? data;
  },

  deleteUnit: async (id: number): Promise<void> => {
    await imsClient.delete(`/api/v1/units/${id}/`);
  },
};


// WAREHOUSE — /api/v1/warehouses/
export const WarehouseApi = {
  getWarehouses: async (params?: { search?: string; is_active?: boolean }): Promise<Warehouse[]> => {
    const { data } = await imsClient.get('/api/v1/warehouses/', { params });
    return data.data ?? data.results ?? data;
  },

  createWarehouse: async (payload: { name: string; code: string; address?: string; city?: string; state?: string; pincode?: string; capacity?: number }): Promise<Warehouse> => {
    const { data } = await imsClient.post('/api/v1/warehouses/', payload);
    return data.data ?? data;
  },
};


// WAREHOUSE TRANSFERS — /api/v1/warehouse-transfers/
export const WarehouseTransferApi = {
  list: async (params?: {
    status?: string; search?: string; page?: number;
  }): Promise<PaginatedResponse<WarehouseTransfer>> => {
    const { data } = await imsClient.get('/api/v1/warehouse-transfers/', { params });
    return data;
  },

  get: async (id: number): Promise<WarehouseTransfer> => {
    const { data } = await imsClient.get(`/api/v1/warehouse-transfers/${id}/`);
    return data.data ?? data;
  },

  create: async (payload: {
    source_warehouse: number;
    destination_warehouse: number;
    notes?: string;
    items: { product: number; quantity: string }[];
  }): Promise<WarehouseTransfer> => {
    const { data } = await imsClient.post('/api/v1/warehouse-transfers/', payload);
    return data.data ?? data;
  },

  complete: async (id: number): Promise<WarehouseTransfer> => {
    const { data } = await imsClient.post(`/api/v1/warehouse-transfers/${id}/complete/`);
    return data.data ?? data;
  },

  cancel: async (id: number, reason?: string): Promise<WarehouseTransfer> => {
    const { data } = await imsClient.post(`/api/v1/warehouse-transfers/${id}/cancel/`, { reason });
    return data.data ?? data;
  },
};

// ORDERS — /api/v1/orders/
export const OrderApi = {
  getSalesOrders: async (params?: {
    status?: string; search?: string; warehouse?: number;
    date_from?: string; date_to?: string; page?: number;
  }): Promise<PaginatedResponse<SalesOrder>> => {
    const { data } = await imsClient.get('/api/v1/orders/', { params });
    return data;
  },

  getSalesOrder: async (id: number): Promise<SalesOrder> => {
    const { data } = await imsClient.get(`/api/v1/orders/${id}/`);
    return data.data ?? data;
  },

  createOrder: async (payload: CreateOrderPayload): Promise<SalesOrder> => {
    const { data } = await imsClient.post('/api/v1/orders/', payload);
    return data.data ?? data;
  },

  confirmOrder: async (id: number): Promise<SalesOrder> => {
    const { data } = await imsClient.post(`/api/v1/orders/${id}/confirm/`);
    return data.data ?? data;
  },

  cancelOrder: async (id: number, reason?: string): Promise<SalesOrder> => {
    const { data } = await imsClient.post(`/api/v1/orders/${id}/cancel/`, { reason });
    return data.data ?? data;
  },

  generateInvoice: async (orderId: number): Promise<any> => {
    const today = new Date().toISOString().split('T')[0];
    let dueDays = 30; // fallback if settings can't be loaded
    try {
      dueDays = (await InvoiceSettingsApi.getSettings()).default_due_days || 30;
    } catch { /* keep fallback */ }
    const due = new Date(Date.now() + dueDays * 86400000).toISOString().split('T')[0];
    const { data } = await imsClient.post('/api/v1/invoices/from-order/', {
      sales_order_id: orderId,
      invoice_date: today,
      due_date: due,
    });
    return data.data ?? data;
  },

  getPurchaseOrders: async (params?: {
    status?: string; supplier?: number; page?: number;
  }): Promise<PaginatedResponse<PurchaseOrder>> => {
    const { data } = await imsClient.get('/api/v1/purchase-orders/', { params });
    return data;
  },

  getPurchaseOrder: async (id: number): Promise<PurchaseOrder> => {
    const { data } = await imsClient.get(`/api/v1/purchase-orders/${id}/`);
    return data.data ?? data;
  },

  createPurchaseOrder: async (payload: {
    supplier_id: number; warehouse_id: number; order_date: string;
    expected_date?: string; notes?: string;
    items: { product_id: number; quantity: number; unit_price: number; tax_rate: number }[];
  }): Promise<PurchaseOrder> => {
    const { data } = await imsClient.post('/api/v1/purchase-orders/', payload);
    return data.data ?? data;
  },

  transitionPO: async (id: number, status: string, reason?: string): Promise<PurchaseOrder> => {
    const { data } = await imsClient.post(`/api/v1/purchase-orders/${id}/transition/`, { status, reason });
    return data.data ?? data;
  },

  receivePO: async (id: number, items: { item_id: number; received_quantity: number }[]): Promise<PurchaseOrder> => {
    const { data } = await imsClient.post(`/api/v1/purchase-orders/${id}/receive/`, { items });
    return data.data ?? data;
  },

  getSuppliers: async (params?: { search?: string }): Promise<Supplier[]> => {
    const { data } = await imsClient.get('/api/v1/suppliers/', { params });
    return data.results ?? data.data ?? data;
  },

  createSupplier: async (payload: {
    code: string; name: string; contact_name?: string; email?: string;
    phone?: string; tax_number?: string; address?: string; city?: string;
    state?: string; pincode?: string; payment_terms?: string;
  }): Promise<Supplier> => {
    const { data } = await imsClient.post('/api/v1/suppliers/', payload);
    return data.data ?? data;
  },
};


// NOTIFICATIONS — /api/v1/notifications/
export const NotificationApi = {
  getNotifications: async (params?: {
    status?: string; page?: number;
  }): Promise<PaginatedResponse<Notification>> => {
    const { data } = await imsClient.get('/api/v1/notifications/', { params });
    return data;
  },

  markRead: async (ids?: number[]): Promise<void> => {
    await imsClient.post('/api/v1/notifications/mark-read/', ids?.length ? { ids } : {});
  },
};

// CUSTOMER — /api/v1/customers/
export const CustomerApi = {
  getCustomers: async (params?: { search?: string }): Promise<PaginatedResponse<Customer>> => {
    const { data } = await imsClient.get('/api/v1/customers/', { params });
    return data;
  },

  getCustomer: async (id: number): Promise<Customer> => {
    const { data } = await imsClient.get(`/api/v1/customers/${id}/`);
    return data.data ?? data;
  },

  createCustomer: async (payload: CustomerCreatePayload): Promise<Customer> => {
    const { data } = await imsClient.post('/api/v1/customers/', payload);
    return data.data ?? data;
  },

  updateCustomer: async (id: number, payload: Partial<CustomerCreatePayload>): Promise<Customer> => {
    const { data } = await imsClient.patch(`/api/v1/customers/${id}/`, payload);
    return data.data ?? data;
  },
};

// USER — /api/v1/users/
export const UserApi = {
  getMe: async (): Promise<User> => {
    const { data } = await imsClient.get<IMSResponse<User>>('/api/v1/users/me/');
    return data.data;
  },
  // Admin-only. IMS backend proxies Central's /internal/ims-users/ (token stays server-side).
  getDirectory: async (): Promise<ImsDirectoryUser[]> => {
    const { data } = await imsClient.get('/api/v1/users/central-directory/');
    const list = Array.isArray(data) ? data : data?.data;
    return Array.isArray(list) ? list : [];
  },
};


// SCANNING — /api/v1/scanning/ (photo-based barcode/QR/label identification)
export const ScanningApi = {
  // One or more photos of the same product — sent as the repeated `images` field (backend merges what it reads from each).
  startScan: async (files: ScanUploadFile | ScanUploadFile[]): Promise<StartScanResponse> => {
    // fetch is used because axios breaks with RN file URIs (same as ProductImageApi.upload)
    const form = new FormData();
    for (const file of Array.isArray(files) ? files : [files]) form.append('images', file as any);
    const token = await tokenStorage.getAccessToken();
    const wsId = await tokenStorage.getWorkspaceId();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (wsId) headers['X-Workspace-ID'] = wsId;
    const response = await fetch(`${IMS_URL}/api/v1/scanning/`, { method: 'POST', headers, body: form });
    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw { response: { status: response.status, data: errBody }, message: errBody?.error?.message || response.statusText };
    }
    const data = await response.json();
    return data.data;
  },

  // GET /api/v1/scanning/:id/ — poll for the scan result.
  // Status jumps straight from "pending" to a final value (no "processing" step) —
  // callers must apply their own timeout (backend has no SLA on worker completion).
  getScan: async (id: number): Promise<ScanRequest> => {
    const { data } = await imsClient.get<IMSResponse<ScanRequest>>(`/api/v1/scanning/${id}/`);
    return data.data;
  },

  // GET /api/v1/scanning/ — recent scans. NOT paginated: flat array, max 100 rows, newest first.
  listScans: async (params?: { needs_review?: boolean }): Promise<ScanRequest[]> => {
    const { data } = await imsClient.get<IMSResponse<ScanRequest[]>>('/api/v1/scanning/', { params });
    return data.data ?? [];
  },

  // GET /api/v1/scanning/review/ — unresolved review-queue items.
  listReviewQueue: async (): Promise<ReviewQueueItem[]> => {
    const { data } = await imsClient.get<IMSResponse<ReviewQueueItem[]>>('/api/v1/scanning/review/');
    return data.data ?? [];
  },

   // Review item id for a scan. Uses scan.review_id when the poll response carries it; until the
  // backend ships that field, falls back to finding the scan in GET /review/ (ReviewItem is 1:1 with ScanRequest).
  findReviewIdForScan: async (scan: Pick<ScanRequest, 'id' | 'review_id'>): Promise<number | null> => {
    if (scan.review_id) return scan.review_id;
    const queue = await ScanningApi.listReviewQueue();
    return queue.find((r) => r.scan_request?.id === scan.id)?.id ?? null;
  },

    // POST /api/v1/scanning/review/:id/resolve/ — send exactly ONE of: confirm | product_id | corrected_identifier
  resolveReview: async (id: number, payload: ResolveReviewPayload): Promise<ReviewQueueItem> => {
    const { data } = await imsClient.post<IMSResponse<ReviewQueueItem>>(`/api/v1/scanning/review/${id}/resolve/`, payload);
    return data.data;
  },

  // POST /api/v1/scanning/:id/onboard/ — after the product is created, send the final 17 labels + product_id
  // (stores the real image + ground-truth labels for the training dataset).
  onboardScan: async (scanId: number, payload: ScanOnboardPayload): Promise<{ scan_id: number }> => {
    const { data } = await imsClient.post<IMSResponse<{ scan_id: number }>>(`/api/v1/scanning/${scanId}/onboard/`, payload);
    return data.data;
  },
};


// SALES RETURNS — /api/v1/sales-returns/

export const SalesReturnApi = {
  list: async (params?: {
    status?: string; search?: string; page?: number;
  }): Promise<PaginatedResponse<SalesReturn>> => {
    const { data } = await imsClient.get('/api/v1/sales-returns/', { params });
    return data;
  },

  get: async (id: number): Promise<SalesReturn> => {
    const { data } = await imsClient.get(`/api/v1/sales-returns/${id}/`);
    return data.data ?? data;
  },

  create: async (payload: {
    sales_order_id: number; customer_id: number; warehouse_id: number;
    return_date: string; reason: string; notes?: string;
    items: { product_id: number; quantity: string; unit_price: string; disposition: string }[];
  }): Promise<SalesReturn> => {
    const { data } = await imsClient.post('/api/v1/sales-returns/', payload);
    return data.data ?? data;
  },

  approve: async (id: number): Promise<SalesReturn> => {
    const { data } = await imsClient.post(`/api/v1/sales-returns/${id}/approve/`);
    return data.data ?? data;
  },

  processRefund: async (id: number, payload: {
    amount: string; method: string; reference?: string;
  }): Promise<SalesReturn> => {
    const { data } = await imsClient.post(`/api/v1/sales-returns/${id}/process-refund/`, payload);
    return data.data ?? data;
  },
};

// PURCHASE RETURNS — /api/v1/purchase-returns/
export const PurchaseReturnApi = {
  list: async (params?: {
    status?: string; search?: string; page?: number;
  }): Promise<PaginatedResponse<PurchaseReturn>> => {
    const { data } = await imsClient.get('/api/v1/purchase-returns/', { params });
    return data;
  },

  get: async (id: number): Promise<PurchaseReturn> => {
    const { data } = await imsClient.get(`/api/v1/purchase-returns/${id}/`);
    return data.data ?? data;
  },

  create: async (payload: {
    purchase_order_id: number; supplier_id: number; warehouse_id: number;
    return_date: string; reason: string; notes?: string;
    items: { product_id: number; quantity: string; unit_price: string }[];
  }): Promise<PurchaseReturn> => {
    const { data } = await imsClient.post('/api/v1/purchase-returns/', payload);
    return data.data ?? data;
  },

  approve: async (id: number): Promise<PurchaseReturn> => {
    const { data } = await imsClient.post(`/api/v1/purchase-returns/${id}/approve/`);
    return data.data ?? data;
  },
};