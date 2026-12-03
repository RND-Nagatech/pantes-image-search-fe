import { useEffect, useRef, useState } from 'react';
import { imageUrl, loadProductDetails, searchByImage, type ProductResult, type SearchResponse, type SimilarityItem } from './api';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const GRID_OPTIONS = [3, 4, 5] as const;
type GridColumns = typeof GRID_OPTIONS[number];

type ZoomImage = {
  src: string;
  alt: string;
};

function ImageWithBackdrop({ src, alt, className, loading = 'eager', onError }: {
  src: string;
  alt: string;
  className: string;
  loading?: 'eager' | 'lazy';
  onError?: () => void;
}) {
  return (
    <span className="photo-surface">
      <img className="photo-backdrop" src={src} alt="" aria-hidden="true" loading={loading} decoding="async" draggable={false} />
      <img className={`photo-foreground ${className}`} src={src} alt={alt} loading={loading} decoding="async" draggable={false} onError={onError} />
    </span>
  );
}

function LayoutSwitcher({ columns, onChange }: {
  columns: GridColumns;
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
        {GRID_OPTIONS.map((count) => (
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

function formatStock(value: number | null): string {
  return value === null ? 'Belum tersedia' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(value);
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
  const catalogImage = imageUrl(match.barcode_filename);
  return (
    <article className="result-card">
      <div className="result-image-wrap">
        {imageFailed ? (
          <div className="image-fallback"><span>Gambar belum tersedia</span></div>
        ) : (
          <button
            className="image-zoom-trigger"
            type="button"
            aria-label={`Perbesar gambar barcode ${match.barcode_filename}`}
            onClick={() => onZoom({ src: catalogImage, alt: `Barang barcode ${match.barcode_filename}` })}
          >
            <ImageWithBackdrop className="result-image" src={catalogImage} alt={`Barang barcode ${match.barcode_filename}`} loading="lazy" onError={() => setImageFailed(true)} />
          </button>
        )}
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
  const [gridColumns, setGridColumns] = useState<GridColumns>(3);
  const [search, setSearch] = useState<SearchResponse | null>(null);
  const [products, setProducts] = useState<ProductResult[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [phase, setPhase] = useState<'idle' | 'searching' | 'loading_more'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [zoomImage, setZoomImage] = useState<ZoomImage | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const resultsSection = useRef<HTMLElement>(null);
  const requestVersion = useRef(0);
  const productMap = new Map(products.map((product) => [product.barcode, product]));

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
    if (!search) return;
    const frame = window.requestAnimationFrame(() => {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      resultsSection.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [search]);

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
    setProducts([]);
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
    setProducts([]);
    setDetailsLoading(false);
    setDetailsError(null);
    if (fileInput.current) fileInput.current.value = '';
    window.requestAnimationFrame(() => fileInput.current?.click());
  }

  function requestProductDetails(page: SearchResponse, version: number, replace: boolean) {
    if (page.results.length === 0) return;
    setDetailsLoading(true);
    void loadProductDetails(page)
      .then((details) => {
        if (version !== requestVersion.current) return;
        setProducts((current) => {
          if (replace) return details.results;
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
        if (version === requestVersion.current) setDetailsLoading(false);
      });
  }

  async function startSearch(selectedPageSize = pageSize) {
    if (!file || phase !== 'idle') return;
    const version = ++requestVersion.current;
    setError(null);
    setSearch(null);
    setProducts([]);
    setDetailsLoading(false);
    setDetailsError(null);
    setPhase('searching');
    try {
      const similarity = await searchByImage(file, selectedPageSize, 0);
      if (version !== requestVersion.current) return;
      setSearch(similarity);
      requestProductDetails(similarity, version, true);
    } catch (searchFailure) {
      setError(searchFailure instanceof Error ? searchFailure.message : 'Pencarian gagal.');
    } finally {
      if (version === requestVersion.current) setPhase('idle');
    }
  }

  async function loadMore() {
    if (!file || !search || !search.has_more || phase !== 'idle' || detailsLoading) return;
    const version = requestVersion.current;
    const nextOffset = search.next_offset ?? search.results.length;
    setError(null);
    setDetailsError(null);
    setPhase('loading_more');
    try {
      const nextPage = await searchByImage(file, pageSize, nextOffset);
      if (version !== requestVersion.current) return;
      setSearch((current) => current ? {
        ...current,
        results: [...current.results, ...nextPage.results],
        has_more: nextPage.has_more,
        next_offset: nextPage.next_offset,
      } : current);
      requestProductDetails(nextPage, version, false);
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
        <span className="header-caption">Pencarian visual perhiasan</span>
      </header>

      <main>
        <section className="hero" aria-labelledby="page-title">
          <div className="hero-copy">
            <p className="section-kicker"><span className="kicker-line" /> CARI DARI SEBUAH FOTO</p>
            <h1 id="page-title">Kenali model.<br /><em>Temukan barangnya.</em></h1>
            <p className="hero-description">Unggah foto perhiasan, lalu temukan model katalog yang paling mendekati beserta barcode dan data barang dari pusat.</p>
            <div className="hero-steps"><span>01&nbsp; Unggah foto</span><span>02&nbsp; Cari kemiripan</span><span>03&nbsp; Lihat model</span></div>
          </div>

          <div className="search-panel">
            <div className="panel-heading"><span className="panel-icon">◎</span><div><h2>Mulai pencarian</h2><p>JPG, PNG, atau WEBP hingga 10 MB</p></div></div>
            <input ref={fileInput} id="upload-image" type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" disabled={phase !== 'idle'} onChange={(event) => chooseFile(event.target.files?.[0] ?? null)} />
            <div className={`upload-zone ${preview ? 'has-image' : ''}`} role="button" tabIndex={phase !== 'idle' ? -1 : 0} aria-disabled={phase !== 'idle'} aria-label="Pilih foto perhiasan" onClick={() => fileInput.current?.click()} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.current?.click(); } }} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); chooseFile(event.dataTransfer.files?.[0] ?? null); }}>
              {preview ? (
                <button
                  className="upload-preview-zoom"
                  type="button"
                  aria-label="Perbesar foto yang dipilih"
                  onClick={(event) => {
                    event.stopPropagation();
                    setZoomImage({ src: preview, alt: 'Foto yang dipilih' });
                  }}
                >
                  <ImageWithBackdrop src={preview} alt="Foto yang dipilih" className="upload-preview" />
                </button>
              ) : <div className="upload-placeholder"><span className="upload-symbol">+</span><strong>Letakkan foto di sini</strong><span>atau klik untuk memilih file</span></div>}
            </div>
            {file ? (
              <div className="chosen-file-row">
                <p className="chosen-file">Foto terpilih: <strong>{file.name}</strong></p>
                <button className="reset-upload-button" type="button" onClick={resetUpload}>Reset foto</button>
              </div>
            ) : null}
            <button className={`search-button${phase === 'searching' ? ' is-loading' : ''}`} type="button" disabled={!file || phase !== 'idle'} aria-busy={phase === 'searching'} onClick={() => void startSearch()}>{phase === 'searching' ? <><span className="button-spinner" aria-hidden="true" /><span>Mencari model serupa...</span></> : 'Cari gambar serupa'}</button>
            {error ? <p className="error-box" role="alert">{error}</p> : null}
          </div>
        </section>

        <section ref={resultsSection} className="results-section" aria-labelledby="results-title">
          <div className="results-heading">
            <div className="results-intro">
              <h2 id="results-title">Model yang mendekati</h2>
              <div className="results-summary">
                <div className={`results-meta${search ? ' has-results' : ''}`} role="status" aria-live="polite">
                  {search ? `${search.results.length} model ditampilkan` : 'Hasil akan muncul di sini'}
                </div>
                {search ? <span className="results-order">Diurutkan berdasarkan kemiripan visual</span> : null}
              </div>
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
                  <LayoutSwitcher columns={gridColumns} onChange={setGridColumns} />
                </div>
              </div>
            ) : null}
          </div>
          {phase !== 'idle' ? <div className="progress-notice" role="status"><span className="pulse-dot" />{phase === 'loading_more' ? 'Sedang memuat model berikutnya...' : 'Foto sedang diproses dan dibandingkan dengan katalog gambar...'}</div> : null}
          {detailsError ? <div className="warning-box" role="alert">Data barang pusat belum tersedia: {detailsError}. Gambar dan barcode tetap ditampilkan.</div> : null}
          {search?.results.length ? <div className="results-grid" data-columns={gridColumns}>{search.results.map((match, index) => <ProductCard key={match.barcode_filename} match={match} rank={index + 1} product={productMap.get(match.barcode_filename)} detailsLoading={detailsLoading} detailsUnavailable={detailsError !== null} onZoom={setZoomImage} />)}</div> : <div className="empty-results"><span className="empty-orbit" /><p>{search ? 'Belum ada model serupa di katalog.' : 'Unggah foto untuk melihat rekomendasi model serupa di sini.'}</p></div>}
          {search?.has_more ? <div className="load-more-wrap"><button className="load-more-button" type="button" disabled={phase !== 'idle' || detailsLoading} onClick={() => void loadMore()}>{phase === 'loading_more' ? <><span className="button-spinner" aria-hidden="true" /><span>Memuat...</span></> : 'Muat model berikutnya'}</button></div> : null}
          {search ? <p className="result-footnote">ID pencarian {search.query_id} · Index {search.index_version} · Ambang skor {search.similarity_threshold.toFixed(2)}</p> : null}
        </section>
      </main>

      {zoomImage ? (
        <div className="image-lightbox" role="dialog" aria-modal="true" aria-label="Pratinjau gambar" onClick={() => setZoomImage(null)}>
          <button className="lightbox-close" type="button" aria-label="Tutup gambar" onClick={() => setZoomImage(null)}>X</button>
          <img className="lightbox-image" src={zoomImage.src} alt={zoomImage.alt} onClick={(event) => event.stopPropagation()} />
        </div>
      ) : null}

      <footer className="site-footer"><span>PANTES VISUAL SEARCH</span><span>Pencarian visual dari katalog gambar lokal</span></footer>
    </div>
  );
}
