"""Build the public snapshot atomically. A failed feed never renews its last success."""
import argparse
import gzip
import json
import re
from datetime import datetime, timedelta, timezone, date
from pathlib import Path
from urllib.request import HTTPRedirectHandler, build_opener, Request

from adapters import stations, ticket, official
from discovery import ENDPOINTS
from community import ENDPOINTS as COMMUNITY
from urllib.parse import urlsplit
from lifecycle import merge_period
from feeds import FEEDS, collect, limited, write_json

HK = timezone(timedelta(hours=8))
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/data.json"
BASE = "https://www.lcsd.gov.hk/datagovhk/event/"
CREDIT = "© HKSAR Government, LCSD, Transport Department, MTR Corporation, DPO, HKSTP, CSTB, HKPL and listed providers. Open data via DATA.GOV.HK. Data rights belong to their respective owners."
def endpoints(today):
    return dict(**ENDPOINTS,**COMMUNITY,directory="https://www.lcsd.gov.hk/datagovhk/venue/venue.json",events=BASE+"events.xml",venues=BASE+"venues.xml",dates=BASE+"eventDates.xml",
                closed=BASE+"holiday.xml",urb="https://fs-open-1304240968.cos.ap-hongkong.myqcloud.com/prod/gprd/URBTIX_eventBatch_"+today.replace("-","")+".xml",
                stations="https://opendata.mtr.com.hk/data/mtr_lines_and_stations.csv",
                stops="https://static.data.gov.hk/td/pt-headway-tc/stops.txt")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        raise ValueError("redirect blocked")


def fetch(url):
    req=Request(url,headers={"User-Agent":"HKExplorer/1.0 (+https://github.com/Bruce666-ppp/HK-Explorer)"})
    with build_opener(NoRedirect()).open(req,timeout=18) as response:
        stream=gzip.GzipFile(fileobj=response) if response.headers.get('Content-Encoding','').lower()=='gzip' else response
        b=stream.read(16_000_001)
        if len(b)>16_000_000:
            raise ValueError("oversized response")
        return b


def clean(d):
    return {k:v for k,v in d.items() if v is not None and v!=""}


def canonical(url):
    p=urlsplit(url or "")
    host=p.hostname or ""
    if host in ("luma.com","lu.ma"):
        host="luma.com"
    if "eventbrite." in host and re.search(r"\d{8,}/?$",p.path):
        return "eventbrite:"+p.path.rstrip("/").split("-")[-1]
    if host.endswith("meetup.com") and "/events/" in p.path:
        return "meetup:"+p.path.rstrip("/").split("/")[-1]
    return host+p.path.rstrip("/") if len(p.path)>3 else ""


def combine(rows, health=None):
    """Coalesce shared event links, or identical title/venue/session signatures."""
    listings, names = {}, {}
    result, byid, signatures, places = [], {}, {}, {}
    for event in rows:
        if event.get("lat"):
            places.setdefault(event["venue"].split(" (")[0],set()).add((event["lat"],event["lng"]))
    for e in rows:
        loc=e.get("venue","").split(" (")[0]
        points=places.get(loc,set())
        if not e.get("lat") and len(points)==1:
            e["lat"],e["lng"]=next(iter(points))
        ss=e["sessions"]
        name=re.sub(r"[\s《》〈〉「」—：:,，]+","",e["title"]).lower()
        signature=(name,loc,ss[0]["date"],ss[0]["start"])
        url=(e.get("booking_url") or "").rstrip("/")
        prev=byid.get((url,loc)) if url else None
        # Match overlapping library ranges even if the LCSD subset ends earlier.
        if e["source_name"]=="HKPL":
            prev=next((r for r in result if r["source_name"]=="LCSD"
                       and r.get("venue")==loc and re.sub(r"[\s–―—-]","",r["title"])==re.sub(r"[\s–―—-]","",e["title"])
                       and {v["date"] for v in r["sessions"]}.intersection(v["date"] for v in ss)),None)
        if not prev and e.get("official_url") and e.get("date_source_url"):
            prev=next((v for v in result if v.get("official_url")==e["official_url"] and v["title"]==e["title"]),None)
        external=canonical(e.get("listing_url") or e.get("official_url") or (e["source_url"] if e["source_name"] in ("Meetup","devs.hk") else ""))
        day=ss[0]["date"]
        norm=re.sub(r"[\W_]+","",e["title"].casefold())
        if not prev and external:
            prev=listings.get((external,day))
        if not prev and e.get("source_name")=="Yat's List":
            prev=next((p for p in result if p["source_name"]=="Meetup" and
                       any(canonical(s.get("platform_url"))==canonical(p["source_url"]) for s in ss if s.get("platform_url"))),None)
        if not prev and e["source_type"]=="third_party" and len(norm)>=12:
            prev=names.get((norm,day,ss[0]["start"]))
            if not prev and len(norm)>=24:
                candidate=names.get((norm,day,None))
                # Same long title, local date and named venue across calendars.
                def venue_key(row):
                    return re.split(r"[,，]",row.get("venue") or "")[0].casefold().strip()
                if candidate and candidate["source_name"]!=e["source_name"]:
                    a,b=sorted((venue_key(candidate),venue_key(e)),key=len)
                    if len(a)>=6 and (a==b or b.startswith(a+" ")):
                        prev=candidate
        if not prev and signature[1] and signature[3]:
            prev=signatures.get(signature)
        if prev and prev.get("booking_url") and url and prev["booking_url"].rstrip("/")!=url:
            prev=None
        if prev and (prev["source_name"]!=e["source_name"] or e["source_type"]=="third_party"):
            if not prev.get("fallback") and e.get("fallback"):
                if health:
                    health[e["source_name"]]["duplicates"]+=1
                continue
            if health:
                health[e["source_name"]]["duplicates"]+=1
            merge_period(prev,e)
            prev.setdefault("links",[]).append(e["source_url"])
            prev.setdefault("also_from",[]).append(e["source_name"])
            if e.get("official_url") and not prev.get("official_url"):
                prev["official_url"]=e["official_url"]
            if e.get("listing_url") and not prev.get("listing_url") and prev["source_name"]!="Meetup":
                prev["listing_url"]=e["listing_url"]
            if e["source_type"]=="third_party" and ss[0]["start"]!=prev["sessions"][0]["start"] and day==prev["sessions"][0]["date"]:
                prev["time_conflict"]=True
                continue
            prev["raw_source_reference"]+=" + "+e["id"]
            prev["booking_url"]=url or prev.get("booking_url")
            # URBTIX supplies booking links, never seats. Do not erase LCSD end times.
            current={(s["date"],s["start"]):s for s in prev["sessions"]}
            for s in ss:
                key=s["date"],s["start"]
                if key in current:
                    if s.get("url"):
                        current[key]["url"]=s["url"]
                else:
                    prev["sessions"].append(s)
            continue
        if url:
            byid[(url,loc)]=e
        if external:
            listings[(external,day)]=e
        names[(norm,day,ss[0]["start"])]=e
        names[(norm,day,None)]=e
        signatures[signature]=e
        result.append(e)
    for e in result:
        unique={(s["date"],s["start"] or ""):s for s in e["sessions"]}
        e["sessions"]=[unique[k] for k in sorted(unique)]
        e["confidence"]=min(100,45+15*bool(e.get("official_url"))+15*bool(e.get("lat"))+10*("ticket_price_min" in e)+10*bool(e["sessions"][0]["start"])+5*bool(e.get("links")))
    return [clean(e) for e in result]


def validate(payload):
    events=payload["events"]
    ids=set()
    if not events or payload["version"]!=1:
        raise ValueError("empty or invalid data")
    for e in events:
        if not official(e["source_url"]) or (e.get("official_url") and not official(e["official_url"])):
            raise ValueError("invalid source")
        if not e["id"] or e["id"] in ids or not e["title"] or not e["sessions"] or not e["categories"]:
            raise ValueError("invalid event "+e["id"])
        ids.add(e["id"])
        if e.get("date_source_url"):
            if not official(e["date_source_url"]) or not e.get("date_evidence"):
                raise ValueError("missing exhibition evidence")
            if e.get("exhibition_end_date") and (e.get("event_type")=="permanent" or
                    date.fromisoformat(e["exhibition_end_date"])<date.fromisoformat(e["exhibition_start_date"])):
                raise ValueError("invalid exhibition range")
        if e.get("booking_url") and not ticket(e["booking_url"]):
            raise ValueError("unexpected ticket link")
        if e["free_status"]=="yes" and e.get("ticket_price_max")!=0:
            raise ValueError("free mismatch")
        if e["booking_status"]!="unknown" and not e.get("verified_at"):
            raise ValueError("missing evidence")
        if e["currency"]!="HKD" or e["time_zone"]!="Asia/Hong_Kong":
            raise ValueError("wrong units")
        for s in e["sessions"]:
            date.fromisoformat(s["date"])
            for key in ["start","end"]:
                if s[key]:
                    datetime.strptime(s[key],"%H:%M")
            if s.get("url") and not ticket(s["url"]):
                raise ValueError("unexpected session link")


def build(previous, get=fetch, now=None, cache=None):
    now=now or datetime.now(HK).isoformat(timespec="seconds")
    urls=endpoints(now[:10])
    data={"version":1,"events":[],"sources":[],"stations":[],"credit":CREDIT}
    if cache:
        cache.mkdir(parents=True,exist_ok=True)
    read=limited(get) if get is fetch else get
    for feed in FEEDS:
        info,rows=collect(feed,urls,read,now,previous,cache,validate)
        data["sources"].append(info)
        if feed.parser is stations:
            data["stations"]=rows
        else:
            data["events"].extend(rows)
    failed=not any(s["status"]=="ok" and s["id"]!="rail" for s in data["sources"])
    if failed and previous.get("events") and not cache:
        # A cold public snapshot is already merged. Never merge it a second time.
        from feeds import active
        from feeds import freshness
        data["events"]=[{**e,"fallback":True,"data_freshness":freshness(e["fetched_at"],now)} for e in active(previous["events"],now)]
    else:
        data["events"]=combine(data["events"],{s["name"]:s for s in data["sources"]})
    data["last_success"]=max((s["at"] for s in data["sources"] if s["method"]!="manual" and s["id"]!="rail" and s["at"]),default="")
    data["attempt"]=now
    validate(data)
    return data,failed


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--output",type=Path,default=OUTPUT)
    args=parser.parse_args()
    file=args.output
    old=json.loads(file.read_text(encoding="utf-8")) if file.exists() else {}
    if args.check:
        validate(old)
        print("Snapshot valid",len(old["events"]))
        return
    data,failed=build(old,cache=ROOT/'.cache'/'feeds' if file==OUTPUT else None)
    for source in data["sources"]:
        print(source["name"],source["status"],source["count"],source["at"])
    print(len(data["events"]),"events",sum(len(e["sessions"]) for e in data["events"]),"sessions")
    write_json(file.with_name("source-health.json"),data["sources"])
    write_json(file,data)
    if failed:
        print("::warning::All remote activity feeds failed. Check source-health.json.")
if __name__=="__main__":
    main()
