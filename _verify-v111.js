/* v11.1 검증 — 계산 기준 일치 (대운수 날짜 수 기준·첫 대운 소수점 / 조자시 기본 / 기준 표기 / UI·PWA)
   프로덕션 코드 아님. node _verify-v111.js */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'saju-engine.js'), 'utf8'), ctx, { filename: 'saju-engine.js' });

let pass = 0, fail = 0;
const out = [];
function ok(c, label) { c ? (pass++, out.push('PASS ' + label)) : (fail++, out.push('FAIL ' + label)); }
const calc = (...a) => ctx.calculateSaju(...a);

/* 1) 공개 검증 사례: 1990-06-15 남
      - 다음 절기 소서까지 날짜 수 22일 → 22 ÷ 3 = 7.3 (첫 대운 소수점)
      - 첫 대운 1996년 7세(경오년 1세 기준) · 2대운 17세 2006년 · 3대운 27세 2016년 */
const anchor = calc(1990, 6, 15, 12, 'male', 'solar');
const adw = anchor.daewoon;
ok(adw.diffDays === 22, `검증 사례 날짜 수 22일 (실제 ${adw.diffDays}일)`);
ok(adw.startAgeLabel === '7.3' && adw.startAgeDecimal === 7.3, `검증 사례 첫 대운수 7.3 (실제 ${adw.startAgeLabel})`);
ok(adw.startAge === 7 && adw.startAgeExact === 22 / 3, '검증 사례 2대운 기준 정수 7·소수 7.33');
ok(adw.daewoons[0].startAgeLabel === '7.3' && adw.daewoons[0].startAge === 7 && adw.daewoons[0].startYear === 1996,
    `검증 사례 첫 대운 7.3세·1996년 (실제 ${adw.daewoons[0].startYear}년)`);
ok(adw.daewoons[1].startAgeLabel === '17' && adw.daewoons[1].startYear === 2006,
    `검증 사례 2대운 17세·2006년 (실제 ${adw.daewoons[1].startYear}년)`);
ok(adw.daewoons[2].startAgeLabel === '27' && adw.daewoons[2].startYear === 2016,
    `검증 사례 3대운 27세·2016년 (실제 ${adw.daewoons[2].startYear}년)`);

/* 2) 시각 제외 — 같은 날짜의 이른 시각·늦은 시각은 대운수가 같다 (분 차이는 다르다) */
const early = calc(1975, 8, 20, 6, 'male', 'solar').daewoon;
const late = calc(1975, 8, 20, 20, 'male', 'solar').daewoon;
ok(early.diffDays === late.diffDays && early.startAgeExact === late.startAgeExact && early.startAgeLabel === late.startAgeLabel,
    `같은 날짜는 시각과 무관하게 같은 대운수 (${early.startAgeLabel} / ${late.startAgeLabel} · ${early.diffDays}일)`);
ok(early.diffMinutes !== late.diffMinutes, `참고용 분 차이는 시각에 따라 달라짐 (${early.diffMinutes}분 / ${late.diffMinutes}분)`);

/* 3) 소수점 첫째 자리 버림 표기 — 14일 ÷ 3 = 4.666… → 4.6 (반올림 5는 2대운부터) */
const c3 = calc(1995, 5, 20, 14.5, 'male', 'solar').daewoon;
ok(c3.diffDays === 14 && c3.startAgeLabel === '4.6' && c3.startAge === 5 && c3.daewoons[1].startAgeLabel === '15',
    `소수점 버림·2대운부터 반올림+10 (실제 ${c3.startAgeLabel} / ${c3.daewoons[1].startAgeLabel})`);

/* 4) 2대운부터 반올림 정수 + 10×순번 (임의 40명식 표본) */
let seqBad = [];
for (let y = 1955; y <= 1995; y += 4) {
    for (const g of ['male', 'female']) {
        const dw = calc(y, 3, 12, 10, g, 'solar').daewoon;
        dw.daewoons.forEach((d, i) => {
            const expect = (i === 0 ? Math.max(1, Math.round(dw.startAgeExact)) : Math.round(dw.startAgeExact) + 10 * i);
            const expectLabel = i === 0 ? (Math.floor(dw.startAgeExact * 10) / 10).toFixed(1) : String(expect);
            if (d.startAge !== expect || d.startAgeLabel !== expectLabel) seqBad.push(`${y}${g[0]}-${i}`);
        });
    }
}
ok(seqBad.length === 0, `2대운부터 반올림 정수+10·1대운 소수점 표기 (문제 ${seqBad.length}${seqBad.length ? ': ' + seqBad.slice(0, 3) : ''})`);

/* 5) 최소 대운수 1세 (절입 당일 출생 → 날짜 수 0일) */
const zero = calc(2024, 2, 4, 20, 'female', 'solar').daewoon; // 甲辰년 여 → 역행, 입춘 당일
ok(zero.diffDays === 0 && zero.startAge === 1, `절입 당일은 날짜 수 0일·최소 대운수 1세 (실제 ${zero.diffDays}일/${zero.startAge}세)`);

/* 5-1) 현재 대운 표시 일관성 — 대운 시작일도 세는나이 표(startYear)와 같은 해에 잡힌다 */
const cur = adw.daewoons.find(d => d.isCurrent);
ok(cur && cur.index === 4 && cur.ganjiKor === '병술' && cur.startYear === 2026,
    `2026년 현재 대운 = 4대운 병술(37~46세·2026년 시작) (실제 ${cur ? cur.index + '대운 ' + cur.ganjiKor + ' ' + cur.startYear : '없음'})`);
ok(adw.daewoons.every(d => d.startDate.getFullYear() === d.startYear && d.endDate.getFullYear() === d.endYear + 1),
    '대운 시작일·종료일이 표의 시작·종료 연도와 일치');

/* 6) 기존 필드 하위 호환 (script.js·saju-voice.js가 쓰는 이름 유지) */
const legacy = ['startAge', 'startAgeExact', 'startAgeMonths', 'diffMinutes', 'diffDays', 'quotient', 'remainderDays', 'jeolgiDate'];
ok(legacy.every(k => k in adw) && ['startAge', 'endAge', 'startYear', 'endYear', 'startAgeLabel'].every(k => k in adw.daewoons[0]),
    'daewoon 기존 필드 + 신규 표기 필드 유지');

/* 7) 기본 자시 = 조자시 — 23:30 출생은 다음날 일주·시주 */
const jj = calc(1988, 6, 1, 23.5, 'male', 'solar');
ok(jj.jasiRule === 'jojasi' && jj.isJoJasi === true && jj.dayPillar.gan.name === '戊' && jj.dayPillar.ji.name === '子',
    `자시 기본값 조자시·다음날 일주 (${jj.jasiRule} ${jj.dayPillar.gan.name}${jj.dayPillar.ji.name})`);
ok(calc(1988, 6, 1, 23.5, 'male', 'solar', false, 'yajasi').jasiRule === 'yajasi', '야자시 선택은 그대로 동작');
ok(calc(1988, 6, 1, 23.5, 'male', 'solar', false, 'midnight').jasiRule === 'midnight', '자정분일 선택은 그대로 동작');

/* 8) 기준 표기 — 동경 127.5° 기준 −30분 · 균시차 미적용 */
const tm = anchor.timeMeta;
ok(tm.method.indexOf('동경 127.5° 기준 −30분') === 0 && tm.method.includes('균시차'), `timeMeta.method 동경 127.5° 기준 −30분 (${tm.method})`);
const manse = ctx.buildManseHTML(anchor, { hourKnown: true });
ok(manse.includes('동경 127.5° 기준 −30분') && manse.includes('균시차) 미적용'), '만세력 표 상단 기준 표기');
ok(manse.includes('대운수) 7.3세') && manse.includes('22일을 3으로 나눠'), '만세력 표 대운수 7.3세·22일 ÷ 3 표기');
ok(manse.includes('조자시분일'), '만세력 표 자시 규칙 표기(조자시분일)');

/* 9) UI 기본값 — index.html 조자시 활성·3종 버튼 유지, script.js 기본 조자시, 버전·캐시 */
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scr = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
ok(/data-jasi="jojasi"[^>]*class="cal-btn active"|class="cal-btn active" data-jasi="jojasi"/.test(idx), 'index.html 조자시 버튼 기본 활성');
ok(['yajasi', 'jojasi', 'midnight'].every(k => idx.includes(`data-jasi="${k}"`)), '자시 3종 버튼 모두 유지');
ok(/let selectedJasi = 'jojasi'/.test(scr), 'script.js selectedJasi 기본 조자시');
ok(/jasiRule \|\| 'jojasi'/.test(scr), 'script.js 계산 호출 기본 조자시');
ok(idx.includes('?v=13.0') && !idx.includes('?v=11.8'), 'index.html 쿼리 ?v=12.7.x(v12.7 배포 반영)');
ok(sw.includes("saju-pwa-20261211-v27"), 'sw.js 캐시 v27(v13.0.2 배포 반영)');

console.log(out.join('\n'));
console.log(`\nFINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail > 0 ? 1 : 0);
