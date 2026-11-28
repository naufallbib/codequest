/* Cek cepat: semua peta valid dan contoh solusi benar-benar menyelesaikan level.
   Jalankan: node test.js */
const vm = require("vm");
const levels = require("./js/data/levels.js");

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
    vm.runInNewContext(code, ctx, { timeout: 1000 });
  } catch (err) {
    return { error: err.message, collected, pos, goal, moves };
  }
  return { collected, pos, goal, moves };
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
  if (!level.material || !level.material.intro || !level.material.analogy || !level.material.code) {
    fail("materi tidak lengkap: " + level.title);
  }
  if (!Array.isArray(level.hints) || level.hints.length !== 3) fail("hint harus 3: " + level.title);
  if (!level.summary) fail("ringkasan kosong: " + level.title);

  const result = simulate(level, level.solution);
  if (result.error) {
    fail("solusi error di level " + level.id + ": " + result.error);
  } else if (!result.pos || result.pos.r !== result.goal.r || result.pos.c !== result.goal.c) {
    fail("solusi tidak sampai tujuan di level " + level.id);
  } else if (result.collected.size !== (joined.match(/\*/g) || []).length) {
    fail("solusi melewatkan permata di level " + level.id);
  } else {
    console.log("OK level " + level.id + " — " + level.title + " (" + result.moves + " langkah, " + result.collected.size + " permata)");
  }
});

const debugLevel = levels[5];
const broken = simulate(debugLevel, debugLevel.starter);
if (!broken.error) fail("starter level debugging seharusnya belum berhasil");

if (failures) {
  console.error("\n" + failures + " masalah ditemukan.");
  process.exit(1);
}
console.log("\nSemua level lolos validasi.");
