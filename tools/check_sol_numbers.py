#!/usr/bin/env python3
"""حارس أرقام الديمو: كل رقم معروض يُطابق ملف بياناته في data/ و runs/.

المبدأ المعلن في الصفحة: لا رقم مكتوب بيد. هذا السكربت يفحص:
  1) display.* في data/solutions.json مقابل مصدرها المقيس.
  2) أن نصوص assets/*.js لا تحمل رقمًا مقيسًا مكتوبًا بيد (نمط «+N ساعة» أو «N% من»).

الخروج 0 = مطابق؛ 3 = رقم بلا مصدر أو مختلف عن ملفه.
"""
from __future__ import annotations

import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUNS = os.path.abspath(os.path.join(ROOT, "..", "..", "..", "runs"))
SOL = os.path.join(ROOT, "data", "solutions.json")

fails: list[str] = []


def load(p):
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def main() -> int:
    sol = load(SOL)
    disp = sol["display"]
    dmg_c = load(os.path.join(RUNS, "damage_closure300.json"))

    # 1) ساعات الإغلاق = total_added_vehicle_hours في ملف الضرر
    want = int(round(dmg_c["total_added_vehicle_hours"]))
    if disp.get("closure_vh") != want:
        fails.append(f"display.closure_vh={disp.get('closure_vh')!r} ≠ ملف الضرر {want}")

    want_net = int(round(dmg_c["net_added_vehicle_hours"]))
    if disp.get("closure_net") != want_net:
        fails.append(f"display.closure_net={disp.get('closure_net')!r} ≠ ملف الضرر {want_net}")

    # 2) زمن الرحلة للذراعين = arms في solutions.json نفسه
    for arm in ("baseline", "closure", "works"):
        a = sol["arms"][arm]
        if not (0 < a["dur_min"] < 120):
            fails.append(f"arms.{arm}.dur_min خارج المدى المعقول: {a['dur_min']}")

    # 3) أرقام مكتوبة بيد في النصوص: «ساعة تأخير» مع قيمة حرفية، أو نسبة مئوية حرفية للإغلاق
    hand = re.compile(r"[+±]?\d[\d,.]*\s*(?:ساعة|%)")
    for name in ("solutions.js", "app2.js", "service.js", "validation.js", "corridor_log.js"):
        p = os.path.join(ROOT, "assets", name)
        if not os.path.exists(p):
            continue
        for i, line in enumerate(open(p, encoding="utf-8"), 1):
            if "display." in line or "toFixed" in line or "{{" in line:
                continue
            stripped = re.sub(r'="[^"]*"', '""', line)  # قيم السمات (width="100%") ليست ادّعاءات
            for m in hand.finditer(stripped):
                fails.append(f"assets/{name}:{i} رقم بيد: {m.group(0)!r}")

    if fails:
        print("مخالفات:")
        for f in fails:
            print("  -", f)
        return 3

    print(f"OK · display.closure_vh={disp['closure_vh']:,} · net={disp['closure_net']:,} (مصدرها {os.path.basename(RUNS)}/damage_closure300.json)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
