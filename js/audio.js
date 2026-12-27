/* =========================================================
   audio.js — 오리지널 BGM 「멋진 남자 노래」(assets/bgm/meljin_song.mp3)
   + 가벼운 Web Audio SFX.  YouTube·외부 API 0 — 자체 음원 루프 재생.
   ========================================================= */
(function () {
  'use strict';

  var SRC = 'assets/bgm/meljin_song.mp3';

  var AudioEngine = {
    ctx: null,
    unlocked: false,
    desired: true,
    audio: null,
    state: 'loading',
    pendingPlay: false,
    lastGestureAt: 0,
    _master: null,
    _noise: null,
    _ambTimer: null,

    /* ---------- web audio ctx ---------- */
    ensureCtx: function () {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { try { this.ctx = new AC(); } catch (e) { this.ctx = null; } }
        if (this.ctx) {
          this._master = this.ctx.createGain();
          this._master.gain.value = 0.5;
          this._master.connect(this.ctx.destination);
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} }
      this.unlocked = true;
      return this.ctx;
    },
    _noiseBuffer: function () {
      if (this._noise || !this.ctx) return this._noise;
      var len = Math.floor(this.ctx.sampleRate * 0.9);
      var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noise = buf;
      return buf;
    },

    /* ---------- SFX ---------- */
    _beep: function (o) {
      var ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
      var t0 = ctx.currentTime + (o.delay || 0);
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.f0, t0);
      if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t0 + o.dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(o.gain || 0.06, t0 + (o.attack || 0.008));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      osc.connect(g); g.connect(this._master);
      osc.start(t0); osc.stop(t0 + o.dur + 0.06);
    },
    _noiseBurst: function (o) {
      var ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
      var buf = this._noiseBuffer(); if (!buf) return;
      var t0 = ctx.currentTime + (o.delay || 0);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var flt = ctx.createBiquadFilter();
      flt.type = o.type || 'bandpass';
      flt.frequency.setValueAtTime(o.f0 || 800, t0);
      if (o.f1) flt.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + o.dur);
      flt.Q.value = o.q || 1.0;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(o.gain || 0.06, t0 + (o.attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
      src.connect(flt); flt.connect(g); g.connect(this._master);
      src.start(t0); src.stop(t0 + o.dur + 0.05);
    },
    sfxWhoosh: function () {
      this._noiseBurst({ dur: 0.5, f0: 260, f1: 2000, q: 1.2, gain: 0.05 });
    },
    sfxChime: function () {
      this._beep({ type: 'sine', f0: 1318.5, dur: 1.0, gain: 0.05 });
      this._beep({ type: 'sine', f0: 1975.5, dur: 0.7, gain: 0.022, delay: 0.03 });
    },
    sfxSparkle: function () {
      var base = 1568, self = this;
      [1, 1.25, 1.5, 2].forEach(function (m, i) {
        self._beep({ type: 'sine', f0: base * m, dur: 0.4, gain: 0.026, delay: i * 0.05 });
      });
    },
    sfxPop: function () {
      this._beep({ type: 'sine', f0: 330, f1: 1080, dur: 0.18, gain: 0.1 });
    },
    sfxTick: function () {
      this._noiseBurst({ dur: 0.045, f0: 2400, f1: 900, q: 1.4, gain: 0.024 });
    },

    /* ---------- state ---------- */
    _setState: function (s) {
      this.state = s;
      try { document.documentElement.setAttribute('data-bgm', s); } catch (e) {}
      var btn = document.getElementById('bgmToggle');
      if (btn) {
        var pressed = (s === 'playing');
        btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
        btn.classList.toggle('is-blocked', s === 'blocked' || s === 'error');
      }
    },
    _setStateAlias: function (s) { this._setState(s); },

    /* ---------- init ---------- */
    init: function () {
      this._setState('loading');
      if (this.audio) return;
      var self = this;
      try {
        var a = new Audio();
        a.preload = 'auto';
        a.loop = true;
        a.volume = 0.62;
        a.addEventListener('canplaythrough', function () { if (self.state === 'loading') self._setState('ready'); if (self.pendingPlay && self.desired) self._playNow(); }, { once: false });
        a.addEventListener('playing', function () { self._setState('playing'); });
        a.addEventListener('pause', function () { if (self.desired) self._setState('blocked'); else self._setState('paused'); });
        a.addEventListener('error', function () { self._setState('error'); });
        a.src = SRC;
        try { a.load(); } catch (e) {}
        this.audio = a;
      } catch (e) { this._setState('error'); }
    },

    _playNow: function () {
      var a = this.audio;
      if (!a) return;
      this.pendingPlay = false;
      this.lastGestureAt = Date.now();
      try {
        var p = a.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    },

    /* ---------- gesture ---------- */
    bindGesture: function () {
      var self = this;
      var lastG = 0;
      function handler() {
        var now = Date.now();
        if (now - lastG < 250) return;
        lastG = now;
        self.lastGestureAt = now;
        self.ensureCtx();
        if (!self.desired) return;
        if (self.state === 'playing') return;
        self.pendingPlay = true;
        self._playNow();
      }
      document.addEventListener('pointerdown', handler, { passive: true });
      document.addEventListener('keydown', handler, { passive: true });
      document.addEventListener('touchstart', handler, { passive: true });
      document.addEventListener('click', handler, { passive: true });
      var onFirstScroll = function () { handler(); window.removeEventListener('scroll', onFirstScroll); };
      window.addEventListener('scroll', onFirstScroll, { passive: true });
    },
    requestPlayFromGesture: function () {
      this.ensureCtx();
      this.desired = true;
      this.pendingPlay = true;
      this._playNow();
    },

    /* ---------- toggle ---------- */
    toggle: function () {
      this.ensureCtx();
      var a = this.audio;
      if (!a) return;
      if (this.state === 'playing') {
        this.desired = false;
        this.pendingPlay = false;
        try { a.pause(); } catch (e) {}
        this._setState('paused');
      } else {
        this.desired = true;
        this.pendingPlay = true;
        this._playNow();
      }
    }
  };

  window.AudioEngine = AudioEngine;
})();
