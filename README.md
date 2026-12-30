# Budget

A simple monthly budget app built with plain HTML, CSS and JavaScript, with Firebase for sign-in and sync. Amounts are in Rwandan francs (RWF).

## Features

- **Income:** salary and any other sources. Add, edit and delete.
- **Planned expenses** in two groups: **Recurring** and **This month**. Add, edit, delete, and tick items off when paid. Ticking asks how much you paid, so you can pay a bill in parts and see what's left on it; tapping a fully paid bill unticks it.
- **Unplanned expenses:** spending you didn't plan for. Counted as spent straight away (no tick needed).
- **Summary:**
  - **Money left now:** income minus what you've spent (what you've paid on bills, including part payments, plus unplanned spending).
  - **Bills paid:** how much of your planned expenses you've paid, with a progress bar and what's still to go.
  - **Income** and **Spent** (with how much of it was unplanned).
  - Turns red with a warning when expenses (all bills plus unplanned spending) are more than income.
- **Start new month:** clears "This month" and "Unplanned" items and unticks recurring ones. Income stays.
- **Export / import backup** as a JSON file.
- **Calculator:** tap the floating button at the bottom right. Works with the keyboard on a laptop (Enter for =, Delete to clear).
- **Sign in with Google.** Your budget is saved to your account (Firestore) and syncs across devices. Works offline and syncs when you're back online.
- Mobile first and responsive.
- **Light/dark toggle** in the top right. Starts from your device setting and remembers your choice.

## Project structure

No build step: the browser loads these files as they are.

```
index.html          the page
css/
  base.css          colours, fonts, buttons and sheets shared by every screen
  sign-in.css       loading and sign-in screens
  app.css           the signed-in app: header, summary, lists and items
  calculator.css    calculator button and sheet
js/
  main.js           entry point: loads every part and wires up the lists
  budget.js         the budget's data: its shape, older versions, totals (no page code)
  format.js         money and month formatting
  store.js          the budget on screen; every change goes through update()
  render.js         draws the lists and the summary card
  item-dialog.js    add / edit / delete sheet
  pay-dialog.js     record a payment sheet
  tools.js          new month, export and import
  account.js        sign-in and loading the budget
  theme.js          light/dark toggle
  calculator.js     calculator
  firebase.js       Firebase setup, sign-in and saving
```

## Run it locally

Firebase sign-in doesn't work from a `file://` page, so serve the folder:

```
python -m http.server 5500 --bind 127.0.0.1
```

Then open http://localhost:5500 (use `localhost`, not `127.0.0.1`: only `localhost` is allowed for sign-in by default).

## Logo and SEO

- `icons/logo.svg` is the logo and favicon. The PNGs in `icons/` (home-screen icons and the 1200×630 link-preview image `og-image.png`) are made from it.
- `index.html` has the page title, description, canonical URL, and Open Graph / Twitter tags for link previews. They point at the hosted address `https://budget-app-8acb8.web.app`; update them if that changes.
- `manifest.webmanifest` lets you add the app to your phone's home screen. `robots.txt` allows search engines.

## Firebase

- Project: `budget-app-8acb8`. Config is in `js/firebase.js`; it isn't secret.
- Each user's budget is one document at `budgets/{userId}`.
- `firestore.rules` makes sure only the signed-in owner can read or write their budget. Deploy changes with `firebase deploy --only firestore:rules`, or paste the file into Firestore → Rules in the Firebase console.
- `firebase.json` / `.firebaserc` are set up for Firebase Hosting: `firebase deploy --only hosting`.
