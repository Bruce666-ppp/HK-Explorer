"""Build the public snapshot atomically. A failed feed never renews its last success."""
import argparse
import json
import re
from datetime import datetime, timedelta, timezone, date
from pathlib import Path
from urllib.request import HTTPRedirectHandler, build_opener, Request

from adapters import lcsd, urbtix, stations, ticket

HK = timezone(timedelta(hours=8))
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public/data.json"
BASE = "https://www.lcsd.gov.hk/datagovhk/event/"
CREDIT = "© HKSAR Government, LCSD, Transport Department, MTR Corporation and relevant organisations. Source: DATA.GOV.HK. Data rights belong to their respective owners."
SOURCES = [("LCSD", lcsd, ["events","venues","dates","closed","directory"]),("URBTIX", urbtix, ["urb"]),("MTR + TD",stations, ["stations","stops"])]


def endpoints(today):
    return dict(directory="https://www.lcsd.gov.hk/datagovhk/venue/venue.json",events=BASE+"events.xml",venues=BASE+"venues.xml",dates=BASE+"eventDates.xml",
                closed=BASE+"holiday.xml",urb="https://fs-open-1304240968.cos.ap-hongkong.myqcloud.com/prod/gprd/URBTIX_eventBatch_"+today.replace("-","")+".xml",
                stations="https://opendata.mtr.com.hk/data/mtr_lines_and_stations.csv",
                stops="https://static.data.gov.hk/td/pt-headway-tc/stops.txt")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        raise ValueError("redirect blocked")


def fetch(url):
    req=Request(url,headers={"User-Agent":"HKExplorer/1.0 (+https://github.com/Bruce666-ppp/HK-Explorer)"})
    with build_opener(NoRedirect()).open(req,timeout=35) as response:
        b=response.read(16_000_001)
        if len(b)>16_000_000:
            raise ValueError("oversized response")
        return b


def clean(d):
    return {k:v for k,v in d.items() if v is not None and v!=""}


def combine(rows):
    """Coalesce shared event links, or identical title/venue/session signatures."""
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
        if not prev and signature[1] and signature[3]:
            prev=signatures.get(signature)
        if prev and prev.get("booking_url") and url and prev["booking_url"].rstrip("/")!=url:
            prev=None
        if prev and prev["source_name"]!=e["source_name"]:
            prev["links"]=[e["source_url"]]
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
        if not e["id"] or e["id"] in ids or not e["title"] or not e["sessions"] or not e["categories"]:
            raise ValueError("invalid event "+e["id"])
        ids.add(e["id"])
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


def build(previous, get=fetch, now=None):
    now=now or datetime.now(HK).isoformat(timespec="seconds")
    urls=endpoints(now[:10])
    data={"version":1,"events":[],"sources":[],"stations":[],"credit":CREDIT}
    failed=False
    for name,parser,keys in SOURCES:
        try:
            raw={key:get(urls[key]) for key in keys}
            rows=parser(raw,urls,now)
            if not rows:
                raise ValueError("no valid entries")
            if parser is stations:
                data["stations"]=rows
            else:
                data["events"].extend(rows)
            info=dict(name=name,url=urls[keys[0]],at=now,count=len(rows))
        except Exception as err:
            failed=True
            info=next((dict(s) for s in previous.get("sources",[]) if s["name"]==name),dict(name=name,url=urls[keys[0]],at="",count=0))
            info["error"]=type(err).__name__
            print(name, type(err).__name__, str(err)[:125])
        data["sources"].append(info)
    if failed and previous.get("events"):
        # A consistent last-known snapshot prevents mixing cancelled and current sessions.
        errors={s["name"]:s["error"] for s in data["sources"] if "error" in s}
        data={**previous,"sources":[{**s,"error":errors.get(s["name"],"Refresh deferred")} for s in previous["sources"]]}
    else:
        data["events"]=combine(data["events"])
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
    data,failed=build(old)
    print(data["sources"])
    print(len(data["events"]),"events",sum(len(e["sessions"]) for e in data["events"]),"sessions")
    tmp=file.with_suffix(".tmp")
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    tmp.replace(file)
    if failed:
        raise SystemExit(1)


if __name__=="__main__":
    main()
