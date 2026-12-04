export type SimilarityItem = { barcode_filename: string; score: number };
export type SearchResponse = {
  query_id: string;
  latency_ms: number;
  model_version: string;
  index_version: string;
  results: SimilarityItem[];
  total_results?: number;
  page_size: number;
  offset: number;
  has_more: boolean;
  next_offset: number | null;
  similarity_threshold: number;
  products?: ProductResult[] | null;
  stock_summary?: StockSummary | null;
};

export type CatalogItem = {
  kode_dept: string | null;
  nama_jenis: string | null;
  stock_on_hand: number | null;
};
export type ProductResult = {
  barcode: string;
  status: 'ok' | 'partial' | 'not_found';
  items: CatalogItem[];
  total_items: number;
  total_stock?: number;
};
export type StockSummary = {
  total_stock: number;
  representative: {
    barcode_filename: string;
    nama_jenis: string | null;
    score: number;
  } | null;
};
export type ProductDetailsResponse = {
  query_id: string | null;
  requested_count: number;
  deduplicated_count: number;
  results: ProductResult[];
};

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8002').replace(/\/$/, '');

async function request<T>(path: string, init: RequestInit, timeoutMs: number): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { ...init, signal: controller.signal });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const message = body?.error ?? body?.detail ?? `Server merespons ${response.status}`;
      throw new Error(typeof message === 'string' ? message : 'Permintaan tidak dapat diproses.');
    }
    return await response.json() as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('Proses terlalu lama. Coba lagi.');
    }
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

export function searchByImage(file: File, pageSize: number, offset = 0): Promise<SearchResponse> {
  const form = new FormData();
  form.append('image', file);
  form.append('page_size', String(pageSize));
  form.append('offset', String(offset));
  return request('/v1/search-by-image', { method: 'POST', body: form }, 90_000);
}

export function loadProductDetails(search: SearchResponse): Promise<ProductDetailsResponse> {
  return request('/v1/product-details', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query_id: search.query_id,
      barcodes: search.results.map((item) => item.barcode_filename),
    }),
  }, 35_000);
}

export function imageUrl(barcode: string): string {
  return `${API_BASE_URL}/v1/catalog-image/${encodeURIComponent(barcode)}`;
}
