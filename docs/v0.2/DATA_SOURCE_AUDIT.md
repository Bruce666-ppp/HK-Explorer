# 公开来源调查 · 2026-12-30

优先采用 [DATA.GOV.HK](https://data.gov.hk/en/terms-and-conditions) 指定的公开文件及机构订阅。下表的「网页」表示找到公开索引或详情样本，未确认开放 API、结构化订阅、批量许可或链接长期稳定性。未确认的时间、地点、价格和预约字段均不作保证。只人工摘录少量可核对的事实，未批量采集网页。

机构或方向 | 公开入口与调查结果
---|---
[M+](https://www.mplus.org.hk/en/exhibitions/) | 网页展期，未确认分场及库存
[西九](https://newsletter.westk.hk/en/what_s_new/rss/index.html) | 有 RSS 介绍，未证实涵盖当前活动分场
[大馆](https://www.taikwun.hk/en/whats-on) | 网页活动列表，需逐项查日期与登记
[PMQ](https://www.pmq.org.hk/) | 网页详情有日期、休馆、时间、场地及收费，人工 1 项
[香港设计中心](https://www.hkdesigncentre.org/en/whats-on/current-and-upcoming) | 网页有独立详情、日期、地点和部分登记条款，人工 5 项
[Design Spectrum](https://www.designspectrum.hk/vision/) | 机构网页，当前可复用日历未确认
[香港艺术中心](https://www.hkac.org.hk/) | 网页，未确认稳定结构
[香港艺术馆](https://hk.art.museum/) | 网页详情，优先保留 LCSD 覆盖
[故宫](https://www.hkpm.org.hk/en/exhibition) | 展览网页，票务另查
[艺发局](https://www.hkadc.org.hk/) | 网页项目公告，开放场次接口未确认
[旅发局](https://www.discoverhongkong.com/eng/events.html) | [开放 CSV](https://www.tourism.gov.hk/datagovhk/hktb_events/hktb_events_en.csv) 有日期与地点，末条到 2026-01-01，未导入
[贸发局](https://www.hktdc.com/event/innoex/en/about-innoex) | 展期、场地和主办链接通过 DPO JSON 接入，部分详情不可读
[数码政策办公室](https://www.digitalpolicy.gov.hk/open_data/ict_calendar/tc/event-calendar.json) | 双语 JSON，日期、场地、时段、主办链接。排除截止日与年份冲突。数码长者课程另两表已过期
[科技园](https://opendata.hkstp.org/corporate/info/v1/upcomingevent) | JSON 有日期和详情，排除日期倒置，场地另查
[数码港](https://connect.cyberport.hk/opendata/cev/cyberport_event.csv) | CSV 返回 403，停止
[InvestHK](https://www1.investhk.gov.hk/api/upcoming-events) | API 返回 503，保留网页入口
[StartmeupHK](https://www.startmeup.hk/) | 未确认可用日历，创业活动先用 DPO
[HKU](https://hkumag.hku.hk/whats-on/events/) | 博物馆网页，公众报名逐项查
[PolyU](https://www.polyu.edu.hk/sd/news-and-events/events/) | 设计学院活动网页，时间和导赏需分开
[HKUST](https://amc.hkust.edu.hk/events) | 艺术及机器创造力网页，开放订阅未确认
[CUHK](https://kto.cuhk.edu.hk/en/news-events/events) | 知识转移网页，受众资格未统一
[CityU](https://www.cb.cityu.edu.hk/research/fdac/) | 学院网页，公开时段和报名范围未确认
[Eventbrite](https://www.eventbrite.com/platform/new/api) | 网页有场次，API 资格见实时发现报告
[Meetup](https://www.meetup.com/graphql/) | GraphQL 需授权，人工核对公开详情两项，无库存
[Pink Alliance](https://www.pinkalliance.hk/contact) | 机构入口，未确认近期明确日期
[HKLGFF](https://www.hklgff.hk/) | 影片网页，未确认未来场次订阅
[Hong Kong Pride](https://hkpride.net/) | 联系入口，未证实未来场次
[Encompass HK](https://encompasshk.com/lgbtq-mentoring-2027/) | 主办方网页，人工核对一场线上说明会
[Mundo Lingo](https://mundolingo.org/faq) | 未确认香港近期场次，语言交流采用 Meetup 单场详情
[青年社区](https://www.youth.gov.hk/en/community-participation) | 网页，未确认统一公开日历
[JCCAC](https://www.jccac.org.hk/) | 未确认可提取的创意社区日历
[海滨](https://www.harbourfront.org.hk/) | 未取得足以列入的场次
[文物保育](https://www.heritage.gov.hk/) | 节庆网页，导赏需逐场核对
[文体旅局](https://www.cstb.gov.hk/datagovhk/cstbdiv013/resource.csv) | 大型文艺活动 CSV 有展期、主办、网址和地点，M 品牌和戏曲表未找到适用未来场次
[公共图书馆](https://www.hkpl.gov.hk/tc/highlights/rss.xml) | RSS 有详情链接、日期、馆址，缺时刻和预约
[康文署](https://www.lcsd.gov.hk/datagovhk/event/events.xml) | 文化 XML 与 URBTIX 继续运行。康体 JSON 最新结束日为 2024-03-27。市集、快闪和免费展另用设计中心，户外来自明确主题

手工链接见 [listings.json](../../scripts/listings.json)，自动链接和状态见 [source-health.json](../../public/source-health.json)。
