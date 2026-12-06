/* Lesson 4 scenarios: short stories, instant feedback, badge. Progress stays in this browser only. */
(function () {
  'use strict';
  const TFA = window.TFA;
  const esc = TFA.esc;
  const KEY = 'tfa-scenarios-v1';
  const LETTERS = ['A', 'B', 'C', 'D'];

  // Story/explanation HTML is static, trusted content written here.
  const SCENARIOS = [
    {
      emoji: '🔒',
      title: 'Two locks',
      story: "Deniz has 2FA on for their ClassNet account. A hacker found Deniz's password in a leaked list.",
      question: 'Can the hacker get into the account?',
      options: [
        'Yes, the hacker knows the password, so they get in right away.',
        "No, the hacker also needs the code that comes to Deniz's phone.",
        'Only at night.',
      ],
      correct: 1,
      explain: "With 2FA on, you need two things to log in: your <b>password</b> (something you know) and <b>the code on your phone</b> (something you have). The hacker has only one of them.",
    },
    {
      emoji: '📩',
      title: 'A code you did not ask for',
      story: 'You are doing your homework in the evening. This SMS comes to your phone. But you are not logging in anywhere!',
      msg: { from: 'ClassNet', text: 'Your ClassNet code is 381920. Never share this code with anyone!' },
      question: 'What can this mean? What do you do?',
      options: [
        'It is not important. I delete the message and forget it.',
        'I write the code down. Maybe I will need it.',
        "Someone may know my password! I don't give the code to anyone and I change my password now.",
      ],
      correct: 2,
      explain: "If you are not logging in, <b>someone else</b> asked for this code. So your password may be stolen. 2FA stopped the hacker, but you should also change your password and tell an adult.",
    },
    {
      emoji: '🧑‍🤝‍🧑',
      title: 'Your friend asks',
      story: 'You get a message from your classmate Ege:',
      msg: { from: 'Ege 🐼', text: "I'm sending you a gift in the game 🎁 A code will come to your phone now. Can you send it to me?" },
      question: 'What do you do?',
      options: [
        "I don't send the code to Ege. A login code is only for me.",
        'Ege is my friend, so I send the code.',
        'I send only half of the code.',
      ],
      correct: 0,
      explain: "<b>Don't share</b> the code, no matter who asks. You don't need a code to get a gift. Also, maybe someone stole Ege's account, and a hacker is writing the message!",
    },
    {
      emoji: '⚠️',
      title: 'Your account will close!',
      story: 'You get this message from a number you don\'t know:',
      msg: { from: '0543 ••• 13 37', text: 'CLASSNET SUPPORT: Your account will CLOSE in 1 hour! To stop this, send your password and the code to this number.' },
      question: 'What do you do with this message?',
      options: [
        "I answer quickly. I don't want my account to close.",
        "I send only my password, not the code.",
        "I don't answer and I show it to an adult. Real companies never ask for passwords or codes.",
      ],
      correct: 2,
      explain: "Scammers love to scare you and make you hurry. This trick is called <b>phishing</b>. Real support teams <b>never</b> ask for your password or code. Also look: the message came from an unknown number!",
    },
    {
      emoji: '🔁',
      title: 'The same password everywhere',
      story: 'Melis uses the same password for a game site, a school account and social media. One day, the passwords from the game site leak.',
      question: 'What happens?',
      options: [
        'Only the game account is in danger.',
        'The hacker tries the same password on the other sites too. All of the accounts are in danger.',
        'Nothing happens. Passwords are secret.',
      ],
      correct: 1,
      explain: "Hackers try leaked passwords <b>on other sites too</b>. Use a different password for every account and turn on 2FA. Then one leak can't open all your accounts.",
    },
    {
      emoji: '💻',
      title: 'The school computer',
      story: 'In IT class, you logged in to ClassNet on a school computer. The bell rings and the lesson ends.',
      question: 'What do you do before you leave?',
      options: [
        'I log out of my account.',
        'I just leave the computer. It will turn off later anyway.',
        'I only make the browser window smaller.',
      ],
      correct: 0,
      explain: "If you don't log out on a shared computer, the next person can go right into your account. 2FA protects you when you log in. It can't protect an account you <b>leave open</b>!",
    },
    {
      emoji: '📸',
      title: 'Screenshot',
      story: "A login code comes to your phone and you don't understand what it is.",
      question: 'What do you do?',
      options: [
        'I take a screenshot and send it to the class group: "What is this?"',
        "I don't share the code with anyone. I ask my family or my teacher what it is.",
        'I send the screenshot, but I delete it 5 minutes later.',
      ],
      correct: 1,
      explain: "If you send the code to a group, everyone can see it. Someone who knows your password can use that code to log in. Even deleted messages may already be seen or saved.",
    },
    {
      emoji: '😩',
      title: '2FA is annoying',
      story: "Your friend Can says: \"Typing a code every time is so annoying. I'm going to turn off 2FA!\"",
      question: 'What do you say?',
      options: [
        'You are right. A password is enough.',
        'Keep it on during the week and turn it off at the weekend.',
        "Don't turn it off! It takes a few seconds, but it protects your account even if someone steals your password.",
      ],
      correct: 2,
      explain: "2FA is like a <b>second lock</b> on your door. Typing a code takes a few seconds. Getting a stolen account back can take days.",
    },
    {
      emoji: '🔑',
      title: 'The best password',
      story: 'You are making a new account and you need to choose a password.',
      question: 'Which password is the strongest?',
      options: ['deniz2012', 'Purple-Elephant-Guitar-Cloud', '123456789'],
      correct: 1,
      explain: 'Long passwords made of random words are <b>strong</b> and easy to remember. Names, birth years and passwords like 123456 are guessed in seconds. Try it yourself on the <a href="password.html">Password Check</a> page!',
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
        <h1 class="sc-title">Scenarios · Lesson 4</h1>
        <p class="sc-story">There are ${SCENARIOS.length} short stories. In each one, choose what you should do. You will see right away if your answer is correct, and why.</p>
        ${resume ? `
          <p>You can continue where you stopped: <b>${esc(state.name)}</b> · Question ${state.answers.length + 1}/${SCENARIOS.length}</p>
          <div class="quiz-nav" style="justify-content:flex-start">
            <button class="btn btn-primary btn-lg" data-q="resume">▶ Continue</button>
            <button class="btn btn-lg" data-q="restart">↺ Start again</button>
          </div>` : `
          <form data-q-form="start">
            <label class="start-field">Your name or nickname
              <input name="name" maxlength="30" autocomplete="off" placeholder="Example: Blue Eagle" required>
            </label>
            <button class="btn btn-primary btn-lg" type="submit">Start →</button>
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
        <div class="quiz-top"><span>👤 ${esc(state.name)}</span><span>Question ${i + 1} / ${SCENARIOS.length}</span></div>
        <div class="quiz-progress"><span style="width:${pct}%"></span></div>
        <div class="sc-emoji">${sc.emoji}</div>
        <h2 class="sc-title">${sc.title}</h2>
        <p class="sc-story">${sc.story}</p>
        ${sc.msg ? `<div class="sc-msg"><div class="sc-from">💬 ${esc(sc.msg.from)}</div><div class="sc-bubble">${esc(sc.msg.text)}</div></div>` : ''}
        <p class="sc-q">${sc.question}</p>
        <div class="options">${options}</div>
        ${answered ? `
          <div class="feedback ${good ? 'good' : 'bad'}" role="status">
            <h3>${good ? '✅ Correct!' : '❌ Not quite.'}</h3>
            <p>${sc.explain}</p>
          </div>
          <div class="quiz-nav"><button class="btn btn-primary btn-lg" data-q="next">${last ? '🏁 See your result' : 'Next question →'}</button></div>` : ''}
      </section>`;
    const nextBtn = root().querySelector('[data-q="next"]');
    if (nextBtn) nextBtn.focus({ preventScroll: true });
  }

  function badgeFor(score, total) {
    if (score === total) return { emoji: '🏆', name: 'Account Guardian · Gold', text: 'Perfect! You know how to protect your accounts very well.' };
    if (score >= total - 2) return { emoji: '🥈', name: 'Account Guardian · Silver', text: 'Very good! Be careful about a few small things.' };
    if (score >= Math.ceil(total / 2)) return { emoji: '🥉', name: 'Account Guardian · Bronze', text: 'A good start! Read the explanations again.' };
    return { emoji: '🌱', name: 'Safety Learner', text: 'Play the simulation one more time, then try again!' };
  }

  function renderResult() {
    const total = SCENARIOS.length;
    const score = state.answers.filter((a, i) => a === SCENARIOS[i].correct).length;
    const b = badgeFor(score, total);
    const review = SCENARIOS.map((sc, i) => {
      const ok = state.answers[i] === sc.correct;
      return `<li class="${ok ? '' : 'wrong'}">${ok ? '✅' : '❌'} <b>${sc.emoji} ${sc.title}</b>${ok ? '' : `<small>Correct answer: ${LETTERS[sc.correct]}) ${esc(sc.options[sc.correct])}</small>`}</li>`;
    }).join('');
    const date = new Date(state.finishedAt || Date.now()).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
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
          <button class="btn btn-primary btn-lg" data-q="restart">↺ Try again</button>
          <button class="btn btn-lg" data-q="print">🖨️ Print</button>
          <a class="btn btn-lg" href="index.html">🏠 Home</a>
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
