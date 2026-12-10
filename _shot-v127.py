#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""명리안 v12.7 라이브 확인 + 스크린샷 (프로덕션 코드 아님)"""
import os, sys, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/toolchain/libs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

BASE = 'https://mega808-del.github.io/saju/'
OUT = '/workspace/downloads/saju-v127-reading-360.png'
idx = urllib.request.urlopen(BASE + '?cb=12.7').read().decode('utf-8')
sw = urllib.request.urlopen(BASE + 'sw.js?cb=12.7').read().decode('utf-8')
print('title v12.7:', 'v12.7 Pro' in idx, '| asset 12.7.0:', '?v=12.7.0' in idx, '| cache v22:', 'saju-pwa-20261211-v22' in sw)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 360, 'height': 1000}, device_scale_factor=2)
    pg.goto(BASE + '?cb=12.7', wait_until='networkidle')
    pg.wait_for_timeout(800)
    print('badge:', pg.inner_text('.footer-version')[:40])
    pg.eval_on_selector('#saju_val_1', "e => { e.removeAttribute('readonly'); e.value='테스트'; e.dispatchEvent(new Event('input', {bubbles:true})); }")
    pg.click('#saju_val_3'); pg.fill('#saju_val_3', '1978-10-30')
    pg.click('#saju_val_hour'); pg.fill('#saju_val_hour', '10:30')
    pg.click('#fortuneForm button[type=submit]')
    pg.wait_for_selector('.master-reading', timeout=30000)
    pg.wait_for_timeout(1500)
    # 지적된 문형(겉/속 비교)이 있는 문단을 화면에 올린다
    ok = pg.evaluate("""() => {
        const ps = [...document.querySelectorAll('.master-reading p')];
        const t = ps.find(p => p.textContent.includes('겉으로 보이는 모습은'));
        if (!t) return null;
        t.scrollIntoView({block:'center'});
        const r = t.getBoundingClientRect();
        return {y: window.scrollY + r.top, h: r.height, text: t.textContent.slice(0,120)};
    }""")
    print('found:', ok)
    pg.wait_for_timeout(500)
    pg.screenshot(path=OUT, full_page=False)
    print('saved', OUT, os.path.getsize(OUT))
    b.close()
