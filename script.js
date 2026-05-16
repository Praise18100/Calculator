(() => {
  let current   = '0';
  let operator  = null;
  let previous  = null;
  let justCalc  = false;
  let hasDecimal= false;

  const mainEl  = document.getElementById('main');
  const exprEl  = document.getElementById('expr');
  const calcEl  = document.getElementById('calc');

  function render(showResult = false) {
    const len = current.length;
    mainEl.className = 'display-main' +
      (len > 14 ? ' xsmall' : len > 9 ? ' small' : '') +
      (showResult ? ' result' : '');
    mainEl.innerHTML = formatNum(current) + '<span class="cursor"></span>';
  }

  function formatNum(str) {
    if (str === 'Error') return 'Error';
    const [int, dec] = str.split('.');
    const formatted  = Number(int).toLocaleString('en-US');
    return dec !== undefined ? formatted + '.' + dec : formatted;
  }

  function setExpr(str) { exprEl.textContent = str; }

  function inputDigit(d) {
    if (justCalc) { current = d; justCalc = false; hasDecimal = false; }
    else if (current === '0' && d !== '.') { current = d; }
    else if (current.length >= 16) return;
    else current += d;
    render();
  }

  function inputDot() {
    if (justCalc) { current = '0.'; justCalc = false; hasDecimal = true; return; }
    if (hasDecimal) return;
    current += '.';
    hasDecimal = true;
    render();
  }

  function inputOp(op) {
    if (current === 'Error') return;
    if (operator && !justCalc) calculate(false);
    previous  = parseFloat(current);
    operator  = op;
    justCalc  = true;
    hasDecimal= false;
    setExpr(`${formatNum(current)} ${op}`);
    highlightOp(op);
    render();
  }

  function calculate(final = true) {
    if (!operator || previous === null) return;
    const a = previous, b = parseFloat(current);
    let result;
    switch (operator) {
      case '+': result = a + b; break;
      case '−': result = a - b; break;
      case '×': result = a * b; break;
      case '÷':
        if (b === 0) { current = 'Error'; setExpr(''); operator = null; previous = null; render(); shake(); return; }
        result = a / b;
        break;
    }
    if (!isFinite(result)) { current = 'Error'; setExpr(''); operator = null; previous = null; render(); shake(); return; }
    if (final) setExpr(`${formatNum(String(a))} ${operator} ${formatNum(String(b))} =`);
    current   = String(parseFloat(result.toPrecision(14)));
    hasDecimal= current.includes('.');
    operator  = final ? null : operator;
    previous  = final ? null : result;
    justCalc  = true;
    clearOpHighlight();
    render(final);
  }

  function clear() {
    current = '0'; operator = null; previous = null;
    justCalc = false; hasDecimal = false;
    setExpr(''); clearOpHighlight(); render();
  }

  function sign() {
    if (current === '0' || current === 'Error') return;
    current = current.startsWith('-') ? current.slice(1) : '-' + current;
    render();
  }

  function percent() {
    if (current === 'Error') return;
    current = String(parseFloat(current) / 100);
    hasDecimal = current.includes('.');
    render();
  }

  function backspace() {
    if (justCalc || current === 'Error') { clear(); return; }
    if (current.length === 1 || (current.length === 2 && current[0] === '-')) { current = '0'; hasDecimal = false; }
    else {
      if (current.slice(-1) === '.') hasDecimal = false;
      current = current.slice(0, -1);
    }
    render();
  }

  function highlightOp(op) {
    clearOpHighlight();
    calcEl.querySelectorAll('.btn.op').forEach(b => {
      if (b.dataset.val === op) b.classList.add('active-op');
    });
  }
  function clearOpHighlight() {
    calcEl.querySelectorAll('.btn.op').forEach(b => b.classList.remove('active-op'));
  }

  function shake() {
    const d = document.getElementById('display');
    d.classList.remove('shake');
    void d.offsetWidth;
    d.classList.add('shake');
  }

  function ripple(btn, e) {
    const rect = btn.getBoundingClientRect();
    const x = ((e.clientX || rect.left + rect.width / 2) - rect.left) / rect.width * 100;
    const y = ((e.clientY || rect.top + rect.height / 2) - rect.top) / rect.height * 100;
    btn.style.setProperty('--rx', x + '%');
    btn.style.setProperty('--ry', y + '%');
  }

  function flashBtn(btn) {
    btn.classList.remove('flash');
    void btn.offsetWidth;
    btn.classList.add('flash');
  }

  calcEl.addEventListener('pointerdown', e => {
    const btn = e.target.closest('.btn');
    if (!btn) return;
    ripple(btn, e);
    dispatch(btn.dataset.action, btn.dataset.val);
  });

  function dispatch(action, val) {
    switch (action) {
      case 'digit':   inputDigit(val); break;
      case 'dot':     inputDot();      break;
      case 'op':      inputOp(val);    break;
      case 'equals':  calculate(true); break;
      case 'clear':   clear();         break;
      case 'sign':    sign();          break;
      case 'percent': percent();       break;
      case 'back':    backspace();     break;
    }
  }

  const keyMap = {
    '0':'digit:0','1':'digit:1','2':'digit:2','3':'digit:3','4':'digit:4',
    '5':'digit:5','6':'digit:6','7':'digit:7','8':'digit:8','9':'digit:9',
    '.':'dot',',':'dot',
    '+':'op:+','-':'op:−','*':'op:×','/':'op:÷','x':'op:×','X':'op:×',
    'Enter':'equals','=':'equals',
    'Backspace':'back','Delete':'back',
    'Escape':'clear','c':'clear','C':'clear',
    '%':'percent',
  };

  document.addEventListener('keydown', e => {
    const mapped = keyMap[e.key];
    if (!mapped) return;
    e.preventDefault();
    const [action, val] = mapped.split(':');
    dispatch(action, val);

    let selector = '';
    if (action === 'digit')    selector = `[data-action="digit"][data-val="${val}"]`;
    else if (action === 'op')  selector = `[data-action="op"][data-val="${val}"]`;
    else if (action === 'dot') selector = `[data-action="dot"]`;
    else if (action === 'equals')  selector = `[data-action="equals"]`;
    else if (action === 'clear')   selector = `[data-action="clear"]`;
    else if (action === 'percent') selector = `[data-action="percent"]`;

    if (selector) {
      const btn = calcEl.querySelector(selector);
      if (btn) { btn.classList.add('active'); setTimeout(() => btn.classList.remove('active'), 100); flashBtn(btn); }
    }
  });

  const style = document.createElement('style');
  style.textContent = '.btn.active { transform: scale(.94) !important; background: var(--btn-active) !important; }';
  document.head.appendChild(style);

  render();
})();