# 兼容 v1 结构

事件主键 id，官方标题 title 和可用的 title_en，说明 description，主办方 organizer，分类 categories，线索 category_evidence。scripts/topics.py 使用标题、类别代码、来源、机构和限定描述短语，多标签不互斥。source_id / source_name / source_type / source_url / raw_source_reference 追踪原记录。also_from 和 links 保存并入来源。相同售票链接与场地或题名、地点及首场时刻相同才合并，图书馆另检查同名同馆及日期相交。不会据此声称独立核实。

venue / region / district / lat / lng 可缺。sessions 的 date、start、end 在 time_zone 指定的香港时间内解释，结束早于开始则跨日。flex 表示开放时段，estimated 表示推算。只有日期时，展期内记录是查询候选，不能保证每天开门。

official_url 与 booking_url 分开。ticket_price_min/max、currency、free_status 分别表示面价与免费证据。booking_required 为 yes/no/unknown。booking_status 可用 open、sold_out、not_open、closed、waitlist、unknown。票务入口不会产生可售状态，须有 booking_evidence 和新鲜的 verified_at 才能显示已核实库存。来源核对时间 last_verified_at 与票务独立。

fetched_at 记录抓取或人工摘录时间。verification_status 支持 official、third_party、unverified、cross_verified，过期状态由 data_freshness 及浏览器时间叠加。confidence 是字段完整度分数，不代表概率。
