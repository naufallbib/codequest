# CodeQuest

Game edukasi belajar dasar pemrograman (JavaScript) lewat petualangan robot. 6 level: urutan perintah, variabel, percabangan, perulangan, fungsi, dan debugging.

Tanpa build step, tanpa backend, tanpa CDN. Semua progres disimpan di `localStorage`.

## Jalankan

```bash
cd codequest
python -m http.server 8123
```

Buka `http://127.0.0.1:8123`.

Bisa juga dibuka langsung dengan double-click `index.html` (semua script klasik + worker dibuat dari Blob), tetapi server lokal lebih dianjurkan.

## Struktur

```
index.html          shell UI
styles.css          tema dan layout responsif
js/data/levels.js   data level: peta, materi, hint, solusi
js/progress.js      bintang, kode tersimpan, level terbuka
js/sandbox.js       Web Worker, validasi, timeout, simulator gerak
js/app.js           render, animasi, modal, alur level
test.js             cek peta + solusi (node test.js)
```

Alur eksekusi:

```
editor → validasi panjang kode → Web Worker
       → simulasi gerak + kumpulkan langkah
       → animasi grid → evaluasi hasil → simpan bintang
```

## Keamanan eksekusi

- Kode pengguna berjalan di **Web Worker** terpisah, tanpa akses DOM.
- Worker dihentikan paksa setelah **2,5 detik** → loop tak berujung tidak membekukan tab.
- Batas **250 langkah** robot dan **20.000 karakter** kode.
- Tidak ada request jaringan; tidak ada data keluar dari browser.
- Ini sandbox untuk belajar, bukan batas keamanan untuk menjalankan kode tidak tepercaya dari internet.

## Tambah level

Tambahkan objek baru di array `LEVELS` (`js/data/levels.js`) dengan `id`, `title`, `concept`, `story`, `objective`, `map`, `starter`, `solution`, `hints` (3), `material`, dan `summary`. Peta memakai `#` dinding, `S` start, `G` goal, `*` permata. Jalankan `node test.js` untuk memvalidasi.

## Ganti / tambah bahasa

UI dan data sudah dipisah dari mesin eksekusi. Untuk Python, tambahkan sandbox baru (misalnya Pyodide di Worker), lalu sambungkan pilihan bahasa di `js/app.js`. Level text-based dapat dipakai ulang karena API gerak/`bisaLewat`/`posisi` tidak bergantung pada sintaks.

## Unggah publik (GitHub Pages)

```bash
git init -b main
git add .
git commit -m "CodeQuest"
gh repo create codequest --public --source=. --remote=origin --push
```

Di GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**. Situs tersedia di `https://<username>.github.io/codequest/`.
