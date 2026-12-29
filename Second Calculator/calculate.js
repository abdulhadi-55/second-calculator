function calculate(expression) {
  const tokens = expression.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[-+*/%]/g) || [];
  if (!expression || tokens.join('') !== expression || expression.length > 256) throw Error('Check expression');
  let i = 0;
  function number(base) {
    const negative = tokens[i] === '-' && ++i;
    let n = Number(tokens[i++]);
    if (!Number.isFinite(n)) throw Error('Complete the expression');
    if (negative) n = -n;
    if (tokens[i] === '%') {
      i++;
      n = n / 100 * base;
    }
    return n;
  }
  function term(base) {
    let value = number(base);
    while (tokens[i] === '*' || tokens[i] === '/') {
      const op = tokens[i++], n = number(1);
      if (op === '/' && !n) throw Error('Cannot divide by zero');
      value = op === '*' ? value * n : value / n;
    }
    return value;
  }
  let value = term(1);
  while (i < tokens.length) {
    const op = tokens[i++];
    if (op !== '+' && op !== '-') throw Error('Check expression');
    value += (op === '+' ? 1 : -1) * term(value);
  }
  if (!Number.isFinite(value)) throw Error('Result out of range');
  return String(Number(value.toPrecision(14)));
}
if (typeof module !== 'undefined') module.exports = calculate;
