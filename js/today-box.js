var DAR_CHANNEL = 'https://www.youtube.com/channel/UCM9kA2gOvyAzKtxpaBLnxSg'; // fallback until a show_url is set for the day
/* Dawn at the Rail: self-updating website boxes, all drawn from data/today.json.
   Squarespace Embed (Code Snippet) blocks, one per spot:
     Home, Today box:   <div id="dar-today"></div><script src="https://dawnattherail.github.io/today/js/today-box.js"></script>
     Home, record:      <div id="dar-record"></div><script src="https://dawnattherail.github.io/today/js/today-box.js"></script>
     Results page:      <div id="dar-results"></div><script src="https://dawnattherail.github.io/today/js/today-box.js"></script>
     Full Cards page:   <div id="dar-fullcard"></div><script src="https://dawnattherail.github.io/today/js/today-box.js"></script>
   The script draws whichever of the three spots are on the page.

   Dawn switch (runbook, Nov 29): the evening run loads the next day into "day" with
   "publish_at" = Fort Lauderdale civil dawn (UTC). Until that moment visitors keep seeing
   "previous"; from that moment they see "day". Scratch updates rewrite "day" in place.

   Home buttons (Chris, Jan 1 2027): four same-size buttons in one row (two by two on phones):
   Blue Ribbon Selections (jumps to the boxes below), the show, today's full cards, last results.

   Rules (Chris): one same-size box per Blue Ribbon Selection, even from the same track, the same
   size as the four buttons; scratched selections leave the grid and
   appear only in the Scratches line. Covers are never shown. Money is on a flat $2 basis. */
(function () {
  if (window.__darBoxes) { window.__darBoxes.redraw(); return; }
  var last = null;
  var BASE = "https://dawnattherail.github.io/today/";
  var ROS = '<svg class="ros" width="18" height="22" viewBox="0 0 16 20" aria-hidden="true"><path d="M4 11 2 20 5.5 17.5 8 20 8 12Z M12 11 14 20 10.5 17.5 8 20 8 12Z" fill="#E0A226"/><circle cx="8" cy="7" r="6.4" fill="#fff" stroke="#E0A226" stroke-width="1.6"/><circle cx="8" cy="7" r="3.4" fill="#1F4E9E"/></svg>';
  var ROS_S = ROS.replace('width="18" height="22"', 'width="12" height="15"');
  var TAG = {ok: ["t-ok", "Still running"], new: ["t-new", "New after scratches"],
             pre: ["t-pre", "Scratch check to come"], won: ["t-ok", "Won"], lost: ["t-off", "Did not win"]};
  var CSS = '.dtr{font-family:"Source Serif Pro","Source Serif 4",Georgia,serif;color:#0F2F35;line-height:1.5;padding:8px 0}.dtr *{box-sizing:border-box}' +
    '.dtr .date{color:#B8841A;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:.85rem;margin:0 0 6px}' +
    '.dtr h2{font-family:"Libre Baskerville",Georgia,serif;font-weight:700;color:#154750;font-size:2.1rem;margin:0 0 6px}' +
    '.dtr .upd{font-size:.9rem;color:#3b5a60;margin:0 0 22px}' +
    '.dtr .card{background:#fff;border-radius:16px;box-shadow:0 4px 18px rgba(21,71,80,.12);padding:20px}' +
    '.dtr .trk{font-family:"Libre Baskerville",Georgia,serif;font-weight:700;color:#154750;font-size:1.15rem;margin:0 0 10px;display:flex;align-items:center;gap:8px}' +
    '.dtr .meta{font-size:.85rem;margin:0;color:#3b5a60}.dtr .horse{font-weight:700;font-size:1.08rem;margin:0}' +
    '.dtr .brhead{display:flex;align-items:center;gap:8px;font-family:"Libre Baskerville",Georgia,serif;font-weight:700;color:#1F4E9E;font-size:1.2rem;margin:0 0 12px}' +
    '.dtr .card.br{background:linear-gradient(160deg,#2457AD,#173E80);color:#fff;border-top:4px solid #E0A226}.dtr .card.br .trk,.dtr .card.br .horse{color:#fff}.dtr .card.br .meta{color:#D7E2F5}' +
    '.dtr .tag{display:table;margin-top:6px;font-size:.72rem;font-weight:700;padding:1px 8px;border-radius:999px}' +
    '.dtr .t-pre{background:#E6ECF5;color:#1F3E6E}.dtr .t-ok{background:#E3EFE6;color:#1F5A33}.dtr .t-new{background:#FBEBC4;color:#7A5410}.dtr .t-off{background:#F3DEDA;color:#8A2D1F}' +
    /* Home: four equal buttons, and Blue Ribbon boxes of the same size */
    '.dtr .four{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:1fr;gap:18px;margin:0 0 26px}' +
    '.dtr .four>.card{min-height:140px;padding:12px 16px}' +
    '.dtr .four .trk{font-size:1.05rem;line-height:1.3;margin:0 0 3px}.dtr .four .meta{line-height:1.35}.dtr .four .horse{font-size:1rem;line-height:1.3}.dtr .four .tag{margin-top:5px;font-size:.7rem;line-height:1.4}' +
    '.dtr a.tile,.dtr a.tile:hover,.dtr a.tile:visited{display:flex;flex-direction:column;background:#154750;color:#FBF6EA;text-decoration:none;border:0;border-top:4px solid #154750}' +
    '.dtr a.tile.br,.dtr a.tile.br:hover{background:linear-gradient(160deg,#2457AD,#173E80);color:#fff;border-top-color:#E0A226}' +
    '.dtr a.tile:hover{box-shadow:0 8px 24px rgba(21,71,80,.3)}.dtr a.tile:focus-visible{outline:3px solid #E0A226;outline-offset:3px}' +
    '.dtr a.tile b{display:block;font-family:"Libre Baskerville",Georgia,serif;font-size:1.05rem;line-height:1.25;color:#fff}' +
    '.dtr a.tile i{display:block;font-style:normal;font-size:.88rem;line-height:1.3;margin:3px 0 6px;color:#E4ECEC}' +
    '.dtr a.tile u{display:block;margin-top:auto;text-decoration:none;font-weight:700;font-size:.9rem;color:#F2C25B}' +
    '.dtr #dar-blue{scroll-margin-top:90px}' +
    '@media(max-width:760px){.dtr .four{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.dtr .four>.card{padding:12px}.dtr a.tile b{font-size:.95rem}.dtr .four .trk{font-size:.98rem}.dtr .four .tag{font-size:.66rem}}' +
    '.dtr .tot{margin:18px 0 0;font-size:.95rem;color:#154750}' +
    '.dtr .scr{margin:18px 0 0;font-size:.95rem;background:#FBF6EA;border-left:4px solid #E0A226;padding:10px 14px;border-radius:8px}.dtr .scr p{margin:0 0 4px}.dtr .scr p:last-child{margin:0}.dtr .scr.top{margin:12px 0 0}.dtr .scr.abc{margin:12px 0 18px}' +
    '.dtr .bline{background:linear-gradient(160deg,#2457AD,#173E80);color:#fff;border-left:4px solid #E0A226;border-radius:8px;padding:10px 14px;margin:8px 0 0}.dtr .bline p{margin:4px 0 0}.dtr .bline p.bn{margin:2px 0 0;font-size:.9rem;color:#D7E2F5}.dtr .bline p.bh{display:flex;align-items:center;gap:8px;font-family:"Libre Baskerville",Georgia,serif;font-weight:700;font-size:1.05rem;margin:0}' +
    '.dtr .sample{background:#FBEBC4;color:#7A5410;padding:6px 10px;border-radius:8px;font-size:.85rem;margin:0 0 14px}' +
    /* Full Cards */
    '.dtr .legend{font-size:.9rem;color:#3b5a60;margin:0 0 18px}' +
    '.dtr .key{display:inline-flex;align-items:center;gap:6px;background:linear-gradient(160deg,#2457AD,#173E80);color:#fff;font-weight:700;padding:3px 10px;border-radius:8px}' +
    '.dtr .fc{background:#fff;border-radius:16px;box-shadow:0 4px 18px rgba(21,71,80,.12);padding:20px;margin:0 0 18px}' +
    '.dtr table{width:100%;border-collapse:collapse;font-size:.95rem;table-layout:fixed}.dtr th:nth-child(1){width:12%}.dtr th:nth-child(2){width:18%}.dtr th:nth-child(3){width:38%}' +
    '.dtr th{text-align:left;font-size:.8rem;color:#3b5a60;font-weight:700;border-bottom:1px solid #e8e0cc;padding:6px 8px}' +
    '.dtr td{padding:8px;border-bottom:1px solid #f1ebdc;vertical-align:top}' +
    '.dtr tr.blue td{background:#1F4E9E;color:#fff;border-bottom:1px solid #173E80}.dtr tr.blue td:first-child{box-shadow:inset 5px 0 0 #E0A226}' +
    '.dtr .ribbon{display:inline-flex;align-items:center;gap:4px;background:#fff;color:#1F4E9E;font-size:.68rem;font-weight:700;letter-spacing:.06em;padding:2px 8px 2px 4px;border-radius:999px;margin-left:8px;vertical-align:middle;text-transform:uppercase}' +
    '.dtr .skip{font-size:.8rem;color:#8a7a55;font-style:italic}' +
    /* Results (Chris, Dec 12): previous day; winning top picks highlighted, Blue Ribbon winners get a blue ribbon; payouts, no odds */
    '.dtr .sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:18px;margin:0 0 22px}' +
    '.dtr .sum .card p{margin:0}.dtr .sum .card.br .big{color:#fff}.dtr .sum .card.br .small{color:#D7E2F5}' +
    '.dtr tr.won td{background:#FBEBC4;border-bottom:1px solid #f0dca8}.dtr tr.won td:first-child{box-shadow:inset 5px 0 0 #E0A226}' +
    '.dtr tr.bwon td{background:#1F4E9E;color:#fff;border-bottom:1px solid #173E80}.dtr tr.bwon td:first-child{box-shadow:inset 5px 0 0 #E0A226}' +
    '.dtr .bwin{display:inline-flex;align-items:center;gap:5px;background:#fff;color:#1F4E9E;font-size:.7rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:2px 9px 2px 4px;border-radius:999px;margin-left:8px;vertical-align:middle}' +
    '.dtr .btag{display:inline-block;font-size:.68rem;font-weight:700;color:#1F4E9E;border:1px solid #1F4E9E;border-radius:999px;padding:0 7px;margin-left:6px;vertical-align:middle;text-transform:uppercase;letter-spacing:.05em}' +
    '.dtr .pay{white-space:nowrap}.dtr .rt th:nth-child(1){width:9%}.dtr .rt th:nth-child(2){width:33%}.dtr .rt th:nth-child(3){width:10%}.dtr .rt th:nth-child(4){width:24%}' +
    '.dtr .wonkey{display:inline-block;background:#FBEBC4;border-left:4px solid #E0A226;padding:2px 8px;border-radius:6px;font-weight:700;color:#0F2F35}' +
    '@media(max-width:560px){.dtr .rt th:nth-child(1){width:12%}.dtr .rt .hide-s{display:none}}' +
    /* Record */
    '.dtr .rec{display:flex;gap:32px;align-items:center}.dtr .rec>div{flex:1}' +
    '.dtr .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}' +
    '.dtr .big{font-family:"Libre Baskerville",Georgia,serif;font-weight:700;font-size:1.9rem;color:#154750;margin:0 0 4px}' +
    '.dtr .small{font-size:.95rem;color:#3b5a60;margin:0}.dtr .rec p{margin:0 0 12px;font-size:1.08rem}.dtr .rec .card p{margin:0}.dtr .rec .big{font-size:1.9rem;margin:0 0 4px}.dtr .rec .small{font-size:.95rem}' +
    '@media(max-width:760px){.dtr .rec{flex-direction:column;align-items:stretch}.dtr .cards{grid-template-columns:1fr}}' +
    '@media(max-width:560px){.dtr h2{font-size:1.7rem}.dtr td,.dtr th{padding:6px 4px;font-size:.85rem}}';

  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;"); }
  function wrap(inner) { return '<style>' + CSS + '</style><div class="dtr">' + inner + '</div>'; }

  /* Which day to show: "day" once publish_at has passed, otherwise "previous". */
  function pick(data, now) {
    if (!data.day) return data;                       /* old one-day format */
    if (/[?&]preview=1/.test(location.search)) return data.day;   /* rehearsal: see the new day before dawn */
    var at = data.publish_at ? Date.parse(data.publish_at) : 0;
    if (!at || now >= at || !data.previous) return data.day;
    return data.previous;
  }

  function noPicksText(d) {
    return "We have no picks today." + (d.picks_back ? " Picks return " + d.picks_back + "." : "");
  }

  function tile(cls, href, title, sub, go, out) {
    return '<a class="card tile' + cls + '" href="' + esc(href) + '"' + (out ? ' target="_blank" rel="noopener"' : '') + '><b>' + esc(title) + '</b><i>' + esc(sub) + '</i><u>' + go + '</u></a>';
  }

  /* "Yesterday's results" only when the results really are from the day before; otherwise name the day. */
  function resultsTitle(d) {
    var R = d.results;
    if (!R || !R.rows || !R.rows.length) return "Latest results";
    if (Date.parse(d.date) - Date.parse(R.date) === 864e5) return "Yesterday's results";
    return String(R.date_label || "Latest").split(",")[0] + "'s results";
  }

  function fourButtons(d) {
    var n = (d.selections || []).length, R = d.results, has = R && R.rows && R.rows.length;
    return '<div class="four">' +
      tile(' br', '#dar-blue', 'Blue Ribbon Selections', d.no_picks ? 'No picks today' : (n ? n + ' today' : 'None today'), n ? 'See the picks &darr;' : 'Details &darr;') +
      tile('', d.show_url || DAR_CHANNEL, 'Play the episode', d.no_picks ? "Birdie's latest show" : "Birdie's new show", 'Watch now &rarr;', true) +
      tile('', '/full-card', "Today's full cards", d.no_picks ? 'No picks today' : 'Picks in every race', 'See the cards &rarr;') +
      tile('', '/results', resultsTitle(d), has ? String(R.date_label).replace(/, \d{4}$/, '').replace(/(, [A-Z][a-z]{2})[a-z]+/, '$1') : 'Posted each morning after a race day', 'See the results &rarr;') +
      '</div>';
  }

  function today(el, d) {
    var sel = d.no_picks ? [] : (d.selections || []);
    var res = (d.results_notes || []).map(function (s) { return "<p>" + s + "</p>"; }).join("");
    var blue;
    if (sel.length) {
      blue = '<p class="brhead">' + ROS + 'Blue Ribbon Selection' + (sel.length === 1 ? '' : 's') + ' &middot; ' + sel.length + ' today</p><div class="four">' +
        sel.map(function (p) {
          var t = TAG[p.status] || TAG.pre;
          return '<div class="card br"><p class="trk">' + ROS + esc(p.track) + '</p><p class="meta">Race ' + esc(p.race) + ' &middot; ' + esc(p.post) +
            '</p><p class="horse">' + esc(p.horse) + '</p><span class="tag ' + t[0] + '">' + t[1] + '</span></div>';
        }).join("") + '</div>';
    } else {
      blue = '<div class="card"><p class="trk">' + (d.no_picks ? 'No picks today' : ROS + 'No Blue Ribbon Selections today') + '</p><p class="meta">' +
        esc(d.no_picks ? noPicksText(d) : (d.no_selection_note || "We only bet when the numbers say so.")) + '</p></div>';
    }
    /* Same line as the Full Card, then any Blue Ribbon Selection changed by scratches. */
    var scr = '<p>' + scratchText(d.fullcard) + '</p>' + (d.scratch_notes || []).map(function (s) { return "<p>" + s + "</p>"; }).join("");
    el.innerHTML = wrap(
      (d.sample ? '<p class="sample">' + esc(d.status_line) + '</p>' : '') +
      '<p class="date">' + esc(d.date_label) + '</p><h2>Today at the Rail</h2>' +
      (d.no_picks ? '' : '<p class="upd">' + (d.phase === "morning" ? "Scratches checked &middot; Updated " + esc(d.updated) : "Picks posted at dawn &middot; Scratches checked before first post") + '</p>') +
      fourButtons(d) +
      '<div id="dar-blue">' + blue + '</div>' +
      '<p class="tot">' + (d.totals_line || "") + '</p>' +
      (res ? '<div class="scr">' + res + '</div>' : '') +
      (d.no_picks ? '' : '<div class="scr">' + scr + '</div>'));
  }

  function names(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }

  /* Scratches line (Chris, Jan 1 2027): the same words on the Full Card and in the home page box. A track shows its pull
     time until its scratches are in; then the time goes away and the track is listed as in. */
  function scratchText(fc) {
    fc = fc || {};
    var pulls = fc.scratch_pulls || [], done = [], wait = [];
    pulls.forEach(function (p) {
      var left = p.tracks.filter(function (t) { return (fc.scratches_in || []).indexOf(t) < 0; });
      p.tracks.forEach(function (t) { if (left.indexOf(t) < 0) done.push(t); });
      if (left.length) wait.push(esc(names(left)) + " at <b>" + esc(p.time) + "</b>");
    });
    var s = [];
    if (pulls.length && !wait.length) s.push("All tracks are in.");
    else if (done.length) s.push(esc(names(done)) + (done.length > 1 ? " are in." : " is in."));
    if (wait.length) s.push((done.length ? "Still to come: " : "Coming in: ") + wait.join("; ") + ".");
    if (fc.scratch_note) s.push(fc.scratch_note);
    return '<b>Scratches:</b> ' + (s.join(" ") || "Checked about an hour before each track's first post.");
  }

  /* Full Card order (Chris, Jan 1 2027): heading, Blue Ribbon Selections, scratches line, A/B/C line, tables. */
  function blueLine(d) {
    var sel = d.selections || [];
    return '<div class="bline"><p class="bh">' + ROS + 'Blue Ribbon Selection' + (sel.length === 1 ? '' : 's') + (sel.length ? '' : ': none today') + '</p><p class="bn">Our bets, highlighted in blue on the card.</p>' +
      sel.map(function (p) {
        return '<p><b>' + esc(p.horse) + '</b> &middot; ' + esc(p.track) + ' Race ' + esc(p.race) + ' &middot; ' + esc(p.post) + '</p>';
      }).join("") + '</div>';
  }

  function fullcard(el, d) {
    if (d.no_picks) {
      el.innerHTML = wrap((d.sample ? '<p class="sample">' + esc(d.status_line) + '</p>' : '') +
        '<p class="date">' + esc(d.date_label) + '</p><h2>Full Card</h2>' +
        '<div class="card"><p class="trk">No picks today</p><p class="meta">' + esc(noPicksText(d)) + '</p></div>');
      return;
    }
    var fc = d.fullcard || {rows: []}, byTrack = {}, order = [];
    fc.rows.forEach(function (r) { if (!byTrack[r.track]) { byTrack[r.track] = []; order.push(r.track); } byTrack[r.track].push(r); });
    order.sort();
    var html = (d.sample ? '<p class="sample">' + esc(d.status_line) + '</p>' : '') +
      '<p class="date">' + esc(d.date_label) + '</p><h2>Full Card</h2>' + (order.length ? blueLine(d) + '<p class="scr top">' + scratchText(fc) + '</p>' : '') +
      '<p class="scr abc"><b>A, B and C:</b> Birdie\'s selections in every race we cover. A is the top pick, then B and C. These are picks, not bets.</p>';
    order.forEach(function (t) {
      var rows = byTrack[t].sort(function (a, b) { return a.race - b.race; }).map(function (r) {
        return '<tr class="' + (r.blue ? 'blue' : '') + '"><td>R' + esc(r.race) + '</td><td>' + esc(r.post) + '</td><td><b>' + esc(r.top) + '</b>' +
          (r.blue ? '<span class="ribbon">' + ROS_S + 'Blue Ribbon</span>' : '') +
          (r.skip ? '<div class="skip">No Blue Ribbon Selection in this race: ' + esc(r.skip) + '</div>' : '') + '</td><td>' + esc(r.second || '') + '</td><td>' + esc(r.third || '') + '</td></tr>';
      }).join("");
      html += '<div class="fc"><p class="trk">' + esc(t) + '</p><table><tr><th>Race</th><th>Post (ET)</th><th>A</th><th>B</th><th>C</th></tr>' + rows + '</table></div>';
    });
    if (!order.length) html += '<p>No races today.</p>';
    el.innerHTML = wrap(html);
  }

  function record(el, d) {
    var r = d.record || {};
    if (r.selections != null) {   /* official public record (Dec 30): Blue Ribbon Selections, flat $2 */
      el.innerHTML = wrap('<div class="rec"><div><h2>The record. All of it.</h2>' +
        '<p>Every Blue Ribbon Selection, winners and losers, posted the day after. No cherry-picking, no "should have had it."</p>' +
        '<p class="small">Through ' + esc(r.through) + '. Figures use a flat $2 win bet on every selection. Past results are no promise of future results.</p></div>' +
        '<div class="cards" style="flex:1.4">' +
        '<div class="card"><p class="big">' + esc(r.selections) + '</p><p class="small">Blue Ribbon Selections</p></div>' +
        '<div class="card"><p class="big">' + esc(r.winners) + '</p><p class="small">winners</p></div>' +
        '<div class="card"><p class="big">' + esc(r.pct) + '%</p><p class="small">return on $2 wagers</p></div>' +
        '</div></div>');
      return;
    }
    el.innerHTML = wrap('<div class="rec"><div><h2>The record. All of it.</h2>' +
      '<p>Every pick we bet, winners and losers, posted the day after. No cherry-picking, no "should have had it."</p>' +
      '<p class="small">Every pick posted live since Oct 25, 2026, through ' + esc(r.through) + '. Figures use a flat $2 win bet on every pick.</p></div>' +
      '<div class="cards" style="flex:1.4">' +
      '<div class="card"><p class="big">' + esc(r.bets) + '</p><p class="small">bets since we went live</p></div>' +
      '<div class="card"><p class="big">' + esc(r.back_per_2) + '</p><p class="small">back for every $2 bet</p></div>' +
      '<div class="card"><p class="big">' + esc(r.net) + '</p><p class="small">' + (String(r.net || "").charAt(0) === "-" ? "behind" : "ahead") + ' since we went live</p></div>' +
      '</div></div>');
  }

  function ordinal(n) { n = parseInt(n, 10); if (!n) return ""; var s = ["th", "st", "nd", "rd"], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(/[$,]/g, "")); return isNaN(n) ? null : n; }
  function usd(n) { return (n < 0 ? "-$" : "$") + Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  function results(el, d) {
    var R = d.results;
    if (!R || !R.rows || !R.rows.length) {
      el.innerHTML = wrap('<h2>Results</h2><div class="card"><p class="trk">No results to show yet</p><p class="meta">' +
        (d.no_picks ? esc(noPicksText(d)) : 'Results from our last race day are posted here each morning with the new picks.') + '</p></div>');
      return;
    }
    var rows = R.rows, S = R.summary || {};
    var blue = rows.filter(function (r) { return r.blue; }), bw = blue.filter(function (r) { return r.won; });
    var tw = rows.filter(function (r) { return r.won; }).length;
    var itm = rows.filter(function (r) { var f = parseInt(r.finish, 10); return f >= 1 && f <= 3; }).length;
    var bwins = S.blue_wins != null ? S.blue_wins : bw.length, bbets = S.blue_bets != null ? S.blue_bets : blue.length;
    var prof = num(S.blue_net_usd != null ? S.blue_net_usd : (S.blue_profit != null ? S.blue_profit : S.blue_net));
    var twins = S.top_wins != null ? S.top_wins : tw, titm = S.top_itm != null ? S.top_itm : itm, races = S.top_starts != null ? S.top_starts : (S.races != null ? S.races : rows.filter(function (r) { return !r.note; }).length);
    var html = (d.sample ? '<p class="sample">' + esc(d.status_line) + '</p>' : '') +
      '<p class="date">' + esc(R.date_label) + '</p><h2>Results</h2>' +
      '<div class="sum">' +
      '<div class="card br"><p class="trk">' + ROS + 'Blue Ribbon</p><p class="big">' + esc(bwins) + ' of ' + esc(bbets) + '</p><p class="small">won' +
        (prof != null ? ' &middot; ' + usd(prof) + ' on flat $2 bets' : '') + '</p></div>' +
      '<div class="card"><p class="trk">Top picks</p><p class="big">' + esc(twins) + ' of ' + esc(races) + '</p><p class="small">won &middot; ' + esc(titm) + ' finished in the money</p></div>' +
      '</div>' +
      '<p class="legend"><span class="wonkey">Highlighted</span> = Birdie\'s top pick won. <span class="key">' + ROS_S + 'Blue Ribbon winner</span> = a Blue Ribbon Selection won. Payouts are for a $2 bet on the race winner.</p>';
    var byTrack = {}, order = [];
    rows.forEach(function (r) { if (!byTrack[r.track]) { byTrack[r.track] = []; order.push(r.track); } byTrack[r.track].push(r); });
    order.sort();
    order.forEach(function (t) {
      var body = byTrack[t].sort(function (a, b) { return a.race - b.race; }).map(function (r) {
        var cls = r.won ? (r.blue ? 'bwon' : 'won') : '';
        var badge = r.blue ? (r.won ? '<span class="bwin">' + ROS_S + 'Blue Ribbon winner</span>' : '<span class="btag">Blue Ribbon</span>') : '';
        var fin = r.note && !r.finish ? (/scratch/i.test(r.note) ? 'Scratched' : esc(r.note)) : (r.won ? 'Won' : esc(ordinal(r.finish) || '&ndash;'));
        return '<tr class="' + cls + '"><td>R' + esc(r.race) + '</td><td><b>' + esc(r.top) + '</b>' + badge + '</td><td>' + fin + '</td><td>' + esc(r.winner) +
          '</td><td class="pay">' + esc(r.win) + '</td><td class="pay hide-s">' + esc(r.place) + '</td><td class="pay hide-s">' + esc(r.show) + '</td></tr>';
      }).join("");
      html += '<div class="fc"><p class="trk">' + esc(t) + '</p><table class="rt"><tr><th>Race</th><th>Birdie\'s top pick</th><th>Finish</th><th>Winner</th><th>Win</th><th class="hide-s">Place</th><th class="hide-s">Show</th></tr>' + body + '</table></div>';
    });
    html += '<p class="small">Payouts are the official $2 mutuel prices for the race winner. Entertainment only. 21+. Gambling problem? Call 1-800-GAMBLER.</p>';
    el.innerHTML = wrap(html);
  }

  var spots = {"dar-today": today, "dar-fullcard": fullcard, "dar-record": record, "dar-results": results};
  function draw(data) {
    last = data;
    var d = pick(data, Date.now());
    Object.keys(spots).forEach(function (id) { var el = document.getElementById(id); if (el) spots[id](el, d); });
    /* If the dawn switch is still ahead and the page stays open, flip on time. */
    if (data.day && data.publish_at) {
      var wait = Date.parse(data.publish_at) - Date.now();
      if (wait > 0 && wait < 864e5) setTimeout(function () { load(); }, wait + 2000);
    }
  }
  function load() {
    fetch(BASE + "data/today.json?t=" + Date.now(), {cache: "no-store"})
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(draw)
      .catch(function () {
        Object.keys(spots).forEach(function (id) { var el = document.getElementById(id);
          if (el) el.innerHTML = '<p style="font-family:Georgia,serif">Today\'s picks are loading slowly. Please refresh in a minute.</p>'; });
      });
  }
  if (!document.getElementById("dar-fonts")) {
    var l = document.createElement("link"); l.id = "dar-fonts"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Libre+Baskerville:wght@400;700&family=Source+Serif+4:wght@400;700&display=swap";
    document.head.appendChild(l);
  }
  window.__darBoxes = {redraw: function () { if (last) draw(last); }, pick: pick};
  load();
})();
