# Frontend Pantes Visual Search

React + Vite untuk upload foto perhiasan dan menampilkan gambar katalog paling mirip, barcode, skor cosine, serta `kode_dept`, nama jenis, dan stok dari database pusat. Frontend memanggil `POST /v1/search-by-image` secara bertahap dengan pagination backend, menyediakan ukuran halaman 10/20/50 dan tombol `Muat model berikutnya`, lalu mengirim barcode halaman yang tampil ke `POST /v1/product-details`. Browser tidak terhubung langsung ke MongoDB atau Firebase.

Dari folder `frontend/`:

```bash
npm ci
test -f .env || cp .env.example .env
npm run dev
```

Buka `http://localhost:1754`. `VITE_API_BASE_URL` di `.env` menunjuk backend (default `http://localhost:8002`). Backend dan indeks Qdrant harus siap terlebih dahulu; lihat [panduan backend](../backend/README.md).

```bash
npm run build
```

Urutan hasil menunjukkan kedekatan visual, bukan jaminan barang yang sama. Badge skor menampilkan nilai cosine, bukan persentase. Threshold similarity diatur oleh `APP_SIMILARITY_THRESHOLD` di backend; kandidat di bawah threshold tidak ditampilkan. Jika database pusat belum dapat diakses, gambar, barcode, dan skor tetap tampil dengan peringatan detail barang.

Backend memakai DINOv2 Base untuk membandingkan gambar upload dengan aset secara visual. `kode_dept` dan nama jenis hanya ditampilkan sebagai detail kartu setelah similarity selesai, bukan dipakai sebagai filter atau penentu ranking. Penggantian Small ke Base tidak mengubah kontrak API atau layout frontend.

Preview upload dan gambar hasil mempertahankan rasio asli dengan `object-fit: contain`. Ruang sisa di frame diisi salinan gambar yang diblur lembut; foto utama tetap tajam dan tidak terpotong. Ukuran frame tetap konsisten agar kartu tidak berubah-ubah tinggi. Klik gambar tetap membuka zoom. Ini hanya perubahan tampilan, tidak mengubah file upload, preprocessing model, atau indeks Qdrant; tidak perlu indexing ulang.

Layout switcher di samping pilihan ukuran halaman menyediakan grid desktop 3, 4, dan 5 kolom (default 3). Tombol aktif diberi warna hijau dan `aria-pressed`. Perubahan grid hanya menata ulang hasil yang sudah dimuat, tanpa request pencarian/detail tambahan dan tanpa mengubah jumlah hasil atau urutannya. Ukuran halaman 10/20/50 dan `Muat model berikutnya` tetap bekerja terpisah. Pada layar <=1000px, switcher disembunyikan dan grid otomatis menjadi 2 kolom; pada <=650px menjadi 1 kolom. Pilihan desktop tetap tersimpan dalam state selama halaman terbuka dan dipakai kembali saat layar diperlebar.

Toolbar hasil menempatkan dropdown `10/20/50 per halaman` di samping kontrol kecil berlabel `Tata Letak`. Ikon dan label `3 kolom`, `4 kolom`, `5 kolom` sejajar dalam satu segmented control, dipisahkan dari judul kontrol oleh garis tipis. Pilihan aktif berupa blok hijau gelap dengan teks/ikon putih; pilihan lain tetap mengikuti tema krem-hijau. Tooltip tetap muncul saat hover atau keyboard focus. Semua tombol memiliki nama aksesibel dan `aria-pressed`. Badge jumlah hasil tetap terpisah di bawah judul. Pada HP, dropdown tetap ringkas dan switcher mengikuti aturan responsif di atas.

Badge jumlah model, dropdown per halaman, dan kotak luar `Tata Letak` memakai tinggi bersama 28px agar sejajar. Tombol grid di dalamnya selebar 76px, dengan ikon 14px dan teks 11px. Pilihan aktif tetap berupa blok hijau gelap.

Kartu katalog memakai shadow halus berlapis agar terpisah dari background. Pada desktop, hover atau keyboard focus mempertegas shadow dan border tanpa menggeser posisi kartu. Preferensi reduced motion menonaktifkan animasi masuk dan transisi shadow.
