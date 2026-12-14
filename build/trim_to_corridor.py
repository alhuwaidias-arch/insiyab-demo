# -*- coding: utf-8 -*-
"""يقتصر الأثر المنشور على مقطع العبور على طريق أنس بن مالك.

يقرأ data/anas.json (أثر الجلسة كاملًا) و data/points_anas.csv (نفس النقاط)،
يحسب لازمة لكل نقطة على أنها أقرب مسافة إلى هندسة أضلاع الممر (edges بعلم c=1)،
ثم يأخذ أطول مقطع زمني متصل ملاصق للممر (≤ 30 م). يكتب نسختين مقتصرتين على المقطع
ويترك نسخة الجلسة الكاملة محفوظة خارج المستودع (وسيطة --full-dir) لأنها بيانات شخصية.

الاستخدام:
  python build/trim_to_corridor.py --full-dir <مجلد خارج المستودع لحفظ الأصل>
"""
import argparse
import csv
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ANAS = os.path.join(ROOT, 'data', 'anas.json')
CSVU = os.path.join(ROOT, 'data', 'points_anas.csv')
TOL_M = 30.0
MX = 111320.0 * math.cos(math.radians(24.8))
MY = 110540.0


def _seg_dist(x, y, x1, y1, x2, y2):
    ax, ay = (x1 - x) * MX, (y1 - y) * MY
    bx, by = (x2 - x) * MX, (y2 - y) * MY
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    u = 0.0 if L == 0 else max(0.0, min(1.0, -(ax * dx + ay * dy) / L))
    return math.hypot(ax + u * dx, ay + u * dy)


def _corridor_segments(an):
    sh = an['shapes']
    segs = []
    for e in an['edges']:
        if not e.get('c'):
            continue
        s = sh[e['s']]
        for i in range(len(s) - 1):
            segs.append((s[i][0], s[i][1], s[i + 1][0], s[i + 1][1]))
    if not segs:
        raise SystemExit('لا أضلاع بعلامة c في anas.json — شبكة الممر غير محددة')
    return segs


def _grid(segs, cell=0.002):
    g = {}
    for si, (x1, y1, x2, y2) in enumerate(segs):
        for gx in range(int((min(x1, x2) - cell) / cell), int((max(x1, x2) + cell) / cell) + 1):
            for gy in range(int((min(y1, y2) - cell) / cell), int((max(y1, y2) + cell) / cell) + 1):
                g.setdefault((gx, gy), []).append(si)
    return g, cell


def corridor_runs(an, p, tol=TOL_M):
    """يقسّم نقاط الأثر إلى مقاطع متصلة ملاصقة للممر ويعيد (قائمة المقاطع، كل اللوازم)."""
    segs = _corridor_segments(an)
    grid, cell = _grid(segs)
    dists = []
    for row in p:
        lon, lat = row[1], row[2]
        gx, gy = int(lon / cell), int(lat / cell)
        best = 1e9
        for i in range(-1, 2):
            for j in range(-1, 2):
                for si in grid.get((gx + i, gy + j), ()):
                    x1, y1, x2, y2 = segs[si]
                    d = _seg_dist(lon, lat, x1, y1, x2, y2)
                    if d < best:
                        best = d
        dists.append(best)
    runs = []
    a = None
    for i, d in enumerate(dists):
        on = d <= tol
        if on and a is None:
            a = i
        if not on and a is not None:
            runs.append((a, i - 1))
            a = None
    if a is not None:
        runs.append((a, len(p) - 1))
    return runs, dists


def haversine(a_lon, a_lat, b_lon, b_lat):
    R = 6371008.8
    p1, p2 = math.radians(a_lat), math.radians(b_lat)
    dp = p2 - p1
    dl = math.radians(b_lon - a_lon)
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def km_of(p, a, b):
    return sum(haversine(p[k][1], p[k][2], p[k + 1][1], p[k + 1][2]) for k in range(a, b)) / 1000.0


def pick_pass(an):
    p = an['trace']['p']
    runs, dists = corridor_runs(an, p)
    if not runs:
        raise SystemExit('لا نقطة على الممر — تحقق من الشبكة')
    a, b = max(runs, key=lambda r: (p[r[1]][0] - p[r[0]][0], r[1] - r[0]))
    if a == 0 and b == len(p) - 1:
        raise SystemExit('الأثر كله على الممر — لا شيء يُقتطع (مقتطع سابقًا؟)')
    return a, b, runs, dists


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--full-dir', required=True, help='مجلد خارج المستودع تُحفظ فيه نسخة الجلسة الكاملة')
    ap.add_argument('--dry-run', action='store_true')
    a_ = ap.parse_args()

    an = json.load(open(ANAS, encoding='utf-8'))
    tr = an['trace']
    p = tr['p']
    a, b, runs, dists = pick_pass(an)

    rows = list(csv.reader(open(CSVU, encoding='utf-8')))
    head, body = rows[0], rows[1:]
    if len(body) != len(p):
        raise SystemExit('عدد صفوف CSV (%d) لا يساوي نقاط الأثر (%d)' % (len(body), len(p)))

    t0_full, t1_full = tr['t0'], tr['t1']
    pass_t0 = t0_full + p[a][0]
    pass_t1 = t0_full + p[b][0]
    pass_km = km_of(p, a, b)
    new_p = [[row[0] - p[a][0], row[1], row[2], row[3], row[4]] for row in p[a:b + 1]]
    lons = [r[1] for r in new_p]
    lats = [r[2] for r in new_p]
    report = {
        'trace_before': len(p), 'pass': [a, b], 'trace_after': len(new_p),
        'pass_span_s': pass_t1 - pass_t0, 'pass_min': round((pass_t1 - pass_t0) / 60.0, 1),
        'pass_km': round(pass_km, 2),
        'session_span_s': t1_full - t0_full,
        'session_points': len(p),
        'max_dev_kept_m': round(max(dists[a:b + 1]), 1),
        'runs': [{'a': x, 'b': y, 'span_s': p[y][0] - p[x][0], 'km': round(km_of(p, x, y), 2)} for x, y in runs],
    }
    print(json.dumps(report, ensure_ascii=False, indent=1))
    if a_.dry_run:
        return

    os.makedirs(a_.full_dir, exist_ok=True)
    full_json = os.path.join(a_.full_dir, 'anas_full_session.json')
    full_csv = os.path.join(a_.full_dir, 'points_anas_full_session.csv')
    if not os.path.exists(full_json):
        json.dump(an, open(full_json, 'w', encoding='utf-8'), ensure_ascii=False)
    if not os.path.exists(full_csv):
        import shutil
        shutil.copyfile(CSVU, full_csv)

    an['trace'] = {'n': len(new_p), 't0': pass_t0, 't1': pass_t1, 'span': pass_t1 - pass_t0, 'p': new_p}
    an['bbox'] = [round(min(lons), 6), round(min(lats), 6), round(max(lons), 6), round(max(lats), 6)]
    an['scope'] = {
        'kind': 'corridor_pass_only',
        'pass_t0': pass_t0, 'pass_t1': pass_t1, 'pass_points': len(new_p),
        'pass_km': round(pass_km, 2), 'pass_span_s': pass_t1 - pass_t0,
        'session_t0': t0_full, 'session_t1': t1_full, 'session_points': len(p),
        'rule': 'أقرب مسافة إلى هندسة أضلاع الممر ≤ %d م؛ أطول مقطع زمني متصل' % int(TOL_M),
    }
    # بطاقة «مدة القياس» تبقى لقياس الجلسة كاملة، وذيلها يصرّح بحجم المقطع المنشور.
    if len(an.get('kpis') or []) >= 5:
        an['kpis'][4]['label'] = 'مدة جلسة القياس الميداني'
        an['kpis'][4]['foot'] = '{:,} نقطة في الجلسة كاملة · مقطع المرور على الممر {:,} نقطة خلال {:.1f} دقيقة'.format(
            len(p), len(new_p), (pass_t1 - pass_t0) / 60.0)
    import datetime as _dt
    an['generated'] = _dt.datetime.now().astimezone().replace(microsecond=0).isoformat()
    json.dump(an, open(ANAS, 'w', encoding='utf-8'), ensure_ascii=False)
    with open(CSVU, 'w', encoding='utf-8', newline='') as f:
        w = csv.writer(f)
        w.writerow(head)
        w.writerows(body[a:b + 1])
    print('ok: anas.json + points_anas.csv مقتصران على المقطع %d–%d (%d نقطة)' % (a, b, len(new_p)))


if __name__ == '__main__':
    main()
