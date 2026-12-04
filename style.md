# PANTES Visual Search — UI Style Guide

## 1. Implementation contract

Implement the supplied reference screenshot using **React + Vite + TypeScript + vanilla CSS**. This is a visual refactor, not a feature rewrite. Preserve existing API calls, state, search logic, pagination behavior, upload validation and real product data. Inspect existing components before editing. Do not add Tailwind, Bootstrap, shadcn/ui or another UI framework. Reuse existing icons or use consistent inline SVG icons. Use Indonesian interface copy.

Visual direction: premium jewelry editorial meets practical visual search. Warm off-white, muted sage, deep forest green, expressive serif typography, restrained shadows, generous but purposeful whitespace. Avoid generic AI dashboard aesthetics, excessive pills, glassmorphism, strong gradients, oversized icons and decorative cards.

## 2. Design tokens

Use these approximate reference-derived values as CSS custom properties in the global stylesheet. They are implementation targets, not pixel-sampled brand specifications.

```css
:root {
  color-scheme: light;
  --bg: #f7f5f1;
  --surface: #fdfcf9;
  --surface-muted: #edf0eb;
  --text: #142923;
  --text-secondary: #4c5a53;
  --text-muted: #68766e;
  --primary: #14563e;
  --primary-hover: #104632;
  --primary-active: #0b3929;
  --hero-accent: #286347;
  --sage: #e4eddf;
  --border: #e1e5dc;
  --focus: #50886a;
  --danger: #a43c38;
  --font-display: 'Playfair Display', Georgia, serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 18px;
  --radius-xl: 24px;
  --radius-pill: 999px;
  --shadow-card: 0 4px 14px rgba(23, 48, 35, .07), 0 1px 3px rgba(23, 48, 35, .05);
  --shadow-panel: 0 16px 40px rgba(23, 48, 35, .09);
  --content-width: 1280px;
  --page-gutter: clamp(20px, 5vw, 72px);
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
}
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font-family: var(--font-body); font-size: 14px; line-height: 1.6; }
button, select, input { font: inherit; }
button { cursor: pointer; }
button:disabled { cursor: not-allowed; opacity: .55; }
:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
.container { width: min(var(--content-width), calc(100% - 2 * var(--page-gutter))); margin-inline: auto; }
```

Use locally hosted fonts if available; otherwise retain the serif/sans fallback. Use display serif only for hero title, section headings and product names. Body, metadata, buttons and numeric values use sans-serif. No monospace for barcodes unless already required.

| Element | Size | Weight | Line height |
|---|---|---|---|
| Hero title | clamp(38px, 4.5vw, 68px) | 500–600 | 1.06 |
| Section title | clamp(28px, 2.7vw, 38px) | 600 | 1.2 |
| Summary product name | 22–26px | 600 | 1.2 |
| Panel heading | 18px | 600 | 1.3 |
| Product title | 14–16px | 600 | 1.3 |
| Body | 14–16px | 400 | 1.6 |
| Metadata | 11–12px | 400–600 | 1.4 |
| Stock total | 30–34px | 700 | 1.1 |

Hero letter spacing approximately -0.045em; section heading -0.025em. Avoid excessive uppercase except brand, eyebrow and barcode labels. Use tabular numerals for stock and scores.

## 3. Page architecture

```text
App
├── Header (logo left, theme toggle right ONLY)
├── Main (.container)
│   ├── HeroSection
│   │   ├── HeroCopy + FeatureList
│   │   └── ImageUploadPanel
│   ├── SearchSummary (after successful search)
│   └── SearchResults
│       ├── SectionHeading
│       ├── ResultsToolbar
│       ├── ProductGrid
│       └── Pagination
└── Footer
```

Use one shared container alignment across header, hero, summary, results and footer. Desktop page width approximately 84–90% of viewport until max width. Never introduce a sidebar, navigation menu or profile button. Keep results close to the search area, not separated by a large empty hero.

### Header

Height 72–80px; thin bottom border; background follows page. Left: existing PANTES logo and small VISUAL SEARCH wordmark. Right: single circular light/dark toggle (36–40px), subtle border/shadow, sun/moon outline icon. No Beranda, Cari Model, Koleksi, Bantuan, profile, or additional navigation.

### Hero

Two-column grid, approximately 58% copy and 42% upload panel, gap 32–48px. Align vertically center. Top padding 32–40px and bottom 36–40px. Do not use full viewport height.

Left: eyebrow `CARI DARI SEBUAH FOTO` preceded by a short thin green line. Title on two deliberate lines: `Kenali model.` (dark ink), `Temukan barangnya.` (forest green). Description: `Unggah foto perhiasan, lalu temukan model katalog yang paling mendekati beserta barcode dan data barang dari pusat.` Limit paragraph width around 490px. Below, three compact inline features: Unggah Foto / Foto perhiasan Anda; Pencocokan AI / Temukan model serupa; Data Lengkap / Barcode & stok dari pusat. Each uses a 44–48px pale sage icon circle and text next to it; no separate feature cards.

Background: warm neutral with subtle sage radial glow in upper right and optional very faint flowing wave lines behind hero only. Use CSS gradients or a decorative SVG with low opacity, pointer-events none, aria-hidden true. No animation required; no busy texture behind results.

### Upload panel

Surface card with 20–24px radius, 20–24px padding, soft shadow. Header icon in sage circle + `Mulai pencarian`, helper `JPG, PNG, atau WEBP hingga 10 MB` (retain actual validation limits if different). Dropzone: muted background, 1px dashed sage-gray border, 14px radius, min-height 210–240px; centered image preview with object-fit contain. Keep whole jewelry image visible; never stretch or crop the ring. Place small upload icon and drag/drop helper below preview within dropzone, without obstructing product. Actual accessible file input supports click and drag/drop. Filename and `Reset foto` in a compact horizontal row. Full-width primary button `Cari gambar serupa` with search icon, height 48px, radius 10px, dark green background and white text. Loading state retains dimensions; disable duplicate submits.

### Search summary

Single full-width horizontal card, roughly 104–116px high, padding 16–24px, radius 18px. Left: uploaded thumbnail 80–88px square, label `Nama jenis`, serif product name, helper `Foto pencarian yang diunggah`. Right: ONLY total stock metric, aligned to far right; thin vertical divider before metric, sage circular layers icon, large green number above `Total stok model serupa`. Use flex with margin-inline-start:auto. No middle metric and no `Dari seluruh hasil pencarian` block. Format actual number with Intl.NumberFormat('id-ID'). Never infer stock total from the number of results unless API defines them as identical.

### Results heading and toolbar

Heading `Model yang mendekati` above toolbar. Left toolbar: small sage count chip `10 dari 14.657 model ditampilkan` (dynamic values), secondary text `Diurutkan berdasarkan kemiripan visual`. Right toolbar: existing page-size dropdown (`10 per halaman`) and layout segmented control. Both vertically aligned, compact height 36–40px. Wrap when space is insufficient rather than shrinking text.

Layout control MUST match the final reference: `[grid icon Tata Letak | grid icon 3 kolom | grid icon 4 kolom | dots/grid icon 5 kolom]`. `Tata Letak` is a static label, not a selectable mode. Options are buttons, active option has dark green background and white icon/text; inactive options transparent with muted dark text. Shared rounded white container, 1px subtle border, 3–4px inner padding, small dividers, no separate dropdown or list-view toggle. Default 5 columns on desktop. Use aria-pressed on buttons and aria-label on icon-only controls.

```css
.results-toolbar { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-bottom:24px; }
.toolbar-actions { display:flex; align-items:center; flex-wrap:wrap; gap:12px; }
.layout-control { display:inline-flex; align-items:center; gap:2px; padding:3px; border:1px solid var(--border); border-radius:12px; background:var(--surface); box-shadow:0 2px 5px rgba(23,48,35,.04); }
.layout-control__label { display:inline-flex; align-items:center; gap:6px; padding:5px 10px; border-inline-end:1px solid var(--border); color:var(--text-secondary); white-space:nowrap; }
.layout-control__option { display:inline-flex; align-items:center; justify-content:center; gap:6px; border:0; border-radius:8px; min-height:30px; padding:5px 10px; background:transparent; color:var(--text-secondary); font-size:12px; font-weight:600; white-space:nowrap; }
.layout-control__option:hover { background:var(--sage); }
.layout-control__option[aria-pressed='true'] { background:var(--primary); color:#fff; }
```

### Product grid and cards

Default 5 columns, 10 results per page (2 rows on desktop); allow 3/4/5 columns via state. Gap 12–16px. Equal width cards, no masonry. Use existing results data, never hardcode example barcodes or stock values from screenshot.

Card: white/warm surface, border 1px subtle, 14–16px radius, overflow hidden, soft shadow. Image area with 4:3 aspect ratio, 4–6px inset, rounded corners, pale gray-green background, object-fit contain to retain full jewelry. Overlay top-left rank `#01`, top-right score `1.00`; compact white badges with dark green text and subtle shadow. Rank is based on actual global result position, score from API formatted to two decimals. No exaggerated shadows.

Card content padding 10–14px. First row barcode label + small pale sage `Model serupa` chip. Second row serif product name. Last row two equal fields `Kode Jenis` and `Stok di pusat`, muted small labels and semibold values, separated by fine vertical rule. Align metadata across all cards. Allow text wrapping for long names/barcodes, do not hide essential product data. Hover adds a subtle border/shadow; no card scale animation. Keep existing click behavior; do not invent product-detail routes.

```tsx
// Layout wiring example; adapt to existing state and component names.
const [columns, setColumns] = useState<3 | 4 | 5>(5);
// <div className="product-grid" data-columns={columns}>...</div>
```

```css
.hero { display:grid; grid-template-columns:minmax(0, 1.4fr) minmax(0, 1fr); align-items:center; gap:clamp(24px, 4vw, 48px); }
.product-grid { --columns:5; display:grid; grid-template-columns:repeat(var(--columns), minmax(0, 1fr)); gap:14px; }
.product-grid[data-columns='3'] { --columns:3; }
.product-grid[data-columns='4'] { --columns:4; }
.product-grid[data-columns='5'] { --columns:5; }
.product-card { min-width:0; border:1px solid var(--border); border-radius:16px; background:var(--surface); overflow:hidden; box-shadow:var(--shadow-card); }
.product-card__media { position:relative; aspect-ratio:4/3; margin:5px 5px 0; border-radius:11px; background:var(--surface-muted); overflow:hidden; }
.product-card__media img { display:block; width:100%; height:100%; object-fit:contain; }
.product-card__body { padding:12px; }
```

### Pagination and footer

Centered pagination with circular previous/next arrow buttons, page numbers, ellipsis, last page when known. Active page dark green with white text, 32–36px square with 10px radius. Inactive pages plain background. Use aria-current='page' and disabled states. Page size and pagination reflect real result counts. Footer thin top border, small muted `PANTES VISUAL SEARCH` left and `Pencarian visual dari katalog gambar lokal` right. No extra navigation.

## 4. Responsive behavior

Desktop >=1200px: two-column hero, selected 3/4/5 product columns. Tablet 768–1199px: hero two columns if readable, otherwise stacked; product grid cap at 3 columns. Mobile <768px: stacked hero, upload panel full width, features wrap, summary wraps without duplicating metric, toolbar wraps, product grid 2 columns. Very narrow screens <360px: 1 column. Keep user column preference for desktop; responsive cap overrides it on smaller screens. Avoid horizontal page overflow. Minimum touch target 44px on mobile; allow layout buttons to wrap. Footer stacks when necessary.

```css
@media (max-width:1199px) {
  .product-grid { grid-template-columns:repeat(3,minmax(0,1fr)); }
}
@media (max-width:767px) {
  .hero { grid-template-columns:1fr; }
  .product-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
  .layout-control { max-width:100%; flex-wrap:wrap; }
  .layout-control__option { min-height:44px; }
}
@media (max-width:359px) {
  .product-grid { grid-template-columns:1fr; }
}
```

## 5. Dark mode and interaction

Retain existing theme implementation if present; otherwise use root data-theme attribute, localStorage preference and prefers-color-scheme fallback. Light mode is the visual reference. Dark mode below is a proposed complementary palette, not present in the screenshot.

```css
:root[data-theme='dark'] {
  color-scheme:dark;
  --bg:#141d18;
  --surface:#1d2922;
  --surface-muted:#26362d;
  --text:#f0f3ec;
  --text-secondary:#c1cfc4;
  --text-muted:#a4b4a9;
  --primary:#236b4d;
  --primary-hover:#2b7959;
  --hero-accent:#9ac6a5;
  --sage:#304637;
  --border:#3a4a40;
  --focus:#9ac6a5;
  --shadow-card:0 4px 14px rgba(0,0,0,.18);
  --shadow-panel:0 16px 40px rgba(0,0,0,.24);
}
```

Use semantic HTML, accessible labels, keyboard navigation, visible focus, sufficient text contrast and reduced-motion support. Transition background, border and shadow only, 150–200ms ease. Empty, loading, error and no-results states should use existing logic and same visual tokens; use inline feedback and simple skeletons rather than introducing new dashboards. Preserve image alt text and actual upload progress if available.

## 6. Suggested CSS organization

Adapt to current project; do not restructure unnecessarily.

```text
src/
  styles/
    tokens.css
    global.css
    visual-search.css
  components/
    Header.tsx
    HeroSection.tsx
    ImageUploadPanel.tsx
    SearchSummary.tsx
    ResultsToolbar.tsx
    ProductCard.tsx
    ProductGrid.tsx
    Pagination.tsx
    Footer.tsx
```

Use meaningful class names, CSS Grid/Flexbox, shared tokens, no inline styling except necessary dynamic values, no absolute positioning for main layout. Absolute positioning allowed for image badges and decorative background only. Do not install new packages unless necessary and approved.

## 7. Acceptance checklist for Codex

- [ ] Header contains logo and theme toggle only.
- [ ] Hero uses two-line editorial serif heading, three compact features, upload panel on right at desktop size.
- [ ] Summary contains product information left, total stock at far right only.
- [ ] No duplicate stock metric or `Dari seluruh hasil pencarian` section.
- [ ] Toolbar contains page-size dropdown and exact 3/4/5-column segmented control with static Tata Letak label.
- [ ] Five-column layout selected by default; changing layout actually changes grid.
- [ ] Cards have consistent image aspect ratio, rank, score, barcode, model chip, product name, type code and stock.
- [ ] Existing search, upload, reset, pagination and APIs still work with real data.
- [ ] Desktop at 1440px and 1920px, tablet at 768px and mobile at 390px have no overflow.
- [ ] Visual hierarchy remains warm, calm, premium, editorial and free of unnecessary decoration.
- [ ] Run existing lint/typecheck scripts and npm run build; fix regressions and report changes.

Treat the final screenshot as the visual source of truth and this file as implementation guidance. Where exact fonts, dimensions or tokens are unavailable, use the approximations above and adjust against the screenshot. Do not copy sample data or AI-generated barcode inconsistencies into the application.
