/* Cek cepat: peta valid, semua solusi 12 bahasa benar-benar menyelesaikan level.
   Jalankan: node test.js */
const vm = require("vm");
const levels = require("./js/data/levels.js");
const LANGUAGES = require("./js/lang/languages.js");
const compiler = require("./js/lang/compiler.js");

let failures = 0;

function fail(message) {
  failures += 1;
  console.error("GAGAL: " + message);
}

function simulate(level, code) {
  const map = level.map;
  const dirs = { kanan: [0, 1], kiri: [0, -1], atas: [-1, 0], bawah: [1, 0] };
  let pos = null;
  let goal = null;
  const gems = new Set();
  map.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === "S") pos = { r, c };
      if (ch === "G") goal = { r, c };
      if (ch === "*") gems.add(r + "," + c);
    });
  });
  const collected = new Set();
  let moves = 0;
  const isWall = (r, c) =>
    r < 0 || c < 0 || r >= map.length || c >= map[0].length || map[r][c] === "#";
  const ctx = {
    gerak(dir) {
      const d = dirs[dir];
      if (!d) throw new Error("arah tidak dikenal: " + dir);
      const nr = pos.r + d[0];
      const nc = pos.c + d[1];
      if (isWall(nr, nc)) throw new Error("menabrak dinding");
      pos = { r: nr, c: nc };
      moves += 1;
      if (moves > 250) throw new Error("terlalu banyak langkah");
      if (gems.has(nr + "," + nc)) collected.add(nr + "," + nc);
    },
    bisaLewat(dir) {
      const d = dirs[dir];
      return !!d && !isWall(pos.r + d[0], pos.c + d[1]);
    },
    posisi() {
      return { baris: pos.r + 1, kolom: pos.c + 1 };
    },
    console: { log() {} }
  };
  try {
    vm.runInNewContext('"use strict";\n' + code, ctx, { timeout: 3000 });
  } catch (err) {
    return { error: err.message, collected, pos, goal, moves };
  }
  return { collected, pos, goal, moves };
}

function compiles(level, lang, source) {
  try {
    new vm.Script(compiler.compile(source, lang.id), { timeout: 1000 });
    return true;
  } catch (err) {
    return err.message;
  }
}

function totalGems(level) {
  return level.map.join("").split("*").length - 1;
}

const ids = new Set();
levels.forEach((level, index) => {
  if (level.id !== index + 1) fail("id level tidak berurutan di " + level.title);
  if (ids.has(level.id)) fail("id duplikat: " + level.id);
  ids.add(level.id);

  const widths = new Set(level.map.map((row) => row.length));
  if (widths.size !== 1) fail("lebar peta tidak konsisten: " + level.title);
  const joined = level.map.join("");
  if ((joined.match(/S/g) || []).length !== 1) fail("harus ada tepat satu S: " + level.title);
  if ((joined.match(/G/g) || []).length !== 1) fail("harus ada tepat satu G: " + level.title);
  if (!level.material || !level.material.intro || !level.material.analogy) {
    fail("materi tidak lengkap: " + level.title);
  }
  if (!Array.isArray(level.hints) || level.hints.length !== 3) fail("hint harus 3: " + level.title);
  if (!Array.isArray(level.tasks) || level.tasks.length < 3) fail("tugas harus 3: " + level.title);
  if (!level.summary) fail("ringkasan kosong: " + level.title);
  if (!level.biome) fail("biome kosong: " + level.title);
});

if (LANGUAGES.list.length < 12) fail("jumlah bahasa kurang dari 12");
if (new Set(LANGUAGES.list.map((l) => l.id)).size !== LANGUAGES.list.length) fail("id bahasa duplikat");

LANGUAGES.list.forEach((lang) => {
  let ok = 0;
  levels.forEach((level) => {
    const source = LANGUAGES.solution(lang.id, level.id);
    const compiled = compiler.compile(source, lang.id);
    const result = simulate(level, compiled);
    if (result.error) {
      fail(lang.name + " level " + level.id + " error: " + result.error);
      return;
    }
    if (!result.pos || result.pos.r !== result.goal.r || result.pos.c !== result.goal.c) {
      fail(lang.name + " level " + level.id + " tidak sampai tujuan");
      return;
    }
    if (result.collected.size !== totalGems(level)) {
      fail(lang.name + " level " + level.id + " melewatkan permata");
      return;
    }
    ok += 1;

    const starter = LANGUAGES.starter(lang.id, level.id);
    const starterSyntax = compiles(level, lang, starter);
    if (starterSyntax !== true) fail(lang.name + " starter level " + level.id + " tidak valid: " + starterSyntax);
    const broken = simulate(level, compiler.compile(starter, lang.id));
    if (!broken.error && broken.pos && broken.pos.r === broken.goal.r && broken.pos.c === broken.goal.c) {
      fail(lang.name + " starter level " + level.id + " sudah berhasil, harusnya belum");
    }

    const materialCode = LANGUAGES.materialCode(lang.id, level.id);
    const materialSyntax = compiles(level, lang, materialCode);
    if (materialSyntax !== true) fail(lang.name + " contoh materi level " + level.id + " tidak valid: " + materialSyntax);
    const points = LANGUAGES.materialPoints(lang.id, level.id);
    if (!Array.isArray(points) || points.length < 4) fail(lang.name + " poin materi level " + level.id + " kurang");
  });
  if (ok === levels.length) console.log("OK " + lang.name.padEnd(12) + " — 6 level lolos");
});

if (failures) {
  console.error("\n" + failures + " masalah ditemukan.");
  process.exit(1);
}
console.log("\nSemua " + LANGUAGES.list.length + " bahasa × " + levels.length + " level lolos validasi.");
