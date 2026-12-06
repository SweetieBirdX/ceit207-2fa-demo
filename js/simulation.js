/* 2FA simulation: task guide, hacker panel, tabs and side-by-side view. */
(function () {
  'use strict';
  const TFA = window.TFA;
  const esc = TFA.esc;

  /* =====================================================================
   * Hacker panel
   * ===================================================================== */
  class HackerPanel {
    constructor(container, opts) {
      this.container = container;
      this.server = opts.server;
      this.bus = opts.bus;
      this.phone = opts.phone;
      this.auto = !!opts.auto;
      this.canAct = opts.canAct || (() => true);
      this.state = 'idle';
      this.tries = [];
      this.typed = { u: '', p: '' };
      this.dead = false;
      this.timers = new Set();

      container.innerHTML = `
        <div class="hacker${this.auto ? ' compact' : ''}">
          <div class="hk-head"><span class="hk-dots"><i></i><i></i><i></i></span><b>🕵️ The hacker's computer</b><small>not real</small></div>
          <div class="hk-body"></div>
          <div class="hk-log" aria-live="polite"></div>
        </div>`;
      this.body = container.querySelector('.hk-body');
      this.logEl = container.querySelector('.hk-log');

      this._onClick = (e) => {
        const b = e.target.closest('[data-hk]');
        if (!b || b.disabled) return;
        const a = b.dataset.hk;
        if (a === 'leak') this.leak();
        else if (a === 'login') this.login();
        else if (a === 'post') this.post();
        else if (a === 'phish') this.phish();
        else if (a === 'retry') this.retry();
      };
      container.addEventListener('click', this._onClick);

      this.offs = [
        this.bus.on('phishChoice', (d) => this._onPhishChoice(d)),
        this.bus.on('guideStep', () => this.render()),
      ];
      this.logLine('$ target: @student (Deniz)', 'dim');
      this.render();
    }

    destroy() {
      this.dead = true;
      this.timers.forEach(clearTimeout);
      this.offs.forEach((off) => off());
      this.container.removeEventListener('click', this._onClick);
    }

    sleep(ms) {
      return new Promise((resolve) => {
        const id = setTimeout(() => { this.timers.delete(id); resolve(); }, ms);
        this.timers.add(id);
      });
    }

    logLine(text, cls) {
      const div = document.createElement('div');
      if (cls) div.className = cls;
      div.textContent = text;
      this.logEl.appendChild(div);
      this.logEl.scrollTop = this.logEl.scrollHeight;
    }

    /* ----- actions ----- */

    leak() {
      if (this.state !== 'idle') return;
      this.state = 'leaked';
      this.logLine('> news: "ClassNet passwords leaked"', 'dim');
      this.logLine('> searching the list: student ... FOUND ✔', 'ok');
      this.render();
      this.bus.emit('leak', {});
    }

    async login() {
      if (this.state !== 'leaked') return;
      this.state = 'typing';
      this.typed = { u: '', p: '' };
      this.render();
      const fields = [['u', 'student'], ['p', 'kitty123']];
      for (const [f, value] of fields) {
        for (const ch of value) {
          await this.sleep(this.auto ? 70 : 110);
          if (this.dead) return;
          this.typed[f] += ch;
          const el = this.body.querySelector(`[data-f="${f}"]`);
          if (el) el.textContent = this.typed[f];
        }
      }
      await this.sleep(500);
      if (this.dead) return;
      this.logLine('> classnet.com/login → student / kitty123');
      const r = this.server.login('hacker', 'student', 'kitty123');
      if (!r.needCode) {
        this.state = 'in';
        this.logLine('> LOGGED IN 😈 the password was enough', 'ok');
        this.render();
        return;
      }
      this.state = 'code';
      this.tries = [];
      this.logLine('> password correct ✔', 'ok');
      this.logLine('> ⛔ it asks for a code!', 'err');
      this.render();
      await this._guess();
    }

    async _guess() {
      for (let g of ['000000', '123456', '111111']) {
        await this.sleep(this.auto ? 750 : 1000);
        if (this.dead) return;
        const p = this.server.pending.hacker;
        if (p && p.code === g) g = '999999';
        this.server.verify('hacker', g);
        this.tries.push(g);
        this.logLine(`> trying code: ${g} ✖ wrong`, 'err');
        this.render();
      }
      await this.sleep(700);
      if (this.dead) return;
      this.logLine("> the code is on Deniz's phone. no login ✖", 'err');
      this.state = this.auto ? 'blocked' : 'stuck';
      this.render();
      this.bus.emit('hackerStuck', {});
    }

    post() {
      if (this.state !== 'in') return;
      this.server.addPost('hacker', 'No school tomorrow!!! Nobody come 🎉🎉🎉');
      this.state = 'posted';
      this.logLine('> posted as Deniz 😈', 'ok');
      this.render();
    }

    phish() {
      if (this.state !== 'stuck') return;
      this.phone.receiveSms({
        from: '0543 ••• 13 37',
        avatar: '❓',
        unknown: true,
        phish: true,
        guide: 'notif-phish',
        text: 'Hi! I\'m Ali from the ClassNet Support team 👋 There is a problem with your account. It will CLOSE in 10 minutes 😟 To stop this, send me the 6-digit code from your phone now.',
        choices: [
          { id: 'share', label: '📤 Send the code', cls: 'red' },
          { id: 'refuse', label: '🚫 Don\'t send it, block the number', cls: 'green' },
        ],
      });
      this.state = 'waiting';
      this.logLine('> fake "ClassNet Support" message sent...', 'dim');
      this.render();
      this.bus.emit('phishSent', {});
    }

    async _onPhishChoice(d) {
      if (this.state !== 'waiting') return;
      if (!d.share) {
        this.state = 'blocked';
        this.logLine('> number blocked. no code ✖', 'err');
        this.render();
        this.bus.emit('phishResult', { shared: false });
        return;
      }
      this.state = 'entering';
      this.logLine(`> got the code: ${d.code}`, 'ok');
      this.render();
      await this.sleep(900);
      if (this.dead) return;
      const r = this.server.verify('hacker', d.code);
      if (!r.ok) this.server.forceLogin('hacker');
      this.state = 'won';
      this.logLine('> LOGGED IN 😈 Deniz gave the code!', 'ok');
      this.render();
      this.bus.emit('phishResult', { shared: true });
    }

    retry() {
      if (this.state !== 'won') return;
      this.server.logout('hacker');
      this.phone.resetPhish();
      this.logLine('> trying again...', 'dim');
      this.state = 'stuck';
      this.tries = [];
      this.server.login('hacker', 'student', 'kitty123');
      this.render();
      this.bus.emit('phishRetry', {});
    }

    /** Fully automatic run for the side-by-side view. Resolves to 'won' or 'blocked'. */
    async attack() {
      this.leak();
      await this.sleep(1300);
      if (this.dead) return null;
      await this.login();
      if (this.dead) return null;
      if (this.state === 'in') {
        await this.sleep(1100);
        if (this.dead) return null;
        this.post();
        return 'won';
      }
      return 'blocked';
    }

    /* ----- rendering ----- */

    btn(action, label, guide, cls) {
      if (this.auto) return '';
      const ok = this.canAct(action);
      return `<button class="btn ${cls || 'btn-hk'}" data-hk="${action}" data-guide="${guide}"${ok ? '' : ' disabled'}>${label}</button>` +
        (ok ? '' : '<p class="hk-wait">⏳ First, finish the task on the left.</p>');
    }

    say(html) {
      return `<div class="hk-char"><span class="hk-avatar" aria-hidden="true">🕵️</span><div class="hk-say">${html}</div></div>`;
    }

    browser(inner) {
      return `<div class="hk-browser"><div class="hk-url">🔒 classnet.com/login</div><div class="hk-form">${inner}</div></div>`;
    }

    _fields() {
      return `
        <div class="hk-field"><span class="hk-lbl">Username</span><span data-f="u">${esc(this.typed.u)}</span></div>
        <div class="hk-field"><span class="hk-lbl">Password</span><span data-f="p">${esc(this.typed.p)}</span></div>
        <div class="hk-fake-btn">Log in</div>`;
    }

    _codeBox() {
      return this.browser(`<div class="hk-2fa">🔐 <b>Code needed</b><small>Enter the 6-digit code we sent to the phone</small><div class="hk-tries">${this.tries.map((t) => `<span>${t} ✖</span>`).join('')}</div></div>`);
    }

    render() {
      if (this.dead) return;
      let h = '';
      const inside = this.browser('<div class="hk-in">✅ Welcome, <b>Deniz</b> 🦊</div>');
      switch (this.state) {
        case 'idle':
          h = this.say("I want to get into Deniz's account, but I don't know the password... Maybe it will leak somewhere 🤔") +
            this.btn('leak', '📰 Start the password leak', 'leak-btn');
          break;
        case 'leaked':
          h = `<div class="hk-news"><small>Breaking news · not real</small><b>ClassNet's password list is on the internet! 🚨</b></div>
            <div class="hk-leak" aria-label="Leaked password list">
              <div>ayse.07 : 123456</div><div>mert_k : qwerty</div>
              <div class="me">student : kitty123 ◀</div>
              <div>zeynep : zeynep2012</div><div class="dim">... and 4,218 more people</div>
            </div>` +
            this.say("Found it! Deniz's password is <b>kitty123</b> 😈") +
            this.btn('login', '▶ Let the hacker log in', 'hacker-login-btn');
          break;
        case 'typing':
          h = this.browser(this._fields()) + this.say('I\'m typing the stolen password... ⌨️');
          break;
        case 'in':
          h = inside + this.say('I\'m in! The password was enough 😈 Now I\'ll post something as Deniz...') +
            this.btn('post', '📝 Post as Deniz', 'hacker-post-btn');
          break;
        case 'posted':
          h = inside + `<div class="hk-result won">❌ The hacker got into the account!<small>The hacker posted as you. They can read your messages, change your password and lock you out.</small></div>`;
          break;
        case 'code':
          h = this._codeBox() + this.say('What? It wants a code too? Let me try to guess it... 🤨');
          break;
        case 'stuck':
          h = this._codeBox() +
            this.say("The code went to Deniz's phone, not to me! 😤 But I have an idea: I'll send a <b>fake message</b> and ask for the code...") +
            this.btn('phish', "😈 Start the hacker's trick", 'phish-btn');
          break;
        case 'waiting':
          h = this._codeBox() + this.say('⏳ Will Deniz send me the code...?') +
            "<p class=\"hk-hint\">👉 Look at <b>Messages</b> on Deniz's phone.</p>";
          break;
        case 'entering':
          h = this._codeBox() + this.say('I got the code! Logging in now... 😈');
          break;
        case 'won':
          h = inside + `<div class="hk-result won">❌ The hacker got into the account!<small>If you share the code, 2FA can't protect you. Real companies never ask for your code.</small></div>` +
            this.btn('retry', '↩ Try this step again', 'retry-btn', 'btn-hk-light');
          break;
        case 'blocked':
          h = this._codeBox() + `<div class="hk-result blocked">✅ Login blocked!<small>The hacker knew your password but couldn't get in without the code.</small></div>` +
            this.say('Oh no! 2FA stopped me 😩');
          break;
        default:
          break;
      }
      this.body.innerHTML = h;
      this.bus.emit('render', {});
    }
  }

  /* =====================================================================
   * Guide (step list)
   * ===================================================================== */
  class Guide {
    constructor(container, opts) {
      this.el = container;
      this.bus = opts.bus;
      this.steps = opts.steps;
      this.root = opts.root;
      this.onReset = opts.onReset;
      this.i = 0;
      this.note = '';
      this.flash = false;
      this.queue = [];
      this.timer = null;

      this._onClick = (e) => {
        const b = e.target.closest('[data-gaction]');
        if (!b) return;
        if (b.dataset.gaction === 'reset') this.onReset();
        else if (b.dataset.gaction === 'tab') window.TFA_showTab(b.dataset.tab);
      };
      container.addEventListener('click', this._onClick);
      this.off = this.bus.on('*', (e, d) => this._onEvent(e, d));
      this.render();
      this.bus.emit('guideStep', { index: 0 });
    }

    get step() { return this.steps[this.i]; }

    destroy() {
      clearTimeout(this.timer);
      this.off();
      this.el.removeEventListener('click', this._onClick);
    }

    allows(action) {
      const s = this.step;
      return !!(s && !this.flash && s.allow && s.allow.includes(action));
    }

    setNote(html) {
      this.note = html;
      this.render();
    }

    _onEvent(e, d) {
      if (e === 'render') { this.highlight(); return; }
      if (e === 'guideStep') return;
      if (this.flash) { this.queue.push([e, d]); return; }
      const s = this.step;
      if (!s || s.final) return;
      if (s.on && s.on[e]) s.on[e](d, this);
      if (s.waitFor && s.waitFor(e, d)) this.next();
    }

    next() {
      this.flash = true;
      this.note = '';
      this.render();
      this.bus.emit('guideStep', { index: this.i });
      this.timer = setTimeout(() => {
        this.flash = false;
        this.i = Math.min(this.i + 1, this.steps.length - 1);
        const s = this.step;
        this.render();
        this.bus.emit('guideStep', { index: this.i });
        if (s.skipIf && s.skipIf()) { this.queue = []; this.next(); return; }
        const q = this.queue;
        this.queue = [];
        q.forEach(([e, d]) => this._onEvent(e, d));
      }, 700);
    }

    highlight() {
      this.root.querySelectorAll('.guide-pulse').forEach((x) => x.classList.remove('guide-pulse'));
      const s = this.step;
      if (!s || this.flash || !s.target) return;
      [].concat(s.target).forEach((sel) => {
        this.root.querySelectorAll(`[data-guide="${sel}"]`).forEach((x) => x.classList.add('guide-pulse'));
      });
    }

    render() {
      const work = this.steps.filter((s) => !s.final);
      const doneCount = Math.min(this.i + (this.flash ? 1 : 0), work.length);
      const pct = Math.round((doneCount / work.length) * 100);
      const s = this.step;
      // Keep the list short: older finished steps fold into one summary row.
      const foldUntil = Math.min(this.i, work.length) - 1; // indexes < foldUntil are folded
      const items = work.map((st, idx) => {
        if (foldUntil > 1 && idx < foldUntil) {
          return idx === 0
            ? `<li class="step done"><span class="num">✓</span><span>${foldUntil} tasks done</span></li>`
            : '';
        }
        const done = idx < this.i || (idx === this.i && this.flash);
        const current = idx === this.i && !this.flash;
        return `<li class="step${done ? ' done' : current ? ' current' : ''}">
          <span class="num">${done ? '✓' : idx + 1}</span>
          <span>${st.title}${current ? `<span class="step-hint">${st.text}</span>` : ''}</span>
        </li>`;
      }).join('');
      let lesson = '';
      if (s.final) {
        const actions = (s.actions || []).map((a) => a.tab
          ? `<button class="btn btn-primary" data-gaction="tab" data-tab="${a.tab}">${a.label}</button>`
          : `<a class="btn" href="${a.href}">${a.label}</a>`).join('');
        lesson = `<div class="lesson"><div class="big">${s.emoji}</div><h4>${s.title}</h4>${s.html}<div class="lesson-actions">${actions}</div></div>`;
      }
      this.el.innerHTML = `
        <div class="guide">
          <div class="guide-head"><h3>🧭 Tasks</h3><button class="btn btn-sm" data-gaction="reset" title="Reset this scene">↺ Start again</button></div>
          <div class="guide-progress"><span style="width:${pct}%"></span></div>
          <div class="guide-count">${doneCount} / ${work.length} tasks done${this.flash ? ' · Great! 🎉' : ''}</div>
          <ol class="steps">${items}</ol>
          ${this.note ? `<div class="guide-note">${this.note}</div>` : ''}
          ${lesson}
        </div>`;
      this.highlight();
    }
  }

  /* =====================================================================
   * Step definitions
   * ===================================================================== */
  const DEMO = '<code>student</code> / <code>kitty123</code>';

  function commonStart(phone) {
    return [
      {
        title: 'Open the ClassNet app',
        text: 'Click the <b>🎒 ClassNet</b> icon on the phone\'s home screen.',
        target: 'icon-sinifnet',
        waitFor: (e, d) => e === 'appOpened' && d.app === 'sinifnet',
      },
      {
        title: 'Log in with your password',
        text: `Username and password: ${DEMO}<br>Then click <b>Log in</b>.`,
        target: ['icon-sinifnet', 'login-btn'],
        waitFor: (e, d) => e === 'login' && d.device === 'phone',
        skipIf: () => !!phone.server.sessions.phone,
      },
    ];
  }

  function leakStep() {
    return {
      title: 'The password leak',
      text: "Bad news: someone stole ClassNet's password list! In the hacker panel on the right, click <b>📰 Start the password leak</b>.",
      target: 'leak-btn',
      allow: ['leak'],
      waitFor: (e) => e === 'leak',
    };
  }

  function stepsOff(phone) {
    return commonStart(phone).concat([
      leakStep(),
      {
        title: 'The hacker tries to log in',
        text: "The hacker found your password in the list. Click <b>▶ Let the hacker log in</b> and watch.",
        target: 'hacker-login-btn',
        allow: ['login'],
        waitFor: (e, d) => e === 'login' && d.device === 'hacker',
      },
      {
        title: 'What can the hacker do?',
        text: "The hacker is in 😱 Read the warning on your phone. Then click <b>📝 Post as Deniz</b> and look at the ClassNet feed.",
        target: 'hacker-post-btn',
        allow: ['post'],
        waitFor: (e, d) => e === 'post' && d.device === 'hacker',
      },
      {
        final: true,
        emoji: '🔓',
        title: 'A password alone is not enough!',
        html: '<p>The hacker only knew your <b>password</b>, and that was enough to get in. When the warning came, it was too late.</p><p>Now let\'s try the same attack with <b>2FA on</b>.</p>',
        actions: [{ label: '🔐 Go to the 2FA On tab →', tab: 'on' }],
      },
    ]);
  }

  function stepsOn(phone) {
    const srv = phone.server;
    return commonStart(phone).concat([
      {
        title: 'Open Settings',
        text: 'Click the <b>⚙️ Settings</b> button at the top right.',
        target: 'settings-btn',
        waitFor: (e, d) => e === 'screen' && d.screen === 'settings',
        skipIf: () => phone.state.app === 'sinifnet' && phone.state.sn === 'settings',
      },
      {
        title: 'Turn on 2FA',
        text: 'Click the <b>Two-step verification</b> switch. Then click <b>📩 Send code</b>.',
        target: ['toggle-2fa', 'setup-send'],
        waitFor: (e, d) => e === 'codeSent' && d.device === 'setup',
      },
      {
        title: 'Type the SMS code',
        text: 'An <b>SMS notification</b> came to the top of the phone 📩 It stays there 📌<br>Type the <b>6-digit code</b> in the boxes and click <b>Check code</b>.',
        target: ['notif-code', 'code-boxes'],
        waitFor: (e) => e === 'twoFAEnabled',
      },
      {
        title: 'Log out',
        text: '2FA is on ✅ Now let\'s see how it works: click <b>OK</b>, then <b>Log out</b>.',
        target: ['setup-done-btn', 'logout-btn', 'settings-btn'],
        waitFor: (e, d) => e === 'logout' && d.device === 'phone',
      },
      {
        title: 'Log in again (password + code)',
        text: `Log in with ${DEMO}. This time it will also ask for <b>the code on your phone</b>!`,
        target: ['icon-sinifnet', 'login-btn', 'notif-code', 'code-boxes'],
        waitFor: (e, d) => e === 'login' && d.device === 'phone',
        on: {
          login: (d, g) => {
            if (d.device === 'phone' && d.via === 'password') {
              g.setNote('😮 You logged in with 2FA off! Turn 2FA on again in Settings, or click <b>↺ Start again</b>.');
            }
          },
        },
      },
      leakStep(),
      {
        title: 'The hacker tries to log in',
        text: 'The hacker knows your password. Click <b>▶ Let the hacker log in</b>. Can the hacker get in?',
        target: 'hacker-login-btn',
        allow: ['login'],
        waitFor: (e) => e === 'hackerStuck',
        on: {
          login: (d, g) => {
            if (d.device === 'hacker' && !srv.twoFA) {
              g.setNote('😱 2FA was off, so the hacker got in! Click <b>↺ Start again</b> and keep 2FA on this time.');
            }
          },
        },
      },
      {
        title: "The hacker's trick",
        text: "The hacker is stuck! 🛑 Read the <b>red warning</b> on your phone. Now the hacker will try to trick you: click <b>😈 Start the hacker's trick</b>.",
        target: ['notif-alert', 'phish-btn'],
        allow: ['phish'],
        waitFor: (e) => e === 'phishSent',
      },
      {
        title: 'What will you do?',
        text: 'A message came from an unknown number. Read it in <b>Messages</b> and decide: will you send the code?',
        target: ['notif-phish', 'icon-messages', 'thread-phish', 'phish-btn', 'retry-btn'],
        allow: ['retry', 'phish'],
        waitFor: (e, d) => e === 'phishResult' && !d.shared,
        on: {
          phishResult: (d, g) => {
            if (d.shared) {
              g.setNote("😱 <b>You shared the code and the hacker got in!</b> 2FA only works if the code stays <b>with you</b>. Real companies never ask for your code. In the hacker panel, click <b>↩ Try this step again</b>.");
            }
          },
          phishRetry: (d, g) => g.setNote("🔁 The hacker is trying again. Click <b>😈 Start the hacker's trick</b> and make the right choice this time!"),
          phishSent: (d, g) => g.setNote(''),
        },
      },
      {
        final: true,
        emoji: '🛡️',
        title: '2FA protected you!',
        html: `<p>The hacker knew your password but couldn't get in without <b>the code on your phone</b>.</p>
          <ul>
            <li>🔑 Password = something you <b>know</b></li>
            <li>📱 Code = something you <b>have</b></li>
            <li>🤐 <b>Never</b> share the code with anyone</li>
            <li>📩 If a code comes and you didn't ask for it, change your password</li>
          </ul>`,
        actions: [
          { label: '⚖️ Compare side by side →', tab: 'compare' },
          { label: '🧩 Go to the scenarios', href: 'scenarios.html' },
        ],
      },
    ]);
  }

  /* =====================================================================
   * Scenes
   * ===================================================================== */
  const INTRO = {
    off: "<b>Deniz</b>'s ClassNet account has only a <b>password</b>. Do the tasks on the left one by one. See what happens when someone steals the password.",
    on: "This time Deniz will <b>turn on 2FA</b>. Same hacker, same stolen password... Will the result change?",
    compare: 'Same hacker, same stolen password, two accounts. Only one difference: the account on the right has <b>2FA on</b>. Click the button and watch!',
  };

  function buildScene(panel, mode, rebuild) {
    panel.innerHTML = `
      <p class="tab-intro">${INTRO[mode]}</p>
      <div class="scene">
        <aside class="scene-guide"></aside>
        <div class="scene-phone"><div class="phone-label">📱 Deniz's phone</div></div>
        <aside class="scene-hacker"></aside>
      </div>`;
    const bus = new TFA.Emitter();
    const server = new TFA.FakeServer(bus, { twoFA: false });
    const phone = new TFA.Phone(panel.querySelector('.scene-phone'), { server, bus, allow2FA: mode === 'on' });
    let guide = null;
    const hacker = new HackerPanel(panel.querySelector('.scene-hacker'), {
      server, bus, phone,
      canAct: (action) => !!guide && guide.allows(action),
    });
    guide = new Guide(panel.querySelector('.scene-guide'), {
      bus,
      root: panel,
      steps: mode === 'off' ? stepsOff(phone) : stepsOn(phone),
      onReset: rebuild,
    });
    return {
      destroy() {
        guide.destroy();
        hacker.destroy();
        phone.destroy();
      },
    };
  }

  function buildCompare(panel, rebuild) {
    panel.innerHTML = `
      <p class="tab-intro">${INTRO.compare}</p>
      <div class="compare-controls">
        <button class="btn btn-primary btn-lg" data-c="attack">🕵️ Start the hacker attack</button>
        <button class="btn btn-lg" data-c="reset">↺ Reset</button>
      </div>
      <div class="compare">
        <section class="compare-col off">
          <span class="pill bad">🔓 2FA OFF · password only</span>
          <div class="compare-result" hidden></div>
          <div class="compare-row"><div class="c-phone"></div><div class="c-hacker"></div></div>
        </section>
        <section class="compare-col on">
          <span class="pill good">🔐 2FA ON · password + SMS code</span>
          <div class="compare-result" hidden></div>
          <div class="compare-row"><div class="c-phone"></div><div class="c-hacker"></div></div>
        </section>
      </div>
      <p class="compare-summary" hidden></p>`;

    const sides = Array.from(panel.querySelectorAll('.compare-col')).map((col, idx) => {
      const bus = new TFA.Emitter();
      const server = new TFA.FakeServer(bus, { twoFA: idx === 1 });
      const phone = new TFA.Phone(col.querySelector('.c-phone'), { server, bus, allow2FA: idx === 1 });
      phone.autoLogin();
      const hacker = new HackerPanel(col.querySelector('.c-hacker'), { server, bus, phone, auto: true });
      return { col, phone, hacker };
    });

    const attackBtn = panel.querySelector('[data-c="attack"]');
    const onClick = async (e) => {
      const b = e.target.closest('[data-c]');
      if (!b) return;
      if (b.dataset.c === 'reset') { rebuild(); return; }
      attackBtn.disabled = true;
      attackBtn.textContent = '⏳ Attack in progress...';
      const results = await Promise.all(sides.map((s) => s.hacker.attack()));
      if (results.some((r) => r === null)) return; // scene was reset meanwhile
      sides.forEach((s, i) => {
        const box = s.col.querySelector('.compare-result');
        box.hidden = false;
        if (results[i] === 'won') {
          box.className = 'compare-result bad';
          box.innerHTML = '❌ The hacker got into the account!<small>The password was stolen, so the hacker walked right in.</small>';
        } else {
          box.className = 'compare-result good';
          box.innerHTML = "✅ Login blocked!<small>The password was stolen, but the code stayed on Deniz's phone.</small>";
        }
      });
      const sum = panel.querySelector('.compare-summary');
      sum.hidden = false;
      sum.innerHTML = '🔑 Password + 📱 code on your phone = <b>two locks</b>. The hacker may break one, but gets stuck at the second!';
      attackBtn.textContent = '✔ Attack finished';
    };
    panel.addEventListener('click', onClick);

    return {
      destroy() {
        panel.removeEventListener('click', onClick);
        sides.forEach((s) => { s.hacker.destroy(); s.phone.destroy(); });
      },
    };
  }

  /* =====================================================================
   * Tabs
   * ===================================================================== */
  const TABS = ['off', 'on', 'compare'];
  const scenes = {};

  function create(name) {
    const panel = document.getElementById('tab-' + name);
    const rebuild = () => {
      if (scenes[name]) scenes[name].destroy();
      scenes[name] = create(name);
    };
    return name === 'compare' ? buildCompare(panel, rebuild) : buildScene(panel, name, rebuild);
  }

  function showTab(name) {
    if (!TABS.includes(name)) name = 'off';
    document.querySelectorAll('.tab').forEach((t) => {
      const on = t.dataset.tab === name;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    TABS.forEach((t) => { document.getElementById('tab-' + t).hidden = t !== name; });
    if (!scenes[name]) scenes[name] = create(name);
    if (location.hash !== '#' + name) location.hash = name;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  window.TFA_showTab = showTab;

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => showTab(t.dataset.tab)));
    window.addEventListener('hashchange', () => {
      const name = location.hash.slice(1);
      if (TABS.includes(name)) showTab(name);
    });
    showTab(location.hash.slice(1));
  });
})();
