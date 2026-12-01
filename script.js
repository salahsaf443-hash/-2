(() => {
  'use strict';
  const MAX_N = 7; // fib(7) = 41 استدعاء، حد مناسب للعرض
  const CODE = [
    'function fib(n) {',
    '  if (n <= 1) {',
    '    return n;',
    '  }',
    '  return fib(n - 1) + fib(n - 2);',
    '}'
  ];

  const I18N = {
    ar: {
      title: 'تتبّع Fibonacci خطوة بخطوة',
      sub: 'شاهد كيف تتفرّع الاستدعاءات العودية وكيف تعود النتائج للأعلى.',
      play: 'تشغيل', pause: 'إيقاف', next: 'خطوة للأمام', prev: 'خطوة للخلف', reset: 'من البداية',
      nLabel: 'قيمة n', hint: 'من 1 إلى 7', clamped: 'الحد الأقصى 7',
      speed: 'السرعة', codeH: 'الكود', treeH: 'شجرة الاستدعاءات',
      lgWait: 'في الانتظار', lgRun: 'قيد التنفيذ', lgDone: 'اكتمل',
      step: 'الخطوة', lang: 'English',
      intro: 'اضغط «تشغيل» أو «خطوة للأمام» لتبدأ تتبّع الدالة.'
    },
    en: {
      title: 'Fibonacci, step by step',
      sub: 'Watch recursive calls branch out, then see results flow back up.',
      play: 'Play', pause: 'Pause', next: 'Next step', prev: 'Previous', reset: 'Restart',
      nLabel: 'n value', hint: '1 to 7', clamped: 'Max is 7',
      speed: 'Speed', codeH: 'Code', treeH: 'Call tree',
      lgWait: 'Waiting', lgRun: 'Running', lgDone: 'Done',
      step: 'Step', lang: 'العربية',
      intro: 'Press Play or Next step to start tracing the function.'
    }
  };

  const $ = (id) => document.getElementById(id);
  const c = (x) => `<code dir="ltr">${x}</code>`;
  let lang = 'ar', n = 4, idx = -1, playing = false, timer = null, speed = 1;
  let nodes = [], steps = [], root = null;
  const t = (k) => I18N[lang][k];

  // ---- بناء قائمة الخطوات بمحاكاة الدالة مرة واحدة ----
  function build() {
    nodes = []; steps = [];
    const add = (node, kind, line, x = {}) => { steps.push({ node, kind, line, ...x }); return steps.length - 1; };
    const run = (k, parent) => {
      const node = { n: k, kids: [], callStep: 0, doneStep: null, result: null };
      nodes.push(node);
      if (parent) parent.kids.push(node);
      node.callStep = add(node, 'call', 1);
      add(node, 'check', 2);
      if (k <= 1) { node.result = k; node.doneStep = add(node, 'base', 3); return k; }
      add(node, 'left', 5);
      const a = run(k - 1, node);
      add(node, 'right', 5, { a });
      const b = run(k - 2, node);
      node.result = a + b;
      node.doneStep = add(node, 'combine', 5, { a, b });
      return node.result;
    };
    root = run(n, null);
  }

  // ---- رسم الكود والشجرة ----
  function drawCode() {
    $('code').innerHTML = CODE.map((s, i) =>
      `<div class="line" data-line="${i + 1}"><span class="no">${i + 1}</span><span>${s.replace(/</g, '&lt;')}</span></div>`).join('');
  }
  function drawNode(node) {
    const branch = document.createElement('div');
    branch.className = 'branch';
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<span>fib(${node.n})</span><span class="res"></span>`;
    branch.appendChild(card);
    node.branchEl = branch; node.cardEl = card;
    if (node.kids.length) {
      const wrap = document.createElement('div');
      wrap.className = 'children';
      node.kids.forEach((k) => wrap.appendChild(drawNode(k)));
      branch.appendChild(wrap);
      node.wrapEl = wrap;
    }
    return branch;
  }
  function drawTree() {
    const tree = $('tree');
    tree.innerHTML = '';
    tree.appendChild(drawNode(root));
  }

  // ---- نص الشرح ----
  function message(s) {
    const k = s.node.n, ar = lang === 'ar';
    let m;
    switch (s.kind) {
      case 'call':
        m = ar ? `نستدعي ${c(`fib(${k})`)} فيبدأ استدعاء جديد.` : `Call ${c(`fib(${k})`)}: a new call begins.`; break;
      case 'check':
        m = ar ? `نفحص: هل ${c(`${k} &lt;= 1`)}؟ ${k <= 1 ? 'نعم، هذه حالة الأساس.' : 'لا، نحتاج استدعاءين عوديين.'}`
               : `Check: is ${c(`${k} &lt;= 1`)}? ${k <= 1 ? 'Yes, this is the base case.' : 'No, we need two recursive calls.'}`; break;
      case 'base':
        m = ar ? `نرجع ${c(k)} مباشرة، فـ ${c(`fib(${k}) = ${k}`)}، ثم نعود إلى الاستدعاء الأب.`
               : `Return ${c(k)} right away: ${c(`fib(${k}) = ${k}`)}. Control goes back to the parent call.`; break;
      case 'left':
        m = ar ? `نبدأ بالطرف الأول: نستدعي ${c(`fib(${k - 1})`)}.` : `Start with the first half: call ${c(`fib(${k - 1})`)}.`; break;
      case 'right':
        m = ar ? `رجع ${c(`fib(${k - 1})`)} بالقيمة ${c(s.a)}. الآن ننادي ${c(`fib(${k - 2})`)}.`
               : `${c(`fib(${k - 1})`)} returned ${c(s.a)}. Now call ${c(`fib(${k - 2})`)}.`; break;
      default:
        m = ar ? `نجمع ${c(`${s.a} + ${s.b} = ${s.node.result}`)} ونرجع ${c(s.node.result)} إلى ${c(`fib(${k})`)}.`
               : `Add ${c(`${s.a} + ${s.b} = ${s.node.result}`)} and return ${c(s.node.result)} for ${c(`fib(${k})`)}.`;
    }
    if (s === steps[steps.length - 1]) {
      m += ar ? ` ✅ انتهينا: ${c(`fib(${n}) = ${root.result}`)}` : ` ✅ Done: ${c(`fib(${n}) = ${root.result}`)}`;
    }
    return m;
  }

  // ---- تطبيق الحالة الحالية على الواجهة ----
  function render() {
    const s = steps[idx];
    nodes.forEach((nd) => {
      const seen = nd.callStep <= idx;
      const done = nd.doneStep !== null && nd.doneStep <= idx;
      const active = !!s && s.node === nd;
      nd.branchEl.classList.toggle('seen', seen);
      nd.cardEl.classList.toggle('done', done);
      nd.cardEl.classList.toggle('active', active);
      nd.cardEl.classList.toggle('wait', seen && !done && !active);
      nd.cardEl.querySelector('.res').textContent = done ? `= ${nd.result}` : '';
      if (nd.wrapEl) nd.wrapEl.classList.toggle('on', nd.kids[0].callStep <= idx);
    });
    document.querySelectorAll('.line').forEach((el) =>
      el.classList.toggle('on', !!s && +el.dataset.line === s.line));
    $('explain').innerHTML = s ? message(s) : t('intro');
    $('count').textContent = `${t('step')} ${Math.max(idx + 1, 0)} / ${steps.length}`;
    $('prev').disabled = idx < 0;
    $('next').disabled = idx >= steps.length - 1;
    $('playIc').textContent = playing ? '❚❚' : '▶';
    $('playTx').textContent = playing ? t('pause') : t('play');
    if (s) s.node.cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }

  // ---- التحكم ----
  function go(i) { idx = Math.min(Math.max(i, -1), steps.length - 1); render(); }
  function pause() { playing = false; clearTimeout(timer); render(); }
  function tick() {
    if (!playing) return;
    if (idx >= steps.length - 1) { pause(); return; }
    go(idx + 1);
    timer = setTimeout(tick, 1100 / speed);
  }
  function play() {
    if (idx >= steps.length - 1) go(-1);
    playing = true; render();
    timer = setTimeout(tick, 350);
  }
  function restart(newN) {
    pause();
    if (newN) n = newN;
    build(); drawTree(); idx = -1; render();
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('title');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $('lang').textContent = t('lang');
    render();
  }

  $('play').onclick = () => (playing ? pause() : play());
  $('next').onclick = () => { pause(); go(idx + 1); };
  $('prev').onclick = () => { pause(); go(idx - 1); };
  $('reset').onclick = () => restart();
  $('lang').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); };
  $('speed').oninput = (e) => { speed = +e.target.value; $('speedOut').textContent = `${speed}x`; };
  $('nInput').onchange = (e) => {
    let v = Math.round(Number(e.target.value)) || 1;
    const clamped = v > MAX_N || v < 1;
    v = Math.min(Math.max(v, 1), MAX_N);
    e.target.value = v;
    if (clamped) {
      const h = $('hint');
      h.textContent = t('clamped'); h.classList.add('warn');
      setTimeout(() => { h.textContent = t('hint'); h.classList.remove('warn'); }, 2200);
    }
    restart(v);
  };

  drawCode(); build(); drawTree(); applyLang();
})();
