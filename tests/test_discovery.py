"""Synthetic records below are test-only and never written to public/."""
import sys
import unittest
import json
from pathlib import Path
from datetime import date
from tempfile import TemporaryDirectory
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from adapters import common
from discovery import hours, editorial, digital
from feeds import active, limited
from refresh import build, combine, validate
from topics import classify

now="2026-12-30T15:30:00+08:00"

class Discovery(unittest.TestCase):
    def test_topics(self):
        e=dict(title="人工智能设计工作坊",venue="博物館")
        self.assertTrue({"design","tech","workshop"}.issubset(classify(e)))
        self.assertNotIn("design",classify(dict(title="彩虹",venue="博物館")))
        for title in ["Pride and Prejudice","Gender equality","Rainbow Party","LGBTQ+ friendly","彩虹同樂日"]:
            self.assertNotIn("lgbtq",classify(dict(title=title)))
        for title in ["LGBTQ+ mentoring","免費LGBTQ+生活","酷兒電影","Gay Dinner"]:
            self.assertIn("lgbtq",classify(dict(title=title)))
        self.assertIn("language",classify(dict(title="語言交流")))
        self.assertIn("family",classify(dict(title="一家大細去行山")))

    def test_manual_date_not_renewed(self):
        rows,count=editorial("HKDC",now)
        self.assertGreater(count,0)
        e=next(x for x in rows if x['id']=='dx-1384')
        self.assertLess(e["fetched_at"],now)
        self.assertEqual(e["booking_required"],"yes")
        self.assertEqual(e["booking_status"],"unknown")
        days={x["date"] for x in e["sessions"]}
        self.assertNotIn("2027-02-02",days)
        self.assertIn("2027-02-09",days)
        self.assertFalse(editorial("HKDC","2028-10-10")[0])

    def test_conflict_and_hours(self):
        row=dict(ID=1,EVENT_START_DATE="2027-01-01",EVENT_END_DATE="2027-01-01",
                 FULL_NAME_TC="TEST",EVENT_TIME_DETAIL_EN="2026-01-01 11:00-12:00")
        raw=json.dumps([row])
        self.assertFalse(digital(dict(ict=raw,english=raw),{},now)[0])
        self.assertEqual(hours("Opening Hours: 9:00am-6:00pm",date.today()),("09:00","18:00"))
        self.assertEqual(hours("see website",date.today()),(None,None))

    def test_partial_failure_and_cache(self):
        def get(url):
            if "hkstp.org" not in url:
                raise OSError("outage")
            return json.dumps(dict(value=[dict(event_date="02 Jan 2027",event_title_TC="TEST",
                event_title_EN="TEST",event_link_TC="https://www.hkstp.org/en/example/events/test")]))
        with TemporaryDirectory() as tmp:
            data,failed=build({},get,now,Path(tmp))
            self.assertFalse(failed)
            self.assertTrue(any(x['source_name']=='HKSTP' for x in data['events']))
            data,failed=build({},lambda url:b"bad",now,Path(tmp))
            self.assertTrue(failed)
            self.assertEqual(next(s for s in data['sources'] if s['id']=='park')['status'],'fallback')
            self.assertEqual(next(x for x in data['events'] if x['source_id']=='park')['fallback'],True)

    @patch("feeds.time.sleep")
    def test_retry_limit(self,sleep):
        calls=[]
        def bad(url):
            calls.append(url)
            raise TimeoutError()
        with self.assertRaises(TimeoutError):
            limited(bad)("https://data.gov.hk/")
        self.assertEqual(len(calls),3)

    def test_duplicate_and_expiry(self):
        def row(source):
            e=common(source,"TEST","","香港文化中心","","",source,"https://data.gov.hk/",now)
            e["sessions"]=[dict(date=now[:10],start="18:00",end="19:00")]
            return e
        rows=combine([row("LCSD"),row("URBTIX")])
        self.assertEqual(len(rows),1)
        self.assertFalse(active(rows,"2026-12-30T19:01:00+08:00"))
        rows[0]["booking_status"]="open"
        with self.assertRaises(ValueError):
            validate(dict(version=1,events=rows))
