RUMAH KUE - PREMIUM FRONTEND

CARA MENJALANKAN
1. Ekstrak file ZIP.
2. Buka folder rumahkue_work di Visual Studio Code.
3. Klik kanan index.html lalu pilih Open with Live Server.

FITUR PREMIUM
- Desain asli Rumah Kue dan tiga foto produk dipertahankan.
- Harga: Cookies Rp42.000, Nastar Rp45.000, Kastengel Rp48.000, Putri Salju Rp47.000, Kue Kacang Rp40.000.
- Katalog dengan pencarian, kategori, dan pengurutan harga/nama.
- Wishlist produk tersimpan di browser.
- Mode gelap/terang tersimpan di browser.
- Notifikasi toast, keranjang, checkout simulasi, riwayat, dan ulasan.
- Tampilan responsif untuk desktop, tablet, dan HP.

PENGATURAN WHATSAPP
Buka app.js, cari WHATSAPP_NUMBER, lalu isi nomor admin dengan format 62xxxxxxxxxx tanpa + atau spasi.

FITUR BARU (7 FITUR TARGET)
1. Detail Produk: galeri foto (thumbnail), deskripsi, harga, pilih jumlah, stok (menipis/habis), subtotal, Beli Sekarang.
2. Checkout Profesional: data pelanggan, alamat (kota, kode pos, catatan), validasi, ringkasan, dialog konfirmasi, halaman sukses + kode pesanan.
3. Voucher: HEMAT10 (10%, min Rp50.000), RUMAHKUE15 (15%, min Rp100.000), ONGKIR (gratis ongkir). Satu voucher per pesanan. Atur di VOUCHERS (app.js).
4. Review: rating bintang interaktif + komentar, per produk dan umum, ringkasan rata-rata.
5. Cerita Rumah Kue: halaman tentang.html (profil, nilai, keunggulan). Sesuaikan teks dengan cerita asli toko.
6. Lacak Pesanan: lacak.html dengan kode RK-xxxxxxxx dan timeline 6 tahap. Status adalah SIMULASI otomatis berdasarkan waktu (TRACK_STAGE_MINUTES di app.js).
7. AI Rekomendasi Kue: kuis pilihan kue berdasarkan acara, selera, anggaran, dan stok (rekomendasi.js).
8. Tanya AI Rumah Kue: chat di semua halaman (tanya-ai.js). Jawaban mencakup data toko dan pengetahuan umum kue kering melalui pencocokan topik/kata kunci lokal (bukan model AI generatif). Asisten dapat membantu pertanyaan produk, harga, stok, voucher, pemesanan, pengiriman, ulasan, pelacakan, perbedaan jenis kue, tips penyimpanan, tips memanggang, ide hampers, serta pertanyaan bahan/alergen dengan arahan untuk konfirmasi admin bila data resmi belum tersedia. Opsional: isi AI_ENDPOINT untuk menyambung ke AI via server sendiri (jangan simpan API key di frontend).

PENGATURAN PENTING (app.js)
- PRODUCTS[].stock: stok awal (Nastar 24, Kastengel 8, Cookies 18, Putri Salju 20, Kue Kacang 20 = contoh, ganti sesuai stok asli).
- SHIPPING_FEE / FREE_SHIPPING_MIN: ongkir Rp12.000, gratis mulai Rp150.000.
- SEED_REVIEWS: isi jika ingin ulasan awal (kosong secara default).
- Untuk reset data uji: hapus localStorage browser (pesanan, stok terjual, ulasan).

CATATAN
Versi ini adalah frontend untuk demonstrasi/tugas. Data tersimpan di localStorage browser/perangkat yang digunakan. Login akun, database online, pembayaran otomatis, dan pelacakan lintas perangkat belum tersedia. Checkout bukan bukti pembayaran.

MINI GAMES (BARU)
- Halaman: games.html (menu "Mini Games"). Admin: admin-games.html (PIN di games.js: ADMIN_PIN, GANTI!). Ubah GV_SECRET juga.
- Puzzle gambar kue (3 level, timer), Roda Keberuntungan (peluang transparan, maks 3 putaran/hari), Tangkap Kue (nyawa, 60 detik, makin cepat).
- Poin -> tukar voucher Rp5.000/Rp10.000/diskon 15%/bonus kue. Voucher: kode unik bertanda tangan, masa berlaku, min. belanja, sekali pakai. BARU AKTIF setelah admin klik "Validasi & Aktifkan". Voucher aktif muncul sebagai chip di checkout; bonus kue masuk pesanan gratis dan mengurangi stok produk.
- Batas poin harian (cap) & putaran roda diatur di dashboard admin.
KETERBATASAN (localStorage): data pemain, poin, voucher, peringkat, dan validasi admin tersimpan per browser/perangkat; PIN admin dan data bisa diubah lewat DevTools. Validasi admin otomatis hanya bila admin memakai browser yang sama; dari perangkat lain admin hanya bisa "Cek kode" (keaslian & masa berlaku). Untuk produksi diperlukan backend + database. Pengaturan admin berlaku lokal; salin ke game-config.js (window.RK_GAME_CONFIG={cap:..,rewards:[..]}) agar berlaku untuk semua.


RUMAH KUE TV – VIDEO PROMOSI (FITUR BARU)
- Halaman pelanggan: rumah-kue-tv.html (tautan juga tersedia di navigasi utama dan beranda).
- Dashboard pengelolaan: admin-video.html. PIN awal: rumahkue-admin (samakan/ganti di tv-admin.js sebelum dipublikasikan).
- Kategori: Nastar, Putri Salju, Kue Kacang, Kastengel, Hampers, Promo. Tersedia pencarian, filter, video unggulan, urutan, edit, hapus, dan tautan produk.
- Mendukung upload video lokal browser dan URL file video langsung (contoh URL MP4 HTTPS). URL harus menuju file media yang dapat diputar langsung di elemen video; halaman YouTube biasa tidak didukung sebagai URL langsung.
- Video player memiliki kontrol native browser, fullscreen, volume, play/pause, inline di HP, preload metadata, dan muted saat pertama dibuka (pengunjung dapat mengaktifkan suara). Mendukung orientasi vertikal maupun horizontal mengikuti rasio media.
- Thumbnail dapat diunggah atau memakai URL gambar. Produk terhubung memakai data PRODUCTS yang sudah ada; tombol Beli Sekarang menuju detail produk.

BATASAN PENYIMPANAN VIDEO TANPA BACKEND
- Metadata video disimpan di localStorage dan file video/thumbnail yang diunggah disimpan di IndexedDB pada browser/perangkat admin yang digunakan. Ini penyimpanan lokal, bukan database online. Pengunjung dari perangkat lain tidak otomatis melihat file unggahan lokal admin.
- Agar video bisa dilihat semua pelanggan, gunakan URL HTTPS publik ke file media langsung yang di-host di layanan hosting/CDN, atau pasang backend + object storage/database. Metadata localStorage juga tidak tersinkron antarperangkat.
- Hapus data situs/browser dapat menghapus metadata dan media lokal. Ukuran upload dibatasi kapasitas browser; gunakan video terkompresi atau URL hosting untuk file besar.
- PIN admin di frontend hanya penghalang sederhana dan dapat dilihat melalui kode sumber/DevTools. Jangan gunakan untuk keamanan produksi. Perlu autentikasi backend untuk deployment publik.
- Video upload lokal tidak ikut terbawa dalam ZIP karena data upload tersimpan di browser saat admin mengunggahnya.

CARA MENGGUNAKAN RUMAH KUE TV
1. Ekstrak ZIP dan jalankan website melalui VS Code + Live Server (disarankan; IndexedDB memerlukan origin browser).
2. Buka rumah-kue-tv.html untuk melihat galeri.
3. Buka admin-video.html, masukkan PIN, lalu tambah video. Pilih upload MP4 atau URL video langsung.
4. Pilih kategori dan produk terkait, tambahkan thumbnail, dan tandai video unggulan bila diperlukan.
5. Untuk produksi multi-pengunjung, host file video di URL publik atau integrasikan backend.

DASHBOARD ADMIN TERPADU (PENGEMBANGAN)
- Buka admin-dashboard.html melalui Live Server.
- PIN awal: rumahkue-admin (ubah konstanta PIN di admin-dashboard.js sebelum dibagikan).
- Dashboard merangkum pesanan lokal, mengubah status admin, menambah/mengedit/menghapus produk, serta menyediakan pintasan ke Admin Video dan Admin Mini Games.
- Katalog yang diubah disimpan pada localStorage dengan kunci rkAdminProducts dan dibaca oleh app.js.
- Semua data tetap lokal pada browser/perangkat ini. Pesanan pelanggan dari perangkat lain tidak akan masuk ke dashboard ini tanpa backend/database.
