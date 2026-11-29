(function () {
  const app = document.getElementById('app'), backBtn = document.getElementById('back'), crumb = document.getElementById('crumb');
  const KEY = 'quizHostDone';
  const RAPID_RESULTS_KEY = 'quizHostRapidResults';
  const PIN_KEY = 'quizHostPin';
  let done = {};
  try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  let rapidResults = {};
  try { rapidResults = JSON.parse(localStorage.getItem(RAPID_RESULTS_KEY)) || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} };
  const saveRapidResults = () => { try { localStorage.setItem(RAPID_RESULTS_KEY, JSON.stringify(rapidResults)); } catch (e) {} };
  const stack = [];
  let stopActiveTimer = null;
  let rapidTimer = { elapsedMs: 0, startedAt: null, timerId: null };
  function resetRapidTimer() {
    if (rapidTimer.timerId !== null) clearInterval(rapidTimer.timerId);
    rapidTimer = { elapsedMs: 0, startedAt: null, timerId: null };
  }
  function clearActiveTimer() {
    if (stopActiveTimer) { stopActiveTimer(); stopActiveTimer = null; }
  }

  function el(tag, cls, text, fn) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (fn) e.onclick = fn;
    return e;
  }
  function go(title, fn) { stack.push({ title, fn }); render(); }
  function pop() {
    if (stack.length < 2) return;
    stack.pop();
    render();
  }
  function render() {
    clearActiveTimer();
    resetRapidTimer();
    document.body.classList.remove('question-focus');
    backBtn.hidden = stack.length < 2;
    crumb.textContent = stack.slice(0, 3).map(s => s.title).join(' \u203A ');
    app.innerHTML = '';
    window.scrollTo(0, 0);
    stack[stack.length - 1].fn();
  }
  backBtn.onclick = pop;

  let swipeStart = null;
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || stack.length < 2) { swipeStart = null; return; }
    if (e.target.closest && e.target.closest('video, audio, input, textarea, select')) { swipeStart = null; return; }
    const t = e.touches[0];
    swipeStart = { x: t.clientX, y: t.clientY, time: Date.now() };
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!swipeStart || e.changedTouches.length !== 1) { swipeStart = null; return; }
    const t = e.changedTouches[0];
    const dx = t.clientX - swipeStart.x;
    const dy = t.clientY - swipeStart.y;
    const dt = Date.now() - swipeStart.time;
    swipeStart = null;
    if (dx <= -60 && Math.abs(dx) > Math.abs(dy) * 1.5 && dt <= 600) pop();
  }, { passive: true });
  document.getElementById('reset').onclick = () => {
    if (confirm('Clear all progress and reset the host PIN for a new game?')) {
      done = {};
      rapidResults = {};
      save();
      saveRapidResults();
      localStorage.removeItem(PIN_KEY);
      render();
    }
  };

  // question entry: [question, answer, optionalMediaPath]
  const items = (arr, prefix, cat) => arr.map((x, i) => {
    let mediaSource = x[2];
    if (!mediaSource && cat === 'Audio/Visual') {
      if (prefix.startsWith('B|')) mediaSource = 'media/que' + (i + 17);
      else mediaSource = 'media/que' + (i + 1);
    }
    return { q: x[0], a: x[1], m: mediaSource, key: prefix + '|' + i, cat };
  });
  const count = l => l.filter(i => done[i.key]).length;

  function grid(list, onPick) {
    const g = el('div', 'grid');
    list.forEach((it, i) => g.appendChild(el('button', 'num' + (done[it.key] ? ' done' : ''), i + 1, () => onPick(i))));
    app.appendChild(g);
  }
  function card(title, sub, fn) {
    const c = el('button', 'card');
    c.append(el('b', null, title), el('span', null, sub));
    c.onclick = fn;
    app.appendChild(c);
  }
  function media(src) {
    const x = src.split('?')[0].toLowerCase();
    const hasExtension = /\.(jpg|jpeg|png|gif|webp|mp4|webm|mp3|wav|ogg|m4a)$/i.test(x);
    if (!hasExtension) {
      const shell = el('div', 'media media-probe');
      const candidates = [
        ...['jpg', 'jpeg', 'png', 'gif', 'webp'].map(ext => ({ ext, type: 'image' })),
        ...['mp4', 'webm'].map(ext => ({ ext, type: 'video' })),
        ...['mp3', 'wav', 'ogg', 'm4a'].map(ext => ({ ext, type: 'audio' }))
      ];
      const loadNext = async index => {
        if (index >= candidates.length) return;
        const candidate = candidates[index];
        const url = src + '.' + candidate.ext;
        try {
          const response = await fetch(url, { method: 'HEAD' });
          if (!response.ok) return loadNext(index + 1);
        } catch (e) {
          return loadNext(index + 1);
        }
        let e;
        if (candidate.type === 'audio') {
          e = el('audio'); e.controls = true;
        } else if (candidate.type === 'video') {
          e = el('video'); e.controls = true; e.playsInline = true;
        } else {
          e = el('img'); e.alt = '';
        }
        e.src = url;
        e.className = 'media';
        shell.replaceChildren(e);
      };
      loadNext(0);
      return shell;
    }
    let e;
    if (/\.(mp3|wav|ogg|m4a)$/.test(x)) { e = el('audio'); e.controls = true; }
    else if (/\.(mp4|webm)$/.test(x)) { e = el('video'); e.controls = true; e.playsInline = true; }
    else { e = el('img'); e.alt = ''; }
    e.src = src; e.className = 'media';
    return e;
  }

  function getHostPin() {
    const pin = (localStorage.getItem(PIN_KEY) || '').trim();
    if (pin) return pin;
    localStorage.removeItem(PIN_KEY);
    return '';
  }

  function authorizeHost() {
    let pin = getHostPin();
    if (!pin) {
      while (true) {
        const setup = prompt('Set a host PIN:');
        if (setup == null) return false;
        if (setup.trim()) {
          pin = setup.trim();
          localStorage.setItem(PIN_KEY, pin);
          break;
        }
        alert('Please enter a non-empty PIN.');
      }
    }
    const entered = prompt('Enter the host PIN:');
    if (entered == null) return false;
    if (entered.trim() !== pin) {
      alert('Incorrect PIN.');
      return false;
    }
    return true;
  }

  function question(list, i, seq, isRapid) {
    if (isRapid) {
      if (rapidTimer.timerId !== null) {
        clearInterval(rapidTimer.timerId);
        rapidTimer.timerId = null;
      }
    } else {
      clearActiveTimer();
    }
    app.innerHTML = '';
    document.body.classList.remove('question-focus');
    window.scrollTo(0, 0);
    const it = list[i], result = isRapid ? rapidResults[it.key] : null;
    const isDone = isRapid ? !!result : !!done[it.key];
    const meta = el('div', 'meta');
    meta.append(el('span', null, it.cat + ' \u00B7 Question ' + (i + 1) + (seq ? ' of ' + list.length : '')));

    const timerEl = el('div', 'qtimer', '00:00');
    const timerState = isRapid ? rapidTimer : { elapsedMs: 0, startedAt: null, timerId: null };
    const formatTime = ms => {
      const totalSecs = Math.floor(ms / 1000);
      const mins = Math.floor(totalSecs / 60);
      const secs = totalSecs % 60;
      return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    };
    const updateTimer = () => {
      const total = timerState.elapsedMs + (timerState.startedAt !== null ? Date.now() - timerState.startedAt : 0);
      timerEl.textContent = formatTime(total);
    };
    const pauseTimer = () => {
      if (timerState.startedAt !== null) {
        timerState.elapsedMs += Date.now() - timerState.startedAt;
        timerState.startedAt = null;
      }
      if (timerState.timerId !== null) {
        clearInterval(timerState.timerId);
        timerState.timerId = null;
      }
      timerEl.classList.remove('running');
      startBtn.textContent = 'Start';
    };
    stopActiveTimer = pauseTimer;

    const startBtn = el('button', 'btn', timerState.startedAt !== null ? 'Pause' : 'Start', () => {
      if (timerState.startedAt !== null) {
        pauseTimer();
        updateTimer();
        return;
      }
      timerState.startedAt = Date.now();
      timerEl.classList.add('running');
      startBtn.textContent = 'Pause';
      updateTimer();
      timerState.timerId = setInterval(updateTimer, 200);
    });
    const resetBtn = el('button', 'btn', 'Reset', () => {
      pauseTimer();
      timerState.elapsedMs = 0;
      updateTimer();
    });
    if (timerState.startedAt !== null) {
      timerEl.classList.add('running');
      timerState.timerId = setInterval(updateTimer, 200);
    }
    updateTimer();

    const box = el('div', 'qbox');
    const metaRight = el('div', 'meta-right');
    if (result) {
      const label = { correct: 'Correct', pass: 'Pass', incorrect: 'Incorrect' }[result];
      metaRight.append(el('span', 'badge ' + result, label));
    }
    else if (isDone) metaRight.append(el('span', 'badge', 'Done'));
    metaRight.append(timerEl);
    meta.append(metaRight);
    box.append(el('p', 'qtext', it.q));
    if (it.m) box.append(media(it.m));
    const ans = el('div', 'answer hide', it.a);
    const showBtn = el('button', 'btn blue', 'Show answer', () => {
      const hidden = ans.classList.toggle('hide');
      showBtn.textContent = hidden ? 'Show answer' : 'Hide answer';
    });
    const doneBtn = el('button', 'btn ok', isDone ? 'Mark as not done' : 'Mark as done', () => {
      if (isDone) { delete done[it.key]; save(); question(list, i, seq); return; }
      done[it.key] = 1; save();
      if (seq && i < list.length - 1) question(list, i + 1, seq); else pop();
    });
    const markRapidResult = outcome => {
      rapidResults[it.key] = outcome;
      saveRapidResults();
      let next = -1;
      for (let offset = 1; offset <= list.length; offset++) {
        const index = (i + offset) % list.length;
        if (!rapidResults[list[index].key]) { next = index; break; }
      }
      if (next < 0) pop();
      else question(list, next, seq, true);
    };
    const appendRapidButtons = row => row.append(
      el('button', 'btn correct', result === 'correct' ? 'Correct ✓' : 'Correct', () => markRapidResult('correct')),
      el('button', 'btn incorrect', result === 'incorrect' ? 'Incorrect ✕' : 'Incorrect', () => markRapidResult('incorrect')),
      el('button', 'btn pass', result === 'pass' ? 'Pass →' : 'Pass', () => markRapidResult('pass'))
    );
    app.append(meta, box, ans, el('div', 'row'));
    app.lastChild.append(showBtn);
    const r2 = el('div', 'row');
    if (seq) {
      const prev = el('button', 'btn', 'Previous', () => question(list, i - 1, seq, isRapid));
      const next = el('button', 'btn', 'Next', () => question(list, i + 1, seq, isRapid));
      prev.disabled = i === 0; next.disabled = i === list.length - 1;
      r2.append(prev, next);
      app.append(r2);
      app.append(el('div', 'row'));
      if (isRapid) appendRapidButtons(app.lastChild);
      else app.lastChild.append(doneBtn);
    } else {
      if (isRapid) appendRapidButtons(r2);
      else r2.append(doneBtn);
      app.append(r2);
    }
    const timerRow = el('div', 'row');
    timerRow.append(startBtn, resetBtn);
    app.append(timerRow);
    const eyeIcon = el('button', 'focus-toggle');
    eyeIcon.type = 'button';
    eyeIcon.setAttribute('aria-label', 'Hide all other UI');
    eyeIcon.setAttribute('title', 'Hide all other UI');
    eyeIcon.setAttribute('aria-pressed', 'false');
    eyeIcon.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5C7 5 3.2 8.2 1.5 12c1.7 3.8 5.5 7 10.5 7s8.8-3.2 10.5-7C20.8 8.2 17 5 12 5Zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9Zm0-2.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/></svg>';
    eyeIcon.onclick = () => {
      const active = document.body.classList.toggle('question-focus');
      if (active) {
        eyeIcon.setAttribute('aria-pressed', 'true');
        eyeIcon.setAttribute('aria-label', 'Show all UI');
        eyeIcon.setAttribute('title', 'Show all UI');
        window.scrollTo(0, 0);
        return;
      }
      if (!authorizeHost()) {
        document.body.classList.add('question-focus');
        return;
      }
      eyeIcon.setAttribute('aria-pressed', active ? 'true' : 'false');
      eyeIcon.setAttribute('aria-label', active ? 'Show all UI' : 'Hide all other UI');
      eyeIcon.setAttribute('title', active ? 'Show all UI' : 'Hide all other UI');
      window.scrollTo(0, 0);
    };
    app.append(eyeIcon);
  }

  function home() {
    app.appendChild(el('h2', null, 'Choose a round'));
    card('General round', 'Category, then question', () => go('General', general));
    card('Buzzer round', '15 questions', () => go('Buzzer', buzzer));
    card('Rapid fire round', 'One team at a time', () => go('Rapid fire', rapid));
    card('Additional questions', ADDITIONAL_QUESTIONS.length + ' tie-breakers or replacements', () => go('Additional questions', additional));
  }

  function additional() {
    ADDITIONAL_QUESTIONS.forEach(([prompt, answer], i) => {
      const item = el('section', 'additional-item');
      const heading = el('h3', 'additional-question', (i + 1) + '. ' + prompt);
      const answerEl = el('p', 'additional-answer hide', answer);
      const answerBtn = el('button', 'btn blue', 'Show answer', () => {
        const hidden = answerEl.classList.toggle('hide');
        answerBtn.textContent = hidden ? 'Show answer' : 'Hide answer';
      });
      item.append(heading, answerEl, answerBtn);
      app.appendChild(item);
    });
  }

  function general() {
    app.appendChild(el('h2', null, 'Choose a category'));
    Object.keys(GENERAL_QUESTIONS).forEach(cat => {
      const l = items(GENERAL_QUESTIONS[cat], 'G|' + cat, cat);
      card(cat, count(l) + ' of ' + l.length + ' done', () => go(cat, () => {
        app.appendChild(el('h2', null, 'Choose a question number'));
        grid(l, i => go('Q' + (i + 1), () => question(l, i, false)));
      }));
    });
  }

  function buzzer() {
    const groups = Object.keys(BUZZER_QUESTIONS).map(c => items(BUZZER_QUESTIONS[c], 'B|' + c, c));
    const maxLen = Math.max(0, ...groups.map(g => g.length));
    const l = [];
    for (let idx = 0; idx < maxLen; idx++) {
      for (const g of groups) {
        if (idx < g.length) l.push(g[idx]);
      }
    }
    app.appendChild(el('h2', 'buzzer-title', 'Buzzer round'));
    const start = el('button', 'btn blue', 'Start', () => {
      const s = l.findIndex(x => !done[x.key]);
      go('Q' + ((s < 0 ? 0 : s) + 1), () => question(l, s < 0 ? 0 : s, true));
    });
    const row = el('div', 'row');
    row.append(start);
    app.append(row);
  }

  function rapid() {
    app.appendChild(el('h2', null, 'Choose a team'));
    Object.keys(RAPID_QUESTIONS).forEach(team => {
      const l = items(RAPID_QUESTIONS[team], 'R|' + team, team);
      const correct = l.filter(x => rapidResults[x.key] === 'correct').length;
      const pass = l.filter(x => rapidResults[x.key] === 'pass').length;
      const incorrect = l.filter(x => rapidResults[x.key] === 'incorrect').length;
      const left = l.length - correct - pass - incorrect;
      card(team, correct + ' correct · ' + incorrect + ' incorrect · ' + pass + ' pass · ' + left + ' left', () => {
        const s = l.findIndex(x => !rapidResults[x.key]);
        go(team, () => question(l, s < 0 ? 0 : s, true, true));
      });
    });
  }

  stack.push({ title: 'Quiz Host', fn: home });
  render();
})();
