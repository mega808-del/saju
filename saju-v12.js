/* ═══════════════════════════════════════════════════════════════════════
   명리안 — v12.8 Pro 「명리 용어 눈높이 풀이 · 구체어 문장」 모듈
   -------------------------------------------------------------------
   기존 saju-engine.js 의 계산값(원국·대운·세운·12운성·십성·조후 등)은
   그대로 쓰고, 그 위에 통변 층만 얹는다. 계산 기준과 표·설정·
   PIN·문체는 건드리지 않는다.

   ① 원국 × 대운 × 세운 3중 교차 (천간합충 · 지지 육합/삼합/반합/방합/충/형/파/해)
   ② 용신 입체 판정 (억부 · 조후 · 통관 + 희신·기신)
   ③ 공망(일주·년주) · 실전 길흉살 · 12운성 궁성 결합
   ④ 현업용 실무 (대운·세운 클릭 상세, 일진 날짜 보기, 상담 메모, A4 리포트)
   ⑤ 격국 성패·제화 구조 판정 + 챗GPT 복사 데이터 확장

   프로덕션 코드. 개인정보는 어떤 형태로도 넣지 않는다.
   ═══════════════════════════════════════════════════════════════════════ */
(function (global) {
'use strict';

const VERSION = 'v13.1';
/* ★ v12.9: 12운성 이름 한 글자(양·사·묘·절)는 다른 뜻으로 읽히기 쉬워 화면에 뜻을 함께 적는다 */
const WUN_GLOSS = {
    '장생': '(새로 시작)', '목욕': '(단장·정리)', '관대': '(갓 갖춘 자리)', '건록': '(내 몫의 땅)',
    '제왕': '(기운의 절정)', '쇠': '(기운이 줄어듦)', '병': '(기운이 시듦)', '사': '(기운이 멈춤)',
    '묘': '(창고에 넣음)', '절': '(끊겼다 이어짐)', '태': '(새싹이 배어 있음)', '양': '(養·보살핌)'
};
const DOC = global.document || null;

/* ────────────────────────────────────────────────
   0. 기본 자료
   ──────────────────────────────────────────────── */
const OH = ['wood', 'fire', 'earth', 'metal', 'water'];
const OHN = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
const OHF = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };
const OHH = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };

const GAN_HAP = { '甲': '己', '己': '甲', '乙': '庚', '庚': '乙', '丙': '辛', '辛': '丙', '丁': '壬', '壬': '丁', '戊': '癸', '癸': '戊' };
/* 천간합은 순서와 무관하게 한 쌍이다 — 합화 오행도 쌍으로 찾는다. */
const GAN_HAP_TABLE = [
    { pair: ['甲', '己'], hwa: 'earth' }, { pair: ['乙', '庚'], hwa: 'metal' },
    { pair: ['丙', '辛'], hwa: 'water' }, { pair: ['丁', '壬'], hwa: 'wood' },
    { pair: ['戊', '癸'], hwa: 'fire' }
];
function hapHwa(a, b) {
    const row = GAN_HAP_TABLE.find(r => r.pair.includes(a) && r.pair.includes(b));
    return row ? row.hwa : null;
}
const GAN_CHUNG = { '甲': '庚', '庚': '甲', '乙': '辛', '辛': '乙', '丙': '壬', '壬': '丙', '丁': '癸', '癸': '丁' };

const SAMHAP = [
    { branches: ['寅', '午', '戌'], ohaeng: 'fire', name: '寅午戌 화 삼합' },
    { branches: ['申', '子', '辰'], ohaeng: 'water', name: '申子辰 수 삼합' },
    { branches: ['亥', '卯', '未'], ohaeng: 'wood', name: '亥卯未 목 삼합' },
    { branches: ['巳', '酉', '丑'], ohaeng: 'metal', name: '巳酉丑 금 삼합' }
];
const BANGHAP = [
    { branches: ['寅', '卯', '辰'], ohaeng: 'wood', name: '동방 목 방합' },
    { branches: ['巳', '午', '未'], ohaeng: 'fire', name: '남방 화 방합' },
    { branches: ['申', '酉', '戌'], ohaeng: 'metal', name: '서방 금 방합' },
    { branches: ['亥', '子', '丑'], ohaeng: 'water', name: '북방 수 방합' }
];
const YUK_HAP_PAIRS = [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']];
const YUK_CHUNG_PAIRS = [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']];
const HYEONG_GROUPS = [['寅', '巳', '申'], ['丑', '戌', '未'], ['子', '卯']];
const JA_HYEONG = ['辰', '午', '酉', '亥'];
const PA_PAIRS = [['子', '酉'], ['午', '卯'], ['寅', '亥'], ['巳', '申'], ['辰', '丑'], ['戌', '未']];
const HAE_PAIRS = [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']];
const WONGJIN_PAIRS = [['子', '未'], ['丑', '午'], ['寅', '酉'], ['卯', '申'], ['辰', '亥'], ['巳', '戌']];

const REL_KOR = { hap: '육합(六合)', chung: '충(沖)', hyeong: '형(刑)', pa: '파(破)', hae: '해(害)', banhap: '반합(半合)', jahyeong: '자형(自刑)' };
const REL_SHORT = { hap: '합', chung: '충', hyeong: '형', pa: '파', hae: '해', banhap: '반합', jahyeong: '자형' };

const PALACES = [
    { key: '년주', ganPos: '년간', jiPos: '년지', domain: '조상과 초년', life: '집안 배경과 어린 시절' },
    { key: '월주', ganPos: '월간', jiPos: '월지', domain: '부모·직장·사회', life: '직장과 사회 활동' },
    { key: '일주', ganPos: '일간', jiPos: '일지', domain: '본인·배우자·거주', life: '내 몸과 마음, 배우자, 사는 집' },
    { key: '시주', ganPos: '시간', jiPos: '시지', domain: '자식·말년·결실', life: '자녀와 결과물, 노후' }
];

const EVENT_BY_REL = {
    chung: [
        '맡고 있던 자리나 관계가 한 번에 바뀌어요',
        '이사·이직·교체처럼 자리를 옮기는 일이 생겨요',
        '오래 붙잡고 있던 것을 손에서 놓게 돼요',
        '정해 둔 판이 뒤집혀 처음부터 다시 짜야 해요'
    ],
    hap: [
        '사람과 돈이 붙어서 쉽게 끊지 못해요',
        '계약이나 인연이 오래 이어져요',
        '새 인연이 붙어 내 생활에 자리를 잡아요',
        '묶인 만큼 책임도 같이 늘어나요'
    ],
    hyeong: [
        '말과 서류에서 트집이 잡혀요',
        '절차와 규칙 문제로 관청이나 회사에 다녀올 일이 생겨요',
        '가까운 사이의 말실수가 사고로 번져요',
        '일의 순서가 꼬여 같은 일을 두 번 하게 돼요'
    ],
    pa: [
        '가까운 사이에서 돈과 신뢰가 깨져요',
        '정해 둔 약속이 어긋나 처음부터 다시 맞춰야 해요',
        '믿었던 사람과 결이 갈라져요',
        '이미 기울인 일이 중간에서 끊겨요'
    ],
    hae: [
        '은근한 손해와 배신이 반복돼요',
        '뒤에서 새는 지출과 오해가 생겨요',
        '도와준 사람에게 서운한 일을 겪어요',
        '말하지 않은 것이 오해로 커져요'
    ],
    banhap: [
        '조건이 문서로 확정돼야 일이 커지고, 구두 약속만으로는 중간에 힘이 빠져요',
        '반쯤 붙은 인연이라 확정을 서두르면 중간에 흔들려요'
    ],
    jahyeong: [
        '같은 자리에서 스스로를 긁어 고민이 길어져요',
        '같은 실수를 반복하며 마음을 졸여요'
    ]
};

/* 해요체 세운 십성 문장 (엔진의 습니다체 표를 그대로 쓰지 않는다) */
const V12_YEAR_PLAIN = {
    '비견': '내 이름이 앞서는', '겁재': '돈과 사람이 뒤섞이는', '식신': '기술로 결과물이 남는',
    '상관': '말과 재주가 드러나는', '편재': '큰돈이 드나드는', '정재': '계약과 고정수입이 굳는',
    '편관': '책임이 무겁게 얹히는', '정관': '자격과 직책이 확정되는', '편인': '문서와 기술이 값을 갖는',
    '정인': '배움과 후원이 붙는'
};
const V12_YEAR_SIP = {
    '비견': '같이 쓰는 돈과 지분은 시작 전에 정하고, 내 이름으로 남는 일 하나를 끝내세요.',
    '겁재': '지인 부탁과 보증은 "일주일 뒤에 답한다"로 미루세요. 그 한 주가 손실을 막아요.',
    '식신': '만들던 것 하나를 끝내 수입으로 바꾸고, 식사 시간은 고정하세요.',
    '상관': '발언이 문서로 남으니 계약 문구를 직접 읽고, 회의 발언은 절반으로 줄이세요.',
    '편재': '확장은 숫자를 확인한 뒤 절반만 하고, 담보는 늘리지 마세요.',
    '정재': '확정된 일을 오래 끌고 가고, 수입은 자동이체로 묶으세요.',
    '편관': '업무 범위를 문서로 정하고, 검진 날짜를 먼저 잡으세요.',
    '정관': '절차와 기록을 갖춘 사람이 인정을 받으니, 제출 서류는 마감 사흘 전에 끝내세요.',
    '편인': '확정되지 않은 제안은 답장하지 말고 하나만 깊게 파세요.',
    '정인': '도움은 받되 결정과 서명은 직접 하고, 배운 것을 자격으로 바꾸세요.'
};

const V12_YONG_TEXT = {
    yong: '도움이 되는 기운이 들어오는 운이에요. 막혀 있던 일은 지금 풀고, 미뤄 둔 계약은 이 안에 체결하세요.',
    hee: '받쳐 주는 힘이 들어오는 운이에요. 하던 일은 넓혀도 되지만, 지출은 지금 그대로 두세요.',
    gi: '거스르는 기운이 들어오는 운이에요. 새 계약·보증·투자를 멈추고 정리와 점검부터 하세요.',
    gi_weak: '거스르는 기운이 살짝 섞인 운이에요. 결정 전에 금액과 조건을 한 번 더 확인하고 움직이세요.',
    jung: '밀어 주는 힘도 누르는 힘도 크지 않은 운이에요. 새로 벌이지 말고 하던 일의 마감을 앞당겨 끝내세요.'
};

/* ────────────────────────────────────────────────
   1. 작은 도구들
   ──────────────────────────────────────────────── */
function J(word, base) {
    try { return global.josaOf ? global.josaOf(word, base) : base; } catch (e) { return base; }
}
/* v12.7 — 용어 눈높이 도우미 (엔진 사전을 쓰고, 없으면 원래 말을 그대로 둔다) */
function sipT(n) { return typeof sipType === 'function' ? sipType(n) : n; }
function sipP(n, s) { return typeof sipPlain === 'function' ? sipPlain(n, s) : n; }
function grpP(g, s) { return typeof groupPlain === 'function' ? groupPlain(g, s) : g; }
function posP(p, s) { return typeof posPlain === 'function' ? posPlain(p, s) : p; }
function relP(t, s) { return typeof relPlain === 'function' ? relPlain(t, s) : (REL_KOR[t] || t); }
function fitP(k) { return typeof fitPlain === 'function' ? fitPlain(k) : ''; }
/* 관계 이름을 짧은 태그로 — 이름만 보고는 뜻을 모르므로 괄호에 뜻을 붙인다 */
const REL_TAG = { hap: '合·묶임', chung: '沖·부딪힘', hyeong: '刑·긁힘', pa: '破·틀어짐', hae: '害·샘', banhap: '半合·절반', jahyeong: '自刑·자기긁힘' };
function relTag(t) { return REL_TAG[t] || REL_SHORT[t] || t; }
const POS_SHORT = { '년지': '집안·초년', '월지': '직장·사회', '일지': '나·배우자', '시지': '자녀·말년', '년간': '집안 겉', '월간': '직장 겉', '일간': '나', '시간': '자녀 겉' };
function posShort(p) { return POS_SHORT[p] ? `${p}(${POS_SHORT[p]})` : p; }
function whereP(w) {
    if (w === '대운') return '10년 흐름(대운)';
    if (w === '세운') return '올해(세운)';
    if (w === '일주') return '나와 배우자 자리(일주)';
    if (w === '월주') return '직장·사회 자리(월주)';
    if (w === '년주') return '집안·초년 자리(년주)';
    if (w === '시주') return '자녀·말년 자리(시주)';
    if (w === '지지 쌍') return '속(지지)의 짝';
    return posP(w);
}
function basisP(b) {
    const map = {
        '일간 기준': '나(일간) 기준', '년간 기준': '집안 겉(년간) 기준', '일주 기준': '나·배우자(일주) 기준', '년주 기준': '집안·초년(년주) 기준', '월주 기준': '직장·사회(월주) 기준', '시주 기준': '자녀·말년(시주) 기준',
        '간지': '겉·속 짝', '지지 쌍': '속(지지) 짝',
        '일지·월지에 걸린 쌍': '나·배우자와 직장에 걸린 짝', '일주·년주·월주·시주 간지': '네 기둥의 겉·속 짝'
    };
    return map[b] || b;
}
function ganOf(name) { return (global.GANS || []).find(g => g.name === name) || null; }
function jiOf(name) { return (global.JIJIS || []).find(j => j.name === name) || null; }
function ganName(i) { return (global.GANS[i] || {}).name || ''; }
function jiName(i) { return (global.JIJIS[i] || {}).name || ''; }
function ganOh(i) { return (global.GANS[i] || {}).ohaeng || 'earth'; }
function jiOh(i) { return (global.JIJIS[i] || {}).ohaeng || 'earth'; }
function ganLab(i) { const g = global.GANS[i] || {}; return `${g.name}(${g.hangul || ''})`; }
function jiLab(i) { const j = global.JIJIS[i] || {}; return `${j.name}(${j.hangul || ''})`; }
function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function josaJi(name, base) { const j = jiOf(name); return J(j ? j.hangul : '', base); }
function pick(arr, seed) {
    if (!Array.isArray(arr) || !arr.length) return '';
    const n = Math.abs(Number(seed) || 0);
    return arr[n % arr.length];
}
function seedOf() {
    let s = 7;
    for (let i = 0; i < arguments.length; i++) {
        const t = String(arguments[i] == null ? '' : arguments[i]);
        for (let k = 0; k < t.length; k++) s = (s * 31 + t.charCodeAt(k)) % 9973;
    }
    return s;
}
function hourKnown(result) { return result && result.hourKnown !== false; }
function activePillars(result) { return result.pillars.slice(0, hourKnown(result) ? 4 : 3); }

/* 육합/삼합/방합으로 '묶이는' 관계인지 (해공 판정용) */
function isBindingPair(a, b) {
    if (a === b) return false;
    if (YUK_HAP_PAIRS.some(p => p.includes(a) && p.includes(b))) return true;
    return SAMHAP.some(g => g.branches.includes(a) && g.branches.includes(b)) ||
        BANGHAP.some(g => g.branches.includes(a) && g.branches.includes(b));
}
function isChungPair(a, b) {
    return a !== b && YUK_CHUNG_PAIRS.some(p => p.includes(a) && p.includes(b));
}
function pairIn(list, a, b) {
    if (!a || !b || a === b) return false;
    return list.some(p => p.includes(a) && p.includes(b));
}

/* ────────────────────────────────────────────────
   2. 관계 판정 (천간 · 지지)
   ──────────────────────────────────────────────── */
function stemRelation(aName, bName) {
    if (!aName || !bName || aName === bName) return null;
    if (GAN_HAP[aName] === bName) {
        return { type: 'hap', hwa: hapHwa(aName, bName) };
    }
    if (GAN_CHUNG[aName] === bName) return { type: 'chung', hwa: null };
    return null;
}

function branchRelations(aIdx, bIdx) {
    const a = jiName(aIdx), b = jiName(bIdx);
    if (!a || !b) return [];
    const out = [];
    if (a === b) {
        if (JA_HYEONG.includes(a)) out.push({ type: 'jahyeong' });
        return out;
    }
    if (pairIn(YUK_HAP_PAIRS, a, b)) out.push({ type: 'hap' });
    if (pairIn(YUK_CHUNG_PAIRS, a, b)) out.push({ type: 'chung' });
    if (HYEONG_GROUPS.some(g => g.includes(a) && g.includes(b))) out.push({ type: 'hyeong' });
    if (pairIn(PA_PAIRS, a, b)) out.push({ type: 'pa' });
    if (pairIn(HAE_PAIRS, a, b)) out.push({ type: 'hae' });
    if (!out.length && global.checkBanhap && global.checkBanhap(aIdx, bIdx) === 'banhap') out.push({ type: 'banhap' });
    return out;
}

/* ────────────────────────────────────────────────
   3. 용신 입체 판정 — 억부 · 조후 · 통관
   ──────────────────────────────────────────────── */
function yongshin(result) {
    const yd = result.yongshinData || {};
    const counts = result.ohaengCount || {};
    const eokbu = yd.yongshinOhaeng || OH[0];
    const heeshin = yd.heeshinOhaeng || eokbu;
    const gisin = (global.getGisinOhaeng && global.getGisinOhaeng(result.dayGan, !!yd.isStrong, yd)) || [];
    const jong = yd.jonggyeok || null;

    let johu = { need: null, level: 'balance', key: 'mild_neutral', text: '' };
    try { johu = global.getJohu(result) || johu; } catch (e) { /* 조후 계산 실패는 무시 */ }

    /* 조후용신 우선순위: 한난이 극단이고 그 기운이 없거나 흔적뿐이면 조후가 급하다.
       ★ v12.1: 종격 경향이면 세력을 따르는 처방이 먼저라 조후·통관을 용신으로 세우지 않는다. */
    let priority = '억부';
    let priorityText = '';
    if (jong) {
        priority = '종격';
        priorityText = `${jong.label}이에요. ${jong.text} 이 구조에서는 몸의 온도(조후)와 막힌 다리(통관)보다 세력을 따르는 쪽을 먼저 봐요.`;
    } else if (johu.need) {
        const have = counts[johu.need] || 0;
        const eokbuHave = counts[eokbu] || 0;
        /* ★ v12.1: 한난을 고르는 기운이 이 사주에서는 기신 쪽이면 조후를 앞세우지 않는다. */
        const johuIsGisin = gisin.includes(johu.need);
        if (johuIsGisin) {
            priorityText = `계절의 한기를 ${OHN[johu.need]}${J(OHN[johu.need], '으로')} 고르는 것이 전통 처방이지만, 이 사주에서는 ${OHN[johu.need]}${J(OHN[johu.need], '이')} 이 사주를 거스르는 기운(기신) 쪽이에요. 그래서 몸의 온기·햇빛처럼 생활에서만 쓰고, 일과 계약을 넓히는 데는 쓰지 않아요.`;
        } else if (have === 0) {
            priority = '조후';
            priorityText = `사주에 ${OHN[johu.need]} 기운이 아예 없어 추위와 더위(한난)부터 풀어야 해요. 그래서 ${OHN[johu.need]}${J(OHN[johu.need], '을')} 먼저 쓰고, 힘의 균형(억부) 처방은 그다음에 둬요.`;
        } else if (have === 1 && johu.level === 'hidden' && eokbuHave >= 3) {
            priority = '조후';
            priorityText = `겨울·여름의 기운이 세고 ${OHN[johu.need]}${J(OHN[johu.need], '은')} 속에 숨은 글자(지장간)에만 있어요. 겉으로 드러난 처방보다 ${OHN[johu.need]}${J(OHN[johu.need], '을')} 꺼내 쓰는 쪽이 급해요.`;
        } else {
            priorityText = `기운의 균형(억부)이 먼저이고, ${OHN[johu.need]}${J(OHN[johu.need], '은')} 계절의 한난을 고르는 보조 처방으로 함께 봐요.`;
        }
    } else {
        priorityText = '한난이 한쪽으로 치우치지 않아 몸의 온도(조후)보다 힘의 균형(억부)과 일의 틀(격국)을 중심으로 봐요.';
    }

    /* 통관용신: 서로 극하는 두 오행이 각각 2자 이상으로 맞서고, 사이를 이어 줄 오행이 없을 때 */
    const CONTROL_PAIRS = [[0, 2], [1, 3], [2, 4], [3, 0], [4, 1]]; // [극하는 쪽, 극을 당하는 쪽]
    let tonggwan = null;
    let tonggwanText = '';
    let bestGap = 0;
    if (!jong) CONTROL_PAIRS.forEach(([ci, di]) => {
        const c = OH[ci], d = OH[di], bridge = OH[(ci + 1) % 5];
        const cc = counts[c] || 0, dc = counts[d] || 0, bc = counts[bridge] || 0;
        if (cc >= 2 && dc >= 2 && bc <= 1) {
            const gap = Math.min(cc, dc) * 10 - bc;
            if (gap > bestGap) {
                bestGap = gap;
                tonggwan = bridge;
                tonggwanText = `${OHN[c]} ${cc}자와 ${OHN[d]} ${dc}자가 정면으로 맞서는데 사이를 이어 줄 ${OHN[bridge]}${J(OHN[bridge], '은')} ${bc === 0 ? '한 자도 없어요' : bc + '자뿐이에요'}. ${OHN[bridge]}${J(OHN[bridge], '을')} 끼워 넣어야 ${OHN[c]}${J(OHN[c], '과')} ${OHN[d]}${J(OHN[d], '이')} 부딪치지 않고 일이 매끄럽게 풀려요.`;
            }
        }
    });
    if (!tonggwan) tonggwanText = jong ? '세력을 따라가는 구조(종격)라 막힌 다리(통관)보다 세력을 따르는 쪽을 먼저 봐요.' : '서로 맞서는 두 오행이 뚜렷하지 않아 막힌 다리(통관)처방은 따로 세우지 않아요.';

    const yongSet = { [eokbu]: true };
    if (tonggwan) yongSet[tonggwan] = true;
    if (priority === '조후' && johu.need) yongSet[johu.need] = true;

    const gisinSet = {};
    gisin.forEach(o => { gisinSet[o] = true; });

    /* 희신 보강 — 단, 기신으로 이미 잡힌 오행을 희신으로 덮지 않는다. */
    const heeSet = { [heeshin]: true };
    if (!jong && !yongSet[heeshin] && johu.need && !yongSet[johu.need] && !gisinSet[johu.need]) heeSet[johu.need] = true;

    return {
        eokbu, heeshin, gisin, johu, tonggwan, jong,
        priority, priorityText, tonggwanText,
        yongSet, heeSet, gisinSet,
        johuText: johu.text || '',
        labels: {
            eokbu: jong ? `종격용신 ${OHN[eokbu]}(${OHH[eokbu]})` : `억부용신 ${OHN[eokbu]}(${OHH[eokbu]})`,
            johu: johu.need ? `조후용신 ${OHN[johu.need]}(${OHH[johu.need]})` : '조후용신 없음(한난 균형)',
            tonggwan: tonggwan ? `통관용신 ${OHN[tonggwan]}(${OHH[tonggwan]})` : '통관용신 없음'
        }
    };
}

/* 오행 하나가 이 사주에서 어떤 처방인지 */
function fitOfOhaeng(st, oh) {
    if (st.yongSet[oh]) return 'yong';
    if (st.heeSet[oh]) return 'hee';
    if (st.gisinSet[oh]) return 'gi';
    return 'jung';
}
function fitKeyFromScore(score) {
    if (score >= 3) return 'yong';
    if (score >= 1) return 'hee';
    if (score <= -3) return 'gi';
    if (score <= -1) return 'gi_weak';
    return 'jung';
}
const FIT_LABEL = { yong: '용신운', hee: '희신운', gi: '기신운', gi_weak: '주의운', jung: '중립운' };

function fitOfGanji(result, ganIdx, jiIdx) {
    const st = yongshin(result);
    const score = { yong: 2, hee: 1, gi: -2, jung: 0 }[fitOfOhaeng(st, ganOh(ganIdx))] +
        { yong: 2, hee: 1, gi: -2, jung: 0 }[fitOfOhaeng(st, jiOh(jiIdx))];
    const key = fitKeyFromScore(score);
    return { key, label: FIT_LABEL[key], text: V12_YONG_TEXT[key], score, state: st };
}

function dwFit(result, dw) { return fitOfGanji(result, dw.ganIdx, dw.jiIdx); }
function yearFit(result, year) {
    const sp = global.getIpchunYearPillar(year);
    return fitOfGanji(result, sp.ganIdx, sp.jiIdx);
}

/* ────────────────────────────────────────────────
   4. 공망 — 일주 기준 · 년주 기준 · 해공
   ──────────────────────────────────────────────── */
/* 60갑자 6순(旬)마다 비는 지지 두 개 — 旬空 */
function gongmangIdx(ganIdx, jiIdx) {
    let idx = 0;
    for (let i = 0; i < 60; i++) {
        if (i % 10 === ganIdx && i % 12 === jiIdx) { idx = i; break; }
    }
    const start = Math.floor(idx / 10) * 10;
    return [(start % 12 + 10) % 12, (start % 12 + 11) % 12];
}

function gongmang(result) {
    const dayGm = gongmangIdx(result.dayPillar.ganIdx, result.dayPillar.jiIdx);
    const yearGm = gongmangIdx(result.yearPillar.ganIdx, result.yearPillar.jiIdx);
    const dayNames = dayGm.map(i => jiName(i));
    const yearNames = yearGm.map(i => jiName(i));

    const natalHits = [];
    activePillars(result).forEach((p, i) => {
        if (dayNames.includes(jiName(p.jiIdx))) natalHits.push({ pos: PALACES[i].jiPos, palace: PALACES[i].key, ji: jiName(p.jiIdx), basis: '일주' });
        else if (yearNames.includes(jiName(p.jiIdx))) natalHits.push({ pos: PALACES[i].jiPos, palace: PALACES[i].key, ji: jiName(p.jiIdx), basis: '년주' });
    });

    const others = activePillars(result).map(p => jiName(p.jiIdx));
    const resolved = [];   // 해공(合으로 풀림)
    const activated = [];  // 충공(沖으로 현실화)
    natalHits.forEach(h => {
        const bind = others.filter(o => o !== h.ji && isBindingPair(o, h.ji));
        const clash = others.filter(o => o !== h.ji && isChungPair(o, h.ji));
        if (bind.length) resolved.push({ ji: h.ji, with: bind, palace: h.palace });
        if (clash.length) activated.push({ ji: h.ji, with: clash, palace: h.palace });
    });

    return {
        day: { branches: dayNames, labels: dayNames.map(n => `${n}(${(jiOf(n) || {}).hangul || ''})`) },
        year: { branches: yearNames, labels: yearNames.map(n => `${n}(${(jiOf(n) || {}).hangul || ''})`) },
        natalHits, resolved, activated
    };
}

/* 특정 지지가 공망에 드는지 + 해공 여부 */
function gongmangCheck(result, jiIdx, otherBranches) {
    const gm = gongmang(result);
    const name = jiName(jiIdx);
    const inDay = gm.day.branches.includes(name);
    const inYear = gm.year.branches.includes(name);
    if (!inDay && !inYear) return { hit: false, kind: null, text: '' };
    const pool = (otherBranches || []).map(b => (typeof b === 'number' ? jiName(b) : b)).filter(x => x && x !== name);
    const bind = pool.filter(o => isBindingPair(o, name));
    const clash = pool.filter(o => isChungPair(o, name));
    let kind = 'gong';
    let text = `${jiLab(jiIdx)}${J(jiLab(jiIdx), '이')} ${inDay ? '일주' : '년주'} 기준 공망에 들어요. 그 자리의 일은 결과가 늦게 오거나 형태가 바뀌어 현실에 나타나요.`;
    if (bind.length) {
        kind = 'hae';
        text = `${jiLab(jiIdx)}${J(jiLab(jiIdx), '이')} 비어 있는 자리(공망)지만 ${bind.join('·')}${josaJi(bind[bind.length - 1], '과')} 합을 이뤄 채워져요. 비어 있던 자리에 사람과 돈이 붙어 실제 일이 돼요(해공).`;
    } else if (clash.length) {
        kind = 'chung';
        text = `${jiLab(jiIdx)}${J(jiLab(jiIdx), '이')} 비어 있는 자리(공망)인데 ${clash.join('·')}의 부딪히는 충(沖)을 받아요. 비어 있던 일이 사건으로 현실에 드러나요(충공).`;
    }
    return { hit: true, kind, text };
}

/* ────────────────────────────────────────────────
   5. 3중 교차 — 원국 × 대운 × 세운
   ──────────────────────────────────────────────── */
function daewoonOfYear(result, year) {
    if (!result.daewoon || !Array.isArray(result.daewoon.daewoons)) return null;
    return result.daewoon.daewoons.find(d => year >= d.startYear && year <= d.endYear) || null;
}

function seunOf(year) {
    const sp = global.getIpchunYearPillar(year);
    return { year, ganIdx: sp.ganIdx, jiIdx: sp.jiIdx, ganji: `${ganName(sp.ganIdx)}${jiName(sp.jiIdx)}`, ganjiKor: `${(global.GANS[sp.ganIdx] || {}).hangul || ''}${(global.JIJIS[sp.jiIdx] || {}).hangul || ''}` };
}

function layerShort(layer) { return String(layer == null ? '' : layer).replace('세운', '올해').replace('대운', '10년'); }

function layerWord(layer) {
    const a = String(layer).indexOf('세운') >= 0, b = String(layer).indexOf('대운') >= 0;
    if (a && b) return '올해와 10년 흐름에서 들어오는';
    if (a) return '올해 들어오는';
    return '10년 흐름에서 들어오는';
}

function stemHitText(layer, ganA, partnerPos, ganB, palace, type, hwa, fitKey, st, idx) {
    const bGanName = ganName(ganB);
    const A = ganLab(ganA), B = ganLab(ganB);
    const seed = seedOf(layer, ganA, ganB, type);
    /* 카드 머리에 '올해 午(오) × 사주 년간 甲(갑)'이 이미 적혀 있으니, 본문은 자리와 결과만 말한다 */
    const k = Number(idx) || 0;
    const where = pick([`${palace.domain} 자리`, `${palace.domain} 몫`, `${palace.domain} 쪽`, `${palace.domain} 안`], seed + k);
    const own = pick(['사주의', '여덟 글자의', '태어난', '처음부터 지닌'], k);
    if (type === 'hap') {
        const hwaTxt = hwa ? ` ${OHH[hwa]}(${OHN[hwa]})` : '';
        const hwaFit = hwa && st ? fitOfOhaeng(st, hwa) : 'jung';
        const hwaNote = hwa && hwaFit === 'gi' ? ` 합해서 생긴 ${OHN[hwa]} 기운이 기신이라, 묶인 일이 편하기보다 부담으로 남아요.`
            : hwa && (hwaFit === 'yong' || hwaFit === 'hee') ? ` 합해서 생긴 ${OHN[hwa]} 기운이 이 사주에 도움이 되어, 묶인 만큼 이득이 남아요.` : '';
        return `${own} ${B}${J((ganOf(bGanName) || {}).hangul || '', '과')} 합해${hwaTxt}로 묶여요. ${where}에서 사람과 일이 붙어, 끊으려 해도 인연이 남아요.${hwaNote}`;
    }
    const ev = pick(EVENT_BY_REL.chung, seedOf(layer, ganA, ganB) + k * 3);
    const clash = pick(['정면으로 부딪쳐요', '서로 밀어내요', '충으로 맞서요'], k);
    return `${own} ${B}${J((ganOf(bGanName) || {}).hangul || '', '과')} ${clash}. ${where}에서 ${ev}.`;
}

function branchHitText(layer, partnerPos, jiA, jiB, types, palace, fitKey, idx) {
    const rel = types.map(t => REL_SHORT[t]).join('·');
    const main = types[0] || 'hap';
    const seed = seedOf(layer, partnerPos, jiA, jiB, rel);
    const k = Number(idx) || 0;
    const ev = pick(EVENT_BY_REL[main] || EVENT_BY_REL.hap, seed + k * 3);
    const where = pick([`${palace.domain} 자리`, `${palace.domain} 몫`, `${palace.domain} 쪽`, `${palace.domain} 안`], seed + k);
    const own = pick(['사주의', '여덟 글자의', '태어난', '처음부터 지닌'], k);
    const verb = /hap/.test(main) ? '맞물려요' : (main === 'chung' || main === 'pa' ? '부딪혀요' : '얽혀요');
    return `${own} ${jiLab(jiB)}${J((global.JIJIS[jiB] || {}).hangul || '', '과')} ${rel}${J(rel, '으로')} ${verb}. ${where}에서 ${ev}.`;
}

function groupScan(entries) {
    const found = [];
    [...SAMHAP.map(g => ({ ...g, kind: '삼합' })), ...BANGHAP.map(g => ({ ...g, kind: '방합' }))].forEach(g => {
        const hits = entries.filter(e => g.branches.includes(e.jiName));
        const uniq = [...new Set(hits.map(e => e.jiName))];
        if (uniq.length >= 2) {
            found.push({
                kind: g.kind, name: g.name, ohaeng: g.ohaeng, members: g.branches,
                present: uniq,
                layers: hits.map(e => `${e.layer}:${e.jiName}`),
                complete: uniq.length >= 3,
                fromNatal: uniq.filter(n => hits.some(e => e.layer === '원국' && e.jiName === n)).length
            });
        }
    });
    return found;
}

function groupText(g) {
    const oh = `${OHN[g.ohaeng]}(${OHH[g.ohaeng]})`;
    const layerWords = [...new Set(g.layers.map(l => l.split(':')[0]).map(l => l === '원국' ? '타고난 원국' : l === '대운' ? '10년 흐름(대운)' : l === '세운' ? '올해(세운)' : l))].join('·');
    const members = g.members.map(n => `${n}(${(jiOf(n) || {}).hangul || ''})`).join('·');
    const onlyNatal = g.layers.every(l => l.indexOf('원국:') === 0);
    if (g.complete) {
        if (onlyNatal) {
            return g.kind === '삼합'
                ? `사주 글자 안에서 ${members} 세 글자가 모두 모여 ${oh} 삼합이 이미 완성돼 있어요. 태어날 때부터 ${OHN[g.ohaeng]} 기운이 한 덩어리로 서 있어, 그 분야의 일이 크게 벌어지고 크게 마무리되는 사람이에요.`
                : `사주 글자 안에서 ${members} 세 글자가 다 모여 한쪽으로 뭉치는 ${oh} 방합이 이미 완성돼 있어요. 한 방향으로 힘이 쏠리는 사주라, 밀어붙이는 힘이 센 대신 끝에 정리하는 습관이 필요해요.`;
        }
        if (g.kind === '삼합') {
            return `${layerWords}에서 ${members} 세 글자가 모두 모여 ${oh} 삼합이 완성돼요. 그동안 따로 놀던 일이 하나로 붙어 ${OHN[g.ohaeng]} 기운이 한꺼번에 커져요. 이 흐름 동안 그 분야에서 크게 움직일 자리가 생겨요.`;
        }
        return `${layerWords}에서 ${members} 세 글자가 다 모여 한쪽으로 뭉치는 ${oh} 방합이 완성돼요. 한 방향으로 기운이 쏠려 일이 크게 밀리는 대신, 끝에는 한 번 정리해야 해요.`;
    }
    return '';
}

function cross(result, year) {
    const P = activePillars(result);
    const dw = daewoonOfYear(result, year);
    const seun = seunOf(year);
    const st = yongshin(result);
    const yf = fitOfGanji(result, seun.ganIdx, seun.jiIdx);

    const stemHits = [];
    const branchHits = [];

    /* 세운 · 대운 vs 원국 — 같은 글자가 같은 자리에 걸리면 '세운·대운'으로 묶어 한 번만 쓴다. */
    function scan(layerLabel, ganIdx, jiIdx, layerFit) {
        P.forEach((p, i) => {
            const srel = stemRelation(ganName(ganIdx), ganName(p.ganIdx));
            if (srel) {
                const key = [PALACES[i].ganPos, ganIdx, p.ganIdx, srel.type].join('|');
                const prev = stemHits.find(h => h.key === key);
                if (prev) { if (prev.layers.indexOf(layerLabel) < 0) prev.layers.push(layerLabel); }
                else stemHits.push({
                    key, layers: [layerLabel], partner: PALACES[i].ganPos, palace: PALACES[i].key,
                    type: srel.type, hwa: srel.hwa, fit: layerFit.key,
                    aGan: ganIdx, bGan: p.ganIdx
                });
            }
            const rels = branchRelations(jiIdx, p.jiIdx);
            if (rels.length) {
                const types = rels.map(r => r.type);
                const key = [PALACES[i].jiPos, jiIdx, p.jiIdx, types.join('+')].join('|');
                const prev = branchHits.find(h => h.key === key);
                if (prev) { if (prev.layers.indexOf(layerLabel) < 0) prev.layers.push(layerLabel); }
                else branchHits.push({
                    key, layers: [layerLabel], partner: PALACES[i].jiPos, palace: PALACES[i].key,
                    types, main: types[0], fit: layerFit.key,
                    aJi: jiIdx, bJi: p.jiIdx
                });
            }
        });
    }
    scan('세운', seun.ganIdx, seun.jiIdx, yf);
    let df = null;
    if (dw) {
        df = fitOfGanji(result, dw.ganIdx, dw.jiIdx);
        scan('대운', dw.ganIdx, dw.jiIdx, df);
    }
    stemHits.forEach((h, i) => {
        h.layer = h.layers.join('·');
        const order = h.layers.indexOf('세운') >= 0 ? 1 : 0;
        const fitKey = h.fit;
        h.text = stemHitText(h.layer, h.aGan, h.partner, h.bGan, PALACES.find(p => p.ganPos === h.partner), h.type, h.hwa, fitKey, st, i);
    });
    branchHits.forEach((h, i) => {
        h.layer = h.layers.join('·');
        h.text = branchHitText(h.layer, h.partner, h.aJi, h.bJi, h.types, PALACES.find(p => p.jiPos === h.partner), h.fit, i);
    });

    /* 대운 ↔ 세운 */
    const dwSeun = { stem: null, branch: null };
    if (dw) {
        const srel = stemRelation(ganName(seun.ganIdx), ganName(dw.ganIdx));
        if (srel) {
            dwSeun.stem = { type: srel.type, hwa: srel.hwa, text: `올해의 글자 ${ganLab(seun.ganIdx)}${J(ganLab(seun.ganIdx), '이')} 10년 흐름의 글자 ${ganLab(dw.ganIdx)}${J((ganOf(ganName(dw.ganIdx)) || {}).hangul || '', '과')} ${srel.type === 'hap' ? '합으로 묶여요' : '정면으로 부딪쳐요'}. 10년의 큰 흐름과 올해의 색이 ${srel.type === 'hap' ? '같은 방향으로 겹쳐요' : '서로 당겨요'}.` };
        }
        const rels = branchRelations(seun.jiIdx, dw.jiIdx);
        if (rels.length) {
            dwSeun.branch = { types: rels.map(r => r.type), text: `올해의 글자 ${jiLab(seun.jiIdx)}${J(jiLab(seun.jiIdx), '이')} 10년 흐름의 글자 ${jiLab(dw.jiIdx)}${J((jiOf(jiName(dw.jiIdx)) || {}).hangul || '', '과')} ${rels.map(r => relPlain(r.type, year + rels.length)).join('·')}으로 얽혀요. 10년의 판과 올해의 사건이 같은 자리에서 만나요.` };
        }
    }

    /* 삼합·방합 완성 스캔 */
    const entries = [];
    P.forEach((p, i) => entries.push({ layer: '원국', jiName: jiName(p.jiIdx) }));
    if (dw) entries.push({ layer: '대운', jiName: jiName(dw.jiIdx) });
    entries.push({ layer: '세운', jiName: jiName(seun.jiIdx) });
    const groups = groupScan(entries);

    /* 공망 — 세운·대운 지지 */
    const gm = gongmang(result);
    const natalNames = P.map(p => jiName(p.jiIdx));
    const seunGm = gongmangCheck(result, seun.jiIdx, natalNames.concat(dw ? [jiName(dw.jiIdx)] : []));
    const dwGm = dw ? gongmangCheck(result, dw.jiIdx, natalNames.concat([jiName(seun.jiIdx)])) : { hit: false };

    /* ★ 패치 2순위 D: 세운·대운 배지와 따로 놀 표준 총운 등급을 한번에 구한다. yearGradeInfo가 없으면(null) 기존대로 돌아가 화면이 깨지지 않는다. */
    let yGrade = null;
    try {
        if (typeof global.yearGradeInfo === 'function') {
            yGrade = global.yearGradeInfo(result.pillars, result.dayGanIdx, year, seun.ganIdx, seun.jiIdx, result.hourKnown !== false, dw || null);
        }
    } catch (e) { yGrade = null; }

    return {
        year, seun, dw, dwSeun, yGrade,
        seunSipseong: global.calcSipseong(result.dayGanIdx, seun.ganIdx),
        seunWunseong: global.calc12Wunseong(result.dayGanIdx, seun.jiIdx),
        seunFit: yf, dwFit: df,
        stemHits, branchHits, groups,
        gongmang: gm, seunGm, dwGm,
        yong: st
    };
}

/* 교차 결과 → 핵심 통변 문단 (최대 4문장) */
function crossNarrative(result, cr) {
    const paras = [];
    const sip = cr.seunSipseong;
    let s1 = `${cr.year}년은 ${cr.seun.ganjiKor} 해이고, ${sipT(sip)} 기운이 들어오는 해예요. ${V12_YEAR_SIP[sip] || ''}`;
    if (cr.dw) s1 += ` 지금은 ${cr.dw.ganjiKor} 10년(${cr.dw.startYear}~${cr.dw.endYear}년) 안이고, 이 흐름은 ${fitP(cr.dwFit.key)}이에요. ${cr.dwFit.text}`;
    if (cr.yGrade) s1 += ` 이 해를 하나로 묶으면 표준 총운은 ${cr.yGrade.meta.label}이에요.`;
    paras.push(s1);

    const strong = cr.branchHits.find(h => h.main === 'chung' || h.main === 'hyeong' || h.main === 'pa' || h.main === 'hae') ||
        cr.branchHits.find(h => h.main === 'hap' || h.main === 'banhap');
    if (strong) paras.push(strong.text);

    const groupLine = cr.groups.filter(g => g.complete).map(groupText).filter(Boolean)[0];
    if (groupLine) paras.push(groupLine);

    if (cr.seunGm && cr.seunGm.hit) paras.push(`올해 세운을 보면, ${cr.seunGm.text}`);

    const closeLine = strong && (strong.main === 'chung' || strong.main === 'pa')
        ? '옮기고 바꾸는 일은 순서를 정해 하나씩 처리하고, 계약서와 금액은 서명 전에 한 번 더 확인하세요.'
        : strong && strong.main === 'hyeong'
            ? '말과 서류에서 트집이 잡히기 쉬우니 구두 약속을 문서로 남기고, 감정이 올라올 때는 하루를 두세요.'
            : cr.seunFit.key === 'gi'
                ? '거스르는 기운이 들어오는 해예요(기신). 그래서 새로 벌이기보다 이미 가진 것을 정리하고 지키는 편이 이득이에요.'
                : (cr.yGrade && cr.yGrade.grade === 'hyung')
                    ? '총운이 흉(凶)인 해예요. 받쳐 주는 기운(희신)이 들어와도 부딪히는 자리(충)와 10년 흐름(대운)이 먼저 작동하니, 새로 벌이기보다 지키는 쪽으로 가세요.'
                    : '기회가 보이는 일은 미루지 말고, 수익과 책임의 범위를 문서로 확정해 두세요.';
    paras.push(closeLine);
    return paras;
}

/* ────────────────────────────────────────────────
   6. 실전 길흉살 · 12운성 궁성
   ──────────────────────────────────────────────── */
const V12_SINSAL = {
    '천을귀인': { hanja: '天乙貴人', kind: '길', text: '막힌 일이 사람의 손에서 풀리는 살이에요. 서류·소개·연결로 위기를 넘기니, 막히면 혼자 풀지 말고 아는 사람에게 먼저 물어보세요.' },
    '문창귀인': { hanja: '文昌貴人', kind: '길', text: '글과 말로 인정받는 살이에요. 시험·기획·강의에서 결과가 남으니, 배운 것을 글로 남기세요.' },
    '학당귀인': { hanja: '學堂貴人', kind: '길', text: '배우고 가르치는 자리에서 힘이 나는 살이에요. 자격과 연구로 신분이 바뀌니, 올해 안에 자격 하나를 따 두세요.' },
    '백호대살': { hanja: '白虎大殺', kind: '주의', text: '힘이 한꺼번에 터지는 살이에요. 급한 성질을 다스리면 위기에서 남이 못 하는 일을 해내요. 대신 운전과 운동은 천천히 하고, 몸에 이상이 느껴지면 미루지 말고 검진하세요.' },
    '괴강살': { hanja: '魁罡殺', kind: '주의', text: '결단이 빠르고 사람을 끄는 힘이 센 살이에요. 혼자 밀어붙이면 조직에서 부딪히니, 결정 전에 한 사람 검토를 거치세요.' },
    '양인살': { hanja: '陽刃殺', kind: '주의', text: '추진력이 칼날처럼 서 있는 살이에요. 기술과 전문성에 쓰면 권한이 되고, 감정에 쓰면 충돌이 돼요. 화가 날 때는 결정을 하루 미루세요.' },
    '원진살': { hanja: '怨嗔殺', kind: '주의', text: '이유 없이 서로 서운해하는 살이에요. 가까운 사이일수록 거리와 돈을 분명히 하세요. 서운한 말은 그 자리에서 짧게 꺼내세요.' },
    '귀문관살': { hanja: '鬼門關殺', kind: '주의', text: '신경이 예민하고 직관이 강한 살이에요. 확인하지 않은 의심이 관계를 먼저 끊으니, 묻고 넘기세요.' }
};
const CHEONEUL = { '甲': ['丑', '未'], '戊': ['丑', '未'], '庚': ['丑', '未'], '乙': ['子', '申'], '己': ['子', '申'], '丙': ['亥', '酉'], '丁': ['亥', '酉'], '辛': ['寅', '午'], '壬': ['卯', '巳'], '癸': ['卯', '巳'] };
const MUNCHANG = { '甲': ['巳'], '乙': ['午'], '丙': ['申'], '丁': ['酉'], '戊': ['申'], '己': ['酉'], '庚': ['亥'], '辛': ['子'], '壬': ['寅'], '癸': ['卯'] };
const HAKDANG = { '甲': ['亥'], '乙': ['午'], '丙': ['寅'], '丁': ['酉'], '戊': ['寅'], '己': ['酉'], '庚': ['巳'], '辛': ['子'], '壬': ['申'], '癸': ['卯'] };
const BAEKHO = ['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑'];
const GOEGANG = ['庚辰', '庚戌', '壬辰', '壬戌', '戊戌', '戊辰'];
const YANGIN = { '甲': '卯', '丙': '午', '戊': '午', '庚': '酉', '壬': '子' };

function positionsOf(pillars, targetNames) {
    const out = [];
    pillars.forEach((p, i) => {
        if (targetNames.includes(jiName(p.jiIdx))) out.push(PALACES[i].jiPos);
    });
    return out;
}

function sinsal(result) {
    const P = activePillars(result);
    const dayGanName = result.dayGan.name;
    const yearGanName = result.yearPillar.gan.name;
    const list = [];
    const push = (name, where, basis) => {
        if (!where.length) return;
        const meta = V12_SINSAL[name];
        if (!meta) return;
        if (list.some(x => x.name === name)) return;
        list.push({ name, hanja: meta.hanja, kind: meta.kind, text: meta.text, where, basis: basis || '' });
    };

    push('천을귀인', positionsOf(P, CHEONEUL[dayGanName] || []), '일간 기준');
    if (!list.some(x => x.name === '천을귀인')) {
        const byYear = positionsOf(P, CHEONEUL[yearGanName] || []);
        if (byYear.length) {
            list.push({ name: '천을귀인', hanja: '天乙貴人', kind: '길', text: V12_SINSAL['천을귀인'].text, where: byYear, basis: '년간 기준' });
        }
    }
    push('문창귀인', positionsOf(P, MUNCHANG[dayGanName] || []), '일간 기준');
    push('학당귀인', positionsOf(P, HAKDANG[dayGanName] || []), '일간 기준');

    const baekhoWhere = [];
    P.forEach((p, i) => { if (BAEKHO.includes(`${p.gan.name}${p.ji.name}`)) baekhoWhere.push(PALACES[i].key); });
    push('백호대살', baekhoWhere, '일주·년주·월주·시주 간지');

    const goegangWhere = [];
    P.forEach((p, i) => { if (GOEGANG.includes(`${p.gan.name}${p.ji.name}`)) goegangWhere.push(PALACES[i].key); });
    push('괴강살', goegangWhere, '간지');

    if ((ganOf(dayGanName) || {}).yinyang === 'yang') {
        push('양인살', positionsOf(P, [YANGIN[dayGanName]]).filter(Boolean), '일간 기준');
    }

    /* 원진·귀문 — 같은 여섯 쌍을 보되, 일지·월지에 걸린 쪽을 귀문으로 따로 본다 */
    const wongjin = [];
    const gwimun = [];
    for (let i = 0; i < P.length; i++) {
        for (let k = i + 1; k < P.length; k++) {
            const a = jiName(P[i].jiIdx), b = jiName(P[k].jiIdx);
            if (pairIn(WONGJIN_PAIRS, a, b)) {
                const pair = `${PALACES[i].jiPos}·${PALACES[k].jiPos}`;
                wongjin.push(pair);
                if (i === 2 || k === 2 || i === 1 || k === 1) gwimun.push(pair);
            }
        }
    }
    push('원진살', wongjin, '지지 쌍');
    push('귀문관살', gwimun, '일지·월지에 걸린 쌍');

    return list;
}

/* 12운성 — 엔진 계산값(calc12Wunseong)은 그대로 쓰고, 화면 문장만 해요체로 새로 쓴다. */
const V12_WUN = {
    '장생': '새로 시작하는 힘이 붙는 단계예요. 새 일은 첫 달에 작게라도 시작하면 살아나요.',
    '목욕': '몸을 씻고 단장하는 단계예요. 새 사람을 만나기 전에 보이는 것부터 정리하세요.',
    '관대': '옷을 갖춰 입고 나서는 단계예요. 맡을 일이 생기면 범위를 문서로 확인하고 시작하세요.',
    '건록': '제 몫의 땅을 받은 단계예요. 내 힘으로 버는 구조라, 맡긴 일은 중간 점검 날짜를 정하세요.',
    '제왕': '힘이 가장 높은 단계예요. 밀어붙이는 힘이 세니, 결정 전에 한 사람 검토를 거치세요.',
    '쇠': '기운이 줄어드는 단계예요. 새 일은 하나만 남기고 나머지는 정리 목록에 올리세요.',
    '병': '기운이 시드는 단계예요. 일정을 20% 줄이고 잠을 먼저 채우세요.',
    '사': '기운이 멈춘 단계예요. 끝낼 일 목록을 만들고 이번 주에 하나씩 지우세요.',
    '묘': '기운을 창고에 넣은 단계예요. 해지·정산·취소 서류를 이번 달 안에 끝내세요.',
    '절': '기운이 끊겼다가 다시 이어지는 단계예요. 이전 방식을 그대로 쓰면 막히니, 순서를 바꿔 보세요.',
    '태': '새 생명이 배어 있는 단계예요. 계획을 밖에 말하지 말고 준비물부터 채우세요.',
    '양': '낳을 준비를 마친 단계예요. 도움은 받되 결정과 서명은 직접 하세요.'
};

const PALACE_WUN_TEXT = {
    년주: ['어린 시절과 집안 배경에서 이 기질이 먼저 드러나요.', '집안 분위기와 자라난 환경에 이 결이 배어 있어요.', '초년의 경험이 이 성향을 먼저 만들어 냈어요.'],
    월주: ['사회에 나가 일하는 방식에서 이 기질이 드러나요.', '직장과 사회 활동에서 이 결이 그대로 나와요.', '일할 때의 태도가 이 성향을 닮아 있어요.'],
    일주: ['내 몸과 마음, 배우자와의 관계에서 이 기질이 드러나요.', '가까운 사람 앞에서 이 결이 가장 선명해져요.', '배우자와 사는 방식에서 이 성향이 그대로 묻어나요.'],
    시주: ['자녀와 후배, 말년의 생활에서 이 기질이 드러나요.', '후배와 자녀를 대하는 태도에 이 결이 남아요.', '말년의 생활 방식이 이 성향을 따라가요.']
};

function wunseongPalaces(result) {
    const P = activePillars(result);
    const out = [];
    const seen = {};
    P.forEach((p, i) => {
        const name = global.calc12Wunseong(result.dayGanIdx, p.jiIdx);
        const meaning = V12_WUN[name] || '';
        const repeat = seen[name];
        seen[name] = (seen[name] || 0) + 1;
        out.push({
            pillar: PALACES[i].key, palace: PALACES[i].domain, name,
            text: repeat
                ? `같은 ${name}이 여기에 또 와 있어요. ${pick(PALACE_WUN_TEXT[PALACES[i].key], i + 1)} 여기서는 그 성향이 한 번 더 되풀이돼요.`
                : `${meaning} ${pick(PALACE_WUN_TEXT[PALACES[i].key], i)}`
        });
    });
    return out;
}

/* 조후용신 — 엔진의 JOHU_TEXT(서술체) 대신 화면용 해요체 문장으로 다시 쓴다. */
function johuWarmText(result, st) {
    const need = st.johu && st.johu.need;
    if (!need) return '한난이 한쪽으로 치우치지 않아 몸의 온도를 맞추는 처방(조후)이 따로 필요하지 않아요.';
    const winter = need === 'fire';
    const level = (st.johu && st.johu.level) || 'none';
    const levelText = {
        tutu: '천간에 드러나 있어 바로 꺼내 쓸 수 있어요',
        root: '지지에 뿌리를 두고 있어 힘이 있어요',
        hidden: '속에 숨은 글자(지장간)에만 있어 꺼내 쓰기 어려워요',
        none: '사주 안에 거의 없어 밖에서 보충해야 해요'
    }[level] || '';
    const mJi = result.monthPillar ? result.monthPillar.jiIdx : 0;
    const season = winter
        ? ([11, 0, 1].includes(mJi) ? '한겨울' : '늦가을·초겨울')
        : ([5, 6, 7].includes(mJi) ? '한여름' : '늦봄·초여름');
    const how = winter
        ? '따뜻한 곳과 햇빛을 가까이하고, 붉은색·주황색 소품과 남쪽 자리를 생활에 두세요.'
        : '시원한 곳과 물을 가까이하고, 검은색·남색 소품과 북쪽 자리를 생활에 두세요.';
    return `${season}에 태어나 ${OHN[need]}(${OHF[need]}) 기운이 ${levelText.replace('지지에', '속(지지)에').replace('천간에', '겉(천간)에').replace('지장간에', '속(지장간)에')}. ${how}`;
}

/* ────────────────────────────────────────────────
   7. 격국 성패 · 제화 구조
   ──────────────────────────────────────────────── */
const SANG_SIN = {
    bigyeop: { need: ['재성', '관성'], text: '내 힘이 넘치는 구조예요. 돈이 되는 일로 방향을 주거나(재성) 책임 있는 자리로 세워야(관성) 힘이 성과로 바뀌어요.' },
    siksang: { need: ['인성', '재성'], text: '재능이 밖으로 넘치는 구조예요. 배움과 문서로 다듬거나(인성) 결과를 돈으로 바꿔야(재성) 재능이 실제 성과로 남아요.' },
    jaeseong: { need: ['식상', '관성'], text: '돈과 일이 몸보다 많은 구조예요. 기술로 돈을 만들거나(식상) 규칙으로 지켜야(관성) 새지 않아요.' },
    gwansung: { need: ['인성', '재성'], text: '책임과 압박이 많은 구조예요. 문서와 자격으로 넘기거나(인성) 돈으로 받쳐야(재성) 버틸 수 있어요.' },
    insung: { need: ['관성', '재성'], text: '배움과 생각이 많은 구조예요. 그 배움을 자리로 만들거나(관성) 결과로 바꿔야(재성) 오래 쓰이는 결과가 돼요.' }
};

function structures(result) {
    const info = global.getSipseongCounts(result);
    const c = info.counts || {};
    const n = s => c[s] || 0;
    const big = n('비견') + n('겁재');
    const sik = n('식신') + n('상관');
    const jae = n('편재') + n('정재');
    const gwan = n('편관') + n('정관');
    const inn = n('편인') + n('정인');
    const isStrong = !!result.yongshinData.isStrong;
    const out = [];

    if (n('상관') >= 1 && inn >= 1) {
        out.push({ key: '상관패인', name: '상관패인(傷官佩印)', state: '성립', text: `말과 재주가 앞서는 사람에게 배움과 문서가 브레이크를 걸어 주는 구조예요(상관패인). 말·재주형(상관) ${n('상관')}자에 배움·문서형(인성) ${inn}자가 붙어, 말이 먼저 나가려는 것을 기록과 자격이 붙잡아 줘요. 자격·연구·강의처럼 정리된 전문성으로 쓰면 강하고, 감정으로 쓰면 구설이 돼요.` });
    }
    if (gwan >= 1 && inn >= 1) {
        out.push({ key: '살인상생', name: '살인상생(殺印相生)', state: '성립', text: `압박을 문서와 자격으로 바꿔 버티는 구조예요(살인상생). 책임·규율형(관성) ${gwan}자에 배움·문서형(인성) ${inn}자가 붙어, 윗사람의 요구가 셀수록 자격증·계약서·보고서가 방패가 돼요. 압박형(편관)이 있으면 이 구조가 더 또렷해요.` });
    }
    if (n('식신') >= 1 && n('편관') >= 1) {
        out.push({ key: '식신제살', name: '식신제살(食神制殺)', state: '성립', text: `압박을 결과물로 눌러 이기는 구조예요(식신제살). 압박형(편관) ${n('편관')}자에 만들기형(식신) ${n('식신')}자가 붙어, 맞서 싸우기보다 잘 만든 결과로 이겨요. 실력이 곧 협상력이 돼요.` });
    }
    if (big >= 2 && sik >= 1) {
        out.push({ key: '비겁생식상', name: '비겁생식상(比劫生食傷)', state: '성립', text: `사람을 모아 결과물로 남기는 구조예요(비겁생식상). 내 힘·경쟁형(비겁) ${big}자의 힘이 재능·표현형(식상) ${sik}자로 빠져나가요. 힘을 안으로만 쓰면 고집이 되고, 밖으로 쓰면 성과가 돼요.` });
    }
    if (jae >= 3 && !isStrong) {
        out.push({ key: '재다신약', name: '재다신약(財多身弱)', state: big >= 1 ? '보완됨' : '주의', text: `돈과 일이 몸보다 많은 구조예요(재다신약). 내 힘·경쟁형(비겁)이 ${big}자 ${big >= 1 ? '있어 동업·가족·동료의 힘으로 감당할 수 있어요. 혼자 다 떠안지 말고 몫을 나누세요.' : '거의 없어 혼자 감당하면 몸과 돈이 같이 상해요. 일의 양과 지출 상한을 먼저 정하세요.'}` });
    }
    if (n('상관') >= 1 && n('정관') >= 1) {
        const resolved = inn >= 1;
        out.push({ key: '상관견관', name: '상관견관(傷官見官)', state: resolved ? '막힌 곳이 풀림(제화)' : '막힘 주의', text: resolved ? `규칙과 재주가 부딪히는 구조인데 배움이 사이를 정리해 줘요(상관견관). 말·재주형(상관) ${n('상관')}자와 직책·절차형(정관) ${n('정관')}자가 같이 떴지만 배움·문서형(인성) ${inn}자가 중간에서 풀어요. 규칙과 재주가 부딪히는 자리에서는 문서와 자격으로 말하세요.` : `규칙과 재주가 부딪히는 구조예요(상관견관). 말·재주형(상관) ${n('상관')}자와 직책·절차형(정관) ${n('정관')}자가 같이 떠서 윗사람·관청과 정면충돌하기 쉬워요. 말과 서류를 한 번 더 확인하세요.` });
    }

    /* 격국 성패 */
    const group = global.gyeokgukGroup ? global.gyeokgukGroup(result.gyeokguk) : 'bigyeop';
    const need = SANG_SIN[group] || SANG_SIN.bigyeop;
    const have = {
        '비겁': big, '식상': sik, '재성': jae, '관성': gwan, '인성': inn
    };
    const present = need.need.filter(k => (have[k] || 0) > 0);
    const hiddenGroups = {};
    activePillars(result).forEach(p => {
        (p.ji.hiddenGans || []).forEach(gName => {
            const gi = global.GANS.findIndex(g => g.name === gName);
            if (gi < 0) return;
            const sip = global.calcSipseong(result.dayGanIdx, gi);
            const grp = { '비견': '비겁', '겁재': '비겁', '식신': '식상', '상관': '식상', '편재': '재성', '정재': '재성', '편관': '관성', '정관': '관성', '편인': '인성', '정인': '인성' }[sip];
            if (grp) hiddenGroups[grp] = (hiddenGroups[grp] || 0) + 1;
        });
    });
    const hiddenHave = need.need.filter(k => present.indexOf(k) < 0 && (hiddenGroups[k] || 0) > 0);
    /* ★ v12.1: 종격 경향이면 상신을 따지는 대신 '세력을 따르는 구조'로 성격을 판정한다. */
    const jong = (result.yongshinData && result.yongshinData.jonggyeok) || null;
    if (jong) {
        out.unshift({
            key: 'jonggyeok', name: jong.name, state: '성립',
            text: `한 세력이 사주의 절반을 넘어 그 방향을 따라가는 구조예요(종격). ${jong.text} 이 구조에서는 세력을 누르는 기운(기신 ${jong.gi.map(o => OHN[o]).join('·')})을 줄이고, 같은 방향으로 힘을 실어 주는 쪽이 격을 살려요.`
        });
    }
    let seongpae;
    if (jong) {
        seongpae = {
            state: '세력을 따라 격이 서는 구조(성격·종격)',
            text: `격은 ${gyeokPlain(result.gyeokguk)}이지만 나를 받쳐 주는 뿌리가 약하고 ${grpP(jong.group)} 세력이 타고난 원국의 절반을 넘어요(${jong.label}). 그래서 격을 살리는 힘을 따로 찾기보다 그 세력이 흐르는 방향을 그대로 쓰는 쪽이 맞아요.`
        };
    } else if (present.length) {
        seongpae = { state: '격이 서는 구조(성격)', text: `격이 서는 구조예요(성격). 일의 틀(격국)은 ${gyeokPlain(result.gyeokguk)}이고, 격을 살려 주는 보완(상신)인 ${present.map(k => grpP(k)).join('·')}이 있어요. ${need.text}` };
    } else if (hiddenHave.length) {
        seongpae = { state: '속에 힘이 깔려 격이 서는 구조(성격)', text: `겉으로는 안 보여도 속에 힘이 깔려 격이 서는 구조예요(성격). 일의 틀(격국)은 ${gyeokPlain(result.gyeokguk)}이고, 격을 살려 주는 보완(상신)인 ${hiddenHave.map(k => grpP(k)).join('·')}이 속에 숨은 글자(지장간)에 있어요. ${need.text} 이 힘을 습관과 환경으로 끌어올리면 격이 살아나요.` };
    } else {
        seongpae = { state: '격을 살릴 힘을 채워야 하는 구조(파격 보완)', text: `격은 잡혔지만 그 격을 살려 줄 힘이 겉에 없는 구조예요(파격 보완). 일의 틀(격국)은 ${gyeokPlain(result.gyeokguk)}인데 격을 살려 주는 보완(상신)인 ${need.need.map(k => grpP(k)).join('·')}이 드러나지 않아요. ${need.text} 없는 힘은 습관과 환경으로 채워야 해요.` };
    }

    return { list: out, seongpae, group };
}

/* ────────────────────────────────────────────────
   8. 일진(日辰)
   ──────────────────────────────────────────────── */
const ILJIN_SIP = {
    '비견': '내 몫과 이름이 앞서는 날이에요. 공동 비용은 오늘 안에 나눠 두세요.',
    '겁재': '돈과 사람이 같이 움직이는 날이에요. 지인 부탁은 오늘만 미뤄도 손실을 줄여요.',
    '식신': '먹고 즐기는 자리가 잘 맞는 날이에요. 미뤄 둔 결과물 하나를 오늘 끝내세요.',
    '상관': '말이 잘 나오는 날이에요. 중요한 말은 오전에 하고, 감정이 실린 말은 하루 묵혔다가 다시 하세요.',
    '편재': '밖으로 나가 사람을 만날수록 기회가 생기는 날이에요. 쓸 돈은 나가기 전에 정해 두세요.',
    '정재': '숫자를 맞추기 좋은 날이에요. 계약서와 영수증을 오늘 정리하세요.',
    '편관': '압박이 먼저 들어오는 날이에요. 급한 결정보다 순서를 정하는 쪽이 이겨요. 지시는 문서로 받으세요.',
    '정관': '서류와 절차가 힘을 발휘하는 날이에요. 제출과 신고는 오전에 끝내세요.',
    '편인': '혼자 정리하고 공부하기 좋은 날이에요. 확정되지 않은 제안은 오늘 답하지 마세요.',
    '정인': '도움을 받기 좋은 날이에요. 배움·상담·서류 검토 시간을 오늘 잡으세요.'
};

function parseDate(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
}
function ymd(dt) {
    const p = n => String(n).padStart(2, '0');
    return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
}

function iljin(result, dateStr) {
    const dt = parseDate(dateStr) || new Date();
    const dp = global.calcDayPillar(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
    const yp = global.calcYearPillar(dt.getFullYear(), dt.getMonth() + 1, dt.getDate(), 12);
    const dw = daewoonOfYear(result, yp.year);
    const sipseong = global.calcSipseong(result.dayGanIdx, dp.ganIdx);
    const jiSipseong = global.calcSipseong(result.dayGanIdx, global.JI_BONGI[dp.jiIdx]);
    const wun = global.calc12Wunseong(result.dayGanIdx, dp.jiIdx);
    const fit = fitOfGanji(result, dp.ganIdx, dp.jiIdx);

    const rels = [];
    activePillars(result).forEach((p, i) => {
        const rs = branchRelations(dp.jiIdx, p.jiIdx);
        rs.forEach(r => rels.push({ where: PALACES[i].jiPos, palace: PALACES[i].key, type: r.type, ji: jiName(p.jiIdx) }));
    });
    if (dw) branchRelations(dp.jiIdx, dw.jiIdx).forEach(r => rels.push({ where: '대운', palace: '대운', type: r.type, ji: jiName(dw.jiIdx) }));
    branchRelations(dp.jiIdx, global.getIpchunYearPillar(yp.year).jiIdx).forEach(r => rels.push({ where: '세운', palace: '세운', type: r.type, ji: jiName(global.getIpchunYearPillar(yp.year).jiIdx) }));

    const gm = gongmangCheck(result, dp.jiIdx, activePillars(result).map(p => jiName(p.jiIdx)).concat(dw ? [jiName(dw.jiIdx)] : []));
    const weekday = ['일', '월', '화', '수', '목', '금', '토'][dt.getDay()];

    const caution = rels.find(r => r.type === 'chung' || r.type === 'hyeong' || r.type === 'pa' || r.type === 'hae' || r.type === 'jahyeong');
    const good = rels.find(r => r.type === 'hap' || r.type === 'banhap');

    const lines = [ILJIN_SIP[sipseong] || ''];
    if (good) lines.push(`${good.where === '대운' ? '10년 흐름(대운)' : good.where === '세운' ? '올해(세운)' : '사주 ' + posShort(good.where)} ${jiOf(good.ji) ? jiLab(global.JIJIS.findIndex(j => j.name === good.ji)) : good.ji}${josaJi(good.ji, '과')} 합이 걸려 사람과 일이 묶이는 날이에요. 약속과 계약을 잡기 좋아요.`);
    if (caution) lines.push(`${caution.where === '대운' ? '10년 흐름(대운)' : caution.where === '세운' ? '올해(세운)' : '사주 ' + posShort(caution.where)} ${jiOf(caution.ji) ? jiLab(global.JIJIS.findIndex(j => j.name === caution.ji)) : caution.ji}${josaJi(caution.ji, '과')} ${relTag(caution.type)}이 걸려 그 자리에 마찰이 생겨요. 이동과 약속 시간을 여유 있게 잡으세요.`);
    if (gm.hit) lines.push(gm.text);
    lines.push(`이날의 기운은 ${fitP(fit.key)}이에요. ${fit.text}`);

    return {
        date: ymd(dt), weekday, ganji: `${ganName(dp.ganIdx)}${jiName(dp.jiIdx)}`,
        ganjiKor: `${(global.GANS[dp.ganIdx] || {}).hangul || ''}${(global.JIJIS[dp.jiIdx] || {}).hangul || ''}`,
        sipseong, jiSipseong, wunseong: wun, rels, gongmang: gm, fit,
        dwGanji: dw ? dw.ganjiKor : null, seunGanji: `${(global.GANS[global.getIpchunYearPillar(yp.year).ganIdx] || {}).hangul || ''}${(global.JIJIS[global.getIpchunYearPillar(yp.year).jiIdx] || {}).hangul || ''}`,
        lines
    };
}

/* ────────────────────────────────────────────────
   9. HTML — 섹션 카드
   ──────────────────────────────────────────────── */
function tag(label, cls) { return `<span class="v12-tag ${cls || ''}">${esc(label)}</span>`; }
function fitTag(fit) { return tag(typeof fitTagText === 'function' && fitTagText(fit.key) ? fitTagText(fit.key) : fit.label, 'fit-' + fit.key); }

function crossHTML(result, year, options) {
    const cr = cross(result, year);
    const paras = crossNarrative(result, cr);
    const hits = cr.branchHits.slice(0, 6);
    const stems = cr.stemHits.slice(0, 4);
    const groups = cr.groups.filter(g => g.complete);
    const o = options || {};
    const years = (cr.dw ? Array.from({ length: 10 }, (_, i) => cr.dw.startYear + i) : [year]);
    const chips = years.map(y => {
        const fit = yearFit(result, y);
        const chipLabel = typeof fitTagText === 'function' && fitTagText(fit.key) ? fitTagText(fit.key) : fit.label.replace('운', '');
        return `<button type="button" class="v12-year-chip${y === year ? ' active' : ''}" data-cross-year="${y}" aria-pressed="${y === year}">${y}<i class="${fit.key}">${chipLabel}</i></button>`;
    }).join('');

    return `
    <div class="v12-card" id="v12CrossCard">
        <div class="v12-card-head">
            <div>
                <p class="v12-kicker">3중 교차</p>
                <h3 class="v12-title">${year}년 ${cr.seun.ganjiKor} <span class="v12-sub">(${cr.seun.ganji})</span></h3>
                <p class="v12-line">${cr.dw ? `10년 흐름 ${cr.dw.ganjiKor} · ${cr.dw.startYear}~${cr.dw.endYear}년` : (year < (result.daewoon.daewoons[0] || {}).startYear ? '아직 첫 10년 흐름이 시작되기 전' : '10년 흐름 계산 범위 밖')}</p>
                <p class="v12-line v12-help">올해 들어오는 두 글자가 10년 흐름과 사주 글자에 어떻게 붙고 부딪히는지 봅니다.</p>
            </div>
            <div class="v12-badges">${cr.yGrade ? tag('총운 ' + cr.yGrade.meta.label, 'fit-' + ({ gil: 'yong', ban: 'gi_weak', pyeong: 'jung', hyung: 'gi' }[cr.yGrade.grade] || 'jung')) : ''}${fitTag(cr.seunFit)}${cr.dw ? fitTag(cr.dwFit) : ''}</div>
        </div>
        <div class="v12-year-chips" role="group" aria-label="대운 안의 연도 선택">${chips}</div>

        ${groups.length ? `<div class="v12-group">${groups.map(g => `
            <div class="v12-group-item">
                <span class="v12-group-name">${esc(g.name)} 완성</span>
                <p>${esc(groupText(g))}</p>
            </div>`).join('')}</div>` : ''}

        <div class="v12-grid">
            <div class="v12-block">
                <h4 class="v12-block-title">겉으로 드러나는 글자(천간)가 만나는 자리</h4>
                ${stems.length ? stems.map(h => `<p class="v12-hit"><b>${esc(layerShort(h.layer))} ${esc(ganLab(h.aGan))} × 사주 ${posShort(h.partner)} ${esc(ganLab(h.bGan))}</b><span class="v12-tag small">${h.type === 'hap' ? '합(묶임)' : '충(부딪힘)'}</span><br>${esc(h.text)}</p>`).join('') : '<p class="v12-muted">천간에 합이나 충이 걸리지 않아요. 겉으로 드러나는 일은 작게 지나가니, 서류와 약속의 기본만 지키면 돼요.</p>'}
            </div>
            <div class="v12-block">
                <h4 class="v12-block-title">속에 깔린 글자(지지)가 얽히는 자리</h4>
                ${hits.length ? hits.map(h => `<p class="v12-hit"><b>${esc(layerShort(h.layer))} ${esc(jiLab(h.aJi))} × 사주 ${posShort(h.partner)} ${esc(jiLab(h.bJi))}</b> <span class="v12-tag small">${h.types.map(t => relTag(t)).join('·')}</span><br>${esc(h.text)}</p>`).join('') : '<p class="v12-muted">지지에 합·충·형·파·해가 걸리지 않아요. 자리가 흔들리지 않는 해라서, 하던 일을 이어 가며 마감을 앞당기면 일이 밀리지 않고 끝나요.</p>'}
            </div>
        </div>

        <div class="v12-narrative">
            ${paras.filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')}
        </div>

        <div class="v12-card-foot">
            <span class="v12-muted">일주 기준 비어 있는 자리(공망) ${cr.gongmang.day.branches.join('·')} · 년주(집안 자리) 기준 ${cr.gongmang.year.branches.join('·')}</span>
            <button type="button" class="v12-btn" data-open-year="${year}">이 해 자세히 보기</button>
        </div>
    </div>`;
}

function yongshinHTML(result) {
    const st = yongshin(result);
    const yd = result.yongshinData || {};
    const row = (label, value, note) => `<div class="v12-ys-row"><span class="v12-ys-label">${esc(label)}</span><span class="v12-ys-value">${esc(value)}</span><p class="v12-ys-note">${esc(note)}</p></div>`;
    const PRIO_PLAIN = { '억부': '힘의 균형', '조후': '몸의 온도', '통관': '막힌 다리', '종격': '세력 따라가기' };
    return `
    <div class="v12-card">
        <div class="v12-card-head">
            <div>
                <p class="v12-kicker">용신 입체 판정</p>
                <h3 class="v12-title">${esc(String(yd.strengthText || '').replace('신강', '타고난 힘이 센 사주(신강)').replace('신약', '타고난 힘이 약한 사주(신약)'))} ${yd.score != null ? `<span class="v12-sub">${yd.score}점</span>` : ''}</h3>
                <p class="v12-line v12-help">나를 나타내는 글자의 힘이 센지 약한지부터 보고, 이 사주를 편하게 해 주는 기운을 고릅니다.</p>
            </div>
            <div class="v12-badges">${tag('우선 ' + (PRIO_PLAIN[st.priority] || st.priority), 'prio')}${tag('도움 기운 ' + OHN[st.eokbu], 'fit-yong')}</div>
        </div>
        ${row(st.jong ? '세력을 따르는 처방(종격용신)' : '힘의 균형 처방(억부용신)', `${OHN[st.eokbu]}(${OHH[st.eokbu]})`, st.jong
            ? '뿌리가 약하고 한 세력이 타고난 원국의 절반을 넘어, 그 세력을 따라가는 처방을 먼저 봐요.'
            : `나를 나타내는 글자의 힘을 고르는 처방이에요. ${st.priority === '억부' ? '이 사주에서는 힘의 균형(억부)을 먼저 봐요.' : '몸의 온도를 먼저 맞춘 뒤에 힘을 싣는 처방이에요.'}`)}
        ${row('계절의 한난 처방(조후용신)', st.johu.need ? `${OHN[st.johu.need]}(${OHH[st.johu.need]})` : '—', johuWarmText(result, st))}
        ${row('막힌 다리 처방(통관용신)', st.tonggwan ? `${OHN[st.tonggwan]}(${OHH[st.tonggwan]})` : '—', st.tonggwanText)}
        ${row('받쳐 주는 기운(희신)', st.heeshin ? OHN[st.heeshin] : '—', '도움 기운을 옆에서 받쳐 주는 기운이에요. 결정을 굳히는 자리에 두면 좋아요.')}
        ${row('줄일 기운(기신)', st.gisin.map(o => OHN[o]).join('·') || '—', '이 힘이 세지는 시기에는 확장·투기·과음을 먼저 줄이세요.')}
        <div class="v12-priority">
            <h4 class="v12-block-title">우선순위 판단</h4>
            <p>${esc(st.priorityText)}</p>
        </div>
    </div>`;
}

function gongmangSinsalHTML(result) {
    const gm = gongmang(result);
    const list = sinsal(result);
    const wun = wunseongPalaces(result);
    const POS_PLAIN = { '년지': '년 자리(집안·초년)', '월지': '월 자리(직장·사회)', '일지': '일 자리(나·배우자)', '시지': '시 자리(자녀·말년)' };
    const palaceText = gm.natalHits.length
        ? gm.natalHits.map(h => `<p class="v12-hit"><b>${esc(POS_PLAIN[h.pos] || h.pos)} ${esc(jiLab(global.JIJIS.findIndex(j => j.name === h.ji)))}</b> <span class="v12-tag small">${esc(basisP(h.basis))} 공망</span><br>${esc(h.palace)} 쪽이 비어 있어요(공망). 그쪽 인연과 재산은 문서와 현금으로 확정해 두는 쪽이 좋아요.</p>`).join('')
        : `<p class="v12-muted">타고난 원국 네 자리에는 비어 있는 자리, 곧 공망이 없어요. 빈 자리 없이 기본은 갖춰져 있어요.</p>`;
    const resolveText = gm.resolved.length
        ? `<p class="v12-resolve">합으로 풀린 자리 — ${gm.resolved.map(r => `${r.ji}(${r.with.join('·')})`).join(', ')}. 비어 있던 자리에 사람과 돈이 붙어 실제 일이 돼요(해공).</p>` : '';
    const clashText = gm.activated.length
        ? `<p class="v12-resolve warn">충을 받은 자리 — ${gm.activated.map(r => `${r.ji}(${r.with.join('·')})`).join(', ')}. 비어 있던 일이 사건으로 드러나요(충공).</p>` : '';

    return `
    <div class="v12-card">
        <div class="v12-card-head">
            <div>
                <p class="v12-kicker">비어 있는 자리(공망) · 실제로 작동하는 살(신살) · 기운의 단계(12운성)</p>
                <h3 class="v12-title">비어 있는 자리와 실제로 작동하는 살</h3>
                <p class="v12-line v12-help">사주에서 힘이 비어 결과가 늦게 오는 자리(공망)와, 성격과 사건에 또렷하게 드러나는 살(신살)을 봅니다.</p>
            </div>
        </div>

        <div class="v12-grid">
            <div class="v12-block">
                <h4 class="v12-block-title">비어 있는 자리(공망·空亡)</h4>
                <p class="v12-line">일주(나와 배우자) 기준 <b>${gm.day.labels.join('·')}</b> · 년주(집안) 기준 <b>${gm.year.labels.join('·')}</b></p>
                ${palaceText}${resolveText}${clashText}
            </div>
            <div class="v12-block">
                <h4 class="v12-block-title">성격과 사건에 드러나는 살(신살)</h4>
                ${list.length ? list.map(s => `<p class="v12-hit"><b>${esc(s.name)} <span class="v12-hanja">${esc(s.hanja)}</span></b> <span class="v12-tag small ${s.kind === '길' ? 'fit-hee' : 'fit-gi_weak'}">${esc(s.kind)}</span><br>${esc(s.where.flatMap(w => String(w).split('·')).map(whereP).join('·') || '')}${s.basis ? ` · ${esc(basisP(s.basis))}` : ''}<br>${esc(s.text)}</p>`).join('') : '<p class="v12-muted">이 사주에 뚜렷하게 걸린 길흉살은 없어요.</p>'}
            </div>
        </div>

        <div class="v12-block">
            <h4 class="v12-block-title">12운성과 궁성</h4>
            <p class="v12-line v12-help">기운이 자라고, 절정을 지나 쉬는 흐름을 열두 단계로 나눈 것이 12운성이고, 그것이 어느 자리(초년·사회·배우자·말년)에 놓였는지 봅니다.</p>
            <div class="v12-wun-grid">
                ${wun.map(w => `<div class="v12-wun-item"><span class="v12-wun-pillar">${esc(w.pillar)} · ${esc(w.palace)}</span><b>${esc(w.name)}</b><p>${esc(w.text)}</p></div>`).join('')}
            </div>
        </div>
    </div>`;
}

function structureHTML(result) {
    const s = structures(result);
    const cards = s.list.length ? s.list.map(x => `
        <div class="v12-struct">
            <div class="v12-struct-head"><b>${esc(x.name)}${typeof structPlain === 'function' && structPlain(x.key) ? ` <span class="v12-hanja">${esc(structPlain(x.key))}</span>` : ''}</b><span class="v12-tag small ${x.state === '주의' ? 'fit-gi_weak' : 'fit-hee'}">${esc(x.state)}</span></div>
            <p>${esc(x.text)}</p>
        </div>`).join('') : '<p class="v12-muted">겹쳐 뜬 구조가 없어 격국 하나로 단순하게 보면 돼요.</p>';
    return `
    <div class="v12-card">
        <div class="v12-card-head">
            <div>
                <p class="v12-kicker">일의 틀(격국)이 서는지 · 막힌 곳을 푸는지(제화)</p>
                <h3 class="v12-title">${esc(gyeokPlain(result.gyeokguk))}</h3>
            </div>
            <div class="v12-badges">${tag(s.seongpae.state, s.seongpae.state.startsWith('성') ? 'fit-hee' : 'fit-gi_weak')}</div>
        </div>
        <div class="v12-struct seongpae"><p>${esc(s.seongpae.text)}</p></div>
        ${cards}
    </div>`;
}

function iljinHTML(result, dateStr) {
    const il = iljin(result, dateStr);
    const relChips = il.rels.length
        ? il.rels.map(r => `<span class="v12-chip ${r.type}">${esc(r.where === '대운' ? '10년' : r.where === '세운' ? '올해' : posShort(r.where))} ${esc(relTag(r.type))}</span>`).join('')
        : '<span class="v12-muted">타고난 원국과 부딪히거나 붙는 자리가 없어요.</span>';
    return `
        <div class="v12-iljin-head">
            <button type="button" class="v12-date-nav" data-iljin-step="-1" aria-label="하루 전">‹</button>
            <label class="v12-date-wrap">
                <input type="date" id="iljinDate" class="v12-date" value="${il.date}" aria-label="일진을 볼 날짜" />
            </label>
            <button type="button" class="v12-date-nav" data-iljin-step="1" aria-label="하루 뒤">›</button>
        </div>
        <div class="v12-iljin-top">
            <div>
                <p class="v12-iljin-date">${il.date.replace(/-/g, '.')} (${il.weekday})</p>
                <h3 class="v12-title">${esc(il.ganjiKor)} <span class="v12-sub">(${esc(il.ganji)})</span></h3>
            </div>
            <div class="v12-badges">${fitTag(il.fit)}</div>
        </div>
        <div class="v12-iljin-meta">
            <span>겉(천간) ${esc(sipT(il.sipseong))}</span><span>속(지지) ${esc(sipT(il.jiSipseong))}</span><span>기운의 단계(12운성) ${esc(il.wunseong)}${esc(WUN_GLOSS[il.wunseong] || '')}</span>
            <span>10년 흐름(대운) ${esc(il.dwGanji || '—')}</span><span>올해(세운) ${esc(il.seunGanji)}</span>
        </div>
        <div class="v12-iljin-rels">${relChips}</div>
        <div class="v12-narrative">${il.lines.filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')}</div>
        <div class="v12-card-foot"><button type="button" class="v12-btn ghost" data-iljin-today="1">오늘로 돌아가기</button></div>`;
}

/* ────────────────────────────────────────────────
   10. 상세 패널 (대운 · 세운)
   ──────────────────────────────────────────────── */
function detailBodyHTML(result, year) {
    const cr = cross(result, year);
    const paras = crossNarrative(result, cr);
    const st = cr.yong;
    const stems = cr.stemHits;
    const branches = cr.branchHits;
    const groups = cr.groups.filter(g => g.complete);

    const pointList = [];
    if (branches.some(h => h.main === 'chung')) pointList.push('충이 걸린 자리는 옮기고 바꾸는 일이 생겨요. 순서를 정해 하나씩 처리하고, 이사·이직은 서류와 날짜를 먼저 확정하세요.');
    if (branches.some(h => h.main === 'hyeong')) pointList.push('형은 말과 서류에서 트집이 잡혀요. 구두 약속을 문서로 남기고 계약서 문구를 직접 확인하세요.');
    if (branches.some(h => h.main === 'hap') || groups.length) pointList.push('합이 붙은 자리는 사람과 돈이 묶여요. 인연은 좋지만 정산 시점과 지분을 처음에 정해야 오래가요.');
    if (st.priority === '조후' && st.johu.need) pointList.push(`몸의 온도(조후)가 급한 사주라 ${OHN[st.johu.need]} 기운을 일상에 두세요. 방위·색·계절을 가까이하는 것만으로도 체감이 달라져요.`);
    if (cr.seunGm && cr.seunGm.hit) pointList.push('이 해(세운)의 글자가 비어 있는 자리(공망)에 들어요. 공망이 걸린 몫의 일은 결과가 늦게 오니, 문서와 현금으로 확정해 두세요.');
    if (!pointList.length) pointList.push('크게 부딪히는 자리가 없어요. 새 일을 벌이기보다 하던 일의 마무리에 쓰세요. 올해 끝낼 일 하나를 정해 마감일을 달력에 박으세요.');

    const yearChips = (cr.dw ? Array.from({ length: 10 }, (_, i) => cr.dw.startYear + i) : [year])
        .map(y => `<button type="button" class="v12-year-chip${y === year ? ' active' : ''}" data-detail-year="${y}">${y}</button>`).join('');

    return `
        <div class="v12-sheet-head">
            <div>
                <p class="v12-kicker">10년 흐름(대운) × 올해(세운) × 타고난 원국</p>
                <h2 class="v12-sheet-title">${year}년 ${esc(cr.seun.ganjiKor)} <span class="v12-sub">(${esc(cr.seun.ganji)})</span></h2>
                <p class="v12-line">${cr.dw ? `10년 흐름 ${esc(cr.dw.ganjiKor)} · ${cr.dw.startYear}~${cr.dw.endYear}년 · ${cr.dw.startAgeLabel || cr.dw.startAge}~${cr.dw.endAge}세` : (year < (result.daewoon.daewoons[0] || {}).startYear ? '아직 첫 10년 흐름이 시작되기 전' : '10년 흐름 계산 범위 밖')}</p>
                <p class="v12-line v12-won">타고난 원국 ${activePillars(result).map((p, i) => `<span class="v12-won-item">${PALACES[i].key} ${p.gan.name}${p.ji.name}</span>`).join('<span class="v12-won-dot">·</span>')}</p>
            </div>
            <button type="button" class="v12-sheet-close" data-close-detail aria-label="닫기">✕</button>
        </div>
        <div class="v12-year-chips">${yearChips}</div>
        <div class="v12-badges pad">${fitTag(cr.seunFit)}${cr.dw ? fitTag(cr.dwFit) : ''}${tag('사주를 편하게 하는 기운(용신) ' + OHN[st.eokbu])}</div>

        ${groups.length ? `<div class="v12-group">${groups.map(g => `<div class="v12-group-item"><span class="v12-group-name">${esc(g.name)} 완성</span><p>${esc(groupText(g))}</p></div>`).join('')}</div>` : ''}

        <section class="v12-sheet-block">
            <h3 class="v12-block-title">겉(천간)</h3>
            ${stems.length ? stems.map(h => `<p class="v12-hit"><b>${esc(layerShort(h.layer))} ${esc(ganLab(h.aGan))} × 사주 ${posShort(h.partner)} ${esc(ganLab(h.bGan))}</b> <span class="v12-tag small">${h.type === 'hap' ? '합(묶임)' : '충(부딪힘)'}</span><br>${esc(h.text)}</p>`).join('') : '<p class="v12-muted">천간에 합·충이 없어요.</p>'}
        </section>
        <section class="v12-sheet-block">
            <h3 class="v12-block-title">속(지지)</h3>
            ${branches.length ? branches.map(h => `<p class="v12-hit"><b>${esc(layerShort(h.layer))} ${esc(jiLab(h.aJi))} × 사주 ${posShort(h.partner)} ${esc(jiLab(h.bJi))}</b> <span class="v12-tag small">${h.types.map(t => relTag(t)).join('·')}</span><br>${esc(h.text)}</p>`).join('') : '<p class="v12-muted">지지에 얽힘이 없어요.</p>'}
        </section>
        ${cr.dwSeun.stem || cr.dwSeun.branch ? `<section class="v12-sheet-block"><h3 class="v12-block-title">10년 흐름과 올해 사이</h3>
            ${cr.dwSeun.stem ? `<p class="v12-hit">${esc(cr.dwSeun.stem.text)}</p>` : ''}
            ${cr.dwSeun.branch ? `<p class="v12-hit">${esc(cr.dwSeun.branch.text)}</p>` : ''}</section>` : ''}
        <section class="v12-sheet-block">
            <h3 class="v12-block-title">핵심 통변</h3>
            <div class="v12-narrative">${paras.filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')}</div>
        </section>
        <section class="v12-sheet-block">
            <h3 class="v12-block-title">비어 있는 자리(공망)</h3>
            <p class="v12-line">일주(나와 배우자) 기준 <b>${cr.gongmang.day.labels.join('·')}</b> · 년주(집안) 기준 <b>${cr.gongmang.year.labels.join('·')}</b></p>
            ${cr.seunGm.hit ? `<p class="v12-resolve ${cr.seunGm.kind === 'chung' ? 'warn' : ''}">${esc(cr.seunGm.text)}</p>` : '<p class="v12-muted">올해(세운)의 속(지지)은 비어 있는 자리(공망)에 걸리지 않았어요. 일은 결과까지 이어지는 쪽으로 봐요.</p>'}
            ${cr.dwGm && cr.dwGm.hit ? `<p class="v12-resolve">${esc(cr.dwGm.text)}</p>` : ''}
        </section>
        <section class="v12-sheet-block">
            <h3 class="v12-block-title">상담 포인트</h3>
            <ol class="v12-points">${pointList.slice(0, 4).map(p => `<li>${esc(p)}</li>`).join('')}</ol>
        </section>`;
}

/* ────────────────────────────────────────────────
   11. 상담 메모 (localStorage) · 리포트
   ──────────────────────────────────────────────── */
const MEMO_KEY = 'saju_counsel_memos_v1';
function st() { try { return global.localStorage || null; } catch (e) { return null; } }
function readMemos() {
    const s = st(); if (!s) return {};
    try { const v = JSON.parse(s.getItem(MEMO_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; }
}
function writeMemos(obj) {
    const s = st(); if (!s) return false;
    try { s.setItem(MEMO_KEY, JSON.stringify(obj)); return true; } catch (e) { return false; }
}
function personKey(meta) {
    const m = meta || {};
    const name = m.name === '손님' ? '' : (m.name || '');
    return [name, m.year, m.month, m.day, m.cal || 'solar', m.isIntercalation || m.leap ? 'L' : 'S',
        m.hour === '' || m.hour == null ? '' : m.hour, m.gender || 'male', m.jasi || 'jojasi'].join('|');
}
function getMemo(meta) { return readMemos()[personKey(meta)] || null; }
function saveMemo(meta, text) {
    const all = readMemos();
    const key = personKey(meta);
    const clean = String(text || '').trim();
    if (!clean) { delete all[key]; writeMemos(all); return { ok: true, removed: true }; }
    all[key] = {
        text: clean,
        name: meta && meta.name ? meta.name : '',
        birth: meta ? `${meta.year}-${String(meta.month).padStart(2, '0')}-${String(meta.day).padStart(2, '0')}` : '',
        updatedAt: Date.now()
    };
    const ok = writeMemos(all);
    return { ok, memo: all[key] };
}

/* 현재 화면 상태 (렌더·리포트 공용) */
let STATE = null;

function setState(result, meta) {
    STATE = { result, meta: meta || {}, year: (global.getMyeongriYear ? global.getMyeongriYear() : new Date().getFullYear()) };
    global.__v12Result = result;
    global.__v12Meta = meta || {};
}

/* ── 화면 렌더 ── */
function renderAll(result, meta, options) {
    setState(result, meta);
    const o = options || {};
    const year = o.year || STATE.year;
    const elCross = DOC && DOC.getElementById('v12CrossSection');
    if (elCross && global.SajuV12) elCross.innerHTML = crossHTML(result, year);
    const elYs = DOC && DOC.getElementById('v12YongshinSection');
    if (elYs) elYs.innerHTML = yongshinHTML(result);
    const elSal = DOC && DOC.getElementById('v12SinsalSection');
    if (elSal) elSal.innerHTML = gongmangSinsalHTML(result);
    const elStruct = DOC && DOC.getElementById('v12StructureSection');
    if (elStruct) elStruct.innerHTML = structureHTML(result);
    renderIljin(yesterdayOrToday());
    refreshMemoBadges();
}

function yesterdayOrToday() { return ymd(new Date()); }

function renderIljin(dateStr) {
    if (!DOC || !STATE) return;
    const body = DOC.getElementById('iljinBody');
    if (!body) return;
    body.innerHTML = iljinHTML(STATE.result, dateStr);
}

function renderCross(year) {
    if (!DOC || !STATE) return;
    const el = DOC.getElementById('v12CrossSection');
    if (!el) return;
    STATE.year = year;
    el.innerHTML = crossHTML(STATE.result, year);
}

/* ── 상세 시트 ── */
function ensureDetailSheet() {
    if (_detailEl) return _detailEl;
    const el = DOC.createElement('div');
    el.className = 'v12-sheet-overlay';
    el.id = 'v12DetailOverlay';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="v12-sheet" role="dialog" aria-modal="true" aria-labelledby="v12SheetTitle"><div class="v12-sheet-scroll" id="v12DetailBody"></div></div>`;
    DOC.body.appendChild(el);
    el.addEventListener('click', (e) => {
        if (e.target === el || e.target.closest('[data-close-detail]')) closeDetail();
        const chip = e.target.closest('[data-detail-year]');
        if (chip) { e.stopPropagation(); openDetail(Number(chip.dataset.detailYear)); }
    });
    _detailEl = el;
    return el;
}
let _detailEl = null;

function openDetail(year) {
    if (!DOC || !STATE) return;
    const el = ensureDetailSheet();
    const body = DOC.getElementById('v12DetailBody');
    if (body) body.innerHTML = detailBodyHTML(STATE.result, year);
    el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
    DOC.body.classList.add('v12-lock');
    const scroller = el.querySelector('.v12-sheet-scroll');
    if (scroller) scroller.scrollTop = 0;
}
function closeDetail() {
    if (!_detailEl) return;
    _detailEl.classList.remove('show');
    _detailEl.setAttribute('aria-hidden', 'true');
    DOC.body.classList.remove('v12-lock');
}

/* ── 메모 시트 ── */
let _memoEl = null;
let _memoMeta = null;
function ensureMemoSheet() {
    if (_memoEl) return _memoEl;
    const el = DOC.createElement('div');
    el.className = 'v12-sheet-overlay';
    el.id = 'v12MemoOverlay';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="v12-sheet memo" role="dialog" aria-modal="true" aria-label="상담 메모">
        <div class="v12-sheet-scroll">
            <div class="v12-sheet-head">
                <div><p class="v12-kicker">상담 메모</p><h2 class="v12-sheet-title" id="v12MemoTitle">메모</h2><p class="v12-line" id="v12MemoSub"></p></div>
                <button type="button" class="v12-sheet-close" data-close-memo aria-label="닫기">✕</button>
            </div>
            <textarea id="v12MemoText" class="v12-memo-text" rows="8" maxlength="2000" placeholder="상담 중 확인한 내용, 다음에 물어볼 것, 약속한 날짜를 적어 두세요."></textarea>
            <p class="v12-memo-count"><span id="v12MemoLen">0</span>/2000</p>
            <div class="v12-memo-actions">
                <button type="button" class="v12-btn" id="v12MemoSave">메모 저장</button>
                <button type="button" class="v12-btn ghost" id="v12MemoDelete">메모 삭제</button>
            </div>
            <p class="v12-memo-note">※ 메모는 이 기기 브라우저에만 남고 서버로 보내지 않아요.</p>
        </div></div>`;
    DOC.body.appendChild(el);
    el.addEventListener('click', (e) => {
        if (e.target === el || e.target.closest('[data-close-memo]')) closeMemo();
    });
    const ta = el.querySelector('#v12MemoText');
    ta.addEventListener('input', () => { el.querySelector('#v12MemoLen').textContent = String(ta.value.length); });
    el.querySelector('#v12MemoSave').addEventListener('click', () => {
        const res = saveMemo(_memoMeta, ta.value);
        if (typeof global.showToast === 'function') global.showToast(res.ok ? (res.removed ? '메모를 지웠어요.' : '상담 메모를 저장했어요.') : '메모를 저장하지 못했어요.', res.ok ? '📝' : '⚠️');
        refreshMemoBadges();
        closeMemo();
    });
    el.querySelector('#v12MemoDelete').addEventListener('click', () => {
        saveMemo(_memoMeta, '');
        if (typeof global.showToast === 'function') global.showToast('메모를 지웠어요.', '🗑️');
        ta.value = '';
        el.querySelector('#v12MemoLen').textContent = '0';
        refreshMemoBadges();
        closeMemo();
    });
    _memoEl = el;
    return el;
}

function openMemoFromResult(meta) {
    if (!DOC) return;
    _memoMeta = meta || {};
    const el = ensureMemoSheet();
    const memo = getMemo(_memoMeta);
    el.querySelector('#v12MemoTitle').textContent = (_memoMeta.name || '손님') + '님 상담 메모';
    el.querySelector('#v12MemoSub').textContent = `${_memoMeta.year}-${String(_memoMeta.month).padStart(2, '0')}-${String(_memoMeta.day).padStart(2, '0')} · ${_memoMeta.gender === 'female' ? '여자' : '남자'}${memo && memo.updatedAt ? ' · ' + new Date(memo.updatedAt).toLocaleDateString('ko-KR') + ' 저장' : ''}`;
    const ta = el.querySelector('#v12MemoText');
    ta.value = memo ? memo.text : '';
    el.querySelector('#v12MemoLen').textContent = String(ta.value.length);
    el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
    DOC.body.classList.add('v12-lock');
    setTimeout(() => { try { ta.focus(); } catch (e) { /* noop */ } }, 50);
}
function closeMemo() {
    if (!_memoEl) return;
    _memoEl.classList.remove('show');
    _memoEl.setAttribute('aria-hidden', 'true');
    DOC.body.classList.remove('v12-lock');
}
function refreshMemoBadges() {
    if (!DOC) return;
    const btn = DOC.getElementById('btnMemo');
    if (btn && STATE && STATE.meta) btn.classList.toggle('has-memo', !!getMemo(STATE.meta));
}

function openMemoForRecord(rec) {
    if (!rec) return;
    openMemoFromResult({
        name: rec.name || '', year: rec.year, month: rec.month, day: rec.day,
        cal: rec.cal, isIntercalation: !!rec.leap, hour: rec.hour, gender: rec.gender, jasi: rec.jasi
    });
}

function memoOfState() {
    return STATE && STATE.meta ? getMemo(STATE.meta) : null;
}

/* ── A4 리포트 ── */
/* A4 리포트 맨 앞 — 통변과 같은 3줄 총평을 그대로 싣는다 */
function printGlanceHTML(r, year) {
    if (!global.buildGlanceSummary) return '';
    try {
        const g = global.buildGlanceSummary(r, { year });
        /* v13.1: 총평 줄 이름과 순서는 상담 구조마다 달라진다 — 화면과 같은 순서로 싣는다 */
        const rows = (g.rows && g.rows.length) ? g.rows
            : g.lines.map((t, i) => ({ label: ['타고난 강점', '일·돈 방향', '지금 시기'][i], text: t }));
        return `<section class="pr-block pr-glance"><h2>한눈에 보는 핵심 총평</h2>${rows.map(r2 => `<p><b>${esc(r2.label)}</b> — ${esc(r2.text)}</p>`).join('')}</section>`;
    } catch (e) { return ''; }
}

function buildPrintHTML() {
    if (!STATE) return '';
    const r = STATE.result;
    const meta = STATE.meta || {};
    const yd = r.yongshinData || {};
    const st = yongshin(r);
    const s = structures(r);
    const year = STATE.year;
    const cr = cross(r, year);
    const gm = gongmang(r);
    const sl = sinsal(r);
    const memo = memoOfState();
    const manse = global.buildManseHTML ? global.buildManseHTML(r, { hourKnown: hourKnown(r) }) : '';
    const dlist = (r.daewoon.daewoons || []).filter(d => d.endYear >= (global.getMyeongriYear ? global.getMyeongriYear() : new Date().getFullYear())).slice(0, 4);
    const birth = `${r.solarDate.year}년 ${r.solarDate.month}월 ${r.solarDate.day}일${hourKnown(r) ? '' : ' (시간 모름)'}`;
    const age = new Date().getFullYear() - r.solarDate.year + 1;
    const name = meta.name && meta.name !== '손님' ? meta.name : '손님';

    return `
    <div class="pr-page">
        <div class="pr-head">
            <div>
                <p class="pr-brand">명리안 · 상담 리포트</p>
                <h1 class="pr-name">${esc(name)}</h1>
                <p class="pr-meta">${birth} · ${r.gender === 'female' ? '여자' : '남자'} · 세는나이 ${age}세 · ${esc(r.jasiRule === 'midnight' ? '자정분일' : r.jasiRule === 'yajasi' ? '야자시' : '조자시')}</p>
            </div>
            <div class="pr-ver">${VERSION}</div>
        </div>

        <section class="pr-block">
            <h2>사주팔자 · 만세력</h2>
            ${manse}
            <p class="pr-note">표 읽는 법 — 천간은 겉으로 드러나는 글자, 지지는 속에 깔린 글자, 지장간은 속에 숨은 글자예요. 성향 열 가지(십성)는 비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인이고, 12운성은 기운의 열두 단계, 12신살은 기질이 드러나는 살이에요.</p>
        </section>

        ${printGlanceHTML(r, year)}

        <section class="pr-block">
            <h2>핵심 요약</h2>
            <table class="pr-table">
                <tr><th>타고난 힘의 세기(신강·신약)</th><td>${esc(yd.strengthText || '')} ${yd.score != null ? `(${yd.score}점)` : ''}</td>
                    <th>일의 틀(격국)</th><td>${esc(r.gyeokguk || '')} · ${esc(s.seongpae.state)}</td></tr>
                <tr><th>${st.jong ? '세력을 따르는 처방(종격용신)' : '힘의 균형 처방(억부용신)'}</th><td>${OHN[st.eokbu]}(${OHH[st.eokbu]})</td>
                    <th>몸의 온도 처방(조후용신)</th><td>${st.johu.need ? OHN[st.johu.need] + '(' + OHH[st.johu.need] + ')' : '균형'}</td></tr>
                <tr><th>막힌 다리 처방(통관용신)</th><td>${st.tonggwan ? OHN[st.tonggwan] + '(' + OHH[st.tonggwan] + ')' : '—'}</td>
                    <th>받쳐 주는 기운(희신) / 거스르는 기운(기신)</th><td>${OHN[st.heeshin]} / ${st.gisin.map(o => OHN[o]).join('·') || '—'}</td></tr>
                <tr><th>비어 있는 자리(공망)</th><td>${gm.day.labels.join('·')} (년주 ${gm.year.labels.join('·')})</td>
                    <th>올해</th><td>${year}년 ${cr.seun.ganjiKor} · ${typeof fitTagText === 'function' ? fitTagText(cr.seunFit.key) : cr.seunFit.label}</td></tr>
            </table>
        </section>

        <section class="pr-block">
            <h2>10년 흐름(대운)</h2>
            <table class="pr-table pr-dw">
                <tr><th>대운</th><th>기간</th><th>성향(십성)·기운의 단계(12운성)</th><th>판정</th></tr>
                ${dlist.map(d => `<tr><td>${d.index}대운 ${esc(d.ganjiKor)}</td><td>${d.startYear}~${d.endYear}년 (${d.startAgeLabel || d.startAge}~${d.endAge}세)</td><td>${esc(typeof sipType === 'function' ? sipType(d.sipseong) : d.sipseong)} · ${esc(d.wunseong)}</td><td>${dwFit(r, d).label}</td></tr>`).join('')}
            </table>
        </section>

        <section class="pr-block">
            <h2>통변 요약</h2>
            ${crossNarrative(r, cr).filter(Boolean).slice(0, 3).map(p => `<p>${esc(p)}</p>`).join('')}
            ${s.list.slice(0, 2).map(x => `<p><b>${esc(x.name)}</b> — ${esc(x.text)}</p>`).join('')}
            <p class="pr-warn">※ 이 리포트는 전통 명리학의 참고용 해석이며, 의료·투자·법률 판단을 대신하지 않습니다.</p>
        </section>

        <section class="pr-block">
            <h2>주요 살(신살)</h2>
            <p>${sl.length ? sl.map(x => `${esc(x.name)}(${esc(x.hanja)}) ${esc(x.where.flatMap(w => String(w).split('·')).map(whereP).join('·'))}`).join(' · ') : '뚜렷하게 걸린 신살 없음'}</p>
        </section>

        <section class="pr-block pr-memo">
            <h2>상담 메모</h2>
            ${memo && memo.text ? esc(memo.text).replace(/\n/g, '<br>') : '<p class="pr-empty">기록된 메모가 없습니다.</p>'}
        </section>

        <div class="pr-foot">명리안 ${VERSION} · ${new Date().toLocaleDateString('ko-KR')}</div>
    </div>`;
}

function preparePrint() {
    if (!DOC) return;
    if (!STATE) { cleanupPrint(); return; }   // 결과 화면이 아니면 일반 인쇄를 방해하지 않는다
    let el = DOC.getElementById('printReport');
    if (!el) {
        el = DOC.createElement('div');
        el.id = 'printReport';
        el.className = 'print-report';
        DOC.body.appendChild(el);
    }
    el.innerHTML = buildPrintHTML();
    DOC.body.classList.add('print-mode');
}
function cleanupPrint() {
    if (!DOC) return;
    DOC.body.classList.remove('print-mode');
}
function printReport() {
    preparePrint();
    try { global.print(); } catch (e) { /* 인쇄 차단 환경 */ }
    setTimeout(cleanupPrint, 800);
}

/* ────────────────────────────────────────────────
   12. 이벤트 연결
   ──────────────────────────────────────────────── */
function bindGlobal() {
    if (!DOC || global.__v12Bound) return;
    global.__v12Bound = true;

    DOC.addEventListener('click', (e) => {
        const t = e.target;
        if (!t || !t.closest) return;

        const chip = t.closest('[data-cross-year]');
        if (chip) { renderCross(Number(chip.dataset.crossYear)); return; }

        const openYear = t.closest('[data-open-year]');
        if (openYear) { openDetail(Number(openYear.dataset.openYear)); return; }

        const dwCard = t.closest('.daewoon-item');
        if (dwCard && !t.closest('a') && !t.closest('[data-no-detail]')) {
            const idx = Number(dwCard.dataset.dw);
            const r = global.__v12Result;
            if (r && idx) {
                const dw = r.daewoon.daewoons.find(d => d.index === idx);
                const nowY = global.getMyeongriYear ? global.getMyeongriYear() : new Date().getFullYear();
                const y = dw ? (nowY >= dw.startYear && nowY <= dw.endYear ? nowY : dw.startYear) : nowY;
                openDetail(y);
            }
            return;
        }
        const yearCard = t.closest('.fortune-year-card');
        if (yearCard) {
            const y = Number(yearCard.dataset.year);
            if (y) openDetail(y);
            return;
        }

        const step = t.closest('[data-iljin-step]');
        if (step) {
            const input = DOC.getElementById('iljinDate');
            const base = parseDate(input && input.value) || new Date();
            base.setDate(base.getDate() + Number(step.dataset.iljinStep));
            renderIljin(ymd(base));
            return;
        }
        const today = t.closest('[data-iljin-today]');
        if (today) { renderIljin(ymd(new Date())); return; }

        if (t.id === 'btnMemo') {
            if (STATE) openMemoFromResult(STATE.meta);
            return;
        }
        if (t.id === 'btnPrintResult') {
            e.preventDefault();
            printReport();
            return;
        }
    });

    DOC.addEventListener('change', (e) => {
        if (e.target && e.target.id === 'iljinDate') renderIljin(e.target.value);
    });

    DOC.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { closeDetail(); closeMemo(); }
        const dwCard = e.target && e.target.closest && e.target.closest('.daewoon-item');
        if (dwCard && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            const idx = Number(dwCard.dataset.dw);
            const r = global.__v12Result;
            if (r && idx) {
                const dw = r.daewoon.daewoons.find(d => d.index === idx);
                if (dw) openDetail(dw.startYear);
            }
        }
    });

    global.addEventListener('beforeprint', preparePrint);
    global.addEventListener('afterprint', cleanupPrint);
}

/* ────────────────────────────────────────────────
   13. 챗GPT 복사 데이터 확장 · 통변 본문 보강
   ──────────────────────────────────────────────── */
function installWrappers() {
    if (global.__v12Wrapped) return;
    global.__v12Wrapped = true;

    /* ⑤ 복사 데이터 — 기존 payload 뒤에 v12 자료를 붙인다 */
    if (typeof global.buildMasterReadingPrompt === 'function') {
        const orig = global.buildMasterReadingPrompt;
        global.buildMasterReadingPrompt = function (result, options) {
            const out = orig.call(this, result, options);
            try {
                const o = options || {};
                const year = o.year || (global.getMyeongriYear ? global.getMyeongriYear() : new Date().getFullYear());
                const cr = cross(result, year);
                const st = yongshin(result);
                const gm = gongmang(result);
                const sl = sinsal(result);
                const sc = structures(result);
                const today = iljin(result, ymd(new Date()));
                const nowYr = year;
                const table = result.daewoon.daewoons.filter(d => d.endYear >= nowYr).slice(0, 3).map(d => ({
                    대운: `${d.index}대운 ${d.ganjiKor}`,
                    기간: `${d.startYear}~${d.endYear}`,
                    판정: dwFit(result, d).label,
                    세운: d.years.filter(y => y.year >= nowYr).map(y => {
                        const c = cross(result, y.year);
                        return `${y.year} ${y.ganjiKor} ${yearFit(result, y.year).label} ${c.branchHits.slice(0, 2).map(h => `${h.partner}${h.types.map(t => REL_SHORT[t]).join('')}`).join('/')}`;
                    })
                }));
                const extra = {
                    'v12버전': VERSION,
                    '3중교차': {
                        기준연도: year,
                        세운: `${cr.seun.ganjiKor}(${cr.seun.ganji}) ${cr.seunSipseong} · ${cr.seunFit.label}`,
                        대운: cr.dw ? `${cr.dw.index}대운 ${cr.dw.ganjiKor} · ${cr.dwFit.label}` : null,
                        천간합충: cr.stemHits.map(h => `${h.layer} ${ganLab(h.aGan)}×${h.partner} ${ganLab(h.bGan)} ${h.type === 'hap' ? '합(묶임)' : '충(부딪힘)'}`),
                        지지관계: cr.branchHits.map(h => `${h.layer} ${jiLab(h.aJi)}×${h.partner} ${jiLab(h.bJi)} ${h.types.map(t => REL_KOR[t]).join('·')}`),
                        삼합방합: cr.groups.map(g => `${g.name} ${g.complete ? '완성' : '미완'} (${g.layers.join(', ')})`),
                        핵심통변: crossNarrative(result, cr)
                    },
                    '용신입체': {
                        우선순위: st.priority, 우선이유: st.priorityText,
                        억부용신: st.labels.eokbu, 조후용신: st.labels.johu, 통관용신: st.labels.tonggwan,
                        통관이유: st.tonggwanText, 희신: OHN[st.heeshin], 기신: st.gisin.map(o => OHN[o])
                    },
                    '공망': {
                        일주기준: gm.day.labels, 년주기준: gm.year.labels,
                        원국: gm.natalHits.map(h => `${h.pos} ${h.ji}(${h.basis})`),
                        해공: gm.resolved.map(r => `${r.ji}←${r.with.join('·')}`),
                        충공: gm.activated.map(r => `${r.ji}←${r.with.join('·')}`)
                    },
                    '실전신살': sl.map(s => `${s.name}(${s.hanja}) ${s.where.join('·')} ${s.basis || ''}`.trim()),
                    '십이운성궁성': wunseongPalaces(result).map(w => `${w.pillar} ${w.name} — ${w.text}`),
                    '격국성패제화': {
                        격국: result.gyeokguk, 성패: sc.seongpae.state, 해설: sc.seongpae.text,
                        구조: sc.list.map(x => `${x.name} ${x.state} — ${x.text}`)
                    },
                    '대운세운교차표': table,
                    '오늘일진': {
                        날짜: today.date, 일진: `${today.ganjiKor}(${today.ganji})`, 십성: today.sipseong,
                        십이운성: today.wunseong, 판정: today.fit.label,
                        원국관계: today.rels.map(r => `${r.where} ${REL_SHORT[r.type]}`),
                        해설: today.lines
                    }
                };
                out.payload = Object.assign({}, out.payload, extra);
                out.user = JSON.stringify(out.payload, null, 2);
            } catch (err) {
                /* 확장 실패가 복사 자체를 막지 않게 한다 */
                if (global.console && global.console.warn) global.console.warn('v12 복사 데이터 확장을 건너뛰었어요:', err);
            }
            return out;
        };
    }

    /* ⑤ 통변 본문 — 구조·제화 단락은 v12.1부터 saju-voice.js가 격국·직업 흐름 안에 직접 넣는다.
       (예전처럼 본문 맨 끝에 따로 붙이지 않는다 — 문맥에서 떨어진 채 남던 문제를 없앴다.) */
}

/* ────────────────────────────────────────────────
   14. 공개 API
   ──────────────────────────────────────────────── */
const API = {
    VERSION,
    stemRelation, branchRelations,
    yongshin, fitOfGanji, dwFit, yearFit,
    gongmang, gongmangIdx, gongmangCheck, sinsal, wunseongPalaces, structures,
    cross, crossNarrative, iljin, groupScan,
    crossHTML, yongshinHTML, gongmangSinsalHTML, structureHTML, iljinHTML, detailBodyHTML,
    renderAll, renderIljin, renderCross, openDetail, closeDetail,
    openMemoFromResult, openMemoForRecord, getMemo, saveMemo, personKey,
    buildPrintHTML, preparePrint, printReport, cleanupPrint,
    getState: () => STATE
};
global.SajuV12 = API;

function boot() {
    bindGlobal();
    installWrappers();
    if (DOC && DOC.getElementById('resultSection')) {
        /* 결과 화면이 이미 떠 있으면 아무 것도 하지 않는다 */
    }
}
if (DOC) {
    if (DOC.readyState === 'loading') DOC.addEventListener('DOMContentLoaded', boot);
    else boot();
} else {
    boot();
}

})(typeof window !== 'undefined' ? window : this);
