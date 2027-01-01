# V0.3 · 展览检索与活动来源

[桌面预览](discovery.png) · [手机详情](mobile.png) · [来源与逐项证据](SOURCES.md) · [机器报告](../../public/source-health.json)

基于 029f218，仅审阅分支。2027-01-01 17:50 HKT 快照，888 项去重活动。6 个自动活动源中 5 个本轮成功，HKPL 使用上次记录。人工来源从 4 增加到 15，另有 1 个交通源。完整展期 28 项（LCSD 8、HKPL 3、原人工来源 5、新增来源 12），另有结束日未公布及常设展各 1 项。

## 日期模型

- 保留旧 sessions 供日历、地图、提醒及行程使用。event_type 区分 single_session、multi_session、recurring、ongoing_exhibition、permanent 和 unknown。旧活动无字段时按可见场次兼容，无法保证已删除历史场次的分类。
- exhibition_start_date、exhibition_end_date 是香港民用日期，含首尾日。date_source_url、date_evidence 和 date_verified_at 表示日期出处和处理时间。开放文件使用解析时间，人工记录使用查阅时间，两者均不代表独立核实票务。day 表示日精度，partial 表示边界缺失。没有将最后一场、抓取日或发布日期用作展期边界。
- opening_hours 用 0 至 6 表示周日至周六，值为多个起止时间对。special_closure_dates 优先于 special_opening_hours，后者可覆盖 weekly_closed_days。last_admission_time 支持固定截止，M+ 按 last_admission_minutes 提前 30 分钟。售票处关闭不等同于停止入场。
- 完整展期即使没有预生成场次仍可搜索。LCSD 仅使用明确展览日期范围和已列日期，避免将巡展及休馆间隔补成可参观日。HKPL 的三个旧 RSS 日期范围按上次成功的明确原文迁移。常设与未公布结束日的项目仅生成滚动一年候选，选择更远日期可按需匹配。未核实日保留提示。馆历例外只覆盖已核对年份，2028 年的时刻待核。
- 确认同名、同详情链接或原有去重条件后合并证据。日期分歧存入 date_conflicts，优先官方详情，再比较核对时间。没有跨语言模糊匹配。无可靠价格分层时展示原页票价说明，预算计算仍待核实。
- 展览状态以香港今天判断，开放时间按所选日期。7 天及 30 天含截止日。最近开展按已经开始的日期倒序。展览日期排序时，待核实项目同行标注，缺少对应日期的记录排后。原综合推荐仍分组。未知结束日期的项目不会进入确定闭展筛选，下架需人工复查。

## 验证和预览

34 项 Node、14 项 Python 和 15 项 Playwright 本地通过，另完成快照校验、生产构建。真实 M+ 案例覆盖 2026-12-04 至 2027-05-09、1 月 2 日开放至 20:00、19:30 最后入场、1 月 4 日周一闭馆和三语切换。测试夹具覆盖闭展当日、已结束、缺失时段、空场次、临时关闭、跨区筛选和排序。未进行真实购票。

[分支检查与预览包](https://github.com/Bruce666-ppp/HK-Explorer/actions/workflows/check.yml?query=branch%3Afeature%2Fv0.3-expanded-discovery) 在检查通过后提供 HK-Explorer-v03-preview，保留 30 天。登录 GitHub 下载解压，安装 Node 24 后运行 Start HK Explorer.cmd 或 `node scripts/serve.mjs`，访问 [本机预览](http://127.0.0.1:4177/HK-Explorer/)。不会发布到 main。
