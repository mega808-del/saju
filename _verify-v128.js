/* ══════════════════════════════════════════════════════════════════════
   명리안 v13.0 Pro 검증 — 추상적 '길' 비유 전수 구체화 (프로덕션 코드 아님)
   실행: node _verify-v128.js

   사용자 지적(#5198):
     "'길'이라는 비유(가야 할 길·막힌 길·버는 길)가 문장마다 나와서
      무슨 말인지 모르겠다. 문장마다 뜻에 맞는 구체적인 말로 바꿔라."

   ① 28명식 × 모든 화면(본문·3줄 총평·카드·상세·월운·세운·대운·일진·
      심화·궁합·리포트·만세력)을 실제로 렌더해 '길' 비유 0건
   ② 원본 5개 파일(saju-engine·saju-voice·saju-v12·script·
      myeongri-myeongri-insight)에서 옛 '길' 비유 문장 0건
   ③ 길(吉)·길흉·길신·길방·길살·반길반흉과 길다·길이(길이)·
      남길·옮길·생길 같은 정상 낱말은 그대로 보존
   ④ 바꾼 자리에 문장 뜻에 맞는 구체어가 실제로 들어갔는지
   ⑤ 문체·무결성 (해요체, undefined/NaN 없음, 렌더 오류 없음)
   ⑥ 배포 표기 v12.8 Pro · 캐시 v25 · 자산 13.0.1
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
const plain = h => String(h).replace(/<table[\s\S]*?<\/table>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const calc = a => ctx.calculateSaju(...a);

/* ── 표본: 기존 감사와 같은 28명식 ── */
const v121 = fs.readFileSync(path.join(root, '_verify-v121.js'), 'utf8');
const CHARTS = eval('[' + (v121.match(/const CHARTS = \[([\s\S]*?)\n\];/) || [, ''])[1] + ']');
CHARTS.push({ id: '가 균형2', a: [1988, 3, 21, 12, 'male', 'solar'] });
CHARTS.push({ id: '나 여명2', a: [1977, 9, 9, 18, 'female', 'solar'] });

/* ── '길' 낱말 판정 (감사기와 같은 기준) ──
   통과: 길(吉)·길흉·길신·길일·길방·길살·길한·반길반흉 / 길다·길게·길어(지) /
         남길·옮길·생길 (동사 어간 + -ㄹ) / 사람 사이의 길이 (length) / 홍길동 */
const ALLOW_WORD = /^(길흉|길신|길일|길방|길살|길한|길하다|길복|반길반흉|반길|길동|길다|길게|길고|길어|길러|길들이|길어지|길어진|길어서|길지|길든)/;
const VERB_GIL = /^(남|옮|생|열|만들|할|될|볼|갈|들|놓|살|알|몰)길/;
const HANJI_GIL = /반길반흉|길흉|길신|길일|길방|길살|길한|길하다|길복|길동/;
const LENGTH_PHRASE = ['사이의 길이', '관계의 길이', '길이를 정하는'];
function gilWords(sentence) {
    const out = [];
    const scan = String(sentence).replace(/길\(吉\)/g, '길복');
    const words = scan.match(/[가-힣]+/g) || [];
    words.forEach((w, i) => {
        let from = 0;
        while (true) {
            const k = w.indexOf('길', from);
            if (k < 0) break;
            from = k + 1;
            if (k > 0) {
                if (VERB_GIL.test(w)) continue;
                if (HANJI_GIL.test(w)) continue;
                out.push(w.slice(k)); continue;
            }
            if (ALLOW_WORD.test(w)) continue;
            /* 신살 카드의 '길(吉)' 배지 — 앞 낱말이 한자·귀인이면 표기 라벨이다 */
            if (w === '길' && (i > 0 && (/[\u4e00-\u9fff]/.test(words[i - 1]) || /귀인/.test(words[i - 1])))) continue;
            if (/^길이/.test(w) && LENGTH_PHRASE.some(p => scan.indexOf(p) >= 0)) continue;
            out.push(w);
        }
    });
    return out;
}

/* ── 실제 화면 글 모으기: 화면마다 코퍼스를 만든다 ── */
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

/* ── ① 28명식 전 화면 '길' 비유 0 ── */
let sentences = 0, badSentences = 0, badWords = 0;
const badSamples = [];
const renderErrs = [];
const seenBlocks = new Set();
let minBlocks = 999;
CHARTS.forEach(c => {
    const r = calc(c.a);
    const blocks = corpus(r);
    minBlocks = Math.min(minBlocks, blocks.filter(b => b.text.indexOf('ERR ') !== 0 && b.text.length > 20).length);
    blocks.forEach(block => {
        if (block.text.indexOf('ERR ') === 0) { renderErrs.push(c.id + '/' + block.label + ': ' + block.text.slice(0, 60)); return; }
        seenBlocks.add(block.label);
        block.text.split(/(?<=[.!?])\s+/).forEach(raw => {
            const s = raw.trim();
            if (!s || s.length < 4) return;
            sentences++;
            const hits = gilWords(s);
            if (!hits.length) return;
            badSentences++; badWords += hits.length;
            if (badSamples.length < 8) badSamples.push(`${c.id}/${block.label} <${hits.join('+')}> ${s.slice(0, 120)}`);
        });
    });
});

/* 정적 화면(index.html) 본문·라벨도 같은 기준 */
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const staticText = plain(idx.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' '));
const staticHits = gilWords(staticText);
if (staticHits.length) {
    badSentences++; badWords += staticHits.length;
    badSamples.push('index.html <' + staticHits.join('+') + '> ' + staticText.slice(0, 120));
}

ok(sentences > 15000, `① 감사 문장 수 충분 (${sentences})`);
ok(minBlocks >= 18, `① 명식마다 렌더된 화면 블록 18개 이상 (최소 ${minBlocks})`);
['master', 'cross', 'yong', 'gs', 'struct', 'iljin', 'detail', 'monthly', 'year', 'dw', 'manse', 'compat', 'print']
    .forEach(l => ok(seenBlocks.has(l), `① 화면 '${l}' 렌더 확인`));
ok(renderErrs.length === 0, `① 렌더 오류 0건 ${renderErrs.slice(0, 2).join(' | ')}`);
ok(badSentences === 0, `① '길' 비유 문장 0개 (${badSentences}문장/${badWords}낱말) ${badSamples.slice(0, 2).join(' | ')}`);
ok(staticHits.length === 0, `① 정적 화면 '길' 비유 0개 (${staticHits.join(',') || '없음'})`);

/* ── ② 원본 5개 파일에서 옛 '길' 비유 문장 0 ── */
const SRC = {
    'saju-engine.js': fs.readFileSync(path.join(root, 'saju-engine.js'), 'utf8'),
    'saju-voice.js': fs.readFileSync(path.join(root, 'saju-voice.js'), 'utf8'),
    'saju-v12.js': fs.readFileSync(path.join(root, 'saju-v12.js'), 'utf8'),
    'script.js': fs.readFileSync(path.join(root, 'script.js'), 'utf8'),
    'myeongri-myeongri-insight.js': fs.readFileSync(path.join(root, 'myeongri-myeongri-insight.js'), 'utf8')
};
const OLD = [
    '먹고살 길을 여는', '새로운 길도 열어야', '자기 연마가 당신의 길입니다',
    '새로운 길을 만들어내는', '길을 개척하는', '복록이 따르는 길을 걷게',
    '남다른 길을 가는', '전부 잃는 길이다', '남과 다른 길을 가는',
    '돌아갈 길을 찾아내는', '스스로 길을 만드는', '빠져나갈 길이 보이지',
    '길이 묻힌다', '길을 내는 안목', '벌어들이는 길은'
];
Object.keys(SRC).forEach(f => {
    OLD.forEach(t => ok(SRC[f].indexOf(t) < 0, `② ${f}: 옛 문장 없음 '${t}'`));
});

/* ── ③ 정상 낱말 보존 (길(吉)·길흉·길이·길다 계열) ── */
const joined = Object.values(SRC).join('\n');
const KEEP = {
    '길흉': 8, '길신': 3, '길방': 2, '길살': 2, '길(吉)': 2, '반길반흉': 4, '길한': 1,
    '관계의 길이': 1, '사람 사이의 길이': 1, '길어': 3, '길게': 1, '남길': 2, '옮길': 3, '생길': 4
};
Object.keys(KEEP).forEach(t => {
    const n = (joined.split(t).length - 1);
    ok(n >= KEEP[t], `③ '${t}' 보존 (${n}건 ≥ ${KEEP[t]})`);
});
ok(/key: 'gil', label: '길\(吉\)', short: '길'/.test(SRC['saju-engine.js']), '③ 판정 등급 길(吉) 라벨 보존');
ok(/kind: '길'/.test(SRC['saju-engine.js']) && /kind: '길'/.test(SRC['saju-v12.js']), '③ 신살 종류 길(吉) 라벨 보존');

/* ── ④ 바꾼 자리에 문장 뜻에 맞는 구체어 ── */
const REPL = {
    'saju-engine.js': ['밥벌이를 여는 힘', '새 일을 벌이는 쪽', '가장 확실한 밑천입니다', '새로운 방법을 찾아내는',
        '일자리를 만들어 가는', '재물과 명예를 함께 쌓는 인생', '분야를 깊이 파는 지적 인생', '전부 잃는 선택이다',
        '분야를 파고드는 통찰력', '꺾인 곳에서 다른 방법을 찾는', '스스로 일거리를 만드는', '풀어낼 실마리가 보이지',
        '발이 빠져 앞으로 나가기 어렵다'],
    'saju-voice.js': ['판을 짜는 안목', '벌어들이는 수입원은']
};
Object.keys(REPL).forEach(f => REPL[f].forEach(t => ok(SRC[f].indexOf(t) >= 0, `④ ${f}: 구체어 '${t}'`)));
ok(new Set(REPL['saju-engine.js']).size === REPL['saju-engine.js'].length, '④ 같은 구체어를 기계적으로 재사용하지 않음');
const renderedAll = CHARTS.map(c => corpus(calc(c.a)).map(b => b.text).join(' ')).join(' ');
ok(renderedAll.indexOf('밥벌이를 여는 힘') >= 0, '④ 화면에 식신 구체어(밥벌이) 반영');

/* ── ⑤ 문체·무결성 ── */
let styleBad = [], emptyBad = [];
CHARTS.forEach(c => {
    const r = calc(c.a);
    const body = plain(ctx.buildMasterReading(r, { year: 2026 }));
    if (/undefined|NaN/.test(body)) emptyBad.push(c.id);
    if (/습니다|합니다|하십시오/.test(body)) styleBad.push(c.id);
    ok(body.length > 4000, `⑤${c.id} 본문 분량 (${body.length}자)`);
});
ok(emptyBad.length === 0, `⑤ undefined/NaN 없음 (${emptyBad.join(',') || '없음'})`);
ok(styleBad.length === 0, `⑤ 단정형(습니다·합니다) 없음 (${styleBad.join(',') || '없음'})`);

/* ── ⑥ 배포 표기 ── */
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
ok(idx.indexOf('v13.0 Pro') >= 0, '⑥ 배지·제목 v12.8 Pro');
ok(idx.indexOf('?v=13.0.1') >= 0 && idx.indexOf('?v=12.7.0') < 0, '⑥ 자산 쿼리 ?v=13.0.1');
ok(sw.indexOf('saju-pwa-20261211-v26') >= 0 && sw.indexOf('saju-pwa-20261211-v23') < 0, '⑥ 캐시 v25');
ok(SRC['saju-voice.js'].indexOf("SAJU_VOICE_VERSION = 'v13.0'") >= 0, '⑥ 통변 레이어 v13.0');
ok(SRC['saju-v12.js'].indexOf("VERSION = 'v13.0'") >= 0, '⑥ v12 모듈 v13.0');

/* ── 결과 ── */
console.log('─'.repeat(64));
if (fail) { console.log('FAIL 목록:'); fails.forEach(f => console.log('  · ' + f)); }
console.log(`표본 ${CHARTS.length}명식 · 검사 문장 ${sentences}개 · 렌더 화면 ${seenBlocks.size}종`);
console.log(`FINAL: PASS ${pass} / FAIL ${fail}`);
process.exit(fail ? 1 : 0);
