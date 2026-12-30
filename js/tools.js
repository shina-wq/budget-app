// The buttons under the lists: start a new month, export and import a backup
import { isValidState, nextMonthKey, withAllLists } from "./budget.js";
import { monthLabel } from "./format.js";
import { setState, state, update } from "./store.js";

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
    state.recurring.forEach((item) => (item.paidAmount = 0));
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
      update(() => setState(withAllLists(data)));
    }
  } catch {
    alert("That file isn't a valid budget backup.");
  }
});
