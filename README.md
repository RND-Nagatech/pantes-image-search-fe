# Frontend Pantes Visual Search

React + Vite + TypeScript dan CSS vanilla untuk upload foto perhiasan dan menampilkan gambar katalog paling mirip yang memiliki `stock_on_hand = 1` di pusat, beserta barcode, skor cosine, `kode_dept`, dan nama jenis. Frontend memakai `POST /v1/search-by-image` dengan pagination 10/20/50 dan offset; detail kartu diterima langsung melalui `products`, dengan fallback `POST /v1/product-details` untuk backend lama. Browser tidak terhubung langsung ke MongoDB atau Firebase.

Desain mengikuti `style.md` dan mockup PANTES: font editorial Playfair Display + Inter, off-white/sage/forest green, header logo dan tombol tema, panel upload, ringkasan stok selebar konten, kartu katalog, dan pagination bernomor. Tidak ada framework UI atau dependensi baru. Aturan viewport dan breakpoint sebelumnya dipertahankan sesuai instruksi pengguna yang lebih baru; aturan ini mengesampingkan hero ringkas dan breakpoint alternatif dalam `style.md`.

Dari folder `pantes-image-search-fe`:

```bash
npm ci
Copy-Item .env.example .env -ErrorAction SilentlyContinue
npm run dev
```

Buka `http://localhost:1754`. `VITE_API_BASE_URL` di `.env` menunjuk backend (default `http://localhost:8002`). Backend dan indeks Qdrant harus siap terlebih dahulu; lihat [panduan backend](../pantes-image-search-api/README.md).

```bash
npm run typecheck
npm run build
```

Urutan hasil menunjukkan kedekatan visual, bukan jaminan barang yang sama. Badge skor menampilkan nilai cosine, bukan persentase. Threshold similarity diatur oleh `APP_SIMILARITY_THRESHOLD` di backend; kandidat di bawah threshold atau tanpa stok 1 tidak ditampilkan. Jika stok pusat belum dapat diperiksa, pencarian menampilkan pesan error agar stok tak diketahui tidak dianggap tersedia.

Ringkasan di bawah panel upload menampilkan **foto yang diunggah pengguna**, nama jenis dari hasil perwakilan backend dengan skor **lebih besar dari 0,90**, dan total stok dari **seluruh** hasil serupa yang tersedia. Foto memakai preview upload yang sama dan bisa diperbesar. Satu-satunya metrik di kanan adalah `stock_summary.total_stock`; nilainya tetap sama saat berpindah halaman. Jika belum ada hasil di atas 0,90, foto upload tetap terlihat dan nama jenis menjelaskan bahwa belum ada kecocokan yang memenuhi batas tersebut. Ringkasan menumpuk pada HP.

Badge jumlah hasil menampilkan `10 dari 1.000 model ditampilkan`: angka pertama adalah jumlah kartu pada halaman aktif, sedangkan angka kedua berasal dari `total_results` backend. Pagination bernomor, tombol sebelumnya/berikutnya, ellipsis, dan halaman terakhir memakai jumlah hasil sebenarnya. Nomor peringkat kartu tetap global; halaman kedua berukuran 10 dimulai dari `#11`. Halaman yang sudah dimuat dan detail barang tetap disimpan selama pencarian aktif, sehingga kembali ke halaman tersebut tidak mengirim request ulang. Mengubah ukuran halaman atau foto membersihkan cache halaman dan kembali ke halaman 1. Kedua angka memakai format Indonesia.

Backend memakai DINOv2 Base untuk membandingkan gambar upload dengan aset secara visual. `kode_dept` dan nama jenis hanya ditampilkan sebagai detail kartu setelah similarity selesai, bukan dipakai sebagai filter atau penentu ranking. Penggantian Small ke Base tidak mengubah kontrak API atau layout frontend.

Preview upload dan gambar hasil mempertahankan rasio asli dengan `object-fit: contain` di atas latar netral. Frame kartu memakai rasio 4:3, inset kecil dan sudut membulat. Klik gambar tetap membuka zoom dan Escape menutupnya. Validasi JPG/PNG/WEBP maksimal 10 MB, drag/drop, reset, status loading, error, dan no-results tetap tersedia. Preprocessing model, aturan stok backend, serta indeks Qdrant tidak berubah; tidak perlu indexing ulang.

Saat belum ada gambar, dropzone menampilkan ikon dan petunjuk seret/klik untuk memilih file. Setelah foto dipilih, seluruh kotak menjadi preview responsif sekitar 220–280px tanpa tulisan atau ikon upload, tetap memakai `object-fit: contain` agar foto utuh. Foto tetap dapat diperbesar, dan `Reset foto` membuka pemilihan foto baru.

Default grid mengikuti lebar viewport: mulai 1440px menjadi 5 kolom (termasuk desktop 1920x1080), 1200–1439px 4 kolom, 960–1199px 3 kolom, 600–959px 2 kolom, dan di bawah 600px 1 kolom. Tombol kolom yang sesuai langsung aktif; tidak ada tombol Auto. Pilihan manual desktop 3/4/5 hanya tersedia jika muat pada lebar layar tersebut. Saat layar mengecil, pilihan manual dibatasi ke jumlah kolom yang masih nyaman dibaca; pilihan sebelumnya dipakai kembali saat layar diperlebar. Pada layar di bawah 960px switcher disembunyikan. Perubahan grid hanya menata ulang kartu tanpa request tambahan. Ukuran halaman 10/20/50 tetap terpisah dari pilihan kolom.

Header, upload, dan ringkasan mengisi minimal satu viewport (`100svh`) sebelum bagian hasil dimulai, sehingga judul hasil tidak muncul setengah-setengah di layar awal. Konten dapat memanjang di layar pendek tanpa terpotong. Di bawah 960px, teks pengantar dan panel upload ditumpuk. Konten utama memakai container maksimal 1360px dengan jarak antarbagian lebih rapat; header dan footer memakai lebar layar penuh dengan padding tepi responsif, termasuk garis pembatas selebar layar. Ringkasan dibuat lebih ringkas dan sedikit dinaikkan. Fitur Unggah Foto, Pencocokan AI, dan Data Lengkap dipisahkan garis vertikal; garis mengikuti susunan baris pada HP. Setelah pencarian, ringkasan digulir seperlunya agar terlihat; saat memilih halaman, tampilan menuju awal grid.

Toolbar hasil menempatkan dropdown `10/20/50 per halaman` di samping kontrol kecil berlabel `Tata Letak`. Ikon dan label `3 kolom`, `4 kolom`, `5 kolom` sejajar dalam satu segmented control, dipisahkan dari judul kontrol oleh garis tipis. Pilihan aktif berupa blok hijau gelap dengan teks/ikon putih; pilihan lain tetap mengikuti tema krem-hijau. Tooltip tetap muncul saat hover atau keyboard focus. Semua tombol memiliki nama aksesibel dan `aria-pressed`. Badge jumlah hasil tetap terpisah di bawah judul. Pada HP, dropdown tetap ringkas dan switcher mengikuti aturan responsif di atas.

Dropdown dan kontrol `Tata Letak` memiliki tinggi sekitar 38px dan membungkus saat ruang tidak cukup. Pilihan aktif memakai blok hijau gelap, ikon/teks putih dan `aria-pressed`. Target sentuh di HP minimal 44px.

Kartu katalog memakai shadow halus berlapis agar terpisah dari background. Pada desktop, hover atau keyboard focus mempertegas shadow dan border tanpa menggeser posisi kartu. Preferensi reduced motion menonaktifkan animasi masuk dan transisi shadow.

Tombol tema memakai `data-theme` pada root, menyimpan pilihan di `localStorage` (`pantes-theme`), dan memakai preferensi sistem ketika belum ada pilihan. Palet dark mode diterapkan ke seluruh halaman. Font WOFF2 variabel dan lisensi OFL tersedia di `public/fonts/`, sehingga tidak ada request Google Fonts saat aplikasi digunakan. Background memakai SVG lokal berupa gelombang berlapis putih–sage dengan kontur halus dan ujung memudar, mengikuti tinggi area pembuka agar tidak terpotong pada tinggi tetap. Background tidak meluas ke daftar hasil; intensitasnya diturunkan pada dark mode. Favicon juga memakai SVG lokal.
