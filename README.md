# 快捷訂餐

常吃的店放在同一頁：每家店一張卡片，看得到現在有沒有營業，按一下就打電話，有線上點餐的店直接開店家的點餐頁。

網址：https://kelvinlifu.github.io/quick-order/

用手機打開後加到主畫面就能像 APP 一樣使用。

- iPhone（Safari）：分享 →「加入主畫面」
- Android（Chrome）：⋮ →「加到主畫面」或「安裝應用程式」

## 加店、改資料

只要改 [stores.js](stores.js)，檔案開頭有每個欄位的寫法說明。存檔合併到 main 之後，網頁會自動更新。

營業時間以台灣時間計算；店家公告的休假寫在 `closed`，國定假日會提醒可能沒開；臨時公休這個頁面不會知道，以店家公告為準。

授權：MIT，見 [LICENSE](LICENSE)。
