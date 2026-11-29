/* 2FA simülasyonu: görev rehberi, hacker paneli, sekmeler ve yan yana karşılaştırma. */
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
          <div class="hk-head"><span class="hk-dots"><i></i><i></i><i></i></span><b>🕵️ Hacker'ın bilgisayarı</b><small>kurmaca</small></div>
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
      this.logLine('$ hedef: @ogrenci (Deniz)', 'dim');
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
      this.logLine('> haber: "SınıfNet şifreleri sızdı"', 'dim');
      this.logLine('> listede aranıyor: ogrenci ... BULUNDU ✔', 'ok');
      this.render();
      this.bus.emit('leak', {});
    }

    async login() {
      if (this.state !== 'leaked') return;
      this.state = 'typing';
      this.typed = { u: '', p: '' };
      this.render();
      const fields = [['u', 'ogrenci'], ['p', 'kedi123']];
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
      this.logLine('> sinifnet.com/giris → ogrenci / kedi123');
      const r = this.server.login('hacker', 'ogrenci', 'kedi123');
      if (!r.needCode) {
        this.state = 'in';
        this.logLine('> GİRİŞ BAŞARILI 😈 sadece şifre yetti', 'ok');
        this.render();
        return;
      }
      this.state = 'code';
      this.tries = [];
      this.logLine('> şifre doğru ✔', 'ok');
      this.logLine('> ⛔ doğrulama kodu isteniyor!', 'err');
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
        this.logLine(`> kod deneniyor: ${g} ✖ yanlış`, 'err');
        this.render();
      }
      await this.sleep(700);
      if (this.dead) return;
      this.logLine("> kod Deniz'in telefonunda. giriş yok ✖", 'err');
      this.state = this.auto ? 'blocked' : 'stuck';
      this.render();
      this.bus.emit('hackerStuck', {});
    }

    post() {
      if (this.state !== 'in') return;
      this.server.addPost('hacker', 'Yarın okul tatilmiş!!! Kimse gelmesin 🎉🎉🎉');
      this.state = 'posted';
      this.logLine('> Deniz adına gönderi paylaşıldı 😈', 'ok');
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
        text: 'Merhaba! Ben SınıfNet Destek ekibinden Ali 👋 Hesabında bir sorun var ve 10 dakika içinde KAPANACAK 😟 Kapanmaması için az önce telefonuna gelen 6 haneli kodu hemen bana yaz.',
        choices: [
          { id: 'share', label: '📤 Kodu gönder', cls: 'red' },
          { id: 'refuse', label: '🚫 Gönderme, numarayı engelle', cls: 'green' },
        ],
      });
      this.state = 'waiting';
      this.logLine('> sahte "SınıfNet Destek" mesajı gönderildi...', 'dim');
      this.render();
      this.bus.emit('phishSent', {});
    }

    async _onPhishChoice(d) {
      if (this.state !== 'waiting') return;
      if (!d.share) {
        this.state = 'blocked';
        this.logLine('> numara engellendi. kod alınamadı ✖', 'err');
        this.render();
        this.bus.emit('phishResult', { shared: false });
        return;
      }
      this.state = 'entering';
      this.logLine(`> gelen kod: ${d.code}`, 'ok');
      this.render();
      await this.sleep(900);
      if (this.dead) return;
      const r = this.server.verify('hacker', d.code);
      if (!r.ok) this.server.forceLogin('hacker');
      this.state = 'won';
      this.logLine('> GİRİŞ BAŞARILI 😈 kodu kendisi verdi!', 'ok');
      this.render();
      this.bus.emit('phishResult', { shared: true });
    }

    retry() {
      if (this.state !== 'won') return;
      this.server.logout('hacker');
      this.phone.resetPhish();
      this.logLine('> tekrar deniyor...', 'dim');
      this.state = 'stuck';
      this.tries = [];
      this.server.login('hacker', 'ogrenci', 'kedi123');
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
        (ok ? '' : '<p class="hk-wait">⏳ Önce soldaki görevi tamamla.</p>');
    }

    say(html) {
      return `<div class="hk-char"><span class="hk-avatar" aria-hidden="true">🕵️</span><div class="hk-say">${html}</div></div>`;
    }

    browser(inner) {
      return `<div class="hk-browser"><div class="hk-url">🔒 sinifnet.com/giris</div><div class="hk-form">${inner}</div></div>`;
    }

    _fields() {
      return `
        <div class="hk-field"><span class="hk-lbl">Kullanıcı adı</span><span data-f="u">${esc(this.typed.u)}</span></div>
        <div class="hk-field"><span class="hk-lbl">Şifre</span><span data-f="p">${esc(this.typed.p)}</span></div>
        <div class="hk-fake-btn">Giriş Yap</div>`;
    }

    _codeBox() {
      return this.browser(`<div class="hk-2fa">🔐 <b>Doğrulama kodu gerekli</b><small>Telefona gönderilen 6 haneli kodu gir</small><div class="hk-tries">${this.tries.map((t) => `<span>${t} ✖</span>`).join('')}</div></div>`);
    }

    render() {
      if (this.dead) return;
      let h = '';
      const inside = this.browser('<div class="hk-in">✅ Hoş geldin, <b>Deniz</b> 🦊</div>');
      switch (this.state) {
        case 'idle':
          h = this.say("Deniz'in hesabına girmek istiyorum ama şifresini bilmiyorum... Belki bir yerden sızar 🤔") +
            this.btn('leak', '📰 Şifre sızıntısını başlat', 'leak-btn');
          break;
        case 'leaked':
          h = `<div class="hk-news"><small>Son dakika · kurmaca haber</small><b>SınıfNet'in şifre listesi internete sızdı! 🚨</b></div>
            <div class="hk-leak" aria-label="Sızan şifre listesi">
              <div>ayse.07 : 123456</div><div>mert_k : qwerty</div>
              <div class="me">ogrenci : kedi123 ◀</div>
              <div>zeynep : zeynep2012</div><div class="dim">... ve 4.218 kişi daha</div>
            </div>` +
            this.say("Buldum! Deniz'in şifresi <b>kedi123</b> 😈") +
            this.btn('login', '▶ Hacker giriş yapsın', 'hacker-login-btn');
          break;
        case 'typing':
          h = this.browser(this._fields()) + this.say('Çalıntı şifreyi yazıyorum... ⌨️');
          break;
        case 'in':
          h = inside + this.say('İçerideyim! Sadece şifre yetti 😈 Şimdi Deniz adına bir şey paylaşayım...') +
            this.btn('post', '📝 Deniz adına paylaş', 'hacker-post-btn');
          break;
        case 'posted':
          h = inside + `<div class="hk-result won">❌ Hesap ele geçirildi!<small>Hacker senin adına paylaşım yaptı. Mesajlarını okuyabilir, şifreni değiştirip seni hesabından atabilir.</small></div>`;
          break;
        case 'code':
          h = this._codeBox() + this.say('Ne? Bir de kod mu istiyor? Tahmin etmeyi deneyeyim... 🤨');
          break;
        case 'stuck':
          h = this._codeBox() +
            this.say("Kod Deniz'in telefonuna gitti, bende değil! 😤 Ama bir fikrim var: ona <b>sahte bir mesaj</b> atıp kodu isteyeyim...") +
            this.btn('phish', "😈 Hacker'ın hilesini başlat", 'phish-btn');
          break;
        case 'waiting':
          h = this._codeBox() + this.say('⏳ Bakalım Deniz kodu bana gönderecek mi...?') +
            "<p class=\"hk-hint\">👉 Deniz'in telefonundaki <b>Mesajlar</b>'a bak.</p>";
          break;
        case 'entering':
          h = this._codeBox() + this.say('Kod geldi! Hemen giriyorum... 😈');
          break;
        case 'won':
          h = inside + `<div class="hk-result won">❌ Hesap ele geçirildi!<small>Kodu paylaşınca 2FA da koruyamaz. Gerçek şirketler kodunu asla istemez.</small></div>` +
            this.btn('retry', '↩ Bu adımı tekrar dene', 'retry-btn', 'btn-hk-light');
          break;
        case 'blocked':
          h = this._codeBox() + `<div class="hk-result blocked">✅ Giriş engellendi!<small>Hacker şifreni biliyordu ama kod olmadan giremedi.</small></div>` +
            this.say('Of! 2FA beni durdurdu 😩');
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
            ? `<li class="step done"><span class="num">✓</span><span>${foldUntil} görev tamamlandı</span></li>`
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
          <div class="guide-head"><h3>🧭 Görevler</h3><button class="btn btn-sm" data-gaction="reset" title="Bu sahneyi sıfırla">↺ Baştan başla</button></div>
          <div class="guide-progress"><span style="width:${pct}%"></span></div>
          <div class="guide-count">${doneCount} / ${work.length} görev tamam${this.flash ? ' · Harika! 🎉' : ''}</div>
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
  const DEMO = '<code>ogrenci</code> / <code>kedi123</code>';

  function commonStart(phone) {
    return [
      {
        title: 'SınıfNet uygulamasını aç',
        text: 'Telefonun ana ekranındaki <b>🎒 SınıfNet</b> simgesine tıkla.',
        target: 'icon-sinifnet',
        waitFor: (e, d) => e === 'appOpened' && d.app === 'sinifnet',
      },
      {
        title: 'Şifrenle giriş yap',
        text: `Kullanıcı adı ve şifre: ${DEMO}<br>Sonra <b>Giriş Yap</b>'a bas.`,
        target: ['icon-sinifnet', 'login-btn'],
        waitFor: (e, d) => e === 'login' && d.device === 'phone',
        skipIf: () => !!phone.server.sessions.phone,
      },
    ];
  }

  function leakStep() {
    return {
      title: 'Şifre sızıntısı olsun',
      text: "Kötü haber: SınıfNet'in şifre listesi çalındı! Sağdaki hacker panelinde <b>📰 Şifre sızıntısını başlat</b>'a bas.",
      target: 'leak-btn',
      allow: ['leak'],
      waitFor: (e) => e === 'leak',
    };
  }

  function stepsOff(phone) {
    return commonStart(phone).concat([
      leakStep(),
      {
        title: 'Hacker giriş yapmayı denesin',
        text: "Hacker listede senin şifreni buldu. <b>▶ Hacker giriş yapsın</b>'a bas ve izle.",
        target: 'hacker-login-btn',
        allow: ['login'],
        waitFor: (e, d) => e === 'login' && d.device === 'hacker',
      },
      {
        title: 'Hacker ne yapabilir?',
        text: "Hacker içeride 😱 Telefonundaki uyarıyı oku. Sonra <b>📝 Deniz adına paylaş</b>'a bas ve SınıfNet akışına bak.",
        target: 'hacker-post-btn',
        allow: ['post'],
        waitFor: (e, d) => e === 'post' && d.device === 'hacker',
      },
      {
        final: true,
        emoji: '🔓',
        title: 'Sadece şifre yetmez!',
        html: '<p>Hacker yalnızca <b>şifreni</b> bildiği için hesabına girdi. Uyarı bildirimi geldiğinde iş işten geçmişti.</p><p>Şimdi aynı saldırıyı <b>2FA açıkken</b> deneyelim.</p>',
        actions: [{ label: '🔐 2FA Açık sekmesine geç →', tab: 'acik' }],
      },
    ]);
  }

  function stepsOn(phone) {
    const srv = phone.server;
    return commonStart(phone).concat([
      {
        title: "Ayarlar'a gir",
        text: "Sağ üstteki <b>⚙️ Ayarlar</b> düğmesine bas.",
        target: 'settings-btn',
        waitFor: (e, d) => e === 'screen' && d.screen === 'settings',
        skipIf: () => phone.state.app === 'sinifnet' && phone.state.sn === 'settings',
      },
      {
        title: "2FA'yı aç",
        text: "<b>İki adımlı doğrulama</b> anahtarına bas, sonra <b>📩 Kod gönder</b>'e bas.",
        target: ['toggle-2fa', 'setup-send'],
        waitFor: (e, d) => e === 'codeSent' && d.device === 'setup',
      },
      {
        title: 'SMS kodunu gir',
        text: "Telefonun üstüne bir <b>SMS bildirimi</b> geldi 📩 Kaybolmuyor, sabit kalıyor 📌<br>İçindeki <b>6 haneli kodu</b> kutulara yaz ve <b>Doğrula</b>'ya bas.",
        target: ['notif-code', 'code-boxes'],
        waitFor: (e) => e === 'twoFAEnabled',
      },
      {
        title: 'Çıkış yap',
        text: "2FA açıldı ✅ Şimdi nasıl çalıştığını görelim: <b>Tamam</b>'a bas, sonra <b>Çıkış yap</b>.",
        target: ['setup-done-btn', 'logout-btn', 'settings-btn'],
        waitFor: (e, d) => e === 'logout' && d.device === 'phone',
      },
      {
        title: 'Tekrar giriş yap (şifre + kod)',
        text: `Önce ${DEMO} ile giriş yap. Bu sefer bir de <b>telefonuna gelen kodu</b> isteyecek!`,
        target: ['icon-sinifnet', 'login-btn', 'notif-code', 'code-boxes'],
        waitFor: (e, d) => e === 'login' && d.device === 'phone',
        on: {
          login: (d, g) => {
            if (d.device === 'phone' && d.via === 'password') {
              g.setNote('😮 2FA kapalıyken giriş yaptın! Ayarlar\'dan 2FA\'yı tekrar aç ya da <b>↺ Baştan başla</b>.');
            }
          },
        },
      },
      leakStep(),
      {
        title: 'Hacker giriş yapmayı denesin',
        text: "Hacker şifreni biliyor. <b>▶ Hacker giriş yapsın</b>'a bas. Bakalım girebilecek mi?",
        target: 'hacker-login-btn',
        allow: ['login'],
        waitFor: (e) => e === 'hackerStuck',
        on: {
          login: (d, g) => {
            if (d.device === 'hacker' && !srv.twoFA) {
              g.setNote('😱 2FA kapalı olduğu için hacker girdi! <b>↺ Baştan başla</b> ile tekrar dene ve 2FA\'yı açık bırak.');
            }
          },
        },
      },
      {
        title: "Hacker'ın hilesi",
        text: "Hacker takıldı! 🛑 Telefonuna gelen <b>kırmızı uyarıyı</b> oku. Hacker şimdi seni kandırmaya çalışacak: <b>😈 Hacker'ın hilesini başlat</b>'a bas.",
        target: ['notif-alert', 'phish-btn'],
        allow: ['phish'],
        waitFor: (e) => e === 'phishSent',
      },
      {
        title: 'Ne yapacaksın?',
        text: 'Bilinmeyen bir numaradan mesaj geldi. <b>Mesajlar</b>\'da oku ve karar ver: kodu gönderecek misin?',
        target: ['notif-phish', 'icon-messages', 'thread-phish', 'phish-btn', 'retry-btn'],
        allow: ['retry', 'phish'],
        waitFor: (e, d) => e === 'phishResult' && !d.shared,
        on: {
          phishResult: (d, g) => {
            if (d.shared) {
              g.setNote("😱 <b>Kodu paylaştın ve hacker girdi!</b> 2FA'nın gücü, kodun sadece <b>sende</b> kalmasından gelir. Gerçek şirketler kodunu asla istemez. Hacker panelinde <b>↩ Bu adımı tekrar dene</b>'ye bas.");
            }
          },
          phishRetry: (d, g) => g.setNote("🔁 Hacker tekrar deniyor. <b>😈 Hacker'ın hilesini başlat</b>'a bas ve bu sefer doğru kararı ver!"),
          phishSent: (d, g) => g.setNote(''),
        },
      },
      {
        final: true,
        emoji: '🛡️',
        title: '2FA seni korudu!',
        html: `<p>Hacker şifreni biliyordu ama <b>telefonundaki kod</b> olmadan giremedi.</p>
          <ul>
            <li>🔑 Şifre = <b>bildiğin</b> bir şey</li>
            <li>📱 Kod = <b>sahip olduğun</b> bir şey</li>
            <li>🤐 Kodu <b>asla</b> kimseyle paylaşma</li>
            <li>📩 Beklemediğin bir kod gelirse şifreni değiştir</li>
          </ul>`,
        actions: [
          { label: '⚖️ Yan yana karşılaştır →', tab: 'yanyana' },
          { label: '🧩 Senaryolara geç', href: 'senaryolar.html' },
        ],
      },
    ]);
  }

  /* =====================================================================
   * Scenes
   * ===================================================================== */
  const INTRO = {
    kapali: "<b>Deniz</b>'in SınıfNet hesabında sadece <b>şifre</b> var. Soldaki görevleri sırayla yap ve şifre çalınınca ne olduğunu gör.",
    acik: "Bu sefer Deniz hesabında <b>2FA'yı açacak</b>. Aynı hacker, aynı çalıntı şifre... Sonuç değişecek mi?",
    yanyana: 'Aynı hacker, aynı çalıntı şifre, iki hesap. Tek fark: sağdaki hesapta <b>2FA açık</b>. Butona bas ve izle!',
  };

  function buildScene(panel, mode, rebuild) {
    panel.innerHTML = `
      <p class="tab-intro">${INTRO[mode]}</p>
      <div class="scene">
        <aside class="scene-guide"></aside>
        <div class="scene-phone"><div class="phone-label">📱 Deniz'in telefonu</div></div>
        <aside class="scene-hacker"></aside>
      </div>`;
    const bus = new TFA.Emitter();
    const server = new TFA.FakeServer(bus, { twoFA: false });
    const phone = new TFA.Phone(panel.querySelector('.scene-phone'), { server, bus, allow2FA: mode === 'acik' });
    let guide = null;
    const hacker = new HackerPanel(panel.querySelector('.scene-hacker'), {
      server, bus, phone,
      canAct: (action) => !!guide && guide.allows(action),
    });
    guide = new Guide(panel.querySelector('.scene-guide'), {
      bus,
      root: panel,
      steps: mode === 'kapali' ? stepsOff(phone) : stepsOn(phone),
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
      <p class="tab-intro">${INTRO.yanyana}</p>
      <div class="compare-controls">
        <button class="btn btn-primary btn-lg" data-c="attack">🕵️ Hacker saldırısını başlat</button>
        <button class="btn btn-lg" data-c="reset">↺ Sıfırla</button>
      </div>
      <div class="compare">
        <section class="compare-col off">
          <span class="pill bad">🔓 2FA KAPALI · sadece şifre</span>
          <div class="compare-result" hidden></div>
          <div class="compare-row"><div class="c-phone"></div><div class="c-hacker"></div></div>
        </section>
        <section class="compare-col on">
          <span class="pill good">🔐 2FA AÇIK · şifre + SMS kodu</span>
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
      attackBtn.textContent = '⏳ Saldırı sürüyor...';
      const results = await Promise.all(sides.map((s) => s.hacker.attack()));
      if (results.some((r) => r === null)) return; // scene was reset meanwhile
      sides.forEach((s, i) => {
        const box = s.col.querySelector('.compare-result');
        box.hidden = false;
        if (results[i] === 'won') {
          box.className = 'compare-result bad';
          box.innerHTML = '❌ Hesap ele geçirildi!<small>Şifre çalınınca hacker doğrudan içeri girdi.</small>';
        } else {
          box.className = 'compare-result good';
          box.innerHTML = "✅ Giriş engellendi!<small>Şifre çalındı ama kod Deniz'in telefonunda kaldı.</small>";
        }
      });
      const sum = panel.querySelector('.compare-summary');
      sum.hidden = false;
      sum.innerHTML = '🔑 Şifre + 📱 telefona gelen kod = <b>iki kilit</b>. Hacker birini kırsa bile ikincisine takılır!';
      attackBtn.textContent = '✔ Saldırı bitti';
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
  const TABS = ['kapali', 'acik', 'yanyana'];
  const scenes = {};

  function create(name) {
    const panel = document.getElementById('tab-' + name);
    const rebuild = () => {
      if (scenes[name]) scenes[name].destroy();
      scenes[name] = create(name);
    };
    return name === 'yanyana' ? buildCompare(panel, rebuild) : buildScene(panel, name, rebuild);
  }

  function showTab(name) {
    if (!TABS.includes(name)) name = 'kapali';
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
