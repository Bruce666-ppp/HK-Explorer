# 資料來源與核實方法

2026-12-29 HKT 自官方目錄所列下載點實測。以下數量是輸入記錄，會再去重、排除過期、無效與非活動記錄。

|來源|檢查及使用範圍|
|---|---|
|[康文署文化節目](https://data.gov.hk/en-data/dataset/hk-lcsd-event-event-cultural)|[events.xml](https://www.lcsd.gov.hk/datagovhk/event/events.xml) 753 筆。[eventDates.xml](https://www.lcsd.gov.hk/datagovhk/event/eventDates.xml) 919 組，用 id 對應 indate，忽略無對應及佔位日期。predateC 含文字、範圍、例外及多時刻。[venues.xml](https://www.lcsd.gov.hk/datagovhk/event/venues.xml) 152 個場地，62 個提供座標。[holiday.xml](https://www.lcsd.gov.hk/datagovhk/event/holiday.xml) 當日空表，不等於所有場地開放。|
|[城市售票網](https://data.gov.hk/en-data/dataset/hk-lcsd-event-urbtix-event/resource/dd8cb3ab-4635-4fd1-8d8a-e5cea3bca2ef)|[當日 XML](https://fs-open-1304240968.cos.ap-hongkong.myqcloud.com/prod/gprd/URBTIX_eventBatch_20261229.xml) SEND_DATE 20261229，217 組。按香港日期 YYYYMMDD 讀取。以 PERFORMANCE_DATETIME 與 REFERENCE_LINK 識別，剔除通行證等非場次資料。無即時庫存，連結不等於可訂。|
|[運輸署](https://data.gov.hk/en-data/dataset/hk-td-tis_11-pt-headway-en)|站點檔只有部分運輸模式，不把巴士站當作港鐵站，也不按直線距離推測車費、步程或時間。|
|[OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/)|只在地圖視圖按視窗載入，保留署名、Referer 及 HTTP 快取。不批量抓圖，不離線儲存地圖。自動測試攔截圖磚。|

資料及相關知識產權屬香港特別行政區政府、康樂及文化事務署、運輸署及各相關機構。來源 DATA.GOV.HK。使用與再分發須遵守[使用條款](https://data.gov.hk/en/terms-and-conditions)，包括保留署名。程式授權不涵蓋這些資料。沒有採集需登入的網頁、第三方海報或售票庫存。EventHK 不採用。其他機構須另行審查公開介面和授權。

## 地理及開放資訊
[康文署場地目錄](https://www.lcsd.gov.hk/datagovhk/venue/venue.json) 以場地名稱匹配地址、開放時間原文與特別安排。[港鐵](https://opendata.mtr.com.hk/data/mtr_lines_and_stations.csv) 提供車站清單。[運輸署](https://static.data.gov.hk/td/pt-headway-tc/stops.txt) 同名公共交通站點為距離參考點，以 TD stop_id 追溯。無匹配時保留站名供外部地圖規劃。

LCSD 按節目編號、售票網按節目連結識別。同場地共用專屬售票連結，或節目名稱、場館及首場相同才跨源合併。名稱不同的場次可能保留。confidence 為資料完整度分數，並非真實性概率。fetched_at 是下載批次起點，verified_at 僅用於額外核實，無此欄即未另核。官方票務連結取自批次白名單欄位。LCSD 地址及行政區按場館匹配，沒有經緯度的場地不在地圖顯示。

## 發佈快照
2026-12-30 09:55 HKT。已接入康文署節目、日期、場地、休館表、場地名冊，[城市售票網當日批次](https://fs-open-1304240968.cos.ap-hongkong.myqcloud.com/prod/gprd/URBTIX_eventBatch_20261230.xml)，港鐵與運輸署站點。721 筆康文署及 216 筆城市售票網活動經保守去重後共 910 筆，含 5,131 個場次或日期，639 筆有座標，192 筆有免費證據，97 個港鐵站。不保證每個日期均有確切開放時間。預約要求、提前截止、售罄、候補與即時餘額未能查明時保持未知。

[香港天文台](https://www.hko.gov.hk/en/weatherAPI/doc/files/HKO_Open_Data_API_Documentation.pdf) 九天預報只在戶外選擇時查詢。顯示對應日期及更新時間，超過一天或沒有對應預報時明示未能取得。
