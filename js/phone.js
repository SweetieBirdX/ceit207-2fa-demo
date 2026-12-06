/* Demo phone: home screen, ClassNet app, Messages and notifications from the top. */
(function () {
  'use strict';
  const TFA = window.TFA;
  const esc = TFA.esc;

  const SN_SENDER = 'ClassNet';
  const MAX_NOTIFS = 2;

  function withCode(text, code, cls) {
    const safe = esc(text);
    if (!code) return safe;
    return safe.split(code).join(`<span class="${cls}">${code}</span>`);
  }

  class Phone {
    /**
     * @param {HTMLElement} container
     * @param {{server: FakeServer, bus: Emitter, allow2FA?: boolean}} opts
     */
    constructor(container, opts) {
      this.server = opts.server;
      this.bus = opts.bus;
      this.allow2FA = opts.allow2FA !== false;
      this.state = { app: 'home', sn: 'login', snError: '', snInfo: '', thread: null, lastUser: '' };
      this.messages = [];
      this.notifs = [];
      this.seq = 0;
      this.intervals = [];
      this.countdown = null;

      this.root = document.createElement('div');
      this.root.className = 'phone';
      this.root.innerHTML = `
        <div class="phone-frame">
          <div class="phone-screen on-home">
            <div class="ph-status"><span class="ph-time"></span><span class="ph-island"></span><span class="ph-icons">📶 🔋</span></div>
            <div class="ph-notifs" aria-live="polite"></div>
            <div class="ph-view"></div>
            <button class="ph-homebar" data-action="home" aria-label="Go to home screen" title="Go to home screen"></button>
            <div class="ph-toast" role="status"></div>
          </div>
        </div>`;
      container.appendChild(this.root);
      this.screenEl = this.root.querySelector('.phone-screen');
      this.viewEl = this.root.querySelector('.ph-view');
      this.notifEl = this.root.querySelector('.ph-notifs');
      this.timeEl = this.root.querySelector('.ph-time');
      this.toastEl = this.root.querySelector('.ph-toast');

      this._bindDom();
      this._tickClock();
      this.intervals.push(setInterval(() => this._tickClock(), 15000));

      this.offs = [
        this.bus.on('codeSent', (d) => this._onCodeSent(d)),
        this.bus.on('codeVerified', (d) => this._removeNotifsByKey(d.device)),
        this.bus.on('post', () => {
          if (this.state.app === 'sinifnet' && this.state.sn === 'feed') this.render();
        }),
        this.bus.on('login', (d) => {
          if (d.device !== 'hacker') return;
          this.notify({
            icon: '🎒',
            color: '#c7d2fe',
            app: 'ClassNet',
            title: '⚠️ New login!',
            body: 'Someone logged in to your account from an unknown Windows computer. Was this you?',
            sticky: true,
            alert: true,
            key: 'hacker-login',
          });
          if (this.state.app === 'sinifnet') this.render();
        }),
      ];

      this.render();
    }

    /* ---------- public API ---------- */

    destroy() {
      this.intervals.forEach(clearInterval);
      clearInterval(this.countdown);
      clearTimeout(this.toastTimer);
      this.offs.forEach((off) => off());
      this.root.remove();
    }

    goHome() {
      this.state.app = 'home';
      this.render();
      this.bus.emit('appOpened', { app: 'home' });
    }

    openApp(app) {
      this.state.app = app;
      if (app === 'messages') this.state.thread = null;
      this.render();
      this.bus.emit('appOpened', { app });
    }

    openThread(from) {
      this.state.app = 'messages';
      this.state.thread = from;
      this.render();
      this.bus.emit('appOpened', { app: 'messages' });
      this.bus.emit('threadOpened', { from });
    }

    /** Skip straight into a logged-in ClassNet feed (used by the side-by-side view). */
    autoLogin() {
      this.server.sessions.phone = true;
      this.state.app = 'sinifnet';
      this.state.sn = 'feed';
      this.render();
    }

    /** Incoming SMS: stored in Messages and shown as a notification. */
    receiveSms(msg) {
      const m = Object.assign({ id: ++this.seq, time: TFA.timeNow(), read: false }, msg);
      m.thread = m.from;
      this.messages.push(m);
      const viewing = this.state.app === 'messages' && this.state.thread === m.thread;
      if (viewing) m.read = true;
      this.notify({
        icon: '💬',
        color: '#bbf7d0',
        app: 'Messages',
        title: m.from,
        body: m.text,
        code: m.code,
        sticky: m.sticky !== false,
        alert: !!m.alert,
        key: m.key,
        thread: m.thread,
        guide: m.guide,
      });
      if (viewing || this.state.app === 'home' || (this.state.app === 'messages' && !this.state.thread)) this.render();
      return m;
    }

    notify(n) {
      n.id = ++this.seq;
      if (n.key) this.notifs = this.notifs.filter((x) => x.key !== n.key);
      this.notifs.unshift(n);
      this.notifs = this.notifs.slice(0, MAX_NOTIFS);
      this._renderNotifs();
      if (!n.sticky) setTimeout(() => this._removeNotif(n.id), 6000);
    }

    toast(text) {
      this.toastEl.textContent = text;
      this.toastEl.classList.add('show');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 2200);
    }

    /** Remove the phishing conversation (used when the student retries that step). */
    resetPhish() {
      const phishThreads = new Set(this.messages.filter((m) => m.phish).map((m) => m.thread));
      this.messages = this.messages.filter((m) => !phishThreads.has(m.thread));
      this.notifs = this.notifs.filter((n) => !phishThreads.has(n.thread));
      if (phishThreads.has(this.state.thread)) this.state.thread = null;
      this._renderNotifs();
      this.render();
    }

    lastCodeFor(key) {
      for (let i = this.messages.length - 1; i >= 0; i--) {
        if (this.messages[i].key === key && this.messages[i].code) return this.messages[i].code;
      }
      return '';
    }

    /* ---------- events ---------- */

    _onCodeSent(d) {
      const mins = Math.round(d.ttl / 60);
      if (d.device === 'phone' || d.device === 'setup') {
        this.receiveSms({
          from: SN_SENDER,
          avatar: '🎒',
          text: `Your ClassNet code is ${d.code}. Never share this code with anyone! It works for ${mins} ${mins === 1 ? 'minute' : 'minutes'}.`,
          code: d.code,
          key: d.device,
          guide: 'notif-code',
        });
      } else if (d.device === 'hacker') {
        this.receiveSms({
          from: SN_SENDER,
          avatar: '🎒',
          text: `ClassNet: Someone is trying to log in to your account! Code: ${d.code}. If this is not you, DON'T share this code with ANYONE.`,
          code: d.code,
          key: 'hacker',
          alert: true,
          guide: 'notif-alert',
        });
      }
    }

    _bindDom() {
      this.root.addEventListener('click', (e) => {
        const t = e.target.closest('[data-action]');
        if (!t || !this.root.contains(t)) return;
        this._action(t.dataset.action, t, e);
      });

      this.root.addEventListener('keydown', (e) => {
        if (e.target.classList.contains('ph-notif') && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          this._action('notif-open', e.target, e);
          return;
        }
        if (e.target.classList.contains('code-box') && e.key === 'Backspace' && !e.target.value) {
          const prev = e.target.previousElementSibling;
          if (prev) { prev.value = ''; prev.focus(); e.preventDefault(); }
        }
      });

      this.root.addEventListener('input', (e) => {
        const box = e.target;
        if (!box.classList.contains('code-box')) return;
        const digits = box.value.replace(/\D/g, '');
        const boxes = Array.from(box.parentElement.querySelectorAll('.code-box'));
        if (digits.length > 1) {
          let i = boxes.indexOf(box);
          for (const d of digits) { if (i >= boxes.length) break; boxes[i++].value = d; }
          boxes[Math.min(i, boxes.length - 1)].focus();
          return;
        }
        box.value = digits;
        if (digits && box.nextElementSibling) box.nextElementSibling.focus();
      });

      this.root.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = e.target;
        if (f.dataset.form === 'login') this._login(f);
        else if (f.dataset.form === 'code') this._verify();
      });
    }

    _action(a, t, e) {
      const srv = this.server;
      switch (a) {
        case 'home': this.goHome(); break;
        case 'open-app': this.openApp(t.dataset.app); break;
        case 'fake-app': this.toast('This app does not work in the demo 🙂'); break;
        case 'notif-close':
          e.stopPropagation();
          this._removeNotif(Number(t.dataset.id));
          break;
        case 'notif-open': {
          const n = this.notifs.find((x) => x.id === Number(t.dataset.id));
          if (!n) break;
          if (n.thread) this.openThread(n.thread);
          else this.openApp('sinifnet');
          break;
        }
        case 'toggle-pw': {
          const input = t.parentElement.querySelector('input');
          TFA.setMasked(input, !TFA.isMasked(input));
          break;
        }
        case 'resend': {
          const key = this.state.sn === 'setup-code' ? 'setup' : 'phone';
          srv.resend(key);
          this.state.snError = '';
          this.state.snInfo = '📩 We sent a new code. The old code does not work any more.';
          this.render();
          break;
        }
        case 'cancel-code':
          this._goSn(this.state.sn === 'setup-code' ? 'settings' : 'login');
          break;
        case 'sn-settings': this._goSn('settings'); break;
        case 'sn-back': this._goSn('feed'); break;
        case 'sn-to-settings': this._goSn('settings'); break;
        case 'toggle-2fa':
          if (!this.allow2FA) { this.toast('2FA stays off in this tab'); break; }
          if (srv.twoFA) {
            srv.disable2FA();
            this.render();
            this.toast('2FA is off now. Your account is less safe!');
          } else {
            this._goSn('setup-phone');
          }
          break;
        case 'setup-send':
          srv.startSetup();
          this._goSn('setup-code');
          break;
        case 'logout':
          srv.logout('phone');
          this._goSn('login');
          break;
        case 'msg-back':
          this.state.thread = null;
          this.render();
          break;
        case 'open-thread': this.openThread(t.dataset.from); break;
        case 'choice': this._choice(Number(t.dataset.msg), t.dataset.choice); break;
        default: break;
      }
    }

    _goSn(screen) {
      this.state.sn = screen;
      this.state.snError = '';
      this.state.snInfo = '';
      this.render();
      this.bus.emit('screen', { screen: this.state.sn });
    }

    _login(form) {
      const u = form.elements.u.value;
      const p = form.elements.p.value;
      this.state.lastUser = u;
      if (!u || !p) {
        this.state.snError = 'Type your username and password.';
        this.render();
        return;
      }
      const r = this.server.login('phone', u, p);
      if (!r.ok) {
        this.state.snError = r.error;
        this.render();
        return;
      }
      this._goSn(r.needCode ? 'code' : 'feed');
    }

    _verify() {
      const boxes = Array.from(this.viewEl.querySelectorAll('.code-box'));
      const code = boxes.map((b) => b.value).join('');
      if (code.length < 6) {
        this.state.snError = 'Type all 6 numbers of the code.';
        this.state.snInfo = '';
        this.render();
        return;
      }
      const setup = this.state.sn === 'setup-code';
      const r = setup ? this.server.confirmSetup(code) : this.server.verify('phone', code);
      if (r.ok) {
        this._goSn(setup ? 'setup-done' : 'feed');
      } else {
        this.state.snError = r.error;
        this.state.snInfo = '';
        this.render();
      }
    }

    _choice(id, choice) {
      const m = this.messages.find((x) => x.id === id);
      if (!m || m.answered) return;
      m.answered = choice;
      const share = choice === 'share';
      const code = this.lastCodeFor('hacker');
      if (share) {
        this.messages.push({ id: ++this.seq, from: m.from, thread: m.thread, out: true, read: true, text: code ? `Code: ${code}` : 'I got a code but I can\'t see it', code, time: TFA.timeNow() });
      } else {
        this.messages.push({ id: ++this.seq, from: m.from, thread: m.thread, sys: true, read: true, text: '🚫 You blocked this number. You didn\'t share the code 👍', time: TFA.timeNow() });
      }
      this.notifs = this.notifs.filter((n) => n.thread !== m.thread);
      this._renderNotifs();
      this.render();
      this.bus.emit('phishChoice', { share, code });
    }

    _removeNotif(id) {
      this.notifs = this.notifs.filter((n) => n.id !== id);
      this._renderNotifs();
    }

    _removeNotifsByKey(key) {
      const before = this.notifs.length;
      this.notifs = this.notifs.filter((n) => n.key !== key);
      if (this.notifs.length !== before) this._renderNotifs();
    }

    _tickClock() {
      this.timeEl.textContent = TFA.timeNow();
      const big = this.viewEl.querySelector('.ph-home-clock');
      if (big) big.textContent = TFA.timeNow();
    }

    /* ---------- rendering ---------- */

    _renderNotifs() {
      this.notifEl.innerHTML = this.notifs.map((n) => `
        <div class="ph-notif${n.alert ? ' alert' : ''}${n.seen ? ' seen' : ''}" data-action="notif-open" data-id="${n.id}" role="button" tabindex="0"${n.guide ? ` data-guide="${n.guide}"` : ''}>
          <div class="ph-notif-head"><span class="ph-notif-icon" style="background:${n.color || '#e2e8f0'}">${n.icon}</span>${esc(n.app)}<span class="ph-notif-when">now${n.sticky ? ' · 📌' : ''}</span></div>
          <div class="ph-notif-title">${esc(n.title)}</div>
          <div class="ph-notif-body">${withCode(n.body, n.code, 'ph-notif-code')}</div>
          <button class="ph-notif-close" data-action="notif-close" data-id="${n.id}" aria-label="Close notification" title="Close">✕</button>
        </div>`).join('');
      this.notifs.forEach((n) => { n.seen = true; });
      this.bus.emit('render', {});
    }

    render() {
      clearInterval(this.countdown);
      const s = this.state;
      this.screenEl.classList.toggle('on-home', s.app === 'home');
      let html;
      if (s.app === 'sinifnet') html = this._sn();
      else if (s.app === 'messages') html = this._messages();
      else html = this._home();
      this.viewEl.innerHTML = html;
      this.viewEl.scrollTop = 0;

      this.viewEl.querySelectorAll('input[name="p"]').forEach(TFA.maskInput);
      if (s.app === 'sinifnet' && (s.sn === 'code' || s.sn === 'setup-code')) {
        this._startCountdown(s.sn === 'setup-code' ? 'setup' : 'phone');
        const first = this.viewEl.querySelector('.code-box');
        if (first) first.focus({ preventScroll: true });
      }
      if (s.app === 'messages' && s.thread) this.viewEl.scrollTop = this.viewEl.scrollHeight;
      this.bus.emit('render', {});
    }

    _startCountdown(key) {
      const el = this.viewEl.querySelector('.ph-countdown');
      if (!el) return;
      const update = () => {
        const p = this.server.pending[key];
        if (!p) { el.textContent = ''; return; }
        const left = Math.max(0, Math.ceil((p.expires - Date.now()) / 1000));
        if (left > 0) {
          const mm = Math.floor(left / 60);
          const ss = String(left % 60).padStart(2, '0');
          el.textContent = `⏳ This code stops working in ${mm}:${ss}`;
          el.classList.remove('expired');
        } else {
          el.textContent = '⏰ This code is too old. Ask for a new code.';
          el.classList.add('expired');
        }
      };
      update();
      this.countdown = setInterval(update, 1000);
    }

    _home() {
      const unread = this.messages.filter((m) => !m.read && !m.out && !m.sys).length;
      const date = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
      const fake = (icon, name) => `<button class="ph-app fake" data-action="fake-app"><span class="ph-app-icon">${icon}</span>${name}</button>`;
      return `
        <div class="ph-home">
          <div class="ph-home-clock">${TFA.timeNow()}</div>
          <div class="ph-home-date">${esc(date)}</div>
          <div class="ph-apps">
            <button class="ph-app" data-action="open-app" data-app="sinifnet" data-guide="icon-sinifnet"><span class="ph-app-icon sn-icon">🎒</span>ClassNet</button>
            <button class="ph-app" data-action="open-app" data-app="messages" data-guide="icon-messages"><span class="ph-app-icon msg-icon">💬${unread ? `<span class="ph-badge">${unread}</span>` : ''}</span>Messages</button>
            ${fake('📷', 'Camera')}${fake('🎵', 'Music')}${fake('🗓️', 'Calendar')}${fake('🌤️', 'Weather')}${fake('🧮', 'Calculator')}${fake('🎮', 'Games')}
          </div>
        </div>`;
    }

    _msgBox() {
      const s = this.state;
      if (s.snError) return `<div class="ph-error" role="alert">${esc(s.snError)}</div>`;
      if (s.snInfo) return `<div class="ph-info">${esc(s.snInfo)}</div>`;
      return '';
    }

    _sn() {
      const s = this.state;
      const logged = !!this.server.sessions.phone;
      const needsLogin = ['feed', 'settings', 'setup-phone', 'setup-code', 'setup-done'];
      if (logged && (s.sn === 'login' || s.sn === 'code')) s.sn = 'feed';
      if (!logged && needsLogin.includes(s.sn)) s.sn = 'login';
      switch (s.sn) {
        case 'code': return this._snCode(false);
        case 'feed': return this._snFeed();
        case 'settings': return this._snSettings();
        case 'setup-phone': return this._snSetupPhone();
        case 'setup-code': return this._snCode(true);
        case 'setup-done': return this._snSetupDone();
        default: return this._snLogin();
      }
    }

    _snLogin() {
      return `
        <div class="sn">
          <div class="sn-logo"><div class="sn-logo-icon">🎒</div><b>ClassNet</b><small>Your school's social network</small></div>
          <form data-form="login" autocomplete="off" novalidate>
            <label>Username
              <input name="u" value="${esc(this.state.lastUser)}" autocomplete="off" autocapitalize="off" spellcheck="false" data-guide="login-user">
            </label>
            <label>Password
              <span class="pw-wrap"><input name="p" autocomplete="off" autocapitalize="off" spellcheck="false" data-guide="login-pass"><button type="button" class="pw-eye" data-action="toggle-pw" aria-label="Show or hide password">👁️</button></span>
            </label>
            ${this._msgBox()}
            <button type="submit" class="ph-btn" data-guide="login-btn">Log in</button>
          </form>
          <p class="sn-demo">Demo account: <b>student</b> · <b>kitty123</b></p>
        </div>`;
    }

    _snCode(setup) {
      const boxes = Array.from({ length: 6 }, (_, i) =>
        `<input class="code-box" inputmode="numeric" autocomplete="off" aria-label="Number ${i + 1}">`).join('');
      return `
        <div class="sn">
          ${setup ? '<div class="sn-bar"><button class="sn-icon-btn" data-action="cancel-code">‹ Back</button><b>2FA setup</b><span class="sn-bar-sp"></span></div>' : ''}
          <div class="sn-head-icon">📩</div>
          <h3>Enter the code</h3>
          <p class="lead">We sent a 6-digit code to <b>${esc(this.server.user.phone)}</b>. Look at the notification at the top!</p>
          <form data-form="code" autocomplete="off">
            <div class="code-boxes" data-guide="code-boxes">${boxes}</div>
            ${this._msgBox()}
            <button type="submit" class="ph-btn" data-guide="verify-btn">Check code</button>
          </form>
          <p class="ph-countdown"></p>
          <button class="ph-link" data-action="resend">🔁 Send code again</button>
          ${setup ? '' : '<button class="ph-link muted" data-action="cancel-code">Cancel</button>'}
        </div>`;
    }

    _snFeed() {
      const srv = this.server;
      const u = srv.user;
      const posts = srv.posts.map((p) => `
        <article class="post${p.byHacker ? ' post-hacker' : ''}">
          <div class="post-head"><span class="sn-avatar sm">${p.avatar}</span><b>${esc(p.author)}</b><small>${esc(p.time)}</small></div>
          <p>${esc(p.text)}</p>
          ${p.byHacker ? '<div class="post-warn">⚠️ You didn\'t write this! The hacker posted it as you.</div>' : ''}
        </article>`).join('');
      return `
        <div class="sn">
          <div class="sn-bar"><b class="sn-bar-title">🎒 ClassNet</b><button class="sn-icon-btn" data-action="sn-settings" data-guide="settings-btn" aria-label="Settings" title="Settings">⚙️ Settings</button></div>
          <div class="sn-profile">
            <span class="sn-avatar">${u.avatar}</span>
            <div><b>${esc(u.name)}</b><small>${esc(u.className)} · @${esc(u.username)}</small></div>
            ${srv.twoFA ? '<span class="badge good">🛡️ 2FA on</span>' : '<span class="badge bad">⚠️ 2FA off</span>'}
          </div>
          ${posts}
        </div>`;
    }

    _snSettings() {
      const srv = this.server;
      const on = srv.twoFA;
      return `
        <div class="sn">
          <div class="sn-bar"><button class="sn-icon-btn" data-action="sn-back">‹ Back</button><b>Settings</b><span class="sn-bar-sp"></span></div>
          <div class="set-group">
            <div class="set-title">Security</div>
            <div class="set-row">
              <div><b>Two-step verification (2FA)</b><small>${on ? 'On: a code comes to your phone when you log in' : 'Off: only the password is needed'}</small></div>
              <button class="switch${on ? ' on' : ''}" role="switch" aria-checked="${on}" aria-label="Two-step verification" data-action="toggle-2fa" data-guide="toggle-2fa"${this.allow2FA ? '' : ' disabled'}></button>
            </div>
            ${this.allow2FA ? '' : '<div class="set-note">🔒 2FA stays off in this tab. To try it, go to the <b>2FA On</b> tab.</div>'}
            <div class="set-row"><div><b>Password</b><small>••••••• · changed 3 months ago</small></div></div>
            <div class="set-row"><div><b>Phone number</b><small>${esc(srv.user.phone)}</small></div></div>
          </div>
          <button class="ph-btn outline-bad" data-action="logout" data-guide="logout-btn">Log out</button>
        </div>`;
    }

    _snSetupPhone() {
      return `
        <div class="sn">
          <div class="sn-bar"><button class="sn-icon-btn" data-action="sn-to-settings">‹ Back</button><b>2FA setup</b><span class="sn-bar-sp"></span></div>
          <div class="sn-head-icon">🔐</div>
          <h3>Turn on two-step verification</h3>
          <p class="lead">When you log in, we will ask for your password and then for a code from your phone. Your account stays safe, even if someone steals your password.</p>
          <label>Codes will come to this number<input value="${esc(this.server.user.phone)}" disabled></label>
          <button class="ph-btn" data-action="setup-send" data-guide="setup-send">📩 Send code</button>
        </div>`;
    }

    _snSetupDone() {
      return `
        <div class="sn sn-center">
          <div class="sn-head-icon big">✅</div>
          <h3>2FA is on!</h3>
          <p class="lead">Now, even if someone knows your password, they can't get in without the code on your phone.</p>
          <button class="ph-btn green" data-action="sn-to-settings" data-guide="setup-done-btn">OK</button>
        </div>`;
    }

    _messages() {
      const s = this.state;
      if (!s.thread) {
        const threads = [];
        for (let i = this.messages.length - 1; i >= 0; i--) {
          const m = this.messages[i];
          if (!threads.find((t) => t.thread === m.thread)) threads.push(m);
        }
        const items = threads.map((last) => {
          const first = this.messages.find((m) => m.thread === last.thread);
          const unread = this.messages.some((m) => m.thread === last.thread && !m.read);
          return `
            <button class="msg-item" data-action="open-thread" data-from="${esc(last.thread)}"${first.phish ? ' data-guide="thread-phish"' : ''}>
              <span class="msg-avatar">${first.avatar || '👤'}</span>
              <span class="msg-item-main"><b>${esc(last.thread)}</b><span class="msg-preview">${esc(last.text)}</span></span>
              ${unread ? '<span class="msg-dot" aria-label="unread"></span>' : ''}
            </button>`;
        }).join('');
        return `
          <div class="msg">
            <div class="msg-bar"><button class="sn-icon-btn" data-action="home" data-guide="msg-home">‹ Home</button><span class="sn-bar-sp"></span></div>
            <div class="msg-title">Messages</div>
            ${items || '<div class="msg-empty">No messages yet 📭</div>'}
          </div>`;
      }

      const list = this.messages.filter((m) => m.thread === s.thread);
      list.forEach((m) => { m.read = true; });
      const first = list[0] || {};
      const bubbles = list.map((m) => {
        if (m.sys) return `<div class="msg-sys">${esc(m.text)}</div>`;
        let html = `<div class="msg-time">${esc(m.time)}</div><div class="bubble ${m.out ? 'out' : 'in'}">${withCode(m.text, m.code, 'code')}</div>`;
        if (m.choices && !m.answered) {
          html += `<div class="msg-choices"><div class="msg-choices-label">What will you do?</div>${m.choices.map((c) =>
            `<button class="ph-btn ${c.cls || ''}" data-action="choice" data-msg="${m.id}" data-choice="${c.id}">${esc(c.label)}</button>`).join('')}</div>`;
        }
        return html;
      }).join('');
      return `
        <div class="msg">
          <div class="msg-bar"><button class="sn-icon-btn" data-action="msg-back" aria-label="Back">‹</button><span class="msg-who"><span class="msg-avatar sm">${first.avatar || '👤'}</span><b>${esc(s.thread)}</b></span><span class="sn-bar-sp"></span></div>
          <div class="msg-thread">
            ${first.unknown ? '<div class="msg-unknown">⚠️ This number is not in your contacts. Real ClassNet messages come from "ClassNet".</div>' : ''}
            ${bubbles}
          </div>
        </div>`;
    }
  }

  TFA.Phone = Phone;
})();
