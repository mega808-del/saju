#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v12.0 브라우저 검증 (프로덕션 코드 아님)
   - 360x800 모바일 + 데스크톱 + 인쇄(print media)
   - 3중 교차 · 용신 입체 · 공망/신살 · 격국 성패 · 일진 · 상세 시트 · 메모 · 복사 · 리포트
   사용법: LD_LIBRARY_PATH=<py libs> python3 _verify-v12-browser.py
   결과는 마지막 줄에 JSON 한 줄로 출력한다.
"""
import os, sys, json, threading, functools, tempfile
os.environ.setdefault('LD_LIBRARY_PATH', '/workspace/toolchain/libs/usr/lib/x86_64-linux-gnu')
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
PASS = []
FAIL = []
def ok(cond, label):
    (PASS if cond else FAIL).append(label)

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

def serve():
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, 'http://127.0.0.1:%d/index.html' % srv.server_address[1]

def fill_result(pg):
    # 이름 칸은 readonly + 한글 IME라 키보드 입력이 자모를 흘릴 수 있다 — 값 주입으로 고정한다.
    pg.eval_on_selector('#saju_val_1', "e => { e.removeAttribute('readonly'); e.value='테스트'; e.dispatchEvent(new Event('input', {bubbles:true})); }")
    pg.click('#saju_val_3'); pg.fill('#saju_val_3', '1990-06-15')
    pg.click('#saju_val_hour'); pg.fill('#saju_val_hour', '09:30')
    pg.click('#fortuneForm button[type=submit]')
    pg.wait_for_timeout(1600)

def texts(pg, sel):
    return pg.eval_on_selector(sel, 'e => e.innerText') if pg.query_selector(sel) else ''

def main():
    srv, url = serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        # ── 모바일 360x800 ──
        pg = b.new_page(viewport={'width': 360, 'height': 800}, device_scale_factor=2)
        errs = []
        pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.goto(url)
        pg.wait_for_timeout(700)
        fill_result(pg)
        pg.wait_for_timeout(2600)   # 토스트가 사라진 뒤 상단 화면을 담는다
        pg.screenshot(path='/workspace/downloads/saju-v12-360.png', full_page=False)

        ok(not errs, '모바일: 콘솔·페이지 오류 0 (%s)' % (errs[:3],))
        ok(pg.eval_on_selector('#resultSection', 'e => getComputedStyle(e).display') != 'none', '결과 화면 표시')

        cross = texts(pg, '#v12CrossSection')
        ok('3중 교차' in cross and '겉으로 드러나는 글자(천간)가 만나는 자리' in cross and '속에 깔린 글자(지지)가 얽히는 자리' in cross, '3중 교차 카드 구성')
        ok(pg.eval_on_selector_all('#v12CrossSection .v12-year-chip', 'a => a.length') >= 5, '대운 안 연도 칩 5개 이상')
        ok('용신' in cross or '기신' in cross or '희신' in cross, '3중 교차에 용신/기신 판정')

        ys = texts(pg, '#v12YongshinSection')
        ok(('억부용신' in ys or '종격용신' in ys) and '조후용신' in ys and '통관용신' in ys and '희신' in ys and '기신' in ys, '용신 입체 5항목')
        ok('우선' in ys, '용신 우선순위 판정')
        ok('습니다' not in ys and '합니다' not in ys, '용신 카드 해요체')

        sal = texts(pg, '#v12SinsalSection')
        ok('비어 있는 자리(공망' in sal and '일주(나와 배우자) 기준' in sal and '년주(집안) 기준' in sal, '공망 일주·년주 기준')
        ok('성격과 사건에 드러나는 살(신살)' in sal and ('천을귀인' in sal or '문창귀인' in sal or '백호대살' in sal), '실전 신살 목록')
        ok('12운성과 궁성' in sal and ('초년' in sal and '배우자' in sal), '12운성 × 궁성')
        ok('습니다' not in sal and '합니다' not in sal, '신살 카드 해요체')

        stc = texts(pg, '#v12StructureSection')
        ok('일의 틀(격국)이 서는지' in stc and ('성격' in stc or '파격' in stc), '격국 성패 판정')

        il = texts(pg, '#iljinBody')
        ok('일진' not in il and '12운성' in il and '세운' in il, '일진 카드 구성')
        ok('습니다' not in il and '합니다' not in il, '일진 해요체')

        bad = pg.evaluate("""() => {
            const out=[];
            ['v12CrossSection','v12YongshinSection','v12SinsalSection','v12StructureSection','iljinBody'].forEach(id=>{
                const e=document.getElementById(id); if(!e) return;
                const t=e.innerText; if(/undefined|NaN/.test(t)) out.push(id);
            });
            return out;
        }""")
        ok(not bad, 'v12 카드에 undefined/NaN 없음 (%s)' % bad)

        # 넘침·터치 크기
        ov = pg.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
        ok(ov == 0, '360px 가로 넘침 0 (실제 %s)' % ov)
        small = pg.evaluate("""() => {
            const sels=['#btnMemo','#btnPrintResult','.v12-year-chip','.v12-btn','.v12-date','.v12-date-nav','.v12-sheet-close'];
            const out=[];
            sels.forEach(s=>document.querySelectorAll(s).forEach(e=>{
                const r=e.getBoundingClientRect(); if(r.height>0 && r.height<44) out.push(s+':'+Math.round(r.height));
            }));
            return out;
        }""")
        ok(not small, '새 버튼 터치 높이 44px 이상 (%s)' % small[:5])

        # 일진 날짜 변경·이동
        pg.click('#iljinDate'); pg.fill('#iljinDate', '2027-03-15')
        pg.dispatch_event('#iljinDate', 'change')
        pg.wait_for_timeout(300)
        il2 = texts(pg, '#iljinBody')
        ok('2027.03.15' in il2 and il2 != il, '일진 날짜 선택 반영')
        pg.click('#iljinBody [data-iljin-step="1"]'); pg.wait_for_timeout(250)
        ok('2027.03.16' in texts(pg, '#iljinBody'), '일진 하루 뒤 이동')
        pg.click('#iljinBody [data-iljin-today]'); pg.wait_for_timeout(250)
        today = pg.evaluate("() => { const d=new Date(); const p=n=>String(n).padStart(2,'0'); return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); }")
        ok(pg.input_value('#iljinDate') == today, '오늘로 돌아가기 (%s)' % today)

        # 대운 카드 클릭 → 상세 시트
        pg.click('#daewoonSection .daewoon-item[data-dw="4"]')
        pg.wait_for_timeout(400)
        ok(pg.eval_on_selector('#v12DetailOverlay', 'e => e.classList.contains("show")'), '대운 카드 클릭 → 상세 시트 열림')
        sheet = texts(pg, '#v12DetailBody')
        ok('10년 흐름(대운) × 올해(세운) × 타고난 원국' in sheet and '상담 포인트' in sheet and '핵심 통변' in sheet, '상세 시트 구성')
        ok('습니다' not in sheet and '합니다' not in sheet, '상세 시트 해요체')
        # 연도 칩 전환
        pg.click('#v12DetailBody .v12-year-chip[data-detail-year="2029"]'); pg.wait_for_timeout(300)
        ok('2029년' in texts(pg, '#v12DetailBody'), '상세 시트 연도 전환')
        pg.click('#v12DetailBody [data-close-detail]'); pg.wait_for_timeout(250)
        ok(not pg.eval_on_selector('#v12DetailOverlay', 'e => e.classList.contains("show")'), '상세 시트 닫기')

        # 세운 카드 머리 클릭
        pg.click('#yearlyFortune .fortune-year-card[data-year="2028"] .fortune-year-header')
        pg.wait_for_timeout(350)
        ok('2028년' in texts(pg, '#v12DetailBody'), '세운 카드 클릭 → 그 해 상세')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        ok(not pg.eval_on_selector('#v12DetailOverlay', 'e => e.classList.contains("show")'), 'Escape로 상세 닫기')

        # 3중 교차 연도 칩
        before = texts(pg, '#v12CrossSection')
        pg.click('#v12CrossSection .v12-year-chip:nth-child(2)'); pg.wait_for_timeout(300)
        ok(texts(pg, '#v12CrossSection') != before, '3중 교차 연도 칩 전환')

        # 긴 페이지(4만 px)에서 스크롤 뒤 뷰포트 캡처가 비는 경우가 있어,
        # 화면 상단 캡처는 결과 직후에, 일진 카드는 요소 자체를 360px 폭으로 찍는다.
        il_el = pg.query_selector('#iljinSection')
        il_el.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
        il_el.screenshot(path='/workspace/downloads/saju-v12-iljin-360.png')


        # 상담 메모
        pg.click('#btnMemo'); pg.wait_for_timeout(300)
        ok(pg.eval_on_selector('#v12MemoOverlay', 'e => e.classList.contains("show")'), '메모 시트 열림')
        pg.fill('#v12MemoText', '첫 상담: 이직 고민. 3월 계약 예정.')
        pg.click('#v12MemoSave'); pg.wait_for_timeout(400)
        memo = pg.evaluate("() => JSON.parse(localStorage.getItem('saju_counsel_memos_v1')||'{}')")
        ok(len(memo) == 1 and list(memo.values())[0]['text'].startswith('첫 상담'), '메모 localStorage 저장')
        pg.click('#btnMemo'); pg.wait_for_timeout(300)
        ok(pg.input_value('#v12MemoText').startswith('첫 상담'), '메모 다시 열면 복원')
        pg.click('#v12MemoOverlay [data-close-memo]'); pg.wait_for_timeout(200)

        # 복사 payload
        pg.evaluate("""() => { window.__copied=''; navigator.clipboard.writeText = (t)=>{window.__copied=t; return Promise.resolve();}; }""")
        pg.click('#copyPromptBtn'); pg.wait_for_timeout(300)
        copied = pg.evaluate('window.__copied')
        keys = ['3중교차', '용신입체', '공망', '실전신살', '격국성패제화', '대운세운교차표', '오늘일진']
        ok(all(k in copied for k in keys), '챗GPT 복사 데이터에 v12 항목 포함 (%s)' % [k for k in keys if k not in copied])
        ok('v12버전' in copied, '복사 데이터에 v12 버전')

        # 인쇄 미리보기(print media)
        pg.evaluate("""() => { window.__printed=0; window.print=()=>{window.__printed++;}; }""")
        pg.click('#btnPrintResult'); pg.wait_for_timeout(400)
        ok(pg.evaluate('window.__printed') == 1, '리포트 버튼 → 인쇄 1회 호출')
        pr = texts(pg, '#printReport')
        ok('상담 리포트' in pr and '사주팔자 · 만세력' in pr and '통변 요약' in pr and '상담 메모' in pr and '첫 상담' in pr, 'A4 리포트 내용·메모 포함')
        pg.emulate_media(media='print')
        pg.wait_for_timeout(200)
        vis = pg.evaluate("""() => {
            const r=document.getElementById('printReport');
            return [getComputedStyle(r).display, getComputedStyle(document.querySelector('.pinch-container')).display, getComputedStyle(document.querySelector('.zoom-toolbar')).display];
        }""")
        ok(vis[0] != 'none' and vis[1] == 'none' and vis[2] == 'none', '인쇄 화면: 리포트만 보임 (%s)' % vis)
        pg.pdf(path='/workspace/downloads/saju-v12-report.pdf', format='A4', print_background=True)
        ok(os.path.getsize('/workspace/downloads/saju-v12-report.pdf') > 20000, 'A4 PDF 생성')
        pg.emulate_media(media='screen')

        # 새로고침 후 메모 유지
        pg.reload(); pg.wait_for_timeout(600)
        fill_result(pg)
        pg.click('#btnMemo'); pg.wait_for_timeout(300)
        ok(pg.input_value('#v12MemoText').startswith('첫 상담'), '새로고침 뒤 메모 유지')
        pg.click('#v12MemoOverlay [data-close-memo]')

        # 설정(0101) 저장 목록의 메모 버튼
        pg.click('#btnSettingsResult'); pg.wait_for_timeout(300)
        pg.fill('#settingsPinInput', '0101'); pg.click('#settingsUnlockBtn'); pg.wait_for_timeout(500)
        ok(pg.eval_on_selector_all('#settingsRecordList .settings-record-btn.memo', 'a => a.length') >= 1, '설정 저장 목록에 메모 버튼')
        pg.click('#settingsRecordList .settings-record-btn.memo')
        pg.wait_for_timeout(400)
        ok(pg.eval_on_selector('#v12MemoOverlay', 'e => e.classList.contains("show")'), '설정에서 메모 열기')

        # ── 시간 모름 + 종격 명식 (1975-04-03) ──
        pg2 = b.new_page(viewport={'width': 360, 'height': 800}, device_scale_factor=2)
        errs2 = []
        pg2.on('pageerror', lambda e: errs2.append(str(e)))
        pg2.goto(url); pg2.wait_for_timeout(700)
        pg2.eval_on_selector('#saju_val_1', "e => { e.removeAttribute('readonly'); e.value='무명'; e.dispatchEvent(new Event('input', {bubbles:true})); }")
        pg2.click('#saju_val_3'); pg2.fill('#saju_val_3', '1975-04-03')
        if pg2.query_selector('#saju_val_unknown'):
            pg2.check('#saju_val_unknown')
        pg2.click('#fortuneForm button[type=submit]')
        pg2.wait_for_timeout(1800)
        ok(not errs2, '시간모름: 페이지 오류 0 (%s)' % (errs2[:2],))
        mr = texts(pg2, '#expertReadingSection')
        ok('시지' not in mr and '총 8자' not in mr, '시간모름: 시지·8자 누출 없음')
        ok('undefined' not in mr and 'NaN' not in mr, '시간모름: 통변 무결성')
        ys2 = texts(pg2, '#v12YongshinSection')
        ok('종격용신' in ys2 or '억부용신' in ys2, '시간모름: 용신 카드 표시')
        bad2 = pg2.evaluate("""() => {
            const out=[];
            ['v12CrossSection','v12YongshinSection','v12SinsalSection','v12StructureSection','iljinBody'].forEach(id=>{
                const e=document.getElementById(id); if(!e) return;
                const t=e.innerText; if(/undefined|NaN/.test(t)) out.push(id);
            });
            return out;
        }""")
        ok(not bad2, '시간모름: v12 카드 무결성 (%s)' % bad2)
        ok(pg2.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth') == 0, '시간모름: 360px 가로 넘침 0')
        pg2.evaluate("""() => { window.__printed2=0; window.print=()=>{window.__printed2++;}; }""")
        if pg2.query_selector('#btnPrintResult'):
            pg2.click('#btnPrintResult'); pg2.wait_for_timeout(400)
            pr2 = texts(pg2, '#printReport')
            ok('(시간 모름)' in pr2 and '통변 요약' in pr2, '시간모름: A4 리포트 인쇄')
        pg2.close()

        # ── 데스크톱 ──
        d = b.new_page(viewport={'width': 1280, 'height': 900})
        derrs = []
        d.on('pageerror', lambda e: derrs.append(str(e)))
        d.goto(url); d.wait_for_timeout(600)
        fill_result(d)
        ok(not derrs, '데스크톱: 페이지 오류 0')
        ok(d.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth') == 0, '데스크톱 가로 넘침 0')
        cols = d.eval_on_selector('#v12SinsalSection .v12-grid', 'e => getComputedStyle(e).gridTemplateColumns')
        ok(' ' in cols.strip(), '데스크톱 2단 배치 (%s)' % cols)
        d.screenshot(path='/workspace/downloads/saju-v12-desktop.png', full_page=False)
        b.close()
    srv.shutdown()
    print(json.dumps({'pass': len(PASS), 'fail': len(FAIL), 'failures': FAIL, 'passes': PASS}, ensure_ascii=False))

if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        import traceback; traceback.print_exc()
        print(json.dumps({'pass': len(PASS), 'fail': len(FAIL) + 1, 'failures': FAIL + ['EXCEPTION: ' + str(e)]}, ensure_ascii=False))
        sys.exit(1)
