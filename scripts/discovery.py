"""Public feeds plus small, dated editorial transcriptions. No page scraping."""
import csv
from lifecycle import period, from_listing
import io
import json
import re
from datetime import datetime, date, timedelta
from pathlib import Path
from adapters import common, official, xml, field

DPO = "https://www.digitalpolicy.gov.hk/open_data/ict_calendar/"
ENDPOINTS = {
    "ict": DPO+"tc/event-calendar.json",
    "english": DPO+"en/event-calendar.json",
    "park": "https://opendata.hkstp.org/corporate/info/v1/upcomingevent",
    "mega": "https://www.cstb.gov.hk/datagovhk/cstbdiv013/resource.csv",
    "library": "https://www.hkpl.gov.hk/tc/highlights/rss.xml",
}


def span(first, last, now):
    # A listed period is not evidence of specific entry times.
    if not 0 <= (last-first).days <= 365:
        return
    d = max(first, date.fromisoformat(now[:10]))
    while d <= last:
        yield d
        d += timedelta(days=1)


def hours(detail, d):
    simple = re.fullmatch(r"(\d\d:\d\d)\s*-\s*(\d\d:\d\d)", detail)
    if simple:
        return simple.groups()
    daily = re.fullmatch(r"Opening Hours: (\d+:\d+[ap]m)-(\d+:\d+[ap]m)", detail)
    if daily:
        return tuple(datetime.strptime(t,"%I:%M%p").strftime("%H:%M") for t in daily.groups())
    am = r"(\d{1,2}:\d\d)\s*([ap]m)"
    pattern = r"(?<![-\d])(\d+)(?:-(\d+))? ([A-Za-z]+) \([^)]+\) Opening Hours: "+am+"-"+am
    for lo, hi, month, a, ap, b, bp in re.findall(pattern, detail):
        if d.strftime("%b") == month[:3] and int(lo) <= d.day <= int(hi or lo):
            return tuple(datetime.strptime(t,"%I:%M%p").strftime("%H:%M") for t in (a+ap,b+bp))
    for a,b,lo,m,y,hi in re.findall(r"(\d\d:\d\d)-(\d\d:\d\d), (\d+) ([A-Za-z]+) (\d{4})(?: - (\d+) \4 \5)?", detail):
        if d.strftime("%b") == m[:3] and d.year == int(y) and int(lo) <= d.day <= int(hi or lo):
            return a,b
    return None,None


def digital(raw, urls, now):
    rows = json.loads(raw["ict"])
    en = {x["ID"]:x for x in json.loads(raw["english"])}
    out = []
    for x in rows:
        y = en.get(x["ID"])
        if not y or any(x[k] != y[k] for k in ("EVENT_START_DATE","EVENT_END_DATE")):
            continue
        begin,end = [datetime.strptime(x[k],"%Y-%m-%d").date() for k in ("EVENT_START_DATE","EVENT_END_DATE")]
        name,detail = x["FULL_NAME_TC"],y["EVENT_TIME_DETAIL_EN"].strip()
        years = re.findall(r"\b(20\d\d)-\d+-\d+",detail)
        if (re.search("截止|結束申請|取消|延期",name) or any(not begin.year <= int(n) <= end.year for n in years)
                or not official(x["LINK_TC"])):
            continue
        e = common("ict-"+str(x["ID"]),name,y["FULL_NAME_EN"],x["VENUE_TC"],y["VENUE_EN"],
                   x["EVENT_TYPE_TC"],"DPO",urls["ict"],now)
        e.update(official_url=x["LINK_TC"],organizer=x["ORGANISER_TC"],original_text=x["EVENT_TIME_DETAIL_TC"],
                 description=x["DESCRIPTION_TC"][:800],description_en=y["DESCRIPTION_EN"][:1200])
        # The competition page covers only the final, not the full awards block.
        # HKCERT's room list disagrees with the DPO listing. Keep building only.
        if x["ID"] in ("10350142","10350143") and str(begin)=="2027-01-07":
            e.update(venue="香港會議展覽中心",venue_en="Hong Kong Convention and Exhibition Centre")
            if x["ID"]=="10350142":
                detail=""
                e.pop("original_text",None)
        for d in span(begin,end,now):
            start,stop = hours(detail,d)
            e["sessions"].append(dict(date=str(d),start=start,end=stop,flex="Opening Hours:" in detail))
        if e["sessions"]:
            out.append(e)
    return out,len(rows)


def park(raw,urls,now):
    rows = json.loads(raw["park"])["value"]
    out = []
    for x in rows:
        if re.search(r"拉斯維加斯|三藩市|Las Vegas|San Francisco", (x.get("event_title_TC") or "")+" "+(x.get("event_title_EN") or ""),re.I):
            continue
        link = official(x["event_link_TC"] or x["event_link_EN"] or "")
        if not link or not re.fullmatch(r"https://www\.hkstp\.org/[^/]+/.+/events/[\w-]+/?",link):
            continue
        try:
            lo, _, last = x["event_date"].rpartition(" - ")
            end = datetime.strptime(last,"%d %b %Y").date()
            begin = end.replace(day=int(lo)) if lo else end
        except ValueError:
            continue
        e = common("park-"+link.rstrip("/").split("/")[-1],x["event_title_TC"] or x["event_title_EN"],
                   x["event_title_EN"],"","","","HKSTP",urls["park"],now)
        e.update(official_url=link,source_type="institution",
                 sessions=[dict(date=str(d),start=None,end=None) for d in span(begin,end,now)])
        if e["sessions"]:
            if link.endswith("/life-and-health-tech-global-conference-2027") and str(begin)=="2027-05-19":
                e.update(venue="香港會議展覽中心",venue_en="Hong Kong Convention and Exhibition Centre",
                         district="灣仔區",region="hk",last_verified_at="2026-12-30T15:16:00+08:00")
            out.append(e)
    return out,len(rows)


def mega(raw,urls,now):
    rows = list(csv.DictReader(io.StringIO(raw["mega"].decode("utf-8-sig"))))
    out = []
    for x in rows:
        m = re.fullmatch(r"(\d{4})年(\d+)月(\d+)日至(?:(\d+)月)?(\d+)日",x["date_tc"])
        if not m or not official(x["website"]):
            continue
        start = date(int(m[1]),int(m[2]),int(m[3]))
        end = date(int(m[1]),int(m[4] or m[2]),int(m[5]))
        e = common("mega-"+str(start)+"-"+re.sub(r"\W","",x["event_name_en"]),x["event_name_tc"],
                   x["event_name_en"],x["venue_tc"],x["venue_en"],"","CSTB",urls["mega"],now)
        e.update(official_url=x["website"],organizer=x["organizer_tc"],original_text=x["date_tc"],
                 sessions=[dict(date=str(d),start=None,end=None) for d in span(start,end,now)])
        if e["sessions"]:
            out.append(e)
    return out,len(rows)


def library(raw,urls,now):
    rows = xml(raw["library"].replace(b"& ",b"&amp; "),"rss").findall("channel/item")
    out = []
    for x in rows:
        link = field(x,"link").replace("http://www.hkpl.gov.hk/","https://www.hkpl.gov.hk/")
        m = re.match(r"https://www\.hkpl\.gov\.hk/tc/extension-activities/event-detail/(\d+)/",link)
        desc = field(x,"description")
        dates = re.findall(r"(\d{4})年(\d+)月(\d+)日",desc)
        venue = re.search(r"地點:.*?<a [^>]+>([^<]+)</a>",desc,re.S)
        if not m or not venue or len(dates)!=2 or "至" not in desc or not official(link):
            continue
        start,end = [date(*map(int,v)) for v in dates]
        e = common("lib-"+m[1],field(x,"title"),"",venue[1].strip(),"","","HKPL",urls["library"],now)
        period(e,str(start),str(end),urls["library"],str(start)+" – "+str(end),now)
        e.update(official_url=link,sessions=[dict(date=str(d),start=None,end=None) for d in span(start,end,now)])
        if e["sessions"]:
            out.append(e)
    return out,len(rows)


def editorial(source,now):
    rows = json.loads(Path(__file__).with_name("listings.json").read_text(encoding="utf8"))[source]
    out = []
    for x in rows:
        link = official(x["url"])
        if not link:
            raise ValueError("unsafe listing")
        reviewed = x["reviewed"]
        third = source=="Meetup"
        e = common(x["id"],x["title"],x.get("en",""),x["venue"],x.get("venue_en",""),
                   x.get("topic",""),source,link,reviewed)
        e.update(organizer=x["organizer"],last_verified_at=reviewed,
                 source_type="third_party" if third else "institution")
        if not third:
            e["official_url"]=link
        if x.get("free"):
            e.update(free_status="yes",ticket_price_min=0,ticket_price_max=0,price_text="Free admission")
        if x.get("registration"):
            e.update(booking_required="yes",booking_evidence=x["registration"])
        if x.get("online"):
            e["space"]="online"
        if x.get("district"):
            e.update(district=x["district"],region=x["region"])
        if x.get("no_registration"):
            e.update(booking_required="no",booking_evidence=x["no_registration"])
        if x.get("price_text"):
            e.update(price_text=x["price_text"])
        if x.get("exhibition") or ("last" in x and "art" in e["categories"]):
            from_listing(e,x,now)
            if e["sessions"]:
                out.append(e)
            continue
        for d in span(date.fromisoformat(x["first"]),date.fromisoformat(x.get("last",x["first"])),now):
            if d.weekday()==x.get("closed") and str(d) not in x.get("exceptions",[]):
                continue
            e["sessions"].append(dict(date=str(d),start=x.get("start"),end=x.get("end"),flex="last" in x))
        if e["sessions"]:
            out.append(e)
    return out,len(rows)
