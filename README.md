# Kube — Aplikasi Pemesanan Es Batu Kristal

Aplikasi web React + TypeScript + Vite untuk konsumen harian dan Mitra UMKM dalam memesan, melacak, dan mengelola pasokan es batu kristal (**Kube**).

## Fitur Utama

- **Autentikasi & Pemulihan Akun**: Splash screen, Welcome, Login, Registrasi (Konsumen Umum & Mitra UMKM dengan pemilih titik peta interaktif), serta Lupa Kata Sandi & pemulihan password Supabase.
- **Beranda (Dashboard)**: Order cepat (*Quick Reorder*), ringkasan pengeluaran bulan ini, kartu pelacakan pesanan aktif, bantuan chat admin, tips operasional, serta badge notifikasi real-time.
- **Pemesanan & Mitra UMKM**: Katalog es batu kristal dengan pemeriksaan stok real-time, harga grosir khusus Mitra UMKM terverifikasi, minimal order UMKM, manajemen multi-alamat dengan peta Leaflet + OpenStreetMap + Geolocation + Nominatim reverse geocoding.
- **Ringkasan & Pembayaran**: Dukungan COD (Tunai), Transfer Bank (dengan salin nomor rekening), QRIS, skema pembayaran *Bayar Penuh* maupun *Tempo (DP 50%)* khusus UMKM, serta unggah bukti transfer/pelunasan ke Supabase Storage.
- **Lacak Pengiriman Real-Time**: Timeline 4 tahap (*Dibuat → Disiapkan → Dikirim → Diterima*), informasi kurir & kendaraan, riwayat perjalanan (`delivery_logs`), konfirmasi penerimaan pesanan, dan pembaruan otomatis via Supabase Realtime.
- **Chat In-App & Notifikasi**: Obrolan langsung dengan kurir (`order_chat`) maupun Admin Kube (`consumer_admin`), serta daftar notifikasi dengan navigasi langsung ke ruang chat atau pelacakan pesanan.
- **Riwayat & Profil**: Filter transaksi, kartu ringkasan total pengeluaran, rekap nota siap salin, serta pengelolaan profil outlet, kontak, password, dan alamat pengiriman.

## Teknologi

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Peta & Lokasi**: Leaflet, OpenStreetMap, Nominatim Reverse Geocoding, Browser Geolocation API
- **Backend & Realtime**: Supabase Auth, PostgreSQL, Storage, dan Realtime (`@supabase/supabase-js`)

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```
