#!/usr/bin/env python3
"""Civil dawn (sun 6 deg below horizon) at Fort Lauderdale, FL, in US Eastern time.
Usage: python3 civil_dawn.py YYYY-MM-DD  -> prints e.g. 2026-11-30 06:25 ET (11:25 UTC)
Accurate to about a minute; handles daylight saving time."""
import sys, math, datetime
from zoneinfo import ZoneInfo
LAT, LON = 26.1224, -80.1373
def civil_dawn(d):
    n = d.timetuple().tm_yday; g = 2*math.pi/365*(n-1)
    eq = 229.18*(0.000075+0.001868*math.cos(g)-0.032077*math.sin(g)-0.014615*math.cos(2*g)-0.040849*math.sin(2*g))
    dec = (0.006918-0.399912*math.cos(g)+0.070257*math.sin(g)-0.006758*math.cos(2*g)
           +0.000907*math.sin(2*g)-0.002697*math.cos(3*g)+0.00148*math.sin(3*g))
    ha = math.degrees(math.acos(math.cos(math.radians(96))/(math.cos(math.radians(LAT))*math.cos(dec))
                                - math.tan(math.radians(LAT))*math.tan(dec)))
    utc_min = 720 - 4*(LON+ha) - eq
    t = datetime.datetime(d.year, d.month, d.day, tzinfo=datetime.timezone.utc) + datetime.timedelta(minutes=round(utc_min))
    return t
if __name__ == "__main__":
    d = datetime.date.fromisoformat(sys.argv[1]) if len(sys.argv) > 1 else datetime.date.today()
    t = civil_dawn(d)
    print(f"{d} {t.astimezone(ZoneInfo('America/New_York')):%H:%M} ET ({t:%H:%M} UTC)")
