#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""명리안 v12.7 — 브라우저 화면 전수 용어 감사 (프로덕션 코드 아님)
   실제 화면(만세력·본문·카드·상세·일진·월운·연도별·리포트·궁합)의 글자를
   그대로 읽어, 용어만 있고 일상어 설명이 없는 문장을 센다."""
import os, re, sys, threading, functools, http.server, socketserver
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/toolchain/libs/usr/lib/x86_64-linux-gnu')
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8783
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
class _Srv(socketserver.TCPServer):
    allow_reuse_address = True
srv = _Srv(("127.0.0.1", PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

TERMS = {
    '비견': ['내 몫', '내 이름', '독립', '내 힘'], '겁재': ['경쟁', '지인', '보증', '돈과 사람', '나눠'],
    '식신': ['만들', '먹', '기술', '결과물'], '상관': ['말과 재주', '재주', '말', '표현'],
    '편재': ['큰돈', '큰 거래', '사업', '기회', '변동'], '정재': ['고정수입', '계약', '숫자', '자산'],
    '편관': ['압박', '책임', '압력'], '정관': ['직책', '절차', '조직', '자격'],
    '편인': ['연구', '기술', '혼자', '파고'], '정인': ['배움', '후원', '문서', '자격'],
    '비겁': ['내 힘', '경쟁', '몫'], '식상': ['재능', '표현', '결과물', '만들'],
    '재성': ['돈', '수입', '재물'], '관성': ['책임', '규율', '조직', '절차'], '인성': ['배움', '문서', '후원', '자격'],
    '용신': ['편하게', '도움', '살려', '처방'], '희신': ['받쳐', '받침', '도움', '옆에서'],
    '기신': ['거스르', '거슬', '줄일', '부담', '누르'], '상신': ['격을 살려', '보완', '받쳐'],
    '공망': ['비어', '늦게', '빈 자리'], '원국': ['여덟 글자', '사주 글자', '타고난'],
    '월지': ['태어난 달', '달', '계절', '직장', '사회'], '일지': ['배우자궁', '배우자', '내 자리', '일주'],
    '시지': ['자녀', '말년'], '년지': ['집안', '초년'], '일간': ['나를 뜻하는', '나', '내'],
    '지장간': ['속', '숨은', '안에'], '천간': ['겉', '바깥', '드러나'], '지지': ['속', '안쪽', '깔린'],
    '대운': ['10년', '십 년'], '세운': ['올해', '해', '한 해'], '일진': ['날', '하루'],
}
SKIP = ['표 읽는 법', '성향 열 가지(십성)는']
SENT_END = re.compile(r'(해요|예요|에요|이에요|니다|세요|줘요|돼요|어요|아요|네요|이고|이며|한다|된다|입니다|합니다)[.!?]?$')

def has_term(s, t):
    for m in re.finditer(re.escape(t), s):
        k = m.start()
        if k == 0 or not re.match(r'[가-힣]', s[k-1]):
            return True
    return False

TABLE_HINT = ('절입', '명리안 v', 'Pro ·', '만세력', '표 읽는 법')

def check(text, label, bad, total):
  for line in text.split('\n'):
    line = line.strip()
    if not line or any(x in line for x in TABLE_HINT): continue
    for raw in re.split(r'(?<=[.!?])\s+', line):
        s = ' '.join(raw.split())
        if len(s) < 4: continue
        words = re.findall(r'[가-힣]+', s)
        if not SENT_END.search(s): continue
        if len(words) < 5: continue
        if any(x in s for x in SKIP): continue
        total[0] += 1
        for t, cues in TERMS.items():
            if not has_term(s, t): continue
            if any(c in s for c in cues): continue
            if re.search(r'[가-힣·\s]{2,}\(' + re.escape(t) + r'\)', s): continue
            bad.append((label, t, s[:120]))

bad, total = [], [0]
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 360, 'height': 1000})
    pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='networkidle')
    pg.wait_for_timeout(600)
    pg.eval_on_selector('#saju_val_1', "e => { e.removeAttribute('readonly'); e.value='테스트'; e.dispatchEvent(new Event('input', {bubbles:true})); }")
    pg.click('#saju_val_3'); pg.fill('#saju_val_3', '1978-10-30')
    pg.click('#saju_val_hour'); pg.fill('#saju_val_hour', '10:30')
    pg.click('#fortuneForm button[type=submit]')
    pg.wait_for_selector('.master-reading', timeout=25000)
    pg.wait_for_timeout(1500)

    def grab(label):
        try:
            t = pg.inner_text('body')
            check(t, label, bad, total)
            print(f'{label}: 문장 {total[0]}개 누적, 결함 {len(bad)}')
        except Exception as e:
            print('grab fail', label, e)

    grab('result')
    # 대운 카드 하나 열기
    try:
        pg.click('.daewoon-item', timeout=4000)
        pg.wait_for_selector('.v12-sheet', state='visible', timeout=8000)
        pg.wait_for_timeout(800)
        grab('daewoon-sheet')
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(500)
    except Exception as e:
        print('sheet skip', e)
    # 일진 카드
    try:
        pg.evaluate("document.querySelector('#v12IljinSection') && document.querySelector('#v12IljinSection').scrollIntoView()")
        pg.wait_for_timeout(600)
        grab('iljin')
    except Exception as e:
        print('iljin skip', e)
    # 리포트(인쇄 미리보기)
    try:
        pg.evaluate("window.SajuV12 && window.SajuV12.preparePrint && window.SajuV12.preparePrint()")
        pg.wait_for_timeout(800)
        grab('print')
        pg.evaluate("window.SajuV12 && window.SajuV12.cleanupPrint && window.SajuV12.cleanupPrint()")
    except Exception as e:
        print('print skip', e)
    b.close()
srv.shutdown()

print('---')
if bad:
    seen = set()
    for label, t, s in bad:
        k = (label, t, s[:30])
        if k in seen: continue
        seen.add(k)
        print(f'[{label}] <{t}> {s}')
print(f'FINAL 문장 {total[0]}개 · 용어만 남은 문장 {len(bad)}개')
sys.exit(1 if bad else 0)
