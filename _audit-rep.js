/* ══════════════════════════════════════════════════════════════════════
   명리안 반복어 감사 — 개발용 측정기 (_verify-v126.js의 계산부를 그대로 쓴다)
   실행: node _audit-rep.js [--json]
   ══════════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = __dirname;
const ctx = { console, Date, Math, JSON, Number, String, Object, Array, RegExp, isFinite, isNaN, Set, Map };
ctx.window = ctx; ctx.global = ctx;
vm.createContext(ctx);
['saju-engine.js', 'saju-insight-data.js', 'myeongri-cheonganJiji.js', 'myeongri-ohaeng.js',
    'myeongri-sipsung.js', 'myeongri-janggan.js', 'myeongri-hapChung.js', 'myeongri-sinsal.js',
    'myeongri-daewunSeun.js', 'myeongri-myeongri-insight.js', 'saju-voice.js', 'saju-v12.js'].forEach(f => {
        vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
    });
const V = ctx.SajuV12;
const plain = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const calc = a => ctx.calculateSaju(...a);
const v121 = fs.readFileSync(path.join(root, '_verify-v121.js'), 'utf8');
const CHARTS = eval('[' + (v121.match(/const CHARTS = \[([\s\S]*?)\n\];/) || [, ''])[1] + ']');

function corpus(a) {
    const r = calc(a);
    const Y = 2026;
    const out = [];
    try { out.push(plain(ctx.buildMasterReading(r, { year: Y }))); } catch (e) { out.push('ERR master:' + e.message); }
    const add = (label, fn) => { try { const v = fn(); if (v) out.push(plain(v)); } catch (e) { } };
    add('profile', () => ctx.buildCharacterProfile(r).html);
    add('sipseong', () => ctx.buildSipseongReading(r, '식신').html);
    add('deep', () => ctx.buildMyeongriDeepReading(r).html || ctx.buildMyeongriDeepReading(r));
    add('cross', () => V.crossHTML(r, Y));
    add('yong', () => V.yongshinHTML(r));
    add('gs', () => V.gongmangSinsalHTML(r));
    add('struct', () => V.structureHTML(V.structures(r)));
    add('iljin', () => V.iljinHTML(V.iljin(r, '2026-12-11')));
    add('monthly', () => (ctx.getMonthlyFortunes(r, Y) || []).map(m => typeof m === 'string' ? m : (m.html || m.text || '')).join(' '));
    add('year', () => {
        let out = '';
        for (let y = Y; y < Y + 15; y++) {
            const yp = ctx.getIpchunYearPillar ? ctx.getIpchunYearPillar(y) : { ganIdx: 0, jiIdx: 0 };
            const f = ctx.generateYearFortune(r.pillars, r.dayGanIdx, r.dayPillar.jiIdx, y, yp.ganIdx, yp.jiIdx, false, r.hourKnown !== false, null);
            if (f) out += ' ' + [f.total, f.wealth, f.love, f.health, f.career, f.academic, f.money, f.luck, f.advice, f.elementNote, (f.jiRelations || []).join(' ')].join(' ');
        }
        return out;
    });
    add('dw', () => (r.daewoon.daewoons || []).slice(0, 3).map(d => ctx.generateDaewoonDescV2(d, r)).join(' '));
    add('gyeok', () => ctx.warmGyeokgukDesc(r.gyeokguk));
    add('ys', () => ctx.warmYongshinDesc(r));
    return out.join(' ');
}

const JOSA = ['이에요', '예요', '해요', '돼요', '세요', '아요', '어요', '여요', '네요', '에서', '에게', '부터', '까지', '처럼', '보다', '으로', '이라', '라고', '이고', '이며', '한테', '께서', '은', '는', '이', '가', '을', '를', '의', '에', '도', '만', '와', '과', '로', '나', '랑', '께', '야', '아', '여', '요'];
const FUNC = new Set(['이에요', '예요', '해요', '돼요', '이고', '이며', '있는', '없는', '하는', '하고', '해서', '하면', '한', '할', '수', '것', '때', '등', '그', '이', '저', '더', '잘', '안', '못', '위해', '대해', '통해', '그래서', '그러나', '하지만', '그리고']);
function core(w) {
    if (FUNC.has(w)) return '';
    for (const j of JOSA) if (w.length >= j.length + 1 && w.endsWith(j)) return w.slice(0, -j.length);
    return w;
}
const NGRAM_STOP = /^(이|그|저|것|수|때|더|잘|안|못|한|하는|있는|없는|같은|위해|대해|통해)$/;

function analyze(text) {
    const toks = (text.match(/[가-힣]+/g) || []).filter(t => t.length >= 2);
    const cores = toks.map(core).filter(t => t.length >= 2 && !FUNC.has(t));
    return { toks, cores };
}

const rows = [];
CHARTS.forEach(c => {
    const text = corpus(c.a);
    const { toks, cores } = analyze(text);
    const wc = new Map(); cores.forEach(w => wc.set(w, (wc.get(w) || 0) + 1));
    const ng = new Map();
    for (let n = 2; n <= 4; n++) for (let i = 0; i + n <= toks.length; i++) {
        const k = toks.slice(i, i + n).join(' ');
        ng.set(k, (ng.get(k) || 0) + 1);
    }
    rows.push({ id: c.id, n: toks.length, wc, ng });
});

const agg = new Map();
rows.forEach(r => r.wc.forEach((v, k) => { if (!agg.has(k)) agg.set(k, []); agg.get(k).push(v); }));
const scored = [...agg.entries()].map(([w, arr]) => ({
    w, avg: arr.reduce((a, b) => a + b, 0) / rows.length, max: Math.max(...arr), charts: arr.length
})).sort((a, b) => b.avg - a.avg).slice(0, 45);
const avgLen = rows.reduce((a, r) => a + r.n, 0) / rows.length;

console.log(`표본 ${rows.length}명식 · 한 명식 평균 ${Math.round(avgLen)}단어(어절)`);
console.log('\n# 상위 반복 어절(조사 제거) — 평균 / 최대');
scored.forEach(s => console.log(`  ${s.w.padEnd(8)} 평균 ${s.avg.toFixed(1).padStart(5)}  최대 ${String(s.max).padStart(3)}  (${s.charts}/${rows.length}명식)`));

const ngAgg = new Map();
rows.forEach(r => r.ng.forEach((v, k) => { if (!ngAgg.has(k)) ngAgg.set(k, []); ngAgg.get(k).push(v); }));
const ngTop = [...ngAgg.entries()].map(([w, arr]) => ({ w, max: Math.max(...arr), avg: arr.reduce((a, b) => a + b, 0) / rows.length, charts: arr.length }))
    .filter(x => x.max >= 2).sort((a, b) => b.max - a.max || b.avg - a.avg).slice(0, 40);
console.log('\n# 한 명식 안에서 반복되는 2~4어절 (최대 횟수 순)');
ngTop.forEach(s => console.log(`  ${String(s.max).padStart(2)}× ${s.w}`));

if (process.argv.includes('--json')) {
    fs.writeFileSync(path.join(root, '_audit-rep.json'), JSON.stringify({ avgLen, scored, ngTop }, null, 1));
    console.log('\n_audit-rep.json 저장');
}
