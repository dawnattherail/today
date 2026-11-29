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
  Morning run, after each scratch pull that changes something:
    python3 tools/write_today.py --in day.json [--fullcard-csv fullcard_MMDD_scr.csv] --push
  -> rewrites "day" in place (same date required); publish_at and "previous" stay.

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
    totals = (f"<b>Birdie&#x27;s top pick in every race since Oct 25:</b> {tops['races']} races, "
              f"{tops['wins']} winners ({tops['win_pct']}%). Through {thr}. ")
    return rec, totals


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
    if datetime.date.fromisoformat(d["date"]) < REAL_FROM and not d.get("sample"):
        sys.exit("Cards before Dec 31, 2026 may only be published as samples (\"sample\": true).")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--in", dest="src", required=True)
    ap.add_argument("--new-day", action="store_true", help="evening load: current day becomes previous, switch at civil dawn")
    ap.add_argument("--publish-at", help="override the switch time (ISO UTC, e.g. 2026-12-31T11:42:00Z); 'now' to switch at once")
    ap.add_argument("--fullcard-csv")
    ap.add_argument("--record-json")
    ap.add_argument("--push", action="store_true")
    a = ap.parse_args()

    day = json.load(open(a.src))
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
    if a.record_json:
        day["record"], day["totals_line"] = record_from(a.record_json)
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
