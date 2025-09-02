// --- elements ---
const screen = document.getElementById('screen');
const keyArea = document.getElementById('keyArea');
const historyTape = document.getElementById('historyTape');

// --- calculator state (human-ish names) ---
let stashValue = null;         // number saved before an operation (e.g., 12 + …)
let pendingOperator = null;    // "+", "−", "×", "÷", "%"
let wipeNext = false;          // if true, next digit replaces screen
let lastTyped = null;          // "num" | "op" | "eq" | "util"

// helper: format number for display
function neat(n) {
  if (!isFinite(n)) return '∞';
  const str = Number(n).toString();
  // keep it short but not scientific unless needed
  if (str.length > 14) return Number(n).toExponential(6);
  return str;
}

// helper: read current screen as number
function pullScreen() {
  return Number(screen.textContent.replace(/,/g, ''));
}

// write to screen safely
function pushScreen(text) {
  screen.textContent = text;
}

// clear all
function doAllClear() {
  stashValue = null;
  pendingOperator = null;
  wipeNext = false;
  lastTyped = null;
  pushScreen('0');
  historyTape.textContent = '';
}

// clear last digit / entry
function doClearOne() {
  if (wipeNext) { pushScreen('0'); wipeNext = false; return; }
  const now = screen.textContent;
  if (now.length <= 1) pushScreen('0');
  else pushScreen(now.slice(0, -1));
  lastTyped = 'util';
}

// sign flip
function doFlipSign() {
  const v = pullScreen();
  if (v === 0) return;
  pushScreen(neat(-v));
  lastTyped = 'util';
}

// percent (acts like immediate divide by 100 of the current entry)
function doPercent() {
  const v = pullScreen();
  pushScreen(neat(v / 100));
  lastTyped = 'util';
}

// handle numbers
function typeNumber(digit) {
  if (wipeNext || screen.textContent === '0') {
    pushScreen(String(digit));
    wipeNext = false;
  } else {
    pushScreen(screen.textContent + String(digit));
  }
  lastTyped = 'num';
}

// handle dot
function putDot() {
  if (wipeNext) { pushScreen('0.'); wipeNext = false; lastTyped='num'; return; }
  if (!screen.textContent.includes('.')) {
    pushScreen(screen.textContent + '.');
  }
  lastTyped = 'num';
}

// core math engine
function compute(a, op, b) {
  switch (op) {
    case '+': return a + b;
    case '−': return a - b;
    case '×': return a * b;
    case '÷': return b === 0 ? Infinity : a / b;
    case '%': return a % b;
    default:  return b;
  }
}

// when user presses an operator
function chooseOperator(op) {
  const current = pullScreen();

  if (stashValue === null) {
    stashValue = current;
  } else if (pendingOperator && lastTyped !== 'op') {
    // chain calculation: e.g., 12 + 3 × 4
    const ans = compute(stashValue, pendingOperator, current);
    stashValue = ans;
    pushScreen(neat(ans));
  }

  pendingOperator = op;
  wipeNext = true;
  lastTyped = 'op';
  historyTape.textContent = `${neat(stashValue)} ${op}`;
}

// equals button
function doEquals() {
  if (pendingOperator === null || stashValue === null) return;
  const current = pullScreen();
  const ans = compute(stashValue, pendingOperator, current);

  historyTape.textContent = `${neat(stashValue)} ${pendingOperator} ${neat(current)} =`;
  pushScreen(neat(ans));

  // prepare for next calc
  stashValue = ans;
  pendingOperator = null;
  wipeNext = true;
  lastTyped = 'eq';
}

// --- click handlers ---
keyArea.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;

  const num = btn.getAttribute('data-num');
  const op = btn.getAttribute('data-op');
  const dot = btn.getAttribute('data-dot');
  const fn = btn.getAttribute('data-fn');

  if (num !== null) return typeNumber(num);
  if (dot !== null) return putDot();

  if (op) {
    if (op === '%') return doPercent();
    return chooseOperator(op);
  }

  if (fn) {
    if (fn === 'allClear') return doAllClear();
    if (fn === 'clearOne') return doClearOne();
    if (fn === 'flipSign') return doFlipSign();
    if (fn === 'equals') return doEquals();
  }
});

// --- keyboard support ---
const keyMap = {
  '+': '+', '-': '−', '*': '×', 'x': '×', '/': '÷',
  'Enter': 'eq', '=': 'eq', 'Backspace': 'C', 'Escape': 'AC', '%': '%'
};

window.addEventListener('keydown', (e) => {
  const k = e.key;

  // numbers
  if (/^\d$/.test(k)) { typeNumber(k); return; }
  if (k === '.') { putDot(); return; }

  // operators & functions
  const mapped = keyMap[k];
  if (mapped === '+') return chooseOperator('+');
  if (mapped === '−') return chooseOperator('−');
  if (mapped === '×') return chooseOperator('×');
  if (mapped === '÷') return chooseOperator('÷');
  if (mapped === '%') return doPercent();
  if (mapped === 'C') return doClearOne();
  if (mapped === 'AC') return doAllClear();
  if (mapped === 'eq') return doEquals();
});
