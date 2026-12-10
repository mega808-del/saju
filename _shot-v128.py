#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""명리안 v12.8 라이브 확인 + 스크린샷 (프로덕션 코드 아님)"""
import os, re, sys, time, urllib.request
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/toolchain/libs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

BASE = 'https://mega808-del.github.io/saju/'
OUT = '/workspace/downloads/saju-v128-reading-360.png'

def get(u):
    return urllib.request.urlopen(u, timeout=30).read().decode('utf-8', 'replace')

idx = sw = ''
for i in range(40):
    try:
        idx = get(BASE + '?cb=v128-' + str(int(time.time())))
        sw = get(BASE + 'sw.js?cb=v128-' + str(int(time.time())))
    except Exception as e:
        print('fetch retry', e)
    if 'v12.8 Pro' in idx and '?v=12.8.0' in idx and 'saju-pwa-20261211-v23' in sw:
        break
    time.sleep(10)
print('title v12.8:', 'v12.8 Pro' in idx, '| asset 12.8.0:', '?v=12.8.0' in idx, '| cache v23:', 'saju-pwa-20261211-v23' in sw)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 360, 'height': 1000}, device_scale_factor=2)
    errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE + '?cb=v128-live', wait_until='networkidle')
    pg.wait_for_timeout(800)
    print('badge:', pg.inner_text('.footer-version')[:60])
    pg.eval_on_selector('#saju_val_1', "e => { e.removeAttribute('readonly'); e.value='테스트'; e.dispatchEvent(new Event('input', {bubbles:true})); }")
    pg.click('#saju_val_3'); pg.fill('#saju_val_3', '1971-06-18')
    pg.click('#saju_val_hour'); pg.fill('#saju_val_hour', '10:30')
    pg.click('#fortuneForm button[type=submit]')
    pg.wait_for_selector('.master-reading', timeout=30000)
    pg.wait_for_timeout(1500)
    found = pg.evaluate("""() => {
        const body = document.body.innerText;
        const ps = [...document.querySelectorAll('.master-reading p, .master-reading li')];
        const goal = ['밥벌이를 여는 힘', '수입원은 여러 갈래', '판을 짜는 안목'];
        let t = null, key = null;
        for (const k of goal) { t = ps.find(p => p.textContent.includes(k)); if (t) { key = k; break; } }
        // '길' 낱말이 남아 있는지 (허용: 길(吉)·길흉·길신·길방·길살·반길반흉·길다·길이·남길·옮길·생길)
        const bad = [];
        const re = /(^|[^가-힣])(길|길을|길은|길이|길로|길에|길부터|길이다|길이에요)(?=[^가-힣]|$)/g;
        let m;
        while ((m = re.exec(body)) !== null) {
            const a = m.index, pre = body.slice(Math.max(0, a - 6), a + m[0].length + 8).replace(/\\s+/g, ' ');
            if (!/길\\(吉\\)|길흉|길신|길방|길살|반길|관계의 길이|사이의 길이|홍길동/.test(pre)) bad.push(pre);
        }
        if (!t) return { key: null, bad: bad.slice(0, 4) };
        t.scrollIntoView({ block: 'center' });
        const r = t.getBoundingClientRect();
        return { key, y: window.scrollY + r.top, h: r.height, text: t.textContent.slice(0, 160), bad: bad.slice(0, 4) };
    }""")
    print('found:', found)
    print('horizontal overflow:', pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"))
    print('console errors:', errs[:3])
    pg.wait_for_timeout(600)
    pg.screenshot(path=OUT, full_page=False)
    print('saved', OUT, os.path.getsize(OUT))
    b.close()
