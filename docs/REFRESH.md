# 持續更新與資料核對

[發佈紀錄與手動執行](https://github.com/Bruce666-ppp/HK-Explorer/actions/workflows/pages.yml) · [線上來源狀態](https://bruce666-ppp.github.io/HK-Explorer/source-health.json)

GitHub Actions 於香港時間 02:17、08:17、14:17、20:17 排程。推送 main 或在 main 使用 Run workflow 亦會重新抓取、驗證、測試和部署。無需啟動本機。排程可能延誤或停用，超過 12 小時未成功或個別來源失敗時頁首提示。請先查 Actions 是否停用、排隊或測試失敗。修復後手動重跑並比對線上 data.json 的 attempt、last_success 和各源 at。單一源成功不代表全數成功。構建失敗保留原站。

逐一讀取，每個請求逾時 18 秒，同主機間隔至少 0.8 秒，暫時錯誤最多嘗試三次。共用並行群組。逐源快取失效時使用版本庫快照，剔除已過期場次，保留原核實時間。人工來源不會自動續期。24 小時內為近期更新，之後顯示時間，滿 72 小時建議核對，超過 7 天降低排序。票務證據另計，未知票價或時間仍可觸發待核實提示。

## 新增自動來源

- [Yat’s List](https://yatslist.com/events/city/hk.json) 公開 JSON，社交、工作坊、市集和社區聚會。保留上架頁及外部詳情連結。
- [PRISM HK](https://prism.lgbt/events.ics) 公開日曆。按活動內容判斷主題，普通興趣班不會只因來源而列入 LGBTQ+。
- [The New Normal HK](https://www.thenewnormalcharityhk.org/events) 公開支援小組日程。
- [HKUST](https://calendar.hkust.edu.hk/) 公開活動頁，只涵蓋頁面可見的活動。
- [devs.hk](https://www.devs.hk/events.json) 技術社群活動，排除徵稿截止日期。

另有 6 個原自動活動源、15 個人工來源及 1 個港鐵資料源。人工記錄見 [listings.json](../scripts/listings.json)。第三方資料按連結、名稱、場地和場次比對，衝突請核對原頁。活動筆數與場次數分開統計。多日展期只採有證據的日期。

Pink Dot HK、PrideLab、Gay Harmony、香港同志影展暫未核實可穩定讀取的近期日程。Meetup 和 Eventbrite 只使用公開索引連結或人工核實記錄。GalleriesGal 的日曆存取限制、其他清單的海外活動及場地缺漏均限制自動接入。
