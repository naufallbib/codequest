# CodeQuest

Game edukasi belajar dasar pemrograman lewat petualangan robot. Tersedia **12 bahasa**: JavaScript, TypeScript, Python, Lua, Ruby, PHP, C, Go, Java, Kotlin, Swift, dan Rust.

Setiap bahasa punya materi, contoh kode, petunjuk, kode awal, progres, dan bintang sendiri. 6 level: urutan perintah, variabel, percabangan, perulangan, fungsi, dan debugging.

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
styles.css          tema per bahasa, biome per level, layout responsif
js/data/levels.js   peta, materi, hint, ringkasan (bebas bahasa)
js/lang/languages.js 12 paket bahasa: sintaks, contoh kode, poin materi
js/lang/compiler.js penerjemah subset bahasa -> JavaScript
js/progress.js      progres per bahasa: bintang, kode, level terbuka
js/sandbox.js       Web Worker, validasi, timeout, simulator gerak
js/app.js           render, animasi, modal, pemilihan bahasa
test.js             cek peta + solusi semua bahasa (node test.js)
```

Alur eksekusi:

```
editor -> compiler bahasa -> JavaScript -> validasi -> Web Worker
       -> simulasi gerak + kumpulkan langkah -> animasi grid
       -> evaluasi hasil -> simpan bintang per bahasa
```

## Cara kerja bahasa lain

Browser tidak punya runtime Python/Java/Rust dan proyek ini sengaja tanpa CDN atau WASM besar. Karena itu `js/lang/compiler.js` menerjemahkan **subset dasar** tiap bahasa ke JavaScript:

- Python, Lua, Ruby: indentasi / `end` -> blok JavaScript.
- C, Go, Java, Kotlin, Rust, PHP, TypeScript: kode ditulis dengan struktur asli bahasa (misalnya `int main`, `class Robot`, `<?php`), lalu pembungkus itu diterjemahkan ke JavaScript dan `main()` dipanggil otomatis.

Tujuannya belajar konsep dan sintaks dasar, bukan menjalankan kode produksi. Materi di setiap bahasa menjelaskan aturan penulisannya.

## Keamanan eksekusi

- Kode berjalan di **Web Worker** terpisah, tanpa akses DOM.
- Worker dihentikan paksa setelah **2,5 detik** -> loop tak berujung tidak membekukan tab.
- Batas **250 langkah** robot dan **20.000 karakter** kode.
- Tidak ada request jaringan; tidak ada data keluar dari browser.
- Ini sandbox untuk belajar, bukan batas keamanan untuk menjalankan kode tidak tepercaya dari internet.

## Tambah level

Tambahkan objek baru di array `LEVELS` (`js/data/levels.js`) dengan `id`, `title`, `concept`, `story`, `objective`, `biome`, `map`, `hints` (3), `material`, dan `summary`. Peta memakai `#` dinding, `S` start, `G` goal, `*` permata. Kode awal dan solusi dibangun otomatis untuk semua bahasa lewat `js/lang/languages.js`.

Jalankan `node test.js` untuk memvalidasi semua level di semua bahasa.

## Unggah publik (GitHub Pages)

```bash
git init -b main
git add .
git commit -m "CodeQuest"
gh repo create codequest --public --source=. --remote=origin --push
```

Di GitHub: **Settings -> Pages -> Source: Deploy from a branch -> main / (root) -> Save**. Situs tersedia di `https://<username>.github.io/codequest/`.
