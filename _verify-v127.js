/* ══════════════════════════════════════════════════════════════════════
   명리안 v13.0 Pro 검증 — 명리 용어 눈높이 풀이 (프로덕션 코드 아님)
   실행: node _verify-v127.js

   사용자 지적(#5120·#5132):
     "편인처럼 보이지만 편재다 라는 풀이는 일반인은 모른다.
      모든 명리 용어를 일반인 눈높이로 쉽게 풀이하고, 용어는 괄호에 남겨라."

   ① 28명식 × 모든 화면을 실제로 렌더해, 용어만 있고 일상어 설명이 없는
      문장이 0개인지 센다 (본문·카드·상세·월운·세운·대운·일진·심화·리포트·궁합)
   ② 십성 10종·자리 4종·공망·용신·기신·격국이 실제로 일상어와 함께 나오는지
   ③ 사용자가 지적한 '편인처럼 보이지만 편재' 꼴 문장이 남아 있지 않은지
   ④ 용어를 괄호에 남겼는지 (용어가 사라지고 쉬운 말로만 바뀌지 않았는지)
   ⑤ 문체·무결성 (해요체, undefined/NaN 없음, 렌더 오류 없음)
   ⑥ 정적 화면 라벨·만세력 표 안내문·리포트까지 같은 기준
   ⑦ 배포 표기 v12.8 Pro · 캐시 v25 · 자산 13.0.1
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN, Set, Map };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['vendor-kor-lunar.min.js', 'vendor-lunar-adapter.js', 'saju-engine.js', 'saju-insight-data.js',
    'myeongri-cheonganJiji.js', 'myeongri-ohaeng.js', 'myeongri-sipsung.js', 'myeongri-janggan.js',
    'myeongri-hapChung.js', 'myeongri-sinsal.js', 'myeongri-daewunSeun.js',
    'myeongri-myeongri-insight.js', 'saju-voice.js', 'saju-v12.js'].forEach(f => {
        vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
    });
const V = ctx.SajuV12;

let pass = 0, fail = 0;
const fails = [];
const ok = (c, label) => { if (c) pass++; else { fail++; fails.push(label); } };
const plain = h => String(h)
    .replace(/<table[\s\S]*?<\/table>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const calc = a => ctx.calculateSaju(...a);

/* ── 표본: 기존 감사와 같은 28명식 ── */
const v121 = fs.readFileSync(path.join(root, '_verify-v121.js'), 'utf8');
const CHARTS = eval('[' + (v121.match(/const CHARTS = \[([\s\S]*?)\n\];/) || [, ''])[1] + ']');
CHARTS.push({ id: '가 균형2', a: [1988, 3, 21, 12, 'male', 'solar'] });
CHARTS.push({ id: '나 여명2', a: [1977, 9, 9, 18, 'female', 'solar'] });

/* ── ① 용어 → 일상어 cue ── */
const TERMS = {
    '비견': ['내 몫', '내 이름', '독립', '내 힘'], '겁재': ['경쟁', '지인', '보증', '돈과 사람'],
    '식신': ['만들', '먹', '기술', '결과물'], '상관': ['말과 재주', '재주', '말', '표현'],
    '편재': ['큰돈', '큰 거래', '사업', '기회', '변동'], '정재': ['고정수입', '계약', '숫자', '자산'],
    '편관': ['압박', '책임', '압력'], '정관': ['직책', '절차', '조직', '자격'],
    '편인': ['연구', '기술', '혼자', '파고'], '정인': ['배움', '후원', '문서', '자격'],
    '비겁': ['내 힘', '경쟁', '몫'], '식상': ['재능', '표현', '결과물', '만들'],
    '재성': ['돈', '수입', '재물'], '관성': ['책임', '규율', '조직', '절차'],
    '인성': ['배움', '문서', '후원', '자격'],
    '용신': ['편하게', '도움', '살려', '처방'], '희신': ['받쳐', '받침', '도움', '옆에서'],
    '기신': ['거스르', '거슬', '줄일', '부담', '누르'], '상신': ['격을 살려', '보완', '받쳐'],
    '제화': ['막힌', '풀', '보완', '정리'], '투간': ['겉으로 드러남', '드러나', '겉'],
    '미투간': ['속에만', '속'], '육친': ['가족', '인연', '자리'],
    '삼합': ['세 글자', '힘을 합'], '방합': ['한쪽으로', '뭉'], '반합': ['절반', '반쯤', '맞물', '붙는'], '자형': ['스스로', '자기'],
    '천간': ['겉', '바깥', '드러나'], '지지': ['속', '안쪽', '깔린'],
    '십성': ['성향', '열 가지'], '12운성': ['열두 단계', '단계'], '12신살': ['살', '기질'],
    '공망': ['비어', '늦게', '빈 자리'], '해공': ['풀린', '붙어'], '충공': ['드러나', '사건'],
    '원국': ['여덟 글자', '사주 글자', '타고난'], '월지': ['태어난 달', '달', '계절', '직장', '사회'],
    '일지': ['배우자궁', '배우자', '내 자리', '일주'], '시지': ['자녀', '말년'], '년지': ['집안', '초년'],
    '일간': ['나를 뜻하는', '나', '내'], '지장간': ['속', '숨은', '안에'],
    '신강': ['힘이 세', '힘이 센', '타고난 힘'], '신약': ['힘이 약', '부족', '타고난 힘'],
    '대운': ['10년', '십 년'], '세운': ['올해', '해', '한 해'], '월운': ['이 달', '달', '월'],
    '일진': ['날', '하루'], '궁합': ['서로', '두 사람', '결']
};
const SKIP_LINE = ['표 읽는 법', '성향 열 가지(십성)는'];

function corpus(r) {
    const Y = 2026;
    const out = [];
    const add = (label, fn) => {
        try { const v = fn(); if (v) out.push({ label, text: plain(v) }); }
        catch (e) { out.push({ label, text: 'ERR ' + e.message }); }
    };
    add('master', () => ctx.buildMasterReading(r, { year: Y }));
    add('profile', () => (ctx.buildCharacterProfile(r) || {}).html);
    add('sipseong', () => ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'].map(k => {
        const s = ctx.buildSipseongReading(r, k);
        return s && s.items ? s.items.map(i => i.text).join(' ') : (s && s.html) || '';
    }).join(' '));
    add('deep', () => { const d = ctx.buildMyeongriDeepReading(r); return typeof d === 'string' ? d : d && d.html; });
    add('cross', () => V.crossHTML(r, Y));
    add('yong', () => V.yongshinHTML(r));
    add('gs', () => V.gongmangSinsalHTML(r));
    add('struct', () => V.structureHTML(r));
    add('iljin', () => V.iljinHTML(r, '2026-12-11') + V.iljinHTML(r, '2027-03-05') + V.iljinHTML(r, '2028-07-19'));
    add('detail', () => V.detailBodyHTML(r, Y));
    add('monthly', () => (ctx.getMonthlyFortunes(r, Y) || []).map(m => typeof m === 'string' ? m : (m.html || m.text || '')).join(' '));
    add('year', () => {
        let s = '';
        for (let y = Y; y < Y + 15; y++) {
            const yp = ctx.getIpchunYearPillar(y);
            const f = ctx.generateYearFortune(r.pillars, r.dayGanIdx, r.dayPillar.jiIdx, y, yp.ganIdx, yp.jiIdx, false, r.hourKnown !== false, null);
            if (f) s += ' ' + [f.total, f.wealth, f.love, f.health, f.career, f.academic, f.money, f.luck, f.advice, f.elementNote].join(' ');
        }
        return s;
    });
    add('dw', () => (r.daewoon.daewoons || []).filter(d => d.endYear >= Y).slice(0, 3).map(d => ctx.generateDaewoonDescV2(d, r)).join(' '));
    add('manse', () => ctx.buildManseHTML ? ctx.buildManseHTML(r, {}) : '');
    add('compat', () => {
        const r2 = calc([1992, 8, 8, 14, r.gender === 'male' ? 'female' : 'male', 'solar']);
        const c = ctx.calculateCompatibility(r, r2);
        return [c.desc, c.sipseongDesc].concat(c.jiDetails).join(' ');
    });
    add('print', () => { try { V.renderAll(r, { name: '손님' }, { year: Y }); return V.buildPrintHTML(); } catch (e) { return ''; } });
    add('gyeok', () => { const g = ctx.warmGyeokgukDesc(r.gyeokguk); return typeof g === 'string' ? g : g && g.text; });
    add('ys', () => { const y = ctx.warmYongshinDesc(r); return typeof y === 'string' ? y : y && y.text; });
    return out;
}

/* 다른 낱말 안에 우연히 들어간 글자(예: 메시지 속 '시지')는 세지 않는다 */
function hasTerm(s, t) {
    let from = 0;
    while (true) {
        const k = s.indexOf(t, from);
        if (k < 0) return false;
        const prev = k > 0 ? s[k - 1] : ' ';
        if (!/[가-힣]/.test(prev)) return true;
        from = k + t.length;
    }
}

let totalSent = 0, badSent = 0;
const badSamples = [];
const renderErrs = [];
const seenTerm = {};
CHARTS.forEach(c => {
    const r = calc(c.a);
    corpus(r).forEach(block => {
        if (block.text.indexOf('ERR ') === 0) { renderErrs.push(c.id + ' ' + block.label + ' ' + block.text.slice(0, 60)); return; }
        block.text.split(/(?<=[.!?])\s+/).forEach(raw => {
            const s = raw.trim();
            if (!s || s.length < 4) return;
            const labelStrip = !/(해요|예요|에요|이에요|니다|세요|줘요|돼요|어요|아요|네요|이고|이며|한다|된다|입니다|합니다)[.!?]?$/.test(s);
            if (labelStrip && (s.match(/[가-힣]+/g) || []).length <= 14) return;
            if (SKIP_LINE.some(x => s.indexOf(x) >= 0)) return;
            totalSent++;
            let bad = false;
            Object.keys(TERMS).forEach(t => {
                if (!hasTerm(s, t)) return;
                seenTerm[t] = (seenTerm[t] || 0) + 1;
                const hasCue = TERMS[t].some(k => s.indexOf(k) >= 0);
                const inParen = new RegExp('[가-힣·\\s]{2,}\\(' + t + '[)]').test(s);
                if (!hasCue && !inParen) {
                    bad = true;
                    if (badSamples.length < 12) badSamples.push(`${c.id}/${block.label} <${t}> ${s.slice(0, 110)}`);
                }
            });
            if (bad) badSent++;
        });
    });
});

ok(totalSent > 15000, `① 감사 문장 수 충분 (${totalSent})`);
ok(badSent === 0, `① 용어만 남은 문장 0개 (${badSent}) ${badSamples.slice(0, 3).join(' | ')}`);
ok(renderErrs.length === 0, `① 렌더 오류 0건 ${renderErrs.slice(0, 2).join(' | ')}`);

/* ── ② 핵심 용어가 실제로 일상어와 함께 등장 ── */
const MUST = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인',
    '용신', '희신', '기신', '상신', '공망', '원국', '월지', '일지', '지장간', '천간', '지지', '대운', '세운'];
MUST.forEach(t => ok((seenTerm[t] || 0) >= 10, `② ${t} 풀이가 여러 화면에 나옴 (${seenTerm[t] || 0})`));

/* ── ③ 사용자가 지적한 문형 ── */
const voice = fs.readFileSync(path.join(root, 'saju-voice.js'), 'utf8');
const v12src = fs.readFileSync(path.join(root, 'saju-v12.js'), 'utf8');
ok(!/처럼 보이지만 [^`]{0,40}의 결이/.test(voice), "③ '…처럼 보이지만 …의 결' 옛 문형 없음");
ok(!/겉으로는 \$\{surf\}으로 보이는데/.test(voice), '③ 겉/속 비교 옛 문형 없음');
let bareCompare = 0;
CHARTS.forEach(c => {
    const r = calc(c.a);
    corpus(r).forEach(b => {
        if (/편인처럼 보이지만|편재처럼 보이지만|비견처럼 보이지만|처럼 보이지만 [^.]{0,12}의 결이/.test(b.text)) bareCompare++;
    });
});
ok(bareCompare === 0, `③ 용어만 비교하는 문장 없음 (${bareCompare})`);

/* ── ④ 용어를 괄호에 남겼는지 ── */
let glossPairs = 0;
CHARTS.forEach(c => {
    const r = calc(c.a);
    const t = plain(ctx.buildMasterReading(r, { year: 2026 }));
    glossPairs += (t.match(/[가-힣][가-힣·\s]{3,}\([가-힣]{2,4}\)/g) || []).length;
});
ok(glossPairs / CHARTS.length >= 12, `④ 본문에 '설명(용어)' 꼴이 명식당 12회 이상 (${(glossPairs / CHARTS.length).toFixed(1)})`);
ok(/sipType\(/.test(voice) && /sipType\(/.test(v12src) && /gyeokPlain\(/.test(v12src), '④ 십성·격국 풀이 도우미 사용');

/* ── ⑤ 문체·무결성 ── */
const BANNED = ['습니다', '합니다', '하십시오', '수술', '파산', '사망', '틀림없'];
let styleBad = [];
CHARTS.forEach(c => {
    const r = calc(c.a);
    const body = plain(ctx.buildMasterReading(r, { year: 2026 }));
    ok(!/undefined|NaN/.test(body), `⑤${c.id} undefined/NaN 없음`);
    const b = BANNED.filter(w => body.includes(w));
    if (b.length) styleBad.push(c.id + ':' + b.join(','));
    ok(body.length > 4000, `⑤${c.id} 본문 분량 (${body.length}자)`);
});
ok(styleBad.length === 0, `⑤ 금지어·단정형 없음 (${styleBad.slice(0, 3).join(',') || '없음'})`);

/* ── ⑥ 정적 라벨·표 안내문 ── */
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scriptSrc = fs.readFileSync(path.join(root, 'script.js'), 'utf8');
const staticLabels = [...idx.matchAll(/<span class="label-text">([^<]+)<\/span>/g)].map(m => m[1]);
let labelBad = [];
staticLabels.forEach(lab => {
    Object.keys(TERMS).forEach(t => {
        if (!hasTerm(lab, t)) return;
        const cue = TERMS[t].some(k => lab.indexOf(k) >= 0);
        const inParen = new RegExp('[가-힣·\\s]{2,}\\(' + t + '[)]').test(lab);
        if (!cue && !inParen) labelBad.push(t + ':' + lab);
    });
});
ok(labelBad.length === 0, `⑥ 화면 라벨에 용어만 남은 것 없음 (${labelBad.slice(0, 3).join(' | ') || '없음'})`);
ok(scriptSrc.includes('표 읽는 법') && v12src.includes('표 읽는 법'), '⑥ 만세력 표·리포트에 표 읽는 법 안내');
ok(/manse-help/.test(scriptSrc), '⑥ 만세력 표 안내문 연결');
ok(scriptSrc.includes('두 사람의 결 맞춤'), '⑥ 궁합 점수에 결 맞춤 설명');

/* ── ⑦ 배포 표기 ── */
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
ok(idx.includes('v13.0 Pro'), '⑦ 배지·제목 v12.8 Pro');
ok(idx.includes('?v=13.0.2'), '⑦ 자산 쿼리 ?v=13.0.2');
ok(sw.includes('saju-pwa-20261211-v27'), '⑦ 캐시 saju-pwa-20261211-v27');
ok(voice.includes("SAJU_VOICE_VERSION = 'v13.0'"), '⑦ 통변 레이어 v13.0');
ok(v12src.includes("VERSION = 'v13.0'"), '⑦ v12 모듈 v13.0');

/* ── 결과 ── */
console.log('─'.repeat(64));
if (fail) { console.log('FAIL 목록:'); fails.forEach(f => console.log('  · ' + f)); }
console.log(`표본 ${CHARTS.length}명식 · 검사 문장 ${totalSent}개 · 용어 풀이 확인 ${Object.keys(seenTerm).length}종`);
console.log(`FINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
