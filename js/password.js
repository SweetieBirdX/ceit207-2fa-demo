/* Password strength check. Nothing is saved or sent. */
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
    'kitty123', 'monkey', 'letmein', 'princess', 'sunshine', 'dragon', 'baseball', 'superman', 'batman', 'welcome',
    'hello123', 'starwars', 'master', 'shadow', 'freedom', 'whatever', 'trustno1', 'ninja', 'passw0rd', 'qwertyuiop',
  ]);
  const WORDS = [
    'kedi', 'kopek', 'köpek', 'deniz', 'ali', 'ayse', 'ayşe', 'mehmet', 'ahmet', 'elif', 'zeynep', 'mert', 'ege',
    'okul', 'futbol', 'araba', 'elma', 'mavi', 'pembe', 'sevgi', 'ask', 'aşk', 'admin', 'password', 'sifre',
    'şifre', 'qwerty', 'galatasaray', 'fenerbahce', 'fenerbahçe', 'besiktas', 'beşiktaş', 'minecraft', 'roblox',
    'oyun', 'parola', 'merhaba', 'selam', 'kitty', 'cat', 'dog', 'puppy', 'school', 'love', 'hello', 'blue', 'pink',
    'game', 'student', 'monkey', 'football', 'soccer',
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
    const nf = (n) => Math.round(n).toLocaleString('en-GB');
    const unit = (n, one, many) => `${nf(n)} ${Math.round(n) === 1 ? one : many}`;
    if (s < 1) return 'less than a second ⚡';
    if (s < 60) return unit(s, 'second', 'seconds');
    if (s < 3600) return unit(s / 60, 'minute', 'minutes');
    if (s < 86400) return unit(s / 3600, 'hour', 'hours');
    const years = s / 31536000;
    if (years < 1) return unit(s / 86400, 'day', 'days');
    if (years < 1000) return unit(years, 'year', 'years');
    if (years < 1e6) return `${nf(years / 1000)} thousand years 🏛️`;
    if (years < 1e9) return 'millions of years 🦕';
    return 'billions of years (older than the Earth!) 🌍';
  }

  const LEVELS = [
    { name: 'Very weak 😱', color: '#dc2626', pct: 8 },
    { name: 'Weak 😟', color: '#ea580c', pct: 28 },
    { name: 'OK 😐', color: '#d97706', pct: 52 },
    { name: 'Strong 🙂', color: '#65a30d', pct: 78 },
    { name: 'Very strong 💪', color: '#16a34a', pct: 100 },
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
        levelText.textContent = 'Type a password...';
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
      lenText.textContent = `${r.len} ${r.len === 1 ? 'character' : 'characters'}`;
      crack.textContent = formatTime(r.seconds);

      const items = [
        [r.len >= 12, 'At least 12 characters'],
        [r.lower, 'Small letters (a-z)'],
        [r.upper, 'Capital letters (A-Z)'],
        [r.digit, 'Numbers (0-9)'],
        [r.symbol, 'Symbols (! ? - @ # …)'],
        [!r.common, 'Not a very common password', true],
        [!r.sequence && !r.repeat, 'No easy patterns (123, abc, aaa)', true],
        [!r.dictionary && !r.year, 'Not a name, word+number or year', true],
      ];
      checks.innerHTML = items.map(([ok, label, bad]) =>
        `<li class="${ok ? 'ok' : bad ? 'no-bad' : ''}">${ok ? '✅' : bad ? '⚠️' : '⬜'} ${label}</li>`).join('');

      const warnings = [];
      if (r.common) warnings.push('Hackers try this password <b>very often</b>. They can find it in seconds!');
      if (r.dictionary || r.year) warnings.push('Names, favourite teams and birth years are <b>easy to guess</b>.');
      if (!r.common && r.len < 10) warnings.push('Short passwords are weak. <b>Length</b> is the most important rule!');
      warn.hidden = warnings.length === 0;
      warn.innerHTML = warnings.map((w) => `<div>⚠️ ${w}</div>`).join('');
    }

    input.addEventListener('input', update);
    toggle.addEventListener('click', () => {
      const masked = TFA.isMasked(input);
      TFA.setMasked(input, !masked);
      toggle.textContent = masked ? '🙈 Hide' : '👁️ Show';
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
