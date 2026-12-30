// The calculator sheet, opened from the floating button
const calcDialog = document.getElementById("calc-dialog");
const calcExprEl = document.getElementById("calc-expr");
const calcResultEl = document.getElementById("calc-result");
const calcFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const OPERATORS = "+-*/";
const OPERATOR_SYMBOLS = { "+": " + ", "-": " − ", "*": " × ", "/": " ÷ " };
let calcExpr = "";

// Evaluates e.g. "1200+300*2" with × and ÷ before + and −. Returns null if incomplete.
function evaluate(expr) {
  const tokens = expr.match(/\d*\.?\d+|\d+\.|[+\-*/]/g);
  if (!tokens) return null;
  if (OPERATORS.includes(tokens.at(-1))) tokens.pop();
  if (tokens[0] === "-") tokens.unshift("0");

  // First pass: multiply and divide
  const terms = [Number(tokens[0])];
  for (let i = 1; i < tokens.length; i += 2) {
    const [op, value] = [tokens[i], Number(tokens[i + 1])];
    if (op === "*") terms.push(terms.pop() * value);
    else if (op === "/") terms.push(terms.pop() / value);
    else terms.push(op, value);
  }

  // Second pass: add and subtract
  let result = terms[0];
  for (let i = 1; i < terms.length; i += 2) {
    result = terms[i] === "+" ? result + terms[i + 1] : result - terms[i + 1];
  }
  return result;
}

function renderCalc() {
  const result = evaluate(calcExpr);
  calcExprEl.textContent = calcExpr.replace(/[+\-*/]/g, (op) => OPERATOR_SYMBOLS[op]);
  calcResultEl.textContent =
    result === null ? "0" : Number.isFinite(result) ? calcFormat.format(result) : "Can't divide by 0";
}

function pressCalcKey(key) {
  const last = calcExpr.at(-1) ?? "";
  const currentNumber = calcExpr.split(/[+\-*/]/).at(-1);

  if (key === "C") {
    calcExpr = "";
  } else if (key === "Backspace") {
    calcExpr = calcExpr.slice(0, -1);
  } else if (key === "=") {
    const result = evaluate(calcExpr);
    if (result !== null && Number.isFinite(result)) calcExpr = String(Math.round(result * 100) / 100);
  } else if (OPERATORS.includes(key)) {
    if (!calcExpr && key !== "-") return;
    calcExpr = OPERATORS.includes(last) ? calcExpr.slice(0, -1) + key : calcExpr + key;
  } else if (key === ".") {
    if (!currentNumber.includes(".")) calcExpr += key;
  } else if (/^\d$/.test(key)) {
    calcExpr += key;
  }
  renderCalc();
}

document.getElementById("calc-open").addEventListener("click", () => {
  renderCalc();
  calcDialog.showModal();
});

document.getElementById("calc-keys").addEventListener("click", (event) => {
  const button = event.target.closest("[data-key]");
  if (button) pressCalcKey(button.dataset.key);
});

// Keyboard support on laptop
calcDialog.addEventListener("keydown", (event) => {
  const key = event.key === "Enter" ? "=" : event.key === "Delete" ? "C" : event.key;
  if (/^[\d.+\-*/=]$/.test(key) || key === "Backspace" || key === "C") {
    event.preventDefault();
    pressCalcKey(key);
  }
});
