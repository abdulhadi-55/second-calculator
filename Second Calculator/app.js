const byId = id => document.getElementById(id);
const screenEl = byId('screen'), formula = byId('formula'), panel = byId('panel');
let input = '', previous = '', done = false, revision = 0;
let records = [];
try { records = JSON.parse(localStorage.getItem('mint-history') || '[]'); } catch {}
function save() {
  try { localStorage.setItem('mint-history', JSON.stringify(records)); } catch {}
}
function pretty(s) {
  return s.replaceAll('*','×').replaceAll('/','÷').replaceAll('-','−');
}
function render(error) {
  formula.textContent = error ? pretty(input) : previous;
  screenEl.textContent = error || pretty(input) || '0';
  screenEl.style.fontSize = error ? '18px' : '54px';
  while (screenEl.scrollWidth > screenEl.clientWidth && parseInt(screenEl.style.fontSize)>22)
    screenEl.style.fontSize = parseInt(screenEl.style.fontSize)-2+'px';
  screenEl.scrollLeft = screenEl.scrollWidth;
  formula.scrollLeft = formula.scrollWidth;
}
async function press(key) {
  const id = ++revision;
  if (key === '=') {
    if (!input || done) return;
    try {
      let result;
      if (location.protocol === 'file:') result = calculate(input);
      else {
        try {
          const response = await fetch('/api/calculate?q='+encodeURIComponent(input));
          const data = await response.json();
          result = data.result;
        } catch {}
        if (typeof result !== 'string') result = calculate(input);
      }
      if (id !== revision) return;
      records.unshift([input,result]);
      records.length = Math.min(records.length,30);
      save();
      previous = pretty(input)+' =';
      input = result;
      done = true;
      render();
    } catch (error) { if (id === revision) render(error.message); }
    return;
  }
  if (done && /[0-9.]/.test(key)) input = '';
  done = false;
  previous = '';
  const last = input.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?%?$/)?.[0] || '';
  const prefix = input.slice(0,input.length-last.length);
  if (key === 'AC') input = '';
  else if (key === '⌫') input = input.slice(0,-1).replace(/e[+-]?$/,'');
  else if (key === '±') {
    if (/(^|[+*/-])-$/.test(prefix)) input = prefix.slice(0,-1)+last;
    else input = prefix+'-'+last;
  } else if (key === '%') {
    if (last && !last.endsWith('%')) input += '%';
  } else if ('+-*/'.includes(key)) {
    if (last) input += key;
    else if (key === '-' && (!input || /[*/]$/.test(input))) input += '-';
    else if (input && input !== '-') input = input.replace(/[+*/-]+$/,key);
  } else if (!last.endsWith('%') && !last.includes('e') && input.length < 250) {
    if (key === '.') {
      if (!last.includes('.')) input += last ? '.' : '0.';
    } else input = (last === '0' ? prefix : input)+key;
  }
  render();
}
byId('keys').onclick = e => {
  if (e.target.tagName === 'BUTTON') {
    const k = e.target.textContent;
    press(({'÷':'/','×':'*','−':'-'})[k] || k);
  }
};
byId('sign').onclick = () => press('±');
function showHistory(open) {
  panel.hidden = !open;
  byId('historyButton').setAttribute('aria-expanded',String(open));
  byId('historyButton').lastChild.textContent = open ? 'Close' : 'History';
  const list = byId('list');
  list.replaceChildren();
  if (!records.length) list.appendChild(document.createElement('p')).textContent = 'Your calculations will appear here.';
  for (const [expression,result] of records) {
    const row = document.createElement('button');
    row.appendChild(document.createElement('small')).textContent = pretty(expression)+' =';
    row.append(pretty(result));
    row.onclick = () => {
      revision++;
      input = result;
      previous = pretty(expression)+' =';
      done = true;
      showHistory(false);
      render();
    };
    list.append(row);
  }
}
byId('historyButton').onclick = () => showHistory(panel.hidden);
byId('clear').onclick = () => { records = []; save(); showHistory(true); };
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!panel.hidden) {
    if (e.key === 'Escape') showHistory(false);
    return;
  }
  if (e.key === 'Enter' && e.target.matches('button:focus-visible')) return;
  const k = ({Enter:'=',Backspace:'⌫',Escape:'AC',Delete:'AC',x:'*'})[e.key] || e.key;
  if (/^([0-9.+*/%=-]|AC|⌫)$/.test(k)) { e.preventDefault(); press(k); }
});
window.addEventListener('resize',()=>render());
// Mode switch and scientific controls
const card = document.querySelector('.calculator');
const modes = document.createElement('div');
modes.className = 'modes';
modes.innerHTML = '<button type="button" data-mode="normal" aria-pressed="true">Normal</button><button type="button" data-mode="scientific" aria-pressed="false">Scientific</button>';
card.querySelector('header').after(modes);
const layout = document.createElement('div');
layout.className = 'key-layout';
const keys = byId('keys');
keys.before(layout);
layout.append(keys);
const science = document.createElement('div');
science.id = 'science';
science.hidden = true;
science.innerHTML = '<button type="button" data-fn="angle">DEG</button><button type="button" data-fn="sin">sin</button><button type="button" data-fn="cos">cos</button><button type="button" data-fn="tan">tan</button><button type="button" data-fn="ln">ln</button><button type="button" data-fn="log">log</button><button type="button" data-fn="sqrt">√x</button><button type="button" data-fn="square">x²</button><button type="button" data-fn="inverse">1/x</button><button type="button" data-fn="abs">|x|</button><button type="button" data-fn="pi">π</button><button type="button" data-fn="e">e</button>';
layout.prepend(science);
modes.onclick = event => {
  const mode = event.target.dataset.mode;
  if (!mode) return;
  science.hidden = mode !== 'scientific';
  card.classList.toggle('scientific', mode === 'scientific');
  modes.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  render();
};
let degrees = true;
const scientificResult = (fn, x) => { const a = degrees ? x * Math.PI / 180 : x; return ({sin: Math.sin(a), cos: Math.cos(a), tan: Math.tan(a), ln: Math.log(x), log: Math.log10(x), sqrt: Math.sqrt(x), square: x * x, inverse: 1 / x, abs: Math.abs(x)})[fn]; };
const applyScientific = fn => { try { const old = input || '0'; const x = Number(calculate(old)); const value = scientificResult(fn, x); if (!Number.isFinite(value)) throw Error('Invalid input'); const result = String(Number(value.toPrecision(12))); records.unshift([fn + '(' + old + ')', result]); records.length = Math.min(records.length, 30); save(); previous = fn + '(' + pretty(old) + ') ='; input = result; done = true; revision++; render(); } catch (error) { render('Invalid input'); } };
science.onclick = event => { const fn = event.target.dataset.fn; if (!fn) return; if (fn === 'angle') { degrees = !degrees; event.target.textContent = degrees ? 'DEG' : 'RAD'; return; } if (fn === 'pi' || fn === 'e') { const value = String(fn === 'pi' ? Math.PI : Math.E); input = !done && '+-*/'.includes(input.slice(-1)) ? input + value : value; previous = ''; done = false; revision++; render(); return; } applyScientific(fn); };
