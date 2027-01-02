"""One input boundary, validation unit and last-good cache entry per provider."""
from dataclasses import dataclass
from datetime import datetime, timedelta
import json
import time
from urllib.error import HTTPError
from urllib.parse import urlsplit
from pathlib import Path
from community import charity, university, json_calendar, prism
from adapters import lcsd, urbtix, stations, xml
from discovery import digital, park, mega, library, editorial
from topics import classify
from lifecycle import infer_type


@dataclass(frozen=True)
class Feed:
    id: str
    name: str
    parser: object
    keys: tuple
    method: str
    homepage: str = ""

    def parse(self, raw, urls, now):
        if self.method=="manual":
            return editorial(self.name,now)
        rows = self.parser(raw,urls,now)
        if self.parser is stations:
            return rows, len(raw["stations"].splitlines())-1
        if self.parser is lcsd:
            return rows,len(xml(raw["events"],"events"))
        if self.parser is urbtix:
            return rows,int(xml(raw["urb"],"BATCH").findtext("TOTAL"))
        return rows


FEEDS = (
    Feed("lc","LCSD",lcsd,("events","venues","dates","closed","directory"),"XML + JSON"),
    Feed("ur","URBTIX",urbtix,("urb",),"XML"),
    Feed("rail","MTR + TD",stations,("stations","stops"),"CSV"),
    Feed("ict","DPO",digital,("ict","english"),"JSON"),
    Feed("park","HKSTP",park,("park",),"JSON"),
    Feed("mega","CSTB",mega,("mega",),"CSV"),
    Feed("lib","HKPL",library,("library",),"RSS"),
    Feed("tnn","The New Normal HK",charity,("tnn",),"HTML"),
    Feed("ust","HKUST Calendar",university,("ust",),"HTML"),
    Feed("dev","devs.hk",json_calendar,("dev",),"JSON"),
    Feed("dx","HKDC",editorial,(),"manual","https://www.hkdesigncentre.org/en/whats-on/current-and-upcoming"),
    Feed("pmq","PMQ",editorial,(),"manual","https://www.pmq.org.hk/"),
    Feed("encompass","Encompass",editorial,(),"manual","https://encompasshk.com/lgbtq-mentoring-2027/"),
    Feed("meetup","Meetup",editorial,(),"manual","https://www.meetup.com/"),
    Feed("mplus","M+",editorial,(),"manual","https://www.mplus.org.hk/en/press/mplus-presents-lin-tianmiao-and-wang-gongxin-here-and-there/"),
    Feed("hkpm","HKPM",editorial,(),"manual","https://www.hkpm.org.hk/en/about/press-release/hong-kong-palace-museum-new-special-exhibition-gs-charity-foundation-presents-cultural-exchange-and-buddhist-art-along-the-silk-roads-opens-11-december-2026?login="),
    Feed("fringe","Fringe Club",editorial,(),"manual","https://www.hkfringeclub.com/en/whatson/2826-%E9%87%91%E5%AD%90%E3%80%81%E6%B2%99%E5%AD%90%E5%92%8C%E5%9C%9F%E3%80%90%E8%97%9D%E7%A9%97%E7%AF%8027%E3%80%91.html"),
    Feed("hkac","Hong Kong Arts Centre",editorial,(),"manual","https://www.hkac.org.hk/en/calendar_detail/?u=msGDLDKMe-0"),
    Feed("hkmoa","HKMoA",editorial,(),"manual","https://hk.art.museum/en/web/ma/exhibitions-and-events/tandun-visual-sound.html"),
    Feed("spm","Hong Kong Space Museum",editorial,(),"manual","https://hk.space.museum/en/web/spm/exhibitions/special-exhibitions/alat.html"),
    Feed("mh","Hong Kong Museum of History",editorial,(),"manual","https://hk.history.museum/en/web/mh/exhibition/The-Kowloon-Canton-Railway-Centenary-Archive-Exhibition.html"),
    Feed("scm","Hong Kong Science Museum",editorial,(),"manual","https://hk.science.museum/en/web/scm/exhibition/ocean2026.html"),
    Feed("hkdi","HKDI",editorial,(),"manual","https://hkdi.edu.hk/en/news/news-detail.php?news_id=932&news_type=hkdi_news&page=1"),
    Feed("polyu","PolyU Design",editorial,(),"manual","https://www.polyu.edu.hk/sd/news-and-events/events/2026/10/31-transform-shredded-money-exhibition/"),
    Feed("ust","HKUST Library",editorial,(),"manual","https://calendar.hkust.edu.hk/events/northlandia-making-solo-exhibition-michelle-fung"),
    Feed("yat","Yat's List",json_calendar,("yat",),"JSON"),
    Feed("prism","PRISM HK",prism,("prism",),"ICS"),
)


def limited(fetch):
    last = {}
    def get(url):
        host = urlsplit(url).hostname
        for attempt in range(3):
            time.sleep(max(0, last.get(host,0)+0.8-time.monotonic()))
            last[host]=time.monotonic()
            try:
                return fetch(url)
            except OSError as err:
                if attempt==2 or isinstance(err,HTTPError) and err.code not in (500,502,503,504):
                    raise
                time.sleep(2**attempt)
    return get


def active(rows,now):
    out = []
    for e in rows:
        keep = []
        for s in e["sessions"]:
            stop = s["end"] or s["start"] or "23:59"
            day = datetime.fromisoformat(s["date"])
            if s["end"] and s["start"] and stop <= s["start"]:
                day += timedelta(days=1)
            if day.strftime("%Y-%m-%dT")+stop >= now[:16] and not (e.get("period_end") and e["period_end"]<=now):
                keep.append(s)
        if keep:
            out.append({**e,"sessions":keep})
    return out


def freshness(at,now):
    if not at:
        return "unknown"
    age=(datetime.fromisoformat(now)-datetime.fromisoformat(at)).total_seconds()/3600
    return "unknown" if age<0 else "recent" if age<=24 else "normal" if age<72 else "check" if age<=168 else "old"


def annotate(e,feed,now,failed):
    e.update(source_id=feed.id,categories=classify(e),
             verification_status="third_party" if e["source_type"]=="third_party" else "official",
             data_freshness=freshness(e["fetched_at"],now),fallback=failed)
    infer_type(e)
    return e


def write_json(path,value):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    tmp.replace(path)


def collect(feed,urls,get,now,previous,cache,validate):
    old = next((s for s in previous.get("sources",[]) if s["name"]==feed.name),{})
    rail = feed.parser is stations
    manual = feed.method=="manual"
    path = cache/(feed.id+".json") if cache else None
    info = dict(id=feed.id,name=feed.name,method=feed.method,attempt=now,duplicates=0,
                url=feed.homepage or urls[feed.keys[0]],raw=None)
    def check(rows):
        if rail:
            if not rows or any(not s["id"] or not s["name"] for s in rows):
                raise ValueError("invalid stations")
        elif rows:
            validate(dict(version=1,events=rows))
    try:
        raw = {k:get(urls[k]) for k in feed.keys}
        rows,count = feed.parse(raw,urls,now)
        info["raw"] = count
        if not rows and not manual:
            raise ValueError("no eligible records")
        if not rail:
            rows = [annotate(e,feed,now,False) for e in active(rows,now)]
        check(rows)
        at = max((e["fetched_at"] for e in rows),default=old.get("at","")) if manual else now
        info.update(at=at,status="reviewed" if manual else "ok")
        if path:
            write_json(path,dict(at=at,rows=rows))
    except Exception as err:
        print("::warning::",feed.name,type(err).__name__)
        info.update(error=type(err).__name__+(" HTTP "+str(err.code) if isinstance(err,HTTPError) else ""),at=old.get("at",""))
        rows = previous.get("stations",[]) if rail else [
            dict(e) for e in previous.get("events",[]) if e["source_name"]==feed.name]
        # A merged public row may already include secondary links on a cold start.
        for row in rows:
            if row.get("also_from"):
                row.pop("also_from")
                row.pop("links",None)
                row["raw_source_reference"]=row["id"]
        if path and path.is_file():
            try:
                saved=json.loads(path.read_text(encoding="utf8"))
                if info["at"] <= saved["at"] <= now:
                    check(saved["rows"])
                    rows,info["at"]=saved["rows"],saved["at"]
            except (ValueError,KeyError,TypeError,OSError):
                print(feed.name,"cache invalid")
        if feed.id=="lib":
            from lifecycle import restore_library
            for row in rows:
                restore_library(row)
        if not rail:
            rows = [annotate(e,feed,now,True) for e in active(rows,now)]
        info["status"]="fallback" if rows else "unavailable"
    info["freshness"]=freshness(info["at"],now)
    info["stale"]=info["freshness"] in ("old","unknown")
    info["count"]=len(rows)
    info["periods"]=sum(bool(e.get("exhibition_start_date") and e.get("exhibition_end_date")) for e in rows)
    return info,rows
