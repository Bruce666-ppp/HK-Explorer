# 交通方案

[运输署公共交通班次资料](https://static.data.gov.hk/td/pt-headway-en/dataspec/ptheadway_dataspec.pdf)和[港铁线路表](https://opendata.mtr.com.hk/data/mtr_lines_and_stations.csv)可提供站点、线路及部分班次。现有 97 站按代码去重，参考点来自同名交通站。球面直线距离只供比较，无步行路网、换乘或候车时间。手填起点仅在当前页，外部路线链接只带已选车站或前一站。

[港铁行程指南](https://www.mtr.com.hk/mtrmobile/en/transport/trip-planner/)可供用户查询，未确认可匿名再发布的端到端接口。OSM 步行网络可配自建 OSRM 或 Valhalla，仍需专用步行配置。未调用公共演示服务。混合公交需另行校验班期、换乘及轮渡等覆盖，可考虑离线生成带版本的站间矩阵或经授权部署 OpenTripPlanner。

当前 Pages 不计算实走、实乘或静态分钟。多选和时间上限作为偏好，未知时保留结果且不计时间分。纯步行模式下既有步程上限可用直线下界排除明显超距。后续应为每次估算提供来源、适用日期与误差。
