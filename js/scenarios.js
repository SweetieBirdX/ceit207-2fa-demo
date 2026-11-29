/* 4. ders senaryoları: kısa durumlar, anında geri bildirim, rozet. İlerleme yalnızca bu tarayıcıda tutulur. */
(function () {
  'use strict';
  const TFA = window.TFA;
  const esc = TFA.esc;
  const KEY = 'tfa-senaryolar-v1';
  const LETTERS = ['A', 'B', 'C', 'D'];

  // Story/explanation HTML is static, trusted content written here.
  const SCENARIOS = [
    {
      emoji: '🔒',
      title: 'İki kilit',
      story: "Deniz'in SınıfNet hesabında 2FA açık. Bir hacker, sızan bir listeden Deniz'in şifresini öğrendi.",
      question: 'Hacker hesaba girebilir mi?',
      options: [
        'Evet, şifreyi bildiği için hemen girer.',
        "Hayır, Deniz'in telefonuna gelen kodu da bilmesi gerekir.",
        'Sadece gece saatlerinde girebilir.',
      ],
      correct: 1,
      explain: "2FA açıkken giriş için iki şey gerekir: <b>şifre</b> (bildiğin şey) ve <b>telefona gelen kod</b> (sahip olduğun şey). Hacker'da sadece biri var.",
    },
    {
      emoji: '📩',
      title: 'Beklenmedik kod',
      story: 'Akşam ödev yaparken telefonuna bu SMS geldi. Ama sen hiçbir yere giriş yapmıyordun!',
      msg: { from: 'SınıfNet', text: 'SınıfNet doğrulama kodun: 381920. Bu kodu kimseyle paylaşma!' },
      question: 'Bu ne anlama gelebilir, ne yaparsın?',
      options: [
        'Önemli değil, mesajı silip unuturum.',
        'Kodu bir yere not ederim, belki lazım olur.',
        'Biri şifremi biliyor olabilir! Kodu kimseye vermem ve şifremi hemen değiştiririm.',
      ],
      correct: 2,
      explain: "Sen giriş yapmıyorsan kodu <b>başka biri</b> istemiş demektir; yani şifren çalınmış olabilir. 2FA hacker'ı durdurdu ama şifreni de değiştirmelisin ve bir büyüğüne haber vermelisin.",
    },
    {
      emoji: '🧑‍🤝‍🧑',
      title: 'Arkadaşın istiyor',
      story: "Sınıf arkadaşın Ege'den mesaj geldi:",
      msg: { from: 'Ege 🐼', text: 'Oyunda sana hediye göndereceğim 🎁 Telefonuna şimdi bir kod gelecek, onu bana yazar mısın?' },
      question: 'Ne yaparsın?',
      options: [
        "Kodu Ege'ye yazmam. Doğrulama kodu sadece benim içindir.",
        'Ege arkadaşım, kodu yazarım.',
        'Kodun sadece yarısını yazarım.',
      ],
      correct: 0,
      explain: "Kodu kim isterse istesin <b>paylaşma</b>. Hediye almak için kod gerekmez. Üstelik Ege'nin hesabı ele geçirilmiş olabilir; mesajı aslında bir hacker yazıyor olabilir!",
    },
    {
      emoji: '⚠️',
      title: 'Hesabın kapanacak!',
      story: 'Bilmediğin bir numaradan şu mesaj geldi:',
      msg: { from: '0543 ••• 13 37', text: 'SINIFNET DESTEK: Hesabınız 1 saat içinde KAPATILACAK! Kapanmaması için şifrenizi ve gelen kodu bu numaraya yazın.' },
      question: 'Bu mesaja ne yaparsın?',
      options: [
        'Hemen yazarım, hesabım kapanmasın.',
        'Sadece şifremi yazarım, kodu yazmam.',
        'Cevap vermem ve bir büyüğüme gösteririm. Gerçek şirketler şifre veya kod istemez.',
      ],
      correct: 2,
      explain: 'Korkutmak ve acele ettirmek dolandırıcıların en sevdiği hiledir (buna <b>oltalama</b> denir). Gerçek destek ekipleri şifreni veya kodunu <b>asla</b> sormaz. Mesajın bilinmeyen bir numaradan geldiğine de dikkat et!',
    },
    {
      emoji: '🔁',
      title: 'Her yerde aynı şifre',
      story: 'Melis oyun sitesinde, okul hesabında ve sosyal medyada hep aynı şifreyi kullanıyor. Bir gün oyun sitesinin şifreleri sızdı.',
      question: 'Ne olur?',
      options: [
        'Sadece oyun hesabı tehlikeye girer.',
        'Hacker aynı şifreyi diğer sitelerde de dener; hepsi tehlikeye girer.',
        'Hiçbir şey olmaz, şifreler gizlidir.',
      ],
      correct: 1,
      explain: "Hacker'lar sızan şifreleri <b>başka sitelerde de</b> dener. Her hesap için farklı şifre kullan ve 2FA'yı aç; böylece bir sızıntı tüm hesaplarını açamaz.",
    },
    {
      emoji: '💻',
      title: 'Okul bilgisayarı',
      story: "Bilişim dersinde okulun bilgisayarından SınıfNet'e girdin. Zil çaldı, ders bitti.",
      question: 'Gitmeden önce ne yaparsın?',
      options: [
        'Hesabımdan çıkış yaparım.',
        'Bilgisayarı öyle bırakırım, nasılsa sonra kapanır.',
        'Sadece tarayıcı penceresini küçültürüm.',
      ],
      correct: 0,
      explain: 'Ortak bir bilgisayarda çıkış yapmazsan, sonraki kişi doğrudan hesabına girebilir. 2FA giriş yaparken korur; <b>açık bıraktığın</b> oturumu korumaz!',
    },
    {
      emoji: '📸',
      title: 'Ekran görüntüsü',
      story: 'Telefonuna bir doğrulama kodu geldi ve ne olduğunu anlamadın.',
      question: 'Ne yaparsın?',
      options: [
        'Ekran görüntüsünü alıp sınıf grubuna "bu ne?" diye atarım.',
        'Kodu kimseyle paylaşmadan, ne olduğunu ailemden veya öğretmenimden sorarım.',
        'Ekran görüntüsünü atarım ama 5 dakika sonra silerim.',
      ],
      correct: 1,
      explain: 'Kodu gruba atarsan herkes görür; şifreni bilen biri o kodla girebilir. Silinen mesajlar bile çoktan görülmüş veya kaydedilmiş olabilir.',
    },
    {
      emoji: '😩',
      title: '2FA uğraştırıyor',
      story: "Arkadaşın Can: \"Her girişte kod yazmak çok uğraştırıcı, 2FA'yı kapatacağım!\" diyor.",
      question: 'Ona ne dersin?',
      options: [
        'Haklısın, şifre yeterli.',
        'Sadece hafta içi açık tut, hafta sonu kapat.',
        'Kapatma! Birkaç saniye sürüyor ama şifren çalınsa bile hesabını korur.',
      ],
      correct: 2,
      explain: "2FA kapının <b>ikinci kilidi</b> gibidir. Kod yazmak birkaç saniye sürer ama hesabını geri almaya çalışmak günler sürebilir.",
    },
    {
      emoji: '🔑',
      title: 'En iyi şifre',
      story: 'Yeni bir hesap açıyorsun ve şifre seçmen gerekiyor.',
      question: 'Hangisi en güçlü şifre?',
      options: ['deniz2012', 'Mor-Fil-Gitar-Bulut', '123456789'],
      correct: 1,
      explain: 'Uzun ve rastgele kelimelerden oluşan şifreler hem <b>güçlü</b> hem de hatırlaması kolaydır. İsim, doğum yılı ve 123456 gibi şifreler saniyeler içinde tahmin edilir. <a href="sifre.html">Şifre Kontrol</a> sayfasında kendin dene!',
    },
  ];

  const root = () => document.getElementById('quiz');
  let state = TFA.store.get(KEY, null);

  function save() { TFA.store.set(KEY, state); }

  function fresh(name) {
    state = { name, idx: 0, answers: [], done: false, startedAt: Date.now() };
    save();
  }

  function renderStart() {
    const resume = state && !state.done && state.answers.length > 0;
    root().innerHTML = `
      <section class="card quiz-card">
        <div class="sc-emoji">🧩</div>
        <h1 class="sc-title">Senaryolar · 4. Ders</h1>
        <p class="sc-story">${SCENARIOS.length} kısa durum var. Her birinde ne yapman gerektiğini seç. Cevabının doğru olup olmadığını ve nedenini hemen göreceksin.</p>
        ${resume ? `
          <p>Kaldığın yerden devam edebilirsin: <b>${esc(state.name)}</b> · Soru ${state.answers.length + 1}/${SCENARIOS.length}</p>
          <div class="quiz-nav" style="justify-content:flex-start">
            <button class="btn btn-primary btn-lg" data-q="resume">▶ Devam et</button>
            <button class="btn btn-lg" data-q="restart">↺ Baştan başla</button>
          </div>` : `
          <form data-q-form="start">
            <label class="start-field">Adın veya takma adın
              <input name="name" maxlength="30" autocomplete="off" placeholder="Örnek: Mavi Kartal" required>
            </label>
            <button class="btn btn-primary btn-lg" type="submit">Başla →</button>
          </form>`}
      </section>`;
    const input = root().querySelector('input[name="name"]');
    if (input) input.focus();
  }

  function renderQuestion() {
    const i = state.idx;
    const sc = SCENARIOS[i];
    const answer = state.answers[i];
    const answered = answer !== undefined;
    const pct = Math.round((state.answers.length / SCENARIOS.length) * 100);
    const options = sc.options.map((o, k) => {
      let cls = '';
      if (answered) {
        if (k === sc.correct) cls = ' correct';
        else if (k === answer) cls = ' wrong';
        else cls = ' dim';
      }
      return `<button class="option${cls}" data-opt="${k}"${answered ? ' disabled' : ''}><span class="letter">${LETTERS[k]}</span><span>${esc(o)}</span></button>`;
    }).join('');
    const good = answered && answer === sc.correct;
    const last = i === SCENARIOS.length - 1;
    root().innerHTML = `
      <section class="card quiz-card">
        <div class="quiz-top"><span>👤 ${esc(state.name)}</span><span>Soru ${i + 1} / ${SCENARIOS.length}</span></div>
        <div class="quiz-progress"><span style="width:${pct}%"></span></div>
        <div class="sc-emoji">${sc.emoji}</div>
        <h2 class="sc-title">${sc.title}</h2>
        <p class="sc-story">${sc.story}</p>
        ${sc.msg ? `<div class="sc-msg"><div class="sc-from">💬 ${esc(sc.msg.from)}</div><div class="sc-bubble">${esc(sc.msg.text)}</div></div>` : ''}
        <p class="sc-q">${sc.question}</p>
        <div class="options">${options}</div>
        ${answered ? `
          <div class="feedback ${good ? 'good' : 'bad'}" role="status">
            <h3>${good ? '✅ Doğru!' : '❌ Tam değil.'}</h3>
            <p>${sc.explain}</p>
          </div>
          <div class="quiz-nav"><button class="btn btn-primary btn-lg" data-q="next">${last ? '🏁 Sonucu gör' : 'Sonraki soru →'}</button></div>` : ''}
      </section>`;
    const nextBtn = root().querySelector('[data-q="next"]');
    if (nextBtn) nextBtn.focus({ preventScroll: true });
  }

  function badgeFor(score, total) {
    if (score === total) return { emoji: '🏆', name: 'Hesap Koruyucu · Altın', text: 'Mükemmel! Hesaplarını korumayı çok iyi biliyorsun.' };
    if (score >= total - 2) return { emoji: '🥈', name: 'Hesap Koruyucu · Gümüş', text: 'Çok iyi! Birkaç küçük noktaya daha dikkat et.' };
    if (score >= Math.ceil(total / 2)) return { emoji: '🥉', name: 'Hesap Koruyucu · Bronz', text: 'İyi başlangıç! Açıklamaları tekrar oku.' };
    return { emoji: '🌱', name: 'Güvenlik Çırağı', text: 'Simülasyonu bir daha oynayıp tekrar dene!' };
  }

  function renderResult() {
    const total = SCENARIOS.length;
    const score = state.answers.filter((a, i) => a === SCENARIOS[i].correct).length;
    const b = badgeFor(score, total);
    const review = SCENARIOS.map((sc, i) => {
      const ok = state.answers[i] === sc.correct;
      return `<li class="${ok ? '' : 'wrong'}">${ok ? '✅' : '❌'} <b>${sc.emoji} ${sc.title}</b>${ok ? '' : `<small>Doğru cevap: ${LETTERS[sc.correct]}) ${esc(sc.options[sc.correct])}</small>`}</li>`;
    }).join('');
    const date = new Date(state.finishedAt || Date.now()).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });
    root().innerHTML = `
      <section class="card quiz-card">
        <div class="result-head">
          <div class="badge-big">${b.emoji}</div>
          <h1 class="sc-title">${b.name}</h1>
          <p>👤 <b>${esc(state.name)}</b> · ${esc(date)}</p>
          <div class="score">${score} / ${total}</div>
          <p>${b.text}</p>
        </div>
        <ul class="review">${review}</ul>
        <div class="result-actions">
          <button class="btn btn-primary btn-lg" data-q="restart">↺ Tekrar dene</button>
          <button class="btn btn-lg" data-q="print">🖨️ Yazdır</button>
          <a class="btn btn-lg" href="index.html">🏠 Ana sayfa</a>
        </div>
      </section>`;
  }

  function render() {
    if (!state) return renderStart();
    if (state.done) return renderResult();
    if (!state.started) return renderStart();
    return renderQuestion();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const el = root();

    el.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = e.target.elements.name.value.trim();
      if (!name) return;
      fresh(name);
      state.started = true;
      save();
      render();
    });

    el.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-opt]');
      if (opt && !opt.disabled) {
        state.answers[state.idx] = Number(opt.dataset.opt);
        save();
        renderQuestion();
        return;
      }
      const b = e.target.closest('[data-q]');
      if (!b) return;
      const a = b.dataset.q;
      if (a === 'resume') {
        state.started = true;
        state.idx = Math.min(state.answers.length, SCENARIOS.length - 1);
        save();
        render();
      } else if (a === 'restart') {
        const name = state ? state.name : '';
        state = null;
        TFA.store.del(KEY);
        renderStart();
        const input = root().querySelector('input[name="name"]');
        if (input && name) input.value = name;
      } else if (a === 'next') {
        if (state.idx >= SCENARIOS.length - 1) {
          state.done = true;
          state.finishedAt = Date.now();
        } else {
          state.idx += 1;
        }
        save();
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (a === 'print') {
        window.print();
      }
    });

    // On reload, an in-progress quiz shows the "continue" screen first.
    if (state && !state.done) state.started = false;
    render();
  });
})();
