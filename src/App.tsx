import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { imageUrl, loadProductDetails, searchByImage, type ProductResult, type SearchResponse, type SimilarityItem, type StockSummary } from './api';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const GRID_OPTIONS = [3, 4, 5] as const;
const MODEL_COUNT_FORMAT = new Intl.NumberFormat('id-ID');
type GridColumns = typeof GRID_OPTIONS[number];
type ResponsiveColumns = 1 | 2 | GridColumns;
type GridPreference = GridColumns | null;
type Theme = 'light' | 'dark';

const ICONS = {
  camera: <><path d="M8 5.5 9.5 3h5L16 5.5h3A2 2 0 0 1 21 7.5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z" /><circle cx="12" cy="13" r="4" /></>,
  search: <><circle cx="10.5" cy="10.5" r="7.5" /><path d="m16 16 5 5" /></>,
  layers: <><path d="m12 3 10 6-10 6L2 9Z" /><path d="m3 14 9 6 9-6M3 10l9 6 9-6" /></>,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /></>,
  upload: <><path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
  moon: <path d="M20.7 13.4A8.8 8.8 0 0 1 10.6 3.3a9 9 0 1 0 10.1 10.1Z" />,
  left: <path d="m14 6-6 6 6 6" />,
  right: <path d="m10 6 6 6-6 6" />,
  close: <path d="m6 6 12 12M6 18 18 6" />,
};

function Icon({ name }: { name: keyof typeof ICONS }) {
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>;
}

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('pantes-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* A blocked storage API must not prevent rendering. */ }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getResponsiveColumns(): ResponsiveColumns {
  const width = window.innerWidth;
  if (width >= 1440) return 5;
  if (width >= 1200) return 4;
  if (width >= 960) return 3;
  if (width >= 600) return 2;
  return 1;
}

function subscribeToViewport(onChange: () => void) {
  window.addEventListener('resize', onChange, { passive: true });
  return () => window.removeEventListener('resize', onChange);
}

function scrollToResults(section: HTMLElement | null, block: 'start' | 'nearest' = 'start') {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  section?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block });
}

type ZoomImage = {
  src: string;
  alt: string;
};

function ImageFrame({ src, alt, className, loading = 'eager', onLoad, onError }: {
  src: string;
  alt: string;
  className: string;
  loading?: 'eager' | 'lazy';
  onLoad?: () => void;
  onError?: () => void;
}) {
  return (
    <span className="photo-surface">
      <img className={`photo-foreground ${className}`} src={src} alt={alt} loading={loading} decoding="async" draggable={false} onLoad={onLoad} onError={onError} />
    </span>
  );
}

function LayoutSwitcher({ columns, maxColumns, onChange }: {
  columns: ResponsiveColumns;
  maxColumns: ResponsiveColumns;
  onChange: (columns: GridColumns) => void;
}) {
  return (
    <div className="layout-control">
      <span className="layout-heading">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M3.5 12h17M12 3.5v17" />
        </svg>
        <span>Tata Letak</span>
      </span>
      <div className="layout-switcher" role="group" aria-label="Tata letak grid hasil pencarian di desktop">
        {GRID_OPTIONS.filter((count) => count <= maxColumns).map((count) => (
            <button
              key={count}
              type="button"
              className="layout-option"
              aria-label={`Grid ${count} kolom`}
              aria-describedby={`grid-tooltip-${count}`}
              aria-pressed={columns === count}
              onClick={() => onChange(count)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                {count === 5 ? (
                  <g fill="currentColor" stroke="none">
                    {Array.from({ length: 9 }, (_, index) => <circle key={index} cx={5 + (index % 3) * 7} cy={5 + Math.floor(index / 3) * 7} r="1.9" />)}
                  </g>
                ) : (
                  <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M3.5 12h17M12 3.5v17" /></>
                )}
              </svg>
              <span className="layout-option-label">{count} kolom</span>
              <span className="layout-tooltip" id={`grid-tooltip-${count}`} role="tooltip">Tampilan grid ({count} kolom)</span>
            </button>
        ))}
      </div>
    </div>
  );
}

function Pagination({ page, totalPages, disabled, compact, onChange }: {
  page: number;
  totalPages: number;
  disabled: boolean;
  compact: boolean;
  onChange: (page: number) => void;
}) {
  const pages = new Set([1, totalPages]);
  if (totalPages <= (compact ? 4 : 7)) {
    for (let index = 1; index <= totalPages; index += 1) pages.add(index);
  } else if (page <= (compact ? 2 : 4)) {
    for (let index = 1; index <= (compact ? 2 : 5); index += 1) pages.add(index);
  } else if (page >= totalPages - (compact ? 1 : 3)) {
    for (let index = totalPages - (compact ? 1 : 4); index <= totalPages; index += 1) pages.add(index);
  } else {
    for (let index = page - (compact ? 0 : 1); index <= page + (compact ? 0 : 1); index += 1) pages.add(index);
  }
  const sorted = Array.from(pages).sort((a, b) => a - b);
  return (
    <nav className="pagination" aria-label="Halaman hasil pencarian">
      <button className="pagination-arrow" type="button" aria-label="Halaman sebelumnya" disabled={disabled || page === 1} onClick={() => onChange(page - 1)}><Icon name="left" /></button>
      {sorted.map((number, index) => (
        <span className="pagination-slot" key={number}>
          {index > 0 && number - sorted[index - 1] > 1 ? <span className="pagination-gap" aria-hidden="true">...</span> : null}
          <button type="button" className="pagination-page" aria-label={`Halaman ${number}`} aria-current={page === number ? 'page' : undefined} disabled={disabled} onClick={() => onChange(number)}>{MODEL_COUNT_FORMAT.format(number)}</button>
        </span>
      ))}
      <button className="pagination-arrow" type="button" aria-label="Halaman berikutnya" disabled={disabled || page >= totalPages} onClick={() => onChange(page + 1)}><Icon name="right" /></button>
    </nav>
  );
}

function formatStock(value: number | null): string {
  return value === null ? 'Belum tersedia' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(value);
}

function SearchStockSummary({ summary, uploadPreview, onZoom }: {
  summary: StockSummary | null | undefined;
  uploadPreview: string | null;
  onZoom: (image: ZoomImage) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  if (!summary) return <p className="detail-pending">Ringkasan stok belum tersedia. Perbarui backend lalu ulangi pencarian.</p>;
  const representative = summary.representative;
  return (
    <section className="stock-summary" aria-label="Ringkasan stok model serupa">
      <div className="stock-summary-image">
        {uploadPreview && !imageFailed ? (
          <button type="button" className="image-zoom-trigger" aria-label="Perbesar foto upload di ringkasan" onClick={() => onZoom({ src: uploadPreview, alt: 'Foto yang diunggah untuk pencarian' })}>
            <ImageFrame src={uploadPreview} alt="Foto yang diunggah untuk pencarian" className="stock-model-image" onError={() => setImageFailed(true)} />
          </button>
        ) : <span className="stock-image-placeholder">Foto belum tersedia</span>}
      </div>
      <div className="stock-summary-name">
        <span className="stock-summary-label">Nama jenis</span>
        <h2>{representative ? representative.nama_jenis ?? 'Nama jenis belum tersedia' : 'Belum ada kecocokan dengan skor > 0,90'}</h2>
        <p>Foto pencarian yang diunggah</p>
      </div>
      <div className="stock-summary-total">
        <span className="summary-stat-icon"><Icon name="layers" /></span>
        <div><strong>{MODEL_COUNT_FORMAT.format(summary.total_stock)}</strong><span>Total stok model serupa</span></div>
      </div>
    </section>
  );
}

function ProductCard({ match, rank, product, detailsLoading, detailsUnavailable, onZoom }: {
  match: SimilarityItem;
  rank: number;
  product?: ProductResult;
  detailsLoading: boolean;
  detailsUnavailable: boolean;
  onZoom: (image: ZoomImage) => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const catalogImage = imageUrl(match.barcode_filename);
  const handleImageError = () => {
    setImageLoading(false);
    setImageFailed(true);
  };
  return (
    <article className="result-card">
      <div className="result-image-wrap" aria-busy={!imageFailed && imageLoading}>
        {imageFailed ? (
          <div className="image-fallback"><span>Gambar belum tersedia</span></div>
        ) : (
          <button
            className="image-zoom-trigger"
            type="button"
            aria-label={`Perbesar gambar barcode ${match.barcode_filename}`}
            onClick={() => onZoom({ src: catalogImage, alt: `Barang barcode ${match.barcode_filename}` })}
          >
            <ImageFrame className="result-image" src={catalogImage} alt={`Barang barcode ${match.barcode_filename}`} loading="lazy" onLoad={() => setImageLoading(false)} onError={handleImageError} />
          </button>
        )}
        {!imageFailed && imageLoading ? <div className="image-loading" aria-hidden="true"><span className="image-spinner" />Memuat gambar...</div> : null}
        <span className="rank-badge">#{String(rank).padStart(2, '0')}</span>
        <span className="similarity-badge" aria-label={`Skor kemiripan ${match.score.toFixed(2)}`} title="Skor kemiripan (cosine similarity)">
          {match.score.toFixed(2)}
        </span>
      </div>
      <div className="result-body">
        <div className="result-topline">
          <span className="eyebrow">BARCODE {match.barcode_filename}</span>
          <span className="score-badge">Model serupa</span>
        </div>
        {detailsLoading && !product ? <p className="detail-pending">Sedang membaca data barang di pusat...</p> : null}
        {!detailsLoading && product?.status === 'not_found' ? <p className="detail-pending">Barcode belum ditemukan di tm_barang pusat.</p> : null}
        {!detailsLoading && detailsUnavailable && !product ? <p className="detail-pending">Detail barang pusat belum dapat ditampilkan.</p> : null}
        {product?.items.map((item, index) => (
          <div className="catalog-item" key={`${match.barcode_filename}-${index}`}>
            <h3>{item.nama_jenis ?? 'Nama jenis belum tersedia'}</h3>
            <dl className="catalog-facts">
              <div><dt>Kode Jenis</dt><dd>{item.kode_dept ?? 'Belum tersedia'}</dd></div>
              <div><dt>Stok di pusat</dt><dd>{formatStock(item.stock_on_hand)}</dd></div>
            </dl>
          </div>
        ))}
        {product?.status === 'partial' ? <p className="detail-warning">Sebagian data barang belum tersedia atau belum dapat didekripsi.</p> : null}
        {product && product.total_items > product.items.length ? <p className="more-note">{product.total_items - product.items.length} catatan pusat lain tidak ditampilkan.</p> : null}
      </div>
    </article>
  );
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pageSize, setPageSize] = useState(10);
  const [gridPreference, setGridPreference] = useState<GridPreference>(null);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [currentPage, setCurrentPage] = useState(1);
  const responsiveColumns = useSyncExternalStore(subscribeToViewport, getResponsiveColumns);
  const gridColumns = gridPreference === null || gridPreference > responsiveColumns ? responsiveColumns : gridPreference;
  const [search, setSearch] = useState<SearchResponse | null>(null);
  const [products, setProducts] = useState<ProductResult[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [phase, setPhase] = useState<'idle' | 'searching' | 'loading_more'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [zoomImage, setZoomImage] = useState<ZoomImage | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const resultsSection = useRef<HTMLElement>(null);
  const stockSummaryArea = useRef<HTMLDivElement>(null);
  const requestVersion = useRef(0);
  const detailsInFlight = useRef(0);
  const resultPages = useRef(new Map<number, SearchResponse>());
  const productMap = new Map(products.map((product) => [product.barcode, product]));
  const hasSearch = search !== null;
  const visibleResults = resultPages.current.get(currentPage)?.results ?? search?.results ?? [];
  const totalPages = search?.total_results !== undefined
    ? Math.max(1, Math.ceil(search.total_results / pageSize))
    : Math.max(1, ...resultPages.current.keys(), currentPage + (search?.has_more ? 1 : 0));

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#141d18' : '#f7f5f1');
  }, [theme]);

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try { localStorage.setItem('pantes-theme', next); } catch { /* Theme still works without persistence. */ }
  }

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (!hasSearch) return;
    const frame = window.requestAnimationFrame(() => {
      scrollToResults(stockSummaryArea.current, 'nearest');
    });
    return () => window.cancelAnimationFrame(frame);
  }, [hasSearch]);

  useEffect(() => {
    if (!zoomImage) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomImage(null);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [zoomImage]);

  function chooseFile(candidate: File | null) {
    if (!candidate || phase !== 'idle') return;
    if (!ACCEPTED_TYPES.has(candidate.type) || candidate.size > MAX_UPLOAD_BYTES) {
      setError('Gunakan gambar JPG, PNG, atau WEBP maksimal 10 MB.');
      return;
    }
    setError(null);
    requestVersion.current += 1;
    setFile(candidate);
    setSearch(null);
    setCurrentPage(1);
    resultPages.current.clear();
    setProducts([]);
    detailsInFlight.current = 0;
    setDetailsLoading(false);
    setDetailsError(null);
  }

  function resetUpload() {
    if (phase !== 'idle') return;
    requestVersion.current += 1;
    setError(null);
    setFile(null);
    setPreview(null);
    setSearch(null);
    setCurrentPage(1);
    resultPages.current.clear();
    setProducts([]);
    detailsInFlight.current = 0;
    setDetailsLoading(false);
    setDetailsError(null);
    if (fileInput.current) fileInput.current.value = '';
    window.requestAnimationFrame(() => fileInput.current?.click());
  }

  function requestProductDetails(page: SearchResponse, version: number, replace: boolean) {
    if (page.results.length === 0) return;
    detailsInFlight.current += 1;
    setDetailsLoading(true);
    void loadProductDetails(page)
      .then((details) => {
        if (version !== requestVersion.current) return;
        setProducts((current) => {
          if (replace && current.length === 0) return details.results;
          const merged = new Map(current.map((product) => [product.barcode, product]));
          details.results.forEach((product) => merged.set(product.barcode, product));
          return Array.from(merged.values());
        });
      })
      .catch((failure) => {
        if (version === requestVersion.current) {
          setDetailsError(failure instanceof Error ? failure.message : 'Data barang pusat belum dapat dibaca.');
        }
      })
      .finally(() => {
        if (version !== requestVersion.current) return;
        detailsInFlight.current = Math.max(0, detailsInFlight.current - 1);
        setDetailsLoading(detailsInFlight.current > 0);
      });
  }

  function applyPageProducts(page: SearchResponse, version: number, replace: boolean) {
    if (!page.products) {
      requestProductDetails(page, version, replace);
      return;
    }
    setProducts((current) => {
      if (replace && current.length === 0) return page.products ?? [];
      const merged = new Map(current.map((product) => [product.barcode, product]));
      page.products?.forEach((product) => merged.set(product.barcode, product));
      return Array.from(merged.values());
    });
  }

  async function startSearch(selectedPageSize = pageSize) {
    if (!file || phase !== 'idle') return;
    const version = ++requestVersion.current;
    setError(null);
    setSearch(null);
    setCurrentPage(1);
    resultPages.current.clear();
    setProducts([]);
    detailsInFlight.current = 0;
    setDetailsLoading(false);
    setDetailsError(null);
    setPhase('searching');
    try {
      const similarity = await searchByImage(file, selectedPageSize, 0);
      if (version !== requestVersion.current) return;
      resultPages.current.set(1, similarity);
      setSearch(similarity);
      applyPageProducts(similarity, version, true);
    } catch (searchFailure) {
      setError(searchFailure instanceof Error ? searchFailure.message : 'Pencarian gagal.');
    } finally {
      if (version === requestVersion.current) setPhase('idle');
    }
  }

  async function loadMore(targetPage: number) {
    if (!file || !search || phase !== 'idle' || targetPage < 1 || targetPage > totalPages || targetPage === currentPage) return;
    setError(null);
    if (resultPages.current.has(targetPage)) {
      setCurrentPage(targetPage);
      window.requestAnimationFrame(() => scrollToResults(resultsSection.current));
      return;
    }
    const version = requestVersion.current;
    const nextOffset = (targetPage - 1) * pageSize;
    setDetailsError(null);
    setPhase('loading_more');
    try {
      const nextPage = await searchByImage(file, pageSize, nextOffset);
      if (version !== requestVersion.current) return;
      resultPages.current.set(targetPage, nextPage);
      setCurrentPage(targetPage);
      setSearch((current) => current ? {
        ...current,
        results: Array.from(new Map([...current.results, ...nextPage.results].map((match) => [match.barcode_filename, match])).values()),
        total_results: nextPage.total_results ?? current.total_results,
        stock_summary: nextPage.stock_summary ?? current.stock_summary,
        has_more: nextPage.has_more,
        next_offset: nextPage.next_offset,
      } : current);
      applyPageProducts(nextPage, version, false);
      window.requestAnimationFrame(() => scrollToResults(resultsSection.current));
    } catch (loadFailure) {
      if (version === requestVersion.current) {
        setError(loadFailure instanceof Error ? loadFailure.message : 'Model berikutnya gagal dimuat.');
      }
    } finally {
      if (version === requestVersion.current) setPhase('idle');
    }
  }

  function changePageSize(value: number) {
    setPageSize(value);
    if (search && file && phase === 'idle') {
      void startSearch(value);
    }
  }

  return (
    <div className="site-shell">
      <header className="site-header">
        <div className="brand-mark" aria-hidden="true"><span className="brand-inner" /></div>
        <div className="brand-text"><strong>PANTES</strong><span>VISUAL SEARCH</span></div>
        <button className="theme-toggle" type="button" aria-label={theme === 'light' ? 'Aktifkan tema gelap' : 'Aktifkan tema terang'} aria-pressed={theme === 'dark'} onClick={toggleTheme}><Icon name={theme === 'light' ? 'sun' : 'moon'} /></button>
      </header>

      <main className="container">
        <div className="search-stage">
        <section className="hero" aria-labelledby="page-title">
          <div className="hero-copy">
            <p className="section-kicker"><span className="kicker-line" /> CARI DARI SEBUAH FOTO</p>
            <h1 id="page-title">Kenali model.<br /><em>Temukan barangnya.</em></h1>
            <p className="hero-description">Unggah foto perhiasan, lalu temukan model katalog yang paling mendekati beserta barcode dan data barang dari pusat.</p>
            <ul className="hero-features">
              <li><span className="feature-icon"><Icon name="camera" /></span><div><strong>Unggah Foto</strong><span>Foto perhiasan Anda</span></div></li>
              <li><span className="feature-icon"><Icon name="search" /></span><div><strong>Pencocokan AI</strong><span>Temukan model serupa</span></div></li>
              <li><span className="feature-icon"><Icon name="layers" /></span><div><strong>Data Lengkap</strong><span>Barcode &amp; stok dari pusat</span></div></li>
            </ul>
          </div>

          <div className="search-panel">
            <div className="panel-heading"><span className="panel-icon"><Icon name="target" /></span><div><h2>Mulai pencarian</h2><p>JPG, PNG, atau WEBP hingga 10 MB</p></div></div>
            <input ref={fileInput} id="upload-image" type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" disabled={phase !== 'idle'} onChange={(event) => chooseFile(event.target.files?.[0] ?? null)} />
            <div className={`upload-zone ${preview ? 'has-image' : ''}`} aria-busy={phase !== 'idle'} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); chooseFile(event.dataTransfer.files?.[0] ?? null); }}>
              {preview ? (
                <button
                  className="upload-preview-zoom"
                  type="button"
                  aria-label="Perbesar foto yang dipilih"
                  onClick={() => {
                    setZoomImage({ src: preview, alt: 'Foto yang dipilih' });
                  }}
                >
                  <ImageFrame src={preview} alt="Foto yang dipilih" className="upload-preview" />
                </button>
              ) : null}
              {!preview ? <button className="upload-prompt" type="button" aria-label="Pilih foto perhiasan" disabled={phase !== 'idle'} onClick={() => fileInput.current?.click()}>
                <span className="upload-symbol"><Icon name="upload" /></span>
                <span>Seret &amp; letakkan gambar ke sini<br />atau klik untuk memilih file</span>
              </button> : null}
            </div>
            {file ? (
              <div className="chosen-file-row">
                <p className="chosen-file">Foto terpilih: <strong>{file.name}</strong></p>
                <button className="reset-upload-button" type="button" disabled={phase !== 'idle'} onClick={resetUpload}>Reset foto</button>
              </div>
            ) : null}
            <button className={`search-button${phase === 'searching' ? ' is-loading' : ''}`} type="button" disabled={!file || phase !== 'idle'} aria-busy={phase === 'searching'} onClick={() => void startSearch()}>{phase === 'searching' ? <><span className="button-spinner" aria-hidden="true" /><span>Mencari model serupa...</span></> : <><Icon name="search" /><span>Cari gambar serupa</span></>}</button>
            {error && !search ? <p className="error-box" role="alert">{error}</p> : null}
          </div>
        </section>
        {search ? (
            <div className="hero-results-area" ref={stockSummaryArea}>
              <SearchStockSummary key={preview ?? search.query_id} summary={search.stock_summary} uploadPreview={preview} onZoom={setZoomImage} />
            </div>
          ) : null}
        </div>

        <section ref={resultsSection} className="results-section" aria-labelledby="results-title">
          <div className="results-heading">
              <h2 id="results-title">Model yang mendekati</h2>
          </div>
          <div className="results-toolbar">
              <div className="results-summary">
                <div className={`results-meta${search ? ' has-results' : ''}`} role="status" aria-live="polite">
                  {search ? `${MODEL_COUNT_FORMAT.format(visibleResults.length)}${search.total_results === undefined ? '' : ` dari ${MODEL_COUNT_FORMAT.format(search.total_results)}`} model ditampilkan` : 'Hasil akan muncul di sini'}
                </div>
                {search ? <span className="results-order">Diurutkan berdasarkan kemiripan visual</span> : null}
              </div>
            {search ? (
              <div className="results-tools" aria-label="Pengaturan tampilan hasil">
                <div className="catalog-controls">
                  <label className="page-size-control" htmlFor="page-size">
                    <span className="visually-hidden">Jumlah hasil per halaman</span>
                    <span className="page-size-select">
                      <select id="page-size" value={pageSize} disabled={phase !== 'idle'} onChange={(event) => changePageSize(Number(event.target.value))}>
                        <option value={10}>10 per halaman</option><option value={20}>20 per halaman</option><option value={50}>50 per halaman</option>
                      </select>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                    </span>
                  </label>
                  <LayoutSwitcher columns={gridColumns} maxColumns={responsiveColumns} onChange={setGridPreference} />
                </div>
              </div>
            ) : null}
          </div>
          {phase !== 'idle' ? <div className="progress-notice" role="status"><span className="button-spinner" aria-hidden="true" />{phase === 'loading_more' ? 'Sedang memuat halaman hasil...' : 'Foto sedang diproses dan dibandingkan dengan katalog gambar...'}</div> : detailsLoading ? <div className="progress-notice details-progress" role="status">Data barang pusat sedang dimuat.</div> : null}
          {error && search ? <p className="error-box" role="alert">{error}</p> : null}
          {detailsError ? <div className="warning-box" role="alert">Data barang pusat belum tersedia: {detailsError}. Gambar dan barcode tetap ditampilkan.</div> : null}
          {visibleResults.length ? <div className="results-grid" data-columns={gridColumns} aria-busy={phase === 'loading_more'}>{visibleResults.map((match, index) => <ProductCard key={match.barcode_filename} match={match} rank={(currentPage - 1) * pageSize + index + 1} product={productMap.get(match.barcode_filename)} detailsLoading={detailsLoading} detailsUnavailable={detailsError !== null} onZoom={setZoomImage} />)}</div> : <div className="empty-results"><span className="empty-orbit"><Icon name="search" /></span><p>{search ? 'Belum ada model serupa dengan stok tersedia.' : 'Unggah foto untuk melihat rekomendasi model serupa di sini.'}</p></div>}
          {search && visibleResults.length > 0 ? <Pagination page={currentPage} totalPages={totalPages} disabled={phase !== 'idle'} compact={responsiveColumns <= 2} onChange={(page) => void loadMore(page)} /> : null}
        </section>
      </main>

      {zoomImage ? (
        <div className="image-lightbox" role="dialog" aria-modal="true" aria-label="Pratinjau gambar" onClick={() => setZoomImage(null)}>
          <button className="lightbox-close" type="button" aria-label="Tutup gambar" onClick={() => setZoomImage(null)}><Icon name="close" /></button>
          <img className="lightbox-image" src={zoomImage.src} alt={zoomImage.alt} onClick={(event) => event.stopPropagation()} />
        </div>
      ) : null}

      <footer className="site-footer"><span>PANTES VISUAL SEARCH</span><span>Pencarian visual dari katalog gambar lokal</span></footer>
    </div>
  );
}
