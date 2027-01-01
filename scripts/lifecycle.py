"""Period evidence is never inferred from the first or last available slot."""
from datetime import date, timedelta, datetime
import re


def period(e, first, last, url, evidence, checked, **rules):
    if first and last and date.fromisoformat(first)>date.fromisoformat(last):
        raise ValueError("reversed exhibition dates")
    e.update(event_type="ongoing_exhibition",exhibition_start_date=first,
             exhibition_end_date=last,date_precision="day" if first and last else "partial",
             date_source_url=url,date_evidence=evidence,date_verified_at=checked,**rules)


def schedule(e, today):
    """Materialise visit candidates for existing session-based planner clients."""
    d=max(today,e.get("exhibition_start_date") or today)
    d=date.fromisoformat(d)
    end=date.fromisoformat(e["exhibition_end_date"]) if e.get("exhibition_end_date") else d+timedelta(days=365)
    if (end-d).days>1826:
        raise ValueError("period too long for snapshot")
    e["sessions"]=[]
    while d<=end:
        key=str(d)
        dow=d.isoweekday()%7
        special=e.get("special_opening_hours",{}).get(key)
        if key not in e.get("special_closure_dates",[]) and (key>e.get("hours_until","9999-12-31") or special is not None or dow not in e.get("weekly_closed_days",[])):
            windows=special if special is not None else e.get("opening_hours",{}).get(str(dow),[])
            if key>e.get("hours_until","9999-12-31"):
                windows=[]
            for start,stop in windows or [[None,None]]:
                e["sessions"].append(dict(date=key,start=start,end=stop,flex=True))
        d+=timedelta(days=1)


def from_listing(e,x,now):
    rules=x.get("rules",{}).copy()
    if "closed" in x:
        rules["weekly_closed_days"]=[(x["closed"]+1)%7]
    if x.get("start") and x.get("end"):
        windows=[[x["start"],x["end"]]]
        rules["opening_hours"]={str(i):windows for i in range(7) if i not in rules.get("weekly_closed_days",[])}
        rules["special_opening_hours"]={d:windows for d in x.get("exceptions",[])}
    period(e,x["first"],x.get("last"),x["url"],"Permanent exhibition" if x.get("permanent") else x["first"]+" – "+(x.get("last") or "Ongoing"),x["reviewed"],**rules)
    if x.get("permanent"):
        e["event_type"]="permanent"
    schedule(e,now[:10])


def infer_type(e):
    if e.get("event_type"):
        return
    raw=e.get("original_text","")
    if re.search(r"逢(?:星期|周|週)",raw):
        e["event_type"]="recurring"
        return
    if e["source_name"]=="LCSD" and "art" in e["categories"] and re.search("展覽|展出|exhibition",e["title"]+" "+e.get("title_en",""),re.I):
        # Parse explicit date ranges only. A feed's monthly slice can be shorter.
        match=re.match(r"^(\d{1,2}/\d{1,2}/20\d\d)\s*(?:\([一二三四五六日]\))?\s*[-–]\s*(\d{1,2}/\d{1,2}/20\d\d)",raw)
        if not match:
            short=re.match(r"^(\d{1,2})-(\d{1,2})(/\d{1,2}/20\d\d)",raw)
            if short:
                match=re.match(r"(\S+) (\S+)",short[1]+short[3]+" "+short[2]+short[3])
        if match:
            try:
                a,b=[datetime.strptime(v,"%d/%m/%Y").date() for v in match.groups()]
            except ValueError:
                return
            if (b-a).days>=7:
                period(e,str(a),str(b),e["source_url"],match[0],e["fetched_at"],listed_days_only=True)
                return
    e["event_type"]="multi_session" if len(e["sessions"])>1 else "single_session"


def merge_period(prev,e):
    if not e.get("date_source_url"):
        return
    def dates(row):
        return [row.get("exhibition_start_date"),row.get("exhibition_end_date")]
    if prev.get("date_source_url"):
        if dates(prev)!=dates(e):
            prev.setdefault("date_conflicts",[]).append(dict(url=e["date_source_url"],dates=dates(e),
                                                             previous=dates(prev),previous_url=prev["date_source_url"]))
        def priority(row):
            return (row.get("date_source_url")==row.get("official_url"),row.get("date_verified_at",""))
        if priority(prev)>priority(e):
            return
    for key in ("event_type","exhibition_start_date","exhibition_end_date","date_precision","date_source_url",
                "date_verified_at","date_evidence","opening_hours","weekly_closed_days","special_closure_dates",
                "special_opening_hours","last_admission_time","listed_days_only","hours_source_url"):
        prev.pop(key,None)
        if key in e:
            prev[key]=e[key]


def restore_library(row):
    """Migrate the three v0.2 records using the archived 30 Dec RSS date labels."""
    dates={"lib-308951":("2026-12-30","2027-04-06"),
           "lib-309718":("2026-12-22","2027-01-21"),
           "lib-306456":("2027-01-02","2027-01-25")}
    if row["id"] in dates and row["fetched_at"].startswith("2026-12-30") and not row.get("date_source_url"):
        a,b=dates[row["id"]]
        period(row,a,b,row["source_url"],a+" – "+b,row["fetched_at"])
