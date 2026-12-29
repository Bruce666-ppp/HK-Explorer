# 資料來源與核實方法

2026-12-29 HKT 自官方目錄所列下載點實測。以下數量是輸入記錄，會再去重、排除過期、無效與非活動記錄。

|來源|檢查及使用範圍|
|---|---|
|[康文署文化節目](https://data.gov.hk/en-data/dataset/hk-lcsd-event-event-cultural)|[events.xml](https://www.lcsd.gov.hk/datagovhk/event/events.xml) 753 筆。[eventDates.xml](https://www.lcsd.gov.hk/datagovhk/event/eventDates.xml) 919 組，用 id 對應 indate，忽略無對應及佔位日期。predateC 含文字、範圍、例外及多時刻。[venues.xml](https://www.lcsd.gov.hk/datagovhk/event/venues.xml) 152 個場地，62 個提供座標。[holiday.xml](https://www.lcsd.gov.hk/datagovhk/event/holiday.xml) 當日空表，不等於所有場地開放。|
|[城市售票網](https://data.gov.hk/en-data/dataset/hk-lcsd-event-urbtix-event/resource/dd8cb3ab-4635-4fd1-8d8a-e5cea3bca2ef)|[當日 XML](https://fs-open-1304240968.cos.ap-hongkong.myqcloud.com/prod/gprd/URBTIX_eventBatch_20261229.xml) SEND_DATE 20261229，217 組。按香港日期 YYYYMMDD 讀取。以 PERFORMANCE_DATETIME 與 REFERENCE_LINK 識別，剔除通行證等非場次資料。無即時庫存，連結不等於可訂。|
|[運輸署](https://data.gov.hk/en-data/dataset/hk-td-tis_11-pt-headway-en)|站點檔只有部分運輸模式，不把巴士站當作港鐵站，也不按直線距離推測車費、步程或時間。|
|[OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/)|只在地圖視圖按視窗載入，保留署名、Referer 及 HTTP 快取。不批量抓圖，不離線儲存地圖。自動測試攔截圖磚。|

資料及相關知識產權屬香港特別行政區政府、康樂及文化事務署、運輸署及各相關機構。來源 DATA.GOV.HK。使用與再分發須遵守[使用條款](https://data.gov.hk/en/terms-and-conditions)，包括保留署名。程式授權不涵蓋這些資料。沒有採集需登入的網頁、第三方海報或售票庫存。EventHK 不採用。其他機構須另行審查公開介面和授權。
