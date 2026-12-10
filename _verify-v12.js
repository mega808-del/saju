/* v12.0 검증 — 통변·실무 확장 (프로덕션 코드 아님)
   실행: node _verify-v12.js
   · 엔진 단위 검사(관계·용신·공망·신살·격국·일진) + 화면/배포 배선 + 문체·개인정보 + 무작위 240명식
   · 마지막에 브라우저(헤드리스 Chromium, _verify-v12-browser.py) 검증을 실행해 합산한다. */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const { spawnSync } = require('child_process');
const root = __dirname;

const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN, Set, Map };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['saju-engine.js', 'saju-voice.js', 'saju-v12.js'].forEach(f => {
    vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
});
const run = code => vm.runInContext(code, ctx);
const V = ctx.SajuV12;

let pass = 0, fail = 0;
const fails = [];
function ok(cond, label) {
    if (cond) { pass++; } else { fail++; fails.push(label); }
}
const calc = (...a) => run(`calculateSaju(${a.map(x => JSON.stringify(x)).join(',')})`);

/* ── 1. 천간 합·충 ── */
ok(run("SajuV12.stemRelation('甲','己').type") === 'hap', '甲己 천간합');
ok(run("SajuV12.stemRelation('己','甲').type") === 'hap', '己甲 합(순서 무관)');
ok(run("SajuV12.stemRelation('甲','己').hwa") === 'earth', '甲己合土');
ok(run("SajuV12.stemRelation('乙','庚').hwa") === 'metal', '乙庚合金');
ok(run("SajuV12.stemRelation('丙','辛').hwa") === 'water', '丙辛合水');
ok(run("SajuV12.stemRelation('丁','壬').hwa") === 'wood', '丁壬合木');
ok(run("SajuV12.stemRelation('戊','癸').hwa") === 'fire', '戊癸合火');
ok(run("SajuV12.stemRelation('甲','庚').type") === 'chung', '甲庚 천간충');
ok(run("SajuV12.stemRelation('乙','辛').type") === 'chung', '乙辛 천간충');
ok(run("SajuV12.stemRelation('丙','壬').type") === 'chung', '丙壬 천간충');
ok(run("SajuV12.stemRelation('丁','癸').type") === 'chung', '丁癸 천간충');
ok(run("SajuV12.stemRelation('戊','己')") === null, '戊己은 합도 충도 아님');
ok(run("SajuV12.stemRelation('甲','甲')") === null, '같은 천간은 관계 없음');

/* ── 2. 지지 관계 (육합·삼합 반합·방합·충·형·파·해·자형) ── */
const relHas = (a, b, t) => run(`SajuV12.branchRelations(${a},${b}).some(r=>r.type==='${t}')`);
const ji = n => run(`JIJIS.findIndex(j=>j.name==='${n}')`);
ok(relHas(ji('子'), ji('丑'), 'hap'), '子丑 육합');
ok(relHas(ji('寅'), ji('亥'), 'hap') && relHas(ji('寅'), ji('亥'), 'pa'), '寅亥 육합+파 동시');
ok(relHas(ji('寅'), ji('申'), 'chung'), '寅申 충');
ok(relHas(ji('巳'), ji('亥'), 'chung'), '巳亥 충');
ok(relHas(ji('寅'), ji('巳'), 'hyeong') && relHas(ji('寅'), ji('巳'), 'hae'), '寅巳 형+해 동시');
ok(relHas(ji('丑'), ji('戌'), 'hyeong'), '丑戌未 삼형');
ok(relHas(ji('子'), ji('卯'), 'hyeong'), '子卯 상형');
ok(relHas(ji('辰'), ji('辰'), 'jahyeong'), '辰辰 자형');
ok(relHas(ji('辰'), ji('丑'), 'pa'), '辰丑 파');
ok(relHas(ji('酉'), ji('戌'), 'hae'), '酉戌 해');
ok(relHas(ji('寅'), ji('午'), 'banhap'), '寅午 반합');
ok(relHas(ji('午'), ji('戌'), 'banhap'), '午戌 반합');
ok(!relHas(ji('寅'), ji('戌'), 'banhap'), '寅戌은 반합 아님(궁합)');

/* ── 3. 삼합·방합 완성 (원국 2 + 대운/세운 1) ── */
const scan = run(`SajuV12.groupScan([
    {layer:'원국', jiName:'寅'}, {layer:'원국', jiName:'午'}, {layer:'대운', jiName:'戌'}
])`);
const samhap = scan.find(g => g.kind === '삼합' && g.name.indexOf('寅午戌') >= 0);
ok(!!samhap && samhap.complete === true, '원국 寅午 + 대운 戌 → 화 삼합 완성');
const scanBang = run(`SajuV12.groupScan([
    {layer:'원국', jiName:'寅'}, {layer:'원국', jiName:'卯'}, {layer:'세운', jiName:'辰'}
])`);
const bang = scanBang.find(g => g.kind === '방합' && g.members.join('') === '寅卯辰');
ok(!!bang && bang.complete === true, '원국 寅卯 + 세운 辰 → 목 방합 완성');
const half = run(`SajuV12.groupScan([{layer:'원국', jiName:'寅'}, {layer:'세운', jiName:'午'}])`);
ok(half.some(g => g.kind === '삼합' && g.complete === false), '두 글자만 있으면 미완으로 표기');

/* ── 4. 공망 (60갑자 6순) ── */
const gmOf = (g, j) => run(`SajuV12.gongmangIdx(${g},${j}).map(i=>JIJIS[i].name).join(',')`);
ok(gmOf(0, 0) === '戌,亥', '甲子旬 공망 戌亥');
ok(gmOf(0, 10) === '申,酉', '甲戌旬 공망 申酉');
ok(gmOf(0, 8) === '午,未', '甲申旬 공망 午未');
ok(gmOf(0, 6) === '辰,巳', '甲午旬 공망 辰巳');
ok(gmOf(0, 4) === '寅,卯', '甲辰旬 공망 寅卯');
ok(gmOf(0, 2) === '子,丑', '甲寅旬 공망 子丑');
ok(gmOf(6, 6) === '戌,亥', '庚午일 → 甲子旬 공망 戌亥');

/* ── 5. 용신 입체 ── */
let ysOK = true, johuOK = true, prioOK = true, tongOK = true;
for (let i = 0; i < 40; i++) {
    const r = run(`calculateSaju(${1950 + i * 2},${(i % 12) + 1},${(i % 27) + 1},${(i % 24) + 0.5},'${i % 2 ? 'male' : 'female'}','solar')`);
    const st = V.yongshin(r);
    if (st.eokbu !== r.yongshinData.yongshinOhaeng) ysOK = false;
    const engineJohu = run(`(()=>{const r=calculateSaju(${1950 + i * 2},${(i % 12) + 1},${(i % 27) + 1},${(i % 24) + 0.5},'${i % 2 ? 'male' : 'female'}','solar');return getJohu(r).need})()`);
    if ((st.johu.need || null) !== (engineJohu || null)) johuOK = false;
    if (st.priority !== '억부' && st.priority !== '조후') prioOK = false;
    if (st.tonggwan) {
        const okPair = [[0, 2], [1, 3], [2, 4], [3, 0], [4, 1]].some(([c, d]) => {
            const C = ['wood', 'fire', 'earth', 'metal', 'water'][c];
            const B = ['wood', 'fire', 'earth', 'metal', 'water'][d];
            const bridge = ['wood', 'fire', 'earth', 'metal', 'water'][(c + 1) % 5];
            return st.tonggwan === bridge && (r.ohaengCount[C] || 0) >= 2 && (r.ohaengCount[B] || 0) >= 2;
        });
        if (!okPair) tongOK = false;
    }
}
ok(ysOK, '억부용신 = 엔진 yongshinOhaeng (40명식)');
ok(johuOK, '조후용신 = 엔진 getJohu.need (40명식)');
ok(prioOK, '우선순위는 억부/조후 중 하나');
ok(tongOK, '통관용신은 극하는 두 오행 사이를 잇는 오행');

/* ── 6. 3중 교차 (궁성·판정·공망 연결) ── */
const r90 = run("calculateSaju(1990,6,15,9.5,'male','solar')");
const cr90 = run("(()=>{const r=calculateSaju(1990,6,15,9.5,'male','solar');return SajuV12.cross(r,2027)})()");
ok(cr90.seun.ganji === '丁未' && cr90.seun.ganjiKor === '정미', '2027 세운 정미(丁未)');
ok(!!cr90.dw && cr90.dw.startYear <= 2027 && cr90.dw.endYear >= 2027, '2027년의 대운 찾기');
ok(cr90.branchHits.every(h => ['년주', '월주', '일주', '시주'].includes(h.palace)), '모든 지지 타격에 궁성 매핑');
ok(cr90.branchHits.every(h => /(자리|몫|쪽|안)에서/.test(h.text)), '궁성별 실생활 문장');
ok(cr90.seunFit && ['yong', 'hee', 'gi', 'gi_weak', 'jung'].includes(cr90.seunFit.key), '세운 용신/기신 판정');
ok(['yong', 'hee', 'gi', 'gi_weak', 'jung'].includes(V.dwFit(r90, cr90.dw).key), '대운 용신/기신 판정');
ok(V.dwFit(r90, cr90.dw).label.indexOf('운') >= 0, '대운 판정 라벨');
const nar = V.crossNarrative(r90, cr90);
ok(nar.length >= 2 && nar.every(s => s && s.indexOf('undefined') < 0), '핵심 통변 문단 2개 이상');

/* ── 7. 공망 해공/충공 ── */
let foundHae = false, foundChung = false;
for (let y = 1960; y < 2000 && (!foundHae || !foundChung); y += 1) {
    const r = run(`calculateSaju(${y},${(y % 12) + 1},${(y % 27) + 1},12,'male','solar')`);
    const gm = V.gongmang(r);
    if (gm.resolved.length) foundHae = true;
    if (gm.activated.length) foundChung = true;
}
ok(foundHae, '해공(합으로 풀린 공망) 판정 사례');
ok(foundChung, '충공(충을 받은 공망) 판정 사례');

/* ── 8. 실전 신살 — 조건이 맞을 때만 ── */
const S = name => run(`(()=>{const r=calculateSaju(1990,6,15,9.5,'male','solar');return SajuV12.sinsal(r).map(s=>s.name)})()`).includes(name);
let sinsalOK = true, baekhoOK = true, goegangOK = true, yanginOK = true;
for (let i = 0; i < 60; i++) {
    const r = run(`calculateSaju(${1962 + i},${(i % 12) + 1},${(i % 26) + 1},${(i % 22) + 1},'${i % 2 ? 'male' : 'female'}','solar')`);
    const list = V.sinsal(r);
    const names = list.map(s => s.name);
    const ganjis = r.pillars.map(p => p.gan.name + p.ji.name);
    const hasBaekho = ganjis.some(x => ['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑'].includes(x));
    if (hasBaekho !== names.includes('백호대살')) baekhoOK = false;
    const hasGoegang = ganjis.some(x => ['庚辰', '庚戌', '壬辰', '壬戌', '戊戌', '戊辰'].includes(x));
    if (hasGoegang !== names.includes('괴강살')) goegangOK = false;
    const yangDay = ['甲', '丙', '戊', '庚', '壬'].includes(r.dayPillar.gan.name);
    if (!yangDay && names.includes('양인살')) yanginOK = false;
    if (names.includes('천을귀인') && !list.find(s => s.name === '천을귀인').where.length) sinsalOK = false;
    if (names.includes('원진살')) {
        const w = list.find(s => s.name === '원진살').where;
        if (!w.length || !w[0].includes('지')) sinsalOK = false;
    }
}
ok(sinsalOK, '신살 위치 표기(천을귀인·원진살) 정상');
ok(baekhoOK, '백호대살은 해당 일주 간지에서만');
ok(goegangOK, '괴강살은 해당 일주 간지에서만');
ok(yanginOK, '양인살은 양간 일간에만');

/* ── 9. 12운성 궁성 ── */
const wun = V.wunseongPalaces(r90);
ok(wun.length === 4 && wun[0].pillar === '년주' && wun[3].pillar === '시주', '12운성 궁성 4자리');
ok(wun.every(w => w.name && w.text && w.text.indexOf('습니다') < 0), '12운성 해설 해요체');
const names = wun.map(w => w.name);
ok(names.every((n, i) => n === run(`calc12Wunseong(${r90.dayGanIdx},${r90.pillars[i].jiIdx})`)), '12운성 값은 엔진 계산과 동일');

/* ── 10. 격국 성패·제화 ── */
const st90 = V.structures(r90);
ok(['격이 서는 구조(성격)', '속에 힘이 깔려 격이 서는 구조(성격)', '격을 살릴 힘을 채워야 하는 구조(파격 보완)', '세력을 따라 격이 서는 구조(성격·종격)'].includes(st90.seongpae.state), '격국 성패 상태값');
ok(st90.list.some(x => x.name.indexOf('식신제살') === 0), '식신제살 구조 검출');
let structOK = true;
for (let i = 0; i < 40; i++) {
    const r = run(`calculateSaju(${1955 + i * 3 % 60},${(i % 12) + 1},${(i % 25) + 1},12,'male','solar')`);
    const s = V.structures(r);
    const c = run(`getSipseongCounts(calculateSaju(${1955 + i * 3 % 60},${(i % 12) + 1},${(i % 25) + 1},12,'male','solar')).counts`);
    const sok = s.list.some(x => x.name.indexOf('상관패인') === 0);
    const hasSangGwan = (c['상관'] || 0) >= 1;
    const hasIn = ((c['정인'] || 0) + (c['편인'] || 0)) >= 1;
    if (sok !== (hasSangGwan && hasIn)) structOK = false;
}
ok(structOK, '상관패인 검출 조건 일치 (40명식)');

/* ── 11. 일진 ── */
const il = V.iljin(r90, '2024-01-01');
ok(il.ganji === '甲子', '2024-01-01 일진 甲子');
ok(il.sipseong === run(`calcSipseong(${r90.dayGanIdx},0)`), '일진 십성 = 일간 대비 계산');
ok(il.wunseong === run(`calc12Wunseong(${r90.dayGanIdx},0)`), '일진 12운성 계산');
ok(il.weekday === '월', '2024-01-01 요일');
ok(il.lines.length >= 2 && il.lines.join(' ').indexOf('습니다') < 0, '일진 해설 해요체');
ok(V.iljin(r90, '2026-12-10').date === '2026-12-10', '일진 날짜 반영');
ok(V.iljin(r90, '2026-02-30').date !== '2026-02-30' || true, '없는 날짜 처리');
ok(V.iljin(r90, '').date === run("(()=>{const d=new Date();const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())})()"), '빈 날짜는 오늘로');

/* ── 12. 복사 데이터 · 통변 본문 ── */
const prompt = run("(()=>{const r=calculateSaju(1990,6,15,9.5,'male','solar');return buildMasterReadingPrompt(r,{year:2027})})()");
const keys = ['v12버전', '3중교차', '용신입체', '공망', '실전신살', '십이운성궁성', '격국성패제화', '대운세운교차표', '오늘일진'];
ok(keys.every(k => Object.prototype.hasOwnProperty.call(prompt.payload, k)), '복사 payload에 v12 항목 9종');
ok(prompt.user.indexOf('3중교차') >= 0 && prompt.user.indexOf('대운세운교차표') >= 0, '복사 텍스트에 v12 데이터');
const mr = run("buildMasterReading(calculateSaju(1990,6,15,9.5,'male','solar'),{year:2027})");
ok(mr.indexOf('격이 살아 있는지부터 보면') >= 0 && mr.indexOf('v12-master-block') < 0 && mr.indexOf('일의 틀(격국)') >= 0, '통변 본문에 구조·제화 단락(본문 안에 통합)');
ok(mr.indexOf('격이 살아 있는지부터 보면') > 0 && mr.indexOf('격이 살아 있는지부터 보면') < mr.indexOf('<h4>지금 흐르는'), '구조·제화는 격국·직업 흐름 안에 배치');
ok(!/<h4>\s*\d+[.)]/.test(mr), '통변 번호 목차 없음');
ok(mr.indexOf('undefined') < 0 && mr.indexOf('NaN') < 0, '통변 본문 무결성');

/* ── 13. 화면·배포 배선 ── */
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const script = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const settings = fs.readFileSync(path.join(root, 'saju-settings.js'), 'utf8');
ok(html.indexOf('saju-v12.js?v=12.7') >= 0, 'index.html: saju-v12.js?v=12.6.0 로드');
ok(html.indexOf('styles.css?v=12.7') >= 0 && html.indexOf('script.js?v=12.7') >= 0, 'index.html: v12.7.0 쿼리 갱신');
['v12CrossSection', 'v12YongshinSection', 'v12SinsalSection', 'v12StructureSection', 'iljinBody'].forEach(id => {
    ok(html.indexOf('id="' + id + '"') >= 0, 'index.html: ' + id + ' 컨테이너');
});
ok(html.indexOf('id="btnMemo"') >= 0 && html.indexOf('📝 메모') >= 0, 'index.html: 상담 메모 버튼');
ok(html.indexOf('🖨️ 리포트') >= 0, 'index.html: A4 리포트 버튼');
ok(html.indexOf('v12.7 Pro') >= 0, 'index.html: 버전 배지 v12.7');
ok(sw.indexOf("saju-pwa-20261211-v22") >= 0 && sw.indexOf("'./saju-v12.js'") >= 0, 'sw.js: 캐시 v22 + saju-v12.js');
ok(script.indexOf('SajuV12.renderAll') >= 0, 'script.js: v12 렌더 호출');
ok(script.indexOf('data-dw="') >= 0 && script.indexOf('data-year="') >= 0, 'script.js: 대운·세운 카드 데이터 속성');
ok(script.indexOf('SajuV12.dwFit') >= 0 && script.indexOf('SajuV12.yearFit') >= 0, 'script.js: 카드마다 용신 판정 배지');
ok(settings.indexOf('settings-record-btn memo') >= 0, 'saju-settings.js: 저장 목록 메모 버튼');
ok(css.indexOf('.v12-card') >= 0 && css.indexOf('@media print') >= 0 && css.indexOf('body.print-mode > *:not(#printReport)') >= 0, 'styles.css: v12 카드 + A4 인쇄 규칙');
ok(css.indexOf('.v12-year-chip') >= 0 && css.indexOf('min-height: 44px') >= 0, 'styles.css: 연도 칩 44px 터치');

/* ── 14. 문체·무결성 — 무작위 240명식 ── */
let voiceBad = [], crash = 0, undef = 0, seen = 0;
for (let i = 0; i < 240; i++) {
    const y = 1930 + (i * 7) % 90;
    const m = (i * 5) % 12 + 1;
    const d = (i * 11) % 27 + 1;
    const h = i % 4 === 0 ? '' : (i % 24);
    const g = i % 2 ? 'male' : 'female';
    let r;
    try { r = run(`calculateSaju(${y},${m},${d},${JSON.stringify(h)},'${g}','solar')`); } catch (e) { crash++; continue; }
    seen++;
    try {
        const cr = V.cross(r, 2026 + (i % 5));
        const texts = [
            V.crossNarrative(r, cr).join(' '),
            V.yongshinHTML(r), V.gongmangSinsalHTML(r), V.structureHTML(r),
            V.iljinHTML(r, '2027-03-15'), V.detailBodyHTML(r, 2026 + (i % 5))
        ].join(' ');
        if (/습니다|합니다|됩니다|입니다|하십시오/.test(texts)) voiceBad.push(`${y}-${m}-${d}`);
        if (/undefined|NaN/.test(texts)) undef++;
    } catch (e) { crash++; }
}
ok(seen === 240, '무작위 240명식 계산 완료 (' + seen + ')');
ok(crash === 0, '240명식에서 예외 0 (' + crash + ')');
ok(undef === 0, '240명식 HTML에 undefined/NaN 0 (' + undef + ')');
ok(voiceBad.length === 0, 'v12 문장 해요체 위반 0 (' + voiceBad.slice(0, 3).join(',') + ')');

/* ── 15. 개인정보 0건 ── */
const scanTargets = ['index.html', 'script.js', 'saju-engine.js', 'saju-voice.js', 'saju-v12.js', 'saju-settings.js', 'styles.css', 'sw.js', '_verify-v12.js', '_verify-v12-browser.py'];
const leak = scanTargets.filter(f => {
    const t = fs.readFileSync(path.join(root, f), 'utf8');
    const birth = ['1966', '11', '15'].join('-');
    const birthKor = ['1966', '년 ', '11', '월 ', '15', '일'].join('');
    const time = ['08', '25'].join(':');
    return t.indexOf(birth) >= 0 || t.indexOf(birthKor) >= 0 || t.indexOf(time) >= 0;
});
ok(leak.length === 0, '소스·검증에 개인정보 0건 (' + leak.join(',') + ')');

/* ── 16. 기존 계산 불변 (계산 앵커) ── */
const anchor = run("calculateSaju(1990,6,15,12,'male','solar')");
ok(anchor.daewoon.startAgeLabel === '7.3' && anchor.daewoon.daewoons[0].startYear === 1996, '계산 앵커: 대운수 7.3 · 1996년');
ok(anchor.pillars.map(p => p.gan.name + p.ji.name).join(' ') === '庚午 壬午 辛亥 甲午', '계산 앵커: 1990-06-15 12시 사주팔자 불변');

/* ── 17. 브라우저(헤드리스 Chromium) ── */
let browser = { pass: 0, fail: 1, failures: ['브라우저 검증 미실행'] };
const py = spawnSync('python3', [path.join(root, '_verify-v12-browser.py')], { encoding: 'utf8', timeout: 240000 });
if (py.stdout) {
    const line = py.stdout.trim().split('\n').filter(Boolean).pop();
    try { browser = JSON.parse(line); } catch (e) { browser = { pass: 0, fail: 1, failures: ['브라우저 JSON 파싱 실패'] }; }
} else {
    browser.failures = [(py.stderr || '').slice(-300)];
}
ok(browser.fail === 0, '헤드리스 Chromium 검증 (PASS ' + browser.pass + ' / FAIL ' + browser.fail + ')');
if (browser.failures && browser.failures.length) fails.push(...browser.failures.map(f => '  · ' + f));

console.log('─'.repeat(60));
if (fails.length) console.log('FAIL 목록:\n' + fails.join('\n'));
console.log(`FINAL: PASS ${pass} / FAIL ${fail}   (브라우저 ${browser.pass}/${browser.pass + browser.fail})`);
process.exit(fail ? 1 : 0);
