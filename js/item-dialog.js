// The sheet for adding, editing and deleting an item in any list
import { LIST_LABELS, PLANNED_LISTS } from "./budget.js";
import { state, update } from "./store.js";

const dialog = document.getElementById("item-dialog");
const form = document.getElementById("item-form");
const fields = form.elements;
let editing = null; // { listName, id } — id is null when adding

export function openItemDialog(listName, item = null) {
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
      if (PLANNED_LISTS.includes(listName)) item.paidAmount = 0;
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
