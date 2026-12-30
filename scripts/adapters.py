"""Strict parsers for the two public cultural feeds. No network or browser dependencies."""
import csv
import io
import json
import re
from datetime import datetime, date, timedelta
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET


def xml(data, tag):
    if b"<!DOCTYPE" in data.upper() or b"<!ENTITY" in data.upper() or b"\x00" in data:
        raise ValueError("unsupported XML")
    root = ET.fromstring(data)
    if root.tag != tag:
        raise ValueError("unexpected schema")
    return root


def field(x, k):
    return (x.findtext(k) or "").strip() if x is not None else ""


def official(url):
    try:
        p = urlsplit(url)
        if p.scheme == "https" and p.hostname and not p.username and not p.port and re.fullmatch(
            r"[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}", p.hostname
        ) and not re.search(r"[\s\\]", url):
            return url
    except ValueError:
        pass


def ticket(url):
    return url if re.fullmatch(r"https://www\.urbtix\.hk/(?:event-detail/\d+/?|performance-detail\?eventId=\d+&performanceId=\d+)", url or "") else None


def price(text):
    if re.fullmatch(r"(?:憑票)?免費(?:節目|入場)(?:\s*\(先到先得\))?", text):
        return dict(ticket_price_min=0, ticket_price_max=0, free_status="yes")
    if not re.match(r"^\$\d", text) or re.search(r"免費|折扣|以下|以上|起|另收", text):
        return {}
    values = [int(n.replace(",", "")) for n in re.findall(r"\$(\d+(?:,\d{3})*)(?![\d.])", text)]
    if values and min(values) > 0:
        return dict(ticket_price_min=min(values), ticket_price_max=max(values), free_status="no")
    return {}


DISTRICTS = [
    ("hk", "中西", "上環|中西區|香港大會堂|大會堂公共|石塘咀|香港動植物|士美非路"),
    ("hk", "灣仔", "香港中央圖書館|伊利沙伯體育館|香港演藝學院|香港會議展覽|黃泥涌|駱克道|灣仔|HarbourChill"),
    ("hk", "東", "西灣河|北角|香港電影資料館|東區|鰂魚涌|柴灣|小西灣|耀東|電氣道"),
    ("hk", "南", "薄扶林|香港仔|赤柱|鴨脷洲|南區"),
    ("kl", "油尖旺", "香港文化中心|香港太空館|香港體育館|油麻地|油蔴地|油尖旺|花園街|尖沙咀|大角咀|K11|香港藝術館|香港科學館|香港歷史博物館"),
    ("kl", "深水埗", "深水埗|石硤尾|元州街|荔枝角|保安道"),
    ("kl", "九龍城", "高山劇場|土瓜灣|紅磡|九龍城|九龍公共|啟德"),
    ("kl", "黃大仙", "牛池灣|黃大仙|新蒲崗|樂富|富山|慈雲山|龍興"),
    ("kl", "觀塘", "觀塘|牛頭角|東九文化中心|秀茂坪|藍田|瑞和街|順利邨|鯉魚門"),
    ("nt", "沙田", "沙田|香港文化博物館|瀝源|圓洲角|馬鞍山"),
    ("nt", "葵青", "葵涌|青衣|葵青"),
    ("nt", "荃灣", "荃灣|石圍角"),
    ("nt", "屯門", "屯門|蝴蝶邨|大興公共"),
    ("nt", "元朗", "元朗|天水圍|屏山"),
    ("nt", "北", "北區|上水|粉嶺|沙頭角"),
    ("nt", "大埔", "大埔"),
    ("nt", "西貢", "西貢|將軍澳|調景嶺|香港單車館"),
    ("nt", "離島", "大澳|梅窩|南丫島|東涌|坪洲|長洲"),
]


def locate(venue):
    for region, district, pattern in DISTRICTS:
        if re.search(pattern, venue):
            return dict(region=region, district=district + "區")
    return {}


def point(lat, lng):
    if lat and lng and 22.1 < float(lat) < 22.6 and 113.8 < float(lng) < 114.5:
        return dict(lat=float(lat), lng=float(lng))
    return {}


def category(title, code, venue):
    rules = {
        "art": r"展覽|畫展|巡迴展|展板|藝術展|作品展|攝影展|Exhibition|inc4sc4$",
        "design": r"設計|design\b", "architecture": r"建築|architecture",
        "tech": r"科技|人工智能|機械人|\bAI\b|編程|數碼科技",
        "workshop": r"工作坊|研習班|課程|培訓班|講座|workshop|inc4sc14$",
        "film": r"放映|電影|Film|Omnimax|inc4sc5$",
        "music": r"音樂|演唱會|交響|合唱|管弦|鋼琴|Music|Concert|inc4sc(?:1|9)$",
        "show": r"舞劇|戲劇|粵劇|歌劇|話劇|演出|舞蹈|Theatre|Opera|Dance|Multi-Arts|inc4sc[2367]$",
        "outdoor": "戶外|露天|outdoor", "walk": "城市漫遊|導賞團|city walk",
        "food": "美食|烹飪|cooking", "social": "社交聚會|交流會|meetup",
        "language": "語言交流|language exchange",
        "friendly": r"LGBTQ\+?[- ]?(?:友善|friendly)",
    }
    tags = [key for key, regex in rules.items() if re.search(regex, title + " " + code, re.I)]
    if "博物館" in venue or "博物館" in title:
        tags.append("museum")
    return tags or ["other"]


def common(key, title, en, venue, venue_en, code, source, url, now):
    cats = category(title, code, venue)
    return dict(id=key, title=title, title_en=en, venue=venue, venue_en=venue_en,
                categories=cats, category_evidence=code, time_zone="Asia/Hong_Kong",
                currency="HKD", sessions=[], free_status="unknown", booking_required="unknown",
                booking_status="unknown", cancellation_state="unknown", source_type="government",
                source_name=source, source_url=url, fetched_at=now, last_seen_at=now,
                raw_source_reference=key, **locate(venue))


def parse_day(raw):
    try:
        return datetime.strptime(raw, "%Y%m%d").date() if re.fullmatch(r"\d{8}", raw) else None
    except ValueError:
        return None


def fragments(text, d):
    """Intersect official indate with weekday, listed exceptions and per-line ranges."""
    text = re.sub(r"\n\s*(?=\d\d?:\d\d)", " ", text)
    lines = re.split(r"[;\n；]+", text)
    for line in lines:
        week = re.search(r"逢(?:星期|周|週)([一二三四五六日、, 及至]+)", line)
        if week:
            if "一二三四五六日"[d.weekday()] not in week[1]:
                continue
            if "除外" in line:
                exceptions = re.split(r"[:：]\d\d|\d{4}-\d{4}", line)
                last = exceptions[-1]
                if re.search(rf"(?<!\d)0?{d.day}/0?{d.month}(?!\d)|(?<!\d)0?{d.month}月0?{d.day}日", last):
                    continue
        dates = re.findall(r"(?:(\d{1,2})\s*[-–]\s*)?(\d{1,2})/(\d{1,2})/(20\d\d)", line)
        if dates:
            try:
                first, dd, mm, yy = dates[0]
                lo = date(int(yy), int(mm), int(first or dd))
                _, dd, mm, yy = dates[-1]
                hi = date(int(yy), int(mm), int(dd))
                if not lo <= d <= hi:
                    continue
            except ValueError:
                continue
        elif len(lines) > 1 and not week and not re.search(r"/20\d\d", line):
            continue
        yield line


def sessions(text, d, duration="", flex=False):
    found = {}
    for line in fragments(text, d):
        line = re.sub(r"(?<!\d)(\d\d)(\d\d)\s*-\s*(\d\d)(\d\d)(?!\d)", r"\1:\2-\3:\4", line)
        pairs = re.findall(r"(?<!\d)([0-2]?\d:[0-5]\d)(?:\s*[-–至]\s*([0-2]?\d:[0-5]\d))?", line)
        for start, end in pairs or [("", "")]:
            if any(v and int(v.split(":")[0]) > 23 for v in [start, end]):
                continue
            item = dict(date=d.isoformat(), start=start.zfill(5) if start else None, end=end.zfill(5) if end else None)
            if flex and start and end:
                item["flex"] = True
            if start and not end:
                m = re.fullmatch(r"(?:大?約)?\s*(?:(\d+)\s*小時)?\s*(?:(\d+)\s*分鐘?)?", duration)
                if m:
                    mins = int(m[1] or 0) * 60 + int(m[2] or 0)
                    if 0 < mins < 720:
                        item.update(end=(datetime.strptime(start, "%H:%M") + timedelta(minutes=mins)).strftime("%H:%M"), estimated=True)
            found[start] = item
    if len(found) > 1:
        found.pop("", None)
    return list(found.values())


def lcsd(raw, urls, now):
    today = date.fromisoformat(now[:10])
    directory = {v["Name_cn"]:v for v in json.loads(raw["directory"].decode("utf-8-sig"))}
    venues = {x.get("id"): x for x in xml(raw["venues"], "venues")}
    dates = {x.get("id"): {parse_day(y.text or "") for y in x.findall("indate")} for x in xml(raw["dates"], "event_dates")}
    holiday = xml(raw["closed"], "holiday")
    closed = {(x.get("id") or field(x, "venueid"), parse_day(v.text or "")) for x in holiday for v in x if v.tag in ("indate","date","holiday")}
    out = []
    for x in xml(raw["events"], "events"):
        get = lambda k: field(x, k)
        title, key, loc = get("titlec"), x.get("id"), get("venueid")
        if not title or not key or re.search("已取消|節目取消|活動取消|取消演出|已延期|cancelled", title+get("remarkc"), re.I):
            continue
        venue = venues.get(loc)
        e = common("lc-"+key, title, get("titlee"), field(venue,"venuec"), field(venue,"venuee"),get("cat2"), "LCSD", urls["events"], now)
        e.update(point(field(venue,"latitude"), field(venue,"longitude")))
        address = directory.get(e["venue"].split(" (")[0])
        if address:
            e.update(address=address["Address_cn"],address_en=address["Address_en"],
                     hours=address["OpeningHour_cn"],hours_en=address["OpeningHour_en"],
                     closures=" ".join(address[k] for k in ("ClosedOn_cn","PublicHolidayOpeningHour_cn","Remark_cn") if address.get(k))[:700],
                     venue_source=urls["directory"])
        pre, cost = get("predateC"), get("pricec")
        e.update(description=get("descc")[:1400], description_en=get("desce")[:2000], original_text=pre,
                 organizer=get("presenterorgc"), price_text=cost, official_url=official(get("urlc")) or official(get("urle")),
                 booking_url=ticket(get("urlc")) or ticket(get("tagenturlc")), **price(cost))
        evidence = cost+" "+get("remarkc")
        yes = re.search("報名入場|實名登記抽籤|須預先登記|必須預約|須預先報名",evidence)
        no = re.search("毋須登記|毋須預約|無需預約|免預約|免費入場 .?先到先得.?",evidence)
        if yes and not no:
            e.update(booking_required="yes",booking_evidence=yes[0])
        if no and not yes and "部分" not in evidence:
            e.update(booking_required="no",booking_evidence=no[0])
        desc = get("descc")+" "+get("remarkc")
        languages = {"yue":"(?:以|用)(?:廣東話|粵語)(?:主講|進行|授課|演出)", "zh":"(?:以|用)普通話(?:主講|進行|授課|演出)", "en":"(?:以|用)英語(?:主講|進行|授課|演出)"}
        matched = [code for code,rule in languages.items() if re.search(rule,desc)]
        if len(matched)==1:
            e["language"]=matched[0]
        if "戶外" in title:
            e["space"]="outdoor"
        if "室內" in title and "室內樂" not in title:
            e["space"]="indoor"
        for d in sorted(v for v in dates.get(key,set()) if v and today-timedelta(days=1)<=v<today+timedelta(days=730) and (loc,v) not in closed):
            e["sessions"] += sessions(pre,d,get("progtimec"),"art" in e["categories"])
        if e["sessions"]:
            out.append(e)
    return out


def urbtix(raw, urls, now):
    root = xml(raw["urb"], "BATCH")
    rows = root.findall("EVENTS/EVENT")
    if int(root.findtext("TOTAL","-1")) != len(rows) or parse_day(root.findtext("SEND_DATE","")) != date.fromisoformat(now[:10]):
        raise ValueError("URBTIX batch mismatch")
    out=[]
    for x in rows:
        get=lambda k:field(x,k)
        url=ticket(get("REFERENCE_LINK"))
        name=get("EVENT_TC")
        loc=get("LOCATION/VENUE_TC")
        if not name or not url or loc in ("","-") or re.search(r"通行證|已取消|套票代用|已延期",name):
            continue
        e=common("ur-"+url.rstrip("/").split("/")[-1], name,get("EVENT_EG"),loc,get("LOCATION/VENUE_EG"),get("CATEGORY/MAIN_CAT/EG"),"URBTIX",urls["urb"],now)
        e.update(official_url=url,booking_url=url,region={"香港":"hk","九龍":"kl","新界":"nt"}.get(get("LOCATION/REGION_TC"),e.get("region")))
        for p in x.findall("PERFORMANCES/PERFORMANCE"):
            try:
                dt=datetime.strptime(field(p,"PERFORMANCE_DATETIME"),"%Y-%m-%d %H:%M")
            except ValueError:
                continue
            if dt.date().isoformat()<now[:10] or dt.strftime("%H:%M")=="23:59" or "取消" in field(p,"TITLE_TC"):
                continue
            e["sessions"].append(dict(date=dt.date().isoformat(),start=dt.strftime("%H:%M"),end=None,url=ticket(field(p,"REFERENCE_LINK"))))
        if e["sessions"]:
            out.append(e)
    return out


def stations(raw, urls, now):
    def read(key):
        return csv.DictReader(io.StringIO(raw[key].decode("utf-8-sig")))
    stops={}
    for row in read("stops"):
        for name in row["stop_name"].split("|"):
            m=re.fullmatch(r"(?:\[\S+\] )?(?:港鐵)?(.+?)(?:港鐵)?站(?:[ ,，-].*|巴士總站|總站)?", name)
            if m:
                stops.setdefault(m[1],dict(reference="TD "+row["stop_id"],**point(row["stop_lat"], row["stop_lon"])))
    result={}
    for row in read("stations"):
        code=row["Station Code"]
        name=row["Chinese Name"].strip()
        if not code or not name:
            continue
        result[code]=dict(id=code,name=name,en=row["English Name"].strip(),**stops.get(name,{}))
    return sorted(result.values(),key=lambda s:s["en"])
