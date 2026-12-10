#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""명리안 v12.6 상단(총평+인트로+첫 소제목) 스크린샷 — 프로덕션 코드 아님"""
import os, sys, time
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/toolchain/libs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

URL = 'https://mega808-del.github.io/saju/'
OUT = '/workspace/downloads/saju-v126-top-360.png'

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 360, 'height': 900}, device_scale_factor=2)
    pg.goto(URL, wait_until='networkidle')
    pg.wait_for_timeout(800)
    pg.eval_on_selector('#saju_val_1', "e => { e.removeAttribute('readonly'); e.value='테스트'; e.dispatchEvent(new Event('input', {bubbles:true})); }")
    pg.click('#saju_val_3'); pg.fill('#saju_val_3', '1978-10-30')
    pg.click('#saju_val_hour'); pg.fill('#saju_val_hour', '10:30')
    pg.click('#fortuneForm button[type=submit]')
    pg.wait_for_selector('.master-reading', timeout=25000)
    pg.wait_for_timeout(1200)
    el = pg.query_selector('.master-reading')
    box = el.bounding_box()
    # 3줄 총평 + 인트로 + 첫 소제목(타고난 성품)까지
    h4 = pg.query_selector('.master-block h4')
    hb = h4.bounding_box()
    top = max(0, box['y'] - 10)
    height = (hb['y'] + 95) - top
    pg.screenshot(path=OUT, full_page=True, clip={'x': 0, 'y': top, 'width': 360, 'height': min(height, 900)})
    print('saved', OUT, os.path.getsize(OUT))
    b.close()
