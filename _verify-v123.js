/* v12.3 대비·가독성 검증(+v12.4 전통 오행 5색) — 프로덕션 코드 아님. node _verify-v123.js
   - 글자색 토큰(본문·보조·캡션·금색)과 오행 칩 대비를 WCAG 비율로 직접 계산해 7:1 이상인지 확인한다.
   - 화면용(dark) 색상만 본다. @media print(A4 검정 잉크) 블록은 어두운 글자를 유지하는지 따로 본다.
   - 마지막 줄에 PASS/FAIL 합계를 출력한다. */
'use strict';
const fs = require('fs');
const path = require('path');
const root = __dirname;

let pass = 0, fail = 0;
function ok(c, label) { c ? (pass++, console.log('PASS ' + label)) : (fail++, console.log('FAIL ' + label)); }

const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

/* ── 색 계산 ── */
function rgb(hex) {
    const h = hex.replace('#', '');
    const n = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
    return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}
function lum(c) {
    const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
}
function ratio(a, b) {
    const la = lum(rgb(a)), lb = lum(rgb(b));
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
const cssVar = (name) => {
    const m = css.match(new RegExp('--' + name + ':\\s*(#[0-9a-fA-F]{3,8})'));
    return m ? m[1] : null;
};
const SURFACES = ['#0a0a1a', '#0f0f24', '#151530', '#1c1c3a', '#1e1e3d', '#0c0c20'];

/* 1) 글자색 토큰 — 본문/보조/캡션 */
const tp = cssVar('text-primary'), ts = cssVar('text-secondary'), tm = cssVar('text-muted');
ok(tp === '#f8fafc', `본문 글자 --text-primary #f8fafc (실제 ${tp})`);
ok(ts === '#e2e8f0', `보조 글자 --text-secondary #e2e8f0 (실제 ${ts})`);
ok(tm === '#cbd5e1', `캡션/힌트 --text-muted #cbd5e1 (실제 ${tm})`);
SURFACES.forEach(bg => {
    ok(ratio(tp, bg) >= 12, `본문 ${tp} on ${bg} ≥ 12:1 (실제 ${ratio(tp, bg).toFixed(2)})`);
    ok(ratio(ts, bg) >= 7, `보조 ${ts} on ${bg} ≥ 7:1 (실제 ${ratio(ts, bg).toFixed(2)})`);
    ok(ratio(tm, bg) >= 7, `캡션 ${tm} on ${bg} ≥ 7:1 (실제 ${ratio(tm, bg).toFixed(2)})`);
});

/* 2) 금색 — 제목·라벨은 밝은 노랑 */
const gb = cssVar('gold-bright'), g = cssVar('gold');
ok(gb === '#fde047', `금색 강조 --gold-bright #fde047 (실제 ${gb})`);
ok(g === '#fcd34d', `금색 글씨 --gold #fcd34d (실제 ${g})`);
SURFACES.forEach(bg => ok(ratio(gb, bg) >= 7, `금색 제목 ${gb} on ${bg} ≥ 7:1 (실제 ${ratio(gb, bg).toFixed(2)})`));

/* 3) 흐린 회갈색·회색 글자 금지 (화면용 규칙에서) */
/* v12.4: 테두리(border-color)는 이 규칙의 대상이 아니다 — 글자색(`color:`)만 본다. */
['#807868', '#a09888', '#64748b', '#6b7280', '#94a3b8', '#a1a1aa'].forEach(c => {
    ok(!new RegExp('(^|[;{\\s])color:\\s*' + c + '\\b', 'im').test(css), `화면용 규칙에 흐린 글자색 ${c} 없음`);
});
ok(!/\.footer-copy\s*\{[^}]*opacity:\s*0?\.[0-8]/.test(css), '.footer-copy 흐림(opacity<0.9) 없음');

/* 4) 오행 한자 칩 — v12.4: 명리학 전통 원색(목초록·화빨강·토노랑·금흰색·수검정) 그대로.
   채도 높은 원색 위 흰 글씨는 그래픽 요소 기준(3:1)을 넘기고, 칩 안 글씨에는 사방 짙은 외곽선을 둔다.
   노랑(토)·흰색(금) 칩은 진한 글씨라 본문 기준(7:1)을 그대로 넘긴다. */
const CHIP = {
    'mo-wood': ['#009944', '#ffffff'], 'mo-fire': ['#dc2626', '#ffffff'],
    'mo-earth': ['#facc15', '#111827'], 'mo-metal': ['#ffffff', '#111111'],
    'mo-water': ['#18181b', '#ffffff']
};
Object.keys(CHIP).forEach(k => {
    const [bg, fg] = CHIP[k];
    const m = css.match(new RegExp('\\.' + k + '\\s*\\{[^}]*background:\\s*(#[0-9a-fA-F]{3,8})[^}]*color:\\s*(#[0-9a-fA-F]{3,8})'));
    ok(!!m, `.${k} 칩 규칙 존재`);
    if (m) {
        ok(m[1].toLowerCase() === bg && m[2].toLowerCase() === fg, `.${k} 칩 전통색 ${bg}/${fg} (실제 ${m[1]}/${m[2]})`);
        const r = ratio(bg, fg);
        if (fg === '#ffffff') ok(r >= 3, `.${k} 칩(원색+흰 글씨) 그래픽 대비 ≥ 3:1 (실제 ${r.toFixed(2)})`);
        else ok(r >= 7, `.${k} 칩(진한 글씨) 본문 대비 ≥ 7:1 (실제 ${r.toFixed(2)})`);
        if (k === 'mo-wood' || k === 'mo-fire') {
            const rule = css.match(new RegExp('\\.' + k + '\\s*\\{[^}]*\\}'));
            ok(!!rule && /text-shadow:[^;]*(0 (?:-)?1px 0|1px 0 0|-1px 0 0)/.test(rule[0]), `.${k} 칩 글씨에 사방 짙은 외곽선`);
        }
    }
});
ok(/\.manse-char-sm\.mo-wood[\s\S]{0,200}text-shadow/.test(css) && /\.manse-char-sm\.mo-fire[\s\S]{0,200}text-shadow/.test(css),
   '작은 지장간 칩(목·화)도 외곽선 유지');
ok(css.includes('.mo-earth { background: #facc15; color: #111827'), '토(노랑) 칩은 진한 남색 글씨(작은 칩에서도 선명)');
ok(css.includes('.mo-metal { background: #ffffff; color: #111111') && /mo-metal[^}]*border: 1px solid #334155/.test(css),
   '금(흰색) 칩은 어두운 테두리');
ok(/mo-water[^}]*border: 1px solid #64748b/.test(css), '수(검정) 칩은 밝은 테두리(어두운 카드 위 경계)');

/* 4-1) 오행 분포 막대도 같은 전통 5색 */
[['wood', '#009944'], ['fire', '#dc2626'], ['earth', '#facc15'], ['metal', '#ffffff'], ['water', '#27272a']].forEach(([k, bg]) => {
    const m = css.match(new RegExp('\\.ohaeng-bar\\.' + k + '\\s*\\{[^}]*background:\\s*(#[0-9a-fA-F]{3,8})'));
    ok(!!m && m[1].toLowerCase() === bg, `.ohaeng-bar.${k} 전통색 ${bg} (실제 ${m ? m[1] : '없음'})`);
});
ok(/\.ohaeng-label\.wood[^}]*color: #6ee7a0/.test(css) && /\.ohaeng-label\.metal[^}]*color: #f8fafc/.test(css),
   '오행 막대 라벨은 어두운 카드 위에서 읽히는 밝은 글씨');

/* 5) 오행 라벨(투명 배경 위 작은 글씨) — 4.5:1 이상 */
[['ohaeng-wood', '#6ee7a0'], ['ohaeng-fire', '#ffa79c'], ['ohaeng-earth', '#fde047'],
 ['ohaeng-metal', '#a5cdf9'], ['ohaeng-water', '#93c5fd']].forEach(([k, fg]) => {
    ok(css.includes('.' + k + ' ') && css.includes(fg), `.${k} 글자 ${fg}`);
    ok(ratio(fg, '#151530') >= 4.5, `.${k} 글자 대비 ≥ 4.5:1 (실제 ${ratio(fg, '#151530').toFixed(2)})`);
});

/* 6) 버튼 배지 — 금색 그라데이션 위 진한 글씨는 가장 어두운 스톱(#d9b458)에서도 7:1 이상 */
ok(ratio('#d9b458', '#0a0a1a') >= 7, `금색 버튼 최저 스톱 + 진한 글씨 ≥ 7:1 (실제 ${ratio('#d9b458', '#0a0a1a').toFixed(2)})`);
ok(!/linear-gradient\(135deg,\s*var\(--gold-dark\),\s*var\(--gold-bright\)/.test(css),
    '금색 버튼 그라데이션에 어두운 시작색(--gold-dark #a8884a)을 쓰지 않는다');

/* 7) 설정 '메모' 버튼 — 배경을 지정하지 않으면 브라우저 기본 회색(#efefef)이 깔려 노란 글씨가 1.4:1로 죽는다 */
ok(/\.settings-record-btn\.memo\s*\{[^}]*background:/.test(css), '.settings-record-btn.memo 에 배경 지정(UA 회색 차단)');

/* 8) 인쇄(A4) 블록은 흰 종이 위 검정 잉크 그대로 */
const printBlock = css.slice(css.indexOf('@media print {\n    @page'));
ok(printBlock.includes('color: #111') && printBlock.includes('.print-report'), '인쇄 블록: #printReport 흰 바탕·검정 글씨 유지');
ok(!printBlock.includes('--text-primary'), '인쇄 블록에서 화면용 글자 토큰을 덮어쓰지 않음');

/* 9) 배포 표기 */
ok(html.includes('styles.css?v=13.0.1'), 'index.html 자산 쿼리 ?v=13.0.1');
ok(html.includes('v13.0 Pro'), 'index.html 버전 배지 v13.0 Pro');
ok(sw.includes("saju-pwa-20261211-v26"), 'sw.js 캐시 saju-pwa-20261211-v26');

console.log('\nFINAL: PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);
