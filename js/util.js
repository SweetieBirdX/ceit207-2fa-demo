/* Shared helpers: event bus, escaping, storage, masking. Classic script (works from file://). */
(function () {
  'use strict';
  const TFA = (window.TFA = window.TFA || {});

  class Emitter {
    constructor() { this.map = {}; }
    on(evt, fn) {
      (this.map[evt] = this.map[evt] || []).push(fn);
      return () => this.off(evt, fn);
    }
    off(evt, fn) {
      if (this.map[evt]) this.map[evt] = this.map[evt].filter((f) => f !== fn);
    }
    emit(evt, data) {
      (this.map[evt] || []).slice().forEach((f) => f(data));
      if (evt !== '*') (this.map['*'] || []).slice().forEach((f) => f(evt, data));
    }
  }

  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  }

  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    },
    del(key) {
      try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    },
  };

  // Hide typed characters without type="password", so browsers don't offer to save fake passwords.
  const canMask = !!(window.CSS && CSS.supports && CSS.supports('-webkit-text-security', 'disc'));
  function maskInput(input) {
    if (!input) return;
    if (canMask) input.classList.add('masked');
    else input.type = 'password';
  }
  function setMasked(input, masked) {
    if (canMask) input.classList.toggle('masked', masked);
    else input.type = masked ? 'password' : 'text';
  }
  function isMasked(input) {
    return canMask ? input.classList.contains('masked') : input.type === 'password';
  }

  function timeNow() {
    return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }

  TFA.Emitter = Emitter;
  TFA.esc = esc;
  TFA.store = store;
  TFA.maskInput = maskInput;
  TFA.setMasked = setMasked;
  TFA.isMasked = isMasked;
  TFA.timeNow = timeNow;
})();
