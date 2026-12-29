# quick-order

快捷訂餐: one card per restaurant he orders from (open now or not, a call button, the shop's own online-order page, menu, map). A static PWA built like currency-converter: no build and no npm packages; `index.html` (HTML, CSS, page JS), `hours.js` (opening-hours logic), `stores.js` (the shop list, the one file he edits), `sw.js` (offline), `manifest.webmanifest`, `icons/`. GitHub Pages publishes `main` to https://kelvinlifu.github.io/quick-order/. Not one of the personal apps (no hub, no SQLite, no PIN).

## Working with the user

- Reply in Traditional Chinese; UI text is Traditional Chinese.
- Open changes as a PR; merging publishes them (Pages redeploys `main`), so merge when the user says so.
- Shop data only from the shop's own site, its official store finder, or its Google Maps listing; note where each fact came from in the PR. No personal data (his address etc.) on the page: it is public.

## Writing code

- Simplest thing that works; surgical changes in the surrounding style (ES5 `var` and `function`, IIFEs, `$()` for `getElementById`).
- `hours.js` and `stores.js` are plain scripts that also export through `module.exports`, so the tests read them with `require()`.

## Testing

`npm test` (node:test, no dependencies): `test/layout.test.mjs` reads the CSS in `index.html` (phone rules unchanged, 電腦版 rules only in the media queries); `test/hours.test.mjs` checks open / closing soon / break / closed / next opening, hours past midnight, Taiwan time on a phone set to another zone, and that every shop in `stores.js` is complete (phone, https links, hours that parse).

## Design

- `stores.js`: `name`, `branch`, `phone`, `hours` (one string for every day, or seven from Sunday; spans like `"11:30-13:00, 17:30-20:00"`; `"休息"` for a day off; an end before its start runs past midnight), `order` / `menu` (`{ url, label }`), `map`, `links`, `note`. Only https links are shown.
- Status is worked out in Taiwan time (UTC+8, no daylight saving) whatever the phone's zone: 營業中・HH:MM 打烊; 快打烊 in the last 30 minutes; 休息中 between two spans of the same day; 已打烊・今天 / 明天 / 週X HH:MM 開. Refreshed every minute and when the page comes back.
- 評論常提到: optional `reviews` per shop in `stores.js` (`rating`, `count`, `dishes`, `notes`), written in our own words from the shop's Google Maps review topics and summary (never review text or reviewer names), dated by `REVIEWS_DATE` (a shop summarised on another day has its own `reviews.date`). In the card's fold (below); only the rating is on the card, beside the branch. A static page can't fetch reviews live (no API key on a public page), so they are refreshed by hand when he asks.
- The card is short so three shops fit on a phone's screen: name, branch and rating, the pill, the `note`'s first sentence, one row of buttons (打電話 without the number, 線上點餐, 地圖 as an icon with its word for screen readers), 我的常點 when there is one. Everything else is in one `<details class="info">` 「評論、營業時間、菜單」: hours, the rest of the note, the phone number, 評論常提到, 記下我常點的, `links` (LINE), 看菜單. It is closed on a phone and open from the start on a computer (`WIDE`); what he opened or closed (`openInfo`) survives the every-minute redraw.
- 看菜單: optional `fullMenu` per shop (`source`, `date`, `sections` of `[name, price]`), shown as a `<details>` at the bottom of the fold; which ones are open survives the every-minute redraw. Prices are only as good as their source line: 八方 = a web price list (Jan 2026, all stores), 舒飯 = Uber Eats delivery prices; 東枝 = his photo of the in-store menu (2026.04 版), 特價餐 without contents or price; 敲好食 = the 6 best sellers on its 快一點 (QuickClick) page with the shop's own prices, plus the rest from Uber Eats at delivery prices (the full 快一點 menu needs a LINE sign-in); 燃舍串燒 = the in-store menu photo the shop posted on Google Maps (sent by him 2026-12-29, about 4 months old), plus rice and drinks seen only on Uber Eats at delivery prices (no ordering page of its own).
- Cards are sorted open first (營業中 / 快打烊), then unknown, 休息中, 已打烊; ties keep the `stores.js` order.
- 只看營業中: a toggle above the cards (`openOnly` in the same `localStorage` object) hides shops that aren't 營業中 / 快打烊 and shows 「另外 N 家現在沒開」 with 全部顯示.
- 我的常點: one free-text note per shop in `localStorage` key `quick-order-v1` = `{ notes: { "店名|分店": text } }`, written in place on the card (存起來 / 取消); the every-minute redraw waits while a note is being written. Empty text deletes the note.
- Call buttons dial `tel:+886…` (leading 0 dropped) so they work on a phone set to another country.
- 電腦版 (min-width 900px): one centred width (max 1200px) for the title row (header left, 只看營業中 right), the cards and the notes at the bottom (under a thin line, .85rem). Cards wrap two to a row, three from 1180px, rows centred when not full; cards in a row stretch to the same height and the buttons come right under the name, so they line up. Buttons: 打電話 a full row, the others two to a row at equal width, an odd one out a full row. 評論常提到 is its own block under a thin line. A card whose menu is open gets class `wide` (full row, buttons on one row, menu sections in columns). Every 電腦版 rule is inside the media queries, so phones keep one column; `test/layout.test.mjs` checks this from the CSS. `fullMenu.note` is a line above the sections; items with an empty price are listed without one; 收起菜單 closes the menu and scrolls the card back into view. A note being typed survives a redraw (`draft`).
- Zoomed phones (below 300 px: 390 px at 150 % / 200 % is 260 / 195 px): a `@media (max-width: 299px)` block before the 電腦版 ones lets the status pill go under the shop's name and wrap (it ran past the card), and 我的常點's note and a menu item's price go under when there is no room. 320 px phones and wider keep the layout (tested from the CSS).
- Look: 夜空玻璃 like currency-converter (always dark, deep-blue gradient, frosted-glass cards), this tool's own colour orange `#ff7a3d`, system fonts only. 打電話 (the orange button) has dark text `#1a1203` (7:1; white on that orange was 2.6:1), like file-converter's amber buttons (tested). Hover looks are only under `@media (hover: hover)` (a mouse, any width; on a phone they'd stick after a tap). Hovered / pressed see-through buttons get a lighter glass (`rgba(255, 255, 255, .16)` / `.2`), because `filter: brightness()` can't lighten a see-through white; 打電話 keeps its orange and brightens, the white buttons (只看營業中 on, 存起來) go `#dfe7f7`, text buttons dim to .7 when pressed (tested from the CSS). A shop that isn't open (`.card.shut`: 已打烊 / 休息中) has only its buttons dimmed (opacity .78) and its name in `#c3cee0`; its words stay at full strength, and the grey pill's text `--shut` `#c8d2e2` is at least 4.5:1 even on the gradient's brightest blue (whole-card opacity left 已打烊・明天 11:00 開 at about 3:1; tested from the CSS).
- Text selection: buttons and 看菜單's `summary` are `user-select: none`, so a long press or a quick second tap doesn't paint them blue; the hours, menu items, prices and 我的常點's words stay selectable, and the `.btns` links keep the phone's own long-press menu. No text field sits inside them (iOS won't type into a field inside `user-select: none`) (tested from the CSS).

## Releasing

`sw.js` serves network-first with a 3-second fallback to the cache. Bump `CACHE` in `sw.js` when the cached files change (any change to `stores.js` too). `activate` drops only caches named `quick-order-…`: other apps share the kelvinlifu.github.io origin.
