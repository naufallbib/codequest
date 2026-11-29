/* Data level CodeQuest.
   Satu level = peta + materi + petunjuk + contoh solusi.
   Tambah level baru cukup tambah objek di array ini. */
(function () {
  const LEVELS = [
    {
      id: 1,
      slug: "urutan",
      title: "Langkah Pertama",
      concept: "Urutan perintah",
      story: "Robot Riko baru bangun di lab. Bantu dia berjalan ke bendera hijau dengan memberi perintah satu per satu.",
      objective: "Gerakkan robot dari posisi awal sampai menyentuh bendera tujuan.",
      biome: "lab",
      tasks: [
        "Lihat peta: bendera berjarak 4 kotak di kanan robot.",
        "Tambahkan perintah gerak ke kanan sampai total 4 langkah.",
        "Jalankan dan pastikan robot berhenti tepat di bendera."
      ],
      map: [
        "#######",
        "#S...G#",
        "#######"
      ],
      starter: [
        "// Robot membaca perintah dari atas ke bawah.",
        "// Setiap gerak() memindahkan robot 1 kotak.",
        "",
        "gerak('kanan');",
        ""
      ].join("\n"),
      solution: "gerak('kanan');\ngerak('kanan');\ngerak('kanan');\ngerak('kanan');",
      hints: [
        "Hitung dulu jarak dari robot (S) ke bendera (G). Berapa kotak?",
        "Panggil gerak('kanan') sebanyak jumlah kotak itu. Satu panggilan = satu langkah.",
        "Jaraknya 4 kotak, jadi tulis empat baris gerak('kanan');"
      ],
      material: {
        intro: "Komputer menjalankan perintah sesuai urutan yang kamu tulis. Kalau urutannya salah, hasilnya juga salah — seperti resep masakan.",
        analogy: "Bayangkan kamu menyuruh teman: “ambil gelas, tuang air, beri gula”. Kalau urutannya dibalik, airnya tumpah. Robot juga begitu.",
        code: "gerak('kanan');\ngerak('kanan');\ngerak('bawah');",
        points: [
          "Kode dijalankan dari baris paling atas ke bawah.",
          "Setiap pernyataan diakhiri titik koma (;).",
          "Teks di dalam tanda kutip disebut string, misalnya 'kanan'.",
          "Tulisan setelah // adalah komentar: catatan untuk manusia, tidak dijalankan robot."
        ]
      },
      summary: "Kamu belajar bahwa komputer mengeksekusi perintah secara berurutan. Urutan yang tepat menghasilkan hasil yang tepat."
    },
    {
      id: 2,
      slug: "variabel",
      title: "Kotak Penyimpan Arah",
      concept: "Variabel",
      story: "Riko menemukan jalan bercabang dengan permata. Supaya tidak menulis arah berulang-ulang, simpan arah di sebuah variabel.",
      objective: "Lewati semua permata dan berhenti di bendera. Gunakan variabel untuk menyimpan arah.",
      biome: "garden",
      tasks: [
        "Simpan arah \"kanan\" ke variabel bernama arah.",
        "Panggil gerak(arah) sebanyak 6 kali.",
        "Lewati permata di jalan dan berhenti di bendera."
      ],
      map: [
        "#########",
        "#S.*...G#",
        "#########"
      ],
      starter: [
        "// Simpan arah di dalam variabel.",
        "let arah = 'kanan';",
        "",
        "gerak(arah);",
        ""
      ].join("\n"),
      solution: "let arah = 'kanan';\ngerak(arah);\ngerak(arah);\ngerak(arah);\ngerak(arah);\ngerak(arah);\ngerak(arah);",
      hints: [
        "Kamu butuh 6 langkah ke kanan. Coba ganti isi variabel, bukan namanya.",
        "Panggil perintah gerak dengan variabel arah, enam kali. Variabel bernilai 'kanan', jadi robot selalu bergerak ke kanan.",
        "Simpan arah di variabel, lalu panggil gerak(arah) enam kali. Permata otomatis terambil saat robot melewatinya."
      ],
      material: {
        intro: "Variabel itu seperti kotak berlabel. Kamu menyimpan nilai di dalamnya, lalu memakai label itu berkali-kali.",
        analogy: "Bayangkan laci berlabel “arah”. Kamu menaruh kertas bertuliskan “kanan” di dalamnya. Setiap kali butuh, kamu cukup bilang “ambil dari laci arah”.",
        code: "let arah = 'kanan';\ngerak(arah);\narah = 'bawah';\ngerak(arah);",
        points: [
          "let membuat variabel baru. Contoh: let langkah = 3;",
          "Tanda = berarti “isi dengan”, bukan “sama dengan”.",
          "Variabel bisa diganti nilainya kapan saja.",
          "Nama variabel sebaiknya jelas: arah lebih baik daripada x."
        ]
      },
      summary: "Variabel menyimpan nilai dengan nama yang bisa dipakai ulang. Ini membuat kode lebih rapi dan mudah diubah."
    },
    {
      id: 3,
      slug: "percabangan",
      title: "Jalan Bercabang",
      concept: "Percabangan if/else",
      story: "Jalan ke kanan tertutup tembok. Riko harus memeriksa dulu, baru memilih arah. Di sinilah if/else berguna.",
      objective: "Periksa apakah kanan bisa dilewati, pilih jalur yang terbuka, ambil permata, lalu capai bendera.",
      biome: "ruins",
      tasks: [
        "Biarkan if/else memilih jalur yang tidak tertutup tembok.",
        "Setelah itu turun 1 langkah, ke kanan 4 langkah, lalu naik 2 langkah.",
        "Ambil permata di tengah perjalanan."
      ],
      map: [
        "#######",
        "#S#..G#",
        "#.#.#.#",
        "#...*.#",
        "#######"
      ],
      starter: [
        "// Cek dulu, jangan menabrak dinding.",
        "if (bisaLewat('kanan')) {",
        "  gerak('kanan');",
        "} else {",
        "  gerak('bawah');",
        "}",
        "",
        "// Lanjutkan perjalananmu di sini..."
      ].join("\n"),
      solution: "if (bisaLewat('kanan')) {\n  gerak('kanan');\n} else {\n  gerak('bawah');\n}\ngerak('bawah');\ngerak('kanan');\ngerak('kanan');\ngerak('kanan');\ngerak('kanan');\ngerak('atas');\ngerak('atas');",
      hints: [
        "Kanan robot tertutup tembok. Jadi cabang else yang akan dijalankan.",
        "Setelah turun satu langkah, jalanmu berbelok: turun lagi, lalu ke kanan sampai ujung, lalu naik.",
        "Kalau kanan terbuka, gerak ke kanan; kalau tidak, turun. Setelah itu turun sekali lagi, empat langkah ke kanan, lalu dua langkah ke atas."
      ],
      material: {
        intro: "Percabangan membuat program bisa memilih. Program memeriksa suatu kondisi: kalau benar, jalankan satu blok; kalau salah, jalankan blok lain.",
        analogy: "Seperti di persimpangan: “kalau jalan kanan banjir, ambil jalan kiri; kalau tidak, lewat kanan.”",
        code: "if (bisaLewat('kanan')) {\n  gerak('kanan');\n} else {\n  gerak('bawah');\n}",
        points: [
          "Kondisi ditulis di dalam kurung setelah if.",
          "Blok kode dibungkus kurung kurawal { }.",
          "else dijalankan hanya ketika kondisi if salah.",
          "bisaLewat('arah') bernilai true atau false."
        ]
      },
      summary: "if/else memberi program kemampuan mengambil keputusan. Kondisi yang benar menentukan blok mana yang dijalankan."
    },
    {
      id: 4,
      slug: "perulangan",
      title: "Koridor Panjang",
      concept: "Perulangan for",
      story: "Koridor ini panjang. Menulis perintah yang sama lima kali itu melelahkan — dan programmer yang baik itu pemalas: biarkan loop yang bekerja.",
      objective: "Gunakan perulangan agar robot menyusuri koridor, melewati permata, dan berhenti di bendera.",
      biome: "corridor",
      tasks: [
        "Ubah jumlah pengulangan loop menjadi 5.",
        "Isi loop dengan satu perintah gerak ke kanan.",
        "Jalankan dan pastikan permata terlewati."
      ],
      map: [
        "########",
        "#S...*G#",
        "########"
      ],
      starter: [
        "// Ulangi langkah yang sama tanpa menulis 5 baris.",
        "for (let i = 0; i < 5; i++) {",
        "  gerak('kanan');",
        "}",
        ""
      ].join("\n"),
      solution: "for (let i = 0; i < 5; i++) {\ngerak('kanan');\n}",
      hints: [
        "Robot perlu 5 langkah ke kanan. Loop bisa mengulang satu perintah itu.",
        "Atur loop agar menjalankan isi blok 5 kali.",
        "Isi loop dengan gerak('kanan') dan atur jumlah pengulangan menjadi 5. Permata terlewati di langkah keempat."
      ],
      material: {
        intro: "Perulangan menjalankan blok kode berkali-kali. Daripada menulis perintah yang sama 100 kali, kamu tulis sekali di dalam loop.",
        analogy: "Seperti instruksi “lari 5 putaran”. Kamu tidak menulis “lari, lari, lari, lari, lari” — cukup satu aturan dengan jumlah putaran.",
        code: "for (let i = 0; i < 3; i++) {\n  gerak('kanan');\n}",
        points: [
          "for punya tiga bagian: mulai (let i = 0), syarat (i < 3), dan langkah (i++).",
          "i++ berarti tambah i sebanyak 1 setiap putaran.",
          "Loop berhenti saat syarat tidak lagi benar.",
          "Hati-hati: kalau syarat selalu benar, loop tidak berhenti. CodeQuest akan menghentikannya untukmu."
        ]
      },
      summary: "Loop mengulang pekerjaan yang sama tanpa duplikasi kode. Kamu tinggal mengatur berapa kali pengulangan terjadi."
    },
    {
      id: 5,
      slug: "fungsi",
      title: "Bikin Alat Sendiri",
      concept: "Fungsi",
      story: "Riko harus melewati dua permata dengan pola gerak yang sama. Kemas pola itu jadi fungsi supaya bisa dipakai ulang.",
      objective: "Buat fungsi untuk bergerak beberapa langkah, lalu pakai fungsi itu untuk mengambil semua permata dan mencapai bendera.",
      biome: "factory",
      tasks: [
        "Isi fungsi maju dengan gerak ke kanan sebanyak n kali.",
        "Panggil maju(2) tiga kali.",
        "Total 6 langkah: dua permata terambil, lalu berhenti di bendera."
      ],
      map: [
        "#########",
        "#S.*.*.G#",
        "#########"
      ],
      starter: [
        "// Lengkapi fungsi ini, lalu panggil beberapa kali.",
        "function maju(n) {",
        "  for (let i = 0; i < n; i++) {",
        "    // tulis perintah gerak di sini",
        "  }",
        "}",
        "",
        "maju(2);",
        ""
      ].join("\n"),
      solution: "function maju(n) {\n  for (let i = 0; i < n; i++) {\n    gerak('kanan');\n  }\n}\nmaju(2);\nmaju(2);\nmaju(2);",
      hints: [
        "Fungsi maju(n) seharusnya menggerakkan robot ke kanan sebanyak n langkah.",
        "Di dalam loop, panggil gerak('kanan');. Lalu panggil maju(2) tiga kali dari luar fungsi.",
        "Isi fungsi dengan gerak('kanan'), lalu panggil maju(2) tiga kali - total 6 langkah, melewati dua permata."
      ],
      material: {
        intro: "Fungsi adalah blok kode bernama yang bisa dipanggil berkali-kali. Ia bisa menerima input (parameter) dan melakukan tugas tertentu.",
        analogy: "Seperti tombol “buat kopi” di mesin. Kamu cukup menekan tombol dan menentukan jumlah gelas, tanpa tahu seluruh proses di dalamnya.",
        code: "function maju(n) {\n  for (let i = 0; i < n; i++) {\n    gerak('kanan');\n  }\n}\nmaju(3);",
        points: [
          "function nama(parameter) { ... } membuat fungsi.",
          "Parameter n adalah nilai yang dikirim saat fungsi dipanggil.",
          "Panggil fungsi dengan menulis namanya: maju(3);",
          "Fungsi membuat kode lebih pendek dan tidak diulang-ulang."
        ]
      },
      summary: "Fungsi mengemas logika menjadi satu perintah baru. Sekali ditulis, bisa dipakai berkali-kali dengan nilai berbeda."
    },
    {
      id: 6,
      slug: "debugging",
      title: "Riko Salah Arah",
      concept: "Debugging",
      story: "Kode lama di lab ini rusak. Riko berjalan mundur dan berhenti terlalu cepat. Tugasmu: temukan dua bug dan perbaiki.",
      objective: "Perbaiki kode yang rusak sehingga robot mengambil permata dan sampai ke bendera.",
      biome: "night",
      tasks: [
        "Jalankan kode dulu dan lihat di langkah mana robot menabrak.",
        "Perbaiki arah di loop pertama.",
        "Ubah hitungan loop kedua menjadi 4."
      ],
      map: [
        "#########",
        "#S..*..G#",
        "#########"
      ],
      starter: [
        "// Kode ini punya 2 bug. Temukan dan perbaiki!",
        "// Petunjuk: arah dan jumlah pengulangan.",
        "",
        "for (let i = 0; i < 2; i++) {",
        "  gerak('kiri');",
        "}",
        "",
        "for (let i = 0; i < 3; i++) {",
        "  gerak('kanan');",
        "}",
        ""
      ].join("\n"),
      solution: "for (let i = 0; i < 2; i++) {\n  gerak('kanan');\n}\nfor (let i = 0; i < 4; i++) {\n  gerak('kanan');\n}",
      hints: [
        "Jalankan dulu kodenya. Di langkah berapa robot menabrak dinding?",
        "Bug pertama: arah di loop pertama. Bug kedua: hitungan di loop kedua. Total langkah yang dibutuhkan 6.",
        "Ganti arah kiri menjadi kanan, lalu ubah hitungan loop kedua dari 3 menjadi 4."
      ],
      material: {
        intro: "Debugging adalah seni mencari penyebab program tidak berjalan sesuai harapan. Programmer menghabiskan banyak waktu di sini — dan itu normal.",
        analogy: "Seperti mencari lampu yang mati di rumah: periksa satu per satu, mulai dari yang paling mungkin. Jangan ganti seluruh rumah.",
        code: "// Jalankan, baca pesan error, lalu perbaiki satu hal.\nfor (let i = 0; i < 5; i++) {\n  gerak('kanan');\n}",
        points: [
          "Baca pesan error dari baris paling atas — biasanya di situ petunjuknya.",
          "Ubah satu hal, lalu jalankan lagi. Jangan ubah semuanya sekaligus.",
          "Cocokkan jumlah langkah dengan jarak di peta.",
          "Bug yang paling umum: arah salah, hitungan kurang/lebih, dan salah nama variabel."
        ]
      },
      summary: "Debugging berarti menguji, membaca petunjuk, lalu memperbaiki satu masalah pada satu waktu. Kesabaran mengalahkan tebakan."
    }
  ];

  if (typeof module !== "undefined" && module.exports) module.exports = LEVELS;
  else window.LEVELS = LEVELS;
})();
