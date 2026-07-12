# Monopoly Banker

A digital banker for a physical Monopoly game. One device (phone or tablet) acts as
the bank. Players keep printed QR "bank cards"; the board's spaces get their own
printed QR codes. The banker scans a player's card, then scans the space they
landed on, and the app handles the money — rent, purchases, taxes, Chance/Community
Chest, houses/hotels, mortgages, and bankruptcy.

No backend, no accounts, no internet dependency during play: everything runs
client-side and is saved to the browser's local storage as you go.

## How a turn works

1. Open **Scan**, scan (or manually pick) the player whose turn it is.
2. If they're in Jail, resolve that first (pay $50, use a card, or roll doubles).
3. Scan the board space they landed on.
   - **Unowned property/railroad/utility** → Buy or Decline (with an optional
     auction house-rule).
   - **Owned by someone else** → rent is calculated automatically (including
     monopoly double-rent, houses/hotels, railroad count, and utility dice
     multiplier) and charged.
   - **Tax** → charged to the bank (optionally feeding the Free Parking pot).
   - **Chance / Community Chest** → draws the next card from a shuffled 16-card
     deck and applies money effects automatically; physical moves (advance to X,
     go back 3, go to jail) are called out so you can move the token.
   - **Go To Jail / Free Parking / Go** → one-tap resolution.
4. If a player can't cover a charge, the app walks the banker through mortgaging
   properties / selling houses to raise cash, or declaring bankruptcy (which
   transfers all remaining cash and properties to the creditor, or back to the
   bank if the debt wasn't owed to another player).

Other screens:

- **Players** — everyone's cash, properties, net worth, and a full transaction log.
- **Board** — every property/railroad/utility with owner, houses, and mortgage
  status; build/sell houses and mortgage/unmortgage from here too.
- **Parking** — a configurable prize wheel for Free Parking, plus an optional
  accumulating pot fed by taxes/fines.
- **Setup** — add players, set starting cash, toggle house rules, start/reset
  the game.
- **Print** — a printable sheet of QR codes: one per player, and one for every
  board space (property, railroad, utility, tax, Chance, Community Chest, Go,
  Jail, Free Parking, Go To Jail). Cut them out, tape the space cards near the
  matching squares on your physical board, and hand each player their card.

## Running locally

```bash
npm install
npm run dev
```

Camera scanning requires the page to be served over HTTPS (or `localhost`) and
camera permission granted by the browser. If the camera isn't available or
isn't reliable at the table, every scan step has a manual picker fallback.

## Deploying

This is a static Vite app — `npm run build` produces `dist/`, which is what
`netlify.toml` points Netlify at. Connect the GitHub repo to Netlify and it will
build and deploy on every push.
