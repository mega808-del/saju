#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""명리안 v13.0 라이브 확인 + 두 명식 풀이 스크린샷 (프로덕션 코드 아님)
  python3 _shot-v130.py          # 라이브 https://mega808-del.github.io/saju/
  python3 _shot-v130.py --local  # 로컬 서버
"""
import os, sys, time, threading, functools, http.server, socketserver, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/toolchain/libs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

LOCAL = '--local' in sys.argv
OUT_A = '/workspace/downloads/saju-v130-chartA-360.png'
OUT_B = '/workspace/downloads/saju-v130-chartB-360.png'

if LOCAL:
    ROOT = '/workspace/saju-push'; PORT = 8853
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    class S(socketserver.TCPServer): allow_reuse_address = True
    srv = S(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    BASE = f'http://127.0.0.1:{PORT}/index.html'
else:
    BASE = 'https://mega808-del.github.io/saju/'
    def get(u): return urllib.request.urlopen(u, timeout=30).read().decode('utf-8', 'replace')
    idx = sw = ''
    for i in range(30):
        try:
            idx = get(BASE + '?cb=v130-' + str(int(time.time())))
            sw = get(BASE + 'sw.js?cb=v130-' + str(int(time.time())))
        except Exception as e:
            print('fetch retry', e)
        if 'v13.0 Pro' in idx and '?v=13.0.0' in idx and 'saju-pwa-20261211-v25' in sw:
            break
        time.sleep(10)
    print('title v13.0 Pro:', 'v13.0 Pro' in idx, '| asset 13.0.0:', '?v=13.0.0' in idx,
          '| cache v25:', 'saju-pwa-20261211-v25' in sw)

CHARTS = [
    ('A', '1983-06-12', '15:00', 'female', '남', '여'),
    ('B', '1961-03-07', '04:00', 'male', '남', '남'),
]

def measure(pg):
    return pg.evaluate("""() => {
        const W = document.documentElement.clientWidth;
        const pieces = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = walker.nextNode())) {
            if (!n.nodeValue || !n.nodeValue.trim()) continue;
            const el = n.parentElement; if (!el) continue;
            if (el.closest('.toast,#toast,#zoomToolbar,.zoom-toolbar,script,style')) continue;
            let fx = false;
            for (let q = el; q && q !== document.body; q = q.parentElement) { const pos = getComputedStyle(q).position; if (pos === 'fixed' || pos === 'sticky') { fx = true; break; } }
            if (fx) continue;
            const rg = document.createRange(); rg.selectNodeContents(n);
            for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1) pieces.push({ x: r.left, y: r.top, w: r.width, h: r.height, el });
        }
        let pairs = 0;
        for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) {
            const a = pieces[i], c = pieces[j];
            if (a.el === c.el || a.el.contains(c.el) || c.el.contains(a.el)) continue;
            if (Math.abs(a.y - c.y) > Math.max(a.h, c.h) * 2) continue;
            const ox = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x);
            const oy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
            if (ox > 1.5 && oy > 1.5 && (ox * oy) / Math.min(a.w * a.h, c.w * c.h) >= 0.15) pairs++;
        }
        return { W, pairs, overflow: document.documentElement.scrollWidth - W };
    }""")

with sync_playwright() as p:
    b = p.chromium.launch()
    for key, birth, hour, gender, gLabel, _ in CHARTS:
        pg = b.new_page(viewport={'width': 360, 'height': 1200}, device_scale_factor=2)
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + ('?cb=v130-local' if LOCAL else '?cb=v130-' + key + str(int(time.time()))), wait_until='networkidle')
        pg.wait_for_timeout(700)
        print(key, 'badge:', pg.inner_text('.footer-version')[:60])
        pg.evaluate("""(d) => {
            const set=(id,v)=>{const e=document.querySelector(id);if(!e)return;e.removeAttribute('readonly');e.value=v;
                e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));};
            set('#saju_val_1','예시'); set('#saju_val_3', d.birth); set('#saju_val_hour', d.hour);
            const g = document.querySelector('#genderToggle .gender-btn[data-gender="' + d.gender + '"]');
            if (g) g.click();
        }""", {'birth': birth, 'hour': hour, 'gender': gender})
        pg.wait_for_timeout(400)
        pg.click('#fortuneForm button[type=submit]')
        pg.wait_for_selector('.master-reading', timeout=30000)
        pg.wait_for_timeout(1500)
        pg.evaluate("() => document.querySelectorAll('.toast, #toast').forEach(e => e.remove())")
        pg.wait_for_timeout(300)
        m = measure(pg)
        first = pg.evaluate("""() => { const e = document.querySelector('.master-reading .glance-row p'); return e ? e.innerText.slice(0, 90) : ''; }""")
        print(key, 'measure:', m, '| console errors:', errs[:3])
        print(key, '첫 줄:', first)
        pg.evaluate("""() => { const e = document.querySelector('.master-reading'); if (e) window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 16); }""")
        pg.wait_for_timeout(600)
        out = OUT_A if key == 'A' else OUT_B
        pg.screenshot(path=out, full_page=False)
        print('saved', out, os.path.getsize(out))
        pg.close()
    b.close()
