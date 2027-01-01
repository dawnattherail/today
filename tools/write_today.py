#!/usr/bin/env python3
"""Write data/today.json for the self-updating website boxes, then (optionally) commit and push.

One file feeds three spots: the Today box (#dar-today), the record cards (#dar-record) and the
Full Cards page (#dar-fullcard). See js/today-box.js.

Dawn switch (runbook adopted Nov 29, 2026):
  Evening run, after Chris approves the show:
    python3 tools/write_today.py --new-day --in day.json --fullcard-csv fullcard_MMDD.csv \
        --record-json top_selection_totals.json --push
  -> the day already showing becomes "previous"; the new day goes in "day" with
     publish_at = Fort Lauderdale civil dawn for its date. Visitors keep seeing the
     previous day until that moment, then the new day.
  No-picks day (none of our tracks run, usually Mon/Tue), Evening run the night before:
    python3 tools/write_today.py --no-picks --date 2027-01-04 --picks-back "Wednesday, Jan 6" \
        [--in extra.json] --record-json top_selection_totals.json --push
  -> Today box and Full Card say "No picks today. ... Picks return Wednesday, Jan 6.",
     switching at that date's civil dawn like any new day. --in is optional here (show_url,
     results_notes); the record carries over from the day showing if --record-json is left out.
  Results of the previous day (Chris, Dec 12): add to the evening load
        --results-csv results_MMDD.csv --results-json results_MMDD.json
  -> the Results page (#dar-results) shows that day's results from the same dawn switch:
     winning top picks highlighted, Blue Ribbon winners marked with a blue ribbon, $2 payouts, no odds.
  Morning run, after each scratch pull that changes something:
    python3 tools/write_today.py --in day.json [--fullcard-csv fullcard_MMDD_scr.csv] --push
  -> rewrites "day" in place (same date required); publish_at and "previous" stay.
  Scratches line at the top of the Full Card (Chris, Jan 1, 2027):
    evening:  add one --pull per scratch pull:
        --pull "10:41 AM ET=Belmont,Gulfstream,Tampa Bay" --pull "2:00 PM ET=Santa Anita"
    after EVERY pull, even when no pick changed: add --scratches-in "Belmont,Gulfstream,Tampa Bay"
        to the morning update. When nothing else changed, run it by itself:
        python3 tools/write_today.py --scratches-in "Santa Anita" --updated "2:10 PM ET" --push
  -> a track shows its pull time until it is listed as in; then the time goes away. Tracks already in
     stay in. Use fullcard_scratch_note only for extras (races off the turf), not for which tracks are in.

day.json:
{
  "date": "2027-01-02", "date_label": "Saturday, January 2, 2027",
  "phase": "night" | "morning", "updated": "11:40 AM ET",
  "selections": [ {"track": "Belmont", "race": 7, "post": "2:38 PM ET", "horse": "#3 Epitaph",
                   "status": "pre" | "ok" | "new"} ],
  "scratch_notes": ["<b>Fair Grounds</b> Race 7: #12 R T's Gem scratched, so no Blue Ribbon bet in that race."],
  "results_notes": ["<b>Friday's Blue Ribbon results:</b> Hop Sing won Churchill Downs Race 7 and paid $4.52. ..."],
  "fullcard_scratch_note": "Belmont scratches are in. ...",
  "no_selection_note": "optional text for a day with no Blue Ribbon Selections",
  "show_url": "https://..."
}

Rules (Chris):
 - One box per Blue Ribbon Selection. A scratched selection is NOT in "selections"; name it only in scratch_notes.
 - No picks today: "no_picks": true, "picks_back": "Wednesday, Jan 6" (Chris, Nov 30).
 - Covers are never published. Money is on a flat $2 basis.
 - Nothing real on this public repo before the dress rehearsal card (Dec 31, 2026, loaded the night of Dec 30;
   launch moved to Jan 1, 2027). Earlier dates must be marked "sample": true.
"""
import argparse, csv, datetime, json, os, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from civil_dawn import civil_dawn  # noqa: E402

REAL_FROM = datetime.date(2026, 12, 31)   # dress rehearsal card; launch is Jan 1, 2027
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, "data", "today.json")
REQ = ["date", "date_label", "phase", "selections"]


def fullcard_rows(path):
    rows = []
    for r in csv.DictReader(open(path, newline="")):
        if not r.get("track"):
            continue
        rows.append({
            "track": r["track"], "race": int(r["race"]), "post": r["post_et"],
            "top": f"#{r['top_num']} {r['top_name']}",
            "second": f"#{r['second_num']} {r['second_name']}" if r.get("second_num") else "",
            "third": f"#{r['third_num']} {r['third_name']}" if r.get("third_num") else "",
            "blue": r.get("is_blue", "").strip().upper() in ("Y", "YES", "TRUE", "1"),
            "skip": (r.get("skipped_reason") or "").strip().lower(),
        })
    return rows


def _f(r, *keys):
    for k in keys:
        v = (r.get(k) or "").strip()
        if v:
            return v
    return ""


def _money(v):
    v = v.replace("$", "").replace(",", "").strip()
    try:
        return f"${float(v):,.2f}" if v else ""
    except ValueError:
        return ""


def results_from(csv_path, json_path=None):
    """Previous day's results. CSV: one row per race (track, race, post, our top pick, is_blue,
    its finish, won 1/0, winner, $2 win/place/show payouts). Final odds are never published."""
    rows = []
    for r in csv.DictReader(open(csv_path, newline="")):
        if not _f(r, "track"):
            continue
        num, name = _f(r, "a_num", "top_num"), _f(r, "a_name", "top_name")
        wnum, wname = _f(r, "winner_num"), _f(r, "winner", "winner_name")
        fin = _f(r, "a_finish", "finish", "top_finish")
        won = _f(r, "a_won", "won", "top_won").upper() in ("1", "Y", "YES", "TRUE")
        rows.append({
            "track": _f(r, "track"), "race": int(float(_f(r, "race"))), "post": _f(r, "post", "post_et"),
            "top": (f"#{num} " if num else "") + name,
            "blue": _f(r, "is_blue").upper() in ("Y", "YES", "TRUE", "1"),
            "finish": fin, "won": won,
            "winner": (f"#{wnum} " if wnum and not wname.startswith("#") else "") + wname,
            "win": _money(_f(r, "win", "win_pay", "win_payout", "win_2")),
            "place": _money(_f(r, "place", "place_pay", "place_payout", "place_2")),
            "show": _money(_f(r, "show", "show_pay", "show_payout", "show_2")),
            "note": _f(r, "note", "status"),
        })
    res = {"rows": rows}
    if json_path:
        res["summary"] = json.load(open(json_path))
    if any(k in json.dumps(res).lower() for k in ('"odds', "final_odds", '"cover')):
        sys.exit("results carry odds or cover data: neither is published")
    return res


def record_from(path):
    t = json.load(open(path))
    live = t["live_blue_record_since_2026_10_25"]
    tops = t["top_selection_totals"]
    through = datetime.date.fromisoformat(live["last_graded_date"])
    thr = f"{through:%b} {through.day}"
    net = live["net_usd"]
    rec = {"through": thr, "bets": live["bets"], "wins": live["wins"],
           "back_per_2": f"${live['returned_per_2_bet']:.2f}",
           "net": f"${net:,.2f}" if net >= 0 else f"-${-net:,.2f}"}
    tt = datetime.date.fromisoformat(tops.get("last_graded_date", live["last_graded_date"]))
    totals = (f"<b>Birdie&#x27;s top pick in every race since Oct 25:</b> {tops['races']} races, "
              f"{tops['wins']} winners ({tops['win_pct']}%). Through {tt:%b} {tt.day}. ")
    return rec, totals


def public_record_from(path):
    """Official public record (Chris, Dec 30): Blue Ribbon and top selections cover the same three periods.
    File: {"blue": {"selections","winners","pct","through"}, "top": {"races","winners","win_pct","through"}}
    blue comes from railbuild/record.py; top is built by the Evening run."""
    t = json.load(open(path))
    b, tp = t["blue"], t["top"]
    thr = datetime.date.fromisoformat(b["through"])
    rec = {"through": f"{thr:%b} {thr.day}", "selections": b["selections"], "winners": b["winners"],
           "pct": f"{b['pct']:.2f}"}
    tt = datetime.date.fromisoformat(tp["through"])
    totals = (f"<b>Our Blue Ribbon record:</b> {b['selections']} selections, {b['winners']} winners, a {b['pct']:.2f} percent "
              f"return on $2 wagers. <b>Birdie&#x27;s top pick in every race:</b> {tp['races']:,} races, {tp['winners']:,} winners "
              f"({tp['win_pct']}%). Through {tt:%b} {tt.day}. ")
    return rec, totals


def parse_pull(v):
    time, _, tracks = v.partition("=")
    tracks = [t.strip() for t in tracks.split(",") if t.strip()]
    if not (time.strip() and tracks):
        sys.exit(f'bad --pull {v!r}: use "10:41 AM ET=Belmont,Gulfstream"')
    return {"time": time.strip(), "tracks": tracks}


def scratch_fields(day, prev_fc, pulls, scratches_in):
    """Pull times and tracks already in, kept on the full card; earlier values carry over the same day."""
    fc = day.get("fullcard")
    if fc is None:
        if pulls or scratches_in:
            sys.exit("--pull/--scratches-in need a full card for the day")
        return
    fc["scratch_pulls"] = [parse_pull(p) for p in pulls] if pulls else prev_fc.get("scratch_pulls", [])
    new = [t.strip() for t in (scratches_in or "").split(",") if t.strip()]
    fc["scratches_in"] = list(dict.fromkeys(prev_fc.get("scratches_in", []) + new))
    card = {r["track"] for r in fc["rows"]}
    timed = [t for p in fc["scratch_pulls"] for t in p["tracks"]]
    bad = sorted((set(timed) | set(new)) - card)
    if bad:
        sys.exit(f"scratch tracks not on the full card: {', '.join(bad)} (card has {', '.join(sorted(card))})")
    if len(timed) != len(set(timed)):
        sys.exit("a track is in two --pull times; list each track once")
    if fc["scratch_pulls"]:
        if card - set(timed):
            sys.exit(f"no --pull time for: {', '.join(sorted(card - set(timed)))}")
    elif new:
        sys.exit("--scratches-in needs the day's --pull times (none are loaded yet)")
    else:
        print("note: no --pull times for this card, so the Full Card shows none")


def check(d):
    for k in REQ:
        if k not in d:
            sys.exit(f"missing field: {k}")
    if d["phase"] not in ("night", "morning"):
        sys.exit("phase must be night or morning")
    for s in d["selections"]:
        for k in ("track", "race", "post", "horse"):
            if k not in s:
                sys.exit(f"selection missing {k}: {s}")
        if s.get("status", "pre") not in ("pre", "ok", "new"):
            sys.exit(f"bad status {s.get('status')} (scratched picks go in scratch_notes only)")
    if any(k in d for k in ("cover", "covers")) or any("cover" in s for s in d["selections"]):
        sys.exit("cover data found: covers are never published")
    if d.get("no_picks") and d["selections"]:
        sys.exit("a no-picks day cannot carry selections")
    if (datetime.date.fromisoformat(d["date"]) < REAL_FROM and not d.get("sample") and not d.get("no_picks")
            and not d.get("preview")):
        sys.exit("Cards before Dec 31, 2026 may only be published as samples (\"sample\": true).")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", help="day.json (optional with --no-picks)")
    ap.add_argument("--no-picks", action="store_true", help="a day with no races at our tracks; implies --new-day")
    ap.add_argument("--date", help="with --no-picks: the day, YYYY-MM-DD")
    ap.add_argument("--picks-back", help='with --no-picks: when picks return, e.g. "Wednesday, Jan 6"')
    ap.add_argument("--sample", action="store_true", help="mark the day as a sample (tests before launch)")
    ap.add_argument("--new-day", action="store_true", help="evening load: current day becomes previous, switch at civil dawn")
    ap.add_argument("--publish-at", help="override the switch time (ISO UTC, e.g. 2026-12-31T11:42:00Z); 'now' to switch at once")
    ap.add_argument("--fullcard-csv")
    ap.add_argument("--pull", action="append", help='scratch pull time and its tracks, e.g. "10:41 AM ET=Belmont,Gulfstream"; repeat')
    ap.add_argument("--scratches-in", help='tracks whose scratches are in, e.g. "Belmont,Gulfstream"')
    ap.add_argument("--updated", help='with --scratches-in and no --in: the update time, e.g. "2:10 PM ET"')
    ap.add_argument("--record-json")
    ap.add_argument("--public-record-json", help="official Blue Ribbon + top selection record (same periods); replaces --record-json")
    ap.add_argument("--results-csv", help="previous day's results, one row per race")
    ap.add_argument("--results-json", help="previous day's summary (optional)")
    ap.add_argument("--results-date", help="date of the results, YYYY-MM-DD (default: the day before the card)")
    ap.add_argument("--allow-early", action="store_true",
                    help="Chris asked to publish a real pre-launch day for review (skips the Dec 31 sample rule)")
    ap.add_argument("--push", action="store_true")
    a = ap.parse_args()

    if a.no_picks:
        if not (a.date and a.picks_back):
            sys.exit("--no-picks needs --date YYYY-MM-DD and --picks-back \"Wednesday, Jan 6\"")
        dt = datetime.date.fromisoformat(a.date)
        day = json.load(open(a.src)) if a.src else {}
        day.update({"date": a.date, "date_label": f"{dt:%A}, {dt:%B} {dt.day}, {dt.year}", "phase": "night",
                    "selections": [], "no_picks": True, "picks_back": a.picks_back,
                    "fullcard": {"rows": [], "scratch_note": ""}})
        a.new_day = True
    elif not a.src and a.scratches_in and a.updated and not a.new_day:
        day = json.load(open(OUT))["day"]      # only the scratches line (and the update time) changes
        day.update({"phase": "morning", "updated": a.updated})
    elif not a.src:
        sys.exit("--in day.json is required (except with --no-picks, or --scratches-in with --updated)")
    else:
        day = json.load(open(a.src))
    if a.sample:
        day["sample"] = True
        day.setdefault("status_line", "Sample data for testing. Not today's real card.")
    if a.allow_early:
        day["preview"] = True
    check(day)
    old = json.load(open(OUT)) if os.path.exists(OUT) else {}
    if "day" not in old and old:          # migrate the old one-day format
        old = {"day": old}
    cur = old.get("day") or {}

    if a.fullcard_csv:
        day["fullcard"] = {"rows": fullcard_rows(a.fullcard_csv), "scratch_note": day.pop("fullcard_scratch_note", "")}
    elif cur.get("date") == day["date"] and "fullcard" in cur:
        day["fullcard"] = cur["fullcard"]
        if "fullcard_scratch_note" in day:
            day["fullcard"]["scratch_note"] = day.pop("fullcard_scratch_note")
    if not a.no_picks:
        scratch_fields(day, (cur.get("fullcard") or {}) if cur.get("date") == day["date"] else {}, a.pull, a.scratches_in)
    if a.results_csv:
        res = results_from(a.results_csv, a.results_json)
        rd = datetime.date.fromisoformat(a.results_date) if a.results_date else \
            datetime.date.fromisoformat(day["date"]) - datetime.timedelta(days=1)
        res["date"] = rd.isoformat()
        res["date_label"] = f"{rd:%A}, {rd:%B} {rd.day}, {rd.year}"
        day["results"] = res
    elif cur.get("date") == day["date"] and "results" in cur:
        day["results"] = cur["results"]
    if a.public_record_json:
        day["record"], day["totals_line"] = public_record_from(a.public_record_json)
    elif a.record_json:
        day["record"], day["totals_line"] = record_from(a.record_json)
    elif a.no_picks:
        for k in ("record", "totals_line"):
            if k in cur and k not in day:
                day[k] = cur[k]
    elif cur.get("date") == day["date"]:
        for k in ("record", "totals_line"):
            if k in cur and k not in day:
                day[k] = cur[k]

    if a.new_day:
        if cur.get("date") == day["date"]:
            sys.exit("--new-day but the file already holds this date; drop --new-day to update it")
        at = civil_dawn(datetime.date.fromisoformat(day["date"]))
        publish_at = at.strftime("%Y-%m-%dT%H:%M:%SZ")
        out = {"publish_at": publish_at, "day": day, "previous": cur or None}
    else:
        if cur and cur.get("date") != day["date"]:
            sys.exit(f"update for {day['date']} but the file holds {cur.get('date')}; use --new-day for a new card")
        out = {"publish_at": old.get("publish_at"), "day": day, "previous": old.get("previous")}
    if a.publish_at:
        out["publish_at"] = (datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
                             if a.publish_at == "now" else a.publish_at)

    json.dump(out, open(OUT, "w"), indent=1, ensure_ascii=False)
    print(f"wrote {OUT}: {day['date']} ({len(day['selections'])} Blue Ribbon, "
          f"{len(day.get('fullcard', {}).get('rows', []))} full-card races), switches at {out['publish_at']}")
    if a.push:
        msg = f"Website data: {day['date']} {'new day' if a.new_day else day['phase'] + ' update'}"
        subprocess.run(["git", "-C", REPO, "add", "data/today.json"], check=True)
        r = subprocess.run(["git", "-C", REPO, "commit", "-m", msg], capture_output=True, text=True)
        print(r.stdout.strip() or r.stderr.strip())
        subprocess.run(["git", "-C", REPO, "push", "origin", "HEAD:main"], check=True)
        print("pushed; GitHub Pages serves it within about a minute")


if __name__ == "__main__":
    main()
