// 店家資料：要加店、改電話或營業時間，只要改這個檔案。
//
// 每家店一個 { }，欄位：
//   name    店名（必填）
//   branch  分店名（可省略）
//   phone   電話，照平常寫法就好，例如 "03-579-5338"（必填，按「打電話」會撥這支）
//   hours   營業時間：每天一樣就寫一個字串，例如 "11:00-20:00"；
//           每天不同就寫 7 個字串，從週日開始：[日, 一, 二, 三, 四, 五, 六]，
//           一天分兩段用逗號隔開，例如 "11:30-13:00, 17:30-20:00"，公休寫 "休息"。
//           過半夜的寫法例如 "18:00-02:00"。
//   order   線上點餐：{ url: "網址", label: "按鈕上的字" }，沒有就整行拿掉
//   menu    看菜單：{ url: "網址", label: "按鈕上的字" }，沒有就整行拿掉
//   map     Google 地圖網址（可省略）
//   links   其他連結，例如 LINE：[{ url: "網址", label: "按鈕上的字" }]（可省略）
//   note    一兩句提醒，顯示在卡片上（可省略）
//
// 資料是 2026/12/22 查的；營業時間以店家公告為準。

var STORES = [
  {
    name: "八方雲集",
    branch: "新竹金山店",
    phone: "03-579-5338",
    hours: "11:15-21:30",
    order: { url: "https://ezorder.8way.com.tw/0475,9", label: "線上點餐・看菜單" },
    map: "https://www.google.com/maps/search/?api=1&query=%E5%85%AB%E6%96%B9%E9%9B%B2%E9%9B%86%20%E6%96%B0%E7%AB%B9%E9%87%91%E5%B1%B1%E5%BA%97&query_place_id=ChIJ-ZegODA2aDQR7Iqo2DcJ8nU",
    note: "官方線上點餐，可預約外帶自取。"
  },
  {
    name: "舒飯健康餐盒",
    branch: "新竹金山店",
    phone: "03-668-6116",
    hours: "11:00-20:00",
    order: { url: "https://shop.ichefpos.com/store/Am3Xy_3p/ordering", label: "線上點餐・看菜單" },
    map: "https://www.google.com/maps/search/?api=1&query=C%E2%80%99FINE%20%E8%88%92%E9%A3%AF%E5%81%A5%E5%BA%B7%E9%A4%90%E7%9B%92%E6%96%B0%E7%AB%B9%E9%87%91%E5%B1%B1%E5%BA%97&query_place_id=ChIJZetmegA3aDQRZx7wc0wxkAw",
    links: [{ url: "https://line.me/R/ti/p/@622anymx", label: "LINE 官方帳號" }],
    note: "LINE 官方帳號有優惠券可以領。"
  },
  {
    name: "東枝小館",
    phone: "0987-904-536",
    hours: ["11:30-13:00, 17:30-20:00", "11:30-13:00, 17:30-20:00", "11:30-13:00, 17:30-20:00", "11:30-13:00, 17:30-20:00",
            "11:30-13:00, 17:30-20:00", "11:30-13:00, 17:30-20:00", "休息"],
    menu: { url: "https://www.google.com/maps/search/?api=1&query=%E6%9D%B1%E6%9E%9D%E5%B0%8F%E9%A4%A8&query_place_id=ChIJ5az0Wy42aDQRc9yc5Moa6f8", label: "看菜單照片" },
    note: "只做外帶、只收現金。尖峰要等比較久，店家建議先打電話訂。臨時休假會公告在 Google 地圖。"
  }
];

if (typeof module === "object" && module.exports) module.exports = STORES;
