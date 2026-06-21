(function () {
  'use strict';

  // ========== Constants ==========
  const POMODORO_DURATION = 25 * 60;   // 25 minutes
  const SHORT_BREAK_DURATION = 5 * 60; // 5 minutes
  const LONG_BREAK_DURATION = 30 * 60; // 30 minutes
  const POMODOROS_PER_ROUND = 4;

  // ========== Storage Manager ==========
  const Storage = {
    getKey(key) {
      try {
        return JSON.parse(localStorage.getItem(key));
      } catch {
        return null;
      }
    },
    setKey(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Storage full or disabled — silently ignore
      }
    },
    getHistory() {
      return this.getKey('pomodoro_history') || {};
    },
    saveHistory(history) {
      this.setKey('pomodoro_history', history);
    },
    getTotalCount() {
      return this.getKey('pomodoro_total') || 0;
    },
    incrementTotal() {
      this.setKey('pomodoro_total', this.getTotalCount() + 1);
    },
    recordCompletion() {
      const today = new Date().toISOString().slice(0, 10);
      const history = this.getHistory();
      history[today] = (history[today] || 0) + 1;
      this.saveHistory(history);
      this.incrementTotal();
    },
    resetForToday() {
      const today = new Date().toISOString().slice(0, 10);
      const history = this.getHistory();
      history[today] = 0;
      this.saveHistory(history);
    },
    getTodayCount() {
      const today = new Date().toISOString().slice(0, 10);
      return this.getHistory()[today] || 0;
    },
    getRecentHistory(days = 7) {
      const history = this.getHistory();
      const entries = [];
      const now = new Date();

      for (let i = 0; i < days; i++) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        const key = date.toISOString().slice(0, 10);
        entries.push({ date: key, count: history[key] || 0 });
      }

      return entries;
    },
    isMuted() {
      return this.getKey('pomodoro_muted') || false;
    },
    toggleMute() {
      this.setKey('pomodoro_muted', !this.isMuted());
    }
  };

  // ========== Audio Manager ==========
  const Audio = {
    context: null,

    init() {
      if (!this.context) {
        this.context = new (window.AudioContext || window.webkitAudioContext)();
      }
    },

    play() {
      if (!this.context || Storage.isMuted()) return;

      const ctx = this.context;
      const now = ctx.currentTime;

      // Play a pleasant two-tone alert
      [523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.3);

        gain.gain.setValueAtTime(0, now + i * 0.3);
        gain.gain.linearRampToValueAtTime(0.3, now + i * 0.3 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.3 + 0.5);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + i * 0.3);
        osc.stop(now + i * 0.3 + 0.6);
      });
    }
  };

  // ========== Notification Manager ==========
  const NotificationMgr = {
    async requestPermission() {
      if ('Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    },

    send(title, body) {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body, icon: '' });
      }
    }
  };

  // ========== State Machine ==========
  const PHASES = {
    IDLE: 'idle',
    POMODORO: 'pomodoro',
    SHORT_BREAK: 'short_break',
    LONG_BREAK: 'long_break',
    ALARM: 'alarm'
  };

  const PHASE_LABELS = {
    [PHASES.IDLE]: '准备工作',
    [PHASES.POMODORO]: '专注时间',
    [PHASES.SHORT_BREAK]: '短休息',
    [PHASES.LONG_BREAK]: '长休息',
    [PHASES.ALARM]: '完成！'
  };

  const Timer = {
    // State
    state: PHASES.IDLE,
    remaining: POMODORO_DURATION,
    pomodorosInRound: 0,
    intervalId: null,
    lastTick: null,

    // DOM elements
    elements: {},

    // Init
    init() {
      this.elements = {
        display: document.getElementById('timer-display'),
        phaseLabel: document.getElementById('phase-label'),
        roundProgress: document.getElementById('round-progress'),
        startBtn: document.getElementById('start-btn'),
        pauseBtn: document.getElementById('pause-btn'),
        stopBtn: document.getElementById('stop-btn'),
        muteBtn: document.getElementById('mute-btn'),
        todayCount: document.getElementById('today-count'),
        totalCount: document.getElementById('total-count'),
        historyList: document.getElementById('history-list'),
        container: document.querySelector('.container'),
        body: document.body
      };

      this.bindEvents();
      this.updateUI();
      this.renderStats();
      this.renderHistory();
      this.updateMuteIcon();
    },

    bindEvents() {
      this.elements.startBtn.addEventListener('click', () => this.start());
      this.elements.pauseBtn.addEventListener('click', () => this.pause());
      this.elements.stopBtn.addEventListener('click', () => this.stop());
      this.elements.muteBtn.addEventListener('click', () => this.toggleMute());
    },

    // ========== Timer Controls ==========
    start() {
      if (this.state === PHASES.IDLE) {
        Audio.init();
        NotificationMgr.requestPermission();
        this.enterPhase(PHASES.POMODORO);
        return;
      }

      if (this.state === PHASES.PAUSE) {
        this.resume();
      }
    },

    pause() {
      if (![PHASES.POMODORO, PHASES.SHORT_BREAK, PHASES.LONG_BREAK].includes(this.state)) {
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
      this.lastTick = Date.now();
      this.state = this._pendingPhase || PHASES.POMODORO;
      this._pendingPhase = null;
      this.tick();
      this.intervalId = setInterval(() => this.tick(), 250);
      this.updateUI();
    },

    stop() {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.lastTick = null;
      this.state = PHASES.IDLE;
      this.remaining = POMODORO_DURATION;
      this.pomodorosInRound = 0;
      this.updateUI();
    },

    // ========== Core Tick ==========
    tick() {
      if (!this.lastTick) return;

      const now = Date.now();
      const elapsed = Math.floor((now - this.lastTick) / 1000);
      this.lastTick = now;

      this.remaining -= elapsed;

      if (this.remaining <= 0) {
        this.remaining = 0;
        this.updateDisplay();
        this.onPhaseComplete();
      } else {
        this.updateDisplay();
      }
    },

    onPhaseComplete() {
      clearInterval(this.intervalId);
      this.intervalId = null;

      // Trigger alert
      Audio.play();
      NotificationMgr.send(PHASE_LABELS[this.state] + ' 结束', this.getAlertBody());

      // Visual alarm
      this.setAlarmState(true);

      // Auto-advance after 3 seconds
      setTimeout(() => {
        this.setAlarmState(false);
        this.advancePhase();
      }, 3000);
    },

    getAlertBody() {
      switch (this.state) {
        case PHASES.POMODORO:
          return '休息一下吧！';
        case PHASES.SHORT_BREAK:
          return '准备开始新的番茄钟！';
        case PHASES.LONG_BREAK:
          return '一轮完成，好好休息！';
        default:
          return '时间到！';
      }
    },

    advancePhase() {
      if (this.state === PHASES.POMODORO) {
        // Record completion
        Storage.recordCompletion();
        this.renderStats();
        this.renderHistory();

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
      this.intervalId = setInterval(() => this.tick(), 250);
      this.updateUI();
    },

    // ========== UI Updates ==========
    updateDisplay() {
      const minutes = Math.floor(this.remaining / 60);
      const seconds = this.remaining % 60;
      this.elements.display.textContent =
        String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
    },

    updateUI() {
      // Update display
      this.updateDisplay();

      // Phase label
      this.elements.phaseLabel.textContent = PHASE_LABELS[this.state] || PHASE_LABELS[PHASES.IDLE];

      // Round progress
      this.elements.roundProgress.textContent = this.pomodorosInRound + ' / ' + POMODOROS_PER_ROUND;

      // Button visibility
      const isRunning = [PHASES.POMODORO, PHASES.SHORT_BREAK, PHASES.LONG_BREAK].includes(this.state);

      this.elements.startBtn.hidden = isRunning || this.state === PHASES.PAUSE;
      this.elements.startBtn.textContent = this.state === PHASES.PAUSE ? '继续' : '开始';
      this.elements.pauseBtn.hidden = !isRunning;
      this.elements.stopBtn.hidden = this.state === PHASES.IDLE;

      // Active color
      this.updateActiveColor();
    },

    updateActiveColor() {
      const root = document.documentElement;
      switch (this.state) {
        case PHASES.POMODORO:
          root.style.setProperty('--color-active', 'var(--color-pomodoro)');
          break;
        case PHASES.SHORT_BREAK:
          root.style.setProperty('--color-active', 'var(--color-break)');
          break;
        case PHASES.LONG_BREAK:
          root.style.setProperty('--color-active', 'var(--color-long-break)');
          break;
        case PHASES.PAUSE:
          root.style.setProperty('--color-active', 'var(--color-alarm)');
          break;
        default:
          root.style.setProperty('--color-active', 'var(--color-idle)');
      }
    },

    setAlarmState(active) {
      if (active) {
        document.body.classList.add('alarm-active');
      } else {
        document.body.classList.remove('alarm-active');
      }
    },

    // ========== Stats ==========
    renderStats() {
      this.elements.todayCount.textContent = Storage.getTodayCount();
      this.elements.totalCount.textContent = Storage.getTotalCount();
    },

    renderHistory() {
      const history = Storage.getRecentHistory(7);
      const nonEmpty = history.filter(entry => entry.count > 0);

      if (nonEmpty.length === 0) {
        this.elements.historyList.innerHTML = '<p class="history-empty">暂无记录</p>';
        return;
      }

      this.elements.historyList.innerHTML = nonEmpty
        .map(entry => {
          const dateStr = entry.date;
          return '<div class="history-item">' +
            '<span class="history-date">' + dateStr + '</span>' +
            '<span class="history-count">' + entry.count + ' 个番茄</span>' +
            '</div>';
        })
        .join('');
    },

    // ========== Mute ==========
    toggleMute() {
      Storage.toggleMute();
      this.updateMuteIcon();
    },

    updateMuteIcon() {
      this.elements.muteBtn.textContent = Storage.isMuted() ? '🔇' : '🔔';
    }
  };

  // ========== Start ==========
  Timer.init();
})();
