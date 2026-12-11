// 자체 검증용 테스트 하네스 (프로덕션 코드 아님)
global.window = global;
const fs = require('fs');
const path = require('path');
eval(fs.readFileSync(path.join(__dirname, 'saju-engine.js'), 'utf8'));

let pass = 0, fail = 0;
function chk(ok, msg) { if (ok) { pass++; console.log('PASS ' + msg); } else { fail++; console.log('FAIL ' + msg); } }

// [1] 일반 케이스: 1995-05-20 14시 (ref_case1 닻: 庚午年 辛巳月 壬午... 실제 엔진 닻과 동일 계산 경로)
const r1 = window.calculateSaju(1995, 5, 20, '14', 'male', 'solar');
const html1 = window.buildManseHTML(r1, { hourKnown: true });
chk(html1.includes('manse-table'), '만세력 표 생성 O (일반)');
chk(html1.includes('지장간') && html1.includes('12신살') && html1.includes('대운수'), '표에 지장간/12신살/대운수 포함');
const iSi = html1.indexOf('>시주<'), iYn = html1.indexOf('>년주<');
chk(iSi >= 0 && iYn > iSi && iYn - iSi < 200, '열 순서: 왼쪽 시주에서 오른쪽 년주로 (전통 만세력 방향)');
chk(html1.includes('mo-wood') && html1.includes('mo-fire') && html1.includes('mo-earth') && html1.includes('mo-metal') && html1.includes('mo-water'), '오행 5색 칩(목초록/화빨강/토노랑/금흰색/수검정)');
chk(!/class="manse-kor"/.test(html1), '천간·지지 한자만 표기(한글 병기 제거)');
const html1n = window.buildManseHTML(r1, { hourKnown: false });
chk(html1n.includes('manse-none'), '시간 모름 시 시주 — 표기');

// [2] 야자시(명시 선택): 1988-06-01 23:30(서울 진태양시 23:00) → 당일 일주 유지 + 규칙 문구  /  23:00은 해시(당일)
const r2 = window.calculateSaju(1988, 6, 1, '23.5', 'male', 'solar', false, 'yajasi');
chk(r2.isYajasi === true, '야자시 판정(1988-06-01 23:30)');
chk((() => { const r = window.calculateSaju(1988, 6, 1, '23', 'male', 'solar', false, 'yajasi'); return r.isYajasi === false && r.pillars[3].ji.hangul === '해'; })(), '야자시 경계 이전(23:00)은 해시·당일 판정');
const html2 = window.buildManseHTML(r2, { hourKnown: true });
chk(html2.includes('야자시분일'), '규칙 문구: 야자시분일 표기');

// [2-1] ★ v11.1 기본값: 조자시 — 23:30이면 다음날 일주·시주
const r2j = window.calculateSaju(1988, 6, 1, '23.5', 'male', 'solar');
chk(r2j.jasiRule === 'jojasi' && r2j.isJoJasi === true, '기본 자시 규칙 = 조자시');
chk(window.buildManseHTML(r2j, { hourKnown: true }).includes('조자시분일'), '규칙 문구: 조자시분일(기본) 표기');

// [3] 자정분일 규칙 문구
const r3 = window.calculateSaju(1995, 5, 20, '0', 'male', 'solar', false, 'midnight');
const html3 = window.buildManseHTML(r3, { hourKnown: true });
chk(html3.includes('자정분일'), '규칙 문구: 자정분일 표기');

// [4] 핵심 풀이: 5항목 구성(명식/용신/대운/올해), 단정 문체, 괄호 잔존 없음
const f0 = window.generateAllFortunes(r1.pillars, r1.dayGanIdx, r1.dayPillar.jiIdx, 1995, 2026, 1)[0];
const ex = window.buildExpertReading(r1, f0);
chk(ex.startsWith('<ul class="expert-reading">'), '핵심 풀이 ul 시작');
chk(['원국</strong>', '성격·기질</strong>', '재물운</strong>', '직업·사업운</strong>', '대인·애정운</strong>', '향후 3년</strong>', '대운 총운</strong>', '길흉·말년</strong>'].every(k => ex.includes(k)), '핵심 풀이 8항목 라벨(v6.8)');
chk(!/\(順行\)|\(逆行\)/.test(ex), '대운 방향 괄호 제거');
chk(ex.replace(/<[^>]+>/g, '').trim().length > 900 && ex.replace(/<[^>]+>/g, '').length < 9000, '분량(8항목 단정 풀이)');

// [5] 형충파해 걸린 명식이면 '원국 주의' 들어감
const rD = window.calculateSaju(2024, 1, 1, '23', 'male', 'solar'); // 子子雙 → 자첵(沖) 가능성
const exD = window.buildExpertReading(rD, null);
if (rD.hyeongchungDetails.length > 0) {
    chk(exD.includes(rD.hyeongchungDetails[0].a) && /충|형|파|해|합/.test(exD), '형충 있는 명식은 원국 항목에 형충 명시(v6.0)');
} else {
    chk(!exD.includes('사고 지점'), '형충 없는 명식은 형충 문구 생략');
}

// [6] 기존 엔진 닻 회귀 확인 (v5.2 기준값 변화 없음)
//     정오(12시) 기준 — 자정 무렵은 자시·-30분 보정과 겹쳐 일주가 하루 앞당겨질 수 있다.
const anchor = window.calculateSaju(2000, 1, 1, '12', 'male', 'solar');
chk(anchor.pillars[2].gan.name + anchor.pillars[2].ji.hangul === '戊오', '일주 닻: 2000-01-01=戊오일');
const m2024 = window.calculateSaju(2024, 2, 4, '17', 'male', 'solar');
chk(m2024.yearPillar.gan.name === '癸', '입춘 경계: 2024-02-04 17시(입춘 전) → 癸卯년');

// [7] ★ v11.2: 지지 십성 — 지지 바로 아래에 본기 십성, 그 아래 12운성 봉·거 (만세력 표 배열)
const rJ = window.calculateSaju(2026, 12, 5, '20', 'male', 'solar');
chk(rJ.jiSipseongs.join('|') === '편재|겁재|편관|정관', '지지 십성 계산(년·월·일·시) = 편재·겁재·편관·정관');
chk(rJ.pillars.every(p => typeof p.jiSipseong === 'string' && p.jiSipseong.length > 0), '각 주에 jiSipseong 노출');
const htmlJ = window.buildManseHTML(rJ, { hourKnown: true });
const jisipOrder = [...htmlJ.matchAll(/manse-jisip">([^<]+)</g)].map(m => m[1]);
chk(jisipOrder.join('|') === '정관|편관|겁재|편재', '만세력 표 지지 십성 순서(시·일·월·년) = 정관·편관·겁재·편재');
chk(/manse-char[^>]*>戌<\/span><span class="manse-sub manse-jisip">정관<\/span><span class="manse-sub manse-wunseong"><span class="wun-line">봉/.test(htmlJ), '지지 십성이 12운성 봉·거 위에 온다');
chk([...window.buildManseHTML(rJ, { hourKnown: false }).matchAll(/manse-jisip">/g)].length === 3, '시간 모름은 지지 십성 3개만 표시');

// [8] ★ v11.3: 만세력 표 줄 정렬 — 4주 열 폭 고정 · 칸 위쪽 정렬 · 지장간 위쪽 정렬 · 봉·거 2줄 자리
const css = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8');
const cssRule = (sel) => { const i = css.indexOf(sel); return i < 0 ? '' : css.slice(i, css.indexOf('}', i)); };
const tbl = cssRule('.manse-table {');
chk(/table-layout:\s*fixed/.test(tbl) && /width:\s*100%/.test(tbl), 'v11.3 CSS: 만세력 표 table-layout fixed + width 100%');
chk(/vertical-align:\s*top/.test(cssRule('.manse-table th, .manse-table td {')), 'v11.3 CSS: 칸 세로 정렬 top(한자 칸이 아래로 처지지 않음)');
/* ★ v12.9: 이름표를 왼쪽 좁은 열(44~50px)에 nowrap으로 넣던 방식을 버렸다.
   이름표가 그 열을 넘쳐 첫 열 한자·십성 위로 겹치던 원인이라, 이제 이름표는 행 전체 폭을 쓰고
   4주 열은 25%씩 똑같이 나눈다. */
chk(!/\.manse-hl\s*\{/.test(css), 'v12.9 CSS: 이름표 전용 좁은 열(.manse-hl) 제거');
chk(/width:\s*25%/.test(cssRule('.manse-hc {')), 'v12.9 CSS: 4주 열 25%씩 4등분');
chk(/white-space:\s*normal/.test(cssRule('.manse-rowhead th, .manse-rl {')) && !/white-space:\s*nowrap/.test(cssRule('.manse-rowhead th, .manse-rl {')), 'v12.9 CSS: 이름표 줄바꿈 허용(칸 밖 넘침 없음)');
chk(/flex-shrink:\s*0/.test(cssRule('.manse-char {')), 'v11.3 CSS: 한자 칩 flex-shrink 0(폭 고정)');
chk(/min-height:\s*2\.6em/.test(cssRule('.manse-wunseong {')), 'v11.3 CSS: 봉·거 두 줄 자리 확보(v11.4 2.6em)');
chk(/flex-direction:\s*column/.test(cssRule('.jijanggan-col {')), 'v11.4 CSS: 지장간 칸 위쪽 정렬(세로 column)');
chk(/justify-content:\s*flex-start/.test(cssRule('.manse-pack {')), 'v11.3 CSS: 주 칸 위쪽 정렬(justify-content flex-start)');
// 1984-03-03 10시: 子(2개) + 寅·申·巳(3개) — 2개/3개 지장간이 함께 나오는 비개인정보 검증일
const rJj = window.calculateSaju(1984, 3, 3, '10', 'male', 'solar');
const htmlJj = window.buildManseHTML(rJj, { hourKnown: true });
chk((htmlJj.match(/jijanggan-col/g) || []).length === 4, 'v11.3 표: 지장간 4개 열 모두 jijanggan-col 래퍼');
chk((window.buildManseHTML(rJj, { hourKnown: false }).match(/jijanggan-col/g) || []).length === 3, 'v11.3 표: 시간 모름이면 지장간 래퍼 3개');
chk(/jijanggan-col\"><span class="manse-hidden">/.test(htmlJj), 'v11.3 표: 지장간 첫 칸이 래퍼 안에서 바로 시작(위쪽 정렬)');
chk((htmlJj.match(/manse-hc/g) || []).length === 4, 'v11.3 표: 4주 머리글 모두 manse-hc(동일 폭 클래스)');

// [9] ★ v11.4: 지장간 세로 쌓기(가로 겹침 0) · 지지 아래 봉·거 흰색 또렷
const jjc = cssRule('.jijanggan-col {');
chk(/flex-direction:\s*column/.test(jjc) && !/flex-direction:\s*row/.test(jjc), 'v11.4 CSS: 지장간이 칸 안에서 세로로 쌓인다(가로 나열 아님)');
chk(/align-items:\s*center/.test(jjc) && /justify-content:\s*flex-start/.test(jjc), 'v11.4 CSS: 지장간 가운데 정렬 + 위쪽 시작(2·3개 열 첫 글자 높이 동일)');
chk(/gap:\s*4px/.test(jjc) && /width:\s*100%/.test(jjc), 'v11.4 CSS: 지장간 칸 간격 4px·폭 100%(칸 넘침 없음)');
const mh = cssRule('.manse-hidden {');
chk(/flex-direction:\s*column/.test(mh) && /padding:\s*1px 0/.test(mh), 'v11.4 CSS: 지장간 한 항목(칩+십성) 세로 배치·안쪽 여백');
chk(/color:\s*#eef2ff/.test(cssRule('.manse-hidden em {')), 'v11.4 CSS: 지장간 십성 라벨 밝은 흰색(#eef2ff)');
const wun = cssRule('.manse-wunseong {');
chk(/#f8fafc|#ffffff/.test(wun) && /opacity:\s*1/.test(wun), 'v11.4 CSS: 봉·거 밝은 흰색·opacity 1(회색 아님)');
chk(/font-size:\s*0\.68rem/.test(wun) && /font-weight:\s*500/.test(wun), 'v11.4 CSS: 봉·거 0.68rem·weight 500');
chk(/line-height:\s*1\.35/.test(wun) && /min-height:\s*2\.6em/.test(wun), 'v11.5 CSS: 봉·거 줄간 1.35·두 줄 자리 2.6em');
chk(css.includes('.manse-wunseong { font-size: 0.64rem; }'), 'v11.4 CSS: 480px 이하 봉·거 0.64rem');
// 구조: 지장간 각 열 = 칸 래퍼 1개 + 칩마다 십성 라벨 1개(라벨 없는 칩·겹침 없음)
const hiddenItems = [...htmlJj.matchAll(/<span class="manse-hidden"><span[^>]*class="manse-char[^"]*"[^>]*>([^<]+)<\/span><em>([^<]+)<\/em><\/span>/g)];
const hiddenTotal = rJj.pillars.reduce((n, p) => n + p.ji.hiddenGans.length, 0);
chk(hiddenItems.length === hiddenTotal && hiddenItems.length >= 9, `v11.4 표: 지장간 항목 ${hiddenItems.length}개 모두 '칩+십성' 한 묶음(기대 ${hiddenTotal})`);
chk(hiddenItems.every(m => /^[\u4e00-\u9fff]$/.test(m[1]) && m[2].length >= 1 && m[2].length <= 2), 'v11.4 표: 지장간 항목마다 한자 1자 + 십성 라벨(뭉침 없음)');
const colCounts = [...htmlJj.matchAll(/jijanggan-col">([\s\S]*?)<\/td>/g)].map(m => (m[1].match(/manse-hidden/g) || []).length);
chk(colCounts.join(',') === '3,3,2,3' || colCounts.join(',') === '2,3,3,3' || colCounts.every(c => c >= 1 && c <= 3), `v11.4 표: 열마다 지장간 2~3개가 자기 칸 안에만(${colCounts.join(',')})`);

// [10] ★ v11.5: 12운성 봉·거 — '거관대'·'거제왕'이 '거'/'관대'로 쪼개지지 않게 두 줄(.wun-line)로 나눈다
const wunHtmlCount = (htmlJ.match(/class="manse-sub manse-wunseong"/g) || []).length;
chk(wunHtmlCount === 4, `v11.5 표: 봉·거 12운성 칸 4개(${wunHtmlCount})`);
chk((htmlJ.match(/class="wun-line"/g) || []).length === 8, 'v11.5 표: 봉·거가 칸마다 두 줄(총 8줄, 4주×2)');
chk((window.buildManseHTML(rJ, { hourKnown: false }).match(/class="wun-line"/g) || []).length === 6, 'v11.5 표: 시간 모름이면 봉·거 3주×2줄(6줄)');
const wunLines = [...htmlJ.matchAll(/<span class="wun-line">([^<]+)<\/span>/g)].map(m => m[1]);
chk(wunLines.length === 8 && wunLines.every(t => /^봉 [\uAC00-\uD7A3]+$|^거 [\uAC00-\uD7A3]+$/.test(t)), `v11.5 표: 모든 줄이 '봉 ○○' 또는 '거 ○○' 한 단위(${wunLines.join(' / ')})`);
chk(wunLines[0].startsWith('봉 ') && wunLines[1].startsWith('거 ') && wunLines[2].startsWith('봉 ') && wunLines[3].startsWith('거 '), 'v11.5 표: 칸마다 봉 줄 → 거 줄 순서');
chk(!/manse-wunseong">봉 [^<]*·/.test(htmlJ), 'v11.5 표: 12운성에 한 줄 문자열(\u00b7 거)이 남아 있지 않다');
chk(wunLines.includes('봉 쇠') && wunLines.includes('거 관대') && wunLines.includes('거 제왕'), `v11.5 표: '봉 쇠'·'거 관대'·'거 제왕'이 각각 한 줄(${wunLines.join(' / ')})`);
const wunLineRule = cssRule('.manse-wunseong .wun-line {');
chk(/display:\s*block/.test(wunLineRule) && /white-space:\s*nowrap/.test(wunLineRule), 'v11.5 CSS: .wun-line 세로 블록 + nowrap(단어 중간 줄바꿈 없음)');
chk(/flex-direction:\s*column/.test(wun), 'v11.5 CSS: .manse-wunseong 세로 배치(봉 줄·거 줄이 위아래)');
chk(/line-height:\s*1\.35/.test(wunLineRule), 'v11.5 CSS: .wun-line 줄간 1.35');
chk(css.includes('.manse-wunseong { font-size: 0.64rem; }') && css.includes('.manse-wunseong { font-size: 0.58rem; }'), 'v11.5 CSS: 480px 0.64rem·340px 0.58rem 유지');

// [11] ★ v12.9: 만세력 이름표가 행 전체 폭(colspan=4)을 쓰고, 4주 열이 정확히 4개인지
const rowHeads = (html1.match(/<tr class="manse-rowhead"><th class="manse-rl" colspan="4"/g) || []).length;
chk(rowHeads === 5, `v12.9 표: 이름표 줄 5개(천간·지지·납음·지장간·12신살) — ${rowHeads}`);
chk(!/manse-hl/.test(html1) && !/manse-hl/.test(html1n), 'v12.9 표: 좁은 이름표 열 사용 안 함');
chk((html1.match(/class="manse-hc[^"]*" scope="col"/g) || []).length === 4, 'v12.9 표: 머리글 4개(시·일·월·년)');
chk(/<span class="manse-rl-sub">겉으로 드러나는 글자<\/span>/.test(html1), 'v12.9 표: 이름표 옆 일상어 설명 유지');
chk((html1.match(/<td class="manse-c[^"]*">/g) || []).length === 4 * 5, 'v12.9 표: 행마다 4칸(4주)');

console.log(`\nFINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail > 0 ? 1 : 0);
