# Budget

A simple monthly budget app built with plain HTML, CSS and JavaScript. Amounts are in Rwandan francs (RWF).

## Features

- **Income:** salary and any other sources. Add, edit and delete.
- **Planned expenses** in two groups: **Recurring** and **This month**. Add, edit, delete, and tick items off when paid.
- **Summary:**
  - **Remaining:** income minus the expenses you've ticked off.
  - **After all planned expenses:** income minus every planned expense.
  - Income, planned, paid so far, still to pay, and a progress bar.
  - Turns red with a warning when planned expenses are more than income.
- **Start new month:** clears "This month" items and unticks recurring ones. Income stays.
- **Export / import backup** as a JSON file.
- **Calculator:** tap the floating button at the bottom right. Works with the keyboard on a laptop (Enter for =, Delete to clear).
- Data saves automatically in your browser (`localStorage`).
- Mobile first and responsive.
- **Light/dark toggle** in the top right. Starts from your device setting and remembers your choice.

## Run it

Open `index.html` in a browser. No install or build step.

Data is saved per browser and per address, so the copy you open on your phone and the one on your laptop keep separate data. Use **Export backup** / **Import backup** to move it between them.
