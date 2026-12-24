import { saveBudget, signInWithGoogle, signOutUser, watchAuth, watchBudget } from "./firebase.js";

// Where budgets were saved before accounts existed; only read once, to move them to the account
const LOCAL_STORAGE_KEY = "budget-app-v1";
const LIST_LABELS = {
  incomes: "income",
  recurring: "recurring expense",
  monthly: "expense for this month",
  unplanned: "unplanned expense",
};
// Planned expense lists, whose items can be ticked off as paid
const PLANNED_LISTS = ["recurring", "monthly"];

const amountFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

let state = defaultState();
let user = null;
let stopWatchingBudget = null;

// ---------- State ----------

function currentMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function defaultState() {
  return { month: currentMonthKey(), incomes: [], recurring: [], monthly: [], unplanned: [] };
}

function isValidState(data) {
  const isItemList = (list) =>
    Array.isArray(list) &&
    list.every((item) => typeof item.name === "string" && Number.isFinite(item.amount));
  return (
    data &&
    typeof data.month === "string" &&
    isItemList(data.incomes) &&
    isItemList(data.recurring) &&
    isItemList(data.monthly) &&
    isItemList(data.unplanned ?? []) // budgets saved before unplanned expenses existed don't have it
  );
}

// Fills in lists added in later versions, so older budgets and backups still load
function withAllLists(data) {
  return { ...data, unplanned: data.unplanned ?? [] };
}

function loadLocalBudget() {
  try {
    const data = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY));
    return isValidState(data) && data.incomes.length + data.recurring.length + data.monthly.length > 0
      ? withAllLists(data)
      : null;
  } catch {
    return null;
  }
}

function saveState() {
  // Offline, this waits and syncs later; it only fails if the server refuses the write
  saveBudget(user.uid, state).catch((error) => {
    console.error(error);
    alert("Couldn't save your changes. Please reload and try again.");
  });
}

// Ask the browser to treat the device copy as permanent, so it isn't cleared to free up space
navigator.storage?.persist?.();

function update(changes) {
  changes();
  render();
  saveState();
}

// ---------- Helpers ----------

function formatRWF(value) {
  const sign = value < 0 ? "-" : "";
  return `${sign}RWF ${amountFormat.format(Math.abs(value))}`;
}

function sum(items) {
  return items.reduce((total, item) => total + item.amount, 0);
}

function monthLabel(key) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function nextMonthKey(key) {
  const [year, month] = key.split("-").map(Number);
  return currentMonthKey(new Date(year, month)); // month is 1-based, so this is the following month
}

// ---------- Rendering ----------

const itemTemplate = document.getElementById("item-template");

function renderList(listName) {
  const section = document.querySelector(`[data-list="${listName}"]`);
  const ul = section.querySelector("[data-items]");
  const items = state[listName];

  section.querySelector("[data-total]").textContent = formatRWF(sum(items));
  section.querySelector("[data-count]").textContent = items.length || "";
  ul.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = section.dataset.empty ?? "Nothing here yet. Tap + to add one.";
    ul.append(empty);
    return;
  }

  for (const item of items) {
    const li = itemTemplate.content.firstElementChild.cloneNode(true);
    const checkbox = li.querySelector("[data-paid]");
    const avatar = li.querySelector(".avatar");

    li.dataset.id = item.id;
    li.querySelector(".item-name").textContent = item.name;
    li.querySelector(".item-amount").textContent = formatRWF(item.amount);
    li.querySelector("[data-edit]").setAttribute("aria-label", `Edit ${item.name}`);

    if (!PLANNED_LISTS.includes(listName)) {
      checkbox.remove();
      avatar.textContent = item.name.charAt(0).toUpperCase();
      avatar.classList.toggle("is-unplanned", listName === "unplanned");
    } else {
      avatar.remove();
      checkbox.checked = item.paid;
      checkbox.setAttribute("aria-label", `Mark ${item.name} as paid`);
      li.classList.toggle("is-paid", item.paid);
    }
    ul.append(li);
  }
}

function renderSummary() {
  const plannedItems = [...state.recurring, ...state.monthly];
  const income = sum(state.incomes);
  const planned = sum(plannedItems);
  const paid = sum(plannedItems.filter((item) => item.paid));
  const unplanned = sum(state.unplanned);
  const spent = paid + unplanned;
  const remaining = income - spent;
  const afterPlanned = income - planned - unplanned;

  document.getElementById("month-label").textContent = monthLabel(state.month);
  document.getElementById("remaining").textContent = formatRWF(remaining);
  document.getElementById("after-planned").textContent = formatRWF(afterPlanned);
  document.getElementById("total-income").textContent = formatRWF(income);
  document.getElementById("total-planned").textContent = formatRWF(planned);
  document.getElementById("total-paid").textContent = formatRWF(paid);
  document.getElementById("total-unpaid").textContent = formatRWF(planned - paid);
  document.getElementById("total-unplanned").textContent = formatRWF(unplanned);
  document.getElementById("total-spent").textContent = formatRWF(spent);
  const percentPaid = planned ? Math.round((paid / planned) * 100) : 0;
  document.getElementById("progress-bar").style.width = `${percentPaid}%`;
  document.getElementById("progress-text").textContent = `${percentPaid}% paid`;

  const overBudget = afterPlanned < 0;
  document.getElementById("summary").classList.toggle("is-negative", overBudget);
  document.getElementById("warning").hidden = !overBudget;
}

function render() {
  Object.keys(LIST_LABELS).forEach(renderList);
  renderSummary();
}

// ---------- Add / edit dialog ----------

const dialog = document.getElementById("item-dialog");
const form = document.getElementById("item-form");
const fields = form.elements;
let editing = null; // { listName, id } — id is null when adding

function openDialog(listName, item = null) {
  editing = { listName, id: item?.id ?? null };
  document.getElementById("dialog-title").textContent =
    `${item ? "Edit" : "Add"} ${LIST_LABELS[listName]}`;
  fields.name.value = item?.name ?? "";
  fields.amount.value = item?.amount ?? "";
  document.getElementById("dialog-delete").hidden = !item;
  dialog.showModal();
  if (!item) fields.name.focus();
}

form.addEventListener("submit", () => {
  const name = fields.name.value.trim();
  const amount = Math.round(Number(fields.amount.value));
  if (!name || !Number.isFinite(amount)) return;

  const { listName, id } = editing;
  update(() => {
    if (id) {
      Object.assign(state[listName].find((item) => item.id === id), { name, amount });
    } else {
      const item = { id: crypto.randomUUID(), name, amount };
      if (PLANNED_LISTS.includes(listName)) item.paid = false;
      state[listName].push(item);
    }
  });
});

document.getElementById("dialog-cancel").addEventListener("click", () => dialog.close());

document.getElementById("dialog-delete").addEventListener("click", () => {
  const { listName, id } = editing;
  const item = state[listName].find((entry) => entry.id === id);
  if (!confirm(`Delete "${item.name}"?`)) return;

  dialog.close();
  update(() => {
    state[listName] = state[listName].filter((entry) => entry !== item);
  });
});

// ---------- List interactions ----------

document.querySelectorAll("[data-list]").forEach((section) => {
  const listName = section.dataset.list;

  section.querySelector("[data-add]").addEventListener("click", () => openDialog(listName));

  section.addEventListener("click", (event) => {
    if (!event.target.closest("[data-edit]")) return;
    const id = event.target.closest(".item").dataset.id;
    openDialog(listName, state[listName].find((entry) => entry.id === id));
  });

  section.addEventListener("change", (event) => {
    if (!event.target.matches("[data-paid]")) return;
    const id = event.target.closest(".item").dataset.id;
    update(() => {
      state[listName].find((item) => item.id === id).paid = event.target.checked;
    });
  });
});

// ---------- Tools ----------

document.getElementById("new-month").addEventListener("click", () => {
  const next = nextMonthKey(state.month);
  const message =
    `Start ${monthLabel(next)}?\n\n` +
    "This removes all \"This month\" and \"Unplanned\" items and unticks recurring expenses. Income stays the same.";
  if (!confirm(message)) return;

  update(() => {
    state.month = next;
    state.monthly = [];
    state.unplanned = [];
    state.recurring.forEach((item) => (item.paid = false));
  });
});

document.getElementById("export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `budget-${state.month}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
});

document.getElementById("import").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  event.target.value = ""; // allow importing the same file again
  if (!file) return;

  try {
    const data = JSON.parse(await file.text());
    if (!isValidState(data)) throw new Error("Invalid backup");
    if (confirm("Replace your current budget with this backup?")) {
      update(() => (state = withAllLists(data)));
    }
  } catch {
    alert("That file isn't a valid budget backup.");
  }
});

// ---------- Account ----------

const signInError = document.getElementById("sign-in-error");

function showView(view) {
  document.body.dataset.auth = view; // "loading", "signed-out" or "signed-in"
}

function handleBudget(data, fromCache) {
  if (data === null) {
    // The device copy may just not have synced yet; only the server can say there's no budget
    if (fromCache) return;

    // First sign-in on this account: offer to move a budget saved in this browser before accounts
    const local = loadLocalBudget();
    if (local && confirm("Upload the budget saved in this browser to your account?")) {
      state = local;
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } else {
      state = defaultState();
    }
    saveState();
  } else if (isValidState(data)) {
    state = withAllLists(data);
  }
  render();
  showView("signed-in");
}

function handleBudgetError(error) {
  console.error(error);
  alert("Couldn't load your budget. Please check your connection and reload.");
}

watchAuth((signedInUser) => {
  stopWatchingBudget?.();
  stopWatchingBudget = null;
  user = signedInUser;

  if (!user) {
    state = defaultState();
    showView("signed-out");
    return;
  }

  document.getElementById("user-email").textContent = user.email;
  showView("loading");
  stopWatchingBudget = watchBudget(user.uid, handleBudget, handleBudgetError);
});

document.getElementById("sign-in").addEventListener("click", async () => {
  signInError.hidden = true;
  try {
    await signInWithGoogle();
  } catch (error) {
    if (error.code === "auth/popup-closed-by-user" || error.code === "auth/cancelled-popup-request") return;
    console.error(error);
    signInError.textContent =
      error.code === "auth/popup-blocked"
        ? "Your browser blocked the sign-in window. Allow pop-ups for this site and try again."
        : "Sign-in didn't work. Please try again.";
    signInError.hidden = false;
  }
});

document.getElementById("sign-out").addEventListener("click", () => signOutUser());

// ---------- Theme ----------

const THEME_KEY = "budget-theme";
const themeToggle = document.getElementById("theme-toggle");
const systemDark = matchMedia("(prefers-color-scheme: dark)");

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} mode`);
}

themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});

// Follow the device setting until a theme has been picked with the toggle
systemDark.addEventListener("change", (event) => {
  if (!localStorage.getItem(THEME_KEY)) applyTheme(event.matches ? "dark" : "light");
});

applyTheme(document.documentElement.dataset.theme);

// ---------- Calculator ----------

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

// Close either sheet when tapping the dark backdrop around it
[dialog, calcDialog].forEach((sheet) =>
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) sheet.close();
  })
);
