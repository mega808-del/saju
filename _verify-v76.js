/* v7.6 검증 — 절입 분·자시 규칙·시간 미상·대운 기산·DST·프롬프트 계약·PWA */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['saju-engine.js', 'saju-insight-data.js', 'myeongri-cheonganJiji.js', 'myeongri-ohaeng.js', 'myeongri-sipsung.js',
 'myeongri-janggan.js', 'myeongri-hapChung.js', 'myeongri-sinsal.js', 'myeongri-daewunSeun.js',
 'myeongri-myeongri-insight.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));

let pass = 0, fail = 0;
const out = [];
function ok(c, label) { c ? (pass++, out.push('PASS ' + label)) : (fail++, out.push('FAIL ' + label)); }
const calc = (...a) => ctx.calculateSaju(...a);
const pillars = r => r.pillars.map(p => p.gan.name + p.ji.name).join(' ');
const ohaengSum = r => Object.values(r.ohaengCount).reduce((a, b) => a + b, 0);

/* 1) 절입 분 보존: 2024 입춘 17:35는 甲辰년·丙寅월 */
const r1 = calc(2024, 2, 4, 17 + 35 / 60, 'male', 'solar');
ok(r1.yearPillar.gan.name === '甲' && r1.monthPillar.ji.name === '寅', '2024-02-04 17:35 입춘 후 甲辰年 丙寅月');
const r1b = calc(2024, 2, 4, 17 + 10 / 60, 'male', 'solar');
ok(r1b.yearPillar.gan.name === '癸', '2024-02-04 17:10 입춘 전 癸卯年');

/* 2) 자시 규칙 3종 실제 분기 — v11.1부터 원광만세력 기본(조자시) */
const ry = calc(1988, 6, 1, 23.5, 'male', 'solar', false, 'yajasi');
const rj = calc(1988, 6, 1, 23.5, 'male', 'solar', false, 'jojasi');
const rm = calc(1988, 6, 1, 23.5, 'male', 'solar', false, 'midnight');
ok(ry.isYajasi === true && rj.isJoJasi === true && rm.isYajasi === false && rm.isJoJasi === false, '야자시/조자시/자정분일 플래그 분기');
ok(pillars(ry) !== pillars(rj) && pillars(ry) !== pillars(rm), '야자시/조자시/자정분일 명식 분기');
ok(ry.dayPillar.gan.name === '丁' && ry.dayPillar.ji.name === '亥', '야자시 당일 일주 丁亥 유지');
ok(ry.hourPillar.gan.name === '壬' && ry.hourPillar.ji.name === '子', '야자시 시주는 다음날 일간 기준 壬子');
ok(rj.dayPillar.gan.name === '戊' && rj.dayPillar.ji.name === '子' && rj.hourPillar.gan.name === '壬', '조자시 다음날 일주 戊子·시주 壬子');
ok(rm.dayPillar.gan.name === '丁' && rm.hourPillar.gan.name === '庚', '자정분일 당일 일주 丁亥·시주는 당일 일간 기준 庚子');
/* 야자시 기준 공개 사례(2024-03-10 23:30 · 보정후 23:00): 야자시 癸酉/甲子 · 조자시 甲戌/甲子 · 자정 癸酉/壬子 */
const gY = calc(2024, 3, 10, 23.5, 'male', 'solar', false, 'yajasi');
const gJ = calc(2024, 3, 10, 23.5, 'male', 'solar', false, 'jojasi');
const gM = calc(2024, 3, 10, 23.5, 'male', 'solar', false, 'midnight');
ok(gY.dayPillar.gan.name === '癸' && gY.hourPillar.gan.name === '甲', '표준 사례 야자시 癸酉일 甲子시');
ok(gJ.dayPillar.gan.name === '甲' && gJ.hourPillar.gan.name === '甲', '표준 사례 조자시 甲戌일 甲子시');
ok(gM.dayPillar.gan.name === '癸' && gM.hourPillar.gan.name === '壬', '표준 사례 자정분일 癸酉일 壬子시');
ok(calc(2024, 3, 10, 23.5, 'male', 'solar').jasiRule === 'jojasi', '자시 규칙 기본값은 조자시(원광만세력)');

/* 3) 시간 미상 6자 처리 */
const ru = calc(1990, 6, 7, '', 'male', 'solar');
ok(ru.hourKnown === false, '시간 미상 플래그');
ok(ohaengSum(ru) === 6, '시간 미상 오행 합계 6');
const uc = ctx.getSipseongCounts(ru);
ok(uc.chars.length === 5, '시간 미상 십성 집계 5자(일간 제외)');
ok(uc.chars.every(c => c.where !== '시간' && c.where !== '시지'), '시간 미상 시간/시지 제외');

/* 4) 대운 기산은 자시로 옮긴 날짜가 아니라 실제 출생일 */
ok(ry.daewoon.birthDate.getDate() === 1 && ry.daewoon.birthDate.getMonth() === 5, '야자시 대운 기산 6월 1일 유지');

/* 5) DST·경도·균시차 */
const rd = calc(1988, 6, 1, 23.5, 'male', 'solar', false, 'yajasi', { precise: true, applyDst: true, birthPlace: 'seoul_gg' });
ok(rd.timeMeta.dstApplied === true, '1988 서머타임 적용');
ok(rd.isYajasi === false && rd.hourPillar.ji.name === '亥', 'DST 보정 후 亥時·당일');
ok(rd.timeMeta.longitudeCorrection < 0 && Math.abs(rd.timeMeta.equationOfTime) <= 16 && rd.timeMeta.equationOfTimeApplied === true, '정밀 모드 경도·균시차 범위');
const rdef = calc(1988, 6, 1, 23.5, 'male', 'solar', false, 'yajasi', { applyDst: true });
ok(rdef.timeMeta.dstApplied === true && rdef.timeMeta.solarCorrection === -30 && rdef.timeMeta.equationOfTimeApplied === false, '기본 모드 = 동경127.5° −30분 + 서머타임 −60분(합계 −90분)·균시차 미적용');
const rb = calc(1988, 6, 1, 23.5, 'male', 'solar', false, 'yajasi', { precise: true, applyDst: true, birthPlace: 'busan_gn' });
ok(rb.timeMeta.longitudeCorrection > rd.timeMeta.longitudeCorrection, '부산이 서울보다 경도 보정이 큼');

/* 6) 프롬프트 계약·페이로드 */
const prompt = ctx.buildMasterReadingPrompt(r1, { year: 2026 });
ok(prompt.system.includes('섹션 역할'), '시스템 프롬프트 섹션 역할 계약');
ok(prompt.system.includes('중복'), '시스템 프롬프트 중복 금지');
ok(prompt.payload['구조_지장간'] && prompt.payload['구조_월령조후'], '페이로드 지장간·조후');
ok(prompt.payload['구조_대운'].현재 === null && prompt.payload['구조_대운'].다음 && prompt.payload['구조_세운'].length === 3, '페이로드 대운·세운 관계');
ok(prompt.payload['시간보정'] && prompt.payload['시간보정'].solarCorrection <= 0, '페이로드 시간 보정');

/* 7) 결정론 출력 중복·오류 */
const html = ctx.buildMasterReading(r1, { year: 2026 });
ok(!html.includes('undefined') && !html.includes('NaN'), '통변 undefined/NaN 없음');
const paras = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim());
const seen = new Set(); let dup = 0;
paras.forEach(p => { if (seen.has(p)) dup++; seen.add(p); });
ok(dup === 0, '통변 문단 중복 0');

/* 8) PWA·화면 연결 */
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
ok(manifest.start_url === './' && manifest.scope === './', 'manifest 상대 경로');
ok(manifest.icons.every(i => !i.src.startsWith('/')), 'manifest 아이콘 상대 경로');
ok(fs.existsSync(path.join(root, 'icon-192.png')) && fs.existsSync(path.join(root, 'icon-512.png')), 'PWA PNG 아이콘 존재');
const htmlIndex = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(htmlIndex.includes('id="saju_val_dst"'), '서머타임 체크박스');
ok(htmlIndex.includes('id="myeongriDeepSection"'), '명리 심화 섹션');

/* 9) v6 대운 문구 계약 */
const r74 = calc(1974, 5, 10, '10', 'male', 'solar');
ok(/(원국의 관계는|합도 충도 없다)/.test(r74.daewoon.daewoons[0].desc), '대운 desc 원국관계 문구');
ok(/(용신|기신)/.test(r74.daewoon.daewoons[0].desc), '대운 desc 용신·기신 문구');

console.log(out.join('\n'));
console.log(`\nPASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
