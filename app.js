(function () {
  const app = document.getElementById('app'), backBtn = document.getElementById('back'), crumb = document.getElementById('crumb');
  const KEY = 'quizHostDone';
  let done = {};
  try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} };
  const stack = [];

  function el(tag, cls, text, fn) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (fn) e.onclick = fn;
    return e;
  }
  function go(title, fn) { stack.push({ title, fn }); render(); }
  function pop() { stack.pop(); render(); }
  function render() {
    backBtn.hidden = stack.length < 2;
    crumb.textContent = stack.map(s => s.title).join(' \u203A ');
    app.innerHTML = '';
    window.scrollTo(0, 0);
    stack[stack.length - 1].fn();
  }
  backBtn.onclick = pop;
  document.getElementById('reset').onclick = () => {
    if (confirm('Clear all "done" marks for a new game?')) { done = {}; save(); render(); }
  };

  // question entry: [question, answer, optionalMediaPath]
  const items = (arr, prefix, cat) => arr.map((x, i) => ({ q: x[0], a: x[1], m: x[2], key: prefix + '|' + i, cat }));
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
    let e;
    if (/\.(mp3|wav|ogg|m4a)$/.test(x)) { e = el('audio'); e.controls = true; }
    else if (/\.(mp4|webm)$/.test(x)) { e = el('video'); e.controls = true; e.playsInline = true; }
    else { e = el('img'); e.alt = ''; }
    e.src = src; e.className = 'media';
    return e;
  }

  function question(list, i, seq) {
    app.innerHTML = '';
    window.scrollTo(0, 0);
    const it = list[i], isDone = !!done[it.key];
    const meta = el('div', 'meta');
    meta.append(el('span', null, it.cat + ' \u00B7 Question ' + (i + 1) + (seq ? ' of ' + list.length : '')));
    if (isDone) meta.append(el('span', 'badge', 'Done'));
    const box = el('div', 'qbox');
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
    app.append(meta, box, ans, el('div', 'row'));
    app.lastChild.append(showBtn);
    const r2 = el('div', 'row');
    if (seq) {
      const prev = el('button', 'btn', 'Previous', () => question(list, i - 1, seq));
      const next = el('button', 'btn', 'Next', () => question(list, i + 1, seq));
      prev.disabled = i === 0; next.disabled = i === list.length - 1;
      r2.append(prev, next);
      app.append(r2);
      app.append(el('div', 'row'));
      app.lastChild.append(doneBtn);
    } else {
      r2.append(doneBtn);
      app.append(r2);
    }
  }

  function home() {
    app.appendChild(el('h2', null, 'Choose a round'));
    card('General round', 'Category, then question', () => go('General', general));
    card('Buzzer round', '20 questions', () => go('Buzzer', buzzer));
    card('Rapid fire round', 'One team at a time', () => go('Rapid fire', rapid));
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
    const l = Object.keys(BUZZER_QUESTIONS).flatMap(c => items(BUZZER_QUESTIONS[c], 'B|' + c, c));
    app.appendChild(el('h2', null, 'Choose a question number'));
    grid(l, i => go('Q' + (i + 1), () => question(l, i, false)));
  }

  function rapid() {
    app.appendChild(el('h2', null, 'Choose a team'));
    Object.keys(RAPID_QUESTIONS).forEach(team => {
      const l = items(RAPID_QUESTIONS[team], 'R|' + team, team);
      card(team, count(l) + ' of ' + l.length + ' done', () => {
        const s = l.findIndex(x => !done[x.key]);
        go(team, () => question(l, s < 0 ? 0 : s, true));
      });
    });
  }

  stack.push({ title: 'Quiz Host', fn: home });
  render();
})();
