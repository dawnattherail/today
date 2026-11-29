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
