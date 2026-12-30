// Draws the budget on the page: the four lists and the summary card
import { LIST_LABELS, PLANNED_LISTS, paidSoFar, sum } from "./budget.js";
import { amountFormat, formatRWF, monthLabel } from "./format.js";

const itemTemplate = document.getElementById("item-template");

function renderList(state, listName) {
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
      const paid = paidSoFar(item);
      const isPaid = item.amount > 0 && paid === item.amount;
      const isPartlyPaid = paid > 0 && !isPaid;

      checkbox.checked = isPaid;
      checkbox.indeterminate = isPartlyPaid;
      checkbox.setAttribute("aria-label", isPaid ? `Mark ${item.name} as unpaid` : `Record a payment for ${item.name}`);
      li.classList.toggle("is-paid", isPaid);

      const progress = li.querySelector(".item-progress");
      progress.hidden = !isPartlyPaid;
      if (isPartlyPaid) {
        progress.querySelector(".item-note").textContent =
          `${amountFormat.format(paid)} paid · ${amountFormat.format(item.amount - paid)} left`;
        progress.querySelector(".item-bar span").style.width = `${(paid / item.amount) * 100}%`;
      }
    }
    ul.append(li);
  }
}

function renderSummary(state) {
  const bills = [...state.recurring, ...state.monthly]; // planned expenses
  const income = sum(state.incomes);
  const billsTotal = sum(bills);
  const billsPaid = sum(bills, paidSoFar);
  const billsToGo = billsTotal - billsPaid;
  const unplanned = sum(state.unplanned);
  const spent = billsPaid + unplanned;
  const leftNow = income - spent;
  const afterBills = income - billsTotal - unplanned;
  const overBudget = afterBills < 0;
  const setText = (id, text) => (document.getElementById(id).textContent = text);

  setText("month-label", monthLabel(state.month));
  setText("left-now", formatRWF(leftNow));

  setText("bills-paid", formatRWF(billsPaid));
  setText("bills-total", amountFormat.format(billsTotal));
  setText(
    "bills-left",
    billsTotal === 0 ? "No bills added yet" : billsToGo > 0 ? `${formatRWF(billsToGo)} to go` : "All bills paid"
  );
  document.getElementById("progress-bar").style.width = billsTotal ? `${(billsPaid / billsTotal) * 100}%` : "0";

  setText("total-income", formatRWF(income));
  setText("total-spent", formatRWF(spent));
  setText("spent-note", unplanned > 0 ? `incl. ${amountFormat.format(unplanned)} unplanned` : "");

  document.getElementById("summary").classList.toggle("is-negative", overBudget);
  document.getElementById("warning").hidden = !overBudget;
}

export function render(state) {
  Object.keys(LIST_LABELS).forEach((listName) => renderList(state, listName));
  renderSummary(state);
}
