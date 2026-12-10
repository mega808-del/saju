/* ══════════════════════════════════════════════════════════════════════
   명리안 v12.7 Pro 용어 눈높이 감사 — 개발용 측정기 (프로덕션 코드 아님)
   실행: node _audit-jargon.js [--all]
   ─ 28명식의 화면 글(본문·카드·상세·월운·세운·대운·일진)을 렌더해
     문장마다 명리 용어가 '일상어 설명 없이' 홀로 쓰였는지 센다.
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
const plain = h => String(h).replace(/<table[\s\S]*?<\/table>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const calc = a => ctx.calculateSaju(...a);
const v121 = fs.readFileSync(path.join(root, '_verify-v121.js'), 'utf8');
const CHARTS = eval('[' + (v121.match(/const CHARTS = \[([\s\S]*?)\n\];/) || [, ''])[1] + ']');
CHARTS.push({ id: '가 균형2', a: [1988, 3, 21, 12, 'male', 'solar'] });
CHARTS.push({ id: '나 여명2', a: [1977, 9, 9, 18, 'female', 'solar'] });

/* ── 용어 사전: 용어 → (일상어 cue, 괄호 표기 허용) ──
   문장 안에 일상어 cue가 함께 있거나, 용어가 '설명(용어)' 꼴로 괄호에 있으면 통과. */
const TERMS = {
    '비견': ['내 몫', '내 이름', '독립', '내 힘'],
    '겁재': ['경쟁', '지인', '보증', '돈과 사람'],
    '식신': ['만들', '먹', '기술', '결과물'],
    '상관': ['말과 재주', '재주', '말', '표현'],
    '편재': ['큰돈', '큰 거래', '사업', '기회', '변동'],
    '정재': ['고정수입', '계약', '숫자', '자산'],
    '편관': ['압박', '책임', '압력'],
    '정관': ['직책', '절차', '조직', '자격'],
    '편인': ['연구', '기술', '혼자', '파고'],
    '정인': ['배움', '후원', '문서', '자격'],
    '비겁': ['내 힘', '경쟁', '몫'],
    '식상': ['재능', '표현', '결과물', '만들'],
    '재성': ['돈', '수입', '재물'],
    '관성': ['책임', '규율', '조직', '절차'],
    '인성': ['배움', '문서', '후원', '자격'],
    '용신': ['편하게', '도움', '살려', '처방'],
    '희신': ['받쳐', '받침', '도움', '옆에서'],
    '기신': ['거스르', '거슬', '줄일', '부담', '누르'],
    '상신': ['도와', '받쳐', '보완'],
    '구신': ['방해', '깨', '막'],
    '억부': ['힘의 균형', '힘', '강약'],
    '조후': ['온도', '한난', '계절', '덥', '춥'],
    '통관': ['막힌 다리', '다리', '이어'],
    '종격': ['세력을 따', '세력'],
    '공망': ['비어', '늦게', '빈 자리'],
    '해공': ['풀린', '붙어'],
    '충공': ['드러나', '사건'],
    '원국': ['여덟 글자', '사주 글자', '타고난'],
    '월지': ['태어난 달', '달', '계절', '직장', '사회'],
    '일지': ['배우자궁', '배우자', '내 자리', '일주'],
    '시지': ['자녀', '말년'],
    '년지': ['집안', '초년'],
    '일간': ['나를 뜻하는', '나', '내'],
    '지장간': ['속', '숨은', '안에'],
    '12운성': ['열두 단계', '단계', '기운이'],
    '신살': ['살', '기질', '성격'],
    '대운': ['10년', '십 년'],
    '세운': ['올해', '해', '한 해'],
    '월운': ['이 달', '달', '월'],
    '일진': ['날', '하루'],
    '궁합': ['서로', '두 사람', '결'],
    '신강': ['힘이 세', '힘이 센', '타고난 힘'],
    '신약': ['힘이 약', '부족', '타고난 힘'],
    '상신': ['격을 살려', '보완', '받쳐'],
    '제화': ['막힌', '풀', '보완', '정리'],
    '투간': ['겉으로 드러남', '드러나', '겉'],
    '미투간': ['속에만', '속'],
    '육친': ['가족', '인연', '자리'],
    '삼합': ['세 글자', '힘을 합'],
    '방합': ['한쪽으로', '뭉'],
    '반합': ['절반', '반쯤', '맞물', '붙는'],
    '자형': ['스스로', '자기'],
    '천간': ['겉', '바깥', '드러나'],
    '지지': ['속', '안쪽', '깔린'],
    '십성': ['성향', '열 가지'],
    '12운성': ['열두 단계', '단계'],
    '12신살': ['살', '기질']

};

function corpus(r) {
    const Y = 2026;
    const out = [];
    const add = (label, fn) => { try { const v = fn(); if (v) out.push({ label, text: plain(v) }); } catch (e) { out.push({ label, text: 'ERR ' + e.message }); errs.push(label + ': ' + e.message); } };
    add('master', () => ctx.buildMasterReading(r, { year: Y }));
    add('profile', () => (ctx.buildCharacterProfile(r) || {}).html);
    add('sipseong', () => ['비견','겁재','식신','상관','편재','정재','편관','정관','편인','정인'].map(k => {
        const s = ctx.buildSipseongReading(r, k);
        return s && s.items ? s.items.map(i => i.title ? '' : i.text).join(' ') : (s && s.html) || '';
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
    add('compat', () => { const r2 = calc([1992, 8, 8, 14, r.gender === 'male' ? 'female' : 'male', 'solar']); const c = ctx.calculateCompatibility(r, r2); return [c.desc, c.sipseongDesc].concat(c.jiDetails).join(' '); });
    add('print', () => { try { V.renderAll(r, { name: '손님' }, { year: Y }); return V.buildPrintHTML(); } catch (e) { return ''; } });
    add('gyeok', () => { const g = ctx.warmGyeokgukDesc(r.gyeokguk); return typeof g === 'string' ? g : g && g.text; });
    add('ys', () => { const y = ctx.warmYongshinDesc(r); return typeof y === 'string' ? y : y && y.text; });
    return out;
}

const flagged = new Map();
const errs = [];
let totalSent = 0, totalBad = 0;
CHARTS.forEach(c => {
    const r = calc(c.a);
    corpus(r).forEach(block => {
        block.text.split(/(?<=[.!?])\s+/).forEach(sent => {
            const s = sent.trim();
            if (!s || s.length < 4) return;
            /* 꼬리표만 나열된 줄(연도 칩·배지)은 문장으로 세지 않는다 */
            const labelStrip = !/(해요|예요|에요|이에요|니다|세요|줘요|돼요|어요|아요|네요|이고|이며|한다|된다|입니다|합니다)[.!?]?$/.test(s);
            if (labelStrip && (s.match(/[가-힣]+/g) || []).length <= 14) return;
            /* 용어 사전 줄(표 읽는 법)은 그 자체가 설명이므로 검사에서 뺀다 */
            if (s.indexOf('표 읽는 법') >= 0 || s.indexOf('성향 열 가지(십성)는') >= 0) return;
            totalSent++;
            let bad = false;
            Object.keys(TERMS).forEach(t => {
                /* 다른 낱말 안에 우연히 들어간 글자는 세지 않는다 (예: 메시지 속 '시지') */
                let hit = -1, from = 0;
                while (true) {
                    const k = s.indexOf(t, from);
                    if (k < 0) break;
                    const prev = k > 0 ? s[k - 1] : ' ';
                    if (!/[가-힣]/.test(prev)) { hit = k; break; }
                    from = k + t.length;
                }
                if (hit < 0) return;
                const cues = TERMS[t];
                const hasCue = cues.some(k => s.indexOf(k) >= 0);
                const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const inParen = new RegExp('[가-힣·\\s]{2,}\\(' + esc + '[)]').test(s);
                if (!hasCue && !inParen) {
                    bad = true;
                    const key = block.label + '|' + t;
                    if (!flagged.has(key)) flagged.set(key, { n: 0, samples: [] });
                    const f = flagged.get(key); f.n++;
                    if (f.samples.length < 2 && !f.samples.some(x => x.slice(0, 20) === s.slice(0, 20))) f.samples.push('<' + t + '> ' + s.slice(0, 190));
                }
            });
            if (bad) totalBad++;
        });
    });
});


/* ── 정적 화면 라벨(index.html)도 같은 기준으로 ── */
const idxSrc = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const staticLabels = [...idxSrc.matchAll(/<span class="label-text">([^<]+)<\/span>/g)].map(m => m[1]);
staticLabels.forEach(lab => {
    Object.keys(TERMS).forEach(t => {
        if (lab.indexOf(t) < 0) return;
        const prev = lab[lab.indexOf(t) - 1] || ' ';
        if (/[가-힣]/.test(prev)) return;
        const hasCue = TERMS[t].some(k => lab.indexOf(k) >= 0);
        const inParen = new RegExp('[가-힣·\\s]{2,}\\(' + t + '[)]').test(lab);
        if (!hasCue && !inParen) {
            const key = 'index|' + t;
            if (!flagged.has(key)) flagged.set(key, { n: 0, samples: [] });
            const f = flagged.get(key); f.n++;
            if (f.samples.length < 2) f.samples.push('<' + t + '> ' + lab);
        }
    });
});

const rows = [...flagged.entries()].sort((a, b) => b[1].n - a[1].n);
const show = process.argv.includes('--all') ? rows : rows.slice(0, 40);
console.log(`문장 ${totalSent}개 중 용어만 남은 문장 ${totalBad}개 · 결함 묶음 ${rows.length}개`);
if (errs.length) { console.log('렌더 오류:', errs.slice(0, 6)); process.exitCode = 1; }
show.forEach(([k, v]) => {
    console.log(`\n[${v.n}] ${k}`);
    v.samples.forEach(s => console.log('   · ' + s));
});
