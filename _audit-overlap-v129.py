#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""명리안 v12.9 — 전 화면 글자 겹침(collision) 전수 감사 (프로덕션 코드 아님)

실제 화면을 브라우저로 띄우고, 페이지의 '모든 글자 조각'(텍스트 노드의 Range 사각형)을
서로 비교해 ①글자끼리 실제로 겹치는 곳 ②칸/보드 밖으로 넘치는 곳 ③가로 스크롤
④줄바꿈으로 글자가 잘리는 곳을 센다. 해상도(320·360·390·1000)와
폰트 확대(100%·130%·160%)를 모두 돈다.

사용: python3 _audit-overlap-v129.py [--url URL] [--shot DIR] [--json FILE]
"""
import os, sys, json, argparse, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/toolchain/libs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

ap = argparse.ArgumentParser()
ap.add_argument('--url', default='')
ap.add_argument('--shot', default='')
ap.add_argument('--json', default='/workspace/saju-push/_audit-overlap-v129.json')
ap.add_argument('--widths', default='320,360,390,1000')
ap.add_argument('--scales', default='1.0,1.3,1.6')
ap.add_argument('--cases', default='A,B,C,D,E')
ap.add_argument('--max-report', type=int, default=12)
args = ap.parse_args()

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8821
class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
if not args.url:
    class _Srv(socketserver.TCPServer):
        allow_reuse_address = True
    srv = _Srv(("127.0.0.1", PORT), functools.partial(_Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = f'http://127.0.0.1:{PORT}/index.html'
else:
    BASE = args.url

CASES = {
    'A': ('1978-10-30', '10:30', 'female'), 'B': ('1990-06-15', '12:00', 'male'),
    'C': ('1995-08-12', '', 'male'), 'D': ('1971-06-18', '23:10', 'female'),
    'E': ('2000-01-01', '04:00', 'male'), 'F': ('1983-06-12', '08:20', 'female'),
}

COLLIDE = r"""
() => {
  const out = { pairs: [], spill: [], clipped: [], boards: [] };
  const vis = (el) => {
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  // 글자 조각 수집: 텍스트 노드마다 Range 사각형(줄 단위)
  const pieces = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    if (!n.nodeValue || !n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || !vis(el)) continue;
    if (el.closest('.sr-only, script, style, .no-audit, .toast, #toast, #zoomToolbar, .zoom-toolbar, .bg-particles')) continue;
    // 화면에 떠 있는(fixed) 요소는 스크롤에 따라 내용 위를 지나가므로 겹침 집계에서 뺀다
    let fx = false;
    for (let q = el; q && q !== document.body; q = q.parentElement) {
      const pos = getComputedStyle(q).position;
      if (pos === 'fixed' || pos === 'sticky') { fx = true; break; }
    }
    if (fx) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rects = range.getClientRects();
    for (const r of rects) {
      if (r.width < 1 || r.height < 1) continue;
      const sec = el.closest('section[id], div[id], article[id]');
      pieces.push({ x: r.left, y: r.top, w: r.width, h: r.height,
                    t: n.nodeValue.trim().slice(0, 60), el, sec: sec ? sec.id : (el.closest('[class]') || {}).className || '',
                    tag: el.tagName, cls: String(el.className), vp: r.top < -1e6 ? 0 : 1 });
    }
  }
  const ov = (a, b) => {
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return (ox > 1.5 && oy > 1.5) ? [ox, oy] : null;
  };
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i + 1; j < pieces.length; j++) {
      const a = pieces[i], b = pieces[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (Math.abs(a.y - b.y) > Math.max(a.h, b.h) * 2) continue;
      const o = ov(a, b);
      if (!o) continue;
      // 겹친 면적이 작은 사각형의 15% 이상일 때만 실제 겹침으로 본다
      const area = o[0] * o[1], minA = Math.min(a.w * a.h, b.w * b.h);
      if (area / minA < 0.15) continue;
      out.pairs.push({ a: a.t, b: b.t, acls: a.cls, bcls: b.cls, sec: a.sec || b.sec,
                       ox: +o[0].toFixed(1), oy: +o[1].toFixed(1), ratio: +(area / minA).toFixed(2),
                       y: Math.round(a.y) });
    }
  }
  // 칸/보드 밖 넘침
  const boxes = [...document.querySelectorAll('.manse-table td, .manse-table th, .manse-preview-board, .manse-result, .card-glass, .v12-card, .sec-card, .fortune-card')];
  for (const p of pieces) {
    const td = p.el.closest('td, th');
    if (td) {
      const r = td.getBoundingClientRect();
      if (p.x < r.left - 1 || p.x + p.w > r.right + 1)
        out.spill.push({ t: p.t, cls: p.cls, where: 'cell', left: +(r.left - p.x).toFixed(1), right: +(p.x + p.w - r.right).toFixed(1) });
    }
  }
  // 글자가 잘려 보이는 곳 (overflow hidden + 넘침)
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (!/hidden|clip/.test(cs.overflowX + cs.overflowY)) continue;
    if (el.scrollWidth > el.clientWidth + 1 && el.textContent.trim().length > 1 && vis(el)) {
      out.clipped.push({ cls: String(el.className), over: el.scrollWidth - el.clientWidth, t: el.textContent.trim().slice(0, 40) });
    }
  }
  out.docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  out.pieces = pieces.length;
  return out;
}
"""

def fill(pg, date, hour, gender):
    pg.evaluate("""(g) => {
        const set = (id, v) => { const e = document.querySelector(id); if (!e) return;
            e.removeAttribute('readonly'); e.value = v;
            e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); };
        set('#saju_val_1', '홍길동');
        set('#saju_val_3', g[0]);
        const unk = document.querySelector('#saju_val_unknown');
        if (unk) { unk.checked = !g[1]; unk.dispatchEvent(new Event('change', {bubbles:true})); }
        if (g[1]) set('#saju_val_hour', g[1]);
        const btns = [...document.querySelectorAll('#genderToggle .gender-btn')];
        btns.forEach(b => { const on = b.dataset.gender === g[2]; b.classList.toggle('active', on); });
    }""", [date, hour, gender])

WIDTHS = [int(x) for x in args.widths.split(',')]
SCALES = [float(x) for x in args.scales.split(',')]
CASE_IDS = args.cases.split(',')

summary = {}
allbad = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for w in WIDTHS:
        for sc in SCALES:
            pg = b.new_page(viewport={'width': w, 'height': 900}, device_scale_factor=2)
            errs = []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            for cid in CASE_IDS:
                pg.goto(BASE, wait_until='networkidle')
                pg.wait_for_timeout(400)
                pg.evaluate("(s) => document.documentElement.style.setProperty('--user-font-scale', String(s))", sc)
                date, hour, gender = CASES[cid]
                fill(pg, date, hour, gender)
                pg.wait_for_timeout(250)
                prev = pg.evaluate(COLLIDE)
                pg.click('#fortuneForm button[type=submit]')
                try:
                    pg.wait_for_selector('.master-reading', timeout=30000)
                except Exception as e:
                    print(w, sc, cid, 'NO RESULT', e)
                pg.wait_for_timeout(1200)
                res = pg.evaluate(COLLIDE)
                key = f'{w}px/{int(sc*100)}%/{cid}'
                bad = len(prev['pairs']) + len(res['pairs'])
                allbad += bad
                summary[key] = {'preview': {k: prev[k] for k in ('pairs', 'spill', 'clipped', 'docOverflow', 'pieces')},
                                'result': {k: res[k] for k in ('pairs', 'spill', 'clipped', 'docOverflow', 'pieces')}}
                print(f'{key}: 글자겹침 preview={len(prev["pairs"])} result={len(res["pairs"])} '
                      f'칸넘침={len(res["spill"])} 잘림={len(res["clipped"])} 가로스크롤={res["docOverflow"]} pieces={res["pieces"]}')
                for m in (('prev', prev), ('res', res)):
                    for pr in m[1]['pairs'][:args.max_report]:
                        print(f'    [{m[0]}] "{pr["a"]}" X "{pr["b"]}" ({pr["acls"]}/{pr["bcls"]}) sec={pr["sec"]} ov={pr["ox"]}x{pr["oy"]} y={pr["y"]}')
                for sp in res['spill'][:6]:
                    print(f'    spill: "{sp["t"]}" {sp["cls"]} right=+{sp["right"]} left=+{sp["left"]}')
                for cl in res['clipped'][:6]:
                    print(f'    clipped: {cl["cls"]} over={cl["over"]} "{cl["t"]}"')
                if args.shot:
                    os.makedirs(args.shot, exist_ok=True)
                    pg.evaluate("() => { const e = document.querySelector('#manseResultSection .manse-table'); if (e) e.scrollIntoView({block:'center'}); }")
                    pg.wait_for_timeout(300)
                    pg.screenshot(path=f'{args.shot}/{w}-{int(sc*100)}-{cid}-manse.png')
                    pg.evaluate("() => { const e = document.querySelector('.master-reading'); if (e) e.scrollIntoView({block:'center'}); }")
                    pg.wait_for_timeout(300)
                    pg.screenshot(path=f'{args.shot}/{w}-{int(sc*100)}-{cid}-reading.png')
                pg.evaluate("() => window.scrollTo(0,0)")
            if errs:
                print('  console errors:', errs[:3])
            pg.close()
    if args.url:
        pass
    b.close()

json.dump(summary, open(args.json, 'w'), ensure_ascii=False, indent=1)
print(f'\n총 글자겹침 {allbad}건 · 결과 {args.json}')
sys.exit(0 if allbad == 0 else 1)
