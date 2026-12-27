# Budget

A simple monthly budget app built with plain HTML, CSS and JavaScript, with Firebase for sign-in and sync. Amounts are in Rwandan francs (RWF).

## Features

- **Income:** salary and any other sources. Add, edit and delete.
- **Planned expenses** in two groups: **Recurring** and **This month**. Add, edit, delete, and tick items off when paid.
- **Unplanned expenses:** spending you didn't plan for. Counted as spent straight away (no tick needed).
- **Summary:**
  - **Money left now:** income minus what you've spent (ticked-off bills plus unplanned spending).
  - **After all bills are paid:** income minus every bill and unplanned expense.
  - **Bills paid:** how much of your planned expenses you've paid, with a progress bar and what's still to go.
  - **Income** and **Spent** (with how much of it was unplanned).
  - Turns red with a warning when expenses are more than income.
- **Start new month:** clears "This month" and "Unplanned" items and unticks recurring ones. Income stays.
- **Export / import backup** as a JSON file.
- **Calculator:** tap the floating button at the bottom right. Works with the keyboard on a laptop (Enter for =, Delete to clear).
- **Sign in with Google.** Your budget is saved to your account (Firestore) and syncs across devices. Works offline and syncs when you're back online.
- Mobile first and responsive.
- **Light/dark toggle** in the top right. Starts from your device setting and remembers your choice.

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

- Project: `budget-app-8acb8`. Config is in `firebase.js`; it isn't secret.
- Each user's budget is one document at `budgets/{userId}`.
- `firestore.rules` makes sure only the signed-in owner can read or write their budget. Deploy changes with `firebase deploy --only firestore:rules`, or paste the file into Firestore → Rules in the Firebase console.
- `firebase.json` / `.firebaserc` are set up for Firebase Hosting: `firebase deploy --only hosting`.
