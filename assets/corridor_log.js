/* view-trip · سجل اللوحة على طريق أنس بن مالك — كل رقم من data/corridor_log.json
   (ناتج build/build_corridor_log.py عن مسح ملفات اللوحة الخام). لا رقم مكتوب بيد هنا. */
(function () {
  "use strict";

  var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); };
  var LRI = "\u2066", PDI = "\u2069";

  function kpiCard(k) {
    var d = document.createElement("div");
    d.className = "c";
    d.innerHTML =
      "<b>" + k.value + "<i>" + k.unit + "</i></b>" +
      "<span>" + k.label + "</span>" +
      "<small>" + k.foot + "</small>";
    return d;
  }

  function table(cols, rows, isBase) {
    var t = document.createElement("table");
    t.className = "vtab";
    var th = "<thead><tr>" + cols.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead>";
    var tb = "<tbody>" + rows.map(function (r, ri) {
      return "<tr" + (isBase && isBase(ri) ? ' class="base"' : "") + ">" + r.map(function (c, i) {
        return "<td" + (i ? ' class="n"' : "") + ">" + c + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</tbody>";
    t.innerHTML = th + tb;
    return t;
  }

  fetch("data/corridor_log.json", { cache: "no-store" })
    .then(function (r) { return r.json(); })
    .then(function (c) {
      var t = c.totals, s = c.session, a = c.after;

      document.getElementById("cl-lead").textContent =
        "اللوحة نفسها التي قاست الممر في الجلسة الميدانية عادت وعبرته بعدها: " +
        a.days + " يومًا بين " + LRI + a.from + PDI + " و" + LRI + a.to + PDI +
        "، " + a.visits + " مقطعًا مجموعها " + a.km + " كم على الممر. " +
        "السجل كله: " + fmt(t.files) + " ملف لوحة، " + fmt(t.gnss_fix_rows) +
        " صف GNSS صالح، منها " + fmt(t.fixes) + " صفًا على «" + c.corridor + "».";

      var box = document.getElementById("cl-kpis");
      [
        { value: a.days, unit: "يومًا", label: "أيام عبر فيها الممر بعد الجلسة",
          foot: "من " + LRI + a.from + PDI + " إلى " + LRI + a.to + PDI },
        { value: a.visits, unit: "مقطعًا", label: "مقاطع عبور بعد الجلسة",
          foot: "شرق " + a.east + " · غرب " + a.west },
        { value: a.km, unit: "كم", label: "كيلومترات مقيسة على الممر بعد الجلسة",
          foot: "من " + t.km + " كم في السجل كله" },
        { value: s.km, unit: "كم", label: "جلسة القياس الميدانية (الهاكاثون)",
          foot: "من " + LRI + s.from + PDI + " إلى " + LRI + s.to + PDI + " · " + s.visits + " مقطعًا" },
        { value: fmt(t.files), unit: "ملف", label: "ملفات لوحة مقروءة",
          foot: fmt(t.gnss_fix_rows) + " صف GNSS · " + fmt(t.fixes) + " على الممر" },
      ].forEach(function (k) { box.appendChild(kpiCard(k)); });

      document.getElementById("cl-table").appendChild(table(
        ["اليوم (الرياض)", "مقاطع", "كم", "شرق", "غرب", "متوسط كم/س"],
        c.days.map(function (d) {
          return [LRI + d.date + PDI, d.visits, d.km, d.east, d.west,
                  d.kmh_mean == null ? "—" : d.kmh_mean];
        }),
        function (i) { return c.days[i].date <= c.session.to; }
      ));

      document.getElementById("cl-source").textContent =
        c.source + " · " + c.rule + " · بُني " + c.generated_utc;
      document.getElementById("view-trip").setAttribute("data-ready", "1");
    })
    .catch(function (err) {
      document.getElementById("cl-lead").textContent = "تعذّر تحميل سجل الممر: " + err.message;
    });
})();
