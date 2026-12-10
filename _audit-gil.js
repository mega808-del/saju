/* ══════════════════════════════════════════════════════════════════════
   명리안 v12.8 Pro '길' 비유 감사 — 개발용 측정기 (프로덕션 코드 아님)
   실행: node _audit-gil.js [--all]
   ─ 28명식의 화면 글(본문·카드·상세·월운·세운·대운·일진·궁합·리포트)을
     실제로 렌더해, '길'이 길(吉)·길이(길다)·'옮길/남길/생길' 같은 다른
     낱말이 아니라 '가야 할 길·막힌 길'의 비유로 쓰인 곳만 센다.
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
const plain = h => String(h).replace(/<table[\s\S]*?<\/table>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const calc = a => ctx.calculateSaju(...a);
const v121 = fs.readFileSync(path.join(root, '_verify-v121.js'), 'utf8');
const CHARTS = eval('[' + (v121.match(/const CHARTS = \[([\s\S]*?)\n\];/) || [, ''])[1] + ']');
CHARTS.push({ id: '가 균형2', a: [1988, 3, 21, 12, 'male', 'solar'] });
CHARTS.push({ id: '나 여명2', a: [1977, 9, 9, 18, 'female', 'solar'] });

/* ── '길' 낱말 판정 ──
   통과(비유 아님):
     길(吉)·길흉·길신·길일·길방·길살·길한·반길반흉 …  (명리 길흉)
     길다·길게·길고·길어(지)·길러·길들이 …             (길이가 길다)
     남길·옮길·생길·열길 …                              (동사 어간 + -ㄹ)
     사람 사이의 길이·관계의 길이 …                     (길이 = length)
   걸림(비유): 낱말 자체가 길/길을/길은/길로/길에/길이(경로)/길부터 …
     또는 앞 낱말이 막힌·새·다른·이·그·맞는·버는·풀리는 … + 길 */
const ALLOW_WORD = /^(길흉|길신|길일|길방|길살|길한|길하다|길복|반길반흉|반길|길동|길다|길게|길고|길어|길러|길들이|길어지|길어진|길어서|길지|길든)/;
/* 동사 어간 + -ㄹ (남길·옮길·생길·남길수록 …) 과 길(吉) 복합어 */
const VERB_GIL = /^(남|옮|생|열|만들|할|될|볼|갈|들|놓|살|알|몰)길/;
const HANJI_GIL = /반길반흉|길흉|길신|길일|길방|길살|길한|길하다|길복|길동/;
const LENGTH_PHRASE = ['사이의 길이', '관계의 길이', '길이를 정하는'];
function gilWords(sentence) {
    const out = [];
    /* '길(吉)'은 명리 길흉 표기 — 낱말 경계에서 '길'만 떼어내지 않도록 '길복'으로 바꿔 둔다 */
    const scan = String(sentence).replace(/길\(吉\)/g, '길복');
    const words = scan.match(/[가-힣]+/g) || [];
    words.forEach((w, i) => {
        let from = 0;
        while (true) {
            const k = w.indexOf('길', from);
            if (k < 0) break;
            from = k + 1;
            const tail = w.slice(k);
            if (k > 0) {                       // 낱말 중간의 '길' — 남길·옮길·생길·길흉 등
                if (VERB_GIL.test(w)) continue;
                if (HANJI_GIL.test(w)) continue;
                out.push(tail); continue;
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

const flagged = new Map();
const errs = [];
let sentences = 0, badSentences = 0, badWords = 0;
CHARTS.forEach(c => {
    const r = calc(c.a);
    corpus(r).forEach(block => {
        if (block.text.indexOf('ERR ') === 0) { errs.push(c.id + '/' + block.label + ': ' + block.text.slice(0, 60)); return; }
        block.text.split(/(?<=[.!?])\s+/).forEach(raw => {
            const s = raw.trim();
            if (!s || s.length < 4) return;
            sentences++;
            const hits = gilWords(s);
            if (!hits.length) return;
            badSentences++;
            badWords += hits.length;
            hits.forEach(w => {
                const key = block.label + '|' + w;
                if (!flagged.has(key)) flagged.set(key, { n: 0, samples: [] });
                const f = flagged.get(key); f.n++;
                if (f.samples.length < 2 && !f.samples.some(x => x.slice(0, 24) === s.slice(0, 24))) {
                    f.samples.push('[' + c.id + '] ' + s.slice(0, 200));
                }
            });
        });
    });
});

/* ── 정적 화면 라벨·폼 안내문도 같은 기준으로 ── */
const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const staticText = plain(idx.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' '));
const staticHits = gilWords(staticText);
if (staticHits.length) {
    badWords += staticHits.length; badSentences++;
    const key = 'index.html|' + staticHits.join(',');
    flagged.set(key, { n: staticHits.length, samples: ['[정적 화면] ' + staticText.slice(0, 160)] });
}

const rows = [...flagged.entries()].sort((a, b) => b[1].n - a[1].n);
const show = process.argv.includes('--all') ? rows : rows.slice(0, 40);
console.log(`28명식 · 문장 ${sentences}개 · '길' 비유 문장 ${badSentences}개 · 낱말 ${badWords}개 · 묶음 ${rows.length}개`);
if (errs.length) { console.log('렌더 오류:', errs.slice(0, 6)); process.exitCode = 1; }
show.forEach(([k, v]) => {
    console.log(`\n[${v.n}] ${k}`);
    v.samples.forEach(s => console.log('   · ' + s));
});
if (!rows.length) console.log('✔ 비유로 쓰인 \'길\' 0건');
