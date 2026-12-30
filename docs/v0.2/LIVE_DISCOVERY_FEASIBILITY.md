# 本地与实时发现

src/discovery.ts 的 LiveProvider 只接收类别、时段和取消信号。当前仅使用数据库。匹配不足五项显示放宽条件建议和机构入口。链接不附带查询或起点。未接入实时补充、自动抓取社区平台或生成替代活动。

[Meetup API](https://www.meetup.com/graphql/guide/)涉及授权和使用资格。[Eventbrite API](https://www.eventbrite.com/platform/new/api)未确认有适合本项目的匿名全城查询。网页可浏览不能证明允许采集。静态站无法保守服务端密钥。后续优先接入授权明确且支持浏览器跨域的公开日历。需要鉴权时另行审批后端，做域名白名单、限频、缓存、结构校验和合并，失败时继续使用本地快照。
