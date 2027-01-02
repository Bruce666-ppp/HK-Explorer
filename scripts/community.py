"""Public calendar adapters. Ingest event facts only. No attendee or contact data."""
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from html import unescape
import json
import re
from urllib.parse import urlsplit
from adapters import common, official, DISTRICTS

HK = timezone(timedelta(hours=8))
ENDPOINTS = {
    "prism":"https://prism.lgbt/events.ics",
    "yat":"https://yatslist.com/events/city/hk.json",
    "tnn":"https://www.thenewnormalcharityhk.org/events",
    "ust":"https://calendar.hkust.edu.hk/",
    "dev":"https://www.devs.hk/events.json",
}
AREAS = {name+"區":region for region,name,_ in DISTRICTS}


def text(s):
    return " ".join(unescape(re.sub(r"<[^>]*>"," ",s or "")).split())


def identity(*parts):
    return sha256("\n".join(parts).encode()).hexdigest()[:20]


def record(source,title,place,url,now,topic="",institution=False):
    if not title or not official(url):
        raise ValueError("invalid listing")
    e=common(source.lower().split()[0]+"-"+identity(url,title,place),title,"",place,"",topic,source,url,now)
    e["source_type"]="institution" if institution else "third_party"
    if institution:
        e["official_url"]=url
    return e


def append(e,start,end,now,link=None):
    if start.tzinfo is None or (end and end.tzinfo is None):
        raise ValueError("missing timezone")
    a=start.astimezone(HK)
    b=end.astimezone(HK) if end else None
    if b and b<=a:
        b=None
    if (b or a)<datetime.fromisoformat(now):
        return
    slot=dict(date=a.date().isoformat(),start=a.strftime("%H:%M"),end=b.strftime("%H:%M") if b else None)
    if link:
        slot["listing"]=link
    if b and b-a>=timedelta(days=1):
        # A multi-day listing does not establish daily opening times.
        if (b-a).days>730:
            return
        e.update(period_start=a.isoformat(),period_end=b.isoformat())
        day=max(a.date(),datetime.fromisoformat(now).date())
        while day<=b.date():
            if day<b.date() or b.strftime("%H:%M")!="00:00":
                e["sessions"].append(dict(date=str(day),start=None,end=None,flex=True))
            day+=timedelta(days=1)
    else:
        e["sessions"].append(slot)


def group(rows):
    groups={}
    for e in rows:
        if not e["sessions"]:
            continue
        key=(e["title"].casefold().strip(),e.get("venue","").casefold(),e.get("organizer",""),e.get("period_start"))
        if key not in groups:
            groups[key]=e
        else:
            groups[key]["sessions"].extend(e["sessions"])
    for e in groups.values():
        e["sessions"].sort(key=lambda s:(s["date"],s["start"] or ""))
    return list(groups.values())


def prism(raw,urls,now):
    body=re.sub(r"\r?\n[ \t]","",raw["prism"].decode("utf-8-sig"))
    if "END:VCALENDAR" not in body:
        raise ValueError("incomplete calendar")
    blocks=body.split("BEGIN:VEVENT")[1:]
    out=[]
    for block in blocks:
        fields={}
        for line in block.splitlines():
            if line=="END:VEVENT":
                break
            key,_,value=line.partition(":")
            fields[key]=re.sub(r"\\([,;\\])",r"\1",value)
        if fields.get("STATUS")=="CANCELLED" or "RRULE" in fields:
            continue
        def clock(k):
            local=fields.get(k+";TZID=Asia/Hong_Kong")
            utc=fields.get(k,"")
            if local:
                return datetime.strptime(local,"%Y%m%dT%H%M%S").replace(tzinfo=HK)
            if utc.endswith("Z"):
                return datetime.strptime(utc,"%Y%m%dT%H%M%SZ").replace(tzinfo=timezone.utc)
        try:
            a,b=clock("DTSTART"),clock("DTEND")
        except ValueError:
            continue
        title,place=fields.get("SUMMARY",""),fields.get("LOCATION","")
        if not title or not a or not place or a.date().isoformat()<now[:10]:
            continue
        e=record("PRISM HK",title,place,"https://prism.lgbt/events",now)
        if a.hour==a.minute==0 and a==b:
            e["sessions"].append(dict(date=str(a.date()),start=None,end=None))
        else:
            append(e,a,b,now)
        if official(fields.get("URL","")):
            e["listing_url"]=fields["URL"]
        out.append(e)
    return group(out),len(blocks)


def json_calendar(raw,urls,now):
    yat="yat" in raw
    data=json.loads(raw["yat" if yat else "dev"])
    rows=data["events"] if yat else data
    out=[]
    for r in rows:
        title=text(r.get("title"))
        link=r.get("link") if yat else r.get("url")
        if not title or not official(link or "") or re.search(r"call for (?:sprint|proposals)|已取消|\bcancelled\b",title,re.I):
            continue
        if yat and (r.get("city_id")!="hk" or r.get("kind")!="event" or r.get("status")!="scheduled"
                    or urlsplit(link).hostname!="yatslist.com"):
            continue
        try:
            a=datetime.fromisoformat(r["start"])
            b=datetime.fromisoformat(r["end"]) if r.get("end") else None
            if not a.tzinfo or b and not b.tzinfo:
                continue
        except (KeyError,TypeError,ValueError):
            continue
        tags=r.get("categories") or ["Tech"]
        place=text(r.get("venue_tw") or r.get("venue"))
        e=record("Yat's List" if yat else "devs.hk",title,place,link,now," ".join(tags))
        e["tags"]=tags
        e["organizer"]=text(r.get("organizer") or r.get("group"))
        if yat:
            e["id"]="yat-"+identity(str(r["id"]))
            e["title_en"]=text(r.get("title_en"))
            e["venue_en"]=text(r.get("venue_en"))
            e["aliases"]=[text(r.get(k)) for k in ("title_tw","title_zh","organizer_tw","organizer_en") if r.get(k)]
            if official(r.get("url") or ""):
                e["listing_url"]=r["url"]
            d=r.get("district_tw")
            if d in AREAS:
                e.update(district=d,region=AREAS[d])
        append(e,a,b,now,link)
        if e.get("listing_url") and e["sessions"]:
            e["sessions"][0]["platform_url"]=e["listing_url"]
        out.append(e)
    return group(out),len(rows)


def charity(raw,urls,now):
    body=raw["tnn"].decode("utf8")
    blocks=body.split("eventlist-event--upcoming")[1:]
    out=[]
    for block in blocks:
        block=block.split("</article>")[0]
        head=re.search(r'<a href="(/events/[^"]+)" class="eventlist-title-link">(.*?)</a>',block,re.S)
        times=re.findall(r'<time class="event-time-localized-(?:start|end)" datetime="(\d{4}-\d\d-\d\d)">([^<]+)',block)
        if not head or len(times)!=2:
            continue
        title=re.sub(r"\s*\(Copy\)","",text(head[2])).strip()
        if re.search(r"cancelled|取消",title,re.I):
            continue
        place=re.search(r"📍([^<\n]+)",block)
        e=record("The New Normal HK",title,text(place[1]) if place else "","https://www.thenewnormalcharityhk.org"+head[1],now,"Peer support",True)
        e["organizer"]=e["source_name"]
        if "免費" in title:
            e.update(free_status="yes",ticket_price_min=0,ticket_price_max=0)
        try:
            a,b=[datetime.strptime(d+" "+text(t),"%Y-%m-%d %I:%M %p").replace(tzinfo=HK) for d,t in times]
        except ValueError:
            continue
        append(e,a,b,now,e["source_url"])
        out.append(e)
    return group(out),len(blocks)


def university(raw,urls,now):
    blocks=raw["ust"].decode("utf8").split('<div class="detail">')[1:]
    out=[]
    for block in blocks:
        head=re.search(r'<h2><a href="(/events/[^"]+)">(.*?)</a>',block,re.S)
        venue=re.findall(r'<div class="venue">(.*?)</div>',block,re.S)
        day=re.search(r'<div class="date">([^<]+)</div>',block)
        if not head or not day or not venue:
            continue
        title=text(head[2])
        if not re.search(r"exhibition|workshop|lecture|seminar|talk|festival|symposium",title,re.I) or re.search("cancelled|defense|defence|thesis",title,re.I):
            continue
        try:
            d=datetime.strptime(text(day[1]),"%d %B %Y").date().isoformat()
        except ValueError:
            continue
        if d<now[:10] or re.search(r"guangzhou|nansha|shenzhen",text(venue[-1]),re.I):
            continue
        link=official("https://calendar.hkust.edu.hk"+head[1])
        if not link:
            continue
        e=record("HKUST Calendar",title,text(venue[-1]),link,now,"University",True)
        e["organizer"]=text(venue[0]).removeprefix("Organized by ") if len(venue)>1 else "HKUST"
        e["sessions"]=[dict(date=d,start=None,end=None)]
        out.append(e)
    return group(out),len(blocks)
