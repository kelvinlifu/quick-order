// The opening-hours logic (hours.js) and the shop list (stores.js), in plain node: `npm test`, no dependencies.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const Hours = require("../hours.js");
const STORES = require("../stores.js");

const at = (local) => new Date(`${local}+08:00`);   // a Taiwan local time
const LUNCH_DINNER = "11:30-13:00, 17:30-20:00";
const TOUNG = [LUNCH_DINNER, LUNCH_DINNER, LUNCH_DINNER, LUNCH_DINNER, LUNCH_DINNER, LUNCH_DINNER, "休息"];   // closed on Saturday
// 2026-12-21 is a Monday; 12-26 a Saturday; 12-27 a Sunday.

test("open, closing soon, and closing time", () => {
  assert.equal(Hours.status("11:15-21:30", at("2026-12-22T12:00")).text, "營業中・21:30 打烊");
  assert.equal(Hours.status("11:15-21:30", at("2026-12-22T21:05")).text, "快打烊・21:30 打烊");
  assert.equal(Hours.status("11:15-21:30", at("2026-12-22T21:05")).state, "soon");
  assert.equal(Hours.status("11:15-21:30", at("2026-12-22T21:30")).state, "closed");
});

test("before opening, between two spans, after closing", () => {
  assert.equal(Hours.status(TOUNG, at("2026-12-22T09:00")).text, "已打烊・今天 11:30 開");
  assert.equal(Hours.status(TOUNG, at("2026-12-22T14:00")).text, "休息中・今天 17:30 開");
  assert.equal(Hours.status(TOUNG, at("2026-12-22T20:30")).text, "已打烊・明天 11:30 開");
});

test("a day off is skipped", () => {
  assert.equal(Hours.status(TOUNG, at("2026-12-25T20:30")).text, "已打烊・週日 11:30 開");   // Friday night: Saturday closed
  assert.equal(Hours.status(TOUNG, at("2026-12-26T12:00")).text, "已打烊・明天 11:30 開");   // Saturday
});

test("hours past midnight", () => {
  assert.equal(Hours.status("18:00-02:00", at("2026-12-22T01:00")).text, "營業中・2:00 打烊");
  assert.equal(Hours.status("18:00-02:00", at("2026-12-22T23:00")).text, "營業中・2:00 打烊");
  assert.equal(Hours.status("18:00-02:00", at("2026-12-22T03:00")).text, "已打烊・今天 18:00 開");
});

test("days the shop said it is closed: not open, and skipped for the next opening", () => {
  const closed = ["2026-12-31~2027-01-01", "2027-02-04~2027-02-10"];
  assert.equal(Hours.status("11:00-20:00", at("2026-12-30T12:00"), closed).state, "open");
  assert.equal(Hours.status("11:00-20:00", at("2026-12-30T21:00"), closed).text, "已打烊・週六 11:00 開");
  assert.equal(Hours.status("11:00-20:00", at("2026-12-31T12:00"), closed).text, "店休・週六 11:00 開");
  assert.equal(Hours.status("11:00-20:00", at("2027-01-01T12:00"), closed).text, "店休・明天 11:00 開");
  assert.equal(Hours.status("11:00-20:00", at("2027-01-02T12:00"), closed).text, "營業中・20:00 打烊");
  // Closed for a week or more: the date, not a 週X that could be read as this week's
  assert.equal(Hours.status("11:00-20:00", at("2027-02-04T12:00"), closed).text, "店休・2/11 11:00 開");
  // A night span belongs to the day it starts on
  assert.equal(Hours.status("18:00-01:00", at("2027-01-02T00:30"), ["2027-01-02"]).text, "快打烊・1:00 打烊");
  assert.equal(Hours.status("18:00-01:00", at("2027-01-02T00:30"), ["2027-01-01"]).text, "已打烊・今天 18:00 開");
  assert.equal(Hours.closedText(closed, at("2027-01-01T12:00")), "12/31–1/1、2/4–2/10");
  assert.equal(Hours.closedText(closed, at("2027-01-02T00:00")), "2/4–2/10");
  assert.equal(Hours.closedText(undefined, new Date()), "");
});

test("a national holiday is named, for the day of the span or of the next opening", () => {
  assert.equal(Hours.status("11:00-20:00", at("2027-01-01T12:00")).holiday, "元旦");
  assert.equal(Hours.status("11:00-20:00", at("2027-02-05T21:00")).holiday, "春節");   // next opening 2/6
  assert.equal(Hours.status("11:00-20:00", at("2027-02-10T21:00")).holiday, undefined);  // next opening 2/11
  assert.equal(Hours.status("18:00-01:00", at("2027-01-02T00:30")).holiday, "元旦");    // still 1/1's evening
  assert.equal(Hours.status("11:00-20:00", at("2027-01-05T12:00")).holiday, undefined);
});

test("Taiwan time whatever the phone's time zone", () => {
  // 04:00 UTC is noon in Taiwan.
  assert.equal(Hours.status("11:00-20:00", new Date("2026-12-22T04:00:00Z")).state, "open");
});

test("describe", () => {
  assert.equal(Hours.describe("11:00-20:00"), "每天 11:00–20:00");
  assert.equal(Hours.describe(TOUNG), "週一到週五 11:30–13:00、17:30–20:00；週六 休息；週日 11:30–13:00、17:30–20:00");
});

test("bad hours are reported, no hours is unknown", () => {
  assert.throws(() => Hours.status("11點到8點", new Date()));
  assert.throws(() => Hours.status(["11:00-20:00"], new Date()));
  assert.equal(Hours.status(undefined, new Date()).state, "unknown");
});

test("every shop in stores.js is complete", () => {
  assert.ok(STORES.length > 0);
  for (const s of STORES) {
    assert.ok(s.name, "name");
    assert.match(s.phone, /^[\d\-+ ()]{8,}$/, `${s.name} phone`);
    Hours.week(s.hours);
    for (const l of [s.order, s.menu, ...(s.links ?? [])].filter(Boolean)) {
      assert.match(l.url, /^https:\/\//, `${s.name} ${l.label}`);
      assert.ok(l.label, `${s.name} link label`);
    }
    for (const c of s.closed ?? []) assert.match(c, /^\d{4}-\d{2}-\d{2}(~\d{4}-\d{2}-\d{2})?$/, `${s.name} closed`);
    if (s.map) assert.match(s.map, /^https:\/\//);
    if (s.fullMenu) {
      assert.ok(s.fullMenu.source, `${s.name} fullMenu.source`);
      assert.match(s.fullMenu.date, /^\d{4}-\d{2}-\d{2}$/, `${s.name} fullMenu.date`);
      for (const sec of s.fullMenu.sections) {
        assert.ok(sec.name && sec.items.length, `${s.name} menu section`);
        for (const it of sec.items) assert.ok(Array.isArray(it) && it[0] && typeof it[1] === "string", `${s.name} ${sec.name} item`);
      }
    }
    if (s.reviews) {
      for (const k of ["dishes", "notes"]) if (s.reviews[k]) assert.ok(s.reviews[k].every((x) => typeof x === "string" && x.length <= 30), `${s.name} reviews.${k}`);
      if (s.reviews.date) assert.match(s.reviews.date, /^\d{4}-\d{2}-\d{2}$/, `${s.name} reviews.date`);
    }
  }
});
