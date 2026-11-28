/* Progres lokal. Semua data disimpan di localStorage browser pengguna. */
(function () {
  const CQ = (window.CQ = window.CQ || {});
  const KEY = "codequest.progress.v1";

  function blank() {
    return { version: 1, current: 1, levels: {}, codes: {}, language: "javascript" };
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      const data = JSON.parse(raw);
      if (!data || typeof data !== "object") return blank();
      return {
        version: 1,
        current: Number(data.current) || 1,
        levels: data.levels && typeof data.levels === "object" ? data.levels : {},
        codes: data.codes && typeof data.codes === "object" ? data.codes : {},
        language: data.language || "javascript"
      };
    } catch (err) {
      return blank();
    }
  }

  let state = read();

  function write() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (err) {
      /* Mode privat / kuota penuh: permainan tetap jalan tanpa simpan. */
    }
  }

  const Progress = {
    get: function () {
      return state;
    },
    isUnlocked: function (levelId) {
      if (levelId <= 1) return true;
      return !!(state.levels[levelId - 1] && state.levels[levelId - 1].stars > 0);
    },
    starsFor: function (levelId) {
      const entry = state.levels[levelId];
      return entry ? entry.stars || 0 : 0;
    },
    totalStars: function () {
      return Object.keys(state.levels).reduce(function (sum, id) {
        return sum + (state.levels[id].stars || 0);
      }, 0);
    },
    completedCount: function () {
      return Object.keys(state.levels).filter(function (id) {
        return state.levels[id].stars > 0;
      }).length;
    },
    setCurrent: function (levelId) {
      state.current = levelId;
      write();
    },
    setLanguage: function (language) {
      state.language = language;
      write();
    },
    getCode: function (levelId, fallback) {
      return typeof state.codes[levelId] === "string" ? state.codes[levelId] : fallback;
    },
    setCode: function (levelId, code) {
      state.codes[levelId] = code;
      write();
    },
    clearCode: function (levelId) {
      delete state.codes[levelId];
      write();
    },
    complete: function (levelId, stars, steps) {
      const previous = state.levels[levelId];
      const best = Math.max(stars, previous ? previous.stars || 0 : 0);
      state.levels[levelId] = {
        stars: best,
        steps: previous && previous.stars >= stars ? previous.steps : steps,
        completedAt: new Date().toISOString()
      };
      if (state.current === levelId && levelId < 6) state.current = levelId + 1;
      write();
      return best;
    },
    reset: function () {
      state = blank();
      try {
        localStorage.removeItem(KEY);
      } catch (err) {
        /* abaikan */
      }
      write();
    }
  };

  CQ.Progress = Progress;
})();
