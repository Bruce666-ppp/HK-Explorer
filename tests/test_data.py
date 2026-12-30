import unittest
import sys
from pathlib import Path
from datetime import date
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from adapters import price, ticket, sessions, xml, official, parse_day, point, urbtix
from refresh import build, validate
import json


class Pipeline(unittest.TestCase):
    def test_cost(self):
        self.assertEqual(price("$1,080, $580")["ticket_price_min"],580)
        self.assertEqual(price("免費節目")["free_status"],"yes")
        self.assertEqual(price("報名入場"),{})
        self.assertEqual(price(""),{})

    def test_session(self):
        rows=sessions("06/01/2027 (三) 14:30, 19:30\n07/01/2027 (四) 12:30",date(2027,1,6),"約1小時30分鐘")
        self.assertEqual([x["end"] for x in rows],["16:00","21:00"])
        self.assertTrue(rows[0]["estimated"])

    def test_exceptions(self):
        text="01/2027-06/2027 (逢星期三) 14:30-16:30 (06/01, 09/06除外)"
        self.assertFalse(sessions(text,date(2027,1,6)))
        self.assertFalse(sessions(text,date(2027,1,7)))
        self.assertEqual(sessions(text,date(2027,1,13))[0]["start"],"14:30")

    def test_dates(self):
        self.assertIsNone(parse_day("20260229"))
        self.assertEqual(sessions("1-30/12/2026",date(2026,12,30))[0]["start"],None)

    def test_urls(self):
        for url in ["javascript:alert(1)","https://www.urbtix.hk/","https://www.urbtix.hk.evil.hk/event-detail/1"]:
            self.assertFalse(ticket(url))
        self.assertFalse(official("file:///C:/"))
        self.assertTrue(ticket("https://www.urbtix.hk/event-detail/155/"))

    def test_bounds(self):
        self.assertEqual(point("0","0"),{})
        with self.assertRaises(ValueError):
            xml(b'<!DOCTYPE events><events/>',"events")

    def test_bad_batch(self):
        with self.assertRaises(ValueError):
            urbtix({"urb":b"<BATCH><TOTAL>18</TOTAL></BATCH>"},{},"2026-12-29")

    def test_validate_and_outage(self):
        old=json.loads((Path(__file__).resolve().parents[1]/"public/data.json").read_text(encoding="utf8"))
        validate(old)
        def fail(url):
            raise OSError("test outage")
        stale,failed=build(old,fail,old["sources"][0]["at"])
        self.assertTrue(failed)
        self.assertEqual(stale["sources"][0]["at"],old["sources"][0]["at"])
        self.assertTrue(stale["sources"][0]["error"])
        self.assertEqual({x["id"] for x in stale["events"]},{x["id"] for x in old["events"]})
        self.assertTrue(all(x["data_freshness"]=="stale" for x in stale["events"] if x["source_id"]=="lc"))
