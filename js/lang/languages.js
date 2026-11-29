/* Paket bahasa CodeQuest.
   Setiap bahasa punya sintaks untuk membangun kode level + panduan.
   Eksekusi: kode diterjemahkan ke JavaScript oleh js/lang/compiler.js,
   lalu dijalankan di Web Worker yang sama. Ini subset edukasi, bukan
   implementasi penuh bahasa tersebut. */
(function (root) {
  const LANGUAGES = [];
  const GAMES = 6;

  function indent(lines, unit) {
    if (typeof lines === "string") lines = lines.split("\n");
    return lines
      .filter(function (line) {
        return line !== null && line !== undefined;
      })
      .map(function (line) {
        return String(line)
          .split("\n")
          .map(function (part) {
            return unit + part;
          })
          .join("\n");
      })
      .join("\n");
  }

  function brace(head, body, unit) {
    return head + " {\n" + indent(body, unit || "  ") + "\n}";
  }

  function block(head, body, end, unit) {
    return head + "\n" + indent(body, unit || "  ") + "\n" + end;
  }

  function makeBrace(parts) {
    return Object.assign(
      {
        term: ";",
        comment: function (text) {
          return "// " + text;
        },
        move: function (dir) {
          return 'gerak("' + dir + '");';
        },
        moveVar: function (name) {
          return "gerak(" + this.ref(name) + ");";
        },
        call: function (name, arg) {
          return name + "(" + arg + ");";
        },
        ifElse: function (cond, thenLines, elseLines) {
          return "if (" + cond + ") {\n" + indent(thenLines, "  ") + "\n} else {\n" + indent(elseLines, "  ") + "\n}";
        },
        forCount: function (count, body) {
          return brace("for (let i = 0; i < " + count + "; i++)", body);
        },
        func: function (name, param, body) {
          return brace("function " + name + "(" + param + ")", body);
        },
        varDecl: function (name, value) {
          return "let " + name + " = " + value + ";";
        },
        ref: function (name) {
          return name;
        },
        print: function (value) {
          return "console.log(" + value + ");";
        }
      },
      parts
    );
  }

  /* ---------------- JavaScript ---------------- */
  LANGUAGES.push({
    id: "javascript",
    name: "JavaScript",
    short: "JS",
    tagline: "Bahasa web, jalan di mana-mana",
    about: "JavaScript adalah bahasa resmi browser. Hampir semua situs memakainya untuk membuat halaman interaktif, dan sekarang juga dipakai di server lewat Node.js.",
    usedFor: "Website, aplikasi web, server, otomasi, game browser.",
    note: "Sintaksnya memakai kurung kurawal { } dan titik koma. Di CodeQuest kamu menulis perintah langsung tanpa pembungkus fungsi.",
    accent: "#c79212",
    accentDark: "#8a6208",
    accentSoft: "#fbf2d8",
    codeBg: "#1f2418",
    syntax: makeBrace({
      move: function (dir) {
        return 'gerak("' + dir + '");';
      },
      ifElse: function (cond, thenLines, elseLines) {
        return "if (" + cond + ") {\n" + indent(thenLines, "  ") + "\n} else {\n" + indent(elseLines, "  ") + "\n}";
      }
    })
  });

  /* ---------------- TypeScript ---------------- */
  LANGUAGES.push({
    id: "typescript",
    name: "TypeScript",
    short: "TS",
    tagline: "JavaScript dengan pengaman tipe",
    about: "TypeScript adalah JavaScript yang diberi tipe data. Tipe membantu menangkap kesalahan lebih awal, terutama di proyek besar.",
    usedFor: "Aplikasi web skala besar, backend, tools, library.",
    note: "Tulis tipe setelah nama variabel atau parameter, misalnya let skor: number = 0. CodeQuest menghapus tipe sebelum menjalankan kode.",
    accent: "#2f74c0",
    accentDark: "#1f538c",
    accentSoft: "#e5effa",
    codeBg: "#16202e",
    syntax: makeBrace({
      varDecl: function (name, value) {
        return "let " + name + ": string = " + value + ";";
      },
      func: function (name, param, body) {
        return brace("function " + name + "(" + param + ": number): void", body);
      },
      forCount: function (count, body) {
        return brace("for (let i: number = 0; i < " + count + "; i++)", body);
      }
    })
  });

  /* ---------------- Python ---------------- */
  LANGUAGES.push({
    id: "python",
    name: "Python",
    short: "Py",
    tagline: "Paling ramah untuk pemula",
    about: "Python terkenal karena sintaksnya bersih dan mudah dibaca. Banyak dipakai untuk pemula, data science, AI, dan otomasi.",
    usedFor: "Data science, AI, automasi, backend, scripting.",
    note: "Blok kode memakai indentasi, bukan kurung kurawal. Gunakan 4 spasi untuk isi if, loop, atau fungsi.",
    accent: "#3b7fbd",
    accentDark: "#265d93",
    accentSoft: "#e4f0fa",
    codeBg: "#16232e",
    syntax: {
      term: "",
      comment: function (text) {
        return "# " + text;
      },
      move: function (dir) {
        return 'gerak("' + dir + '")';
      },
      moveVar: function (name) {
        return "gerak(" + name + ")";
      },
      call: function (name, arg) {
        return name + "(" + arg + ")";
      },
      varDecl: function (name, value) {
        return name + " = " + value;
      },
      ref: function (name) {
        return name;
      },
      print: function (value) {
        return "print(" + value + ")";
      },
      ifElse: function (cond, thenLines, elseLines) {
        return block("if " + cond + ":", thenLines, "else:\n" + indent(elseLines, "    "), "    ");
      },
      forCount: function (count, body) {
        return block("for i in range(" + count + "):", body, "", "    ").replace(/\n$/, "");
      },
      func: function (name, param, body) {
        return block("def " + name + "(" + param + "):", body, "", "    ").replace(/\n$/, "");
      }
    }
  });

  /* ---------------- Lua ---------------- */
  LANGUAGES.push({
    id: "lua",
    name: "Lua",
    short: "Lua",
    tagline: "Ringan, populer di game",
    about: "Lua adalah bahasa kecil dan cepat yang banyak dipakai sebagai bahasa skrip di game, termasuk Roblox dan mesin game lainnya.",
    usedFor: "Game scripting, Roblox, embedded system, tools.",
    note: "Blok ditutup dengan end. Variabel lokal memakai local. Indeks loop sering dimulai dari 1.",
    accent: "#4b5bd6",
    accentDark: "#333fa4",
    accentSoft: "#e7e9fb",
    codeBg: "#1a1c33",
    syntax: {
      term: "",
      comment: function (text) {
        return "-- " + text;
      },
      move: function (dir) {
        return 'gerak("' + dir + '")';
      },
      moveVar: function (name) {
        return "gerak(" + name + ")";
      },
      call: function (name, arg) {
        return name + "(" + arg + ")";
      },
      varDecl: function (name, value) {
        return "local " + name + " = " + value;
      },
      ref: function (name) {
        return name;
      },
      print: function (value) {
        return "print(" + value + ")";
      },
      ifElse: function (cond, thenLines, elseLines) {
        return block("if " + cond + " then", thenLines, "else\n" + indent(elseLines, "  ") + "\nend");
      },
      forCount: function (count, body) {
        return block("for i = 1, " + count + " do", body, "end");
      },
      func: function (name, param, body) {
        return block("function " + name + "(" + param + ")", body, "end");
      }
    }
  });

  /* ---------------- Ruby ---------------- */
  LANGUAGES.push({
    id: "ruby",
    name: "Ruby",
    short: "Rb",
    tagline: "Kode yang enak dibaca manusia",
    about: "Ruby dirancang agar menyenangkan dibaca dan ditulis. Terkenal lewat framework Ruby on Rails untuk membangun web dengan cepat.",
    usedFor: "Web (Rails), automasi, prototyping, scripting.",
    note: "Blok ditutup dengan end. Ruby sering punya banyak cara untuk hal yang sama; di sini kita pakai bentuk yang paling sederhana.",
    accent: "#c33b48",
    accentDark: "#92232f",
    accentSoft: "#fbe5e7",
    codeBg: "#2b1719",
    syntax: {
      term: "",
      comment: function (text) {
        return "# " + text;
      },
      move: function (dir) {
        return 'gerak("' + dir + '")';
      },
      moveVar: function (name) {
        return "gerak(" + name + ")";
      },
      call: function (name, arg) {
        return name + "(" + arg + ")";
      },
      varDecl: function (name, value) {
        return name + " = " + value;
      },
      ref: function (name) {
        return name;
      },
      print: function (value) {
        return "puts " + value;
      },
      ifElse: function (cond, thenLines, elseLines) {
        return block("if " + cond, thenLines, "else\n" + indent(elseLines, "  ") + "\nend");
      },
      forCount: function (count, body) {
        return block(count + ".times do", body, "end");
      },
      func: function (name, param, body) {
        return block("def " + name + "(" + param + ")", body, "end");
      }
    }
  });

  /* ---------------- PHP ---------------- */
  LANGUAGES.push({
    id: "php",
    name: "PHP",
    short: "PHP",
    tagline: "Kekuatan lama web server",
    about: "PHP adalah bahasa server yang sangat banyak dipakai situs web, termasuk WordPress. Hampir separuh web pernah atau masih memakainya.",
    usedFor: "Website dinamis, WordPress, backend, API.",
    note: "Variabel diawali tanda $, misalnya $arah. Di CodeQuest tanda <?php tidak perlu ditulis karena pembungkusnya otomatis.",
    accent: "#6c64b7",
    accentDark: "#4f478f",
    accentSoft: "#eceaf9",
    codeBg: "#1e1b2e",
    syntax: {
      term: ";",
      comment: function (text) {
        return "// " + text;
      },
      move: function (dir) {
        return 'gerak("' + dir + '");';
      },
      moveVar: function (name) {
        return "gerak(" + this.ref(name) + ");";
      },
      call: function (name, arg) {
        return name + "(" + arg + ");";
      },
      varDecl: function (name, value) {
        return "$" + name + " = " + value + ";";
      },
      ref: function (name) {
        return "$" + name;
      },
      print: function (value) {
        return "echo " + value + ";";
      },
      ifElse: function (cond, thenLines, elseLines) {
        return "if (" + cond + ") {\n" + indent(thenLines, "  ") + "\n} else {\n" + indent(elseLines, "  ") + "\n}";
      },
      forCount: function (count, body) {
        return brace("for ($i = 0; $i < " + count + "; $i++)", body);
      },
      func: function (name, param, body) {
        return brace("function " + name + "($" + param + ")", body);
      }
    }
  });

  /* ---------------- C ---------------- */
  LANGUAGES.push({
    id: "c",
    name: "C",
    short: "C",
    tagline: "Fondasi dari banyak bahasa",
    about: "C adalah bahasa tua yang masih sangat penting. Sistem operasi, database, dan bahasa modern banyak yang dibangun dengan C atau terinspirasi darinya.",
    usedFor: "Sistem operasi, embedded, driver, performa tinggi.",
    note: "C membutuhkan tipe data seperti int dan char*. String memakai char *nama. CodeQuest menambahkan pembungkus program otomatis.",
    accent: "#5f7180",
    accentDark: "#43525e",
    accentSoft: "#e9edf0",
    codeBg: "#182026",
    syntax: makeBrace({
      varDecl: function (name, value) {
        return "char *" + name + " = " + value + ";";
      },
      forCount: function (count, body) {
        return brace("for (int i = 0; i < " + count + "; i++)", body);
      },
      func: function (name, param, body) {
        return brace("void " + name + "(int " + param + ")", body);
      },
      print: function (value) {
        return "printf(" + value + ");";
      }
    })
  });

  /* ---------------- Go ---------------- */
  LANGUAGES.push({
    id: "go",
    name: "Go",
    short: "Go",
    tagline: "Sederhana, cepat, cocok untuk server",
    about: "Go dibuat di Google untuk menggabungkan kesederhanaan dengan performa. Banyak dipakai untuk layanan cloud, CLI, dan sistem jaringan.",
    usedFor: "Backend, cloud, CLI, jaringan, microservice.",
    note: "Variabel baru memakai :=. Tipe ditulis setelah nama parameter, misalnya n int. Pembungkus package dan func main otomatis.",
    accent: "#0e9ab0",
    accentDark: "#087184",
    accentSoft: "#e1f5f8",
    codeBg: "#0f2528",
    syntax: makeBrace({
      varDecl: function (name, value) {
        return name + " := " + value;
      },
      forCount: function (count, body) {
        return brace("for i := 0; i < " + count + "; i++", body);
      },
      func: function (name, param, body) {
        return brace("func " + name + "(" + param + " int)", body);
      },
      print: function (value) {
        return "fmt.Println(" + value + ")";
      }
    })
  });

  /* ---------------- Java ---------------- */
  LANGUAGES.push({
    id: "java",
    name: "Java",
    short: "Jv",
    tagline: "Klasik, kuat, banyak dipakai perusahaan",
    about: "Java adalah bahasa berorientasi objek yang sangat populer di aplikasi perusahaan, Android, dan sistem besar. Prinsipnya: tulis sekali, jalan di mana-mana.",
    usedFor: "Android, backend perusahaan, aplikasi desktop, big data.",
    note: "Variabel butuh tipe: String arah = \"kanan\";. CodeQuest menambahkan class dan main otomatis, jadi kamu fokus ke isi program.",
    accent: "#c25a1c",
    accentDark: "#93400f",
    accentSoft: "#fbe9dd",
    codeBg: "#2a1b12",
    syntax: makeBrace({
      varDecl: function (name, value) {
        return "String " + name + " = " + value + ";";
      },
      forCount: function (count, body) {
        return brace("for (int i = 0; i < " + count + "; i++)", body);
      },
      func: function (name, param, body) {
        return brace("void " + name + "(int " + param + ")", body);
      },
      print: function (value) {
        return "System.out.println(" + value + ");";
      }
    })
  });

  /* ---------------- Kotlin ---------------- */
  LANGUAGES.push({
    id: "kotlin",
    name: "Kotlin",
    short: "Kt",
    tagline: "Modern, resmi untuk Android",
    about: "Kotlin adalah bahasa modern yang berjalan di atas JVM dan menjadi pilihan resmi Android. Sintaksnya lebih ringkas daripada Java.",
    usedFor: "Android, backend JVM, aplikasi multiplatform.",
    note: "Gunakan val untuk nilai tetap dan var untuk nilai yang berubah. Rentang 0 until n dipakai untuk loop.",
    accent: "#7a4fd0",
    accentDark: "#5a35a4",
    accentSoft: "#efe8fb",
    codeBg: "#211a33",
    syntax: makeBrace({
      term: "",
      move: function (dir) {
        return 'gerak("' + dir + '")';
      },
      varDecl: function (name, value) {
        return "var " + name + " = " + value;
      },
      forCount: function (count, body) {
        return brace("for (i in 0 until " + count + ")", body);
      },
      func: function (name, param, body) {
        return brace("fun " + name + "(" + param + ": Int)", body);
      },
      print: function (value) {
        return "println(" + value + ")";
      }
    })
  });

  /* ---------------- Swift ---------------- */
  LANGUAGES.push({
    id: "swift",
    name: "Swift",
    short: "Sw",
    tagline: "Bahasa modern untuk Apple",
    about: "Swift dikembangkan Apple untuk aplikasi iOS, macOS, dan watchOS. Sintaksnya modern, aman, dan cepat.",
    usedFor: "Aplikasi iOS/macOS, server, tools Apple.",
    note: "Gunakan var untuk variabel. Loop memakai rentang 0..<n. Parameter fungsi memakai label _ agar dipanggil tanpa nama label.",
    accent: "#dd5f22",
    accentDark: "#a84112",
    accentSoft: "#fceae1",
    codeBg: "#2c1a12",
    syntax: makeBrace({
      term: "",
      move: function (dir) {
        return 'gerak("' + dir + '")';
      },
      varDecl: function (name, value) {
        return "var " + name + " = " + value;
      },
      forCount: function (count, body) {
        return brace("for i in 0..<" + count, body);
      },
      func: function (name, param, body) {
        return brace("func " + name + "(_ " + param + ": Int)", body);
      },
      print: function (value) {
        return "print(" + value + ")";
      }
    })
  });

  /* ---------------- Rust ---------------- */
  LANGUAGES.push({
    id: "rust",
    name: "Rust",
    short: "Rs",
    tagline: "Aman dan cepat tanpa garbage collector",
    about: "Rust terkenal karena keamanan memori tanpa garbage collector. Cocok untuk sistem yang butuh performa dan keandalan tinggi.",
    usedFor: "Sistem, WebAssembly, CLI, embedded, infrastruktur.",
    note: "Variabel memakai let. Rentang 0..n dipakai untuk loop. Pembungkus fn main otomatis.",
    accent: "#a3542b",
    accentDark: "#7b3a19",
    accentSoft: "#f5e8df",
    codeBg: "#261912",
    syntax: makeBrace({
      varDecl: function (name, value) {
        return "let " + name + " = " + value + ";";
      },
      forCount: function (count, body) {
        return brace("for __i in 0.." + count, body);
      },
      func: function (name, param, body) {
        return brace("fn " + name + "(" + param + ": i32)", body);
      },
      print: function (value) {
        return "println!(" + value + ");";
      }
    })
  });

  /* ---------------- builders ---------------- */
  /* Bungkus isi program dengan struktur asli tiap bahasa:
     deklarasi main, class, atau tag pembuka PHP. */
  const WRAPPERS = {
    c: function (body) {
      return "#include <stdio.h>\n\nint main(void) {\n" + indent(body, "  ") + "\n  return 0;\n}";
    },
    go: function (body) {
      return 'package main\n\nimport "fmt"\n\nfunc main() {\n' + indent(body, "  ") + "\n}";
    },
    java: function (body) {
      return "class Robot {\n  public static void main(String[] args) {\n" + indent(body, "    ") + "\n  }\n}";
    },
    kotlin: function (body) {
      return "fun main() {\n" + indent(body, "  ") + "\n}";
    },
    rust: function (body) {
      return "fn main() {\n" + indent(body, "  ") + "\n}";
    },
    php: function (body) {
      return "<?php\n" + body;
    }
  };

  function program(lang, body) {
    const wrap = WRAPPERS[lang.id];
    return wrap ? wrap(body) : body;
  }

  function moves(lang, count, dir) {
    const list = [];
    for (let i = 0; i < count; i++) list.push(lang.syntax.move(dir || "kanan"));
    return list;
  }

  function solution(lang, id) {
    const s = lang.syntax;
    switch (id) {
      case 1:
        return moves(lang, 4).join("\n");
      case 2:
        return [s.varDecl("arah", '"kanan"')]
          .concat(Array.from({ length: 6 }, function () {
            return s.moveVar("arah");
          }))
          .join("\n");
      case 3:
        return [
          s.ifElse('bisaLewat("kanan")', [s.move("kanan")], [s.move("bawah")]),
          s.move("bawah")
        ]
          .concat(moves(lang, 4, "kanan"))
          .concat(moves(lang, 2, "atas"))
          .join("\n");
      case 4:
        return s.forCount("5", [s.move("kanan")]);
      case 5:
        return [
          s.func("maju", "n", [s.forCount(s.ref("n"), [s.move("kanan")])]),
          s.call("maju", "2"),
          s.call("maju", "2"),
          s.call("maju", "2")
        ].join("\n");
      case 6:
        return [
          s.forCount("2", [s.move("kanan")]),
          s.forCount("4", [s.move("kanan")])
        ].join("\n");
      default:
        return "";
    }
  }

  function starter(lang, id) {
    const s = lang.syntax;
    switch (id) {
      case 1:
        return [
          s.comment("Tugas: tambah perintah gerak ke kanan sampai total 4."),
          s.comment("Sudah ada 1 langkah, tambah 3 lagi di bawah ini."),
          "",
          s.move("kanan")
        ].join("\n");
      case 2:
        return [
          s.comment("Tugas: panggil gerak(arah) sampai total 6 langkah."),
          s.comment("Baru ada 1 langkah, tambah 5 lagi."),
          "",
          s.varDecl("arah", '"kanan"'),
          s.moveVar("arah")
        ].join("\n");
      case 3:
        return [
          s.comment("Tugas: lanjutkan jalan setelah if/else di bawah."),
          s.comment("Rencana: turun 1, ke kanan 4, lalu naik 2."),
          "",
          s.ifElse('bisaLewat("kanan")', [s.move("kanan")], [s.move("bawah")]),
          s.comment("Tambahkan sisa langkahnya di sini...")
        ].join("\n");
      case 4:
        return [
          s.comment("Tugas: ubah angka 2 menjadi 5 pada loop ini."),
          s.forCount("2", [s.move("kanan")])
        ].join("\n");
      case 5:
        return [
          s.comment("Tugas: isi fungsi maju, lalu panggil maju(2) tiga kali."),
          s.func("maju", "n", [s.comment("tulis gerak ke kanan sebanyak n kali di sini")]),
          s.call("maju", "2")
        ].join("\n");
      case 6:
        return [
          s.comment("Tugas: ada 2 bug. Jalankan dulu, lalu perbaiki satu per satu."),
          s.comment("Bug 1: arah loop pertama. Bug 2: hitungan loop kedua."),
          "",
          s.forCount("2", [s.move("kiri")]),
          s.forCount("3", [s.move("kanan")])
        ].join("\n");
      default:
        return "";
    }
  }

  function materialCode(lang, id) {
    const s = lang.syntax;
    switch (id) {
      case 1:
        return [s.comment("dua langkah ke kanan"), s.move("kanan"), s.move("kanan")].join("\n");
      case 2:
        return [s.varDecl("arah", '"kanan"'), s.moveVar("arah"), s.moveVar("arah")].join("\n");
      case 3:
        return [
          s.ifElse('bisaLewat("kanan")', [s.move("kanan")], [s.move("bawah")]),
          s.comment("blok yang dipilih otomatis dijalankan")
        ].join("\n");
      case 4:
        return [s.comment("ulangi 3 kali"), s.forCount("3", [s.move("kanan")])].join("\n");
      case 5:
        return [s.func("maju", "n", [s.forCount(s.ref("n"), [s.move("kanan")])]), s.call("maju", "3")].join("\n");
      case 6:
        return [s.comment("Baca error, perbaiki satu hal, jalankan lagi."), s.forCount("4", [s.move("kanan")])].join("\n");
      default:
        return "";
    }
  }

  function materialPoints(lang, id) {
    const s = lang.syntax;
    const end = s.term ? "titik koma (;)" : "akhir baris";
    switch (id) {
      case 1:
        return [
          "Kode dijalankan dari baris paling atas ke bawah.",
          "Setiap pernyataan biasanya diakhiri " + end + ".",
          'Teks di dalam tanda kutip disebut string, misalnya "kanan".',
          "Komentar " + s.comment("catatan") + " hanya untuk manusia, tidak dijalankan robot."
        ];
      case 2:
        return [
          "Buat variabel dengan " + s.varDecl("arah", '"kanan"') + ".",
          "Tanda = berarti “isi dengan”, bukan “sama dengan”.",
          "Variabel bisa diganti nilainya kapan saja.",
          "Nama variabel sebaiknya jelas: arah lebih baik daripada x."
        ];
      case 3:
        return [
          "if memeriksa kondisi: blok dijalankan hanya jika kondisinya benar.",
          "else dijalankan hanya ketika kondisi if salah.",
          "Kondisi bisa berupa hasil bisaLewat(\"arah\") yang bernilai true atau false.",
          "Blok kode ditulis sesuai aturan bahasa ini: " + blockStyle(lang) + "."
        ];
      case 4:
        return [
          "Loop menjalankan blok kode berkali-kali tanpa menulis ulang perintahnya.",
          "Angka pengulangan menentukan berapa kali blok dijalankan.",
          "Loop berhenti setelah jumlah pengulangan selesai.",
          "Loop yang tidak pernah berhenti akan dihentikan otomatis oleh CodeQuest."
        ];
      case 5:
        return [
          "Fungsi adalah blok kode bernama yang bisa dipanggil berkali-kali.",
          "Parameter menerima nilai yang dikirim saat fungsi dipanggil.",
          "Panggil fungsi dengan menulis namanya dan argumennya.",
          "Fungsi membuat kode lebih pendek dan tidak diulang-ulang."
        ];
      case 6:
        return [
          "Baca pesan error dari baris paling atas, biasanya di situ petunjuknya.",
          "Ubah satu hal lalu jalankan lagi. Jangan ubah semuanya sekaligus.",
          "Cocokkan jumlah langkah dengan jarak di peta.",
          "Bug paling umum: arah salah, hitungan kurang atau lebih, dan salah nama variabel."
        ];
      default:
        return [];
    }
  }

  function blockStyle(lang) {
    if (lang.id === "python") return "memakai indentasi 4 spasi";
    if (lang.id === "lua" || lang.id === "ruby") return "dibuka dengan if dan ditutup dengan end";
    return "dibungkus kurung kurawal { }";
  }

  function find(id) {
    return LANGUAGES.find(function (lang) {
      return lang.id === id;
    }) || LANGUAGES[0];
  }

  const API = {
    list: LANGUAGES,
    find: find,
    count: LANGUAGES.length,
    levels: GAMES,
    code: function (langId, levelId, kind) {
      const lang = find(langId);
      if (kind === "starter") return program(lang, starter(lang, levelId));
      if (kind === "material") return program(lang, materialCode(lang, levelId));
      return program(lang, solution(lang, levelId));
    },
    solution: function (langId, levelId) {
      const lang = find(langId);
      return program(lang, solution(lang, levelId));
    },
    starter: function (langId, levelId) {
      const lang = find(langId);
      return program(lang, starter(lang, levelId));
    },
    materialCode: function (langId, levelId) {
      const lang = find(langId);
      return program(lang, materialCode(lang, levelId));
    },
    materialPoints: function (langId, levelId) {
      return materialPoints(find(langId), levelId);
    },
    blockStyle: function (langId) {
      return blockStyle(find(langId));
    }
  };

  root.CQ_LANGUAGES = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
