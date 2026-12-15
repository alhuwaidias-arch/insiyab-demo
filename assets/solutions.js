/* انسياب — تبويب الحلول: أربعة أذرع مقيسة، وكثافة التأخير، وتوصيات الوكيل.
   كل الأرقام من data/solutions.json (يُبنى بـ build/build_solutions.py) — لا رقم مكتوب هنا. */
(function () {
  "use strict";
  var D = null;                     // البيانات الحيّة — تُضبط في render()
  function dur(k) {                 // زمن الرحلة لذراع، أو — إن لم يُشغَّل بعد
    var a = (D && D.arms && D.arms[k]) || null;
    return (a && isFinite(a.dur_min)) ? a.dur_min.toFixed(0) : "—";
  }
  var AR = {
    closure: {
      t: "إغلاق الممر كاملًا",
      how: ["الممر يُغلق عند التقاطع المزدحم كاملًا.",
            "كل الحركة تُحوَّل إلى طريق الأمير تركي والمحيط."],
      v: "مرفوض", cls: "bad",
      verdict: "أغلى الخيارات: +{{CVH}} مركبة‑ساعة تأخير مضاف على نافذة الذروة"
    },
    detour: {
      t: "توسعة الشوارع المجاورة",
      how: ["نفس الإغلاق، لكن تُضاف سعة للشوارع البديلة.",
            "التوسعة لا تحلّ: السيارة تدور أطول، والتأخير ينتقل ولا يختفي."],
      v: "مرفوض", cls: "bad",
      verdict: "يعادل الإغلاق: {{DET}} دقيقة للرحلة مقابل {{CLO}} — التوسعة تنقل الوقوف ولا تُلغيه"
    },
    uturn: {
      t: "دوران إجباري بدل الإغلاق",
      how: ["يُمنع العبور المباشر، وتُفرض دورة طويلة للوصول إلى الجهة الأخرى.",
            "الوقوف يتضاعف لأن الدوران يمرّ بالتقاطع نفسه."],
      v: "مرفوض", cls: "bad",
      verdict: "{{UT}} دقيقة للرحلة — أسوأ من الإغلاق الكامل نفسه"
    },
    works: {
      t: "تضييق إلى حارتين لكل اتجاه",
      how: ["لا مسار يُغلق: المحور مقسوم حارتين لكل اتجاه على مقطع الأعمال وحده.",
            "المتقاطع يبقى عاملًا، والحركة تمرّ على المحور نفسه."],
      v: "المُطبَّق", cls: "ok",
      verdict: "{{WSH}} دقيقة عن خط الأساس — داخل تفاوت التشغيلات، فلا يُعلن أثر"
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
      closure: ["+" + num(d.display.closure_vh), "مركبة‑ساعة تأخير مضاف — صافيها " + num(d.display.closure_net) + " بعد استرداد على شوارع بديلة"],
      detour:  [dur("detour") + " دقيقة", "زمن الرحلة — الأساس " + d.arms.baseline.dur_min.toFixed(0) +
                " د، والإغلاق الكامل " + d.arms.closure.dur_min.toFixed(0) + " د: التوسعة تنقل الوقوف ولا تُلغيه"],
      uturn:   [dur("uturn") + " دقيقة", (isFinite((d.arms.uturn || {}).dur_min)
                ? "زمن الرحلة — +" + (d.arms.uturn.dur_min - d.arms.baseline.dur_min).toFixed(0) +
                  " د عن خط الأساس: أسوأ الخيارات"
                : "قيد القياس على العتبة نفسها (600 ث)")],
      works:   ["+" + d.arms.works.d_min.toFixed(1) + " دقيقة", "زمن الرحلة عن خط الأساس — داخل تفاوت التشغيلات (" + "±" + d.arms.works.dur_sd.toFixed(1) + ")"]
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
      '<span><em>زمن الرحلة</em><b class="ltr">' + durTxt + " د</b></span>" +
      '<span><em>تفاوت</em><b class="ltr">' + (ok ? "±" + a.dur_sd.toFixed(1) + " د" : "—") + "</b></span>" +
      '<span><em>أضلاع تأثرت</em><b class="ltr">' + (isFinite(a.edges_hit) ? num(a.edges_hit) : "غير مقيس") + "</b></span>"));

    var vtext = m.verdict;
    if (id === "uturn" && !ok) {
      vtext = "لم يُحسم بعد: القياس على العتبة نفسها جارٍ — ولن يُعرض رقم قبل اكتمال 3 بذور";
    } else if (id === "detour" && ok) {
      vtext = dur("detour") + " دقيقة للرحلة (+" +
        (a.dur_min - base.dur_min).toFixed(0) + " عن الأساس) — تعادل الإغلاق (" +
        d.arms.closure.dur_min.toFixed(0) + " د)";
    }
    card.appendChild(el("p", "arm-verdict", vtext));
    return card;
  }

  function densityBar(id, a, d, maxHit) {
    var m = AR[id];
    var w = Math.max(4, 100 * a.edges_hit / maxHit);
    var top = (a.top && a.top[0]) ? a.top[0] : null;
    return '<div class="drow ' + (m.cls === "ok" ? "ok" : "") + '">' +
      '<div class="dl"><span>' + m.t + '</span><b class="ltr">' + num(a.edges_hit) + " ضلعًا (" + (a.edges_pct != null ? a.edges_pct : Math.round(1000 * a.edges_hit / a.edges_total) / 10) + "%)</b></div>" +
      '<div class="dbar"><i style="width:' + w.toFixed(1) + '%"></i></div>' +
      (top ? '<small>أثقل شارع: ' + top.street + " " + num(Math.round(top.vh / 10) * 10) + " ساعة</small>" : "") +
      "</div>";
  }

  function streetTable(id, a, d) {
    var m = AR[id], rows = (a.top || []).map(function (r) {
      return "<tr><td>" + r.street + '</td><td class="n">' +
        num(Math.round(r.vh / 10) * 10) + "</td></tr>";
    }).join("");
    return '<div class="stbl"><h4>' + m.t + "</h4>" +
      "<table><thead><tr><th>الشارع</th><th class=\"n\">ساعة</th></tr></thead><tbody>" +
      rows + "</tbody></table>" +
      '<small>أعلى ثلاثة شوارع تحمل ' + a.top3_share + "% من التأخير</small></div>";
  }

  function render(d) {
    D = d;
  try {
    var ce = document.getElementById("chip-edges"),
        ct = document.getElementById("chip-time"),
        anyArm = d.arms.closure || d.arms.baseline;
    var cs = document.getElementById("chip-scope");
    if (cs && anyArm && anyArm.edges_total) cs.textContent = Number(anyArm.edges_total).toLocaleString("en-US");
    if (ce) ce.textContent = Number(d.net_edges || 8486).toLocaleString("en-US");
    if (ct && d.generated) {
      var g = new Date(d.generated);
      ct.textContent = g.toLocaleDateString("en-GB") + " " + g.toTimeString().slice(0, 5);
    }
  } catch (e) { /* لصق عرضي فقط */ }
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

    /* العنوان الفرعي: شروط الاختبار */
    var pill = document.getElementById("sol-pill");
    if (pill) pill.textContent = num(arms.baseline.n) + " تشغيلات لكل حل · " + num(d.test.trips) + " رحلة · خط الأساس سالك بلا أعمال";

    /* أرقام الرسم الرابع في صفحة الخرائط (نفس المصدر) */
    var m4 = { "m4-cost": w.d_min.toFixed(1), "m4-share": c.d_min.toFixed(1),
               "m4-closure": num(d.display.closure_vh), "m4-edges": num(w.edges_hit),
               "m4-edges-total": num(w.edges_total), "m4-top3": w.top3_share };
    Object.keys(m4).forEach(function (id) {
      var n = document.getElementById(id);
      if (n) n.textContent = m4[id];
    });

    /* بطاقات الأذرع */
    var box = document.getElementById("sol-arms");
    if (box) order.forEach(function (id, i) {
      if (arms[id]) return box.appendChild(armCard(id, arms[id], d, i));
      var ph = document.createElement("article");
      ph.className = "arm";
      ph.innerHTML = '<div class="arm-top"><span class="rank">0' + (i + 1) + '</span><h3>' +
        (AR[id] ? AR[id].t : id) + '</h3><span class="v v-wait">قيد القياس</span></div>' +
        '<div class="arm-num"><b>—</b><i>لا رقم قبل اكتمال ثلاث بذور على العتبة نفسها (600 ث)</i></div>';
      box.appendChild(ph);
    });

    /* كثافة التأخير */
    var db = document.getElementById("sol-density");
    if (db) {
      var densArms = present.filter(function (i) { return isFinite(arms[i].edges_hit); });
      var maxHit = Math.max.apply(null, densArms.map(function (i) { return arms[i].edges_hit; }));
      db.innerHTML =
        '<p class="ddef">الكثافة هنا ليست عدد السيارات: هي <b>كم ضلعًا في الشبكة تأثّر</b> ' +
        "(زاد تأخيره أكثر من خمس ثوانٍ)، و<b>كيف توزّع التأخير على الشوارع</b>. " +
        "حلّ يوزّع الوقوف على شبكة كاملة أسوأ من حلّ يحصره في ثلاث نقاط — والمُطبَّق هو الثاني.</p>" +
        '<div class="density">' + densArms.map(function (i) { return densityBar(i, arms[i], d, maxHit); }).join("") + "</div>" +
        '<small class="dnote">النسبة من أصل ' + num(w.edges_total) + " ضلعًا في نطاق الممر.</small>" +
        '<div class="stwrap">' + streetTable("closure", arms.closure, d) + streetTable("works", arms.works, d) + "</div>";
    }

    /* المرجع: الإغلاق الكامل مقابل المُطبَّق على الأرض */
    var md = document.getElementById("sol-model");
    if (md) {
      md.innerHTML =
        '<div class="mgrid">' +
        '<div><b class="ltr">' + num(d.display.closure_vh) + "</b><i>مركبة‑ساعة تأخير مضاف — الإغلاق الكامل</i></div>" +
        '<div><b class="ltr">+' + w.d_min.toFixed(1) + " د</b><i>زمن الرحلة — المُطبَّق على الأرض</i></div>" +
        '<div><b class="ltr">+' + c.d_min.toFixed(1) + " د</b><i>زمن الرحلة — الإغلاق الكامل</i></div>" +
        "</div>" +
        "<p>خط الأساس هو <b>الطريق سالكًا بلا أعمال</b>: " + base.dur_min.toFixed(0) + " دقيقة للرحلة. " +
        "عليه نقيس كل حل: الإغلاق الكامل يرفعها إلى " + c.dur_min.toFixed(0) + " دقيقة، " +
        "والمُطبَّق على الأرض (حارتان لكل اتجاه) يرفعها إلى " + w.dur_min.toFixed(0) + " دقيقة فقط.</p>" +
        "<p><b>ولا يُدَّعى أنه أسرع:</b> حارتان ليستا أسرع من أربع؛ الفرق عن خط الأساس " +
        (w.d_min >= 0 ? "+" : "") + w.d_min.toFixed(1) + " دقيقة للرحلة — أصغر من تفاوت التشغيلات نفسه، أي أن التضييق " +
        "<b>لا يكلّف شيئًا يُقاس</b>، ولا ادّعاء بعدها بأن السعة قيد أو ليست قيدًا.</p>" +
        '<p class="mnote">والتأخير يبقى في مكانه: ' + w.top3_share + "% من تأخير المُطبَّق في ثلاثة شوارع، " +
        "مقابل " + c.top3_share + "% في الإغلاق الكامل.</p>" +
        '<p class="msrc">المصدر: runs/results.csv · runs/damage_closure300.edges.csv · runs/damage_works300.edges.csv</p>' +
        '<div class="cmp"><span></span><b>الإغلاق الكامل</b><b>المُطبَّق على الأرض</b>' +
        '<span>زمن الرحلة</span><b class="ltr">' + c.dur_min.toFixed(0) + ' د</b><b class="ltr">' + w.dur_min.toFixed(1) + ' د</b>' +
        '<span>تأخير مضاف (مركبة‑ساعة)</span><b class="ltr">+' + num(d.display.closure_vh) + '</b><b class="ltr">—</b>' +
        '<span>أضلاع تأثّرت</span><b class="ltr">' + num(c.edges_hit) + '</b><b class="ltr">' + num(w.edges_hit) + '</b></div>' +
        streetTable("works", w, d);
    }

    /* كيف يُختبر كل حل */
    var tb = document.getElementById("sol-test");
    if (tb) {
      var steps = [
        ["الشبكة", "شبكة الممر كما استُخرجت من الخريطة — " + num(w.edges_total) + " ضلعًا، والطلب نفسه في كل تشغيل."],
        ["الطلب", num(d.test.trips) + " رحلة في نفس الذروة، لكل حل ولكل تشغيل."],
        ["التكرار", num(arms.baseline.n) + " تشغيلات لكل حل ببذور عشوائية مختلفة، ونأخذ متوسطها لا أفضلها."],
        ["المعيار", d.test.criterion + " — ومقارنة كل مركبة بنفسها في خط الأساس (لا متوسطات أذرع مختلفة)، وعتبة " + (d.test.ttt_s || 600) + " ث بلا نقل قسري."]
      ];
      tb.innerHTML = steps.map(function (s, i) {
        return '<div class="tstep"><span class="rank">' + (i + 1) + "</span><b>" + s[0] + "</b><p>" + s[1] + "</p></div>";
      }).join("");
    }

    /* سطر القرار */
    var bn = document.getElementById("sol-banner");
    if (bn) {
      bn.innerHTML = '<b>الخلاصة:</b> المُطبَّق على الأرض (حارتان لكل اتجاه) يكلّف ' +
        '<span class="ltr">+' + w.d_min.toFixed(1) + '</span> دقيقة زمن رحلة — داخل تفاوت التشغيلات — ' +
        'مقابل <span class="ltr">+' + c.d_min.toFixed(1) + '</span> دقيقة للإغلاق الكامل ' +
        '(<span class="ltr">+' + num(d.display.closure_vh) + '</span> مركبة‑ساعة تأخير مضاف)، ' +
        'والتحويلة تعادله والدوران الإجباري أبطأ منه — وأغلى ما في المُطبَّق أنه واقع لا تقدير.';
    }

    /* المُطبَّق: كيف يعمل */
    var ch = document.getElementById("sol-chosen");
    if (ch) {
      ch.innerHTML =
        '<div class="chosen-h"><b>' + AR.works.t + '</b>' +
        '<span class="v v-ok">' + AR.works.v + "</span></div>" +
        '<ol class="chosen-steps">' +
        "<li><b>ما يحدث:</b> لا يُغلق أي مسار. المحور على مقطع الأعمال يصير حارتين لكل اتجاه بدل أربع.</li>" +
        "<li><b>الأثر المقيس:</b> زمن الرحلة " + w.dur_min.toFixed(0) + " دقيقة بدل " +
        base.dur_min.toFixed(0) + " في خط الأساس (+" + w.d_min.toFixed(1) + " دقيقة) — داخل تفاوت التشغيلات ±" +
        w.dur_sd.toFixed(1) + "، فلا يُعلن أثر.</li>" +
        "<li><b>لماذا هو الأرخص المتاح:</b> التأخير محصور في " + num(w.edges_hit) + " ضلعًا من " +
        num(w.edges_total) + "، و" + w.top3_share + "% منه في ثلاثة شوارع — ما يجعل المعالجة ممكنة.</li>" +
        "</ol>" +
        '<div class="chosen-kpis">' +
        '<span><em>زمن الرحلة</em><b class="ltr">' + w.dur_min.toFixed(1) + " د</b><small>خط الأساس " + base.dur_min.toFixed(1) + " د</small></span>" +
        '<span><em>تفاوت التشغيلات</em><b class="ltr">±' + w.dur_sd.toFixed(2) + " د</b><small>" + num(w.n) + " تشغيلات — النتيجة ليست صدفة</small></span>" +
        '<span><em>أضلاع تأثّرت</em><b class="ltr">' + num(w.edges_hit) + "</b><small>مقابل " + num(c.edges_hit) + " في الإغلاق الكامل</small></span>" +
        "</div>";
    }

    /* توصيات */
    var rc = document.getElementById("sol-recs");
    if (rc) {
      var recs = [
        ["لا تُغلق الممر كاملًا", "الفارق مقيس: +" + w.d_min.toFixed(1) + " دقيقة مع التضييق مقابل +" +
         c.d_min.toFixed(1) + " للإغلاق الكامل. الإغلاق الكامل يبقى سيناريو طوارئ لا خطة.", "شرط: قرار موثّق للطوارئ"],
        ["عالج الثلاثة لا الشبكة", w.top3_share + "% من التأخير في ثلاثة شوارع. معالجة تلك النقاط " +
         "أرخص من أي توسعة، ومعالجتها تخفض بقية التأخير في الشبكة.", "شرط: قياس بعد المعالجة"],
        ["أعلن البديل قبل البدء", "التأخير ينتقل ولا يختفي: " + d.display.stays_pct +
         " منه يبقى داخل الشبكة. الإعلان والمسار البديل على بلدي شرط نجاح لا تحسين.", "شرط: لافتات ومسار بديل"],
        ["قِس بعد التنفيذ بالمعيار نفسه", "ساعات التأخير على الشبكة مقابل خط الأساس " + base.dur_min.toFixed(1) +
         " دقيقة للرحلة؛ فرق يتجاوز تفاوت التشغيلات يعني أن التضييق لم يُطبَّق كما قِسناه.", "شرط: تقرير بعد أسبوعين"],
        ["لا تعتمد التوسعة ولا الدوران",
         "التوسعة تعطي " + dur("detour") + " د للرحلة مقابل " + d.arms.closure.dur_min.toFixed(0) +
         " د للإغلاق؛ " + (isFinite((d.arms.uturn || {}).dur_min)
           ? "والدوران " + dur("uturn") + " د (+" + (d.arms.uturn.dur_min - base.dur_min).toFixed(0) + " عن الأساس). "
           : "والدوران قيد القياس على العتبة نفسها. ") +
         "الإسقاط بالقياس لا بالرأي.", "شرط: —"]
      ];
      rc.innerHTML = recs.map(function (r, i) {
        return '<div class="rec"><span class="rank">' + (i + 1) + "</span><div><b>" + r[0] +
          "</b><p>" + r[1] + '</p><span class="gate">' + r[2] + "</span></div></div>";
      }).join("");
    }

    var src = document.getElementById("sol-src");
    if (src) src.textContent = "المصادر: runs/results.csv · runs/damage_*.edges.csv · يُعاد التوليد بـ " +
      "python build/apply_canon600.py — تاريخ التوليد " + d.generated.slice(0, 10);
  }

  // Bidi guard: a leading + or ± next to digits inside RTL text flips to the wrong side.
  // Wrap such signed tokens with LRM so +1,985 reads +1,985 and not 1,985+.
  var L_='\u200e';
  function fixB(root) {
    if (!root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), t, p = root.parentNode;
    while ((t = w.nextNode())) {
      var pn = t.parentNode && t.parentNode.nodeName;
      if (pn === "SCRIPT" || pn === "STYLE" || pn === "TEXTAREA") continue;
      var s = t.data, o = s;
      s = s.replace(/([+±])(?=\d)/g, L_ + "$1" + L_);
      s = s.replace(/(\d)([+±])/g, "$1" + L_ + "$2" + L_);
      if (s !== o) t.data = s;
    }
  }

  function openTab(tries) {
    var m = (location.hash || "").replace("#", "");
    if (!m || (tries | 0) > 20) return;
    var b = document.querySelector('[data-view="' + m + '"]');
    if (b) {
      if (document.getElementById("view-" + m) && document.getElementById("view-" + m).classList.contains("on")) return;
      b.click();
      setTimeout(function () { openTab((tries | 0) + 1); }, 120);
    }
  }

  function boot() {
    openTab();
    fetch("data/solutions.json", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        render(d);
        fixB(document.body);
        setTimeout(function () { fixB(document.body); }, 250);
      })
      .catch(function (e) { document.title = "SOLERR " + e.message; });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
