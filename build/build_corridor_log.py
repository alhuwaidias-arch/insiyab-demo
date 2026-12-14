"""يبني data/corridor_log.json من data/board_anas_scan.json (تصفية لوحة CX‑5 على طريق أنس بن مالك).

لا حساب من الهواء: كل رقم هنا مجموع/فرق من سجل المسح نفسه، والمسح يقرأ ملفات اللوحة الخام.
"""
import json
import os
from datetime import datetime, timezone

D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
SESSION_END = "2026-11-14"  # آخر يوم من جلسة القياس الميدانية (الهاكاثون الهندسي)


def main():
    scan = json.load(open(os.path.join(D, "board_anas_scan.json"), encoding="utf-8"))
    t = scan["totals"]
    days = sorted(scan["days"], key=lambda x: x["date_local"])
    visits = sorted(scan["visits"], key=lambda x: x["start_utc"])

    ses = [d for d in days if d["date_local"] <= SESSION_END]
    aft = [d for d in days if d["date_local"] > SESSION_END]

    def agg(rows):
        if not rows:
            return {"visits": 0, "km": 0.0, "days": 0}
        return {
            "from": rows[0]["date_local"],
            "to": rows[-1]["date_local"],
            "days": len(rows),
            "visits": sum(r["visits"] for r in rows),
            "km": round(sum(r["km"] for r in rows), 3),
            "east": sum(r["east"] for r in rows),
            "west": sum(r["west"] for r in rows),
        }

    out = {
        "kind": "insiyab_corridor_log",
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "corridor": "طريق أنس بن مالك",
        "source": "لوحة CX‑5 (ESP32‑S3 على ناقل CAN + GNSS) — ملفات SD والملف الخلوي CX5_CELL",
        "rule": (
            "كل صف GNSS صالح (fix ≥ 1) يُربَط بأقرب ضلع OSM قابل للقيادة خلال 30 م؛ "
            "يُحتسب إن كان اسم الضلع «شارع أنس بن مالك»؛ المقطع = سلسلة متصلة بفجوة ≤ 3 ثوانٍ و≥ 5 صفوف؛ "
            "الكيلومترات = هافرساين للخطوات بسرعة ≤ 60 م/ث؛ الاتجاه من صافي تغيّر خط الطول."
        ),
        "totals": {
            "files": t["files"],
            "gnss_fix_rows": t["gnss_fix_rows"],
            "fixes": t["on_anas_fixes"],
            "km": round(t["on_anas_km"], 3),
            "visits": t["visits"],
            "days": len(days),
            "first_day": days[0]["date_local"],
            "last_day": days[-1]["date_local"],
        },
        "session": dict(agg(ses), label="جلسة القياس الميدانية (الهاكاثون الهندسي)"),
        "after": dict(agg(aft), label="سجل اللوحة بعد الجلسة"),
        "days": [
            {
                "date": d["date_local"],
                "visits": d["visits"],
                "km": round(d["km"], 3),
                "east": d["east"],
                "west": d["west"],
                "kmh_mean": d["kmh_mean_of_visits"],
            }
            for d in days
        ],
        "last": [
            {
                "date": v["date_local"],
                "dir": v["dir"],
                "km": round(v["km"], 3),
                "min": round(v["min"], 2),
                "kmh_mean": round(v.get("kmh_mean") or 0, 1),
            }
            for v in visits[-6:]
        ],
    }
    p = os.path.join(D, "corridor_log.json")
    with open(p, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("OK", p, os.path.getsize(p), "bytes",
          "| days:", out["totals"]["days"], "| km:", out["totals"]["km"],
          "| after:", out["after"]["visits"], "visits /", out["after"]["km"], "km",
          "| last:", out["totals"]["last_day"])


if __name__ == "__main__":
    main()
