/* Kurmaca "SınıfNet" sunucusu: hesap, oturumlar, SMS kodları. Hepsi tarayıcı belleğinde. */
(function () {
  'use strict';
  const TFA = window.TFA;

  // Seconds a code stays valid. The hacker's code lives longer so students have time to decide.
  const TTL = { phone: 60, setup: 60, hacker: 600 };

  class FakeServer {
    constructor(bus, opts) {
      opts = opts || {};
      this.bus = bus;
      this.user = {
        username: 'ogrenci',
        password: 'kedi123',
        name: 'Deniz',
        className: '7-B',
        avatar: '🦊',
        phone: '0555 *** ** 42',
      };
      this.twoFA = !!opts.twoFA;
      this.sessions = {}; // device -> true
      this.pending = {}; // key -> { code, expires, ttl }
      this.posts = [
        { author: 'Deniz', avatar: '🦊', text: 'Bugün fen dersinde volkan deneyi yaptık 🌋', time: '2 sa' },
        { author: 'Ege', avatar: '🐼', text: 'Matematik ödevi yarına mıydı? 😅', time: '3 sa' },
        { author: 'Deniz', avatar: '🦊', text: 'Basketbol maçını kazandık! 🏀🏆', time: '1 gün' },
      ];
    }

    _newCode() {
      return String(Math.floor(Math.random() * 900000) + 100000);
    }

    _send(key, reason) {
      const ttl = TTL[key] || 60;
      const code = this._newCode();
      this.pending[key] = { code, expires: Date.now() + ttl * 1000, ttl };
      this.bus.emit('codeSent', { device: key, reason, code, ttl });
    }

    _check(key, code) {
      const p = this.pending[key];
      if (!p) return { ok: false, error: 'Bu kod artık geçerli değil. Yeni kod iste.' };
      if (Date.now() > p.expires) {
        return { ok: false, expired: true, error: '⏰ Kodun süresi doldu. "Kodu tekrar gönder"e bas.' };
      }
      if (String(code) !== p.code) {
        this.bus.emit('codeFailed', { device: key });
        return { ok: false, error: 'Kod yanlış. Bildirimdeki kodu tekrar kontrol et.' };
      }
      delete this.pending[key];
      this.bus.emit('codeVerified', { device: key });
      return { ok: true };
    }

    login(device, username, password) {
      const u = String(username || '').trim().toLocaleLowerCase('tr');
      if (u !== this.user.username || password !== this.user.password) {
        this.bus.emit('loginFailed', { device });
        return { ok: false, error: 'Kullanıcı adı veya şifre yanlış.' };
      }
      if (!this.twoFA) {
        this.sessions[device] = true;
        this.bus.emit('login', { device, via: 'password' });
        return { ok: true };
      }
      this.bus.emit('passwordOk', { device });
      this._send(device, 'login');
      return { ok: true, needCode: true };
    }

    verify(device, code) {
      const r = this._check(device, code);
      if (r.ok) {
        this.sessions[device] = true;
        this.bus.emit('login', { device, via: 'code' });
      }
      return r;
    }

    resend(key) {
      this._send(key, key === 'setup' ? 'setup' : 'login');
    }

    startSetup() {
      this._send('setup', 'setup');
    }

    confirmSetup(code) {
      const r = this._check('setup', code);
      if (r.ok) {
        this.twoFA = true;
        this.bus.emit('twoFAEnabled', {});
      }
      return r;
    }

    disable2FA() {
      this.twoFA = false;
      this.bus.emit('twoFADisabled', {});
    }

    forceLogin(device) {
      this.sessions[device] = true;
      this.bus.emit('login', { device, via: 'force' });
    }

    logout(device) {
      delete this.pending[device];
      if (!this.sessions[device]) return;
      delete this.sessions[device];
      this.bus.emit('logout', { device });
    }

    addPost(device, text) {
      const post = {
        author: this.user.name,
        avatar: this.user.avatar,
        text,
        time: 'şimdi',
        byHacker: device === 'hacker',
      };
      this.posts.unshift(post);
      this.bus.emit('post', { device, post });
    }
  }

  TFA.FakeServer = FakeServer;
})();
