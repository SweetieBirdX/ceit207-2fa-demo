/* Şifre gücü kontrolü. Hiçbir şey kaydedilmez veya gönderilmez. */
(function () {
  'use strict';
  const TFA = window.TFA;

  const COMMON = new Set([
    '123456', '1234567', '12345678', '123456789', '1234567890', '12345', '1234', '111111', '000000', '123123',
    '654321', '121212', '987654321', 'abc123', '1q2w3e', '1q2w3e4r', 'qwerty', 'qwerty123', 'asdfgh', 'asdasd',
    'zxcvbn', 'qazwsx', 'password', 'password1', 'iloveyou', 'admin', 'şifre', 'sifre', 'parola', 'gizli',
    'kedi123', 'köpek123', 'kopek123', 'galatasaray', 'fenerbahçe', 'fenerbahce', 'beşiktaş', 'besiktas',
    'trabzonspor', 'ankara', 'istanbul', 'türkiye', 'turkiye', 'minecraft', 'roblox', 'fortnite', 'pokemon',
    'football', 'futbol', 'canım', 'canim', 'sevgilim', 'aaaaaa', '1907', '1903', '1905', '1967',
  ]);
  const WORDS = [
    'kedi', 'kopek', 'köpek', 'deniz', 'ali', 'ayse', 'ayşe', 'mehmet', 'ahmet', 'elif', 'zeynep', 'mert', 'ege',
    'okul', 'futbol', 'araba', 'elma', 'mavi', 'pembe', 'sevgi', 'ask', 'aşk', 'admin', 'password', 'sifre',
    'şifre', 'qwerty', 'galatasaray', 'fenerbahce', 'fenerbahçe', 'besiktas', 'beşiktaş', 'minecraft', 'roblox',
    'oyun', 'parola', 'merhaba', 'selam',
  ];
  const SEQUENCES = ['0123456789', 'abcçdefgğhıijklmnoöprsştuüvyz', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç'];

  function hasSequence(s) {
    for (let i = 0; i + 3 <= s.length; i++) {
      const part = s.slice(i, i + 3);
      const rev = part.split('').reverse().join('');
      if (SEQUENCES.some((seq) => seq.includes(part) || seq.includes(rev))) return true;
    }
    return false;
  }

  function analyze(pw) {
    const chars = Array.from(pw);
    const len = chars.length;
    const low = pw.toLocaleLowerCase('tr');
    const lower = /[a-zçğıöşü]/.test(pw);
    const upper = /[A-ZÇĞİÖŞÜ]/.test(pw);
    const digit = /\d/.test(pw);
    const symbol = /[^A-Za-z0-9çğıöşüÇĞİÖŞÜ]/.test(pw);
    const common = COMMON.has(low);
    const repeat = /(.)\1\1/.test(pw);
    const sequence = hasSequence(low);
    const letters = low.replace(/[^a-zçğıöşü]/g, '');
    const dictionary = letters.length >= 3 && WORDS.includes(letters);
    const year = /(19|20)\d\d/.test(pw);

    const pool = (lower ? 29 : 0) + (upper ? 29 : 0) + (digit ? 10 : 0) + (symbol ? 33 : 0);
    let bits = len * Math.log2(pool || 1);
    if (repeat) bits -= 10;
    if (sequence) bits -= 10;
    if (year) bits -= 8;
    if (dictionary) bits = Math.min(bits, 30);
    if (common) bits = 0;
    bits = Math.max(0, bits);

    let level;
    if (common || bits < 28) level = 0;
    else if (bits < 40) level = 1;
    else if (bits < 60) level = 2;
    else if (bits < 80) level = 3;
    else level = 4;

    // A fast attacker computer: ~10 billion guesses per second, on average finds it halfway.
    const seconds = Math.pow(2, bits) / 2 / 1e10;
    return { len, lower, upper, digit, symbol, common, repeat, sequence, dictionary, year, bits, level, seconds };
  }

  function formatTime(s) {
    const nf = (n) => Math.round(n).toLocaleString('tr-TR');
    if (s < 1) return 'göz açıp kapayıncaya kadar ⚡';
    if (s < 60) return `${nf(s)} saniye`;
    if (s < 3600) return `${nf(s / 60)} dakika`;
    if (s < 86400) return `${nf(s / 3600)} saat`;
    const years = s / 31536000;
    if (years < 1) return `${nf(s / 86400)} gün`;
    if (years < 1000) return `${nf(years)} yıl`;
    if (years < 1e6) return `${nf(years / 1000)} bin yıl 🏛️`;
    if (years < 1e9) return 'milyonlarca yıl 🦕';
    return 'milyarlarca yıl (Dünya\'nın yaşından fazla!) 🌍';
  }

  const LEVELS = [
    { name: 'Çok zayıf 😱', color: '#dc2626', pct: 8 },
    { name: 'Zayıf 😟', color: '#ea580c', pct: 28 },
    { name: 'Orta 😐', color: '#d97706', pct: 52 },
    { name: 'Güçlü 🙂', color: '#65a30d', pct: 78 },
    { name: 'Çok güçlü 💪', color: '#16a34a', pct: 100 },
  ];

  document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('pw');
    const toggle = document.getElementById('pwToggle');
    const bar = document.getElementById('meterBar');
    const levelText = document.getElementById('levelText');
    const lenText = document.getElementById('lenText');
    const crack = document.getElementById('crackTime');
    const checks = document.getElementById('checks');
    const warn = document.getElementById('warnBox');

    TFA.maskInput(input);

    function update() {
      const pw = input.value;
      if (!pw) {
        bar.style.width = '0';
        levelText.textContent = 'Bir şifre yaz...';
        levelText.style.color = '';
        lenText.textContent = '';
        crack.textContent = '—';
        checks.innerHTML = '';
        warn.hidden = true;
        return;
      }
      const r = analyze(pw);
      const lv = LEVELS[r.level];
      bar.style.width = lv.pct + '%';
      bar.style.background = lv.color;
      levelText.textContent = lv.name;
      levelText.style.color = lv.color;
      lenText.textContent = `${r.len} karakter`;
      crack.textContent = formatTime(r.seconds);

      const items = [
        [r.len >= 12, 'En az 12 karakter'],
        [r.lower, 'Küçük harf (a-z)'],
        [r.upper, 'Büyük harf (A-Z)'],
        [r.digit, 'Rakam (0-9)'],
        [r.symbol, 'Sembol (! ? - @ # …)'],
        [!r.common, 'Çok bilinen bir şifre değil', true],
        [!r.sequence && !r.repeat, 'Sıra/tekrar yok (123, abc, aaa)', true],
        [!r.dictionary && !r.year, 'İsim, kelime+sayı veya yıl değil', true],
      ];
      checks.innerHTML = items.map(([ok, label, bad]) =>
        `<li class="${ok ? 'ok' : bad ? 'no-bad' : ''}">${ok ? '✅' : bad ? '⚠️' : '⬜'} ${label}</li>`).join('');

      const warnings = [];
      if (r.common) warnings.push('Bu şifre hacker listelerinde <b>en çok denenen</b> şifrelerden biri. Saniyeler içinde bulunur!');
      if (r.dictionary || r.year) warnings.push('İsim, sevdiğin takım veya doğum yılı gibi şeyler <b>kolay tahmin edilir</b>.');
      if (!r.common && r.len < 10) warnings.push('Kısa şifreler zayıftır. <b>Uzunluk</b> en önemli kuraldır!');
      warn.hidden = warnings.length === 0;
      warn.innerHTML = warnings.map((w) => `<div>⚠️ ${w}</div>`).join('');
    }

    input.addEventListener('input', update);
    toggle.addEventListener('click', () => {
      const masked = TFA.isMasked(input);
      TFA.setMasked(input, !masked);
      toggle.textContent = masked ? '🙈 Gizle' : '👁️ Göster';
    });
    document.querySelectorAll('[data-try]').forEach((b) => b.addEventListener('click', () => {
      input.value = b.dataset.try;
      update();
      input.focus();
    }));
    update();
  });

  TFA.analyzePassword = analyze;
})();
