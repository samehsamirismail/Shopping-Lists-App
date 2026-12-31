<img src="public/icon-192.png" alt="" width="96">

# Grocery Budget

A weekly shopping list that keeps you within budget. Write items as fast as on paper, see the total as you go, and check them off in the shop. No account and no ads.

![The list on a computer, with the budget on one side and items by category on the other](docs/screenshots/list-desktop.png)

## Install on your phone

Scan this code with your phone camera. The same code works for iPhone and Android.

<img src="docs/install-qr.png" alt="QR code that opens the Grocery Budget app" width="220">

Or open https://samehsamirismail.github.io/Shopping-Lists-App/

On iPhone:

1. Open the link in Safari.
2. Tap Share, then "Add to Home Screen".
3. Tap "Add".

On Android:

1. Open the link in Chrome.
2. Open the menu, then tap "Install app" or "Add to Home screen".
3. Confirm.

Open the app from its new icon before you make your first list. It installs from the web page, so it is not in the App Store or Google Play. Once it has opened with a connection, it also works offline.

## Screenshots

| Home | Plan | Edit an item |
| --- | --- | --- |
| ![Home screen on a phone](docs/screenshots/home-phone.png) | ![A list grouped by category](docs/screenshots/list-phone.png) | ![Editing price, quantity and category](docs/screenshots/edit-phone.png) |

| Over budget | Shopping | Summary |
| --- | --- | --- |
| ![A warning before going over budget](docs/screenshots/over-budget-phone.png) | ![Checking items off](docs/screenshots/shopping-phone.png) | ![Spent, planned and budget](docs/screenshots/summary-phone.png) |

| All lists | Arabic |
| --- | --- |
| ![Current and finished lists](docs/screenshots/lists-phone.png) | ![The same list in Arabic, right to left](docs/screenshots/list-arabic.png) |

![Home screen on a computer](docs/screenshots/home-desktop.png)

## What it does

- Makes as many lists as you want, each with its own budget
- Reads an item from one line and picks its category
- Updates the list total and the amount left after every change
- Asks before an item takes you over budget, and lets you leave it out for now
- Shows large rows for checking items off, and keeps the screen on while you shop
- Compares budget, plan and actual spending when you finish
- Copies a list for next week with the latest prices
- Works without a connection after the first visit, and can be installed on a phone
- Runs in English and Arabic

### Typing items

| You type | You get |
| --- | --- |
| `Milk 11.50` | 1 at 11.50 |
| `Milk 2 x 11.50` or `2x milk 11.50` | 2 at 11.50 each |
| `Tomatoes 1.5 kg x 6` | 1.5 kg at 6.00 per kg |
| `Coffee ~32` | A guessed price, shown with a dashed tag |
| `Milk` | The last price you entered, if there is one |

Paste several lines to add a whole list at once.

## Your data

Lists are saved in your browser on your device. Nothing is sent to a server, so lists do not sync between devices.

- Clearing browser data deletes your lists. Use Settings to download a backup.
- Safari can delete a site's saved data after 7 days without a visit. Add the app to your home screen before you start using it to avoid this.

## Run it

You need Node.js 22.12 or later.

```bash
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run build` | Check types and build to `dist` |
| `npm run preview` | Serve the build on port 4173 |
| `npm test` | Test the budget rules |
| `npm run test:e2e` | Test the app in Chrome, including offline use and accessibility |
| `npm run screenshots` | Remake the pictures above |

Run `npx playwright install chromium` once before the browser tests, or set `CHROME_PATH` to a Chrome you already have.

To publish, upload `dist` to any static host that uses HTTPS. No server or environment variables are needed. `public/_headers` sets security headers on Cloudflare Pages and Netlify. Other hosts need the same headers in their own settings.

## How it is built

React, TypeScript and Vite, with plain CSS.

```text
src/core/        budget rules: money, reading typed lines, totals, lists
src/components/  price tag, rows, budget header, sheets, fields
src/screens/     home, lists, plan, shop, summary, settings
src/store.ts     saving to the browser
src/i18n.ts      English and Arabic text
e2e/             browser tests and screenshots
```

- Money is stored in halalas and quantities in thousandths, as whole numbers.
- Saved data and backup files are checked before use. If saved data is damaged, the app keeps a copy and says so.
- A Content-Security-Policy in the build blocks inline scripts and all outside addresses.

## Not built yet

- Accounts and sync between devices
- A product catalog with reference prices
- Building a list automatically from the things you usually buy

The Arabic text needs a review by a fluent reader.
