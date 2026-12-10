#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""명리안 대비(contrast) 감사 스크립트 (프로덕션 코드 아님)
   - 360x800: 입력폼 / 만세력 미리보기 / 결과(3줄 총평·통변·사주표·v12 카드·대운·세운·일진·월운)
     / 대운 상세 시트 / 설정 모달(잠금·본문) / 궁합 모드
   - 보이는 모든 텍스트 요소의 실제 전경색 vs 유효 배경색 WCAG 대비를 계산한다.
   사용법: python3 _audit-contrast.py [--shots]
"""
import os, sys, json, threading, functools, collections
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/toolchain/libs/usr/lib/x86_64-linux-gnu')
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))

JS = r"""
() => {
  function rgbOf(s) {
    const m = s && s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s\/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: (p.length > 3 ? p[3] : 1) };
  }
  function allColors(s) {
    if (!s || s === 'none') return [];
    const out = []; const re = /rgba?\([^)]+\)/g; let m;
    while ((m = re.exec(s))) { const c = rgbOf(m[0]); if (c) out.push(c); }
    return out;
  }
  function opacityChain(el) {
    let o = 1, n = el;
    while (n && n.nodeType === 1) { o *= parseFloat(getComputedStyle(n).opacity || 1); n = n.parentElement; }
    return o;
  }
  function bgStack(el) {
    const stack = []; let n = el;
    while (n && n.nodeType === 1) {
      const cs = getComputedStyle(n);
      const col = rgbOf(cs.backgroundColor);
      const img = allColors(cs.backgroundImage);
      if ((col && col.a > 0.001) || img.length) stack.unshift({ color: col, image: img });
      n = n.parentElement;
    }
    return stack;
  }
  const out = []; const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  let node;
  while ((node = walker.nextNode())) {
    const t = node.nodeValue;
    if (!t || !t.trim()) continue;
    const el = node.parentElement;
    if (!el || el.closest('script,style,noscript,option')) continue;
    if (seen.has(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    if (!el.offsetParent && cs.position !== 'fixed') continue;
    const col = rgbOf(cs.color);
    if (!col || col.a < 0.02) continue;
    const fill = cs.webkitTextFillColor;
    if (fill && fill.indexOf('rgba(0, 0, 0, 0)') === 0) continue;
    seen.add(el);
    const sel = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
      (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '');
    out.push({ sel, text: t.trim().slice(0, 40), color: col, opacity: opacityChain(el),
      fontSize: parseFloat(cs.fontSize), fontWeight: parseInt(cs.fontWeight) || 400,
      chip: !!el.closest('.manse-char'), stack: bgStack(el) });
  }
  return out;
}
"""


def lum(c):
    def f(x):
        x = x / 255.0
        return x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])


def over(fg, bg, a):
    return (fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a))


def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def candidates(stack):
    cands = [(255.0, 255.0, 255.0)]
    for layer in stack:
        nxt = []
        for bg in cands:
            if layer.get('image'):
                for c in layer['image']:
                    nxt.append(over((c['r'], c['g'], c['b']), bg, min(1.0, c['a'])))
            c = layer.get('color')
            if c and c['a'] > 0.001:
                nxt.append(over((c['r'], c['g'], c['b']), bg, min(1.0, c['a'])))
            elif not layer.get('image'):
                nxt.append(bg)
        if not nxt:
            continue
        uniq = []
        for x in nxt:
            if not any(abs(x[0] - y[0]) < 2 and abs(x[1] - y[1]) < 2 and abs(x[2] - y[2]) < 2 for y in uniq):
                uniq.append(x)
        cands = uniq[:8]
    return cands


def analyze(items):
    rows = []
    for it in items:
        c = it['color']
        alpha = c['a'] * it['opacity']
        worst = 99.0
        for bg in candidates(it['stack']):
            worst = min(worst, ratio(over((c['r'], c['g'], c['b']), bg, alpha), bg))
        rows.append({'sel': it['sel'], 'text': it['text'], 'ratio': round(worst, 2),
                     'size': it['fontSize'], 'weight': it['fontWeight'], 'chip': bool(it.get('chip')),
                     'color': 'rgb(%d,%d,%d)/%.2f' % (c['r'], c['g'], c['b'], alpha)})
    return rows


def main():
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SimpleHTTPRequestHandler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]
    shots = '--shots' in sys.argv
    if '--live' in sys.argv:
        url = 'https://mega808-del.github.io/saju/index.html?v=12.5.0'
    allrows, stats = [], {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 360, 'height': 800}, device_scale_factor=2)
        errs = []
        pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.goto(url)
        pg.wait_for_timeout(900)

        def snap(tag, shot=None):
            rows = [r for r in analyze(pg.evaluate(JS)) if r['text']]
            # ★ v12.4: 오행 한자 칩은 색을 입힌 '칩'(그래픽 요소)이라 본문 4.5:1 기준이 아니라
            #   3:1(WCAG 1.4.11 비텍스트 대비) 기준으로 따로 센다. 글씨에는 사방 외곽선이 있어 획이 살아 있다.
            chips = [r for r in rows if r['chip']]
            body = [r for r in rows if not r['chip']]
            bad = sorted([r for r in body if r['ratio'] < 4.5], key=lambda r: r['ratio'])
            badchip = sorted([r for r in chips if r['ratio'] < 3], key=lambda r: r['ratio'])
            mid = [r for r in body if 4.5 <= r['ratio'] < 7]
            allrows.append((tag, rows, bad + badchip))
            stats[tag] = (len(rows), len(bad) + len(badchip), len(mid),
                          round(min([r['ratio'] for r in body] or [99]), 2),
                          len(chips), round(min([r['ratio'] for r in chips] or [99]), 2))
            print('== %-16s 요소 %4d · 본문4.5미만 %2d · 4.5~7 %3d · 본문최저 %.2f · 오행칩 %3d개 최저 %.2f'
                  % (tag, len(rows), len(bad) + len(badchip), len(mid), stats[tag][3], len(chips), stats[tag][5]))
            if shot:
                pg.screenshot(path=shot, full_page=False)

        if shots:
            snap('form', os.path.join(ROOT, '..', 'downloads', 'saju-v123-form-360.png'))
        else:
            snap('form')

        pg.eval_on_selector('#saju_val_1', "e => { e.removeAttribute('readonly'); e.value='테스트'; e.dispatchEvent(new Event('input', {bubbles:true})); }")
        pg.click('#saju_val_3'); pg.fill('#saju_val_3', '1990-06-15')
        pg.click('#saju_val_hour'); pg.fill('#saju_val_hour', '09:30')
        pg.wait_for_timeout(900)
        if shots:
            pg.eval_on_selector('#mansePreview', "e => e.scrollIntoView({block:'center'})")
            pg.wait_for_timeout(300)
            snap('form+manse', os.path.join(ROOT, '..', 'downloads', 'saju-v123-manse-360.png'))
        else:
            snap('form+manse')

        pg.click('#fortuneForm button[type=submit]')
        pg.wait_for_timeout(1800)
        if shots:
            pg.eval_on_selector('.master-glance', "e => e.scrollIntoView({block:'start'})")
            pg.wait_for_timeout(300)
            snap('result', os.path.join(ROOT, '..', 'downloads', 'saju-v123-reading-360.png'))
        else:
            snap('result')

        try:
            pg.eval_on_selector_all('.daewoon-card, [data-dw]', "els => { if (els[0]) els[0].click(); }")
            pg.wait_for_timeout(700)
            snap('daewoon-sheet')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
        except Exception as e:
            print('sheet skip', e)

        try:
            pg.eval_on_selector('##iljinSection', "e => e.scrollIntoView()")
        except Exception:
            pass
        snap('iljin')

        try:
            pg.eval_on_selector('#btnSettingsResult, #btnSettings', "e => e.click()")
            pg.wait_for_timeout(500)
            snap('settings-lock')
            pg.fill('#settingsPinInput', '0101')
            pg.eval_on_selector('#settingsUnlockBtn', "e => e.click()")
            pg.wait_for_timeout(700)
            snap('settings-panel')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        except Exception as e:
            print('settings skip', e)

        # 궁합 모드
        try:
            pg.eval_on_selector('#btnBack', "e => e.click()")
            pg.wait_for_timeout(500)
            pg.eval_on_selector_all('#compatModeToggle .toggle-btn', "els => els[1].click()")
            pg.wait_for_timeout(400)
            pg.eval_on_selector('#saju_val_5', "e => { e.removeAttribute('readonly'); e.value='상대'; e.dispatchEvent(new Event('input', {bubbles:true})); }")
            pg.eval_on_selector('#saju_val_6', "e => { e.removeAttribute('readonly'); e.value='1992-03-10'; e.dispatchEvent(new Event('input', {bubbles:true})); }")
            pg.click('#fortuneForm button[type=submit]')
            pg.wait_for_timeout(1800)
            snap('compat')
        except Exception as e:
            print('compat skip', e)

        ow = pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        print('== 가로 넘침:', ow)
        print('== 콘솔 오류:', errs[:5], len(errs))
        b.close()

    print()
    for tag, rows, bad in allrows:
        if not bad:
            continue
        print('---- %s : 4.5 미만 %d ----' % (tag, len(bad)))
        c = collections.Counter((r['sel'], r['ratio'], r['color'], r['size']) for r in bad)
        for (sel, ratio, color, size), n in c.most_common(40):
            print('  x%-3d %5.2f  %-46s %-24s %s %s' % (n, ratio, sel[:46], repr(c and ''), color, size))
    with open(os.path.join(ROOT, '_audit.json'), 'w', encoding='utf-8') as f:
        json.dump([{tag: rows} for tag, rows, bad in allrows], f, ensure_ascii=False, indent=1)
    print('\n요약(대상수, 4.5미만, 4.5~7, 본문최저, 칩수, 칩최저):', {k: v for k, v in stats.items()})


if __name__ == '__main__':
    main()
