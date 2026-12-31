// Opening hours: is a shop open now, and when does it close or open next. Always in Taiwan time (Asia/Taipei),
// whatever time zone the phone is set to. Plain script: the page reads it as window.Hours, the tests through require().
(function (root) {
  "use strict";
  var DAYS = ["日", "一", "二", "三", "四", "五", "六"];   // getDay() order: 0 = Sunday
  var SOON = 30;                                          // minutes before closing that count as "closing soon"

  function toMin(t) { var m = /^(\d{1,2}):(\d{2})$/.exec(t); return m ? +m[1] * 60 + +m[2] : NaN; }

  // "11:30-13:00, 17:30-20:00" -> [[690, 780], [1050, 1200]]; "" or "休息" -> []. An end before its start runs past midnight.
  function parseDay(s) {
    if (!s || /休/.test(s)) return [];
    return String(s).split(/[,，、]/).map(function (part) {
      var p = part.replace(/\s/g, "").split(/[-–~～]/);
      var a = toMin(p[0]), b = toMin(p[1]);
      if (isNaN(a) || isNaN(b)) throw new Error("看不懂的營業時間：" + part);
      return [a, b <= a ? b + 1440 : b];
    });
  }

  // hours: one string for every day, or seven strings starting from Sunday (日 一 二 三 四 五 六).
  function week(hours) {
    if (typeof hours === "string") hours = [hours, hours, hours, hours, hours, hours, hours];
    if (!Array.isArray(hours) || hours.length !== 7) throw new Error("營業時間要是一個字串，或從週日開始的 7 個字串");
    return hours.map(parseDay);
  }

  // Taiwan's day of week, minutes since midnight and date (plus `d` days) for a moment in time. Taiwan has no daylight saving: UTC+8 all year.
  function taipei(date) {
    var t = new Date(date.getTime() + 8 * 3600e3);
    return { day: t.getUTCDay(), min: t.getUTCHours() * 60 + t.getUTCMinutes(), key: function (d) { return new Date(t.getTime() + d * 864e5).toISOString().slice(0, 10); } };
  }

  // National holidays and their days off (補假), when a small shop may be closed without this page knowing.
  // Add the next year when 人事行政總處 publishes its calendar (each June or so); salary-meter has the same dates.
  var HOLIDAYS = {};
  [["元旦", "2027-01-01"], ["春節", "2027-02-04 2027-02-05 2027-02-06 2027-02-07 2027-02-08 2027-02-09 2027-02-10"],
   ["和平紀念日", "2027-02-28 2027-03-01"], ["清明連假", "2027-04-04 2027-04-05 2027-04-06"], ["勞動節", "2027-04-30 2027-05-01"],
   ["端午節", "2027-06-09"], ["中秋節", "2027-09-15"], ["教師節", "2027-09-28"], ["國慶日", "2027-10-10 2027-10-11"], ["光復節", "2027-10-25"],
   ["行憲紀念日", "2027-12-24 2027-12-25"], ["元旦", "2027-12-31 2028-01-01"]
  ].forEach(function (h) { h[1].split(" ").forEach(function (d) { HOLIDAYS[d] = h[0]; }); });

  // closed: the days a shop said it is closed, ["2027-01-02", "2027-02-04~2027-02-10"] (a range includes both ends).
  function isClosed(closed, key) {
    return (closed || []).some(function (c) { var p = c.split("~"); return key >= p[0] && key <= (p[1] || p[0]); });
  }
  function md(key) { return +key.slice(5, 7) + "/" + +key.slice(8); }
  // "2/4–2/10、2/14": the ones that aren't over yet, for the card's fold; "" when there are none.
  function closedText(closed, date) {
    var today = taipei(date).key(0);
    return (closed || []).map(function (c) { return c.split("~"); }).filter(function (p) { return (p[1] || p[0]) >= today; })
      .map(function (p) { return md(p[0]) + (p[1] ? "–" + md(p[1]) : ""); }).join("、");
  }

  function hhmm(m) { m = ((m % 1440) + 1440) % 1440; return Math.floor(m / 60) + ":" + ("0" + (m % 60)).slice(-2); }

  // { state: "open" | "soon" | "break" | "closed" | "unknown", text, closes, opens, holiday }
  // holiday: the national holiday the open span (or the next opening) falls on, when the usual hours may not hold
  function status(hours, date, closed) {
    if (!hours) return { state: "unknown", text: "營業時間未知" };
    var w = week(hours), now = taipei(date), d, i, s;
    var off = isClosed(closed, now.key(0));
    // Open now? Check today's spans, and yesterday's spans that run past midnight.
    for (d = -1; d <= 0; d++) {
      var day = (now.day + d + 7) % 7, at = now.min - d * 1440;   // minutes counted from that day's midnight
      if (isClosed(closed, now.key(d))) continue;
      for (i = 0; i < w[day].length; i++) {
        s = w[day][i];
        if (at >= s[0] && at < s[1]) {
          var left = s[1] - at;
          return { state: left <= SOON ? "soon" : "open", text: (left <= SOON ? "快打烊" : "營業中") + "・" + hhmm(s[1]) + " 打烊", closes: hhmm(s[1]), holiday: HOLIDAYS[now.key(d)] };
        }
      }
    }
    // Closed: the next opening within a month (a shop can be closed for all of 春節).
    for (d = 0; d <= 31; d++) {
      var nd = (now.day + d) % 7;
      if (isClosed(closed, now.key(d))) continue;
      for (i = 0; i < w[nd].length; i++) {
        s = w[nd][i];
        if (d === 0 && s[0] <= now.min) continue;
        var when = d === 0 ? "今天" : d === 1 ? "明天" : d < 7 ? "週" + DAYS[nd] : md(now.key(d));
        var later = d === 0 && w[nd].some(function (x) { return x[1] <= now.min; });   // opened earlier today: a break
        return { state: later ? "break" : "closed", text: (off ? "店休" : later ? "休息中" : "已打烊") + "・" + when + " " + hhmm(s[0]) + " 開", opens: when + " " + hhmm(s[0]), holiday: HOLIDAYS[now.key(d)] };
      }
    }
    return { state: "closed", text: off ? "店休" : "已打烊", opens: null };
  }

  // "每天 11:15–21:30" or one line per group of days with the same hours, for the card.
  function describe(hours) {
    if (!hours) return "";
    var w = week(hours);
    var label = function (spans) { return spans.length ? spans.map(function (s) { return hhmm(s[0]) + "–" + hhmm(s[1]); }).join("、") : "休息"; };
    var lines = [], order = [1, 2, 3, 4, 5, 6, 0];   // Monday first, as Taiwan reads a week
    order.forEach(function (day) {
      var l = label(w[day]), last = lines[lines.length - 1];
      if (last && last.l === l && order.indexOf(last.days[last.days.length - 1]) === order.indexOf(day) - 1) last.days.push(day);
      else lines.push({ l: l, days: [day] });
    });
    if (lines.length === 1) return "每天 " + lines[0].l;
    return lines.map(function (x) {
      var ds = x.days.length > 2 ? "週" + DAYS[x.days[0]] + "到週" + DAYS[x.days[x.days.length - 1]] : x.days.map(function (n) { return "週" + DAYS[n]; }).join("、");
      return ds + " " + x.l;
    }).join("；");
  }

  var api = { status: status, describe: describe, week: week, closedText: closedText };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Hours = api;
})(this);
