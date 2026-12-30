# 2026-12-30 本地验收

Node 26.13.1、Python 3.12、Windows Chrome。生产构建及 /HK-Explorer/ 静态路径通过。单元测试 29 项、采集测试 14 项、Playwright 14 项，共 57 项通过。最后一轮浏览器测试 22.0 秒。测试使用快照时间，断网、故障和流量拦截仅限测试环境。没有进行真实报名、支付或调用收费服务。

- `python scripts/refresh.py --check`，真实下载两轮。过期、重复、价格和时间、失败回退与限次重试由 `python -m unittest discover -s tests` 覆盖。
- `npm test` 验证 18 区组合与反选、空集、真实地区匹配、跨日与指定日期、预算与预约、分类、缺失信息、无路线、排序和行程导出。
- `npm run build` 后 `npm run e2e` 测试 390 和 1440 像素的多选、车站、手填起点、交通和语言保留，另检查 320 至 1440 像素布局、键盘、地图、离线、行程及明暗主题。修复重复合并、首个地图标记被遮挡和语言选择器定位歧义后复跑通过。

[设计筛选](design.png) · [英文详情](evidence.png) · [手机行政区](districts.png) · [交通偏好](travel.png)

预览请用 Node 24+ 运行 `npm ci --ignore-scripts`、`npm run build` 和 `node scripts/serve.mjs`，打开 [本机站点](http://127.0.0.1:4177/HK-Explorer/)。本分支不触发 main 部署。未验证真实手机硬件、实时库存或端到端公交路线。
