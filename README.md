# KerjaKu AI — Asisten Lamaran Kerja Indonesia

**Lamaran kerja yang lolos filter ATS, dibuat dalam 2 menit.**

KerjaKu AI adalah asisten AI untuk pencari kerja Indonesia yang berjalan **100% on-device** di browser: tempel lowongan + CV, lalu dapatkan skor kecocokan ATS, kata kunci yang hilang, poin CV yang diperkuat, surat lamaran siap kirim, dan latihan wawancara — tanpa server, tanpa API key, tanpa biaya, dan tanpa satu byte pun data Anda keluar dari perangkat.

Dibangun untuk **SLAY HACKS 2026** (Devpost).

## Fitur

### 1. Analisis Lamaran
- Skor kecocokan ATS 0–100 (Keterampilan, Kata Kunci, Format CV) dengan donut visual
- Kata kunci yang cocok & yang hilang (chip berwarna) — tahu persis apa yang harus ditambahkan ke CV
- Poin CV ditulis ulang: versi asli dicoret, versi diperkuat dengan kata kerja aksi + saran angka hasil
- Surat lamaran otomatis (Bahasa Indonesia / English) siap salin, plus unduh hasil sebagai `.txt`

### 2. Latihan Wawancara
- 10 pertanyaan wawancara yang disesuaikan dengan posisi (mis. Staff Gudang, Staff Administrasi, Pelayan Resto)
- Setiap pertanyaan dilengkapi kerangka jawaban metode **STAR** (Situasi–Tugas–Aksi–Hasil)

### 3. Cek CV (Ramah ATS)
- Pemeriksaan 8 poin ATS: panjang CV, kontak lengkap, kata kerja aksi, angka hasil terukur, keterampilan terdeteksi, format ramah ATS, tanpa placeholder
- Skor + rekomendasi perbaikan per temuan

## Cara Menjalankan

Tidak ada build step, tidak ada dependensi, tidak ada panggilan jaringan.

```bash
# opsi 1: server statis
python3 -m http.server 8000 --directory app
# lalu buka http://localhost:8000

# opsi 2: buka langsung
# buka file app/index.html di browser
```

Klik **"Muat Contoh"** untuk mencoba alur lengkap dalam sekali klik.

## Menjalankan Test

```bash
node app/tests/engine.test.js   # 22 unit test, tanpa dependensi
```

## Tech Stack

- **HTML/CSS/JavaScript vanilla** — nol framework, nol build step, nol dependensi
- **Mesin NLP lokal** (`app/engine.js`, murni logika tanpa DOM):
  - Tokenizer Bahasa Indonesia + English dengan daftar stopword dua bahasa
  - Kamus keterampilan kurasi (53 skill + alias, 204 istilah) untuk pasar kerja Indonesia — termasuk peran entry-level seperti admin, gudang, packing, pelayan
  - Ekstraksi kata kunci berbobot frekuensi + scoring ATS deterministik dan bisa dijelaskan
  - Generator: penulis ulang poin CV, surat lamaran ID/EN, mesin pertanyaan wawancara per peran, pemeriksa CV
- **Privasi penuh**: semua komputasi di perangkat pengguna; tidak ada server, API key, atau telemetri

## Struktur Proyek

```
app/
  index.html        # UI 3 tab (Analisis, Wawancara, Cek CV)
  styles.css        # UI cerah/vivid
  engine.js         # seluruh logika NLP & scoring (Node-testable)
  app.js            # wiring UI, contoh sekali klik, salin/unduh
  tests/
    engine.test.js  # 22 unit test
screenshots/        # 4 screenshot aplikasi
demo-video.mp4      # video demo 2 menit (tidak ikut repo publik)
```

## Kenapa On-Device?

Pencari kerja yang paling membutuhkan bantuan karier sering kali yang paling tidak mampu membayar jasa karier atau langganan AI — dan CV berisi data pribadi sensitif. KerjaKu AI gratis selamanya, bekerja offline setelah halaman dimuat, dan skornya transparan (bukan black-box): setiap poin bisa ditelusuri ke kata kunci dan aturan yang jelas.

## Lisensi

MIT — bebas dipakai, dimodifikasi, dan disebarkan untuk membantu pencari kerja.
