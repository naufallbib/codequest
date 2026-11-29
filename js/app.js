/* CodeQuest — UI, level flow, animasi, modal, dan pemilihan bahasa. */
(function () {
  const CQ = window.CQ;
  const LEVELS = window.LEVELS || [];
  const LANGS = window.CQ_LANGUAGES;
  const Compiler = window.CQCompiler;
  const Progress = CQ.Progress;
  const Sandbox = CQ.Sandbox;
  const MAX_LEVEL = LEVELS.length;
  const FILE_NAMES = {
    javascript: "robot.js",
    typescript: "robot.ts",
    python: "robot.py",
    lua: "robot.lua",
    ruby: "robot.rb",
    php: "robot.php",
    c: "robot.c",
    go: "robot.go",
    java: "Robot.java",
    kotlin: "Robot.kt",
    swift: "Robot.swift",
    rust: "robot.rs"
  };

  const $ = function (id) {
    return document.getElementById(id);
  };

  const els = {
    levelList: $("levelList"),
    railProgress: $("railProgress"),
    starTotal: $("starTotal"),
    levelNumber: $("levelNumber"),
    levelConcept: $("levelConcept"),
    levelTitle: $("levelTitle"),
    levelStory: $("levelStory"),
    levelObjective: $("levelObjective"),
    levelTasks: $("levelTasks"),
    missionStars: $("missionStars"),
    grid: $("robotGrid"),
    stagePanel: $("stagePanel"),
    checklist: $("checklist"),
    status: $("stageStatus"),
    outputBody: $("outputBody"),
    outputState: $("outputState"),
    editor: $("codeInput"),
    editorFile: $("editorFile"),
    lineNumbers: $("lineNumbers"),
    runBtn: $("runBtn"),
    resetBtn: $("resetBtn"),
    hintBadge: $("hintBadge"),
    modalRoot: $("modalRoot"),
    toastRoot: $("toastRoot"),
    langPicker: $("langPicker"),
    langName: $("langName"),
    langBadge: $("langBadge")
  };

  const state = {
    level: null,
    hintsUsed: 0,
    attempts: 0,
    running: false,
    token: 0,
    robot: null,
    collected: new Set(),
    trail: new Set(),
    bump: false
  };

  let saveTimer = null;

  /* ---------- utils ---------- */
  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      setTimeout(resolve, ms);
    });
  }

  function starSVG(className) {
    return (
      '<svg class="' +
      (className || "") +
      '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2L7 14.2l-5-4.9 6.9-1Z"/></svg>'
    );
  }

  function starsHTML(count) {
    let html = "";
    for (let i = 0; i < 3; i++) {
      html += starSVG(i < count ? "on" : "off");
    }
    return html;
  }

  function keyOf(r, c) {
    return r + "," + c;
  }

  function currentLang() {
    return LANGS.find(Progress.language());
  }

  function shade(hex, factor) {
    const value = String(hex || "").replace("#", "");
    if (value.length !== 6) return hex || "#10201d";
    const parts = [0, 2, 4].map(function (i) {
      const n = Math.max(0, Math.min(255, Math.round(parseInt(value.slice(i, i + 2), 16) * factor)));
      return n.toString(16).padStart(2, "0");
    });
    return "#" + parts.join("");
  }

  function whiteContrast(hex) {
    const value = String(hex || "").replace("#", "");
    if (value.length !== 6) return 4.5;
    const rgb = [0, 2, 4].map(function (i) {
      const c = parseInt(value.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    const luminance = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    return 1.05 / (luminance + 0.05);
  }

  function strongAccent(lang) {
    return whiteContrast(lang.accent) >= 4 ? lang.accent : lang.accentDark;
  }

  function applyLanguageTheme(lang) {
    const root = document.documentElement;
    root.style.setProperty("--teal", strongAccent(lang));
    root.style.setProperty("--teal-dark", lang.accentDark);
    root.style.setProperty("--teal-soft", lang.accentSoft);
    root.style.setProperty("--code-bg", lang.codeBg);
    root.style.setProperty("--code-head", shade(lang.codeBg, 0.8));
    root.style.setProperty("--code-line", "rgba(255,255,255,0.12)");
    document.body.dataset.lang = lang.id;
    els.langName.textContent = lang.name;
    els.langBadge.textContent = lang.short;
    els.editorFile.textContent = FILE_NAMES[lang.id] || "robot.txt";
    els.editor.setAttribute("aria-label", "Editor kode " + lang.name);
  }

  /* ---------- chrome ---------- */
  function updateChrome() {
    const total = Progress.totalStars();
    els.starTotal.textContent = total;
    const percent = MAX_LEVEL ? (Progress.completedCount() / MAX_LEVEL) * 100 : 0;
    els.railProgress.innerHTML = '<span style="width:' + percent + '%"></span>';
  }

  function renderRail() {
    const current = state.level ? state.level.id : 1;
    els.levelList.innerHTML = LEVELS.map(function (level) {
      const unlocked = Progress.isUnlocked(level.id);
      const stars = Progress.starsFor(level.id);
      const active = level.id === current;
      return (
        '<button class="level-item' +
        (active ? " active" : "") +
        (stars ? " done" : "") +
        (!unlocked ? " locked" : "") +
        '" type="button" data-level="' +
        level.id +
        '" ' +
        (!unlocked ? 'aria-disabled="true"' : "") +
        ">" +
        '<span class="level-node">' +
        (unlocked ? level.id : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>') +
        "</span>" +
        '<span class="level-item-copy"><strong>' +
        escapeHTML(level.title) +
        "</strong><small>" +
        escapeHTML(level.concept) +
        "</small></span>" +
        '<span class="level-item-stars" aria-label="' +
        stars +
        ' bintang">' +
        (stars ? starsHTML(stars) : "") +
        "</span></button>"
      );
    }).join("");
  }

  function setStatus(text, kind) {
    els.status.textContent = text;
    els.status.className = "stage-status" + (kind ? " " + kind : "");
  }

  function setOutput(html, kind) {
    els.outputBody.innerHTML = html;
    els.outputState.textContent = kind === "ok" ? "berhasil" : kind === "error" ? "perlu diperbaiki" : kind === "run" ? "berjalan" : "menunggu";
    els.outputState.className = "output-state" + (kind ? " " + kind : "");
  }

  /* ---------- level rendering ---------- */
  function findStart(level) {
    for (let r = 0; r < level.map.length; r++) {
      const c = level.map[r].indexOf("S");
      if (c !== -1) return { r: r, c: c };
    }
    return { r: 1, c: 1 };
  }

  function countGems(level) {
    let count = 0;
    level.map.forEach(function (row) {
      for (let i = 0; i < row.length; i++) if (row[i] === "*") count++;
    });
    return count;
  }

  function renderStage(level) {
    const robot = state.robot || findStart(level);
    const cols = level.map[0].length;
    let html = "";
    for (let r = 0; r < level.map.length; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = level.map[r][c];
        const classes = ["cell"];
        if (ch === "#") classes.push("wall");
        else classes.push("floor");
        if (ch === "G") classes.push("goal");
        if (ch === "*" && !state.collected.has(keyOf(r, c))) classes.push("has-gem");
        if (state.trail.has(keyOf(r, c)) && ch !== "#") classes.push("trail");
        if (robot.r === r && robot.c === c) classes.push("has-robot");
        html += '<div class="' + classes.join(" ") + '">';
        if (ch === "G") {
          html += '<span class="goal-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-1.6 3L16 10H5"/></svg></span>';
        }
        if (ch === "*" && !state.collected.has(keyOf(r, c))) {
          html += '<span class="gem" aria-hidden="true"></span>';
        }
        if (robot.r === r && robot.c === c) {
          const bump = state.bump ? " bump" : "";
          html += '<span class="robot' + bump + '" aria-label="Robot"><span class="robot-eye"></span><span class="robot-eye"></span></span>';
        }
        html += "</div>";
      }
    }
    els.grid.style.setProperty("--cols", cols);
    els.grid.style.setProperty("--rows", level.map.length);
    els.grid.innerHTML = html;
    els.grid.setAttribute("aria-label", "Peta level " + level.id + ". Robot di baris " + (robot.r + 1) + ", kolom " + (robot.c + 1) + ".");
    els.stagePanel.dataset.biome = level.biome || "lab";
  }

  function renderChecklist(level, finished) {
    const total = countGems(level);
    const done = state.collected.size;
    const goalRow = level.map.findIndex(function (row) {
      return row.indexOf("G") !== -1;
    });
    const start = findStart(level);
    const atGoal = state.robot && goalRow === state.robot.r && level.map[goalRow].indexOf("G") === state.robot.c;
    let html = "";
    if (total > 0) {
      html +=
        '<div class="check-item' +
        (done >= total ? " done" : "") +
        '"><span class="check-box">' +
        (done >= total ? checkSVG() : "") +
        "</span>Ambil semua permata <b>" +
        done +
        "/" +
        total +
        "</b></div>";
    }
    html +=
      '<div class="check-item' +
      (atGoal ? " done" : "") +
      '"><span class="check-box">' +
      (atGoal ? checkSVG() : "") +
      "</span>Sampai ke bendera</div>";
    html += '<div class="check-meta">Posisi robot: baris ' + (state.robot ? state.robot.r + 1 : start.r + 1) + ", kolom " + (state.robot ? state.robot.c + 1 : start.c + 1) + "</div>";
    els.checklist.innerHTML = html;
  }

  function checkSVG() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
  }

  function resetVisual(level) {
    state.robot = findStart(level);
    state.collected = new Set();
    state.trail = new Set([keyOf(state.robot.r, state.robot.c)]);
    state.bump = false;
    renderStage(level);
    renderChecklist(level, false);
  }

  function renderLevel(levelId) {
    const level = LEVELS.find(function (item) {
      return item.id === levelId;
    });
    if (!level || !Progress.isUnlocked(level.id)) return;
    const lang = currentLang();

    state.token++;
    Sandbox.cancel();
    state.level = level;
    state.hintsUsed = 0;
    state.attempts = 0;
    state.running = false;
    state.robot = findStart(level);
    state.collected = new Set();
    state.trail = new Set([keyOf(state.robot.r, state.robot.c)]);
    state.bump = false;
    Progress.setCurrent(level.id);

    els.levelNumber.textContent = "Level " + level.id + " dari " + MAX_LEVEL;
    els.levelConcept.textContent = level.concept;
    els.levelTitle.textContent = level.title;
    els.levelStory.textContent = level.story;
    els.levelObjective.textContent = level.objective;
    els.levelTasks.innerHTML = (level.tasks || [])
      .map(function (task) {
        return "<li>" + escapeHTML(task) + "</li>";
      })
      .join("");
    els.missionStars.innerHTML = starsHTML(Progress.starsFor(level.id));

    els.editor.value = Progress.getCode(level.id, LANGS.starter(lang.id, level.id));
    updateLineNumbers();
    els.editor.scrollTop = 0;
    els.lineNumbers.scrollTop = 0;

    resetVisual(level);
    setStatus("Siap dijalankan", "");
    setOutput('<p class="output-muted">Tekan “Jalankan” untuk melihat robot bergerak.</p>', "");
    setRunning(false);
    updateHintBadge();
    renderRail();
    updateChrome();
    closeModal();
    document.title = "Level " + level.id + " · " + level.title + " — CodeQuest";
  }

  function updateHintBadge() {
    const remaining = Math.max(0, 3 - state.hintsUsed);
    els.hintBadge.textContent = remaining;
    els.hintBadge.classList.toggle("empty", remaining === 0);
  }

  function setRunning(running) {
    state.running = running;
    els.runBtn.disabled = running;
    els.runBtn.classList.toggle("is-running", running);
    els.runBtn.innerHTML = running
      ? '<span class="spinner" aria-hidden="true"></span> Menjalankan...'
      : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7Z"/></svg> Jalankan';
  }

  /* ---------- editor ---------- */
  function updateLineNumbers() {
    const count = els.editor.value.split("\n").length;
    let html = "";
    for (let i = 1; i <= count; i++) html += "<span>" + i + "</span>";
    els.lineNumbers.innerHTML = html;
    els.lineNumbers.scrollTop = els.editor.scrollTop;
  }

  function saveCode() {
    if (!state.level) return;
    const id = state.level.id;
    const code = els.editor.value;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      Progress.setCode(id, code);
    }, 250);
  }

  function insertText(text) {
    const start = els.editor.selectionStart;
    const end = els.editor.selectionEnd;
    els.editor.setRangeText(text, start, end, "end");
    els.editor.focus();
    updateLineNumbers();
    saveCode();
  }

  /* ---------- execution ---------- */
  function execute() {
    if (!state.level) return;
    const level = state.level;
    const lang = currentLang();
    const code = els.editor.value;
    Progress.setCode(level.id, code);

    const invalid = Sandbox.validate(code);
    if (invalid) {
      setStatus("Kode belum bisa dijalankan", "fail");
      setOutput("<p>" + escapeHTML(invalid) + "</p>", "error");
      return;
    }

    let compiled = code;
    try {
      compiled = Compiler.compile(code, lang.id);
    } catch (err) {
      setStatus("Kode belum bisa diterjemahkan", "fail");
      setOutput("<p>" + escapeHTML("Penerjemah " + lang.name + " gagal membaca kode ini. Cek tanda kurung, tanda kutip, dan indentasi. (" + (err && err.message ? err.message : "error") + ")") + "</p>", "error");
      return;
    }
    if (!compiled.trim()) {
      setStatus("Kode kosong", "fail");
      setOutput("<p>Kode belum berisi perintah yang bisa dijalankan.</p>", "error");
      return;
    }

    state.attempts += 1;
    state.token += 1;
    const token = state.token;
    resetVisual(level);
    setRunning(true);
    setStatus("Robot berjalan...", "run");
    setOutput('<p class="output-muted">Menjalankan kode di sandbox aman...</p>', "run");

    Sandbox.run(level, compiled).then(function (result) {
      if (token !== state.token) return;
      playResult(level, result, token);
    });
  }

  async function playResult(level, result, token) {
    if (result.invalid) {
      setRunning(false);
      setStatus("Kode belum bisa dijalankan", "fail");
      setOutput("<p>" + escapeHTML(result.invalid) + "</p>", "error");
      return;
    }

    const steps = result.steps || [];
    const totalGems = result.totalGems || 0;
    let bumped = false;

    if (steps.length > 1) {
      const speed = steps.length > 60 ? 70 : steps.length > 30 ? 120 : 230;
      for (let i = 1; i < steps.length; i++) {
        if (token !== state.token) return;
        const step = steps[i];
        if (step.kind === "bump") {
          state.bump = true;
          bumped = true;
          renderStage(level);
          setStatus("Robot menabrak dinding", "fail");
          await wait(420);
          break;
        }
        state.robot = { r: step.r, c: step.c };
        state.trail.add(keyOf(step.r, step.c));
        if (step.gem) state.collected.add(keyOf(step.r, step.c));
        renderStage(level);
        renderChecklist(level, false);
        await wait(speed);
      }
    }

    if (token !== state.token) return;
    state.bump = false;

    if (result.error) {
      setRunning(false);
      setStatus(result.timedOut ? "Dihentikan: waktu habis" : bumped ? "Tabrakan!" : "Kode error", "fail");
      setOutput(
        '<p class="output-error">' + escapeHTML(result.error) + "</p>" +
          (result.logs && result.logs.length ? logsHTML(result.logs) : ""),
        "error"
      );
      renderStage(level);
      renderChecklist(level, false);
      return;
    }

    const succeeded = result.reached && state.collected.size === totalGems && !result.error;

    if (succeeded) {
      setStatus("Berhasil!", "ok");
      const stars = 1 + (state.hintsUsed === 0 ? 1 : 0) + (state.attempts === 1 ? 1 : 0);
      const best = Progress.complete(level.id, stars, steps.length - 1, MAX_LEVEL);
      setOutput(
        "<p><strong>Misi selesai.</strong> Kamu memakai " +
          (steps.length - 1) +
          " langkah dan mendapat " +
          best +
          " bintang.</p>" +
          (result.logs && result.logs.length ? logsHTML(result.logs) : ""),
        "ok"
      );
      renderChecklist(level, true);
      renderRail();
      updateChrome();
      els.missionStars.innerHTML = starsHTML(best);
      setRunning(false);
      await wait(420);
      if (token !== state.token) return;
      openSuccess(level, best, steps.length - 1);
      return;
    }

    setRunning(false);
    renderStage(level);
    renderChecklist(level, false);
    let message = "";
    if (state.collected.size < totalGems) {
      message = "Permata belum lengkap (" + state.collected.size + "/" + totalGems + "). Coba lewati semua kotak permata sebelum ke bendera.";
      setStatus("Permata terlewat", "fail");
    } else {
      const pos = state.robot;
      message = "Robot belum mencapai bendera. Posisi terakhir: baris " + (pos.r + 1) + ", kolom " + (pos.c + 1) + ".";
      setStatus("Belum sampai tujuan", "fail");
    }
    setOutput(
      "<p>" + escapeHTML(message) + "</p>" + (result.logs && result.logs.length ? logsHTML(result.logs) : ""),
      "error"
    );
  }

  function logsHTML(logs) {
    return (
      '<div class="output-logs"><span class="mono">console.log</span>' +
      logs.map(function (line) {
        return "<div>" + escapeHTML(line) + "</div>";
      }).join("") +
      "</div>"
    );
  }

  function resetLevel() {
    if (!state.level) return;
    const lang = currentLang();
    state.token++;
    Sandbox.cancel();
    setRunning(false);
    state.attempts = 0;
    state.hintsUsed = 0;
    updateHintBadge();
    Progress.clearCode(state.level.id);
    els.editor.value = LANGS.starter(lang.id, state.level.id);
    updateLineNumbers();
    state.bump = false;
    state.robot = findStart(state.level);
    state.collected = new Set();
    state.trail = new Set([keyOf(state.robot.r, state.robot.c)]);
    renderStage(state.level);
    renderChecklist(state.level, false);
    setStatus("Level direset", "");
    setOutput('<p class="output-muted">Kode dikembalikan ke awal. Coba lagi!</p>', "");
    toast("Level direset. Kode kembali ke contoh awal.");
  }

  /* ---------- modals ---------- */
  function openModal(inner, onMount) {
    els.modalRoot.innerHTML = '<div class="modal-backdrop"><div class="modal-card" role="dialog" aria-modal="true" tabindex="-1">' + inner + "</div></div>";
    document.body.classList.add("modal-open");
    const card = els.modalRoot.querySelector(".modal-card");
    const closeBtn = els.modalRoot.querySelector(".modal-close");
    if (onMount) onMount(card);
    if (closeBtn) closeBtn.focus();
    else if (card) card.focus();
  }

  function closeModal() {
    if (!els.modalRoot.innerHTML) return;
    els.modalRoot.innerHTML = "";
    document.body.classList.remove("modal-open");
  }

  function modalShell(title, eyebrow, body, footer) {
    return (
      '<div class="modal-head"><div><p class="eyebrow">' +
      escapeHTML(eyebrow) +
      "</p><h2>" +
      escapeHTML(title) +
      '</h2></div><button class="modal-close" type="button" data-close="1" aria-label="Tutup">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="modal-body">' +
      body +
      "</div>" +
      (footer ? '<div class="modal-foot">' + footer + "</div>" : "")
    );
  }

  function openMaterial() {
    if (!state.level) return;
    const level = state.level;
    const lang = currentLang();
    const m = level.material;
    const points = LANGS.materialPoints(lang.id, level.id);
    const body =
      '<div class="language-card" style="--lang-accent:' +
      strongAccent(lang) +
      ";--lang-soft:" +
      lang.accentSoft +
      '">' +
      '<span class="lang-badge">' +
      escapeHTML(lang.short) +
      "</span>" +
      "<div><h3>" +
      escapeHTML(lang.name) +
      " <small>" +
      escapeHTML(lang.tagline) +
      "</small></h3><p>" +
      escapeHTML(lang.about) +
      "</p><p class=\"lang-note\">" +
      escapeHTML(lang.note) +
      "</p></div></div>" +
      '<div class="material-grid">' +
      '<section class="material-main"><h3>Konsep inti</h3><p>' +
      escapeHTML(m.intro) +
      "</p></section>" +
      '<section class="analogy-card"><span class="analogy-label">Analogi sehari-hari</span><p>' +
      escapeHTML(m.analogy) +
      "</p></section>" +
      '<section class="material-code"><h3>Contoh kode ' +
      escapeHTML(lang.name) +
      '</h3><pre class="mono">' +
      escapeHTML(LANGS.materialCode(lang.id, level.id)) +
      "</pre></section>" +
      '<section class="material-points"><h3>Poin penting</h3><ul>' +
      points.map(function (point) {
        return "<li>" + escapeHTML(point) + "</li>";
      }).join("") +
      "</ul></section>" +
      '<section class="material-main"><h3>Dipakai untuk apa?</h3><p>' +
      escapeHTML(lang.usedFor) +
      "</p></section>" +
      "</div>";
    openModal(
      modalShell("Materi: " + level.concept, "Level " + level.id + " · " + level.title + " · " + lang.name, body, '<button class="btn btn-primary" type="button" data-close="1">Siap, ayo coba</button>'),
      function (card) {
        card.classList.add("modal-wide");
      }
    );
  }

  function openHints() {
    if (!state.level) return;
    const level = state.level;
    function renderHints() {
      return level.hints
        .map(function (hint, index) {
          const unlocked = index < state.hintsUsed;
          const available = index === state.hintsUsed;
          return (
            '<div class="hint-step' +
            (unlocked ? " open" : "") +
            (available ? " available" : "") +
            '"><div class="hint-step-head"><span class="hint-num">' +
            (index + 1) +
            '</span><strong>Petunjuk ' +
            (index + 1) +
            "</strong>" +
            (unlocked
              ? '<span class="hint-state">terbuka</span>'
              : available
                ? '<button class="btn btn-soft btn-sm" type="button" data-reveal="' + index + '">Buka</button>'
                : '<span class="hint-lock">terkunci</span>') +
            "</div>" +
            (unlocked ? '<p class="hint-text">' + escapeHTML(hint) + "</p>" : "") +
            "</div>"
          );
        })
        .join("");
    }

    function mount(card) {
      card.innerHTML = modalShell(
        "Petunjuk bertahap",
        "Level " + level.id + " · " + level.title,
        '<p class="modal-lead">Buka satu per satu. Petunjuk pertama hanya memberi arah, yang terakhir berisi penjelasan solusi.</p><div class="hint-list">' +
          renderHints() +
          "</div>",
        '<button class="btn btn-primary" type="button" data-close="1">Tutup</button>'
      );
      card.querySelectorAll("[data-reveal]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const index = Number(btn.dataset.reveal);
          if (index !== state.hintsUsed) return;
          state.hintsUsed = Math.min(3, index + 1);
          updateHintBadge();
          mount(card);
        });
      });
    }

    openModal("", mount);
  }

  function openApi() {
    const lang = currentLang();
    const s = lang.syntax;
    const commands = [
      { code: s.move("kanan"), desc: "Pindah 1 kotak ke kanan. Bisa juga 'kiri', 'atas', 'bawah'." },
      { code: 'bisaLewat("kanan")', desc: "Bernilai benar kalau kotak itu bukan dinding. Cocok untuk if." },
      { code: "posisi()", desc: "Melihat posisi robot: baris dan kolom (mulai dari 1)." },
      { code: s.print('"halo"'), desc: "Menulis pesan ke panel output untuk membantu debugging." }
    ];
    const body =
      '<p class="modal-lead">Ini “kamus perintah” versi ' +
      escapeHTML(lang.name) +
      ". Klik sisipkan untuk menaruhnya di posisi kursor.</p>" +
      '<div class="api-list">' +
      commands
        .map(function (item) {
          return (
            '<div class="api-row"><div><code>' +
            escapeHTML(item.code) +
            "</code><p>" +
            escapeHTML(item.desc) +
            '</p></div><button class="btn btn-soft btn-sm" type="button" data-insert="' +
            escapeHTML(item.code) +
            '">Sisipkan</button></div>'
          );
        })
        .join("") +
      "</div>" +
      '<div class="api-note"><strong>Aturan bahasa:</strong> ' +
      escapeHTML(lang.note) +
      "</div>";
    openModal(
      modalShell("Perintah yang tersedia", "Kamus " + lang.name, body, '<button class="btn btn-primary" type="button" data-close="1">Mengerti</button>'),
      function (card) {
        card.querySelectorAll("[data-insert]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            closeModal();
            insertText(btn.dataset.insert + "\n");
          });
        });
      }
    );
  }

  function openLanguagePicker() {
    const active = Progress.language();
    const body =
      '<p class="modal-lead">Pilih bahasa yang mau kamu pakai. Progres, bintang, dan kode tersimpan terpisah untuk setiap bahasa. Materi dan contoh kode ikut menyesuaikan.</p>' +
      '<div class="lang-grid">' +
      LANGS.list.map(function (lang) {
        const stars = Progress.starsForLanguage(lang.id);
        return (
          '<button class="lang-card' +
          (lang.id === active ? " active" : "") +
          '" type="button" data-language="' +
          lang.id +
          '" style="--lang-accent:' +
          strongAccent(lang) +
          ";--lang-soft:" +
          lang.accentSoft +
          '">' +
          '<span class="lang-badge">' +
          escapeHTML(lang.short) +
          "</span>" +
          '<span class="lang-card-copy"><strong>' +
          escapeHTML(lang.name) +
          "</strong><small>" +
          escapeHTML(lang.tagline) +
          "</small></span>" +
          '<span class="lang-card-stars" aria-label="' +
          stars +
          ' bintang">' +
          starSVG("on") +
          stars +
          "</span></button>"
        );
      }).join("") +
      "</div>" +
      '<p class="lang-footnote">Semua bahasa dijalankan lewat penerjemah edukasi ke JavaScript di sandbox browser. Ini subset dasar untuk belajar, bukan compiler bahasa penuh.</p>';
    openModal(
      modalShell("Pilih bahasa", "12 bahasa tersedia", body, ""),
      function (card) {
        card.classList.add("modal-wide");
        card.querySelectorAll("[data-language]").forEach(function (btn) {
          btn.addEventListener("click", function () {
            switchLanguage(btn.dataset.language);
          });
        });
      }
    );
  }

  function switchLanguage(id) {
    const lang = LANGS.list.find(function (item) {
      return item.id === id;
    });
    if (!lang) return;
    state.token++;
    Sandbox.cancel();
    Progress.setLanguage(id);
    applyLanguageTheme(lang);
    const saved = Progress.currentLevel(id);
    const fallback = LEVELS[0] ? LEVELS[0].id : 1;
    const start = LEVELS.some(function (l) { return l.id === saved; }) && Progress.isUnlocked(saved) ? saved : fallback;
    renderLevel(start);
    toast("Bahasa diganti ke " + lang.name + ".");
  }

  function openAbout() {
    const body =
      '<div class="about-grid">' +
      "<section><h3>Arsitektur</h3><ul>" +
      "<li><code>js/data/levels.js</code> — peta, materi, hint, ringkasan.</li>" +
      "<li><code>js/lang/languages.js</code> — 12 paket bahasa, sintaks, contoh kode, dan poin materi.</li>" +
      "<li><code>js/lang/compiler.js</code> — penerjemah subset bahasa ke JavaScript.</li>" +
      "<li><code>js/sandbox.js</code> — Web Worker, validasi, timeout, simulator gerak.</li>" +
      "<li><code>js/progress.js</code> — bintang, kode, level terbuka per bahasa.</li>" +
      "<li><code>js/app.js</code> — render UI, animasi, modal, alur level.</li>" +
      "</ul><p>Alur: editor → terjemah ke JavaScript → validasi → worker → hasil langkah → animasi grid → simpan progres.</p></section>" +
      "<section><h3>Keamanan eksekusi</h3><ul>" +
      "<li>Kode berjalan di Web Worker terpisah, tanpa akses DOM halaman.</li>" +
      "<li>Worker dihentikan paksa setelah 4 detik.</li>" +
      "<li>Maksimal 250 langkah robot dan 20.000 karakter kode.</li>" +
      "<li>Tidak ada server, tidak ada data yang dikirim keluar.</li>" +
      "</ul><p>Batasan ini melindungi tab dari loop tak berujung. Penerjemah bahasa lain adalah subset edukasi, bukan runtime bahasa asli.</p></section>" +
      "</div>";
    openModal(
      modalShell("Arsitektur & keamanan", "Di balik layar", body, '<button class="btn btn-primary" type="button" data-close="1">Tutup</button>'),
      function (card) {
        card.classList.add("modal-wide");
      }
    );
  }

  function openSuccess(level, stars, steps) {
    const pieces = Array.from({ length: 14 })
      .map(function (_, index) {
        return '<i style="--x:' + (6 + ((index * 7) % 88)) + "%;--d:" + ((index % 5) * 0.14) + 's;--r:' + (index * 47) + 'deg"></i>';
      })
      .join("");
    const isLast = level.id === MAX_LEVEL;
    const body =
      '<div class="confetti" aria-hidden="true">' +
      pieces +
      "</div>" +
      '<div class="success-stars">' +
      starsHTML(stars) +
      "</div>" +
      '<p class="success-line">Level ' +
      level.id +
      " selesai dengan " +
      steps +
      " langkah.</p>" +
      '<div class="learned-box"><span>Apa yang baru saja kamu pelajari?</span><p>' +
      escapeHTML(level.summary) +
      "</p></div>" +
      '<div class="success-actions">' +
      (isLast
        ? '<button class="btn btn-primary" type="button" data-close="1">Selesai — semua level tamat!</button>'
        : '<button class="btn btn-primary" type="button" data-next="1">Lanjut ke level ' + (level.id + 1) + "</button>") +
      '<button class="btn btn-ghost" type="button" data-close="1">Tetap di level ini</button>' +
      "</div>";
    openModal(modalShell("Berhasil!", "Kerja bagus", body, ""), function (card) {
      const next = card.querySelector("[data-next]");
      if (next) {
        next.addEventListener("click", function () {
          renderLevel(level.id + 1);
        });
      }
    });
  }

  function toast(message) {
    const node = document.createElement("div");
    node.className = "toast";
    node.textContent = message;
    els.toastRoot.appendChild(node);
    setTimeout(function () {
      node.classList.add("out");
      setTimeout(function () {
        node.remove();
      }, 250);
    }, 2600);
  }

  /* ---------- events ---------- */
  function bind() {
    els.levelList.addEventListener("click", function (event) {
      const button = event.target.closest("[data-level]");
      if (!button) return;
      const id = Number(button.dataset.level);
      if (!Progress.isUnlocked(id)) {
        toast("Selesaikan level sebelumnya dulu, ya.");
        return;
      }
      renderLevel(id);
    });

    els.editor.addEventListener("input", function () {
      updateLineNumbers();
      saveCode();
    });
    els.editor.addEventListener("scroll", function () {
      els.lineNumbers.scrollTop = els.editor.scrollTop;
    });
    els.editor.addEventListener("keydown", function (event) {
      if (event.key === "Tab") {
        event.preventDefault();
        insertText("  ");
      }
    });

    els.runBtn.addEventListener("click", execute);
    els.resetBtn.addEventListener("click", resetLevel);
    $("openMaterial").addEventListener("click", openMaterial);
    $("openHints").addEventListener("click", openHints);
    $("openApi").addEventListener("click", openApi);
    $("openAbout").addEventListener("click", openAbout);
    els.langPicker.addEventListener("click", openLanguagePicker);

    els.modalRoot.addEventListener("click", function (event) {
      if (event.target.classList.contains("modal-backdrop")) {
        closeModal();
        return;
      }
      if (event.target.closest("button[data-close]")) closeModal();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeModal();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        if (!els.modalRoot.innerHTML) {
          event.preventDefault();
          execute();
        }
      }
    });

    window.addEventListener("beforeunload", function () {
      Sandbox.cancel();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) Sandbox.cancel();
    });
  }

  function boot() {
    const available = LANGS.list.map(function (lang) {
      return lang.id;
    });
    if (available.indexOf(Progress.language()) === -1) Progress.setLanguage("javascript");
    applyLanguageTheme(currentLang());

    const saved = Progress.currentLevel(Progress.language());
    const fallback = LEVELS[0] ? LEVELS[0].id : 1;
    const start = LEVELS.some(function (l) { return l.id === saved; }) && Progress.isUnlocked(saved) ? saved : fallback;
    bind();
    renderLevel(start);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
