// Page layout, read from the CSS in index.html (no browser here): the 電腦版 rules live only in the wide media queries,
// so phones keep their single column, and the wide layout keeps the things that make it line up.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, "");

// Split the stylesheet into the rules outside any media query and the body of each @media (min-width: …px) block.
function split(text) {
  const base = [], media = {};
  let i = 0;
  while (i < text.length) {
    const at = text.indexOf("@media", i);
    if (at < 0) { base.push(text.slice(i)); break; }
    base.push(text.slice(i, at));
    const open = text.indexOf("{", at);
    const w = (text.slice(at, open).match(/min-width:\s*(\d+)px/) || [])[1];
    let depth = 1, j = open + 1;
    while (depth) { if (text[j] === "{") depth++; else if (text[j] === "}") depth--; j++; }
    media[w] = (media[w] || "") + text.slice(open + 1, j - 1);
    i = j;
  }
  return { base: base.join(""), media };
}
// The declarations of the rule whose selector is exactly `sel` in a block of CSS.
function rule(block, sel) {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = block.match(new RegExp("(?:^|[}\\s])" + esc + "\\s*\\{([^}]*)\\}"));
  return m ? m[1].replace(/\s+/g, " ").trim() : null;
}
const { base, media } = split(css);
const wide = media["900"], three = media["1180"];

test("phones keep the single column", () => {
  assert.match(rule(base, ".wrap"), /max-width: 560px/);
  assert.match(rule(base, "main"), /flex-direction: column/);
  assert.match(rule(base, ".btns"), /display: flex/);
  // one row on a phone: 打電話, 線上點餐 and 地圖's icon; the number and 地圖's word come back on 電腦版
  assert.match(rule(base, ".btns a.call span"), /display: none/);
  assert.match(rule(base, ".btns a.icon"), /flex: 0 0 48px/);
  assert.match(rule(wide, ".btns a.call span"), /display: inline/);
  assert.match(rule(wide, ".btns a.icon span"), /position: static/);
  assert.match(rule(base, ".foot"), /font-size: \.8rem/);
  // Nothing outside the media queries pushes the card's bottom down or turns the buttons into a grid.
  assert.doesNotMatch(base, /margin-top: auto/);
  assert.doesNotMatch(base, /display: grid/);
});

test("電腦版: one centred width for the title row, the cards and the notes", () => {
  assert.ok(wide && three, "media queries at 900px and 1180px");
  assert.match(rule(wide, ".wrap"), /max-width: 1200px/);
  assert.match(rule(wide, ".wrap"), /margin-left: auto; margin-right: auto/);
  assert.match(rule(wide, ".top-row"), /justify-content: space-between/);
  assert.equal(rule(wide, ".foot").includes("max-width"), false, "the notes are as wide as the cards");
});

test("電腦版: cards of a row are the same height, centred when the row isn't full", () => {
  const main = rule(wide, "main");
  assert.match(main, /flex-wrap: wrap/);
  assert.match(main, /justify-content: center/);
  assert.match(main, /align-items: stretch/);
  assert.match(rule(wide, "main > .card"), /calc\(\(100% - 20px\) \/ 2\)/);
  assert.match(rule(three, "main > .card"), /calc\(\(100% - 40px\) \/ 3\)/);
});

test("評論、營業時間、菜單 are in one fold, closed on a phone, with the note's first sentence and the buttons outside it", () => {
  assert.match(html, /infoOpen\(k\) \{ return k in openInfo \? openInfo\[k\] : WIDE; \}/);
  const card = html.slice(html.indexOf("function card("), html.indexOf("function render("));
  assert.ok(card.indexOf('class="btns"') < card.indexOf("mine(s)") && card.indexOf("mine(s)") < card.indexOf("info(s"), "buttons, 我的常點, then the fold");
  assert.match(rule(base, "details.info > summary, details.fmenu > summary"), /min-height: 46px/);
});

test("電腦版: buttons in one pattern", () => {
  assert.match(rule(wide, ".btns"), /grid-template-columns: 1fr 1fr/);
  assert.match(rule(wide, ".btns a.call"), /grid-column: 1 \/ -1/);
  assert.match(rule(wide, ".btns a.call ~ a:last-child:nth-child(even)"), /grid-column: 1 \/ -1/);
});

test("電腦版: the notes at the bottom are readable", () => {
  const foot = rule(wide, ".foot");
  const rem = +foot.match(/font-size: ([\d.]+)rem/)[1];
  assert.ok(rem * 16 >= 13, "at least 13px");
  const hex = foot.match(/color: #([0-9a-f]{6})/)[1];
  const lum = (h) => {
    const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const bg of ["0b1220", "070b14", "1d3a6b"]) assert.ok(ratio(hex, bg) >= 4.5, `contrast on #${bg}`);
});

test("打電話: its text reads on the orange (at least 4.5:1)", () => {
  const lum = (h) => {
    const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  const brand = rule(base, ":root").match(/--brand: #([0-9a-f]{6})/)[1];
  const call = rule(base, ".btns a.call");
  assert.match(call, /background: var\(--brand\)/);
  const ink = call.match(/(?:^|; )color: #([0-9a-f]{6})/)[1];
  assert.ok(ratio(ink, brand) >= 4.5, `#${ink} on #${brand}: ${ratio(ink, brand).toFixed(2)}`);
});

test("a shop that isn't open: only its buttons are dimmed, its words stay readable (at least 4.5:1 on the brightest part of the background)", () => {
  assert.equal(rule(base, ".card.shut"), null);   // no opacity on the whole card
  assert.match(rule(base, ".card.shut .btns"), /opacity: \.78/);
  const lum = (h) => {
    const c = h.map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  // the pill (white .08) on the card (white .08) on the gradient's brightest colour #1d3a6b
  const pill = hex("1d3a6b").map((x) => x + (255 - x) * (1 - 0.92 * 0.92));
  const shut = rule(base, ":root").match(/--shut: #([0-9a-f]{6})/)[1];
  assert.ok(ratio(hex(shut), pill) >= 4.5, `--shut #${shut}: ${ratio(hex(shut), pill).toFixed(2)}`);
});

test("hover is for a mouse only, and a pressed see-through button shows a lighter glass; 打電話 stays orange", () => {
  assert.doesNotMatch(base, /:hover/, "no hover look outside @media (hover: hover): on a phone it would stick after a tap");
  assert.doesNotMatch(wide, /:hover/, "a mouse gets hover at any width, not only on 電腦版");
  assert.match(css, /@media \(hover: hover\)\s*\{[^@]*\.btns a:hover/);
  const pressed = rule(base, ".btns a:active, .bar button:active, .mine button:active, .edit button:active, .fmenu .shut-menu:active");
  assert.match(pressed, /background-color: rgba\(255, 255, 255, \.2\)/);
  assert.doesNotMatch(pressed, /filter/, "brightness() shows nothing on a see-through white");
  assert.match(rule(base, ".btns a.call:active"), /background-color: var\(--brand\)/);
});

test("fold marks and the 記下我常點的 ＋ are drawn line icons, not the font's full-width ＋ / －", () => {
  const closed = rule(base, "details.fmenu > summary::after");
  assert.match(closed, /content: ""/);
  assert.match(closed, /width: 18px; height: 18px/);
  assert.match(closed, /mask: url\("data:image\/svg\+xml,[^"]*M12 5v14M5 12h14/);
  const open = rule(base, "details.fmenu[open] > summary::after");
  assert.match(open, /mask-image: url\("data:image\/svg\+xml,[^"]*M5 12h14/);
  assert.doesNotMatch(open, /M12 5v14/);
  assert.doesNotMatch(css, /content: "[＋－]"/);
  assert.match(html, /svg\("plus"\) \+ '記下我常點的/);
  assert.doesNotMatch(html, /＋ 記下我常點的/);
});

test("buttons and 看菜單's line aren't selected by a long press; hours, menu items and prices still are", () => {
  assert.match(rule(base, "button, summary"), /-webkit-user-select: none; user-select: none/);
  for (const sel of [".hours, .note", ".fmenu li", ".fmenu li b", ".mine span", "h2"]) assert.doesNotMatch(rule(base, sel) || "", /user-select/, sel);
  assert.doesNotMatch(base, /(^|[},\s])(\.card|main|body|\.wrap|\.fmenu|\.btns a)\s*\{[^}]*user-select/);   // never on a block that holds text to copy, nor on the links
});

test("offline: the service worker caches every icon the manifest lists", () => {
  const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  const manifest = JSON.parse(readFileSync(new URL("../manifest.webmanifest", import.meta.url), "utf8"));
  for (const icon of manifest.icons) assert.ok(sw.includes('"' + icon.src + '"'), icon.src);
});

test("zoomed to 150-200 % on a phone (under 300 px): the pill, 我的常點 and menu prices may go under; 320 px phones keep the layout", () => {
  const at = css.indexOf("@media (max-width: 299px)");
  assert.ok(at >= 0, "a max-width: 299px block");
  let depth = 1, j = css.indexOf("{", at) + 1;
  const open = j;
  while (depth) { if (css[j] === "{") depth++; else if (css[j] === "}") depth--; j++; }
  const narrow = css.slice(open, j - 1);
  assert.match(rule(narrow, ".top"), /flex-wrap: wrap/);
  assert.match(rule(narrow, ".pill"), /max-width: 100%; white-space: normal/);
  assert.match(rule(narrow, ".mine"), /flex-wrap: wrap/);
  assert.match(rule(narrow, ".fmenu li"), /flex-wrap: wrap/);
  // after the rules it changes (same selectors, so the later one wins)
  for (const sel of [".top", ".pill", ".mine span", ".fmenu li"]) assert.ok(css.indexOf(sel + " {") < at, sel);
  // the phone layout itself doesn't wrap the title row or the pill
  assert.doesNotMatch(rule(base, ".top"), /flex-wrap/);
  assert.match(rule(base, ".pill"), /white-space: nowrap/);
});
