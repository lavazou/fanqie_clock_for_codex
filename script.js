(function () {
  'use strict';

  // ========== Timer Engine (PLAN-004) ==========
  // Date timestamp difference based countdown — not affected by browser tab throttling

  const POMODORO_DURATION = 25 * 60;   // 25 minutes in seconds
  const SHORT_BREAK_DURATION = 5 * 60; // 5 minutes
  const LONG_BREAK_DURATION = 30 * 60; // 30 minutes

  const POMODOROS_PER_ROUND = 4;

  // ========== State Machine ==========
  var PHASES = {
    IDLE: 'idle',
    POMODORO: 'pomodoro',
    SHORT_BREAK: 'short_break',
    LONG_BREAK: 'long_break',
    PAUSE: 'pause'
  };

  var PHASE_LABELS = {
    idle: '准备工作',
    pomodoro: '专注时间',
    short_break: '短休息',
    long_break: '长休息',
    pause: '暂停'
  };

  var Timer = {
    state: PHASES.IDLE,
    remaining: POMODORO_DURATION,
    pomodorosInRound: 0,
    intervalId: null,
    lastTick: null,
    _pendingPhase: null, // stores state when paused

    // DOM elements — initialized in init()
    el: {},

    init() {
      this.el = {
        display: document.getElementById('timer-display'),
        phaseLabel: document.getElementById('phase-label'),
        roundProgress: document.getElementById('round-progress'),
        startBtn: document.getElementById('start-btn'),
        pauseBtn: document.getElementById('pause-btn'),
        stopBtn: document.getElementById('stop-btn')
      };
      this.displayEl = this.el.display;
      this.bindEvents();
      this.updateUI();
    },

    bindEvents() {
      var self = this;
      this.el.startBtn.addEventListener('click', function () {
        self.start();
      });
    },

    // Start a new pomodoro
    start() {
      if (this.state === PHASES.IDLE) {
        this.enterPhase(PHASES.POMODORO);
        return;
      }
      if (this.state === PHASES.PAUSE) {
        this.resume();
      }
    },

    // Pause current countdown
    pause() {
      if (this.state !== PHASES.POMODORO && this.state !== PHASES.SHORT_BREAK && this.state !== PHASES.LONG_BREAK) {
        return;
      }
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.lastTick = null;
      this._pendingPhase = this.state;
      this.state = PHASES.PAUSE;
      this.updateUI();
    },

    // Resume from pause
    resume() {
      this.state = this._pendingPhase;
      this._pendingPhase = null;
      this.lastTick = Date.now();
      this.tick();
      var self = this;
      this.intervalId = setInterval(function () {
        self.tick();
      }, 250);
      this.updateUI();
    },

    // Core tick function — uses Date.now() difference
    tick() {
      if (!this.lastTick) return;

      var now = Date.now();
      var elapsed = Math.floor((now - this.lastTick) / 1000);
      this.lastTick = now;

      this.remaining -= elapsed;

      if (this.remaining <= 0) {
        this.remaining = 0;
        this.updateDisplay();
        this.onTimeUp();
      } else {
        this.updateDisplay();
      }
    },

    // Update the MM:SS display
    updateDisplay() {
      var m = Math.floor(this.remaining / 60);
      var s = this.remaining % 60;
      this.displayEl.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    },

    // Called when timer reaches zero — advance to next phase
    onTimeUp() {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.lastTick = null;
      this.advancePhase();
    },

    // State transition logic
    advancePhase() {
      if (this.state === PHASES.POMODORO) {
        this.pomodorosInRound++;
        if (this.pomodorosInRound >= POMODOROS_PER_ROUND) {
          this.pomodorosInRound = 0;
          this.enterPhase(PHASES.LONG_BREAK);
        } else {
          this.enterPhase(PHASES.SHORT_BREAK);
        }
      } else if (this.state === PHASES.SHORT_BREAK || this.state === PHASES.LONG_BREAK) {
        this.enterPhase(PHASES.POMODORO);
      }
    },

    // Enter a phase with correct duration and UI state
    enterPhase(phase) {
      this.state = phase;
      this.lastTick = Date.now();

      switch (phase) {
        case PHASES.POMODORO:
          this.remaining = POMODORO_DURATION;
          break;
        case PHASES.SHORT_BREAK:
          this.remaining = SHORT_BREAK_DURATION;
          break;
        case PHASES.LONG_BREAK:
          this.remaining = LONG_BREAK_DURATION;
          break;
      }

      this.tick();
      var self = this;
      this.intervalId = setInterval(function () {
        self.tick();
      }, 250);
      this.updateUI();
    },

    // Stop and reset to initial state
    stop() {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.lastTick = null;
      this._pendingPhase = null;
      this.state = PHASES.IDLE;
      this.remaining = POMODORO_DURATION;
      this.pomodorosInRound = 0;
      this.updateUI();
    },

    // Update all UI elements based on current state
    updateUI() {
      this.updateDisplay();
      this.el.phaseLabel.textContent = PHASE_LABELS[this.state] || PHASE_LABELS[PHASES.IDLE];
      this.el.roundProgress.textContent = this.pomodorosInRound + ' / ' + POMODOROS_PER_ROUND;
      this.updateActiveColor();
    },

    // Update the CSS variable for the active phase color
    updateActiveColor() {
      var root = document.documentElement;
      switch (this.state) {
        case PHASES.POMODORO:
          root.style.setProperty('--color-active', 'var(--color-pomodoro)');
          break;
        case PHASES.SHORT_BREAK:
          root.style.setProperty('--color-active', 'var(--color-short-break)');
          break;
        case PHASES.LONG_BREAK:
          root.style.setProperty('--color-active', 'var(--color-long-break)');
          break;
        case PHASES.PAUSE:
          root.style.setProperty('--color-active', 'var(--color-pause)');
          break;
        default:
          root.style.setProperty('--color-active', 'var(--color-idle)');
      }
    },
  };

  // Initialize on DOM ready
  Timer.init();
})();
