(function () {
  'use strict';

  // ========== Constants ==========
  var POMODORO_DURATION = 25 * 60;
  var SHORT_BREAK_DURATION = 5 * 60;
  var LONG_BREAK_DURATION = 30 * 60;
  var POMODOROS_PER_ROUND = 4;

  var PHASES = {
    IDLE: 'idle',
    POMODORO: 'pomodoro',
    SHORT_BREAK: 'short_break',
    LONG_BREAK: 'long_break',
    PAUSE: 'pause',
    ALARM: 'alarm'
  };

  var PHASE_LABELS = {
    idle: '准备工作',
    pomodoro: '专注时间',
    short_break: '短休息',
    long_break: '长休息',
    pause: '暂停',
    alarm: '时间到！'
  };

  // ========== StorageManager (PLAN-019, PLAN-022) ==========
  var StorageManager = {
    KEYS: {
      MUTE: 'fanqie_mute',
      TOTAL: 'fanqie_total',
      HISTORY: 'fanqie_history',
      TODAY_DATE: 'fanqie_today_date'
    },

    todayKey() {
      return new Date().toISOString().slice(0, 10);
    },

    getMuted() {
      return localStorage.getItem(this.KEYS.MUTE) === 'true';
    },

    setMuted(val) {
      localStorage.setItem(this.KEYS.MUTE, String(val));
    },

    getTotal() {
      return parseInt(localStorage.getItem(this.KEYS.TOTAL) || '0', 10);
    },

    incrementTotal() {
      var t = this.getTotal() + 1;
      localStorage.setItem(this.KEYS.TOTAL, String(t));
      return t;
    },

    resetTotal() {
      localStorage.setItem(this.KEYS.TOTAL, '0');
    },

    getHistory() {
      var raw = localStorage.getItem(this.KEYS.HISTORY);
      if (!raw) return {};
      try { return JSON.parse(raw); } catch (e) { return {}; }
    },

    saveHistory(history) {
      localStorage.setItem(this.KEYS.HISTORY, JSON.stringify(history));
    },

    addPomodoroToday() {
      var today = this.todayKey();
      var history = this.getHistory();
      history[today] = (history[today] || 0) + 1;
      this.saveHistory(history);
      return history;
    },

    getTodayCount() {
      var today = this.todayKey();
      var history = this.getHistory();
      return history[today] || 0;
    },

    resetHistory() {
      localStorage.removeItem(this.KEYS.HISTORY);
    }
  };

  // ========== AudioManager (PLAN-013) ==========
  var AudioManager = {
    ctx: null,

    getCtx() {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      }
      return this.ctx;
    },

    play() {
      if (StorageManager.getMuted()) return;
      try {
        var ctx = this.getCtx();
        if (ctx.state === 'suspended') ctx.resume();
        var oscillator = ctx.createOscillator();
        var gainNode = ctx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, ctx.currentTime);
        oscillator.frequency.setValueAtTime(660, ctx.currentTime + 0.2);
        oscillator.frequency.setValueAtTime(880, ctx.currentTime + 0.4);
        gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + 0.8);
      } catch (e) {
        // Audio not available, continue silently
      }
    }
  };

  // ========== NotificationManager (PLAN-015) ==========
  var NotificationManager = {
    permission: 'default',

    init() {
      if (!('Notification' in window)) {
        this.permission = 'denied';
        return;
      }
      this.permission = Notification.permission;
    },

    request() {
      if (this.permission === 'default') {
        var self = this;
        Notification.requestPermission().then(function (p) {
          self.permission = p;
        });
      }
    },

    send(title, body) {
      if (this.permission === 'granted') {
        try {
          new Notification(title, { body: body, icon: '' });
        } catch (e) {
          // Notification failed, visual feedback is fallback
        }
      }
    }
  };

  // ========== Timer Engine + State Machine ==========
  var Timer = {
    state: PHASES.IDLE,
    remaining: POMODORO_DURATION,
    pomodorosInRound: 0,
    intervalId: null,
    lastTick: null,
    _pendingPhase: null,

    // DOM elements
    el: {},

    init() {
      this.el = {
        display: document.getElementById('timer-display'),
        phaseLabel: document.getElementById('phase-label'),
        roundProgress: document.getElementById('round-progress'),
        startBtn: document.getElementById('start-btn'),
        pauseBtn: document.getElementById('pause-btn'),
        stopBtn: document.getElementById('stop-btn'),
        muteBtn: document.getElementById('mute-btn'),
        todayCount: document.getElementById('today-count'),
        totalCount: document.getElementById('total-count'),
        currentRound: document.getElementById('current-round'),
        historyList: document.getElementById('history-list')
      };

      // Initialize from storage
      NotificationManager.init();
      this.updateMuteIcon();
      this.updateStats();
      this.renderHistory();

      // Bind events
      var self = this;
      this.el.startBtn.addEventListener('click', function () { self.start(); });
      this.el.pauseBtn.addEventListener('click', function () { self.pause(); });
      this.el.stopBtn.addEventListener('click', function () { self.stop(); });
      this.el.muteBtn.addEventListener('click', function () { self.toggleMute(); });

      this.updateUI();
    },

    // ---- Timer Control ----

    start() {
      // Request notification permission on first user interaction
      if (NotificationManager.permission === 'default') {
        NotificationManager.request();
      }
      // Initialize AudioContext on first user interaction
      if (!AudioManager.ctx) {
        AudioManager.getCtx();
      }

      if (this.state === PHASES.IDLE) {
        this.enterPhase(PHASES.POMODORO);
      } else if (this.state === PHASES.PAUSE) {
        this.resume();
      }
    },

    // PLAN-010: Pause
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

    resume() {
      this.state = this._pendingPhase;
      this._pendingPhase = null;
      this.lastTick = Date.now();
      this.tick();
      var self = this;
      this.intervalId = setInterval(function () { self.tick(); }, 250);
      this.updateUI();
    },

    // PLAN-011: Stop and reset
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

    // ---- Core Tick ----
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

    // ---- Time Up Handler ----
    onTimeUp() {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.lastTick = null;

      // Trigger alarm phase
      if (this.state === PHASES.POMODORO) {
        // Record completion
        this.pomodorosInRound++;
        StorageManager.incrementTotal();
        StorageManager.addPomodoroToday();
        this.updateStats();
        this.renderHistory();

        // Alarm: sound + notification + visual
        this.triggerAlarm('番茄钟完成！');

        // Auto-enter break after alarm
        var self = this;
        setTimeout(function () {
          self.clearAlarm();
          if (self.pomodorosInRound >= POMODOROS_PER_ROUND) {
            self.pomodorosInRound = 0;
            self.enterPhase(PHASES.LONG_BREAK);
          } else {
            self.enterPhase(PHASES.SHORT_BREAK);
          }
        }, 2000);
      } else if (this.state === PHASES.SHORT_BREAK || this.state === PHASES.LONG_BREAK) {
        this.triggerAlarm('休息结束！');
        var self = this;
        setTimeout(function () {
          self.clearAlarm();
          self.enterPhase(PHASES.POMODORO);
        }, 2000);
      }
    },

    // ---- Alarm / Visual Feedback (PLAN-013~016) ----
    alarmActive: false,

    triggerAlarm(message) {
      this.state = PHASES.ALARM;
      this.alarmActive = true;

      // Audio
      AudioManager.play();

      // Visual: flash color
      var root = document.documentElement;
      root.style.setProperty('--color-active', 'var(--color-alarm)');
      this.el.phaseLabel.textContent = message;
      this.el.display.classList.add('alarm-flash');

      // Notification
      NotificationManager.send('番茄时钟', message);
    },

    clearAlarm() {
      this.alarmActive = false;
      this.el.display.classList.remove('alarm-flash');
    },

    // ---- Phase Transitions ----
    advancePhase() {
      // handled in onTimeUp
    },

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
      this.intervalId = setInterval(function () { self.tick(); }, 250);
      this.updateUI();
    },

    // ---- UI Updates ----
    updateDisplay() {
      var m = Math.floor(this.remaining / 60);
      var s = this.remaining % 60;
      this.el.display.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    },

    // PLAN-012: Button state management
    updateUI() {
      this.updateDisplay();

      var displayState = this.state === PHASES.ALARM ? PHASES.IDLE : this.state;
      this.el.phaseLabel.textContent = PHASE_LABELS[this.state] || PHASE_LABELS[PHASES.IDLE];

      var roundText = this.pomodorosInRound + ' / ' + POMODOROS_PER_ROUND;
      this.el.roundProgress.textContent = roundText;
      if (this.el.currentRound) {
        this.el.currentRound.textContent = roundText;
      }

      // Button states
      switch (this.state) {
        case PHASES.IDLE:
          this.el.startBtn.hidden = false;
          this.el.pauseBtn.hidden = true;
          this.el.stopBtn.hidden = true;
          break;
        case PHASES.POMODORO:
        case PHASES.SHORT_BREAK:
        case PHASES.LONG_BREAK:
          this.el.startBtn.hidden = true;
          this.el.pauseBtn.hidden = false;
          this.el.stopBtn.hidden = false;
          break;
        case PHASES.PAUSE:
          this.el.startBtn.hidden = false;
          this.el.startBtn.textContent = '继续';
          this.el.pauseBtn.hidden = true;
          this.el.stopBtn.hidden = false;
          break;
        case PHASES.ALARM:
          this.el.startBtn.hidden = true;
          this.el.pauseBtn.hidden = true;
          this.el.stopBtn.hidden = true;
          break;
      }

      // If not alarm, update active color
      if (!this.alarmActive) {
        this.updateActiveColor();
      }

      this.updateStats();
    },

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
        default:
          root.style.setProperty('--color-active', 'var(--color-idle)');
      }
    },

    // PLAN-014: Mute toggle
    toggleMute() {
      var muted = !StorageManager.getMuted();
      StorageManager.setMuted(muted);
      this.updateMuteIcon();
    },

    updateMuteIcon() {
      this.el.muteBtn.textContent = StorageManager.getMuted() ? '🔇' : '🔔';
    },

    // PLAN-017~018, PLAN-020: Stats update
    updateStats() {
      var todayCount = StorageManager.getTodayCount();
      var totalCount = StorageManager.getTotal();
      this.el.todayCount.textContent = todayCount;
      this.el.totalCount.textContent = totalCount;
    },

    // PLAN-021: History rendering
    renderHistory() {
      var history = StorageManager.getHistory();
      var keys = Object.keys(history).sort().reverse();
      var list = this.el.historyList;

      if (keys.length === 0) {
        list.innerHTML = '<p class="history-empty">暂无记录</p>';
        return;
      }

      // Show last 7 days
      var recentKeys = keys.slice(0, 7);
      var html = '';
      for (var i = 0; i < recentKeys.length; i++) {
        var date = recentKeys[i];
        var count = history[date];
        var dateLabel = this.formatDate(date);
        html += '<div class="history-item"><span class="history-date">' + dateLabel + '</span><span class="history-count">' + count + ' 个番茄</span></div>';
      }
      list.innerHTML = html;
    },

    formatDate(dateStr) {
      var parts = dateStr.split('-');
      return parts[0] + '/' + parts[1] + '/' + parts[2];
    }
  };

  // Initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { Timer.init(); });
  } else {
    Timer.init();
  }
})();
