# BOS Quartermaster field guide

Open **INV → BOS** or tap the Caps balance. On G2, use **INV → HOLO → BOS QUARTERMASTER**. Scroll to an item, select it to inspect the price, effect and quantity, then move from BACK to CONFIRM. The first press never spends Caps. Choose NEXT to cycle through the permanent store, Wasteland Exchange and PACK. The phone also has a LEDGER view.

![The Quartermaster and a Buffout detail with insufficient funds](images/quartermaster.png)

*Chromium editor at 410 pixels wide, version 0.13.0. This is a browser capture.*

## What Caps buy

A side quest earns 10 Caps, a main quest 25, a focus session 15 and a daily OBJECTIVE 5 before Saver. A 15-Cap consumable costs one focus session or three regular check-ins. A 75-Cap special order costs three main quests. Prices are initial playtest values. Caps have no cash value.

| Shelf | Items | Use |
| --- | --- | --- |
| Medical Supplies | Buffout and Mentats, 15 each | +2 Strength or Intelligence respectively for 30 minutes |
| Medical Supplies | Stimpak and RadAway, 20 each | Collection only |
| Field Equipment | Repair Kit, 35 | Collection only |
| Apparel | Four outfits, 25 each | Equip from STAT. No bonuses or device effects. |
| Special Orders | Knight Insignia, 75 | Collection only |
| Wasteland Exchange | Six weekly offers, 10–45 | Inspect each listing before buying |

Use **PACK → INFO → CONFIRM USE** for a consumable. The limit is nine per type or one per collectible. Using one removes one unit only after a successful save. The same stat cannot be boosted twice at once. Timers keep running while closed. The editor preserves base SPECIAL values. These are fictional overlays. They never change physical battery readings, health, XP payouts, perk points or CHARACTER PERKS.

## Friday at the Exchange

Each local Friday at midnight starts a new rotation. The device checks on startup, resume, opening the Exchange and while running. Six distinct IDs from a curated pool of thirteen replace all previous listings. Each listing sells once per rotation. There are no reservations. Purchased goods stay in PACK until used. Stock, purchases and effects work offline.

Local calendar dates handle 23- and 25-hour days. Crossing Friday eastbound advances stock. Travelling west cannot restore old stock. The next reset is the Friday after the latest recorded Friday in the current timezone. A manually changed device clock can advance local stock. There is no server clock.

## Balance and storage

- The existing save's `caps` field remains the balance. On upgrade it becomes the opening net earned amount. Prior receipts cannot be reconstructed. STAT shows net earned totals and the HUD and shop show spendable balance.
- Quest transitions, focus expiry and OBJECTIVE check-ins call `earn` in [progression.ts](../src/progression.ts). Reopening quests and undoing check-ins reverse the original credit, including older saves with legacy payouts. Tasks and markers alone pay no Caps. Undo after spending can leave a negative balance. Earn back the difference before buying again. This prevents repeatedly undoing and earning the same spent funds.
- [economy.ts](../src/economy.ts) checks event IDs against the newest 100 ledger entries. Active completion flags, stored credits, focus end times and the purchase serial guard normal retries. Lifetime net earned and spent totals survive ledger pruning. The ledger records local date, timestamp, source, amount and resulting balance.
- A purchase stages ownership, sold state, debit and receipt together. The editor publishes the snapshot after the storage write succeeds. Failed saves leave the prior purchase state intact. Unreadable saves block writes. Use one editor per save. Browser storage and Even saves are separate.
- Add new catalog rows with permanent IDs and an existing typed effect. Extend the effect type, allowlist and tests before adding another bonus. Saved item IDs never execute code. Unknown owned IDs stay visible and cannot be consumed.

The phone-only [OVERSEER](system.md#overseer) menu can grant any catalog entry without a purchase. Grants use the same ownership limits and save checks.
