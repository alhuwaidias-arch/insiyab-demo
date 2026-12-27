/* Insiyab — Solutions tab (English layer).
   Same data as the Arabic page: data/solutions.json (built by build/build_solutions.py).
   No number is typed here; every figure is read from the JSON at render time. */
(function () {
  "use strict";
  var D = null;

  // English street names for the streets that appear in the delay top-3 tables.
  // Anything not listed falls back to the raw name, so no row is ever dropped.
  var STREET_EN = {
    "طريق الأمير تركي بن عبدالعزيز الأول": "Prince Turki bin Abdulaziz Al Awwal Road",
    "طريق الأمير تركي بن عبدالعزيز الأول الفرعي": "Prince Turki bin Abdulaziz Al Awwal Road — branch",
    "شارع أنس بن مالك": "Anas Bin Malik Road",
    "شارع انس بن مالك الفرعي": "Anas Bin Malik Road — branch",
    '(بلا اسم)': "(unnamed street)"
  };
  function street(n) { return STREET_EN[n] || n; }

  function dur(k) {
    var a = (D && D.arms && D.arms[k]) || null;
    return (a && isFinite(a.dur_min)) ? a.dur_min.toFixed(0) : "—";
  }
  var AR = {
    closure: {
      t: "Close the whole corridor",
      how: ["The corridor is closed completely at the congested junction.",
            "All traffic is pushed onto Prince Turki bin Abdulaziz Al Awwal Road and the surrounding streets."],
      v: "Rejected", cls: "bad",
      verdict: "Most expensive option: +{{CVH}} vehicle-hours of added delay over the peak window"
    },
    detour: {
      t: "Widen the parallel streets",
      how: ["Same closure, plus extra capacity on the alternative streets.",
            "Widening changes the route, not the delay: the trip gets longer and the stop moves instead of disappearing."],
      v: "Rejected", cls: "bad",
      verdict: "Ties the closure: {{DET}} min per trip against {{CLO}} — widening shifts the stop, it does not remove it"
    },
    uturn: {
      t: "Forced U-turn instead of closure",
      how: ["Direct crossing is banned and a long loop is forced to reach the other side.",
            "Delay grows: the loop passes back through the same junction."],
      v: "Rejected", cls: "bad",
      verdict: "{{UT}} min per trip — worse than the full closure itself"
    },
    works: {
      t: "Narrow to two lanes per direction",
      how: ["No lane is closed: the corridor is cut to two lanes per direction on the works segment only.",
            "The junction stays open and traffic keeps using the same corridor."],
      v: "Applied", cls: "ok",
      verdict: "{{WSH}} min against the baseline — within the run-to-run spread, so no effect is claimed"
    }
  };

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function num(n) { return Number(n).toLocaleString("en-US"); }

  function armCard(id, a, d, idx) {
    var m = AR[id], base = d.arms.baseline;
    var BIG = {
      closure: ["+" + num(d.display.closure_vh), "vehicle-hours of added delay — net " + num(d.display.closure_net) + " after relief on alternative streets"],
      detour:  [dur("detour") + " min", "trip duration — baseline " + d.arms.baseline.dur_min.toFixed(0) +
                " min, full closure " + d.arms.closure.dur_min.toFixed(0) + " min: widening moves the stop, it does not remove it"],
      uturn:   [dur("uturn") + " min", (isFinite((d.arms.uturn || {}).dur_min)
                ? "trip duration — +" + d.arms.uturn.d_min.toFixed(1) +
                  " min over the baseline: the worst option measured"
                : "being measured on the same threshold (600 s)")],
      works:   ["+" + d.arms.works.d_min.toFixed(1) + " min", "trip duration over the baseline — within the run-to-run spread (±" + d.arms.works.dur_sd.toFixed(1) + " min)"]
    };
    var ok = a && isFinite(a.dur_min);
    var netTxt = ok ? BIG[id][0] : "—";
    var durTxt = ok ? a.dur_min.toFixed(0) : "—";
    var card = el("article", "arm " + (m.cls === "ok" ? "is-chosen" : ""));

    card.appendChild(el("div", "arm-top",
      '<span class="rank">' + (idx < 9 ? "0" + (idx + 1) : idx + 1) + "</span>" +
      "<h3>" + m.t + "</h3>" +
      '<span class="v v-' + m.cls + '">' + m.v + "</span>"));

    card.appendChild(el("div", "arm-num " + m.cls,
      "<b>" + netTxt + "</b><i>" + BIG[id][1] + "</i>"));

    var ul = el("ul", "arm-how");
    m.how.forEach(function (h) { ul.appendChild(el("li", null, h)); });
    card.appendChild(ul);

    card.appendChild(el("div", "arm-stats",
      '<span><em>Trip time</em><b class="ltr">' + durTxt + " min</b></span>" +
      '<span><em>Spread</em><b class="ltr">' + (ok ? "±" + a.dur_sd.toFixed(1) + " min" : "—") + "</b></span>" +
      '<span><em>Edges affected</em><b class="ltr">' + (isFinite(a.edges_hit) ? num(a.edges_hit) : "not measured") + "</b></span>"));

    var vtext = m.verdict;
    if (id === "uturn" && !ok) {
      vtext = "Not settled yet: measured on the same threshold — no figure is shown before three seeds complete";
    } else if (id === "detour" && ok) {
      vtext = dur("detour") + " min per trip (+" + a.d_min.toFixed(1) +
        " over the baseline) — equal to the closure (" +
        d.arms.closure.dur_min.toFixed(0) + " min)";
    }
    card.appendChild(el("p", "arm-verdict", vtext));
    return card;
  }

  function densityBar(id, a, d, maxHit) {
    var m = AR[id];
    var w = Math.max(4, 100 * a.edges_hit / maxHit);
    var top = (a.top && a.top[0]) ? a.top[0] : null;
    return '<div class="drow ' + (m.cls === "ok" ? "ok" : "") + '">' +
      '<div class="dl"><span>' + m.t + '</span><b class="ltr">' + num(a.edges_hit) + " edges (" + (a.edges_pct != null ? a.edges_pct : Math.round(1000 * a.edges_hit / a.edges_total) / 10) + "%)</b></div>" +
      '<div class="dbar"><i style="width:' + w.toFixed(1) + '%"></i></div>' +
      (top ? "<small>Heaviest street: " + street(top.street) + " " + num(Math.round(top.vh / 10) * 10) + " h</small>" : "") +
      "</div>";
  }

  function streetTable(id, a, d) {
    var m = AR[id], rows = (a.top || []).map(function (r) {
      return "<tr><td>" + street(r.street) + '</td><td class="n">' +
        num(Math.round(r.vh / 10) * 10) + "</td></tr>";
    }).join("");
    return '<div class="stbl"><h4>' + m.t + "</h4>" +
      '<table><thead><tr><th>Street</th><th class="n">Hours</th></tr></thead><tbody>' +
      rows + "</tbody></table>" +
      "<small>Top three streets carry " + a.top3_share + "% of the delay</small></div>";
  }

  function render(d) {
    D = d;
    try {
      var ce = document.getElementById("chip-edges"),
          ct = document.getElementById("chip-time"),
          anyArm = d.arms.closure || d.arms.baseline;
      var cs = document.getElementById("chip-scope");
      if (cs && anyArm && anyArm.edges_total) cs.textContent = Number(anyArm.edges_total).toLocaleString("en-US");
      if (ce) ce.textContent = Number(d.net_edges).toLocaleString("en-US");
      Array.prototype.forEach.call(document.querySelectorAll(".edges-count"), function (el) {
        el.textContent = Number(d.net_edges).toLocaleString("en-US");
      });
      if (ct && d.generated) {
        var g = new Date(d.generated);
        ct.textContent = g.toLocaleDateString("en-GB") + " " + g.toTimeString().slice(0, 5);
      }
    } catch (e) { /* cosmetic only */ }
    var arms = d.arms, order = ["closure", "detour", "uturn", "works"];
    var present = order.filter(function (i) { return !!arms[i]; });
    var fill = function (t) {
      return String(t).replace("{{CVH}}", num(d.display.closure_vh))
        .replace("{{DET}}", dur("detour"))
        .replace("{{CLO}}", d.arms.closure.dur_min.toFixed(0))
        .replace("{{UT}}", dur("uturn"))
        .replace("{{WSH}}", d.arms.works.d_min.toFixed(1));
    };
    for (var k in AR) { AR[k].verdict = fill(AR[k].verdict); }
    var base = arms.baseline, w = arms.works, c = arms.closure;

    var pill = document.getElementById("sol-pill");
    if (pill) pill.textContent = num(arms.baseline.n) + " runs per option · " + num(d.test.trips) + " trips · baseline free-flow, no works";

    var box = document.getElementById("sol-arms");
    if (box) order.forEach(function (id, i) {
      if (arms[id]) return box.appendChild(armCard(id, arms[id], d, i));
      var ph = document.createElement("article");
      ph.className = "arm";
      ph.innerHTML = '<div class="arm-top"><span class="rank">0' + (i + 1) + '</span><h3>' +
        (AR[id] ? AR[id].t : id) + '</h3><span class="v v-wait">Measuring</span></div>' +
        '<div class="arm-num"><b>—</b><i>No figure before three seeds complete on the same threshold (600 s)</i></div>';
      box.appendChild(ph);
    });

    var db = document.getElementById("sol-density");
    if (db) {
      var densArms = present.filter(function (i) { return isFinite(arms[i].edges_hit); });
      var maxHit = Math.max.apply(null, densArms.map(function (i) { return arms[i].edges_hit; }));
      db.innerHTML =
        '<p class="ddef">Density here is not the number of cars: it is <b>how many edges in the network were affected</b> ' +
        "(delay grew by more than five seconds), and <b>how that delay spreads across streets</b>. " +
        "A fix that spreads the stop across a whole network is worse than one that confines it to three points — and the applied option is the latter.</p>" +
        '<div class="density">' + densArms.map(function (i) { return densityBar(i, arms[i], d, maxHit); }).join("") + "</div>" +
        '<small class="dnote">Share of the ' + num(w.edges_total) + " edges within the corridor scope.</small>" +
        '<div class="stwrap">' + streetTable("closure", arms.closure, d) + streetTable("works", arms.works, d) + "</div>";
    }

    var md = document.getElementById("sol-model");
    if (md) {
      md.innerHTML =
        '<div class="mgrid">' +
        '<div><b class="ltr">' + num(d.display.closure_vh) + "</b><i>vehicle-hours of added delay — full closure</i></div>" +
        '<div><b class="ltr">+' + w.d_min.toFixed(1) + " min</b><i>trip time — applied on the ground</i></div>" +
        '<div><b class="ltr">+' + c.d_min.toFixed(1) + " min</b><i>trip time — full closure</i></div>" +
        "</div>" +
        "<p>The baseline is the <b>free-flow road, no works</b>: " + base.dur_min.toFixed(0) + " min per trip. " +
        "Every option is measured against it: the full closure lifts it to " + c.dur_min.toFixed(0) + " min, " +
        "while what is applied on the ground (two lanes per direction) lifts it to " + w.dur_min.toFixed(0) + " min only.</p>" +
        "<p><b>We do not claim it is faster:</b> two lanes are not faster than four; the difference from the baseline is " +
        (w.d_min >= 0 ? "+" : "") + w.d_min.toFixed(1) + " min per trip — smaller than the run-to-run spread itself, meaning the narrowing " +
        "<b>costs nothing measurable</b>, and beyond that we claim nothing about whether capacity is the binding constraint.</p>" +
        '<p class="mnote">And the delay stays where it is: ' + w.top3_share + "% of the applied option's delay sits on three streets, " +
        "against " + c.top3_share + "% under the full closure.</p>" +
        '<p class="msrc">Source: runs/results.csv · runs/damage_closure300.edges.csv · runs/damage_works300.edges.csv</p>' +
        '<div class="cmp"><span></span><b>Full closure</b><b>Applied on the ground</b>' +
        '<span>Trip time</span><b class="ltr">' + c.dur_min.toFixed(0) + ' min</b><b class="ltr">' + w.dur_min.toFixed(1) + ' min</b>' +
        '<span>Added delay (vehicle-hours)</span><b class="ltr">+' + num(d.display.closure_vh) + '</b><b class="ltr">—</b>' +
        '<span>Edges affected</span><b class="ltr">' + num(c.edges_hit) + '</b><b class="ltr">' + num(w.edges_hit) + '</b></div>' +
        streetTable("works", w, d);
    }

    var tb = document.getElementById("sol-test");
    if (tb) {
      var steps = [
        ["Network", "The corridor network exactly as extracted from the map — " + num(w.edges_total) + " edges, and the same demand in every run."],
        ["Demand", num(d.test.trips) + " trips in the same peak, for every option and every run."],
        ["Repetition", num(arms.baseline.n) + " runs per option with different random seeds; we take their mean, not their best."],
        ["Criterion", "Added trip-time hours (Δduration), paired per vehicle against the baseline (not averages of different fleets), threshold " + (d.test.ttt_s || 600) + " s with no forced teleport."]
      ];
      tb.innerHTML = steps.map(function (s, i) {
        return '<div class="tstep"><span class="rank">' + (i + 1) + "</span><b>" + s[0] + "</b><p>" + s[1] + "</p></div>";
      }).join("");
    }

    var bn = document.getElementById("sol-banner");
    if (bn) {
      bn.innerHTML = "<b>Bottom line:</b> the option applied on the ground (two lanes per direction) costs " +
        '<span class="ltr">+' + w.d_min.toFixed(1) + "</span> min of trip time — within the run-to-run spread — " +
        "against <span class=\"ltr\">+" + c.d_min.toFixed(1) + "</span> min for the full closure " +
        '(<span class="ltr">+' + num(d.display.closure_vh) + "</span> vehicle-hours of added delay); " +
        "widening the parallel streets ties it, and the forced U-turn is slower than it — and the decisive point about the applied option is that it is what is actually on the ground, not an estimate.";
    }

    var ch = document.getElementById("sol-chosen");
    if (ch) {
      ch.innerHTML =
        '<div class="chosen-h"><b>' + AR.works.t + "</b>" +
        '<span class="v v-ok">' + AR.works.v + "</span></div>" +
        '<ol class="chosen-steps">' +
        "<li><b>What happens:</b> no lane is closed. On the works segment the corridor runs two lanes per direction instead of four.</li>" +
        "<li><b>Measured effect:</b> trip time " + w.dur_min.toFixed(0) + " min against " +
        base.dur_min.toFixed(0) + " on the baseline (+" + w.d_min.toFixed(1) + " min) — within the run spread ±" +
        w.dur_sd.toFixed(1) + ", so no effect is claimed.</li>" +
        "<li><b>Why it is the cheapest available:</b> the delay is confined to " + num(w.edges_hit) + " edges out of " +
        num(w.edges_total) + ", and " + w.top3_share + "% of it sits on three streets — which makes treatment possible.</li>" +
        "</ol>" +
        '<div class="chosen-kpis">' +
        '<span><em>Trip time</em><b class="ltr">' + w.dur_min.toFixed(1) + ' min</b><small>baseline ' + base.dur_min.toFixed(1) + " min</small></span>" +
        '<span><em>Run-to-run spread</em><b class="ltr">±' + w.dur_sd.toFixed(2) + ' min</b><small>' + num(w.n) + " runs, mean per run — not a best-of pick</small></span>" +
        '<span><em>Edges affected</em><b class="ltr">' + num(w.edges_hit) + "</b><small>against " + num(c.edges_hit) + " under the full closure</small></span>" +
        "</div>";
    }

    var rc = document.getElementById("sol-recs");
    if (rc) {
      var recs = [
        ["Do not close the corridor", "The gap is measured: +" + w.d_min.toFixed(1) + " min with the narrowing against +" +
         c.d_min.toFixed(1) + " for the full closure. Full closure stays an emergency scenario, not a plan.", "Gate: documented emergency decision"],
        ["Treat the three, not the network", w.top3_share + "% of the delay sits on three streets. Treating those points " +
         "is cheaper than any widening, and treating them lowers the remaining delay in the network.", "Gate: measure after treatment"],
        ["Announce the alternative before works start", "Delay moves, it does not vanish: " + d.display.stays_pct +
         " of it stays inside the network. Signage and a published detour are a condition of success, not a bonus.", "Gate: signs and a detour route"],
        ["Measure after implementation with the same criterion", "Delay hours on the network against the baseline of " + base.dur_min.toFixed(1) +
         " min per trip; a gap beyond the run-to-run spread means the narrowing was not applied as measured.", "Gate: report after two weeks"],
        ["Do not adopt widening or the U-turn",
         "Widening gives " + dur("detour") + " min per trip against " + d.arms.closure.dur_min.toFixed(0) +
         " min for the closure; " + (isFinite((d.arms.uturn || {}).dur_min)
           ? "and the U-turn " + dur("uturn") + " min (+" + d.arms.uturn.d_min.toFixed(1) + " over the baseline). "
           : "and the U-turn is still being measured on the same threshold. ") +
         "Projection by measurement, not by opinion.", "No gate — keep both out of the plan"]
      ];
      rc.innerHTML = recs.map(function (r, i) {
        return '<div class="rec"><span class="rank">' + (i + 1) + "</span><div><b>" + r[0] +
          "</b><p>" + r[1] + '</p><span class="gate">' + r[2] + "</span></div></div>";
      }).join("");
    }

    var src = document.getElementById("sol-src");
    if (src) src.textContent = "Sources: runs/results.csv · runs/damage_*.edges.csv · regenerated by " +
      "python build/apply_canon600.py — generated " + d.generated.slice(0, 10);
  }

  function openTab(tries) {
    var m = (location.hash || "").replace("#", "");
    if (!m || (tries | 0) > 20) return;
    var b = document.querySelector('[data-view="' + m + '"]');
    if (b) {
      var v = document.getElementById("view-" + m);
      if (v && v.classList.contains("on")) return;
      b.click();
      setTimeout(function () { openTab((tries | 0) + 1); }, 120);
    }
  }

  function boot() {
    openTab();
    fetch("data/solutions.json", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) { render(d); })
      .catch(function (e) { document.title = "SOLERR " + e.message; });
  }
  window.__solutionsEnReady = function () { return !!D; };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
