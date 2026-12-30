// Entry point: wires up the lists, and loads each part of the page (importing a module sets it up)
import "./theme.js";
import "./calculator.js";
import "./tools.js";
import "./account.js";
import { paidSoFar } from "./budget.js";
import { openItemDialog } from "./item-dialog.js";
import { openPayDialog } from "./pay-dialog.js";
import { state, update } from "./store.js";

// Ask the browser to treat the device copy as permanent, so it isn't cleared to free up space
navigator.storage?.persist?.();

document.querySelectorAll("[data-list]").forEach((section) => {
  const listName = section.dataset.list;
  const findItem = (element) => state[listName].find((item) => item.id === element.closest(".item").dataset.id);

  section.querySelector("[data-add]").addEventListener("click", () => openItemDialog(listName));

  section.addEventListener("click", (event) => {
    if (event.target.closest("[data-edit]")) {
      openItemDialog(listName, findItem(event.target));
      return;
    }
    if (!event.target.matches("[data-paid]")) return;

    // Ticking a bill asks how much was paid; unticking a fully paid bill sets it back to unpaid
    event.preventDefault(); // render() sets the tick from the saved amount
    const bill = findItem(event.target);
    if (bill.amount > 0 && paidSoFar(bill) === bill.amount) {
      update(() => (bill.paidAmount = 0));
    } else {
      openPayDialog(listName, bill);
    }
  });
});

// Close any sheet when tapping the dark backdrop around it
document.querySelectorAll("dialog").forEach((sheet) =>
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) sheet.close();
  })
);
