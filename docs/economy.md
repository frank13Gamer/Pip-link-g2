# BOS Quartermaster field guide

Open **INV → BOS** or tap the Caps balance. On G2, use **INV → HOLO → BOS QUARTERMASTER**. Scroll to an item, select it to inspect the price, effect and quantity, then move from BACK to CONFIRM. The first press never spends Caps. Choose NEXT to cycle through the permanent store, Wasteland Exchange and PACK. The phone also has a LEDGER view.

![The Quartermaster and a Buffout detail with insufficient funds](images/quartermaster.png)

*Chromium editor at 410 pixels wide, version 0.18.0. This is a browser capture.*

## What Caps buy

A side quest earns 10 Caps, a main quest 25, a focus session 15 and a daily OBJECTIVE 5 before Saver. A 50-Cap Stimpak costs two main quests or ten regular check-ins. A 75-Cap special order costs three main quests. Prices are initial playtest values. Caps have no cash value.

| Shelf | Items | Use |
| --- | --- | --- |
| Medical Supplies | Buffout and Mentats, 100 each | Buffout gives +2 STR and END. Mentats gives +2 INT and CHA. Both last 30 minutes. |
| Medical Supplies | Stimpak and RadAway, 50 each | Restore up to 35 HP or remove up to 50 RAD, respectively |
| Field Equipment | Repair Kit, 35 | Collection only |
| Apparel | 24 outfits, 25 each | Equip from STAT. No bonuses or device effects. |
| Special Orders | Knight Insignia, 75 | Collection only |
| [Classified Archives](holo.md) | NCR 25, Brotherhood 50, Enclave 75 | Permanent HOLO installation. Win the matching Signal Lock challenge to earn it for free. |
| Wasteland Exchange | Six weekly offers, 10–45 | Inspect each listing before buying |

Use **PACK → INFO → CONFIRM USE** for a consumable. The limit is nine per type or one per collectible. Using one removes one unit only after a successful save. Reusing a boost refreshes its timer. Overlapping bonuses to one stat count only once. Timers keep running while closed. The editor preserves base SPECIAL values. These are fictional overlays. They never change physical battery readings, health, XP payouts, perk points or CHARACTER PERKS.

## Character condition

Older saves start at 100 HP and 0 RAD with existing inventory and progression intact. STAT separates the character from DEVICE STATUS. A missing battery reading appears as `--`. Neither battery, elapsed time, missed objectives nor real travel can cause damage.

Open **DATA → FIELD** on the phone. Each row previews the result. Choose REVIEW and then CONFIRM or CANCEL. Scouting costs 10 HP. Exploring ruins costs 20 HP and adds 30 RAD, capped at 100. Safe rest restores up to 25 HP for free. These outings award no Caps or XP. FIELD keeps the last 100 condition changes.

At 60 RAD or more, maximum HP falls by 25 to 75. Reducing RAD below 60 restores the ceiling without healing. At zero HP, use safe rest or a Stimpak to resume outings. All other features remain available. PACK keeps your item if healing or treatment would do nothing. The [playtest rules](../src/condition.ts) can be tuned in source.

### Quest hazards

**DATA → FIELD → QUEST HAZARDS** is off by default. The first completion of a task or a standalone quest has a 20% chance of losing 5 game HP and gaining 5 RAD when enabled. The RAD ceiling still applies. The last task gets one roll even when it also completes its quest. Reopening reverses rewards but leaves the original risk outcome intact. Rechecking, editing or deleting tasks never rolls again for that completion. Missed habits, time, GPS and battery readings cause no damage.

Each hit has a 5% chance of an injury while uninjured. One in five injuries uses a combined pattern. The [12 supplied portraits](https://github.com/frank13Gamer/Pip-link-g2/issues/22#issuecomment-7717843696) cover individual regions and combinations. Dotted outlines replace the equipped outfit until free Safe rest, even at full HP. Rest restores the outfit and leaves RAD unchanged. FIELD history records the responsible quest or task ID, damage and recovery. The portrait has no effect on reward amounts.

| Left arm | Both legs |
| --- | --- |
| ![Left arm injury](images/Leftarm.png) | ![Both legs injury](images/Bothlegs.png) |

*Chromium editor with saved injury states. Physical display testing pending.*

The four legacy inventory IDs now equip NCR Ranger (Dustline Ranger), Power Armor (Reactor Mechanic), NCR Grunt (Radio Scout) and Regulator (Mojave Courier). No repurchase needed. [Owner artwork](https://github.com/frank13Gamer/Pip-link-g2/issues/22#issuecomment-7717753673) is packaged as six WebP sheets, with one cell displayed at a time.

![FIELD previews and a saved expedition in the Chromium editor](images/field.png)

*Chromium editor at 410 px after confirming Explore the ruins. Both screenshots on this page are browser captures.*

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

## INV → AID

Buy supplies at the Quartermaster. Open **INV → AID** on the phone to see what you own. Choose REVIEW, check the effect and confirm once. A failed save leaves the supply in your pack. Wait for SAVED before closing the app.

| Category | What you can do |
| --- | --- |
| MEDICAL | Restore up to 35 game HP with a Stimpak or remove up to 50 RAD with RadAway. Full HP and zero RAD block wasted doses. |
| CHEMS | Buffout adds 2 STR and END. Mentats adds 2 INT and CHA. Each lasts 30 minutes. A second dose refreshes the timer without increasing the bonus. |
| FOOD | Trail Ration and Caravan Bar retain their STR bonus. Cram is collectible only. |
| DRINKS | Scribe Brew retains its INT bonus. Purified Water is collectible only. |
| SURVIVAL TRACKERS | Edit names and daily goals. Press +1 to log, then press again at the goal to reset. Counters start fresh each local day. |

Cram and Purified Water cost 10 Caps each for this playtest. FOOD and DRINKS also show your existing manual trackers. Logging and missing goals have no game consequences. Using supplies never logs a meal or drink. The first tracker migration keeps the existing array in place, including empty lists. Unsupported versions lock saving.

**DATA → FIELD → SUPPLY HISTORY** shows purchases and uses from the shared 100-entry ledger. Uses record the result and leave Caps unchanged. On G2, AID shows game condition and the active boost count above your trackers. Check actual device telemetry in SYSTEM.

## Finding supplies in the field

Each non-rest FIELD mission has a 35% chance of finding Cram, Purified Water or a Repair Kit. Reopening the review keeps the same result. Confirm once to collect the reward.

With QUEST HAZARDS enabled, the first eligible completion of a task or standalone quest has a 20% chance of a hazard. A hit can also cause injury (5%) and has a separate 25% chance of finding a supply. Undoing and completing again cannot earn another roll. Editing a title, task or due date keeps completion and reward history intact.

Check FIELD SUPPLIES in INV → AID under FOOD, DRINKS or MEDICAL respectively. Each stack holds nine. Review awards in DATA → FIELD → SUPPLY HISTORY.
