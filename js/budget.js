// The budget's data: its shape, loading older versions, and calculations. No page code here.

// Where budgets were saved before accounts existed; only read once, to move them to the account
const LOCAL_STORAGE_KEY = "budget-app-v1";

export const LIST_LABELS = {
  incomes: "income",
  recurring: "recurring expense",
  monthly: "expense for this month",
  unplanned: "unplanned expense",
};

// Planned expense lists, whose items can be ticked off as paid
export const PLANNED_LISTS = ["recurring", "monthly"];

export function currentMonthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function nextMonthKey(key) {
  const [year, month] = key.split("-").map(Number);
  return currentMonthKey(new Date(year, month)); // month is 1-based, so this is the following month
}

export function defaultState() {
  return { month: currentMonthKey(), incomes: [], recurring: [], monthly: [], unplanned: [] };
}

export function isValidState(data) {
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

// Bills used to be just paid or not; now they keep how much has been paid so far
function withPaidAmount({ paid, ...item }) {
  return { ...item, paidAmount: item.paidAmount ?? (paid ? item.amount : 0) };
}

// Brings budgets and backups saved by older versions up to date
export function withAllLists(data) {
  return {
    ...data,
    recurring: data.recurring.map(withPaidAmount),
    monthly: data.monthly.map(withPaidAmount),
    unplanned: data.unplanned ?? [],
  };
}

// Returns the budget saved in this browser before accounts existed, or null if there isn't one
export function loadLocalBudget() {
  try {
    const data = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY));
    return isValidState(data) && data.incomes.length + data.recurring.length + data.monthly.length > 0
      ? withAllLists(data)
      : null;
  } catch {
    return null;
  }
}

export function clearLocalBudget() {
  localStorage.removeItem(LOCAL_STORAGE_KEY);
}

export function sum(items, amountOf = (item) => item.amount) {
  return items.reduce((total, item) => total + amountOf(item), 0);
}

// Capped at the bill's amount, in case the bill was lowered after paying
export function paidSoFar(bill) {
  return Math.min(bill.paidAmount, bill.amount);
}
