# Dawn at the Rail: self-updating website boxes

`data/today.json` feeds three spots on dawnattherail.com, drawn by `js/today-box.js`:

| Spot | Squarespace Embed (Code Snippet) |
|---|---|
| Home, Today box | `<div id="dar-today"></div><script src="https://dawnattherail.github.io/today/js/today-box.js"></script>` |
| Home, record cards | `<div id="dar-record"></div><script src="https://dawnattherail.github.io/today/js/today-box.js"></script>` |
| Full Cards page | `<div id="dar-fullcard"></div><script src="https://dawnattherail.github.io/today/js/today-box.js"></script>` |

**Dawn switch.** The evening run loads the next card with `tools/write_today.py --new-day ... --push`.
That card goes in `day` with `publish_at` = Fort Lauderdale civil dawn (`tools/civil_dawn.py`); the day
already showing moves to `previous`. Visitors see `previous` until `publish_at`, then `day` (an open page
flips on its own). Scratch updates run without `--new-day` and rewrite `day` in place, so they show at once.

Note: the raw JSON is public, so a loaded card can be read in this file before dawn by anyone who looks.

Before Dec 31, 2026 (the dress rehearsal card; launch is Jan 1, 2027) the writer only accepts `"sample": true` data. Covers are never published.

## No-picks days

When none of our tracks race (usually Monday and Tuesday), the Evening run loads a no-picks day the night before:

    python3 tools/write_today.py --no-picks --date 2027-01-04 --picks-back "Wednesday, Jan 6" --record-json top_selection_totals.json --push

The Today box and the Full Card then say "No picks today. No races at our tracks today. Picks return Wednesday, Jan 6." from that date's civil dawn. Add `--in extra.json` to carry a `show_url` or `results_notes`.
