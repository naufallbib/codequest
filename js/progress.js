/* Progres lokal per bahasa. Semua data disimpan di localStorage browser pengguna.
   Skema v2: { version, currentLanguage, languages: { <id>: { current, levels, codes } } } */
(function () {
  const CQ = (window.CQ = window.CQ || {});
  const KEY = "codequest.progress.v2";
  const OLD_KEY = "codequest.progress.v1";

  function blank() {
    return { version: 2, currentLanguage: "javascript", languages: {} };
  }

  function ensure(state, language) {
    const id = language || state.currentLanguage || "javascript";
    if (!state.languages[id] || typeof state.languages[id] !== "object") {
      state.languages[id] = { current: 1, levels: {}, codes: {} };
    }
    const entry = state.languages[id];
    entry.current = Number(entry.current) || 1;
    if (!entry.levels || typeof entry.levels !== "object") entry.levels = {};
    if (!entry.codes || typeof entry.codes !== "object") entry.codes = {};
    return entry;
  }

  function normalize(data) {
    const state = blank();
    if (!data || typeof data !== "object") return state;
    state.currentLanguage = data.currentLanguage || data.language || "javascript";
    if (data.languages && typeof data.languages === "object") {
      Object.keys(data.languages).forEach(function (id) {
        ensure(state, id);
        const from = data.languages[id] || {};
        const to = state.languages[id];
        to.current = Number(from.current) || 1;
        to.levels = from.levels && typeof from.levels === "object" ? from.levels : {};
        to.codes = from.codes && typeof from.codes === "object" ? from.codes : {};
      });
    }
    ensure(state);
    return state;
  }

  function readOld() {
    try {
      const raw = localStorage.getItem(OLD_KEY);
      if (!raw) return null;
      const old = JSON.parse(raw);
      if (!old || typeof old !== "object") return null;
      const state = blank();
      state.languages.javascript = {
        current: Number(old.current) || 1,
        levels: old.levels && typeof old.levels === "object" ? old.levels : {},
        codes: old.codes && typeof old.codes === "object" ? old.codes : {}
      };
      return state;
    } catch (err) {
      return null;
    }
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && data.version === 2) return normalize(data);
        const migrated = normalize(data);
        return migrated;
      }
      return readOld() || blank();
    } catch (err) {
      return blank();
    }
  }

  let state = read();
  ensure(state);

  function write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      localStorage.removeItem(OLD_KEY);
    } catch (err) {
      /* Mode privat / kuota penuh: permainan tetap jalan tanpa simpan. */
    }
  }

  function currentEntry() {
    return ensure(state, state.currentLanguage);
  }

  function countStars(entry) {
    return Object.keys(entry.levels).reduce(function (sum, id) {
      return sum + (entry.levels[id].stars || 0);
    }, 0);
  }

  function countDone(entry) {
    return Object.keys(entry.levels).filter(function (id) {
      return entry.levels[id].stars > 0;
    }).length;
  }

  const Progress = {
    get: function () {
      return state;
    },
    language: function () {
      return state.currentLanguage;
    },
    setLanguage: function (language) {
      state.currentLanguage = language;
      ensure(state, language);
      write();
    },
    isUnlocked: function (levelId) {
      if (levelId <= 1) return true;
      const levels = currentEntry().levels;
      return !!(levels[levelId - 1] && levels[levelId - 1].stars > 0);
    },
    starsFor: function (levelId) {
      const entry = currentEntry().levels[levelId];
      return entry ? entry.stars || 0 : 0;
    },
    totalStars: function () {
      return countStars(currentEntry());
    },
    completedCount: function () {
      return countDone(currentEntry());
    },
    starsForLanguage: function (language) {
      return countStars(ensure(state, language));
    },
    completedForLanguage: function (language) {
      return countDone(ensure(state, language));
    },
    setCurrent: function (levelId) {
      currentEntry().current = levelId;
      write();
    },
    currentLevel: function (language) {
      return ensure(state, language).current || 1;
    },
    getCode: function (levelId, fallback) {
      const code = currentEntry().codes[levelId];
      return typeof code === "string" ? code : fallback;
    },
    setCode: function (levelId, code) {
      currentEntry().codes[levelId] = code;
      write();
    },
    clearCode: function (levelId) {
      delete currentEntry().codes[levelId];
      write();
    },
    complete: function (levelId, stars, steps, maxLevel) {
      const entry = currentEntry();
      const previous = entry.levels[levelId];
      const best = Math.max(stars, previous ? previous.stars || 0 : 0);
      entry.levels[levelId] = {
        stars: best,
        steps: previous && previous.stars >= stars ? previous.steps : steps,
        completedAt: new Date().toISOString()
      };
      if (entry.current === levelId && (!maxLevel || levelId < maxLevel)) entry.current = levelId + 1;
      write();
      return best;
    },
    reset: function () {
      state = blank();
      ensure(state);
      try {
        localStorage.removeItem(KEY);
        localStorage.removeItem(OLD_KEY);
      } catch (err) {
        /* abaikan */
      }
      write();
    }
  };

  CQ.Progress = Progress;
})();
