"use strict";

(function () {
  const HOLE_COUNT = 9;
  const GAME_DURATION_MS = 30000; // 30s

  /** @type {{
   *  isRunning: boolean;
   *  isPaused: boolean;
   *  score: number;
   *  timeLeftMs: number;
   *  currentMoleIndex: number;
   *  lastMoleIndex: number;
   *  timerIntervalId: number | null;
   *  nextMoleTimeoutId: number | null;
   *  hideMoleTimeoutId: number | null;
   *  clickedThisMole: boolean;
   * }} */
  const state = {
    isRunning: false,
    isPaused: false,
    score: 0,
    timeLeftMs: GAME_DURATION_MS,
    currentMoleIndex: -1,
    lastMoleIndex: -1,
    timerIntervalId: null,
    nextMoleTimeoutId: null,
    hideMoleTimeoutId: null,
    clickedThisMole: false,
  };

  const elements = {
    board: document.getElementById("board"),
    score: document.getElementById("score"),
    time: document.getElementById("time"),
    highScore: document.getElementById("high-score"),
    startBtn: document.getElementById("start-btn"),
    pauseBtn: document.getElementById("pause-btn"),
    resetBtn: document.getElementById("reset-btn"),
    difficulty: document.getElementById("difficulty"),
  };

  const STORAGE_KEY = "whack_a_mole_high_score";

  function readHighScore() {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function writeHighScore(value) {
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch (err) {
      // ignore storage errors
    }
  }

  function updateHud() {
    elements.score.textContent = String(state.score);
    elements.time.textContent = formatTime(state.timeLeftMs);
    elements.highScore.textContent = String(readHighScore());
  }

  function createBoard() {
    elements.board.textContent = "";
    for (let index = 0; index < HOLE_COUNT; index++) {
      const hole = document.createElement("div");
      hole.className = "hole";
      hole.setAttribute("role", "gridcell");
      hole.setAttribute("aria-label", `洞 ${index + 1}`);
      hole.dataset.index = String(index);
      hole.addEventListener("pointerdown", onHoleHit);
      elements.board.appendChild(hole);
    }
  }

  function onHoleHit(event) {
    if (!state.isRunning || state.isPaused) return;
    const target = event.currentTarget;
    const index = Number(target.dataset.index);
    if (index !== state.currentMoleIndex) return;
    if (state.clickedThisMole) return;

    state.clickedThisMole = true;
    state.score += 1;
    target.classList.add("was-hit");
    setTimeout(() => target.classList.remove("was-hit"), 180);
    hideMole();
    scheduleNextMole(120); // 快速出现下一个
    updateHud();
  }

  function getDifficultyConfig() {
    const mode = elements.difficulty.value;
    // 进度（0 在开局，1 在结束），使用缓动使中后段更陡峭
    const progress = clamp(1 - state.timeLeftMs / GAME_DURATION_MS, 0, 1);
    const t = easeInOutCubic(progress);

    let start, end;
    switch (mode) {
      case "easy":
        start = { moleLifeMs: 950, gapMinMs: 260, gapMaxMs: 540 };
        end   = { moleLifeMs: 650, gapMinMs: 180, gapMaxMs: 360 };
        break;
      case "hard":
        start = { moleLifeMs: 650, gapMinMs: 160, gapMaxMs: 380 };
        end   = { moleLifeMs: 350, gapMinMs: 80,  gapMaxMs: 180 };
        break;
      case "normal":
      default:
        start = { moleLifeMs: 800, gapMinMs: 200, gapMaxMs: 460 };
        end   = { moleLifeMs: 500, gapMinMs: 120, gapMaxMs: 240 };
        break;
    }

    const moleLifeMs = Math.round(lerp(start.moleLifeMs, end.moleLifeMs, t));
    const gapMinMs   = Math.round(lerp(start.gapMinMs,   end.gapMinMs,   t));
    // 确保最大间隔始终不小于最小间隔 + 40ms，避免负数或过小范围
    const gapMaxMs   = Math.max(gapMinMs + 40, Math.round(lerp(start.gapMaxMs, end.gapMaxMs, t)));

    return { moleLifeMs, gapMinMs, gapMaxMs };
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function formatTime(ms) {
    return (Math.max(0, ms) / 1000).toFixed(1) + "s";
  }

  function pickNextHoleIndex() {
    if (HOLE_COUNT <= 1) return 0;
    let index = randInt(0, HOLE_COUNT - 1);
    if (index === state.lastMoleIndex) {
      index = (index + 1) % HOLE_COUNT;
    }
    return index;
  }

  function showMoleAt(index, lifeMs) {
    const hole = getHole(index);
    if (!hole) return;
    state.currentMoleIndex = index;
    state.clickedThisMole = false;
    hole.classList.add("is-mole");

    clearTimeoutSafe("hideMoleTimeoutId");
    state.hideMoleTimeoutId = window.setTimeout(() => {
      hideMole();
      scheduleNextMole();
    }, lifeMs);
  }

  function hideMole() {
    if (state.currentMoleIndex < 0) return;
    const hole = getHole(state.currentMoleIndex);
    if (hole) hole.classList.remove("is-mole");
    state.lastMoleIndex = state.currentMoleIndex;
    state.currentMoleIndex = -1;
    clearTimeoutSafe("hideMoleTimeoutId");
  }

  function scheduleNextMole(forceDelayMs) {
    if (!state.isRunning || state.isPaused) return;
    const { gapMinMs, gapMaxMs, moleLifeMs } = getDifficultyConfig();
    const delay = typeof forceDelayMs === "number" ? forceDelayMs : randInt(gapMinMs, gapMaxMs);
    clearTimeoutSafe("nextMoleTimeoutId");
    state.nextMoleTimeoutId = window.setTimeout(() => {
      const index = pickNextHoleIndex();
      showMoleAt(index, moleLifeMs);
    }, delay);
  }

  function clearTimeoutSafe(key) {
    const id = state[key];
    if (typeof id === "number") {
      clearTimeout(id);
      state[key] = null;
    }
  }

  function startTimer() {
    clearIntervalSafe("timerIntervalId");
    const startedAt = Date.now();
    const originalLeft = state.timeLeftMs;
    state.timerIntervalId = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      state.timeLeftMs = Math.max(0, originalLeft - elapsed);
      updateHud();
      if (state.timeLeftMs <= 0) {
        endGame();
      }
    }, 100);
  }

  function clearIntervalSafe(key) {
    const id = state[key];
    if (typeof id === "number") {
      clearInterval(id);
      state[key] = null;
    }
  }

  function startGame() {
    if (state.isRunning && !state.isPaused) return; // 已在运行
    if (!state.isRunning) {
      // 全新开始
      state.score = 0;
      state.timeLeftMs = GAME_DURATION_MS;
    }

    state.isRunning = true;
    state.isPaused = false;
    elements.startBtn.disabled = true;
    elements.pauseBtn.disabled = false;
    elements.pauseBtn.textContent = "暂停";
    updateHud();

    startTimer();
    scheduleNextMole(200);
  }

  function pauseGame() {
    if (!state.isRunning || state.isPaused) return;
    state.isPaused = true;
    clearIntervalSafe("timerIntervalId");
    clearTimeoutSafe("nextMoleTimeoutId");
    clearTimeoutSafe("hideMoleTimeoutId");
    hideMole();
    elements.pauseBtn.textContent = "继续";
  }

  function resumeGame() {
    if (!state.isRunning || !state.isPaused) return;
    state.isPaused = false;
    elements.pauseBtn.textContent = "暂停";
    startTimer();
    scheduleNextMole(200);
  }

  function endGame() {
    state.isRunning = false;
    state.isPaused = false;
    clearIntervalSafe("timerIntervalId");
    clearTimeoutSafe("nextMoleTimeoutId");
    clearTimeoutSafe("hideMoleTimeoutId");
    hideMole();

    const best = readHighScore();
    if (state.score > best) {
      writeHighScore(state.score);
    }

    elements.startBtn.disabled = false;
    elements.pauseBtn.disabled = true;
    elements.pauseBtn.textContent = "暂停";
    updateHud();
  }

  function resetGame() {
    endGame();
    state.score = 0;
    state.timeLeftMs = GAME_DURATION_MS;
    updateHud();
  }

  function getHole(index) {
    return elements.board.children[index];
  }

  function onStartClick() {
    if (!state.isRunning) startGame();
  }

  function onPauseClick() {
    if (!state.isRunning) return;
    if (state.isPaused) resumeGame();
    else pauseGame();
  }

  function onResetClick() {
    resetGame();
  }

  function onKeydown(e) {
    if (e.code === "Space") {
      e.preventDefault();
      if (!state.isRunning) startGame();
      else onPauseClick();
    }
  }

  function init() {
    createBoard();
    elements.highScore.textContent = String(readHighScore());
    updateHud();
    elements.startBtn.addEventListener("click", onStartClick);
    elements.pauseBtn.addEventListener("click", onPauseClick);
    elements.resetBtn.addEventListener("click", onResetClick);
    elements.difficulty.addEventListener("change", () => {
      // 调整难度后，如果在运行且非暂停，立即刷新节奏
      if (state.isRunning && !state.isPaused) {
        scheduleNextMole(150);
      }
    });
    window.addEventListener("keydown", onKeydown);
  }

  // defer 脚本，DOMContentLoaded 之后执行
  init();
})();


