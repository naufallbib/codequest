/* Sandbox eksekusi kode pengguna.
   - Kode berjalan di Web Worker terpisah: tidak bisa menyentuh DOM/halaman.
   - Timeout 2,5 detik + batas 250 langkah: loop tak berujung tidak membekukan tab.
   - Semua pergerakan disimulasikan di dalam worker, lalu dikirim ke UI. */
(function () {
  const CQ = (window.CQ = window.CQ || {});
  const TIMEOUT_MS = 2500;
  const MAX_CODE_LENGTH = 20000;
  const MAX_STEPS = 250;
  let activeWorker = null;

  function workerBody() {
    const DIRS = {
      kanan: [0, 1],
      kiri: [0, -1],
      atas: [-1, 0],
      bawah: [1, 0]
    };

    self.onmessage = function (event) {
      const data = event.data || {};
      const map = data.map || [];
      const code = String(data.code || "");
      const height = map.length;
      const width = map[0] ? map[0].length : 0;

      let start = { r: 1, c: 1 };
      let goal = null;
      const gems = new Set();

      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
          const ch = map[r][c];
          if (ch === "S") start = { r: r, c: c };
          if (ch === "*") gems.add(r + "," + c);
          if (ch === "G") goal = { r: r, c: c };
        }
      }

      const pos = { r: start.r, c: start.c };
      const collected = new Set();
      const steps = [{ r: start.r, c: start.c, kind: "start" }];
      const logs = [];
      let moveCount = 0;
      let error = null;

      function isWall(r, c) {
        if (r < 0 || c < 0 || r >= height || c >= width) return true;
        return map[r][c] === "#";
      }

      function gerak(arah) {
        const delta = DIRS[arah];
        if (!delta) {
          throw new Error("Arah \"" + arah + "\" tidak dikenal. Pakai 'kanan', 'kiri', 'atas', atau 'bawah'.");
        }
        const nr = pos.r + delta[0];
        const nc = pos.c + delta[1];
        if (isWall(nr, nc)) {
          steps.push({ r: pos.r, c: pos.c, kind: "bump", arah: arah });
          throw new Error("Robot menabrak dinding saat mencoba bergerak ke " + arah + ". Cek lagi arah dan jaraknya.");
        }
        moveCount += 1;
        if (moveCount > 250) {
          throw new Error("Robot sudah bergerak lebih dari 250 langkah. Sepertinya ada perulangan yang tidak berhenti.");
        }
        pos.r = nr;
        pos.c = nc;
        const key = nr + "," + nc;
        const gotGem = gems.has(key) && !collected.has(key);
        if (gotGem) collected.add(key);
        const onGoal = !!(goal && nr === goal.r && nc === goal.c);
        steps.push({ r: nr, c: nc, kind: "move", gem: gotGem, goal: onGoal });
      }

      function bisaLewat(arah) {
        const delta = DIRS[arah];
        if (!delta) {
          throw new Error("Arah \"" + arah + "\" tidak dikenal. Pakai 'kanan', 'kiri', 'atas', atau 'bawah'.");
        }
        return !isWall(pos.r + delta[0], pos.c + delta[1]);
      }

      function posisi() {
        return { baris: pos.r + 1, kolom: pos.c + 1 };
      }

      const fakeConsole = {
        log: function () {
          if (logs.length >= 20) return;
          const parts = [];
          for (let i = 0; i < arguments.length; i++) {
            const value = arguments[i];
            try {
              parts.push(typeof value === "string" ? value : JSON.stringify(value));
            } catch (ignored) {
              parts.push(String(value));
            }
          }
          logs.push(parts.join(" "));
        }
      };
      fakeConsole.info = fakeConsole.log;
      fakeConsole.warn = fakeConsole.log;
      fakeConsole.error = fakeConsole.log;

      try {
        const fn = new Function(
          "gerak",
          "bisaLewat",
          "posisi",
          "console",
          "self",
          "importScripts",
          "fetch",
          '"use strict";\n' + code
        );
        fn(gerak, bisaLewat, posisi, fakeConsole, undefined, undefined, undefined);
      } catch (err) {
        error = normalizeError(err);
      }

      self.postMessage({
        steps: steps,
        collected: Array.from(collected),
        final: { r: pos.r, c: pos.c },
        reached: !!(goal && pos.r === goal.r && pos.c === goal.c),
        goal: goal,
        totalGems: gems.size,
        error: error,
        logs: logs
      });
    };

    function normalizeError(err) {
      if (!err) return "Terjadi kesalahan yang tidak diketahui.";
      if (err && err.__friendly) return err.message;
      const name = err.name || "Error";
      const message = String(err.message || "");
      if (name === "SyntaxError") {
        return "Ada salah tulis kode (syntax error). Periksa tanda kutip, tanda kurung (), dan kurung kurawal {}.";
      }
      if (name === "ReferenceError") {
        const match = message.match(/([\w$]+) is not defined/);
        if (match) return "Nama \"" + match[1] + "\" belum dibuat. Cek ejaan variabel atau fungsinya, ya.";
        return "Ada nama yang belum dideklarasikan. Cek ejaan variabel atau fungsi.";
      }
      if (name === "TypeError") {
        return "Jenis datanya tidak cocok. Contoh: memanggil sesuatu yang bukan fungsi, atau membaca properti dari nilai kosong.";
      }
      if (name === "RangeError") {
        return "Terlalu banyak pemanggilan bertumpuk. Mungkin fungsi memanggil dirinya sendiri tanpa henti.";
      }
      return message || "Terjadi kesalahan saat menjalankan kode.";
    }
  }

  function validate(code) {
    if (!code || !code.trim()) return "Editor masih kosong. Tulis minimal satu perintah, misalnya gerak('kanan');";
    if (code.length > MAX_CODE_LENGTH) return "Kode terlalu panjang (maksimal 20.000 karakter).";
    return null;
  }

  CQ.Sandbox = {
    maxSteps: MAX_STEPS,
    timeoutMs: TIMEOUT_MS,
    validate: validate,
    cancel: function () {
      if (activeWorker) {
        activeWorker.terminate();
        activeWorker = null;
      }
    },
    run: function (level, code) {
      CQ.Sandbox.cancel();
      const invalid = validate(code);
      if (invalid) return Promise.resolve({ invalid: invalid });

      const source = "(" + workerBody.toString() + ")();";
      const blob = new Blob([source], { type: "application/javascript" });
      const url = URL.createObjectURL(blob);
      const worker = new Worker(url);
      activeWorker = worker;

      return new Promise(function (resolve) {
        let settled = false;
        const timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          worker.terminate();
          activeWorker = null;
          URL.revokeObjectURL(url);
          resolve({
            timedOut: true,
            error: "Kode berjalan lebih dari " + String(TIMEOUT_MS / 1000).replace(".", ",") + " detik. Biasanya ini karena perulangan yang tidak pernah berhenti. Pastikan syarat loop bisa menjadi false."
          });
        }, TIMEOUT_MS);

        function finish(result) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          worker.terminate();
          activeWorker = null;
          URL.revokeObjectURL(url);
          resolve(result);
        }

        worker.onmessage = function (event) {
          finish(event.data || {});
        };
        worker.onerror = function (event) {
          finish({
            error: "Mesin sandbox gagal menjalankan kode. Coba sederhanakan kodenya. (" + (event.message || "unknown error") + ")"
          });
        };

        worker.postMessage({ code: code, map: level.map });
      });
    }
  };
})();
