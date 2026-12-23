/* =============================================================
 * 算 24 点 · 合成音效（WebAudio，零素材）
 * 全部音效实时合成：轻、短、不刺耳
 * ============================================================= */
(function (root) {
  'use strict';

  const SFX = {
    enabled: true,
    ctx: null,
    master: null,
    noiseBuffer: null,

    unlock: function () {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        try {
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.9;
          this.master.connect(this.ctx.destination);
          this._buildNoise();
        } catch (err) {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    },

    _buildNoise: function () {
      const ctx = this.ctx;
      if (!ctx) return;
      const len = Math.floor(ctx.sampleRate * 0.4);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    },

    _tone: function (opt) {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + (opt.delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = opt.type || 'sine';
      osc.frequency.setValueAtTime(opt.from, t0);
      if (opt.to && opt.to !== opt.from) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t0 + opt.dur);
      }
      const peak = opt.gain === undefined ? 0.08 : opt.gain;
      const attack = opt.attack === undefined ? 0.006 : opt.attack;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opt.dur);
      let node = osc;
      if (opt.lowpass) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = opt.lowpass;
        filter.Q.value = 0.6;
        node.connect(filter);
        node = filter;
      }
      node.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + opt.dur + 0.03);
    },

    _noise: function (opt) {
      const ctx = this.ctx;
      if (!this.noiseBuffer) return;
      const t0 = ctx.currentTime + (opt.delay || 0);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = opt.filterType || 'bandpass';
      filter.frequency.setValueAtTime(opt.freq || 1400, t0);
      if (opt.freqTo) {
        filter.frequency.exponentialRampToValueAtTime(opt.freqTo, t0 + opt.dur);
      }
      filter.Q.value = opt.q === undefined ? 1.2 : opt.q;
      const gain = ctx.createGain();
      const peak = opt.gain === undefined ? 0.06 : opt.gain;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + opt.dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
      src.stop(t0 + opt.dur + 0.03);
    },

    play: function (name, detail) {
      if (!this.enabled) return;
      // 只播放已经由用户手势解锁的音频；不在加载阶段抢先创建 AudioContext
      if (!this.ctx || this.ctx.state !== 'running') return;

      switch (name) {
        case 'select':
          this._tone({ from: 560 + (detail || 0) * 28, to: 760 + (detail || 0) * 28, dur: 0.09, gain: 0.07, type: 'sine' });
          this._tone({ from: 1120, to: 1280, dur: 0.06, gain: 0.025, type: 'triangle' });
          break;
        case 'deselect':
          this._tone({ from: 480, to: 320, dur: 0.09, gain: 0.055, type: 'sine' });
          break;
        case 'op':
          this._tone({ from: 320, to: 250, dur: 0.075, gain: 0.085, type: 'triangle' });
          this._noise({ freq: 1900, freqTo: 900, dur: 0.045, gain: 0.04 });
          break;
        case 'deal':
          this._noise({ delay: (detail || 0) * 0.045, freq: 1700, freqTo: 650, dur: 0.075, gain: 0.055, q: 0.9 });
          this._tone({ delay: (detail || 0) * 0.045, from: 240, to: 170, dur: 0.07, gain: 0.028, type: 'sine' });
          break;
        case 'merge':
          this._noise({ freq: 600, freqTo: 2600, dur: 0.17, gain: 0.06, q: 0.8 });
          this._tone({ from: 260, to: 620, dur: 0.15, gain: 0.06, type: 'sine' });
          break;
        case 'pop':
          this._tone({ from: 520, to: 780, dur: 0.115, gain: 0.085, type: 'sine' });
          this._tone({ from: 1040, to: 1560, dur: 0.09, gain: 0.032, type: 'triangle' });
          this._noise({ freq: 3200, freqTo: 1600, dur: 0.05, gain: 0.035 });
          break;
        case 'win':
          this._tone({ from: 523.25, dur: 0.22, gain: 0.075, type: 'triangle', delay: 0.00 });
          this._tone({ from: 659.25, dur: 0.22, gain: 0.075, type: 'triangle', delay: 0.075 });
          this._tone({ from: 783.99, dur: 0.24, gain: 0.08, type: 'triangle', delay: 0.15 });
          this._tone({ from: 1046.5, dur: 0.42, gain: 0.09, type: 'sine', delay: 0.225 });
          this._tone({ from: 1568.0, dur: 0.35, gain: 0.03, type: 'sine', delay: 0.25 });
          break;
        case 'error':
          this._tone({ from: 220, to: 180, dur: 0.14, gain: 0.075, type: 'triangle' });
          this._tone({ from: 180, to: 138, dur: 0.2, gain: 0.07, type: 'triangle', delay: 0.1 });
          break;
        case 'undo':
          this._tone({ from: 500, to: 300, dur: 0.13, gain: 0.06, type: 'sine' });
          break;
        case 'skip':
          this._noise({ freq: 2400, freqTo: 500, dur: 0.22, gain: 0.055, q: 0.8 });
          this._tone({ from: 420, to: 220, dur: 0.2, gain: 0.045, type: 'sine' });
          break;
        case 'click':
          this._tone({ from: 640, to: 520, dur: 0.055, gain: 0.045, type: 'triangle' });
          break;
        case 'hint':
          this._tone({ from: 880, dur: 0.16, gain: 0.045, type: 'sine' });
          this._tone({ from: 1174.66, dur: 0.24, gain: 0.05, type: 'sine', delay: 0.09 });
          break;
        default:
          break;
      }
    }
  };

  root.SFX24 = SFX;
})(typeof window !== 'undefined' ? window : this);
