import type {
  BootstrapPayload,
  Executive,
  MediaAlbum,
  MerchItem,
  PreorderOrderSummary,
  BatchSummaryRow,
  SiteSettings,
} from '../types/site';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export function fetchBootstrap(): Promise<BootstrapPayload> {
  return requestJson<BootstrapPayload>(`/api/bootstrap?t=${Date.now()}`);
}

export type RegistrationCategory = 'UNDERGRADUATE' | 'ALUMNI' | 'NON-CFITE' | 'BULK';

export interface RegisterRequest {
  category: RegistrationCategory;
  fullName: string;
  whatsappNumber: string;
  email: string;
  sector?: string;
  chapter?: string;
  gender?: 'Female' | 'Male' | '';
  level?: string;
  medicalIssues?: string;
  delegateCount?: string;
  proofOfPaymentUrl?: string;
  proofOfPaymentName?: string;
  statusOrLevel: string;
  sessionPreference: string;
}

export interface RegisterResponse {
  id: number;
  fullName: string;
  category?: RegistrationCategory;
  eventName: string;
  eventDateWat: string | null;
  venue: string | null;
  whatsappGroupUrl: string;
}

export function submitRegistration(payload: RegisterRequest): Promise<RegisterResponse> {
  return requestJson<RegisterResponse>('/api/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface PreorderRequest {
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  paymentReference?: string;
  paymentReceiptUrl?: string;
  paymentReceiptName?: string;
  items: Array<{
    merchItemId: number;
    size: string;
    color: string;
    quantity: number;
  }>;
}

export interface PreorderResponse {
  orderCode: string;
  totalNgn: number;
  status: string;
  pickupLocation: string;
  pickupWindow: string;
  merchContactWhatsapp: string;
  sizeChangeNote: string;
}

export function submitPreorder(payload: PreorderRequest): Promise<PreorderResponse> {
  return requestJson<PreorderResponse>('/api/preorders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface AdminOverviewResponse {
  settings: SiteSettings | null;
  copy: Record<string, string>;
  merch: MerchItem[];
  executives: Executive[];
  albums: MediaAlbum[];
  registrations: Array<Record<string, unknown>>;
  orders: PreorderOrderSummary[];
  batchSummary: BatchSummaryRow[];
}

export function fetchAdminOverview(token: string): Promise<AdminOverviewResponse> {
  return requestJson<AdminOverviewResponse>('/api/admin/overview', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export function saveAdminSettings(token: string, patch: Partial<SiteSettings>) {
  return requestJson<{ settings: SiteSettings }>('/api/admin/settings', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(patch),
  });
}

export function saveAdminCopy(token: string, entries: Record<string, string>) {
  return requestJson<{ ok: boolean }>('/api/admin/copy', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ entries }),
  });
}

export function updateOrderStatus(token: string, orderCode: string, status: string) {
  return requestJson<{ ok: boolean }>('/api/admin/orders/status', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ orderCode, status }),
  });
}

export function requestAdminUploadUrl(
  token: string,
  payload: { filename: string; contentType: string; folder: string; fileSizeBytes: number },
) {
  return requestJson<{ ok: boolean; uploadUrl: string; publicUrl: string; r2Key: string }>(
    '/api/admin/upload-url',
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    },
  );
}

export function uploadFileDirectToR2(
  uploadUrl: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', file.type);

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && onProgress) {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`R2 rejected upload (${xhr.status}). Check R2 bucket CORS policy.`));
    };
    xhr.onerror = () =>
      reject(
        new Error(
          'Upload blocked by network or R2 CORS policy. Ensure your site origin is allowed for PUT in Cloudflare R2 Settings -> CORS Policy.',
        ),
      );
    xhr.send(file);
  });
}

export function uploadAdminImage(
  token: string,
  payload: { dataUrl: string; folder: string; filename: string },
) {
  return requestJson<{ ok: boolean; publicUrl: string; r2Key: string }>('/api/admin/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export function saveAdminMerch(
  token: string,
  method: 'POST' | 'PUT' | 'DELETE',
  payload: Record<string, unknown>,
) {
  return requestJson<{ ok: boolean; id?: number }>('/api/admin/merch', {
    method,
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export function saveAdminExecutive(
  token: string,
  method: 'POST' | 'PUT' | 'DELETE',
  payload: Record<string, unknown>,
) {
  return requestJson<{ ok: boolean; id?: number }>('/api/admin/executives', {
    method,
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export function saveAdminAlbum(
  token: string,
  method: 'POST' | 'PUT' | 'DELETE',
  payload: Record<string, unknown>,
) {
  return requestJson<{ ok: boolean; id?: number }>('/api/admin/albums', {
    method,
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}

export function saveAdminMediaItem(
  token: string,
  method: 'POST' | 'PUT' | 'DELETE',
  payload: Record<string, unknown>,
) {
  return requestJson<{ ok: boolean; id?: number }>('/api/admin/media-items', {
    method,
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}
