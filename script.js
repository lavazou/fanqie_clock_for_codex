(function () {
  'use strict';

  // ========== Default Constants ==========
  var DEFAULTS = {
    pomodoro: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 30 * 60
  };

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
    idle: '\u51c6\u5907\u5de5\u4f5c',
    pomodoro: '\u4e13\u6ce8\u65f6\u95f4',
    short_break: '\u77ed\u4f11\u606f',
    long_break: '\u957f\u4f11\u606f',
    pause: '\u6682\u505c',
    alarm: '\u65f6\u95f4\u5230\uff01'
  };

  // ========== StorageManager ==========
  var StorageManager = {
    KEYS: {
      MUTE: 'fanqie_mute',
      TOTAL: 'fanqie_total',
      HISTORY: 'fanqie_history',
      SETTINGS: 'fanqie_settings',
      TASKS: 'fanqie_tasks',
      TASK_HISTORY: 'fanqie_task_history'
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

    // FEAT-006: Settings persistence
    getSettings() {
      var raw = localStorage.getItem(this.KEYS.SETTINGS);
      if (!raw) return { pomodoro: DEFAULTS.pomodoro, shortBreak: DEFAULTS.shortBreak, longBreak: DEFAULTS.longBreak };
      try {
        var s = JSON.parse(raw);
        return {
          pomodoro: s.pomodoro || DEFAULTS.pomodoro,
          shortBreak: s.shortBreak || DEFAULTS.shortBreak,
          longBreak: s.longBreak || DEFAULTS.longBreak
        };
      } catch (e) {
        return { pomodoro: DEFAULTS.pomodoro, shortBreak: DEFAULTS.shortBreak, longBreak: DEFAULTS.longBreak };
      }
    },

    saveSettings(settings) {
      localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify({
        pomodoro: settings.pomodoro,
        shortBreak: settings.shortBreak,
        longBreak: settings.longBreak
      }));
    },

    resetSettings() {
      localStorage.removeItem(this.KEYS.SETTINGS);
    },
    // FEAT-007: Task management
    getTasks() {
      var raw = localStorage.getItem(this.KEYS.TASKS);
      if (!raw) return [];
      try { return JSON.parse(raw); } catch (e) { return []; }
    },
    saveTasks(tasks) {
      localStorage.setItem(this.KEYS.TASKS, JSON.stringify(tasks));
    },
    addTask(name) {
      var tasks = this.getTasks();
      if (tasks.indexOf(name) === -1) {
        tasks.push(name);
        this.saveTasks(tasks);
      }
      return tasks;
    },
    removeTask(name) {
      var tasks = this.getTasks().filter(function(t) { return t !== name; });
      this.saveTasks(tasks);
      var th = this.getTaskHistory();
      delete th[name];
      this.saveTaskHistory(th);
      return tasks;
    },
    getTaskHistory() {
      var raw = localStorage.getItem(this.KEYS.TASK_HISTORY);
      if (!raw) return {};
      try { return JSON.parse(raw); } catch (e) { return {}; }
    },
    saveTaskHistory(th) {
      localStorage.setItem(this.KEYS.TASK_HISTORY, JSON.stringify(th));
    },
    addPomodoroToTask(taskName) {
      var th = this.getTaskHistory();
      var today = this.todayKey();
      if (!th[taskName]) th[taskName] = {};
      th[taskName][today] = (th[taskName][today] || 0) + 1;
      this.saveTaskHistory(th);
    },


  };

  // ========== AudioManager ==========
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
      } catch (e) {}
    }
  };

  // ========== NotificationManager ==========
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
        try { new Notification(title, { body: body }); } catch (e) {}
      }
    }
  };

  // ========== Timer Engine + State Machine ==========
  var Timer = {
    state: PHASES.IDLE,
    remaining: 0,
    pomodorosInRound: 0,
    intervalId: null,
    endTime: null,
    _pendingPhase: null,
    alarmActive: false,
    selectedTask: '',
    currentSessionTask: ''

    el: {},
    _settings: null,

    init() {
      this._settings = StorageManager.getSettings();
      this.remaining = this._settings.pomodoro;

      this.el = {
        display: document.getElementById('timer-display'),
        phaseLabel: document.getElementById('phase-label'),
        roundProgress: document.getElementById('round-progress'),
        startBtn: document.getElementById('start-btn'),
        pauseBtn: document.getElementById('pause-btn'),
        stopBtn: document.getElementById('stop-btn'),
        muteBtn: document.getElementById('mute-btn'),
        settingsBtn: document.getElementById('settings-btn'),
        settingsOverlay: document.getElementById('settings-overlay'),
        settingsClose: document.getElementById('settings-close'),
        settingPomodoro: document.getElementById('setting-pomodoro'),
        settingShortBreak: document.getElementById('setting-short-break'),
        settingLongBreak: document.getElementById('setting-long-break'),
        settingSave: document.getElementById('setting-save'),
        settingReset: document.getElementById('setting-reset'),
        todayCount: document.getElementById('today-count'),
        totalCount: document.getElementById('total-count'),
        currentRound: document.getElementById('current-round'),
        historyList: document.getElementById('history-list'),
        taskSelect: document.getElementById('task-select'),
        taskDropdown: document.getElementById('task-dropdown'),
        taskClearBtn: document.getElementById('task-clear-btn')
      };

      NotificationManager.init();
      this.updateMuteIcon();
      this.updateStats();
      this.renderHistory();
      this.updateDisplay();

      var self = this;
      this.el.startBtn.addEventListener('click', function () { self.start(); });
      this.el.pauseBtn.addEventListener('click', function () { self.pause(); });
      this.el.stopBtn.addEventListener('click', function () { self.stop(); });
      this.el.muteBtn.addEventListener('click', function () { self.toggleMute(); });

      // FEAT-006: Settings panel events
      this.el.settingsBtn.addEventListener('click', function () { self.openSettings(); });
      this.el.settingsClose.addEventListener('click', function () { self.closeSettings(); });
      this.el.settingsOverlay.addEventListener('click', function (e) {
        if (e.target === self.el.settingsOverlay) self.closeSettings();
      });
      this.el.settingSave.addEventListener('click', function () { self.saveSettings(); });
      this.el.settingReset.addEventListener('click', function () { self.resetSettings(); });

      // FEAT-007: Task events
      var self = this;
      this.el.taskSelect.addEventListener('focus', function () {
        self.renderTaskDropdown(this.value);
      });
      this.el.taskSelect.addEventListener('input', function () {
        self.renderTaskDropdown(this.value);
      });
      this.el.taskSelect.addEventListener('blur', function () {
        setTimeout(function() {
          self.el.taskDropdown.classList.remove('show');
        }, 200);
      });
      this.el.taskClearBtn.addEventListener('click', function () { self.clearTask(); });
      this.el.taskSelect.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          var name = self.el.taskSelect.value.trim();
          if (name) {
            StorageManager.addTask(name);
            self.el.taskDropdown.classList.remove('show');
            self.el.taskSelect.blur();
          }
        }
      });
      this.renderTaskDropdown('');


      this.updateUI();
    },

    // ---- Timer Control ----
    start() {
      if (NotificationManager.permission === 'default') {
        NotificationManager.request();
      }
      if (!AudioManager.ctx) {
        AudioManager.getCtx();
      }

      // Capture current task from input when starting
      this.currentSessionTask = this.el.taskSelect ? this.el.taskSelect.value.trim() : '';
      if (this.currentSessionTask) {
        StorageManager.addTask(this.currentSessionTask);
      }

      if (this.state === PHASES.IDLE) {
        this.enterPhase(PHASES.POMODORO);
      } else if (this.state === PHASES.PAUSE) {
        this.resume();
      }
    },

    pause() {
      if (this.state !== PHASES.POMODORO && this.state !== PHASES.SHORT_BREAK && this.state !== PHASES.LONG_BREAK) {
        return;
      }
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.endTime = null;
      this._pendingPhase = this.state;
      this.state = PHASES.PAUSE;
      this.updateUI();
    },

    resume() {
      this.state = this._pendingPhase;
      this._pendingPhase = null;
      this.endTime = Date.now() + this.remaining * 1000;
      this.tick();
      var self = this;
      this.intervalId = setInterval(function () { self.tick(); }, 250);
      this.updateUI();
    },

    stop() {
      clearInterval(this.intervalId);
      this.intervalId = null;
      this.endTime = null;
      this._pendingPhase = null;
      this.state = PHASES.IDLE;
      this.currentSessionTask = '';
      this._settings = StorageManager.getSettings();
      this.remaining = this._settings.pomodoro;
      this.pomodorosInRound = 0;
      this.updateUI();
    },

    // ---- Core Tick ----
    tick() {
      if (!this.endTime) return;

      var now = Date.now();
      this.remaining = Math.max(0, Math.ceil((this.endTime - now) / 1000));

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
      this.endTime = null;

      if (this.state === PHASES.POMODORO) {
        this.pomodorosInRound++;
        StorageManager.incrementTotal();
        StorageManager.addPomodoroToday();
        if (this.currentSessionTask) {
          StorageManager.addPomodoroToTask(this.currentSessionTask);
        }
        this.updateStats();
        this.renderHistory();
        this.triggerAlarm('\u756a\u8304\u949f\u5b8c\u6210\uff01');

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
        this.triggerAlarm('\u4f11\u606f\u7ed3\u675f\uff01');
        var self = this;
        setTimeout(function () {
          self.clearAlarm();
          self.enterPhase(PHASES.POMODORO);
        }, 2000);
      }
    },

    // ---- Alarm / Visual Feedback ----
    triggerAlarm(message) {
      this.state = PHASES.ALARM;
      this.alarmActive = true;
      AudioManager.play();

      var root = document.documentElement;
      root.style.setProperty('--color-active', 'var(--color-alarm)');
      this.el.phaseLabel.textContent = message;
      this.el.display.classList.add('alarm-flash');

      NotificationManager.send('\u756a\u8304\u65f6\u949f', message);
    },

    clearAlarm() {
      this.alarmActive = false;
      this.el.display.classList.remove('alarm-flash');
    },

    advancePhase() {},

    enterPhase(phase) {
      this.state = phase;
      this._settings = StorageManager.getSettings();

      switch (phase) {
        case PHASES.POMODORO:
          this.remaining = this._settings.pomodoro;
          break;
        case PHASES.SHORT_BREAK:
          this.remaining = this._settings.shortBreak;
          break;
        case PHASES.LONG_BREAK:
          this.remaining = this._settings.longBreak;
          break;
      }

      this.endTime = Date.now() + this.remaining * 1000;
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

    updateUI() {
      this.updateDisplay();
      this.el.phaseLabel.textContent = PHASE_LABELS[this.state] || PHASE_LABELS[PHASES.IDLE];

      var roundText = this.pomodorosInRound + ' / ' + POMODOROS_PER_ROUND;
      this.el.roundProgress.textContent = roundText;
      if (this.el.currentRound) {
        this.el.currentRound.textContent = roundText;
      }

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
          this.el.startBtn.textContent = '\u7ee7\u7eed';
          this.el.pauseBtn.hidden = true;
          this.el.stopBtn.hidden = false;
          break;
        case PHASES.ALARM:
          this.el.startBtn.hidden = true;
          this.el.pauseBtn.hidden = true;
          this.el.stopBtn.hidden = true;
          break;
      }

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

    toggleMute() {
      var muted = !StorageManager.getMuted();
      StorageManager.setMuted(muted);
      this.updateMuteIcon();
    },

    updateMuteIcon() {
      this.el.muteBtn.textContent = StorageManager.getMuted() ? '🔇' : '🔔';
    },

    updateStats() {
      var todayCount = StorageManager.getTodayCount();
      var totalCount = StorageManager.getTotal();
      this.el.todayCount.textContent = todayCount;
      this.el.totalCount.textContent = totalCount;
    },

    renderHistory() {
      var tasks = StorageManager.getTasks();
      var th = StorageManager.getTaskHistory();
      var list = this.el.historyList;

      var hasAnyData = false;
      for (var t = 0; t < tasks.length; t++) {
        if (th[tasks[t]]) hasAnyData = true;
      }

      if (!hasAnyData) {
        list.innerHTML = '<p class="history-empty">暂无记录</p>';
        return;
      }

      list.innerHTML = '';
      for (var ti = 0; ti < tasks.length; ti++) {
        var taskName = tasks[ti];
        var taskData = th[taskName] || {};
        var dates = Object.keys(taskData).sort().reverse().slice(0, 7);
        if (dates.length === 0) continue;

        var header = document.createElement('div');
        header.className = 'history-task-header';
        var totalForTask = 0;
        for (var dk = 0; dk < dates.length; dk++) totalForTask += taskData[dates[dk]];
        header.innerHTML = this.escapeHtml(taskName) + '<span class="history-task-count">(' + totalForTask + ' 个番茄)</span>';
        list.appendChild(header);

        for (var di = 0; di < dates.length; di++) {
          var date = dates[di];
          var count = taskData[date];
          var dateLabel = this.formatDate(date);

          var item = document.createElement('div');
          item.className = 'history-item';

          var dateSpan = document.createElement('span');
          dateSpan.className = 'history-date';
          dateSpan.textContent = dateLabel;

          var countSpan = document.createElement('span');
          countSpan.className = 'history-count';
          countSpan.textContent = count + ' 个番茄';

          item.appendChild(dateSpan);
          item.appendChild(countSpan);
          list.appendChild(item);
        }
      }

      if (list.children.length === 0) {
        list.innerHTML = '<p class="history-empty">暂无记录</p>';
      }
    },

    formatDate(dateStr) {
      var parts = dateStr.split('-');
      return parts[0] + '/' + parts[1] + '/' + parts[2];
    },

    // ========== FEAT-007: Task Tags ==========
    selectTaskFromDropdown(name) {
      this.el.taskSelect.value = name;
      StorageManager.addTask(name);
      this.el.taskDropdown.classList.remove('show');
      this.el.taskSelect.blur();
    },

    clearTask() {
      this.el.taskSelect.value = '';
    },

    renderTaskDropdown(filter) {
      var tasks = StorageManager.getTasks();
      var dl = this.el.taskDropdown;
      dl.innerHTML = '';
      
      var filteredTasks = tasks;
      if (filter) {
        var lowerFilter = filter.toLowerCase();
        filteredTasks = tasks.filter(function(t) { return t.toLowerCase().includes(lowerFilter); });
      }
      
      if (filteredTasks.length === 0) {
        dl.classList.remove('show');
        return;
      }

      for (var i = 0; i < filteredTasks.length; i++) {
        var self = this;
        (function(name) {
          var li = document.createElement('li');
          li.textContent = name;
          li.addEventListener('mousedown', function() {
            self.selectTaskFromDropdown(name);
          });
          dl.appendChild(li);
        })(filteredTasks[i]);
      }
      dl.classList.add('show');
    }
    },

    escapeHtml(text) {
      var div = document.createElement('div');
      div.appendChild(document.createTextNode(text));
      return div.innerHTML;
    },

    // ========== FEAT-006: Settings ==========
    openSettings() {
      var s = StorageManager.getSettings();
      this.el.settingPomodoro.value = Math.round(s.pomodoro / 60);
      this.el.settingShortBreak.value = Math.round(s.shortBreak / 60);
      this.el.settingLongBreak.value = Math.round(s.longBreak / 60);
      this.el.settingsOverlay.hidden = false;
    },

    closeSettings() {
      this.el.settingsOverlay.hidden = true;
    },

    saveSettings() {
      var pomodoroMin = parseInt(this.el.settingPomodoro.value, 10);
      var shortMin = parseInt(this.el.settingShortBreak.value, 10);
      var longMin = parseInt(this.el.settingLongBreak.value, 10);

      // Validation
      if (isNaN(pomodoroMin) || pomodoroMin < 1 || pomodoroMin > 90) pomodoroMin = 25;
      if (isNaN(shortMin) || shortMin < 1 || shortMin > 30) shortMin = 5;
      if (isNaN(longMin) || longMin < 1 || longMin > 60) longMin = 30;

      var settings = {
        pomodoro: pomodoroMin * 60,
        shortBreak: shortMin * 60,
        longBreak: longMin * 60
      };

      StorageManager.saveSettings(settings);
      this._settings = settings;

      // If idle, update display immediately
      if (this.state === PHASES.IDLE) {
        this.remaining = settings.pomodoro;
        this.updateDisplay();
      }

      this.closeSettings();
    },

    resetSettings() {
      StorageManager.resetSettings();
      this._settings = StorageManager.getSettings();
      this.el.settingPomodoro.value = 25;
      this.el.settingShortBreak.value = 5;
      this.el.settingLongBreak.value = 30;

      if (this.state === PHASES.IDLE) {
        this.remaining = this._settings.pomodoro;
        this.updateDisplay();
      }

      this.closeSettings();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { Timer.init(); });
  } else {
    Timer.init();
  }

  window.Timer = Timer;
})();
