// The sheet for recording a payment on a bill, in full or in part
import { paidSoFar } from "./budget.js";
import { amountFormat, formatRWF } from "./format.js";
import { state, update } from "./store.js";

const dialog = document.getElementById("pay-dialog");
const form = document.getElementById("pay-form");
let paying = null; // { listName, id }

// Looked up again on save, as the budget may have synced from another device meanwhile
function payingBill() {
  return state[paying.listName].find((bill) => bill.id === paying.id);
}

export function openPayDialog(listName, bill) {
  paying = { listName, id: bill.id };
  const paid = paidSoFar(bill);
  document.getElementById("pay-title").textContent = `Pay ${bill.name}`;
  document.getElementById("pay-status").textContent =
    paid > 0
      ? `${formatRWF(paid)} of ${amountFormat.format(bill.amount)} paid · ${amountFormat.format(bill.amount - paid)} left`
      : `${formatRWF(bill.amount)} to pay`;
  form.elements.amount.value = bill.amount - paid;
  document.getElementById("pay-reset").hidden = paid === 0;
  dialog.showModal();
}

form.addEventListener("submit", () => {
  const amount = Math.round(Number(form.elements.amount.value));
  const bill = payingBill();
  if (!bill || !(amount > 0)) return;
  // Paying more than what's left counts as paid in full
  update(() => (bill.paidAmount = Math.min(paidSoFar(bill) + amount, bill.amount)));
});

document.getElementById("pay-cancel").addEventListener("click", () => dialog.close());

document.getElementById("pay-reset").addEventListener("click", () => {
  const bill = payingBill();
  dialog.close();
  if (bill) update(() => (bill.paidAmount = 0));
});
