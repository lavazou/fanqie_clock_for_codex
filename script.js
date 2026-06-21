(function () {
  'use strict';

  // ========== Timer Engine (PLAN-004) ==========
  // Date timestamp difference based countdown — not affected by browser tab throttling

  const POMODORO_DURATION = 25 * 60;   // 25 minutes in seconds
  const SHORT_BREAK_DURATION = 5 * 60; // 5 minutes
  const LONG_BREAK_DURATION = 30 * 60; // 30 minutes

  var Timer = {
    remaining: POMODORO_DURATION,
    intervalId: null,
    lastTick: null,

    init() {
      this.displayEl = document.getElementById('timer-display');
      this.updateDisplay();
    },

    // Start countdown for the given duration (in seconds)
    start(duration) {
      if (this.intervalId) return; // already running
      this.remaining = duration;
      this.lastTick = Date.now();
      this.updateDisplay();

      var self = this;
      this.intervalId = setInterval(function () {
        self.tick();
      }, 250); // check every 250ms for responsive UI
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

    // Called when timer reaches zero — override or hook in later phases
    onTimeUp() {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.lastTick = null;
    },

    // Stop and reset to initial state
    stop() {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.lastTick = null;
      this.remaining = POMODORO_DURATION;
      this.updateDisplay();
    }
  };

  // Initialize on DOM ready
  Timer.init();
})();
