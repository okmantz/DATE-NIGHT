#!/usr/bin/env python3
"""Pull the iCal feeds in data/feeds.json into data/events.json. Standard library only.
A feed that fails keeps its previous events, so one outage never empties the app."""
import datetime as dt, hashlib, html, json, pathlib, re, sys, urllib.request
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent.parent
TZ = ZoneInfo("America/Chicago")

def unescape(s):
    s = s.replace("\\n", " ").replace("\\N", " ").replace("\\,", ",").replace("\\;", ";").replace("\\\\", "\\")
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html.unescape(s))).strip()

def parse_date(value, params):
    if len(value) == 8:
        return dt.datetime.strptime(value, "%Y%m%d").date(), ""
    d = dt.datetime.strptime(value.rstrip("Z"), "%Y%m%dT%H%M%S")
    if value.endswith("Z") or "TZID=UTC" in params:
        d = d.replace(tzinfo=dt.timezone.utc).astimezone(TZ)
    # Some feeds mislabel local times as UTC; a pre-7am result is shown as "see listing".
    return d.date(), d.strftime("%H:%M") if d.hour >= 7 else ""

def price(text):
    if re.search(r"\b(free admission|free event|no cover|free to attend)\b|\bfree\b(?!\s+(parking|with))", text, re.I):
        return 0, 0, "Free"
    found = [float(x) for x in re.findall(r"\$\s?(\d{1,4}(?:\.\d\d)?)", text)]
    if not found:
        return None
    lo, hi = min(found), max(found)
    return lo, hi, f"${lo:g}" + (f" to ${hi:g}" if hi != lo else "") + " per person (from the listing)"

def parse(ics, feed, today, horizon):
    lines = re.sub(r"\r?\n[ \t]", "", ics).splitlines()
    ev, out = None, []
    for line in lines:
        if line == "BEGIN:VEVENT":
            ev = {}
        elif line == "END:VEVENT" and ev is not None:
            try:
                start, time = parse_date(*ev["DTSTART"])
                end = parse_date(*ev["DTEND"])[0] if "DTEND" in ev else start
                if end >= today and start <= horizon:
                    title = unescape(ev["SUMMARY"][0])
                    desc = unescape(ev.get("DESCRIPTION", ("",))[0])
                    url = ev.get("URL", ("",))[0]
                    item = {"id": "ev-" + hashlib.sha1(f"{url}{title}{start}".encode()).hexdigest()[:12],
                            "title": title, "date": max(start, today).isoformat(), "time": time,
                            "venue": unescape(ev.get("LOCATION", ("",))[0]).split(", United States")[0],
                            "town": feed["town"], "url": url, "source": feed["name"], "desc": desc[:220]}
                    p = price(f"{title} {desc}")
                    if p:
                        item["low"], item["high"], item["priceText"] = p
                    img = ev.get("ATTACH", ("", ""))
                    if "image" in img[1] and img[0].startswith("https://"):
                        item["image"] = img[0]
                    out.append(item)
            except (KeyError, ValueError):
                pass
            ev = None
        elif ev is not None and ":" in line:
            head, value = line.split(":", 1)
            name, _, params = head.partition(";")
            ev[name] = (value, params)
    return out

def main():
    path = ROOT / "data" / "events.json"
    old = json.loads(path.read_text())["events"] if path.exists() else []
    today = dt.datetime.now(TZ).date()
    horizon = today + dt.timedelta(days=75)
    events, ok = [], 0
    for feed in json.loads((ROOT / "data" / "feeds.json").read_text()):
        try:
            req = urllib.request.Request(feed["url"], headers={"User-Agent": "DateNight-calendar/1.0"})
            body = urllib.request.urlopen(req, timeout=45).read().decode("utf-8", "replace")
            if "BEGIN:VCALENDAR" not in body:
                raise ValueError("response was not a calendar")
            got = parse(body, feed, today, horizon)
            events += got
            ok += 1
            print(f"{feed['name']}: {len(got)} events")
        except Exception as exc:
            print(f"{feed['name']}: FAILED ({exc}); keeping previous events", file=sys.stderr)
            events += [e for e in old if e.get("source") == feed["name"] and e["date"] >= today.isoformat()]
    if not ok:
        sys.exit("Every feed failed; events.json left unchanged.")
    events.sort(key=lambda e: (e["date"], e["time"]))
    path.write_text(json.dumps({"updated": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "events": events}, indent=1))

if __name__ == "__main__":
    main()
