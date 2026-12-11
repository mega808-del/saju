/* ═══════════════════════════════════════════════════
   명리안 - 사주팔자 운세 엔진 v5.2
   (동적 맞춤 풀이 + 일주 오프셋 보정 + 정밀 절기 공식 + 야자시분일 + 격국/형충파해/육친/카테고리 확장)
   ═══════════════════════════════════════════════════ */

/* ─── 데이터 ─── */
const GANS = [
    { name: '甲', hangul: '갑', ohaeng: 'wood', yinyang: 'yang' },
    { name: '乙', hangul: '을', ohaeng: 'wood', yinyang: 'yin' },
    { name: '丙', hangul: '병', ohaeng: 'fire', yinyang: 'yang' },
    { name: '丁', hangul: '정', ohaeng: 'fire', yinyang: 'yin' },
    { name: '戊', hangul: '무', ohaeng: 'earth', yinyang: 'yang' },
    { name: '己', hangul: '기', ohaeng: 'earth', yinyang: 'yin' },
    { name: '庚', hangul: '경', ohaeng: 'metal', yinyang: 'yang' },
    { name: '辛', hangul: '신', ohaeng: 'metal', yinyang: 'yin' },
    { name: '壬', hangul: '임', ohaeng: 'water', yinyang: 'yang' },
    { name: '癸', hangul: '계', ohaeng: 'water', yinyang: 'yin' }
];

const JIJIS = [
    { name: '子', hangul: '자', ohaeng: 'water', zodiac: '쥐', hiddenGans: ['壬', '癸'] },
    { name: '丑', hangul: '축', ohaeng: 'earth', zodiac: '소', hiddenGans: ['癸', '辛', '己'] },
    { name: '寅', hangul: '인', ohaeng: 'wood', zodiac: '호랑이', hiddenGans: ['戊', '丙', '甲'] },
    { name: '卯', hangul: '묘', ohaeng: 'wood', zodiac: '토끼', hiddenGans: ['甲', '乙'] },
    { name: '辰', hangul: '진', ohaeng: 'earth', zodiac: '용', hiddenGans: ['乙', '癸', '戊'] },
    { name: '巳', hangul: '사', ohaeng: 'fire', zodiac: '뱀', hiddenGans: ['戊', '庚', '丙'] },
    { name: '午', hangul: '오', ohaeng: 'fire', zodiac: '말', hiddenGans: ['丙', '己', '丁'] },
    { name: '未', hangul: '미', ohaeng: 'earth', zodiac: '양', hiddenGans: ['丁', '乙', '己'] },
    { name: '申', hangul: '신', ohaeng: 'metal', zodiac: '원숭이', hiddenGans: ['戊', '壬', '庚'] },
    { name: '酉', hangul: '유', ohaeng: 'metal', zodiac: '닭', hiddenGans: ['庚', '辛'] },
    { name: '戌', hangul: '술', ohaeng: 'earth', zodiac: '개', hiddenGans: ['辛', '丁', '戊'] },
    { name: '亥', hangul: '해', ohaeng: 'water', zodiac: '돼지', hiddenGans: ['戊', '甲', '壬'] }
];

const OHAENG_NAMES = { wood: '木 (목)', fire: '火 (화)', earth: '土 (토)', metal: '金 (금)', water: '水 (수)' };
const OHAENG_KOR = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
const OHAENG_CYCLE = ['wood', 'fire', 'earth', 'metal', 'water'];

function getRestrained(e) {
    const idx = OHAENG_CYCLE.indexOf(e);
    return OHAENG_CYCLE[(idx + 2) % 5];
}

function getOhaengRelation(myOhaeng, targetOhaeng) {
    if (myOhaeng === targetOhaeng) return 'same';
    const myIdx = OHAENG_CYCLE.indexOf(myOhaeng);
    const targetIdx = OHAENG_CYCLE.indexOf(targetOhaeng);
    const diff = (targetIdx - myIdx + 5) % 5;
    if (diff === 1) return 'produce';
    if (diff === 2) return 'control';
    if (diff === 3) return 'controlled';
    if (diff === 4) return 'nourish';
    return 'same';
}

const SIPSEONG_MAP = {
    'same_same': '비견', 'same_diff': '겁재',
    'produce_same': '식신', 'produce_diff': '상관',
    'control_same': '편재', 'control_diff': '정재',
    'controlled_same': '편관', 'controlled_diff': '정관',
    'nourish_same': '편인', 'nourish_diff': '정인'
};

function calcSipseong(myGanIdx, targetGanIdx) {
    const my = GANS[myGanIdx];
    const target = GANS[targetGanIdx];
    const relation = getOhaengRelation(my.ohaeng, target.ohaeng);
    const sameYinYang = my.yinyang === target.yinyang;
    let key = relation === 'same' ? (sameYinYang ? 'same_same' : 'same_diff') : relation + (sameYinYang ? '_same' : '_diff');
    return SIPSEONG_MAP[key] || '비견';
}

/* ═══════════════════════════════════════════════════════════════════
   v12.7 — 명리 용어 눈높이 사전 (TERM127)
   ─ 명리학을 모르는 사람도 읽을 수 있도록, 모든 화면 문장은
     '일상어 설명(명리 용어)' 꼴로 쓴다. 용어는 괄호 안에 그대로 남긴다.
   ─ 같은 설명이 기계적으로 반복되지 않도록 표현을 두세 가지로 돌려 쓴다.
   ═══════════════════════════════════════════════════════════════════ */
const TERM127_SIP = {
    '비견': { type: '내 힘·독립형', what: ['내 몫과 내 이름을 스스로 챙기는 힘', '남이 정한 판보다 내 기준으로 서는 힘', '내 이름으로 서서 몫을 지키는 힘'] },
    '겁재': { type: '경쟁·공유형', what: ['아는 사람과 돈을 나눠 쓰며 겨루는 힘', '인정과 돈이 뒤섞여 지출이 늘어나는 힘'] },
    '식신': { type: '만들기·먹기형', what: ['손으로 만들어 먹고사는 밥벌이를 여는 힘', '기술과 결과물로 생활을 지탱하는 힘', '만들고 돌봐 생활을 꾸리는 힘'] },
    '상관': { type: '말·재주형', what: ['말과 재주로 나를 밖에 드러내는 힘', '재능을 밖으로 꺼내 평가받는 힘', '말과 솜씨로 이름을 알리는 힘'] },
    '편재': { type: '큰 거래·사업형', what: ['큰돈과 바깥 거래를 보는 사업 수완', '기회를 잡아 일의 규모를 키우는 감각', '바깥에서 돈을 벌어오는 장사 감각'] },
    '정재': { type: '고정수입·관리형', what: ['숫자와 계약을 정확히 관리해 지키는 힘', '들어온 돈을 새지 않게 지키는 힘', '정해진 수입을 알뜰히 쌓는 힘'] },
    '편관': { type: '책임·압박형', what: ['압박과 책임을 끝까지 견디는 힘', '무거운 책임을 떠안고 버티는 힘', '압력을 이기고 맡은 일을 해내는 힘'] },
    '정관': { type: '직책·절차형', what: ['직책과 절차를 지켜 신뢰를 쌓는 힘', '역할과 규칙을 지켜 자리를 굳히는 힘', '맡은 자리와 규칙을 지키는 힘'] },
    '편인': { type: '연구·기술형', what: ['혼자 깊이 파고들어 기술과 문서로 값을 만드는 힘', '아무도 안 보는 틈을 파고들어 전문성을 만드는 힘', '혼자 오래 파서 전문성으로 바꾸는 힘'] },
    '정인': { type: '배움·후원형', what: ['배움과 후원으로 뒤에서 받쳐 주는 힘', '자격과 문서가 나를 밀어 주는 힘', '학습과 자격이 삶을 받쳐 주는 힘', '배움과 문서가 뒤를 받쳐 주는 힘'] }
};
const TERM127_GROUP = {
    '비겁': ['내 힘과 경쟁심으로 밀고 나가는 쪽', '내 몫을 지키려는 힘의 묶음'],
    '식상': ['재능과 결과물을 밖으로 꺼내는 쪽', '만들고 말해 평가받는 힘의 묶음'],
    '재성': ['돈과 수입을 숫자로 다루는 쪽', '현실의 돈과 계약을 보는 힘의 묶음'],
    '관성': ['규율과 절차를 지키는 쪽', '조직과 규칙에 맞서는 힘의 묶음'],
    '인성': ['배움과 문서, 후원으로 받쳐 주는 쪽', '준비와 보호를 맡는 힘의 묶음']
};
const TERM127_POS = {
    '년지': ['집안·초년(년지)', '집안(년지)', '초년(년지)'],
    '월지': ['직장·사회(월지)', '태어난 달(월지)', '사회(월지)'],
    '일지': ['나·배우자(일지)', '배우자(일지)', '내면(일지)'],
    '시지': ['자녀·말년(시지)', '노후(시지)', '자녀(시지)'],
    '년간': ['집안 겉(년간)', '초년 겉(년간)'],
    '월간': ['직장 겉(월간)', '사회 겉(월간)'],
    '일간': ['나(일간)', '내 글자(일간)'],
    '시간': ['자녀의 겉(시주 천간)', '노후의 겉(시주 천간)'],
    '천간': ['겉(천간)', '바깥(천간)'],
    '지지': ['속(지지)', '안(지지)']
};
const TERM127_REL = {
    hap: ['서로 묶이는 합(六合)', '서로 붙는 합(六合)', '한데 묶이는 합(六合)', '이어지는 합(六合)', '붙는 합(六合)'],
    chung: ['정면으로 부딪히는 충(沖)', '서로 밀어내는 충(沖)', '부딪히는 충(沖)', '맞서는 충(沖)', '정면 충(沖)'],
    hyeong: ['서로 긁는 형(刑)', '틈이 생기는 형(刑)', '긁히는 형(刑)', '어긋나는 형(刑)', '마찰이 생기는 형(刑)'],
    pa: ['정한 약속이 틀어지는 파(破)', '맺은 것이 어긋나는 파(破)', '틀어지는 파(破)'],
    hae: ['은근히 새어 나가는 해(害)', '속으로 상하는 해(害)', '새는 해(害)'],
    banhap: ['절반만 이어지는 반합(半合)', '반쯤만 맺어지는 반합(半合)', '조건이 맞아야 붙는 반합(半合)', '절반의 반합(半合)', '맞물림이 약한 반합(半合)'],
    jahyeong: ['스스로를 긁는 자형(自刑)', '제 안에서 부딪히는 자형(自刑)'],
    samhap: ['세 글자가 힘을 합치는 삼합(三合)', '셋이 모여 힘을 키우는 삼합(三合)'],
    banghap: ['한쪽으로 뭉치는 방합(方合)', '같은 방향으로 모이는 방합(方合)']
};
const TERM127_FIT = {
    yong: { label: '용신운', plain: '이 사주를 편하게 해 주는 운(용신)', tag: '용신(도움)' },
    hee: { label: '희신운', plain: '도움을 옆에서 받쳐 주는 운(희신)', tag: '희신(받침)' },
    gi: { label: '기신운', plain: '이 사주를 거스르는 운(기신)', tag: '기신(거슬림)' },
    gi_weak: { label: '주의운', plain: '조심해서 지켜야 하는 운(주의)', tag: '주의(조심)' },
    jung: { label: '중립운', plain: '밀어 주는 힘도 누르는 힘도 크지 않은 중립 운', tag: '중립' }
};
const TERM127_GYEOK = {
    '건록격': '내 이름으로 버는 유형', '비견격': '내 몫을 직접 챙기는 유형', '월겁격': '내 몫과 지분을 챙기는 유형',
    '겁재격': '경쟁 속에서 몫을 키우는 유형', '식신격': '만들고 돌보는 유형', '상관격': '말과 재주로 평가받는 유형',
    '편재격': '큰 거래와 큰돈을 보는 유형', '정재격': '숫자와 계약을 관리하는 유형', '편관격': '압박과 책임을 견디는 유형',
    '칠살격': '압박과 책임을 견디는 유형', '정관격': '직책과 절차를 지키는 유형', '편인격': '연구·기술로 남이 안 보는 분야를 파는 유형',
    '정인격': '배움과 후원으로 서는 유형', '양인격': '추진력이 칼날 같은 유형', '종격': '강한 세력을 따라가는 유형'
};
let _term127Seq = 0;
function term127Pick(arr, seed) {
    if (!arr || !arr.length) return '';
    if (seed === undefined || seed === null) seed = _term127Seq++ * 7 + 3;
    return arr[Math.abs(Number(seed) || 0) % arr.length];
}
function sipWhat(name, seed) { const e = TERM127_SIP[name]; return e ? term127Pick(e.what, seed) : ''; }
function sipType(name) { const e = TERM127_SIP[name]; return e ? `${e.type}(${name})` : name; }
function sipPlain(name, seed) { const e = TERM127_SIP[name]; return e ? `${term127Pick(e.what, seed)}(${name})` : name; }
function groupPlain(g, seed) { const a = TERM127_GROUP[g]; return a ? `${term127Pick(a, seed)}(${g})` : g; }
function posPlain(pos, seed) { const a = TERM127_POS[pos]; return a ? term127Pick(a, seed) : pos; }
function relPlain(type, seed) { return term127Pick(TERM127_REL[type] || [], seed); }
function fitPlain(key) { const f = TERM127_FIT[key]; return f ? f.plain : ''; }
function fitTagText(key) { const f = TERM127_FIT[key]; return f ? f.tag : ''; }
function gyeokPlain(gyeokguk) {
    const name = String(gyeokguk || '');
    const base = name.replace(/\(.*$/, '');
    const plain = TERM127_GYEOK[base];
    return plain ? `${plain}, 곧 ${name}` : name;
}
function strongPlain(isStrong) { return isStrong ? '타고난 힘이 센 사주(신강)' : '타고난 힘이 약한 사주(신약)'; }
const TERM127_STRUCT = {
    '상관패인': '말과 재주를 문서와 배움이 잡아 주는 구조', '살인상생': '압박을 문서와 자격으로 넘기는 구조',
    '식신제살': '압박을 결과물로 눌러 이기는 구조', '비겁생식상': '내 힘과 경쟁심을 결과물로 돌려 성과를 남기는 구조',
    '재다신약': '돈과 일이 몸보다 많은 구조', '상관견관': '규칙과 재주가 부딪히는 구조',
    'jonggyeok': '한 세력이 절반을 넘어 그 방향을 따라가는 구조'
};
function structPlain(key) { return TERM127_STRUCT[key] || ''; }
if (typeof window !== 'undefined') {
    window.SAJU_TERM = {
        SIP: TERM127_SIP, GROUP: TERM127_GROUP, POS: TERM127_POS, REL: TERM127_REL, FIT: TERM127_FIT, GYEOK: TERM127_GYEOK,
        sipWhat, sipType, sipPlain, groupPlain, posPlain, relPlain, fitPlain, fitTagText, gyeokPlain, structPlain, strongPlain, pick: term127Pick
    };
}

/* ═══════════════════════════════════════════
   음력 / 양력 정밀 상호 변환 (KoreanLunarCalendar)
   ═══════════════════════════════════════════ */

function lunarToSolar(lunarYear, lunarMonth, lunarDay, isIntercalation = false) {
    if (typeof KoreanLunarCalendar !== 'undefined') {
        try {
            const cal = new KoreanLunarCalendar();
            const ok = cal.setLunarDate(lunarYear, lunarMonth, lunarDay, isIntercalation);
            if (ok === false) {
                console.warn('Lunar date out of range:', lunarYear, lunarMonth, lunarDay, isIntercalation);
                return null;
            }
            const solar = cal.getSolarCalendar();
            const back = solarToLunar(solar.year, solar.month, solar.day);
            if (!back || back.year !== lunarYear || back.month !== lunarMonth || back.day !== lunarDay || !!back.intercalation !== !!isIntercalation) return null;
            return { year: solar.year, month: solar.month, day: solar.day };
        } catch (e) {
            console.warn('Lunar to solar error:', e);
        }
    }
    return null;
}

function solarToLunar(solarYear, solarMonth, solarDay) {
    if (typeof KoreanLunarCalendar !== 'undefined') {
        try {
            const cal = new KoreanLunarCalendar();
            const ok = cal.setSolarDate(solarYear, solarMonth, solarDay);
            if (ok === false) {
                console.warn('Solar date out of range:', solarYear, solarMonth, solarDay);
                return null;
            }
            const lunar = cal.getLunarCalendar();
            return { year: lunar.year, month: lunar.month, day: lunar.day, intercalation: lunar.intercalation };
        } catch (e) {
            console.warn('Solar to lunar error:', e);
        }
    }
    return null;
}

/* ═══════════════════════════════════════════
   사주 4주 계산 (절기 및 시각 반영)
   ═══════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   ★ v5.2 정밀 절기(節氣) 엔진 - 천문 근사 공식 (NOAA/AA 태양황경 기준)
   - 태양 황경이 15° 간격(입춘=315°)을 지나는 시각을 뉴턴 반복으로 계산
   - 정확도 약 ±1~2분 (사주 월주/연주/대운 기산 경계 판정에 충분)
   - 검증 앵커: 2024 입춘=2/4 17:27 KST / 2000 입춘=2/4 21:40 / 1984 입춘=2/5 00:19
               / 1992 청명=4/4 21:45 / 2024 동지=12/21 18:21
   ═══════════════════════════════════════════ */
const RAD = Math.PI / 180;

function jdFromGregorian(y, m, d) {
    // 그레고리력 (y, m, d) 0시(UT)의 율리우스일
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100);
    const B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function gregorianFromJD(jd) {
    // 율리우스일 → 그레고리력 (일은 소수부 포함)
    jd = jd + 0.5;
    const Z = Math.floor(jd);
    const F = jd - Z;
    let A = Z;
    if (Z >= 2299161) {
        const alpha = Math.floor((Z - 1867216.25) / 36524.25);
        A = Z + 1 + alpha - Math.floor(alpha / 4);
    }
    const B = A + 1524;
    const C = Math.floor((B - 122.1) / 365.25);
    const D = Math.floor(365.25 * C);
    const E = Math.floor((B - D) / 30.6001);
    const day = B - D - Math.floor(30.6001 * E) + F;
    const mm = (E < 14) ? E - 1 : E - 13;
    const yy = (mm > 2) ? C - 4716 : C - 4715;
    return { y: yy, m: mm, d: day };
}

function sunApparentLongitude(T) {
    // T = J2000 이후 세기수, 태양 겉보기 황경(도) - Meeus 근사 (정확도 ~1분)
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * RAD)
            + (0.019993 - 0.000101 * T) * Math.sin(2 * M * RAD)
            + 0.000289 * Math.sin(3 * M * RAD);
    const omega = 125.04 - 1934.136 * T;
    return L0 + C - 0.00569 - 0.00478 * Math.sin(omega * RAD);
}

const _termCache = {};
const WOLJEOL_LON = [315, 345, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285]; // 입춘~소한 (황경)
const LON_TO_BRANCH = { 315: 2, 345: 3, 15: 4, 45: 5, 75: 6, 105: 7, 135: 8, 165: 9, 195: 10, 225: 11, 255: 0, 285: 1 };
// 24절기 전체 추정일 (정확한 수렴을 위해 중기 포함) - 황경: 입춘315→우수330→경칩345→춘분0→청명15→...
const TERM_GUESS = { 315: [2, 4], 330: [2, 19], 345: [3, 6], 0: [3, 21], 15: [4, 5], 30: [4, 20],
                     45: [5, 6], 60: [5, 21], 75: [6, 6], 90: [6, 21], 105: [7, 7], 120: [7, 23],
                     135: [8, 8], 150: [8, 23], 165: [9, 8], 180: [9, 23], 195: [10, 8], 210: [10, 23],
                     225: [11, 8], 240: [11, 22], 255: [12, 7], 270: [12, 22], 285: [1, 6], 300: [1, 20] };

// 한국천문연구원 달력자료 https://astro.kasi.re.kr/life/post/calendardata
// 2024~2027 24절기(양력 월별 두 절기, 일·시·분). 표 외 연도는 기존 근사식 사용.
const KASI_TERM_TABLE = {
  2024: [[6,5,49],[20,23,7],[4,17,27],[19,13,13],[5,11,23],[20,12,6],[4,16,2],[19,23,0],[5,9,10],[20,22,0],[5,13,10],[21,5,51],[6,23,20],[22,16,44],[7,9,9],[22,23,55],[7,12,11],[22,21,44],[8,4,0],[23,7,15],[7,7,20],[22,4,56],[7,0,17],[21,18,21]],
  2025: [[5,11,33],[20,5,0],[3,23,10],[18,19,7],[5,17,7],[20,18,1],[4,21,49],[20,4,56],[5,14,57],[21,3,55],[5,18,57],[21,11,42],[7,5,5],[22,22,29],[7,14,52],[23,5,34],[7,17,52],[23,3,19],[8,9,41],[23,12,51],[7,13,4],[22,10,36],[7,6,5],[22,0,3]],
  2026: [[5,17,23],[20,10,45],[4,5,2],[19,0,52],[5,22,59],[20,23,46],[5,3,40],[20,10,39],[5,20,49],[21,9,37],[6,0,48],[21,17,25],[7,10,57],[23,4,13],[7,20,43],[23,11,19],[7,23,41],[23,9,5],[8,15,29],[23,18,38],[7,18,52],[22,16,23],[7,11,53],[22,5,50]],
  2027: [[5,23,10],[20,16,30],[4,10,46],[19,6,33],[6,4,40],[21,5,25],[5,9,17],[20,16,18],[6,2,25],[21,15,18],[6,6,26],[21,23,11],[7,16,37],[23,10,5],[8,2,27],[23,17,14],[8,5,28],[23,15,2],[8,21,17],[24,0,33],[8,0,39],[22,22,16],[7,17,38],[22,11,42]]
};

function findSolarTermTime(year, targetLon) {
    // 해당 연도의 특정 황경 절입 시각(KST 벽시계 기준 Date) 반환
    const key = year + '-' + targetLon;
    if (_termCache[key]) return _termCache[key];
    const tableIndex = ((targetLon - 285 + 360) % 360) / 15;
    const row = KASI_TERM_TABLE[year]?.[tableIndex];
    if (row) return (_termCache[key] = new Date(year, Math.floor(tableIndex/2), ...row));
    const guess = TERM_GUESS[targetLon] || [2, 4];
    let T = (jdFromGregorian(year, guess[0], guess[1]) - 2451545.0) / 36525.0;
    for (let i = 0; i < 10; i++) {
        let dLon = sunApparentLongitude(T) - targetLon;
        dLon = ((dLon % 360) + 540) % 360 - 180;
        if (Math.abs(dLon) < 1e-7) break;
        T -= dLon / 36000.76983; // 도/세기
    }
    const jdKST = 2451545.0 + T * 36525.0 + 9 / 24; // UT → KST(+9h)
    const g = gregorianFromJD(jdKST);
    const totalMin = Math.round((g.d - Math.floor(g.d)) * 24 * 60);
    const h = Math.floor(totalMin / 60);
    const min = totalMin % 60;
    const result = new Date(g.y, g.m - 1, Math.floor(g.d), h, min);
    _termCache[key] = result;
    return result;
}

/* ★ v7.6: 분(分)을 보존하는 Date 생성 — new Date(..., 17.35)의 시 절삭 버그 제거 */
function dateAtMinute(year, month, day, hour) {
    const hv = (hour === null || hour === undefined) ? 12 : hour;
    return new Date(year, month - 1, day, 0, Math.round(hv * 60));
}

function getMonthJiIdx(year, month, day, hour = 12) {
    // ★ v5.2: 연도별 실제 12월절 시각 기준으로 월지 판정 (고정일 근사 제거)
    const now = dateAtMinute(year, month, day, hour);
    let best = null, bestLon = null;
    for (const yr of [year - 1, year]) {
        for (const lon of WOLJEOL_LON) {
            const t = findSolarTermTime(yr, lon);
            if (t <= now && (!best || t > best)) { best = t; bestLon = lon; }
        }
    }
    return bestLon === null ? 2 : LON_TO_BRANCH[bestLon];
}

function calcYearPillar(year, month, day, hour = 12) {
    // ★ v5.2: 실제 입춘 시각(황경 315°) 기준으로 연주 판정
    const ipchun = findSolarTermTime(year, 315);
    const now = dateAtMinute(year, month, day, hour);
    let adjustedYear = year;
    if (now < ipchun) adjustedYear = year - 1;
    const ganIdx = ((adjustedYear - 4) % 10 + 10) % 10;
    const jiIdx = ((adjustedYear - 4) % 12 + 12) % 12;
    return { gan: GANS[ganIdx], ji: JIJIS[jiIdx], ganIdx, jiIdx, year: adjustedYear };
}

function calcMonthPillar(year, month, day, yearGanIdx, hour = 12) {
    const monthBranchIdx = getMonthJiIdx(year, month, day, hour);
    const inMonthGan = ((yearGanIdx % 5) * 2 + 2) % 10;
    // ★ v5.1 보정: 인월(寅, 2) 기준 오프셋을 12지지 순환으로 래핑 처리
    // (子월=0, 丑월=1은 인월 이전이므로 +10, +11 스텝이 되어야 정확함)
    // 검증: 2000-01-01=丙子월 / 2024-01-01=甲子월 / 1900-01-01=丙子월
    const offset = ((monthBranchIdx - 2) % 12 + 12) % 12;
    const monthGanIdx = ((inMonthGan + offset) % 10 + 10) % 10;
    return { gan: GANS[monthGanIdx], ji: JIJIS[monthBranchIdx], ganIdx: monthGanIdx, jiIdx: monthBranchIdx };
}

function calcDayPillar(year, month, day) {
    const BASE_DATE = new Date(1900, 0, 1);
    const targetDate = new Date(year, month - 1, day);
    const diff = Math.round((targetDate - BASE_DATE) / (24 * 60 * 60 * 1000));
    // ★ 일주(日柱) 오프셋 보정 (v5.0): 1900-01-01 = 甲戌일(지수 10) 기준
    // 검증 앵커 3중: 1949-10-01=甲子일 / 2000-01-01=戊午일 / 2024-01-01=甲子일
    const index = ((diff + 10) % 60 + 60) % 60;
    const ganIdx = index % 10;
    const jiIdx = index % 12;
    return { gan: GANS[ganIdx], ji: JIJIS[jiIdx], ganIdx, jiIdx };
}

/* ★ v7.6: 시간 계층 — 경도·균시차·역사 표준시·서머타임
   - 기본(옵션 없음): 기존 호환을 위해 서울 고정 −30분만 적용한다.
   - options.precise: 출생지 경도 + 균시차까지 적용한다.
   - options.applyDst: 1948~51·1955~60·1987~88 서머타임을 표준시로 환산한다.
   - 연·월주는 실제 표준시 순간, 시지는 진태양시, 일주 변경은 자시 규칙으로 분리한다. */
const BIRTH_PLACES = {
    seoul_gg: { name: '서울/경기', lon: 127.0 },
    incheon: { name: '인천', lon: 126.7 },
    busan_gn: { name: '부산/경남', lon: 129.1 },
    daegu_gb: { name: '대구/경북', lon: 128.6 },
    gwangju_jn: { name: '광주/전남', lon: 126.9 },
    daejeon_cc: { name: '대전/충청', lon: 127.4 },
    ulsan: { name: '울산', lon: 129.3 },
    gangwon: { name: '강원', lon: 128.2 },
    jeonbuk: { name: '전북', lon: 127.1 },
    jeju: { name: '제주', lon: 126.5 }
};

function koreaUtcOffsetHours(y, m, d) {
    const t = y * 10000 + m * 100 + d;
    if (t >= 19080401 && t < 19120101) return 8.5;
    if (t >= 19540321 && t <= 19610809) return 8.5;
    return 9;
}

const KOREA_DST_RANGES = [
    [19480601, 19480913], [19490403, 19490911], [19500402, 19500910], [19510506, 19510909],
    [19550505, 19550911], [19560520, 19560930], [19570505, 19570922], [19580504, 19580921],
    [19590503, 19590920], [19600501, 19600918], [19870510, 19871011], [19880508, 19881009]
];
function isKoreaDst(y, m, d) {
    const t = y * 10000 + m * 100 + d;
    return KOREA_DST_RANGES.some(r => t >= r[0] && t <= r[1]);
}

/* NOAA 근사 균시차(분) — 진태양시 = 표준시 + 경도보정 + 균시차 */
function equationOfTimeMinutes(y, m, d, hour) {
    const start = new Date(y, 0, 1);
    const day = Math.floor((new Date(y, m - 1, d) - start) / 86400000) + 1;
    const gamma = 2 * Math.PI / 365 * (day - 1 + (hour - 12) / 24);
    return 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
        - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
}

function resolveBirthTime(y, m, d, hourVal, options = {}) {
    const opts = options || {};
    const known = hourVal !== null && hourVal !== undefined && hourVal !== '';
    const inputMinutes = known ? Math.round(parseFloat(hourVal) * 60) : 12 * 60;
    const dstApplied = known && !!opts.applyDst && isKoreaDst(y, m, d);
    const stdOffset = koreaUtcOffsetHours(y, m, d);
    // 입력 벽시계를 KST 표준시(UTC+9) 벽시계로 환산
    const stdShift = Math.round((9 - stdOffset) * 60) + (dstApplied ? -60 : 0);
    const stdDate = new Date(y, m - 1, d, 0, inputMinutes + stdShift);
    const stdClockMin = ((inputMinutes + stdShift) % 1440 + 1440) % 1440;

    const placeKey = opts.birthPlace && BIRTH_PLACES[opts.birthPlace] ? opts.birthPlace : 'seoul_gg';
    const place = BIRTH_PLACES[placeKey];
    const precise = !!opts.precise;
    const lonCorr = precise ? (place.lon - 135) * 4 : -30;
    const eot = (precise && opts.equationOfTime !== false)
        ? equationOfTimeMinutes(stdDate.getFullYear(), stdDate.getMonth() + 1, stdDate.getDate(), stdDate.getHours() + stdDate.getMinutes() / 60)
        : 0;
    const solarShift = Math.round(lonCorr + eot);
    const solarClockMin = ((stdClockMin + solarShift) % 1440 + 1440) % 1440;
    const solarDate = new Date(stdDate.getTime());
    solarDate.setMinutes(solarDate.getMinutes() + solarShift);
    const isYajasi = known && solarClockMin >= 23 * 60;

    return {
        known, stdDate, solarDate, stdClockMin, solarClockMin, solarShift,
        isYajasi,
        meta: {
            inputMinutes,
            standardOffset: stdOffset,
            dstApplied,
            place: place.name,
            longitude: place.lon,
            longitudeCorrection: Math.round(lonCorr * 10) / 10,
            equationOfTime: Math.round(eot * 10) / 10,
            solarCorrection: solarShift,
            precise,
            method: precise ? (eot ? '정밀 태양시 보정(출생지 경도+균시차)' : '출생지 경도 보정') : '동경 127.5° 기준 −30분 · 해의 위치 보정(균시차) 미적용',
            equationOfTimeApplied: !!eot
        }
    };
}

function calcHourPillar(solarMinutes, dayGanIdx) {
    const jiIdx = (solarMinutes === null || solarMinutes === undefined)
        ? 0
        : Math.floor((((solarMinutes % 1440) + 1440) % 1440 + 60) % 1440 / 120);
    const jaSiGan = ((dayGanIdx % 5) * 2) % 10;
    const ganIdx = (jaSiGan + jiIdx) % 10;
    return { gan: GANS[ganIdx], ji: JIJIS[jiIdx], ganIdx, jiIdx };
}

function countOhaeng(pillars, hourKnown = true) {
    const count = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    pillars.forEach((p, i) => {
        if (i === 3 && !hourKnown) return;
        if (count[p.gan.ohaeng] !== undefined) count[p.gan.ohaeng]++;
        if (count[p.ji.ohaeng] !== undefined) count[p.ji.ohaeng]++;
    });
    return count;
}

const YUK_HAP = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
const YUK_CHUNG = { 0: 6, 6: 0, 1: 7, 7: 1, 2: 8, 8: 2, 3: 9, 9: 3, 4: 10, 10: 4, 5: 11, 11: 5 };

function checkJiJiRelation(jiIdx1, jiIdx2) {
    if (YUK_HAP[jiIdx1] === jiIdx2) return 'hap';
    if (YUK_CHUNG[jiIdx1] === jiIdx2) return 'chung';
    return null;
}

/* ═══════════════════════════════════════════
   대운 계산 엔진 (원본 파일 100% 동일)
   ═══════════════════════════════════════════ */

const DAEWOON_DESCRIPTIONS = [
    { title: '소년기', desc: '성장과 학습의 시기입니다. 기초를 다지고 자신의 재능을 발견하는 중요한 시기입니다.' },
    { title: '청년기', desc: '사회에 첫발을 내딛고 자신의 위치를 찾아가는 시기입니다. 도전과 모험이 필요한 때입니다.' },
    { title: '장년기', desc: '사회적 입지가 확립되고 전문성이 발휘되는 시기입니다. 자신의 분야에서 최고의 성과를 낼 수 있습니다.' },
    { title: '중년기', desc: '안정과 성숙의 시기입니다. 그동안 쌓아온 경험과 지혜가 빛을 발합니다.' },
    { title: '장년후기', desc: '풍요와 여유의 시기입니다. 후배를 양성하고 지식을 나누는 보람을 느낍니다.' },
    { title: '노년기', desc: '지혜와 통찰의 시기입니다. 인생을 되돌아보며 내면의 평화를 찾습니다.' }
];

/* ★ v5.0: 대운 설명을 해당 대운 천간(십성) + 지지 오행 + 나이 구간에 따라 동적으로 조합 */
function generateDaewoonDesc(ganIdx, jiIdx, dayGanIdx, decadeIdx) {
    const decade = DAEWOON_DESCRIPTIONS[Math.min(decadeIdx, DAEWOON_DESCRIPTIONS.length - 1)];
    const phase = SIPSEONG_PHASE[calcSipseong(dayGanIdx, ganIdx)] || '';
    const jiOhaeng = JIJIS[jiIdx].ohaeng;
    const ganKor = GANS[ganIdx].hangul;
    const jiKor = JIJIS[jiIdx].hangul;
    const jiFlavor = OHAENG_CHARACTER[jiOhaeng].trait;
    return `${decade.desc} 이 시기의 기운은 ${ganKor}${jiKor}(${OHAENG_KOR[GANS[ganIdx].ohaeng]}·${OHAENG_KOR[jiOhaeng]})${josaOf(jiKor, '으로')} ${jiFlavor}의 에너지가 담겨 있으며, ${phase}`;
}

/* ═══════════════════════════════════════════
   ★ v6.0 대운(大運) 엔진
   1) 기산: 실제 12월절 절입 '날짜'와 출생 '날짜'의 차이 (시각 제외)
      - 순행(양남·음녀): 다음 절입일 - 출생일
      - 역행(음남·양녀): 출생일 - 이전 절입일
      - ★ v11.1: 연·월·일의 달력 날짜 수 차이만 센다(같은 날이면 0일).
        시각(분)은 startAge 판정에 쓰지 않고 참고값(diffMinutes)으로만 남긴다.
   2) 대운수: 3일 = 1년 — 날짜 수 ÷ 3.
      첫 번째 대운은 소수점 첫째 자리까지 버림 표기(예: 7.3), 두 번째 대운부터는 반올림 정수 + 10×순번.
      (1일=4개월 환산·최소 대운수 1세 유지.)
   3) 연도: 한국 나이(출생연도 = 1세) 기준.
      대운 시작연도 = 출생연도 + (대운수 - 1), 각 대운은 10개 연도(시작연도 ~ 시작연도+9).
   4) 세운: 대운 기간의 10개 연도를 1:1로 붙이고, 간지는 입춘(황경 315°) 절입 이후 기준.
   ═══════════════════════════════════════════ */

function findAdjacentJeolgi(birthDate, isForward) {
    // 12월절(입춘~소한)만 사용 — 中氣(춘분 등)를 절기로 오인하지 않는다.
    const y = birthDate.getFullYear();
    const years = isForward ? [y, y + 1] : [y - 2, y - 1, y];
    let best = null;
    for (const yr of years) {
        for (const lon of WOLJEOL_LON) {
            const t = findSolarTermTime(yr, lon);
            if (isForward) {
                if (t > birthDate && (!best || t < best)) best = t;
            } else {
                if (t <= birthDate && (!best || t > best)) best = t;
            }
        }
    }
    return best;
}

/* 대운수 산출 — 절입일과 출생일의 '날짜 수' 차이(시각 제외) ÷ 3 = 대운수
   - 첫 대운은 소수점 첫째 자리까지 버림(startAgeDecimal, 예: 7.3), 두 번째 대운부터는 반올림 정수 + 10×순번
   - startAge(정수)는 대운 시작 연도(출생연도+대운수-1) 계산에 쓰는 값이라 반올림 정수로 유지한다. */
function calcDaewoonStartAge(birthDate, isForward, dateBasis) {
    const jeolgi = findAdjacentJeolgi(birthDate, isForward);
    if (!jeolgi) {
        return { startAge: 1, startAgeExact: 1, startAgeDecimal: 1, startAgeMonths: 0, diffMinutes: 0, diffDays: 0, quotient: 0, remainderDays: 0, jeolgiDate: null, dateBasis: null };
    }
    // 참고용 분 단위 차이(표시·검증용). 대운수 판정에는 쓰지 않는다.
    const diffMinutes = Math.abs(Math.round((jeolgi.getTime() - birthDate.getTime()) / 60000));
    // ★ v11.1: 시각을 빼고 연·월·일 날짜 수만 센다.
    //   기준 날짜 = 보정된 출생일(solarDate, 자시로 옮긴 날짜가 아님)의 Y-M-D.
    const basis = (dateBasis instanceof Date && !isNaN(dateBasis.getTime())) ? dateBasis : birthDate;
    const by = basis.getFullYear(), bm = basis.getMonth() + 1, bd = basis.getDate();
    const jy = jeolgi.getFullYear(), jm = jeolgi.getMonth() + 1, jd = jeolgi.getDate();
    const diffDays = Math.abs(Date.UTC(jy, jm - 1, jd) - Date.UTC(by, bm - 1, bd)) / 86400000;
    const startAgeExact = diffDays / 3;
    const quotient = Math.floor(startAgeExact);
    const remainderDays = diffDays - quotient * 3;
    const startAgeMonths = Math.round(remainderDays * 4);          // 1일 = 4개월
    const startAgeDecimal = Math.max(1, Math.floor(startAgeExact * 10) / 10);   // 첫 대운 표기(소수점 버림 · 최소 1세, v11.6 A7)
    let startAge = Math.round(startAgeExact);                       // 두 번째 대운부터 반올림값
    if (!isFinite(startAge) || startAge < 1) startAge = 1;
    return { startAge, startAgeExact, startAgeDecimal, startAgeMonths, diffMinutes, diffDays, quotient, remainderDays, jeolgiDate: jeolgi, dateBasis: basis };
}

/* 세운 간지 — 서기 Y년은 입춘 절입 시각부터 적용되는 (Y-4)의 60갑자 */
function getIpchunYearPillar(year) {
    const ganIdx = ((year - 4) % 10 + 10) % 10;
    const jiIdx = ((year - 4) % 12 + 12) % 12;
    return { gan: GANS[ganIdx], ji: JIJIS[jiIdx], ganIdx, jiIdx, ipchun: findSolarTermTime(year, 315) };
}

/* 대운 1개 구간의 10년 치 세운 배열 (연도·한국나이·간지·십성) */
function buildDaewoonYears(startYear, birthYear, dayGanIdx, nowYear, baseJiIdx) {
    const years = [];
    for (let i = 0; i < 10; i++) {
        const year = startYear + i;
        const yp = getIpchunYearPillar(year);
        years.push({
            year,
            age: year - birthYear + 1,                       // 한국 나이(출생연도 = 1세)
            ganji: `${yp.gan.name}${yp.ji.hangul}`,
            ganjiKor: `${yp.gan.hangul}${yp.ji.hangul}`,
            ganIdx: yp.ganIdx,
            jiIdx: yp.jiIdx,
            sipseong: calcSipseong(dayGanIdx, yp.ganIdx),
            wunseong: calc12Wunseong(dayGanIdx, yp.jiIdx),
            sinsal: calc12Sinsal(baseJiIdx, yp.jiIdx),
            naeum: naeumOf(yp.ganIdx, yp.jiIdx).ko,
            ipchun: yp.ipchun,
            isCurrent: year === nowYear
        });
    }
    return years;
}

function calcDaewoon(birthYear, birthMonth, birthDay, hour, gender, yearGanIdx, monthPillar, dayGanIdx, birthDateOverride, baseJiIdx = 0, dateBasisOverride = null) {
    const isYangYear = yearGanIdx % 2 === 0;
    // 순행: 양간 년 + 남 / 음간 년 + 여 · 역행: 음간 년 + 남 / 양간 년 + 여
    const isForward = (isYangYear && gender === 'male') || (!isYangYear && gender === 'female');
    const directionKor = isForward ? '순행(順行)' : '역행(逆行)';

    const hourVal = (hour === '' || hour === null || hour === undefined) ? 12 : parseFloat(hour);
    // ★ v7.6: 야자시로 옮긴 날짜가 아니라 실제 출생 순간을 대운 기산에 쓴다.
    const birthDate = (birthDateOverride instanceof Date && !isNaN(birthDateOverride.getTime()))
        ? new Date(birthDateOverride.getTime())
        : new Date(birthYear, birthMonth - 1, birthDay, 0, Math.round(hourVal * 60));

    const start = calcDaewoonStartAge(birthDate, isForward, dateBasisOverride);
    const daewoonStartAge = start.startAge;
    const nowYear = getMyeongriYear();

    const daewoons = [];
    let currentGanIdx = monthPillar.ganIdx;
    let currentJiIdx = monthPillar.jiIdx;

    for (let i = 0; i < 10; i++) {   // ★ v11.6(A1): 100년(10대운)까지 생성 — 85~100세도 현재 대운이 끊기지 않는다
        const startAge = daewoonStartAge + i * 10;
        const endAge = startAge + 9;                        // 한국 나이 10년
        // ★ v11.1: 대운 표기 — 1대운만 소수점 대운수(7.3), 2대운부터 반올림 정수(17, 27…)
        const startAgeLabel = i === 0 ? start.startAgeDecimal.toFixed(1) : String(startAge);
        const startAgeDisplay = i === 0 ? start.startAgeDecimal : startAge;
        const startYear = birthYear + startAge - 1;         // 출생연도 = 1세 → 대운수 4면 3년 뒤 시작
        const endYear = startYear + 9;
        // ★ v6.0: 1대운은 월주 자체가 아니라 월주 다음(순행)/이전(역행) 간지다.
        if (isForward) {
            currentGanIdx = (currentGanIdx + 1) % 10;
            currentJiIdx = (currentJiIdx + 1) % 12;
        } else {
            currentGanIdx = ((currentGanIdx - 1) % 10 + 10) % 10;
            currentJiIdx = ((currentJiIdx - 1) % 12 + 12) % 12;
        }
        const ganji = `${GANS[currentGanIdx].name}${JIJIS[currentJiIdx].hangul}`;
        const ganjiKor = `${GANS[currentGanIdx].hangul}${JIJIS[currentJiIdx].hangul}`;
        const titleIdx = Math.min(i, DAEWOON_DESCRIPTIONS.length - 1);

        // ★ v11.6(A2): 시작일·끝일을 표에 보이는 startYear~endYear와 정확히 일치시킨다.
        //   (예전에는 생일+개월로 만든 날짜가 표의 연도와 1~2년 어긋나 isCurrent가 표의 강조 카드와 달라졌다.)
        const startDate = new Date(startYear, 0, 1);
        const endDate = new Date(endYear + 1, 0, 1);
        daewoons.push({
            startDate, endDate,
            index: i + 1,
            startAge,
            startAgeDisplay,
            startAgeLabel,
            endAge,
            ganIdx: currentGanIdx,
            jiIdx: currentJiIdx,
            ganji,
            ganjiKor,
            sipseong: calcSipseong(dayGanIdx, currentGanIdx),
            wunseong: calc12Wunseong(dayGanIdx, currentJiIdx),
            sinsal: calc12Sinsal(baseJiIdx, currentJiIdx),
            naeum: naeumOf(currentGanIdx, currentJiIdx).ko,
            startYear,
            endYear,
            title: DAEWOON_DESCRIPTIONS[titleIdx].title,
            desc: generateDaewoonDesc(currentGanIdx, currentJiIdx, dayGanIdx, i),
            isCurrent: nowYear >= startYear && nowYear <= endYear,
            years: buildDaewoonYears(startYear, birthYear, dayGanIdx, nowYear, baseJiIdx)
        });
    }

    return {
        daewoons,
        startAge: daewoonStartAge,
        startAgeExact: start.startAgeExact,
        startAgeDecimal: start.startAgeDecimal,
        startAgeLabel: start.startAgeDecimal.toFixed(1),
        startAgeMonths: start.startAgeMonths,
        direction: directionKor,
        isForward,
        birthDate,
        jeolgiDate: start.jeolgiDate,
        dateBasis: start.dateBasis,
        diffMinutes: start.diffMinutes,
        diffDays: start.diffDays,
        quotient: start.quotient,
        remainderDays: start.remainderDays
    };
}

/* ═══════════════════════════════════════════
   상세 해석 데이터베이스 (원본 100% 보존)
   ═══════════════════════════════════════════ */

const SIPSEONG_DETAIL = {
    '비견': {
        personality: '독립심이 강하고 자기주관이 뚜렷합니다. 경쟁심이 있어 승부욕이 강하며, 리더십이 있습니다. 정의감이 투철하고 의리가 있습니다.',
        wealth: '고정적인 수입보다 활동적인 재물운이 있습니다. 남과 협력하기보다 독자적인 방식으로 재물을 모읍니다.',
        love: '연애에서 주도적인 역할을 선호합니다. 상대방에게 적극적으로 표현하지만, 자기 주장이 강해 다툼이 있을 수 있습니다.',
        career: '경쟁이 있는 분야에서 능력을 발휘합니다. 운동, 군인, 경찰, 경영자, 창업에 적합합니다.',
        caution: '고집과 자존심이 지나치면 주변과 갈등이 생길 수 있습니다. 타인의 의견을 존중하는 태도가 필요합니다.'
    },
    '겁재': {
        personality: '사교적이고 활동적이며, 사람들과 어울리기를 좋아합니다. 모험심이 강하고 변화를 두려워하지 않습니다.',
        wealth: '큰 돈이 들어왔다 나가는 경향이 있습니다. 소비 욕구가 강해 저축보다는 투자나 소비에 적극적입니다.',
        love: '이성을 유혹하는 매력이 있습니다. 다수의 이성과 엮이기 쉬우며, 감정의 기복이 있습니다.',
        career: '사람을 다루는 직업이나 영업, 마케팅, 연예계에 적합합니다. 창의적인 분야에서 두각을 나타냅니다.',
        caution: '금전 관리에 주의가 필요합니다. 충동적인 소비와 투자는 피하는 것이 좋습니다.'
    },
    '식신': {
        personality: '온화하고 자비로우며, 예술적 감각이 뛰어납니다. 풍류를 즐기고 타인에게 베푸는 것을 좋아합니다.',
        wealth: '먹을 복과 재물운이 함께 합니다. 예술, 요리, 창작 활동을 통해 재물을 얻을 수 있습니다.',
        love: '다정다감하고 상대방을 잘 챙깁니다. 여유롭고 온화한 연애 스타일로 상대방에게 안정감을 줍니다.',
        career: '예술가, 요리사, 디자이너, 교육자, 상담사 등 창의성과 섬세함을 요하는 직업에 적합합니다.',
        caution: '지나친 낙관주의와 게으름을 경계해야 합니다. 현실적인 계획과 실행이 필요합니다.'
    },
    '상관': {
        personality: '뛰어난 표현력과 카리스마를 지녔습니다. 예술적 재능이 뛰어나며, 자유분방한 성격입니다.',
        wealth: '예술과 창작 활동을 통한 수익이 있습니다. 명성과 함께 재물이 따라오는 스타일입니다.',
        love: '강렬하고 열정적인 사랑을 추구합니다. 표현을 잘 하지만, 변덕이 심할 수 있습니다.',
        career: '연예인, 아나운서, 작가, 연출가, 정치가 등 카리스마와 표현력이 필요한 직업에 적합합니다.',
        caution: '말 때문에 구설수에 오르기 쉽습니다. 자신의 의견을 표현할 때 상대방을 배려하는 태도가 필요합니다.'
    },
    '편재': {
        personality: '대범하고 활동적이며, 사업수완이 뛰어납니다. 모험을 두려워하지 않고 큰 그림을 그리는 것을 좋아합니다.',
        wealth: '큰 재물운이 있습니다. 사업과 투자에 뛰어난 감각을 지녔으며, 여러 재물이 한꺼번에 들어올 수 있습니다.',
        love: '적극적이고 대범한 연애 스타일입니다. 여러 이성에게 인기가 많고, 자유로운 연애를 선호합니다.',
        career: '사업가, 투자자, 부동산 개발, 무역, CEO 등 큰 돈이 움직이는 분야에 적합합니다.',
        caution: '큰 수익이 있는 만큼 큰 손실의 위험도 있습니다. 무리한 투자와 도박은 절대 피해야 합니다.'
    },
    '정재': {
        personality: '신중하고 현실적이며, 안정적이고 계획적인 성격입니다. 신뢰감을 주고 책임감이 강합니다.',
        wealth: '안정적인 재물운으로 꾸준히 저축하고 모으는 능력이 뛰어납니다. 근면성실하게 재물을 쌓습니다.',
        love: '진실하고 안정적인 연애를 추구합니다. 책임감 있는 모습으로 상대방에게 신뢰를 줍니다.',
        career: '회사원, 공무원, 교사, 금융인 등 안정적이고 체계적인 직업에 적합합니다.',
        caution: '너무 안정에 집착하면 새로운 기회를 놓칠 수 있습니다. 때로는 과감한 도전도 필요합니다.'
    },
    '편관': {
        personality: '강한 추진력과 카리스마를 지녔습니다. 권위적이고 리더십이 있으며, 목표를 향해 돌진합니다.',
        wealth: '위기를 기회로 바꾸는 능력이 있습니다. 어려운 상황을 극복하며 재물을 얻습니다.',
        love: '강한 소유욕과 보호본능을 보입니다. 남녀 모두에게 적극적이고 주도적인 연애를 합니다.',
        career: '군인, 경찰, 법조인, 외과의사, CEO 등 강한 카리스마가 필요한 직업에 적합합니다.',
        caution: '스트레스 관리가 매우 중요합니다. 과도한 경쟁심과 완벽주의는 건강을 해칠 수 있습니다.'
    },
    '정관': {
        personality: '원칙과 규율을 중시하며, 신뢰감 있고 책임감이 강합니다. 사회적 인정을 중요하게 생각합니다.',
        wealth: '직장 내 승진과 명예를 통해 재물이 증가합니다. 안정적이고 규칙적인 수입이 있습니다.',
        love: '책임감 있는 연애를 합니다. 결혼을 전제로 한 진지한 관계를 선호하며, 상대방에게 신뢰를 줍니다.',
        career: '공무원, 교사, 판사, 검사, 의사 등 사회적 지위가 있는 직업에 적합합니다.',
        caution: '원칙에 너무 얽매이면 융통성이 부족해질 수 있습니다. 때로는 유연한 사고가 필요합니다.'
    },
    '편인': {
        personality: '독창적이고 직관력이 뛰어납니다. 깊은 통찰력과 분석력을 지녔으며, 독특한 시각을 가지고 있습니다.',
        wealth: '예상치 못한 재물이 들어오는 경우가 많습니다. 특별한 재능이나 아이디어로 수익을 창출합니다.',
        love: '감정 표현이 서툴러 오해를 받기 쉽습니다. 깊은 사랑을 하지만 표현 방식이 독특합니다.',
        career: '연구원, 교수, 철학자, 심리학자, IT 전문가 등 깊은 통찰력이 필요한 직업에 적합합니다.',
        caution: '현실감각이 부족할 수 있습니다. 이상과 현실의 균형을 맞추는 것이 중요합니다.'
    },
    '정인': {
        personality: '온화하고 자애로우며, 학식과 교양이 풍부합니다. 남을 도와주는 것을 좋아하고 인품이 좋습니다.',
        wealth: '주변의 도움으로 재물이 안정됩니다. 부동산이나 장기적인 투자에 강합니다.',
        love: '헌신적이고 돌봄을 주는 연애 스타일입니다. 상대방을 잘 보살피고 이해심이 많습니다.',
        career: '교육자, 의사, 상담사, 사회복지사 등 남을 돕는 직업에 적합합니다.',
        caution: '의존성이 강해질 수 있습니다. 때로는 스스로 판단하고 결정하는 독립성이 필요합니다.'
    }
};

const SIPSEONG_FORTUNE = {
    '비견': { positive: '내 이름으로 돈을 버는 해다. 내가 만든 실적이 내 몫으로 남는다.', negative: '동업·공동명의에서 돈이 갈라진다. 같은 편이던 사람이 계산서를 들이민다.', advice: '공동 지출을 끊고 내 몫을 문서로 확정한다.' },
    '겁재': { positive: '새 판이 열리고 사람이 몰린다. 큰 지출 뒤에 큰 수입이 따라오는 해다.', negative: '보증·지인 투자·횡재 제안으로 목돈이 통째로 사라진다.', advice: '돈이 오가는 부탁은 전부 거절하고 현금을 따로 묶어둔다.' },
    '식신': { positive: '기술과 생산으로 부수입이 생기고 먹고사는 문제가 풀린다.', negative: '낙관이 지나쳐 계획 없이 지르고, 과식·음주로 몸을 망친다.', advice: '만들 수 있는 것을 하나 정해 그 해에 끝낸다.' },
    '상관': { positive: '말과 재주로 이름을 얻는다. 강의·영업·창작에서 성과가 난다.', negative: '상사와 정면충돌해 이직·퇴사로 끝나고, 말실수가 구설로 번진다.', advice: '회의 발언과 술자리 말을 절반으로 줄인다.' },
    '편재': { positive: '큰돈이 한 번에 들어온다. 투자·부동산·사업에서 목돈이 잡힌다.', negative: '들어온 만큼 지출이 커지고, 담보대출과 도박이 재산을 통째로 날린다.', advice: '수익의 절반은 즉시 현금으로 묶고 확장은 다음 해로 넘긴다.' },
    '정재': { positive: '고정수입이 늘고 저축이 눈에 보인다. 혼인·매매 계약이 성사된다.', negative: '안정에 눌려 더 큰 기회를 스스로 차버린다.', advice: '그 해에 집·땅·연금처럼 남는 자산으로 돈을 바꿔둔다.' },
    '편관': { positive: '압박을 뚫고 자리를 올린다. 승진·선발·수주가 이 해에 결정된다.', negative: '관재·소송·수술·인사이동이 강제로 온다. 몸이 먼저 무너진다.', advice: '계약서와 서류를 전부 검토하고 무리한 확장을 끊는다.' },
    '정관': { positive: '합격·승진·임용이 문서로 확정되고 사회적 신분이 올라간다.', negative: '책임이 과중해져 개인 시간과 건강이 잘려나간다.', advice: '공적 역할을 맡되 부업과 사적 약속은 정리한다.' },
    '편인': { positive: '자격·계약·기술로 신분이 바뀌고 남이 모르는 돈벌이가 열린다.', negative: '현실 감각이 흐려지고 고립되며 소화기·면역이 무너진다.', advice: '문서로 확정되지 않은 제안은 전부 버린다.' },
    '정인': { positive: '시험·임용에 붙고 윗사람의 후원으로 자리가 올라간다.', negative: '보호에 기대어 스스로 결정하지 못하고 기회를 흘린다.', advice: '도움은 받되 결정은 내가 내린다.' }
};

const OHAENG_CHARACTER = {
    wood: { name: '목(木)', trait: '성장과 확장', desc: '인자하고 포용력 있으며, 계획적이고 진취적입니다. 곧은 의지와 강한 생명력을 지녔습니다.', strong: '리더십과 창의력이 뛰어납니다. 다소 고집이 세고 완고할 수 있습니다.', weak: '의존적이고 결단력이 부족할 수 있습니다.', color: '#009944' },   /* ★ v12.4 전통 오행색(칩 배경용) — 글자색으로 쓰지 말 것: 수=검정은 어두운 배경에서 사라진다 */
    fire: { name: '화(火)', trait: '열정과 활동', desc: '열정적이고 활동적이며, 사교적이고 표현력이 풍부합니다.', strong: '열정과 추진력이 뛰어나지만, 쉽게 흥분하고 충동적일 수 있습니다.', weak: '소극적이고 우유부단하며, 리더십이 부족할 수 있습니다.', color: '#dc2626' },
    earth: { name: '토(土)', trait: '안정과 조화', desc: '신중하고 현실적이며, 신뢰감을 주고 책임감이 강합니다.', strong: '안정적이고 신뢰할 수 있으나, 고집이 세고 변화에 둔감할 수 있습니다.', weak: '불안정하고 집중력이 부족하며, 현실 감각이 떨어질 수 있습니다.', color: '#facc15' },
    metal: { name: '금(金)', trait: '의리와 결단', desc: '강한 의지와 정의감을 지녔으며, 결단력이 빠르고 실행력이 뛰어납니다.', strong: '강한 추진력과 카리스마가 있으나, 차갑고 냉철해 보일 수 있습니다.', weak: '결단력이 부족하고 쉽게 흔들리며, 자신감이 부족할 수 있습니다.', color: '#ffffff' },
    water: { name: '수(水)', trait: '지혜와 유연', desc: '지혜롭고 직관력이 뛰어나며, 상황에 유연하게 대처합니다.', strong: '지혜롭고 통찰력이 뛰어나지만, 지나치게 신중하고 소극적일 수 있습니다.', weak: '직관력이 부족하고, 불안감이 많으며 쉽게 흔들립니다.', color: '#18181b' }
};

/* ───────────────────────────────────────────────────────
   ★ v5.0 동적 맞춤형 해설 데이터 사전 (입력값 기반 조합)
   - 모든 해설이 각 사람의 사주 특성값에 따라 다르게 조합됨
   ─────────────────────────────────────────────────────── */

/* 1) 일간(日干) 10종 고유 성격 데이터 */
const DAY_GAN_CHARACTER = {
    '甲': {
        essence: '큰 나무와 같이 곧게 자라는 존재',
        personality: '원칙과 신의를 중시하는 곧은 성품입니다. 한번 정한 목표는 어떤 어려움이 있어도 끝까지 밀어붙이는 추진력이 있으며, 남을 보호하고 이끄는 책임감이 강합니다.',
        strength: '뚜렷한 주관과 리더십, 그리고 타인을 포용하는 너그러움',
        weakness: '고집이 세어 상대의 의견을 수용하기 어렵고, 때로는 완고해 보입니다.',
        growth: '바위를 뚫고 자라는 나무처럼, 역경이 클수록 더 강하게 성장하는 유형입니다. 굽힐 줄도 알아야 더 높이 솟을 수 있습니다.',
        career: '경영, 공직, 건축, 교육, 의학처럼 조직을 이끌고 책임을 지는 분야에 적합합니다.',
        love: '보호자 기질이 강해 연인을 지켜주려는 마음이 큽니다. 다만 자기 기준을 강요하지 않도록 주의해야 합니다.',
        caution: '완고함과 고집이 주변과의 거리를 만들 수 있습니다. 부드러운 유연함을 갖추면 인생이 더 열립니다.'
    },
    '乙': {
        essence: '유연하게 뻗어가는 덩굴과 풀',
        personality: '부드러운 외면 안에 강한 내면을 지닌 외유내강형입니다. 상황에 맞게 몸을 낮추는 적응력이 뛰어나며, 곁에 있는 사람을 섬세하게 챙깁니다.',
        strength: '뛰어난 적응력과 유연함, 그리고 섬세한 관찰력',
        weakness: '결단이 늦고 우유부단해질 때가 있으며, 스스로를 낮춰 손해를 보기도 합니다.',
        growth: '바람이 불면 한번 굽히지만 결코 꺾이지 않는 생명력입니다. 나만의 생존 전략으로 어디서든 피어날 수 있습니다.',
        career: '예술, 디자인, 상담, 보건, 화훼·유통처럼 섬세함과 공감 능력이 필요한 분야에 적합합니다.',
        love: '상대방의 마음을 읽고 먼저 배려하는 다정한 스타일입니다. 감정을 표현할 때는 조금 더 솔직해지는 것이 좋습니다.',
        caution: '주변의 의견에 휩쓸려 방향을 잃기 쉽습니다. 자신의 중심을 단단히 잡아야 합니다.'
    },
    '丙': {
        essence: '모두에게 빛을 주는 태양',
        personality: '밝고 활기찬 에너지로 주변을 따뜻하게 만드는 사교형입니다. 낙천적이고 대범하며, 사람들에게 기쁨과 희망을 주는 재능이 있습니다.',
        strength: '눈부신 카리스마와 긍정 에너지, 그리고 넓은 인맥',
        weakness: '열정이 식기도 빠르며, 지나친 낙관으로 현실 점검이 소홀해질 수 있습니다.',
        growth: '태양처럼 떠오르기 위해서는 스스로 빛을 지켜야 합니다. 꾸준함이 담긴 열정이 가장 강한 힘이 됩니다.',
        career: '연예, 방송, 영업, 마케팅, 정치, 교육 등 사람을 밝게 만드는 분야에 적합합니다.',
        love: '연애에서도 주도적이고 열정적입니다. 상대방을 사로잡는 매력이 있지만, 지속적인 관심을 보여주는 것이 중요합니다.',
        caution: '쉽게 타오르는 만큼 쉽게 식습니다. 중요한 일은 끝까지 책임지는 성실함이 필요합니다.'
    },
    '丁': {
        essence: '은은하게 세상을 밝히는 촛불',
        personality: '섬세하고 정이 많으며, 겉으로는 조용하지만 속에는 강한 열정이 타오르는 유형입니다. 사람의 마음을 헤아리는 공감 능력이 탁월합니다.',
        strength: '깊은 공감력과 집중력, 그리고 은은하지만 끈질긴 열정',
        weakness: '예민하고 속으로 삭이는 성향이 있어 마음의 상처가 오래 남습니다.',
        growth: '어둠 속에서도 꺼지지 않는 촛불처럼, 고요한 집중 속에서 가장 큰 결실을 맺습니다.',
        career: '연구, 문학, 의료, 상담, 예술, 요리 등 섬세한 몰입이 필요한 분야에 적합합니다.',
        love: '깊고 진실한 사랑을 합니다. 화려한 표현보다는 작은 것에 담긴 정성으로 사랑을 보여줍니다.',
        caution: '마음을 말로 표현하는 연습이 필요합니다. 감정을 속으로만 쌓지 말고 터뜨리세요.'
    },
    '戊': {
        essence: '우직하게 서 있는 큰 산',
        personality: '중후하고 신뢰감이 있으며, 한번 마음을 주면 끝까지 지키는 의리파입니다. 안정감이 있어 주변 사람들이 기대고 싶어 합니다.',
        strength: '누구에게나 신뢰를 주는 안정감과 강한 책임감',
        weakness: '변화를 싫어하고, 한번 결정하면 좀처럼 바꾸지 않는 경직성이 있습니다.',
        growth: '산이 굳건할수록 골짜기가 깊듯, 안정된 내면이 있기에 큰 성취가 가능합니다. 때로는 새 일을 벌이는 쪽으로 마음을 열어야 합니다.',
        career: '건설, 부동산, 공직, 금융, 농업 등 안정적이고 체계적인 분야에 적합합니다.',
        love: '변함없는 사랑을 주는 듬직한 연인입니다. 다만 감정 표현이 다소 무뚝뚝할 수 있습니다.',
        caution: '새로운 변화와 도전에 과도하게 저항하지 마세요. 유연함도 강함의 일부입니다.'
    },
    '己': {
        essence: '꾸준히 가꾸어지는 비옥한 밭',
        personality: '치밀하고 신중하며, 노력파입니다. 큰소리치지 않지만 묵묵히 자신의 일을 완성해내는 신뢰형이며, 풍부한 수용력으로 사람들을 포용합니다.',
        strength: '꼼꼼한 실행력과 성실함, 그리고 뛰어난 수용력',
        weakness: '걱정이 많고 스스로를 과소평가하는 경향이 있어 기회를 놓치기도 합니다.',
        growth: '밭을 가는 만큼 결실이 맺히듯, 꾸준한 노력이 가장 확실한 성공 경로입니다.',
        career: '재무, 회계, 행정, 식품, 서비스, 교육 등 꼼꼼함이 필요한 분야에 적합합니다.',
        love: '섬세하고 정성스럽게 상대방을 보살핍니다. 당신의 노력을 인정해주는 사람과 만나는 것이 좋습니다.',
        caution: '자기 확신이 부족해 남의 눈치를 보는 버릇을 버려야 합니다. 당신은 충분히 가치 있는 사람입니다.'
    },
    '庚': {
        essence: '단단하게 벼려진 강철',
        personality: '강골의 기상과 명확한 정의감을 지녔으며, 말과 행동이 정직합니다. 승부를 좋아하고 실행력이 빨라 어려운 일도 돌파해냅니다.',
        strength: '강한 실행력과 판단력, 그리고 흔들리지 않는 결단력',
        weakness: '직설적인 표현으로 상대에게 상처를 주기 쉽고, 타협을 싫어합니다.',
        growth: '강철은 불 속에서 단단해지듯, 시련이 당신을 더 강하게 만듭니다.',
        career: '군인, 경찰, 법조, 공학, 스포츠, 외과 등 강한 추진력이 필요한 분야에 적합합니다.',
        love: '정직하고 진실한 사랑을 합니다. 다만 말투를 부드럽게 다듬으면 관계가 더 좋아집니다.',
        caution: '정의감이 때로는 타인에게 칼이 될 수 있습니다. 강함 안에 온기를 담아야 합니다.'
    },
    '辛': {
        essence: '정교하게 빛나는 보석',
        personality: '예민한 감각과 완벽주의 성향을 지녔으며, 세련된 미적 안목을 갖춘 유형입니다. 다듬어질수록 더욱 빛나는 존재입니다.',
        strength: '뛰어난 직감과 완벽함을 향한 집요함, 그리고 섬세한 감각',
        weakness: '과도한 완벽주의와 예민함으로 스스로를 힘들게 합니다.',
        growth: '보석은 갈고 닦을수록 가치가 높아지듯, 끊임없는 자기 연마가 당신의 가장 확실한 밑천입니다.',
        career: '금융, 보석·패션, 예술, 약학, 정밀 기술 등 정교함이 필요한 분야에 적합합니다.',
        love: '깊이 있고 섬세한 사랑을 합니다. 완벽한 연인보다 서로를 있는 그대로 받아들이는 관계가 필요합니다.',
        caution: '예민함을 관리하는 것이 중요합니다. 세상은 완벽할 필요가 없으며, 당신도 완벽할 필요가 없습니다.'
    },
    '壬': {
        essence: '거대한 바다와 큰 강물',
        personality: '넓은 포용력과 큰 그림을 보는 혜안을 지녔습니다. 지혜롭고 유연하며, 어떤 상황에서도 새로운 방법을 찾아내는 창의력이 있습니다.',
        strength: '큰 통찰력과 포용력, 그리고 위기를 기회로 바꾸는 지혜',
        weakness: '감정의 기복이 있어 스스로도 감당하기 어려울 때가 있습니다.',
        growth: '바다처럼 깊이 쌓은 지혜는 어떤 폭풍에도 흔들리지 않습니다.',
        career: '해운, 무역, IT, 언론, 종교, 연구 등 큰 흐름을 읽는 분야에 적합합니다.',
        love: '넓고 자유로운 사랑을 주는 매력적인 연인입니다. 다만 상대방에게 안정감을 주는 노력이 필요합니다.',
        caution: '감정의 파도를 다스리는 법을 배워야 합니다. 안정감 있는 삶의 리듬이 큰 힘이 됩니다.'
    },
    '癸': {
        essence: '만물을 적시는 이슬과 빗물',
        personality: '섬세한 직관과 깊은 통찰력을 지녔으며, 남의 아픔을 누구보다 잘 이해합니다. 조용하지만 그 영향력은 깊고 오래 갑니다.',
        strength: '예리한 직감력과 감성, 그리고 묵묵한 꾸준함',
        weakness: '자신감이 부족하고 소극적이어서 자신의 재능을 숨기기 쉽습니다.',
        growth: '빗물은 흙 속 깊이 스며들어 싹을 틔우듯, 당신의 섬세함이 큰 결실로 이어집니다.',
        career: '상담, 심리, 간호, 연구, 예술, 작문 등 섬세한 감성과 지혜가 필요한 분야에 적합합니다.',
        love: '깊고 애틋한 사랑을 합니다. 당신의 감성은 누구도 따라올 수 없는 매력입니다.',
        caution: '자신의 재능을 당당하게 드러내세요. 조용함은 강점이지만, 세상은 당신의 목소리를 들어야 합니다.'
    }
};

/* ═══════════════════════════════════════════════════════════════════
   ★ v6.2: 명식 변별 성격 엔진 (4축 조합) — "글자→문장" 사전 룩업 폐기
   축1  일간 × 월령(계절 기운·왕상휴수사·지장간 투출)
   축2  신강/신약 × 격국 성패(과강·제어·발산·재다신약·관살공신·설기·보호)
   축3  최다 오행(태과) × 결핍 오행(불급)
   축4  십성 위치(천간=겉 / 지지=속) × 생극제화 패턴(상관견관·군비쟁재·도식 등)
   ※ 보유 십성 판정 기준: 천간 4자 + 지지 4자의 본기(정기) = 8자.
      지장간 여기·중기는 해설 문장에만 쓰고 '보유' 판정에는 넣지 않는다.
   ═══════════════════════════════════════════════════════════════════ */

/* 지장간은 기존 JIJIS.hiddenGans(여기→중기→본기 순)를 그대로 쓴다.
   본기(정기) = 배열의 마지막 글자. */
const JI_BONGI = JIJIS.map(j => {
    const name = j.hiddenGans[j.hiddenGans.length - 1];
    return GANS.findIndex(g => g.name === name);
});

const CHAR_SEASON = {
    2: 'spring', 3: 'spring', 5: 'summer', 6: 'summer',
    8: 'autumn', 9: 'autumn', 11: 'winter', 0: 'winter',
    4: 'earth', 10: 'earth', 1: 'earth', 7: 'earth'
};
const SEASON_INFO = {
    spring: { label: '봄(寅卯辰)', noun: '봄', elem: 'wood', ki: '목왕(木旺)' },
    summer: { label: '여름(巳午未)', noun: '여름', elem: 'fire', ki: '화왕(火旺)' },
    autumn: { label: '가을(申酉戌)', noun: '가을', elem: 'metal', ki: '금왕(金旺)' },
    winter: { label: '겨울(亥子丑)', noun: '겨울', elem: 'water', ki: '수왕(水旺)' },
    earth: { label: '환절기(辰戌丑未)', noun: '환절기', elem: 'earth', ki: '토왕(土旺)' }
};
const STATE_KOR = { wang: '왕(旺)', sang: '상(相)', hyu: '휴(休)', sa: '사(死)', su: '수(囚)' };
const STATE_TEXT = {
    wang: '계절 기운이 일간과 같은 방향이라 기세가 끝까지 올라간다. 밀어붙이는 힘이 세고, 남이 말려도 일단 지르고 본다.',
    sang: '계절이 일간을 뒤에서 밀어준다. 결정적인 순간에 사람과 자금이 붙어 살아난다.',
    hyu: '내 기운이 계절로 빠져나간다. 일을 벌이면 남 좋은 일이 되고 정작 내 몫은 남지 않는다.',
    sa: '계절이 일간을 누른다. 압박이 오면 몸이 먼저 굳고, 속으로는 맞서면서 겉으로는 맞장구를 친다.',
    su: '일간이 계절을 이기려 드는데 힘이 모자라 갇힌다. 손에 쥔 것도 놓지 못하고, 판을 내 뜻대로 짜려다 체력이 먼저 바닥난다.'
};
const TUTUL_TEXT = {
    bongi: '월지 본기가 천간에 그대로 떠 있다. 성격이 한 방향으로만 가고, 직업도 취미도 한 우물이다.',
    junggi: '월지 중기가 천간에 떠 있다. 본업보다 중간 역할·부업에서 진짜 성격이 드러난다.',
    yeogi: '월지 여기만 천간에 떠 있다. 중심이 약해 상황 따라 태도가 바뀌고, 시작은 해도 끝을 못 맺는다.',
    none: '월지 글자가 천간으로 올라오지 못했다. 속으로는 자기 색이 분명한데 밖으로 못 드러내 오해를 산다.'
};
const DAY_GAN_CORE = {
    '甲': '기준을 세우면 끝까지 밀고, 뒤에서 조종하는 사람을 가장 싫어한다.',
    '乙': '정면으로 부딪히지 않고 돌아서 목적을 이룬다. 대신 결정을 미루는 사이에 남이 먼저 가져간다.',
    '丙': '감정이 얼굴에 다 떠 있고, 재미없는 자리에서는 말수가 확 준다.',
    '丁': '조용히 오래 보다가 한 번에 정확히 찌른다. 속으로 삭인 것을 잊지 않는다.',
    '戊': '한번 정하면 안 바꾸고, 바꾸라는 말을 자기 평가로 받아들인다.',
    '己': '남이 시킨 일은 정확히 끝내지만 자기 일은 시작을 못 한다.',
    '庚': '잘못을 보면 그 자리에서 말한다. 관계가 끊겨도 참지 않는다.',
    '辛': '디테일이 어긋나면 일 전체를 다시 한다. 대충 넘기는 사람을 못 견딘다.',
    '壬': '크게 그리고 크게 잃는다. 세부는 남에게 맡기고 방향만 잡는다.',
    '癸': '말은 적은데 다 보고 있다. 결정적일 때 한마디로 끝낸다.'
};

/* ── 축1 보강: 조후(한난조습) · 득령 · 통근 ──
   조후 = 월지의 온도(한/열/온)로 火·水 필요 여부를 정하고, 원국 8자에 그 오행이
   천간(투출) > 지지 > 지장간 > 없음 순으로 있는지 본다.
   득령 = 왕(旺)·상(相)이면 득령, 휴·수·사면 실령.
   통근 = 일간과 같은 오행이 지지 지장간에 있는지(본기 > 중기 > 여기). */
const MONTH_CLIMATE = {
    0: { temp: 'cold', hum: 'wet' },     // 子
    1: { temp: 'cold', hum: 'wet' },     // 丑 (한습)
    2: { temp: 'mild', hum: 'neutral' }, // 寅
    3: { temp: 'mild', hum: 'neutral' }, // 卯
    4: { temp: 'mild', hum: 'wet' },     // 辰 (습토)
    5: { temp: 'hot', hum: 'dry' },      // 巳
    6: { temp: 'hot', hum: 'dry' },      // 午
    7: { temp: 'hot', hum: 'dry' },      // 未 (조토)
    8: { temp: 'mild', hum: 'dry' },     // 申
    9: { temp: 'mild', hum: 'dry' },     // 酉
    10: { temp: 'mild', hum: 'dry' },    // 戌 (조토)
    11: { temp: 'cold', hum: 'wet' }     // 亥
};
const JOHU_TEXT = {
    cold_tutu: '겨울 生인데 火가 천간에 떠 있어 조후가 살아 있다. 추위를 이기는 온기를 원국이 스스로 갖췄다는 뜻이라, 얼어붙은 자리에서도 말이 먼저 나오고 사람들이 이 사람 옆에서 먼저 풀린다.',
    cold_root: '겨울 生이고 火는 지지에만 깔려 있다. 겉은 무뚝뚝한데 속에 온기가 있어, 가까워진 사람만 그 온도를 안다.',
    cold_hidden: '겨울에 태어났고 불(火)은 속에 숨은 글자(지장간)에만 있다. 온기가 밖으로 못 나와 좋다는 말을 아끼고, 상대가 눈치로 알아차려야 관계가 굴러간다.',
    cold_none: '겨울 生인데 火가 한 자도 없다. 몸이 늘 차서 결정을 미루는 게 성격이 아니라 체력 탓이 되고, 먼저 다가가기보다 기다리는 쪽에 선다.',
    hot_tutu: '여름 生인데 水가 천간에 떠 있다. 흥분한 판에서 혼자 목소리를 낮추고, 남들이 올라갈 때 뒤로 빠져 손실을 줄인다.',
    hot_root: '여름 生이고 水는 지지에 깔려 있다. 겉은 뜨거운데 속은 차분해서, 화를 내다가도 계산이 돌아오면 말을 바꾼다.',
    hot_hidden: '여름 生이고 水는 지장간에만 있다. 열을 식힐 곳이 없어 감정이 먼저 터지고, 뒤늦게 혼자 정리한다.',
    hot_none: '여름 生인데 水가 한 자도 없다. 열이 오르면 말이 앞서고 그 자리에서 결판을 보고, 일이 없으면 오히려 불안해한다.',
    self_fire_support: '겨울에 태어난 火 일간이고 火가 더 있다. 추위를 이기려 몸이 뜨겁게 돌아가고 그 열로 남의 판까지 데운다. 대신 자기 열을 식혀줄 사람이 없으면 먼저 타 버린다.',
    self_fire_alone: '겨울에 태어난 火 일간인데 火가 일간 하나뿐이다. 혼자 열을 내며 버티는 구조라 겉은 밝은데 속에 냉기가 남고, 쉬는 날에도 몸을 식히지 못한다.',
    self_fire_hidden: '겨울에 태어난 火 일간인데 火는 지장간에만 있다. 열이 밖으로 안 드러나 겉은 담담하고, 속에서만 타오르다 한 번에 지친다.',
    self_water_support: '여름에 태어난 水 일간이고 水가 더 있다. 더위 속에서도 계산이 차갑게 돌아가 남이 흥분할 때 혼자 숫자를 센다. 대신 그 냉정이 정없다는 말로 돌아온다.',
    self_water_alone: '여름에 태어난 水 일간인데 水가 일간 하나뿐이다. 열에 눌린 물처럼 마르기 쉬워, 평소엔 조용하다가 목이 마르면 판단이 급해진다.',
    self_water_hidden: '여름에 태어난 水 일간인데 水는 지장간에만 있다. 속으로는 계산이 서 있는데 말로 못 꺼내 답답한 자리가 반복된다.',
    mild_neutral: '봄·가을의 온도라 조후의 급한 처방은 없다. 대신 계절이 중간이라 판단도 중간에 머물러, 극단을 피하고 양쪽 말을 다 듣는다. 결정이 늦다는 말도 그 때문이다.',
    mild_wet: '환절기 습토 月이라 기운이 머문다. 버릴 것을 못 버리고 사람도 애매하게 남겨둬, 정리보다 보관을 택한다.',
    mild_dry: '환절기 조토·금 月이라 말이 짧고 정리가 빠르다. 대신 표현이 마르다는 말을 듣고, 관계를 끊는 속도도 빠르다.'
};
const DEOK_TEXT = {
    deuk_bongi: '월령이 일간을 밀어주고 지지 본기에 뿌리까지 내렸다. 한번 정하면 흔들리지 않아, 반대가 나와도 속도만 늦출 뿐 방향은 안 바꾼다.',
    deuk_junggi: '월령은 밀어주는데 뿌리는 중기다. 출발은 강한데 판이 바뀌면 힘이 빠지고, 사람이 바뀌면 처음부터 다시 세워야 한다.',
    deuk_yeogi: '월령의 도움만 있고 뿌리는 여기 하나다. 계절을 믿고 버티다가 그 계절이 끝나면 가장 먼저 흔들린다.',
    deuk_none: '월령이 살려주지만 지지에 뿌리가 없다. 뒤에서 받쳐주는 사람이 있을 때만 강하고, 그 사람이 빠지면 판단부터 흔들린다.',
    sil_bongi: '계절은 일간을 누르는데 지지 본기에 뿌리가 내려 있다. 밖에서 눌려도 쉽게 안 꺾이고, 마지막까지 남아 판을 뒤집는 쪽이 이 사람이다.',
    sil_junggi: '계절도 누르고 뿌리도 중기라 힘이 반쯤만 남는다. 버티는 데는 강한데 결정적인 순간에 한 발 물러선다.',
    sil_yeogi: '계절이 누르고 뿌리도 여기뿐이라 몸이 먼저 지친다. 의욕은 앞서는데 실행에서 끊긴다.',
    sil_none: '계절도 누르고 뿌리도 없다. 혼자 판을 세우는 자리를 피하고, 남이 만든 틀 안에서 일할 때 성과가 난다.'
};

function getJohu(result) {
    const cl = MONTH_CLIMATE[result.pillars[1].jiIdx] || { temp: 'mild', hum: 'neutral' };
    const dayOh = result.dayGan.ohaeng;
    // ★ v11.6(A4): 시간 모름이면 시주(가짜 子시)를 조후 판정에서 제외한다.
    const activePillars = result.pillars.slice(0, result.hourKnown === false ? 3 : 4);
    const need = cl.temp === 'cold' ? 'fire' : cl.temp === 'hot' ? 'water' : null;
    if (!need) {
        const key = cl.hum === 'wet' ? 'mild_wet' : cl.hum === 'dry' ? 'mild_dry' : 'mild_neutral';
        return { need: null, level: 'balance', key, hum: cl.hum, text: JOHU_TEXT[key] };
    }
    const ganCnt = activePillars.filter(p => p.gan.ohaeng === need).length;
    const jiCnt = activePillars.filter(p => p.ji.ohaeng === need).length;
    let hidden = 0;
    activePillars.forEach(p => {
        (JIJIS[p.jiIdx].hiddenGans || []).forEach(n => {
            const g = GANS.find(x => x.name === n);
            if (g && g.ohaeng === need) hidden++;
        });
    });
    const level = ganCnt > 0 ? 'tutu' : jiCnt > 0 ? 'root' : hidden > 0 ? 'hidden' : 'none';
    let key;
    if (dayOh === need) {
        const visible = (ganCnt - 1) + jiCnt;   // 일간 자신을 뺀 천간·지지 노출분
        key = (need === 'fire' ? 'self_fire_' : 'self_water_')
            + (visible > 0 ? 'support' : hidden > 0 ? 'hidden' : 'alone');
    } else {
        key = (need === 'fire' ? 'cold_' : 'hot_') + level;
    }
    return { need, level, key, ganCnt, jiCnt, hidden, hum: cl.hum, text: JOHU_TEXT[key] };
}

const ROOT_RANK = { none: 0, yeogi: 1, junggi: 2, bongi: 3 };
function getRootInfo(result) {
    const dayOh = result.dayGan.ohaeng;
    const posKor = ['년지', '월지', '일지', '시지'];
    const hits = [];
    // ★ v11.6(A4): 시간 모름이면 시지의 가짜 子시를 통근 판정에서 제외한다.
    const limit = result.hourKnown === false ? 3 : 4;
    result.pillars.slice(0, limit).forEach((p, i) => {
        const hidden = JIJIS[p.jiIdx].hiddenGans || [];
        hidden.forEach((name, k) => {
            const g = GANS.find(x => x.name === name);
            if (!g || g.ohaeng !== dayOh) return;
            const lv = k === hidden.length - 1 ? 'bongi' : (hidden.length === 3 && k === 1 ? 'junggi' : 'yeogi');
            hits.push({ pos: posKor[i], lv });
        });
    });
    let level = 'none';
    hits.forEach(h => { if (ROOT_RANK[h.lv] > ROOT_RANK[level]) level = h.lv; });
    return { level, hits, count: hits.length };
}

function getTutulType(result) {
    const hidden = result.monthPillar.ji.hiddenGans || [];
    const ganNames = result.pillars.map(p => p.gan.name);
    const bongi = hidden[hidden.length - 1];
    if (ganNames.includes(bongi)) return 'bongi';
    for (let k = hidden.length - 2; k >= 0; k--) {
        if (ganNames.includes(hidden[k])) {
            return (hidden.length === 3 && k === 1) ? 'junggi' : 'yeogi';
        }
    }
    return 'none';
}

/* 원국 8자(천간4 + 지지 본기4) 기준 십성 보유 현황 */
function getSipseongCounts(result) {
    const dayIdx = result.dayGanIdx;
    const ganPos = ['년간', '월간', '일간', '시간'];
    const jiPos = ['년지', '월지', '일지', '시지'];
    const chars = [];
    const hourKnown = result.hourKnown !== false;
    result.pillars.forEach((p, i) => {
        if (i === 3 && !hourKnown) return;
        if (i !== 2) chars.push({ s: result.sipseongs[i], where: ganPos[i], isGan: true, pos: i });
    });
    result.pillars.forEach((p, i) => {
        if (i === 3 && !hourKnown) return;
        chars.push({ s: calcSipseong(dayIdx, JI_BONGI[p.jiIdx]), where: jiPos[i], isGan: false, pos: i });
    });
    const counts = {};
    chars.forEach(c => { counts[c.s] = (counts[c.s] || 0) + 1; });
    return { chars, counts };
}

const PRIMARY_POS_ORDER = ['월지', '일지', '월간', '시간', '시지', '년지', '년간'];
function pickPrimarySipseong(result) {
    const info = getSipseongCounts(result);
    const names = Object.keys(info.counts);
    if (!names.length) return null;
    const rank = s => {
        let best = 99;
        info.chars.filter(c => c.s === s).forEach(c => {
            const r = PRIMARY_POS_ORDER.indexOf(c.where);
            if (r >= 0 && r < best) best = r;
        });
        return best;
    };
    names.sort((a, b) => (info.counts[b] - info.counts[a]) || (rank(a) - rank(b)));
    return names[0];
}

/* ── 축2: 격국 성패 ── */
function gyeokgukGroup(gyeokguk) {
    const g = gyeokguk || '';
    if (/건록|양인|월겁/.test(g)) return 'bigyeop';
    if (/식신|상관/.test(g)) return 'siksang';
    if (/편재|정재/.test(g)) return 'jaeseong';
    if (/칠살|편관|정관/.test(g)) return 'gwansung';
    if (/편인|정인/.test(g)) return 'insung';
    return 'bigyeop';
}
const SEONGPAE_TEXT = {
    strong_bigyeop: '힘이 넘치는데 격까지 비겁이다. 결정을 남에게 맡기지 않고, 한번 정하면 중간 점검 없이 끝까지 민다. 손해가 나도 내 판단이었다고 우긴다.',
    strong_siksang: '기운이 넘쳐 말과 행동으로 터진다. 재주는 많은데 절제가 없어 시작만 하고 수습은 남이 한다.',
    strong_jaeseong: '힘으로 돈을 쥐려는 판이다. 계산이 빠르고 사람보다 숫자를 믿는다. 돈이 걸리면 무리한다.',
    strong_gwansung: '강한 기운을 관성이 제어한다. 규칙과 서열을 자기 힘으로 밀어붙인다. 조직에서 이기지만 반발도 같이 산다.',
    strong_insung: '기운이 넘치는데 인성까지 받친다. 생각이 많고 혼자 결론을 내린 뒤에야 남에게 통보한다.',
    weak_bigyeop: '힘이 약한데 비겁이 떠 있다. 겉으로는 내 주장을 하지만 결정적 순간엔 남의 눈치를 본다. 혼자 남으면 불안해한다.',
    weak_siksang: '재능은 많은데 몸이 못 따라간다. 일을 벌여놓고 지쳐서 놓아버리고, 그 자리는 남이 가져간다.',
    weak_jaeseong: '재성격인데 일간이 약하다. 돈 벌 기회는 계속 보이는데 감당할 힘이 없어, 큰 건을 잡으면 몸과 돈이 같이 상한다.',
    weak_gwansung: '관살이 일간을 누른다. 압박이 오면 맞서기보다 숨고, 결정을 미루다 시기를 놓친다.',
    weak_insung: '인성이 일간을 감싼다. 뒤에 누가 있어야 움직이고, 보호가 끊기면 판단 자체를 못 한다.'
};

/* ── 축3: 태과 · 불급 ── */
const EXCESS_TEXT = {
    wood: '계획을 계속 새로 세우고 벌이기만 한다. 이미 벌인 일은 손대지 않는다.',
    fire: '감정이 먼저 올라오고 판단은 나중이다. 화가 나면 말이 앞선다.',
    earth: '결론을 미루고 붙잡고 있다. 버릴 것을 못 버려 책상과 서랍이 늘 꽉 차 있다.',
    metal: '선을 긋고 자른다. 한 번 정리하면 미련 없이 사람도 끊는다.',
    water: '생각이 많고 의심이 앞선다. 결정 전에 경우의 수를 다 따지다 때를 놓친다.'
};
const DEFICIT_TEXT = {
    wood: '새로 시작하는 힘이 없다. 남이 시킨 일은 잘해도 내 일은 못 벌인다.',
    fire: '기쁨과 표현이 없다. 좋아도 좋다고 말하지 않아 인정을 못 받는다.',
    earth: '중간 관리가 안 된다. 벌인 일을 이어 붙이는 힘이 없어 마무리가 흐지부지된다.',
    metal: '끊지 못한다. 싫은 사람도 계속 만나고 손해 보는 거래도 정리하지 못한다.',
    water: '계산과 유연함이 없다. 물러설 때를 몰라 정면으로 받는다.'
};

/* ── 축4: 겉(천간) / 속(지지) ── */
const SURFACE_TEXT = {
    '비견': '내 주장이 분명하고 남에게 휘둘리지 않는 사람으로 보인다.',
    '겁재': '눈치가 빠르고 판을 읽는 사람으로 보인다. 계산이 얼굴에 안 드러난다.',
    '식신': '말이 부드럽고 사람을 편하게 만드는 사람으로 보인다.',
    '상관': '말이 세고 재주가 보이는 사람으로 보인다. 가만히 있지 못한다.',
    '편재': '크게 벌이고 통이 큰 사람으로 보인다. 돈 얘기에 눈이 밝다.',
    '정재': '야무지고 새는 돈을 막는 사람으로 보인다.',
    '편관': '눈빛과 말투에 힘이 있고 서열을 따지는 사람으로 보인다.',
    '정관': '예의가 있고 선을 지키는 사람으로 보인다.',
    '편인': '말수가 적고 혼자 생각하는 사람으로 보인다. 속을 알 수 없다는 말을 듣는다.',
    '정인': '차분하고 배운 사람으로 보인다. 남의 말을 잘 들어준다.'
};
const INNER_TEXT = {
    '비견': '속으로는 내 몫을 정확히 세고 있다. 손해 본 것을 오래 기억한다.',
    '겁재': '속으로는 남의 것을 어떻게 가져올지 계산한다.',
    '식신': '속으로는 편하게 먹고 즐기고 싶어 한다. 겉의 성실함과 다르게 게으름이 있다.',
    '상관': '속으로는 상대의 허점을 다 보고 있다. 참다가 한 번에 쏟아낸다.',
    '편재': '속으로는 큰돈 한 번에 잡는 그림을 그리고 있다. 작은 돈은 세지 않는다.',
    '정재': '속으로는 숫자를 다 기억한다. 쓴 돈과 받은 돈을 정확히 안다.',
    '편관': '속으로는 압박과 굴욕을 기억하고 있다. 때가 오면 갚는다.',
    '정관': '속으로는 규칙을 어긴 사람을 명단에 올려둔다.',
    '편인': '속으로는 남이 모르는 계획을 혼자 굴린다.',
    '정인': '속으로는 인정받고 싶은 마음이 크다. 겉의 차분함 뒤에 서운함이 쌓인다.'
};
const PATTERN_TEXT = {
    '상관견관': '상관과 정관이 같이 떴다 — 상관견관(傷官見官). 윗사람·규칙과 정면충돌하는 판이라 회사·관청에서 징계나 소송으로 한 번 크게 부딪친다.',
    '군비쟁재': '비겁이 두 자 이상에 재성이 걸렸다 — 군비쟁재(群比爭財). 돈 앞에서 형제·동료와 갈라서고, 공동명의는 반드시 분쟁이 된다.',
    '도식': '재성이 인성을 이긴다 — 탐재괴인(貪財壞印). 배움과 자격을 돈 앞에서 포기하고, 문서로 확정한 것도 나중에 스스로 깬다.',
    '살인상생': '편관과 인성이 붙었다 — 살인상생(殺印相生). 압박을 문서·자격으로 넘긴다.',
    '관인상생': '관성과 인성이 이어졌다 — 관인상생(官印相生). 조직의 보호를 받고 문서·자격으로 인정받는다.',
    '재생관': '재성과 관성이 이어졌다 — 재생관(財生官). 돈으로 자리를 만들고 그 자리가 다시 돈을 벌어온다.',
    '식신생재': '식상과 재성이 이어졌다 — 식신생재(食神生財). 기술과 재능이 그대로 돈이 된다.'
};

function pickSurfaceSipseong(result) {
    const order = result.hourKnown === false ? [1, 0] : [1, 3, 0];
    const counts = {};
    order.forEach(i => { const s = result.sipseongs[i]; counts[s] = (counts[s] || 0) + 1; });
    let best = result.sipseongs[1], bestC = -1;
    order.forEach(i => {
        const s = result.sipseongs[i];
        if (counts[s] > bestC) { bestC = counts[s]; best = s; }
    });
    return best;
}
function pickInnerSipseong(result) {
    const order = result.hourKnown === false ? [1, 2, 0] : [1, 2, 3, 0];
    const sips = order.map(i => calcSipseong(result.dayGanIdx, JI_BONGI[result.pillars[i].jiIdx]));
    const counts = {};
    sips.forEach(s => { counts[s] = (counts[s] || 0) + 1; });
    let best = sips[0], bestC = -1;
    sips.forEach(s => { if (counts[s] > bestC) { bestC = counts[s]; best = s; } });
    return best;
}
/* 겉(천간)·속(지지 본기) 십성이 같을 때 대비 문형을 강제하지 않는다. */
function surfaceInnerText(surface, inner, options = {}) {
    const polite = options.polite === true;
    const sText = SURFACE_TEXT[surface] || '';
    const iText = INNER_TEXT[inner] || '';
    if (surface === inner) {
        return polite
            ? `천간과 지지 본기 모두 ${surface} 기운이 우세합니다. 겉과 속이 같은 ${surface}이라 사람을 대하는 태도와 판단 기준이 한 방향으로 움직입니다. ${toPolite(sText)}`
            : `천간과 지지 본기 모두 ${surface} 기운이 우세하다. 겉과 속이 같은 ${surface}이라 사람을 대하는 태도와 판단 기준이 한 방향으로 움직인다. ${sText}`;
    }
    return polite
        ? `겉으로 드러나는 천간의 흐름은 ${surface} 기운이고, 지지에 깔린 속내는 ${inner} 기운입니다. ${toPolite(sText)} ${toPolite(iText)}`
        : `겉으로는 ${surface} 기운이 보이고, 속에는 ${inner}${josaOf(inner, '이')} 깔렸다. ${sText} ${iText}`;
}
function detectPatterns(result) {
    const c = getSipseongCounts(result).counts;
    const n = s => c[s] || 0;
    const big = n('비견') + n('겁재');
    const sik = n('식신') + n('상관');
    const jae = n('편재') + n('정재');
    const gwan = n('편관') + n('정관');
    const inn = n('편인') + n('정인');
    const out = [];
    if (n('상관') && n('정관')) out.push('상관견관');
    if (big >= 2 && jae >= 1) out.push('군비쟁재');
    if (jae >= 2 && inn >= 1) out.push('도식');
    if (n('편관') && inn >= 1) out.push('살인상생');
    if (gwan >= 1 && inn >= 1) out.push('관인상생');
    if (jae >= 1 && gwan >= 1) out.push('재관');
    if (sik >= 1 && jae >= 1) out.push('식신생재');
    return out.map(k => (k === '재관' ? '재생관' : k)).slice(0, 2);
}

/* 십성 해설: 원국에 없는 십성은 null 반환 → 절대 출력되지 않는다 */
const SIPSEONG_CORE = {
    '비견': {
        self: '내 몫과 내 자리를 먼저 계산한다. 남이 내 일에 손대면 웃으면서도 결국 혼자 다시 한다.',
        social: '동료와 어울리되 결정권은 넘기지 않는다. 경쟁자가 붙으면 오히려 일이 빨라진다.',
        work: '혼자 끝낼 수 있는 일을 맡아야 성과가 난다. 여럿이 붙은 판은 몫 다툼으로 끝난다.',
        warn: '도움을 청하는 타이밍을 놓친다. 혼자 다 하다가 몸이 먼저 멈춘다.'
    },
    '겁재': {
        self: '남의 것을 어떻게 가져올지 먼저 계산한다. 판이 작으면 답답해하고 판을 키운다.',
        social: '처음 만나도 금방 가까워지고, 이익이 갈리면 그 자리에서 돌아선다.',
        work: '영업·중개·협상처럼 사람을 상대하는 일에서 성과가 난다.',
        warn: '보증과 공동투자로 돈을 잃는다. 지인이 부탁하는 순간이 가장 위험하다.'
    },
    '식신': {
        self: '편하게 먹고 즐기려는 마음이 바탕에 깔려 있다. 대신 시키는 일은 정확히 끝낸다.',
        social: '사람을 편하게 만들고, 싫은 사람과도 밥은 먹는다.',
        work: '기술·요리·창작처럼 손으로 결과를 만드는 일에서 오래 간다.',
        warn: '낙관이 지나쳐 준비 없이 시작한다. 살이 찌고 몸이 무거워지는 것이 신호다.'
    },
    '상관': {
        self: '상대의 허점을 먼저 본다. 참다가 한 번에 쏟아내고 나서 후회한다.',
        social: '말이 세고 재주가 보여 눈에 띄지만, 윗사람과 부딪히는 자리가 반복된다.',
        work: '강의·영업·창작·방송처럼 말과 재주를 파는 일에서 돈이 된다.',
        warn: '말실수 하나가 몇 년치 관계를 끊는다. 술자리 발언이 특히 위험하다.'
    },
    '편재': {
        self: '큰돈 한 번에 잡는 그림만 그린다. 작은 돈은 세지 않는다.',
        social: '통이 커 보이고 인맥이 넓다. 다만 그 인맥은 이익이 끊기면 같이 끊긴다.',
        work: '사업·투자·중개처럼 판을 키우는 일에서 크게 벌고 크게 잃는다.',
        warn: '담보대출과 확장이 몸을 옥죈다. 수익이 나도 현금으로 묶지 않으면 다 나간다.'
    },
    '정재': {
        self: '쓴 돈과 받은 돈을 정확히 기억한다. 새는 지출을 그냥 넘기지 못한다.',
        social: '약속을 지키고 선을 넘지 않는다. 대신 손해 보는 관계는 조용히 정리한다.',
        work: '회계·관리·계약처럼 숫자를 다루는 일에서 신뢰를 얻는다.',
        warn: '안정에 붙어 더 큰 기회를 스스로 차버린다. 지출을 아끼다 사람을 잃는다.'
    },
    '편관': {
        self: '압박과 굴욕을 기억하고 때가 오면 갚는다. 서열이 불분명한 자리를 못 견딘다.',
        social: '말투에 힘이 있어 처음엔 긴장을 만든다. 아래 사람은 따르고 위는 경계한다.',
        work: '군·경·법조·외과·감사처럼 압박을 다루는 일에서 강하다.',
        warn: '몸으로 버티다 한 번에 무너진다. 수술·관재가 겹치는 해가 온다.'
    },
    '정관': {
        self: '규칙을 어긴 사람을 속으로 명단에 올린다. 자기 원칙은 잘 안 바꾼다.',
        social: '예의와 선을 지켜 신뢰를 얻는다. 대신 융통성 없는 사람으로 보인다.',
        work: '공직·관리·교육처럼 직급과 절차가 있는 일에서 오래 간다.',
        warn: '책임을 혼자 떠안는다. 거절을 못 해 일이 몸에 쌓인다.'
    },
    '편인': {
        self: '남이 모르는 계획을 혼자 굴린다. 결론을 내리고 나서야 통보한다.',
        social: '말수가 적어 속을 알 수 없다는 말을 듣는다. 친해지는 데 시간이 걸린다.',
        work: '연구·분석·기술·자격처럼 혼자 파고드는 일에서 강하다.',
        warn: '확정되지 않은 제안에 매달려 시간을 태운다. 소화기와 수면이 먼저 무너진다.'
    },
    '정인': {
        self: '인정받고 싶은 마음이 크다. 겉은 차분한데 서운함이 오래 쌓인다.',
        social: '남의 말을 잘 들어주고 돕는다. 대신 도움을 청하지는 않는다.',
        work: '교육·상담·의료·행정처럼 사람을 돕고 문서를 다루는 일에서 인정받는다.',
        warn: '보호가 끊기면 판단을 못 한다. 의지하던 자리가 사라지는 해가 위험하다.'
    }
};
const POS_TEXT = {
    '년간': '초년의 집안 분위기가 이 기운으로 굳었다.',
    '월간': '사회에 나가서 보이는 태도가 이 기운이다.',
    '시간': '말년과 후배·자식 앞에서 이 기운이 드러난다.',
    '년지': '집안에서 몸에 밴 습관이 여기에 있다.',
    '월지': '성격의 뿌리이고, 이 기운이 판단의 기준이다.',
    '일지': '배우자와 단둘이 있을 때 나오는 민낯이 여기에 있다.',
    '시지': '노후에 드러나는 취향과 고집이 여기에 있다.'
};

function buildSipseongReading(result, sipseong) {
    const info = getSipseongCounts(result);
    const n = info.counts[sipseong] || 0;
    if (n === 0) return null;                       // ★ 원국 미보유 십성은 출력 금지
    const core = SIPSEONG_CORE[sipseong];
    if (!core) return null;
    const where = info.chars.filter(c => c.s === sipseong);
    let mainWhere = where[0].where, bestRank = 99;
    where.forEach(c => {
        const r = PRIMARY_POS_ORDER.indexOf(c.where);
        if (r >= 0 && r < bestRank) { bestRank = r; mainWhere = c.where; }
    });
    const strong = result.yongshinData.isStrong;
    const strengthLine = strong
        ? `신강한 원국이라 ${sipseong} 기운이 밖으로 세게 나온다.`
        : `신약한 원국이라 ${sipseong} 기운을 방어적으로 쓴다.`;
    const countLine = n === 1
        ? '한 자뿐이라 인생의 한 국면에서만 튀어나온다.'
        : (n === 2 ? '두 자라 삶의 중심축이 되어 크게 작동한다.' : `${n}자로 겹쳐 다른 기운을 눌러버린다.`);
    const items = [
        { label: '🧠 성격', text: `${strengthLine} ${core.self}` },
        { label: '👥 관계', text: `${POS_TEXT[mainWhere]} ${core.social}` },
        { label: '⚙️ 일 처리', text: `${countLine} ${core.work}` },
        { label: '⚠️ 주의', text: core.warn }
    ];
    return {
        sipseong, count: n, where: where.map(w => w.where), mainWhere, items,
        signature: `SP|${sipseong}|${strong ? 'S' : 'W'}|${mainWhere}|${n >= 3 ? '3' : n}`
    };
}

/* ── 4축 성격 프로필 ── */
function buildCharacterProfileLegacy(result) {
    const dayGan = result.dayGan;
    const P = result.pillars;
    const yd = result.yongshinData;
    const sig = [];

    // 축1
    const seasonKey = CHAR_SEASON[P[1].jiIdx];
    const season = SEASON_INFO[seasonKey];
    const rel = getOhaengRelation(dayGan.ohaeng, season.elem);
    const stateKey = rel === 'same' ? 'wang' : rel === 'nourish' ? 'sang'
        : rel === 'produce' ? 'hyu' : rel === 'controlled' ? 'sa' : 'su';
    const tutul = getTutulType(result);
    const johu = getJohu(result);
    const rootInfo = getRootInfo(result);
    const deukryeong = stateKey === 'wang' || stateKey === 'sang';
    const deokKey = `${deukryeong ? 'deuk' : 'sil'}_${rootInfo.level}`;
    sig.push(`A1|${seasonKey}|${stateKey}|${tutul}|${johu.key}|${rootInfo.level}`);
    const ax1 = `일간은 ${dayGan.name}(${dayGan.hangul})이고, ${season.noun} ${P[1].ji.name}(${P[1].ji.hangul})월에 태어났다. 계절 기운은 ${season.ki}이고 일간은 ${STATE_KOR[stateKey]}다. ${STATE_TEXT[stateKey]} ${TUTUL_TEXT[tutul]} ${DAY_GAN_CORE[dayGan.name] || ''}`;
    const rootLine = rootInfo.count >= 2 ? ' 뿌리가 여러 자리에 걸쳐 있어 한 곳이 상해도 다른 뿌리로 버틴다.' : '';
    const ax1b = `${johu.text} ${DEOK_TEXT[deokKey]}${rootLine}`;

    // 축2
    const grp = gyeokgukGroup(result.gyeokguk);
    const spKey = `${yd.isStrong ? 'strong' : 'weak'}_${grp}`;
    sig.push(`A2|${spKey}|${Math.round(yd.score / 10)}`);
    const ax2 = `${yd.strengthText}(${yd.score}점)이고 ${result.gyeokguk}이다. ${SEONGPAE_TEXT[spKey]}`;

    // 축3
    const dom = yd.dominantOhaeng;
    const domCnt = result.ohaengCount[dom] || 0;
    const missing = (yd.missingOhaeng || []).slice(0, 2);
    sig.push(`A3|${dom}|${domCnt}|${missing.join('+') || '-'}`);
    let ax3 = `${OHAENG_KOR[dom]} 기운이 ${domCnt}자로 가장 두껍다. ${EXCESS_TEXT[dom]}`;
    if (missing.length) {
        ax3 += ` 반대로 ${missing.map(o => OHAENG_KOR[o]).join('·')}은 0자다. ${DEFICIT_TEXT[missing[0]]}`;
    } else {
        ax3 += ' 다만 다섯 오행이 모두 한 자 이상 있어, 한 곳에 몰리는 집착은 약하다.';
    }

    // 축4
    const surface = pickSurfaceSipseong(result);
    const inner = pickInnerSipseong(result);
    const patterns = detectPatterns(result);
    sig.push(`A4|${surface}|${inner}|${patterns.join('+') || '-'}`);
    let ax4 = surfaceInnerText(surface, inner);
    if (patterns.length) {
        ax4 += ' ' + patterns.map(p => PATTERN_TEXT[p]).join(' ');
    }

    const hc = (result.hyeongchungDetails || []).find(d => d.type !== 'hap');
    const ohStr = OHAENG_CYCLE.map(o => `${OHAENG_KOR[o]}${result.ohaengCount[o] || 0}`).join(' ');
    const fp = `일간 ${dayGan.name} · ${yd.strengthText.replace(' 사주', '')} ${yd.score}점 · ${ohStr} · ${hc ? hc.a + HC_TYPE_KOR[hc.type] + hc.b : '형충 없음'} · 용신 ${yd.yongshin}`;

    // 축5 — 일주(日柱) 60갑자 기질
    const iljuKey = `${P[2].gan.name}${P[2].ji.name}`;
    const ilju = ILJU_PROFILE[iljuKey] || { key: '일주', core: '', strength: '', caution: '' };
    const iljuLine = `일주는 ${iljuKey}(${P[2].gan.hangul}${P[2].ji.hangul}), ${ilju.key}다. ${ilju.core} 타고난 무기는 ${ilju.strength}이고, 반복되는 실수는 ${ilju.caution}`;
    sig.push(`A5|${iljuKey}`);

    // 축6 — 신살·귀인
    const ss = analyzeSinsal(result);
    const gilTop = ss.gil.slice(0, 3);
    const hyungTop = ss.hyung.slice(0, 3);
    const gilLine = gilTop.length
        ? gilTop.map(s => `${s.name}(${s.hanja})${josaOf(s.name, '이')} ${s.where.join('·')}에 있다 — ${s.text}`).join(' ')
        : '뚜렷한 길신이 원국에 걸리지 않았다. 귀인은 대운·세운으로 들어오는 해에만 붙는다.';
    const hyungLine = hyungTop.length
        ? hyungTop.map(s => `${s.name}(${s.hanja})${josaOf(s.name, '이')} ${s.where.join('·')}에 걸렸다 — ${s.text}`).join(' ')
        : '흉살이 원국에 겹치지 않았다. 사고는 대운·세운이 원국을 건드릴 때만 온다.';
    sig.push(`A6|${ss.gil.length}|${ss.hyung.length}`);

    // 축7 — 무기와 반복되는 실수
    const cCounts = getSipseongCounts(result).counts;
    const cTop = Object.keys(cCounts).sort((a, b) => (cCounts[b] || 0) - (cCounts[a] || 0))[0] || '비견';
    const cTopN = cCounts[cTop] || 0;
    const gisinNow = getGisinOhaeng(dayGan, yd.isStrong, yd);
    const gisinCnt = gisinNow.reduce((a, o) => a + (result.ohaengCount[o] || 0), 0);
    const gisinJoin = gisinNow.map(ohaengLabel).join('·');
    const weaponLine = `가장 두꺼운 십성은 ${cTop} ${cTopN}자다. ${SIPSEONG_CORE[cTop] ? SIPSEONG_CORE[cTop].work : ''} 기신 오행은 ${gisinJoin}${josaOf(gisinJoin, '으로')} 원국에 ${gisinCnt}자다. ${gisinCnt >= 3 ? '이 기운이 살아 있는 동안 같은 손실이 반복된다.' : '결정적 파국은 아니지만 이 기운이 도는 해에 손실이 몰린다.'}`;

    // ★ v7.1: 지문(fp)은 만세력 표·용신 섹션과 중복되므로 출력하지 않는다.
    const html = `<p><strong>① 기본 기질 — 일간 × 월령</strong><br>${ax1}</p>`
        + `<p><strong>①-2 기후와 뿌리 — 조후 × 득령·통근</strong><br>${ax1b}</p>`
        + `<p><strong>② 행동력 — 신강약 × 격국</strong><br>${ax2}</p>`
        + `<p><strong>③ 집착과 결핍 — 태과 × 불급</strong><br>${ax3}</p>`
        + `<p><strong>④ 겉과 속 — 십성 위치 × 생극제화</strong><br>${ax4}</p>`
        + `<p><strong>⑤ 일주 — 60갑자 기질</strong><br>${iljuLine}</p>`
        + `<p><strong>⑥ 길신과 흉살 — 신살·귀인</strong><br>${gilLine} ${hyungLine}</p>`
        + `<p><strong>⑦ 무기와 반복되는 실수 — 십성 분포 × 기신</strong><br>${weaponLine}</p>`;

    return { html, signature: sig.join(' / '), fingerprint: fp, ilju: iljuKey, gilsin: ss.gil.map(s => s.name), hyungsal: ss.hyung.map(s => s.name), axis: { season: seasonKey, state: stateKey, tutul, johu: johu.key, johuNeed: johu.need, root: rootInfo.level, deukryeong, seongpae: spKey, dominant: dom, missing, surface, inner, patterns } };
}

/* 2) 12운성 의미 사전 */
const WUNSEONG_MEANING = {
    '장생': '새싹이 돋아나는 시작의 기운입니다. 배움과 성장, 새로운 출발이 이루어지는 자리입니다.',
    '목욕': '물에 몸을 씻듯 정리가 필요한 때입니다. 외모와 인상 관리, 인간관계 정리가 중요한 자리입니다.',
    '관대': '성숙하고 성실한 시기입니다. 책임이 따르지만 남의 신뢰를 얻는 자리입니다.',
    '건록': '벼슬을 얻는 기운으로, 사회적 위치와 실력을 인정받는 자리입니다. 명예와 안정이 함께합니다.',
    '제왕': '기운이 절정에 달하는 최고의 자리입니다. 강한 추진력과 함께 큰 책임도 따릅니다.',
    '쇠': '기운이 꺾이기 시작하는 시점입니다. 무리한 욕심을 내려놓고 정리와 재충전이 필요한 자리입니다.',
    '병': '기운이 시드는 때입니다. 몸과 마음의 휴식이 절실한 자리입니다.',
    '사': '기운이 극도로 약해진 때입니다. 무리하지 않고 견디는 지혜가 필요한 자리입니다.',
    '묘': '한 번에 죽었다가 다시 살아나는 변화의 자리입니다. 끊어내고 새로 시작할 용기가 필요합니다.',
    '절': '기운이 완전히 끊어진 것 같은 최저점입니다. 하지만 모든 시작은 절망 끝에서 비롯됩니다.',
    '태': '다시 싹이 트는 임신과 같은 기운입니다. 새로운 희망과 기대가 차오르는 자리입니다.',
    '양': '갓 태어난 아기처럼 연약하지만 성장의 가능성을 가득 품은 자리입니다.'
};

/* 3) 12신살 의미 사전 */
const SINSAL_MEANING = {
    '겁살': '다툼과 경쟁이 따르는 살입니다. 대인 관계에서 신중함이 필요한 자리입니다.',
    '재살': '뜻하지 않은 변화와 재난을 암시하는 살입니다. 안전과 건강에 각별히 주의해야 하는 자리입니다.',
    '천살': '하늘의 변수처럼 예측할 수 없는 사건이 있을 수 있는 자리입니다. 기본에 충실하면 큰 피해를 피할 수 있습니다.',
    '지살': '흙과 땅의 기운이 얽힌 자리로, 거주지 이동이나 환경 변화가 있을 수 있습니다.',
    '년살(도화)': '매력과 인기, 이성 관계가 활발해지는 도화의 기운입니다. 주변의 관심이 몰리는 자리입니다.',
    '월살': '달의 기운처럼 감정이 출렁이는 자리입니다. 부모나 연장자와의 관계에 유의가 필요합니다.',
    '망신살': '체면이 손상될 일에 주의해야 하는 자리입니다. 말과 행동에 신중함이 필요합니다.',
    '장성살': '권위와 리더십의 살입니다. 단점을 극복하면 큰 지도력이 발휘되는 자리입니다.',
    '반안살': '안정된 직장과 평안함을 주는 길살입니다. 견실한 성취가 따르는 자리입니다.',
    '역마살': '멀리 떠나는 이동의 살입니다. 해외, 출장, 이사 등 활동 반경이 넓어지는 자리입니다.',
    '육해살': '고민과 번뇌가 따르는 살입니다. 마음을 비우고 쉬어가는 지혜가 필요한 자리입니다.',
    '화개살': '예술과 학문, 종교적 재능이 열리는 길살입니다. 예리한 통찰력이 발휘되는 자리입니다.'
};

/* 3-2) ★ v5.2: 12신살 전체표 (년지 기준 12지지 각각의 살) */
function calcAllSinsal(baseJiIdx) {
    const list = [];
    for (let t = 0; t < 12; t++) {
        const sal = calc12Sinsal(baseJiIdx, t);
        list.push({ ji: JIJIS[t].name, jiHangul: JIJIS[t].hangul, sal, meaning: SINSAL_MEANING[sal] || '' });
    }
    return list;
}

/* 3-3) ★ v5.2: 격국(格局) - 월지 본기 지장간과 일간의 십성 관계로 10격 판정 */
const GYEOKGUK_BY_SIPSEONG = {
    '비견': '건록격(建禄格)', '겁재': '양인격(羊刃格)', '식신': '식신격(食神格)', '상관': '상관격(傷官格)',
    '편재': '편재격(偏財格)', '정재': '정재격(正財格)', '편관': '칠살격(七殺格)', '정관': '정관격(正官格)',
    '편인': '편인격(偏印格)', '정인': '정인격(正印格)'
};
const GYEOKGUK_DESC = {
    '건록격(建禄格)': '월지가 일간과 같은 오행으로, 자립심과 주체성이 강한 격입니다. 스스로 일자리를 만들어 가는 독립형 인생을 살게 됩니다.',
    '양인격(羊刃格)': '강한 추진력과 카리스마를 가진 격입니다. 큰 힘을 지녔으나 이를 다스리는 지혜가 필요합니다.',
    '월겁격(月劫格)': '월지 겁재가 힘을 보태는 격입니다. 몫을 나누는 자리가 많지만, 자기 힘으로 판을 키우는 추진력이 있습니다.',
    '식신격(食神格)': '재능과 감수성이 뛰어난 격입니다. 예술과 창작 분야에서 재물과 명예를 함께 쌓는 인생을 살게 됩니다.',
    '상관격(傷官格)': '탁월한 표현력과 두뇌를 가진 격입니다. 전문성과 창의성으로 승부하는 인생입니다.',
    '편재격(偏財格)': '사업수완과 기회 포착력이 탁월한 격입니다. 큰 재물을 움직이는 활동적인 인생입니다.',
    '정재격(正財格)': '성실과 신뢰로 재물을 쌓아가는 격입니다. 안정적인 가정과 재산을 일구는 인생입니다.',
    '칠살격(七殺格)': '위기를 기회로 바꾸는 강인한 격입니다. 극복과 도전이 성장의 원동력이 됩니다.',
    '정관격(正官格)': '품위와 책임감이 돋보이는 격입니다. 사회적 신망과 명예를 쌓는 인생입니다.',
    '편인격(偏印格)': '독창적인 통찰력과 영감을 가진 격입니다. 남들이 가지 않는 분야를 깊이 파는 지적 인생입니다.',
    '정인격(正印格)': '학식과 인덕이 풍부한 격입니다. 배움과 도움을 주고받으며 성장하는 인생입니다.'
};

function calcGyeokguk(dayGanIdx, monthPillar) {
    // ★ v6.2: 월지 격국은 본기(정기, hiddenGans의 마지막 글자) 기준으로 잡는다.
    //   이전에는 hiddenGans[0](여기)을 본기로 써서 卯月 戊日을 칠살격으로 오판했다.
    const _hidden = monthPillar.ji.hiddenGans || [];
    const benGi = _hidden[_hidden.length - 1] || monthPillar.gan.name;
    const benGiIdx = GANS.findIndex(g => g.name === benGi);
    const sipseong = calcSipseong(dayGanIdx, benGiIdx);
    // ★ v11.6(B9): 양인격은 양간(甲·丙·戊·庚·壬) 일간에만 쓴다. 음간의 겁재 월령은 월겁격으로 본다.
    if (sipseong === '겁재') {
        return GANS[dayGanIdx].yinyang === 'yang' ? '양인격(羊刃格)' : '월겁격(月劫格)';
    }
    return GYEOKGUK_BY_SIPSEONG[sipseong] || '정관격(正官格)';
}

/* 3-4) ★ v5.2: 육친(六親) 관계 - 십성 → 가족/인연 매핑 */
const YUKCHIN_BY_SIPSEONG = {
    '비견': '형제·자매, 동료', '겁재': '형제·자매, 경쟁자', '식신': '자녀(아들), 재능·기쁨', '상관': '자녀(딸), 표현·창의',
    '편재': '아버지(남성 기준)·큰 재물', '정재': '아내(남성 기준)·안정 재물', '편관': '연인·직장 상사(여성 기준)',
    '정관': '남편(여성 기준)·직장·명예', '편인': '서모·은사·할머니', '정인': '어머니, 학식·보호'
};
const YUKCHIN_DESC = {
    '비견': '가까운 형제자매나 또래 동료처럼, 서로 경쟁하며 성장시키는 존재입니다.',
    '겁재': '형제자매 중에서도 힘을 겨루는 관계입니다. 때로는 경쟁자로 작용합니다.',
    '식신': '자식 복과 재능이 따르는 기운입니다. 자녀와의 인연이 깊습니다.',
    '상관': '딸과의 인연, 그리고 자유로운 표현으로 세상과 소통하는 기운입니다.',
    '편재': '아버지나 큰 재물을 뜻합니다. 활동적이고 대범한 재물운의 근원입니다.',
    '정재': '아내 또는 안정된 재산을 뜻합니다. 알뜰하게 살림을 일구는 기운입니다.',
    '편관': '여성에게는 연인이나 직장 상사, 남성에게는 큰 도전과 책임을 뜻합니다.',
    '정관': '여성에게는 남편, 남성에게는 사회적 명예와 직장을 뜻합니다.',
    '편인': '어머니를 도와주는 존재나 은사, 학문적 스승을 뜻합니다.',
    '정인': '어머니와 같은 무조건적인 보호와 사랑의 기운입니다.'
};

/* 3-5) ★ v5.2: 형·충·파·해·합 심화 매트릭스 */
const YUK_HYEONG_PAIRS = {
    2: [5, 8], 5: [2, 8], 8: [2, 5],      // 寅巳申 삼형
    1: [10, 7], 10: [1, 7], 7: [1, 10],   // 丑戌未 삼형
    0: [3], 3: [0]                         // 子卯 형
    // ★ v6.0: 辰午酉亥는 같은 글자끼리만 자형(自刑)이며 서로 다른 글자끼리는 형이 아니다.
};
const YUK_PA = { 0: 9, 9: 0, 6: 3, 3: 6, 2: 11, 11: 2, 5: 8, 8: 5, 4: 1, 1: 4, 10: 7, 7: 10 }; // 子酉/午卯/寅亥/巳申/辰丑/戌未
const YUK_HAE = { 0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9 }; // 子未/丑午/寅巳/卯辰/申亥/酉戌

function checkHyeongPaHae(jiIdx1, jiIdx2) {
    if (jiIdx1 === jiIdx2 && [4, 6, 9, 11].includes(jiIdx1)) return 'hyeong'; // 辰午酉亥 자형
    if (YUK_HYEONG_PAIRS[jiIdx1] && YUK_HYEONG_PAIRS[jiIdx1].includes(jiIdx2)) return 'hyeong';
    if (YUK_PA[jiIdx1] === jiIdx2) return 'pa';
    if (YUK_HAE[jiIdx1] === jiIdx2) return 'hae';
    return null;
}

const HPH_TEXT = {
    'hap': '합(合): 서로 끌려 붙는 관계다. 사람과 돈이 묶여 쉽게 끊지 못한다.',
    'chung': '충(沖): 정면으로 부딪히는 관계다. 자리와 관계가 한 번에 뒤집힌다.',
    'hyeong': '형(刑): 서로를 긁는 관계다. 말과 행동이 사고를 만들고 관재로 번진다.',
    'pa': '파(破): 조화가 깨지는 관계다. 가까운 사이에서 돈과 신뢰가 깨진다.',
    'hae': '해(害): 뒤에서 새는 관계다. 은근한 손해와 배신이 반복된다.'
};

function analyzeHyeongChungPaHae(pillars, hourKnown = true) {
    const names = ['년지', '월지', '일지', '시지'];
    const limit = hourKnown ? 4 : 3;
    const details = [];
    for (let i = 0; i < limit; i++) {
        for (let j = i + 1; j < limit; j++) {
            const a = pillars[i].jiIdx, b = pillars[j].jiIdx;
            let type = checkJiJiRelation(a, b) || checkHyeongPaHae(a, b);
            if (type) details.push({ a: names[i], b: names[j], type, text: HPH_TEXT[type] });
        }
    }
    return details;
}

/* 4) 대운(10년 주기) 십성별 핵심 기운 — 단정형 */
const SIPSEONG_PHASE = {
    '비견': '내 힘으로 판을 새로 짜는 10년이다. 동업·공동명의는 분쟁으로 끝나니 명의를 혼자 잡아야 재산이 남는다.',
    '겁재': '돈이 들어오는 만큼 새는 10년이다. 보증과 투자 권유를 받으면 그대로 잃는다.',
    '식신': '기술과 생산으로 돈을 버는 10년이다. 손으로 만드는 일에서 수입이 커지고 몸도 편해진다.',
    '상관': '조직에 오래 못 버티는 10년이다. 상사와 부딪혀 이직·퇴사가 반복되고 말이 구설로 번진다.',
    '편재': '큰돈이 한 번에 들어오고 한 번에 나가는 10년이다. 사업·투자로 재미를 보되 담보대출은 전부 잃는 선택이다.',
    '정재': '월급과 저축으로 재산이 쌓이는 10년이다. 이 안에 산 집과 땅은 그대로 남는다.',
    '편관': '압박과 책임이 몰아치는 10년이다. 승진은 하지만 몸이 먼저 상하고 관재·소송이 붙는다.',
    '정관': '직장과 자격으로 신분이 올라가는 10년이다. 임용·승진·합격이 이 안에서 결정된다.',
    '편인': '계약서와 문서로 신분이 바뀌는 10년이다. 남이 모르는 자격과 기술이 돈이 된다.',
    '정인': '배움과 자격이 뒷받침하는 10년이다. 시험·임용에 붙고 윗사람의 보호를 받는다.'
};

/* 5) 세운(년) 오행 관계별 해설 — 단정형 */
const ELEMENT_YEAR_VARIANTS = {
    'produce': [
        '올해 기운이 일간을 살린다. 소개와 추천이 계약으로 이어지고 문서가 먼저 움직인다.',
        '올해 기운이 일간을 밀어 올린다. 윗사람의 소개가 자리로 이어지고 계약이 빨라진다.'
    ],
    'nourish': [
        '올해 기운이 일간의 뿌리를 채운다. 가족과 거처가 뒤를 받쳐 결정이 빨라진다.',
        '올해 기운이 배경을 만들어 준다. 가족과 거처가 안정되고 결정이 흔들리지 않는다.'
    ],
    'same': [
        '올해 기운이 일간과 겹친다. 경쟁이 붙고 내 주장이 세져 양보가 어려워진다.',
        '올해 기운이 내 기운과 같다. 자신이 세져 타협이 늦고 경쟁이 붙는다.'
    ],
    'control': [
        '일간이 올해 기운을 누른다. 일을 벌일수록 체력이 먼저 빠지고 지출이 는다.',
        '일간이 올해 기운을 다룬다. 통제하면 성과가 나지만 무리하면 체력이 먼저 준다.'
    ],
    'controlled': [
        '올해 기운이 일간을 누른다. 윗사람의 지시가 늘고 일정이 내 뜻대로 되지 않는다.',
        '올해 기운이 일간을 제압한다. 상사의 지시가 늘고 일정이 밀린다.'
    ]
};
const ELEMENT_YEAR_NOTE = {
    'produce': '올해 기운이 일간을 생(生)한다. 윗사람이 돈과 자리를 대주고, 소개·추천이 실제 계약으로 끝난다.',
    'nourish': '올해 기운이 일간의 뿌리를 받친다. 배경이 든든해져 내 결정이 그대로 통한다.',
    'same': '올해 기운이 일간과 같다. 내 주장이 세지고 경쟁자가 내 자리를 넘본다.',
    'control': '일간이 올해 기운을 누른다. 주도권을 쥐지만 무리하면 체력이 먼저 바닥난다.',
    'controlled': '올해 기운이 일간을 누른다. 윗사람과 환경의 압박이 세지고 일정이 내 뜻대로 움직이지 않는다.'
};

/* ★ v6.0: 세운 카테고리 직설 풀이 — 10십성 x 7항목 (덕담·양비론 제거)
   모든 문장은 "~한다 / ~로 깨진다" 단정형. 근거는 세운 천간 십성 + 지지 관계. */
const SIPSEONG_YEAR_DIRECT = {
    '비견': {
        '재물운': '공동 자금이 갈라지는 해다. 동업·공동투자에서 이익이 반으로 쪼개지고 내 돈이 남의 빚을 갚는 데 들어간다.',
        '애정운': '자존심 싸움으로 관계가 끊긴다. 상대가 양보해도 내가 끝까지 밀면 그 해에 정리된다.',
        '건강운': '과로가 그대로 병으로 온다. 잠을 줄인 달에 몸이 먼저 무너진다.',
        '직장운': '같은 자리를 두고 동료와 다툰다. 실적을 문서로 남기지 않으면 공이 남에게 간다.',
        '학업운': '혼자 붙들면 막히고 둘이 붙들면 뚫린다. 스터디를 만들면 성적이 올라간다.',
        '금전운': '내 몫이 반으로 줄어든다. 이 해에 공동계좌를 만들면 돈이 새어나간다.',
        '인덕운': '동료가 내 편이 되는 해이자, 그 동료가 내 자리를 넘보는 해다.'
    },
    '겁재': {
        '재물운': '벌어도 새는 해다. 지인이 부탁한 보증·투자로 목돈이 통째로 사라진다.',
        '애정운': '삼각관계가 생긴다. 내 사람을 가까운 사람이 건드려 관계가 깨진다.',
        '건강운': '사고와 급성 병이 온다. 음주와 과속이 그대로 부상으로 이어진다.',
        '직장운': '감원·구조조정 명단에 오른다. 회사가 흔들리면 내 자리가 먼저 사라진다.',
        '학업운': '경쟁에서 밀린다. 남의 자료에 기대면 결과도 남의 것이 된다.',
        '금전운': '현금이 빠져나간다. 카드값과 이자가 수입을 앞지른다.',
        '인덕운': '믿던 사람이 돈 문제로 등을 돌린다. 금전 거래를 시작하면 인연이 끊긴다.'
    },
    '식신': {
        '재물운': '기술과 손으로 돈을 만드는 해다. 월급 외 부수입이 생기고 그 돈이 남는다.',
        '애정운': '관계가 편안해지고 동거·혼인까지 간다. 자녀 소식이 붙는 해다.',
        '건강운': '몸이 편하고 살이 오른다. 과식과 혈당만 잡으면 크게 앓지 않는다.',
        '직장운': '기획·생산·요리·콘텐츠에서 성과가 난다. 내 이름이 붙은 결과물이 평가를 받는다.',
        '학업운': '실습과 실기에서 점수가 나온다. 이론보다 손으로 하는 시험이 유리하다.',
        '금전운': '먹고사는 돈이 안정된다. 소박한 지출이 이어지고 저축이 조금씩 는다.',
        '인덕운': '베푼 만큼 돌아오는 해다. 후배와 아랫사람이 따른다.'
    },
    '상관': {
        '재물운': '말과 재주로 돈을 버는 해다. 강의·방송·영업에서 수입이 생기지만 구설이 따라붙는다.',
        '애정운': '말 한마디로 연인이 떠난다. 여성은 남편과 정면충돌해 별거까지 간다.',
        '건강운': '목·기관지·피부가 상한다. 말을 많이 하는 달에 목이 먼저 망가진다.',
        '직장운': '상사와 부딪혀 사표를 던지는 해다. 이직·퇴사·전환이 실제로 일어난다.',
        '학업운': '논술·면접·발표에서 이긴다. 창의력을 보는 시험에서 상위권에 든다.',
        '금전운': '돈이 들어오지만 즉시 나간다. 벌자마자 쓰는 습관이 이 해에 굳는다.',
        '인덕운': '말실수로 신뢰를 잃는다. 술자리 발언이 그대로 옮겨진다.'
    },
    '편재': {
        '재물운': '큰돈이 한 번에 들어오는 해다. 투자·부동산·사업에서 목돈이 잡힌다.',
        '애정운': '이성이 몰린다. 남성은 새 인연이 붙고 기존 관계와 겹쳐 문제가 된다.',
        '건강운': '과로와 술자리로 간이 상한다. 활동량이 늘어 수면이 부족해진다.',
        '직장운': '부업·사업·영업에서 성과가 난다. 직장에만 묶여 있으면 기회를 놓친다.',
        '학업운': '현장 경험이 성적보다 앞선다. 인턴과 프로젝트가 곧 스펙이 된다.',
        '금전운': '현금 흐름이 커진다. 들어온 돈을 굴리면 두 배가 되고 담보로 잡으면 전부 잃는다.',
        '인덕운': '인맥이 급격히 넓어진다. 소개로 들어온 사람이 실제 계약을 가져온다.'
    },
    '정재': {
        '재물운': '꾸준한 수입이 쌓이는 해다. 월급·임대료처럼 정해진 돈이 늘어난다.',
        '애정운': '혼인·약혼이 성사되는 해다. 남성은 아내 자리가 들어온다.',
        '건강운': '규칙적인 생활로 몸이 안정된다. 큰 병 없이 한 해를 넘긴다.',
        '직장운': '정규직·승진·연봉협상에서 유리하다. 조직이 내 자리를 인정한다.',
        '학업운': '계획표대로 하면 성적이 오른다. 자격증 취득에 붙는다.',
        '금전운': '저축이 처음으로 눈에 보인다. 그 해에 산 집과 땅이 오래 남는다.',
        '인덕운': '믿을 사람만 남는다. 오래된 인연이 실제 돈과 자리를 대준다.'
    },
    '편관': {
        '재물운': '돈은 들어오지만 벌금·치료비·소송비로 나간다. 무리한 확장은 손실로 끝난다.',
        '애정운': '강한 끌림과 통제가 붙는다. 상대가 숨 막혀 떠나거나 내가 먼저 정리한다.',
        '건강운': '수술·사고·급성 통증이 온다. 스트레스가 혈압으로 그대로 나타난다.',
        '직장운': '승진 경쟁에서 이기지만 책임이 두 배가 된다. 인사이동과 좌천이 함께 온다.',
        '학업운': '압박 속 시험에서 결과가 갈린다. 마감을 놓치면 그대로 탈락이다.',
        '금전운': '지출이 강제로 발생한다. 보증·세금·과태료가 목돈을 가져간다.',
        '인덕운': '아랫사람은 따르지만 윗사람과 부딪힌다. 두려움과 신뢰가 같이 붙는다.'
    },
    '정관': {
        '재물운': '직장 수입이 안정되고 승진으로 급이 오른다. 공적 수입이 재산의 중심이 된다.',
        '애정운': '책임 있는 관계로 간다. 여성은 남편 자리가 들어와 혼인이 성사된다.',
        '건강운': '규칙적 관리로 안정된다. 검진에서 조기 발견이 이루어진다.',
        '직장운': '승진·임용·전보가 결정되는 해다. 조직이 내게 공적 역할을 맡긴다.',
        '학업운': '자격시험·공무원 시험에 붙는다. 규칙대로 준비한 사람이 이긴다.',
        '금전운': '소득이 한 단계 올라간다. 연봉과 수당이 문서로 확정된다.',
        '인덕운': '사회적 신망이 올라간다. 주변 사람들이 내 판단을 따른다.'
    },
    '편인': {
        '재물운': '문서·계약·기술로 돈이 들어온다. 남이 모르는 자격이 수입원이 된다.',
        '애정운': '감정 표현이 막혀 오해가 쌓인다. 연락이 끊긴 사이가 그대로 정리된다.',
        '건강운': '소화기와 면역이 약해진다. 불규칙한 식사가 위장병으로 온다.',
        '직장운': '이직·전직·전공 변경이 일어난다. 조직보다 개인 기술로 옮겨간다.',
        '학업운': '독학과 특수 자격에서 성과가 난다. 남과 다른 방법이 점수로 이어진다.',
        '금전운': '뜻밖의 돈이 들어오고 뜻밖에 나간다. 보험금·퇴직금이 이 해에 움직인다.',
        '인덕운': '스승·선배가 실질적 도움을 준다. 소개로 들어온 조언이 계약이 된다.'
    },
    '정인': {
        '재물운': '주변의 지원과 문서로 재산이 안정된다. 부동산과 장기 저축이 유리하다.',
        '애정운': '소개로 만난 인연이 혼인으로 간다. 돌봄이 관계의 중심이 된다.',
        '건강운': '보약과 휴식이 효과를 낸다. 만성 질환이 호전된다.',
        '직장운': '상사·멘토의 후원으로 자리가 올라간다. 교육·연구직이 유리하다.',
        '학업운': '시험·자격·진학에 붙는다. 스승을 만나면 결과가 달라진다.',
        '금전운': '대출과 보증이 승인되고 자금이 돌아온다. 장기 상품이 이익을 낸다.',
        '인덕운': '윗사람이 나를 밀어준다. 소개와 추천이 실제 기회가 된다.'
    }
};

function getCategoryFortune(sipseong, category) {
    const t = SIPSEONG_YEAR_DIRECT[sipseong];
    if (t && t[category]) return t[category];
    return '';
}

function getOhaengAdvice(ohaengCount, dayGan) {
    const maxOhaeng = Object.entries(ohaengCount).sort((a, b) => b[1] - a[1])[0];
    const minOhaeng = Object.entries(ohaengCount).filter(e => e[0] !== dayGan.ohaeng).sort((a, b) => a[1] - b[1])[0];
    let advice = '';
    const dayElement = OHAENG_KOR[dayGan.ohaeng];

    if (maxOhaeng[1] >= 4) {
        advice += `${OHAENG_KOR[maxOhaeng[0]]} 기운이 강합니다. ${OHAENG_CHARACTER[maxOhaeng[0]].strong} `;
        const restrained = getRestrained(maxOhaeng[0]);
        advice += `${OHAENG_KOR[restrained]} 기운을 보충하여 균형을 맞추는 것이 좋습니다.`;
    } else if (maxOhaeng[1] <= 2) {
        advice += `오행이 고르게 분포되어 있습니다. 무난하고 안정적인 성격입니다. `;
        if (minOhaeng && minOhaeng[1] === 0) {
            advice += `다만 ${OHAENG_KOR[minOhaeng[0]]} 기운이 약하니, ${OHAENG_KOR[minOhaeng[0]]}에 해당하는 색이나 활동으로 보충하는 것이 좋습니다.`;
        }
    } else {
        advice += `비교적 균형 잡힌 오행을 가지고 있습니다. ${dayElement}의 기질이 주로 나타나며, 상황에 따라 유연하게 대처할 수 있습니다.`;
    }
    return advice;
}

/* ★ v7.2: 같은 십성이 다시 오는 해(2026↔2036 등)에 문장이 반복되지 않도록 쓰는 대체 해석.
   기본 사전은 '일어나는 일', 대체 사전은 '그 일의 대가·시점·조건'을 다룬다. */
const SIPSEONG_YEAR_ALT = {
    '비견': {
        '총운': '내 몫이 늘지만 정산이 늦어 손에 쥐는 액수는 적다. 공동으로 시작한 일은 이 해에 끝내야 한다.',
        '재물운': '공동 수입의 정산이 미뤄져 내 몫이 묶인다. 이 해에는 공동 자금을 만들지 않는다.',
        '애정운': '자존심이 먼저 나와 사소한 일로 냉전이 길어진다. 먼저 말을 거는 쪽이 관계를 지킨다.',
        '건강운': '일정이 겹쳐 잠이 얕아진다. 수면이 6시간 아래로 가면 면역이 먼저 떨어진다.',
        '직장운': '역할이 겹쳐 책임만 늘고 권한은 나뉘지 않는다. 담당을 문서로 확정해야 공이 남는다.',
        '학업운': '혼자 붙들면 진도가 더디다. 비교 대상이 있는 자리에서 점수가 붙는다.',
        '금전운': '수입은 그대로인데 공동 지출이 늘어 잔고가 줄어든다. 공동계좌는 이 해에 만들지 않는다.',
        '인덕운': '가까운 동료가 내 자리를 넘본다. 도움은 받되 결정권은 넘기지 않는다.',
        '조언': '공동 지출과 공동명의를 정리하고 내 몫을 문서로 확정한다.'
    },
    '겁재': {
        '총운': '큰 지출이 먼저 오고 수입이 뒤따라 잔고가 줄어든다. 지인과의 돈 거래를 끊는 것이 유일한 방어다.',
        '재물운': '지인 부탁과 보증이 이 해에 몰린다. 한 번 새면 회수되지 않으니 처음부터 거절한다.',
        '애정운': '내 사람을 가까운 사람이 건드린다. 관계를 숨기면 오해가 커지고, 밝히면 경계가 생긴다.',
        '건강운': '음주 뒤 사고가 온다. 술자리 횟수를 줄이면 이 해의 부상은 피한다.',
        '직장운': '구조조정이 나오면 내 자리가 먼저 검토된다. 실적을 수치로 남겨야 방어된다.',
        '학업운': '남의 자료에 기대면 결과도 남의 것이 된다. 내 손으로 정리한 것만 남는다.',
        '금전운': '카드와 이자가 수입을 앞지른다. 할부와 리볼빙을 새로 만들지 않는다.',
        '인덕운': '믿던 사람이 돈 문제로 등을 돌린다. 금전 거래를 시작하면 인연이 끝난다.',
        '조언': '돈이 오가는 부탁을 전부 거절하고 현금을 따로 묶어 둔다.'
    },
    '식신': {
        '총운': '손으로 만든 것이 두 번째 수입이 된다. 다만 편해진 만큼 살이 붙고 혈당이 오른다.',
        '재물운': '부수입이 생기지만 본업을 소홀히 하면 총수입은 줄어든다. 하나만 골라야 남는다.',
        '애정운': '편안함이 관계를 오래 끌지만 결정은 미뤄진다. 동거·혼인은 날짜로 정해야 진전된다.',
        '건강운': '살이 붙고 혈당이 오른다. 과식만 잡으면 큰 병은 없다.',
        '직장운': '결과물은 평가받지만 속도를 요구받는다. 손으로 끝낸 일만 성과로 남는다.',
        '학업운': '실기에서 점수가 나오지만 이론이 받쳐주지 않으면 상위로 못 간다.',
        '금전운': '생활비가 줄어 저축이 는다. 큰돈보다 새는 돈을 막는 해다.',
        '인덕운': '후배가 따르지만 대가를 기대하면 인연이 끊긴다.',
        '조언': '만들 수 있는 것 하나를 정해 그 해에 끝내고 과식과 음주를 줄인다.'
    },
    '상관': {
        '총운': '말과 재주가 수입이 되지만 구설이 붙어 계약이 한 번 취소된다. 발언이 문서로 남는 해다.',
        '재물운': '말과 재주로 돈이 들어오지만 구설이 계약을 한 번 취소시킨다. 문서를 직접 확인해야 한다.',
        '애정운': '말 한마디로 관계가 끊긴다. 감정이 올라온 날의 연락은 다음 날로 미룬다.',
        '건강운': '목과 기관지가 먼저 상한다. 말을 많이 하는 주에 목이 잠긴다.',
        '직장운': '상사와 부딪혀 자리를 옮긴다. 준비 없는 이직은 손실로 끝난다.',
        '학업운': '논술·면접에서 앞선다. 창의력을 보는 시험에서 점수가 오른다.',
        '금전운': '벌자마자 쓰는 습관이 굳는다. 수입의 30%를 먼저 떼어두지 않으면 남지 않는다.',
        '인덕운': '술자리 발언이 그대로 옮겨진다. 말을 줄이면 신뢰가 회복된다.',
        '조언': '회의 발언과 술자리 말을 절반으로 줄이고 계약서 문구를 직접 확인한다.'
    },
    '편재': {
        '총운': '큰돈이 한 번에 들어오지만 같은 속도로 나간다. 들어온 돈의 절반을 묶지 않으면 잔고는 늘지 않는다.',
        '재물운': '목돈이 잡히지만 담보를 잡히면 전부 잃는다. 투자 비중을 절반으로 줄여야 한다.',
        '애정운': '이성이 몰려 선택이 흐려진다. 기존 관계와 겹치면 이 해에 정리된다.',
        '건강운': '술과 야근으로 간과 수면이 상한다. 회복 시간을 일정에 먼저 넣어야 한다.',
        '직장운': '부업에서 성과가 나지만 본업 평가는 밀린다. 직장에만 묶이면 기회를 놓친다.',
        '학업운': '현장 경험이 스펙이 된다. 인턴과 프로젝트가 시험 점수를 앞선다.',
        '금전운': '현금 흐름이 커진다. 굴리면 두 배, 담보로 잡히면 전부 잃는다.',
        '인덕운': '인맥이 넓어지지만 깊어지지는 않는다. 소개로 들어온 사람이 계약을 가져온다.',
        '조언': '수익의 절반을 즉시 현금으로 묶고 확장은 다음 해로 넘긴다.'
    },
    '정재': {
        '총운': '고정수입이 늘고 저축이 눈에 보인다. 다만 안정에 눌려 더 큰 기회를 스스로 차버린다.',
        '재물운': '꾸준한 수입이 쌓이지만 늘어난 만큼 지출 기준도 올라간다. 저축률을 숫자로 정해야 남는다.',
        '애정운': '혼인은 확정되지만 준비 비용이 예상보다 크다. 예산을 먼저 정해야 다툼이 없다.',
        '건강운': '생활이 규칙적이어서 큰 병은 없지만 운동이 빠지면 체중이 는다.',
        '직장운': '연봉협상은 유리하지만 업무량도 함께 늘어난다. 근로계약의 업무 범위를 확인해야 한다.',
        '학업운': '계획표를 지키면 붙는다. 계획만 세우고 미루면 결과가 없다.',
        '금전운': '저축이 눈에 보이기 시작한다. 큰 지출을 한 번 줄이면 잔고가 크게 달라진다.',
        '인덕운': '오래된 인연이 돈과 자리를 대준다. 새 인맥은 이 해에 크게 늘지 않는다.',
        '조언': '그 해에 집·땅·연금처럼 남는 자산으로 돈을 바꿔 둔다.'
    },
    '편관': {
        '총운': '압박이 강제로 들어와 자리는 올라가지만 몸이 먼저 상한다. 관재·수술·인사이동 중 하나가 실제로 온다.',
        '재물운': '벌금·치료비·소송비가 먼저 나간다. 무리한 확장은 손실로 끝나니 판을 키우지 않는다.',
        '애정운': '강한 끌림과 통제가 함께 붙는다. 상대가 숨 막혀 떠나거나 내가 먼저 정리한다.',
        '건강운': '수술·사고·급성 통증이 온다. 스트레스가 혈압으로 나타난다.',
        '직장운': '책임이 두 배로 늘고 인사이동이 겹친다. 버티면 자리는 오르지만 몸이 먼저 상한다.',
        '학업운': '압박 속 시험에서 결과가 갈린다. 마감을 놓치면 탈락이다.',
        '금전운': '지출이 강제로 생긴다. 보증·세금·과태료가 목돈을 가져간다.',
        '인덕운': '아랫사람은 따르지만 윗사람과 부딪힌다. 신뢰와 두려움이 같이 붙는다.',
        '조언': '계약서와 서류를 전부 검토하고 무리한 확장과 야근을 끊는다.'
    },
    '정관': {
        '총운': '승진·임용은 확정되지만 그 대가로 개인 시간과 건강이 먼저 깎인다. 수입은 늘고 실수령은 적다.',
        '재물운': '월급과 상여는 늘지만 세금과 유지비가 같이 붙는다. 이 해에 오른 연봉은 다음 해 고정지출로 돌아온다.',
        '애정운': '관계가 책임 쪽으로 기운다. 혼인을 서두르면 생활비와 역할 분담에서 먼저 부딪힌다.',
        '건강운': '검진은 받지만 관리가 뒤로 밀린다. 야근이 이어지는 달에 혈압이 먼저 오른다.',
        '직장운': '직책은 오르지만 결정 권한은 위에서 묶인다. 책임만 지고 평가는 상사 몫이 되는 해다.',
        '학업운': '규정대로 준비하면 붙지만 범위를 넓히면 시간이 모자란다. 기출을 반복하는 편이 낫다.',
        '금전운': '소득은 오르는데 실수령은 적다. 세금·보험·연금 공제가 먼저 늘어난다.',
        '인덕운': '사람은 따르지만 부탁이 늘어난다. 신망이 오를수록 사적 부탁을 끊어야 한다.',
        '조언': '직책이 오를수록 사적 부탁은 문서로 거절한다.'
    },
    '편인': {
        '총운': '신분이 바뀌는 대신 확정되지 않은 제안에 시간을 잃는다. 문서 없는 약속은 전부 버려야 한다.',
        '재물운': '기술과 자격으로 돈이 들어오지만 회수되지 않는 문서가 섞인다. 계약서의 지급 조건을 먼저 확인한다.',
        '애정운': '속마음을 감추는 습관이 관계를 늦춘다. 연락이 끊긴 사이는 이 해에 정리된다.',
        '건강운': '수면이 무너지고 소화가 따라 흔들린다. 식사 시간을 고정하지 않으면 위장병이 온다.',
        '직장운': '전직·전공 변경이 실제로 일어난다. 옮기기 전에 자격을 먼저 확보해야 손해가 없다.',
        '학업운': '독학으로 붙는 해다. 남의 진도를 따라가면 오히려 늦어진다.',
        '금전운': '뜻밖의 돈이 들어오지만 나가는 곳도 뜻밖이다. 보험금·퇴직금은 바로 묶어야 남는다.',
        '인덕운': '스승·선배가 실질적 도움을 준다. 다만 조언을 그대로 믿으면 손해를 본다.',
        '조언': '문서로 확정되지 않은 제안은 전부 버리고 수면 시간을 고정한다.'
    },
    '정인': {
        '총운': '후원이 붙는 대신 결정을 남에게 맡기게 된다. 도움은 받되 서명은 직접 해야 한다.',
        '재물운': '지원은 들어오지만 내 돈으로 만든 재산은 적다. 대출·보증은 이 해에 늘리지 않는 편이 낫다.',
        '애정운': '소개와 돌봄으로 시작되지만 결정이 늦어 기회를 놓친다. 만남은 빠르게, 결정은 문서로 정한다.',
        '건강운': '휴식이 약처럼 듣지만 검진을 미루면 만성 질환이 커진다. 잠을 먼저 늘려야 한다.',
        '직장운': '후원이 붙는 대신 결정을 위에 맡긴다. 교육·연구직은 좋지만 책임 회피가 습관이 된다.',
        '학업운': '스승을 만나면 붙고 혼자 하면 흔들린다. 진도는 남에게 확인받아야 남는다.',
        '금전운': '대출·보증이 승인되지만 상환 부담이 뒤따른다. 장기 상품은 금리를 먼저 비교해야 한다.',
        '인덕운': '윗사람이 밀어주지만 그 사람이 떠나면 자리도 흔들린다. 인연을 내 실적으로 바꿔야 한다.',
        '조언': '지원을 받되 서명과 결정은 직접 한다.'
    }
};

/* ★ v7.4: 한 해의 결론을 한 방향으로 확정하기 위한 점수.
   같은 해에 '좋다'와 '나쁘다'를 나란히 쓰면 신뢰가 깨지므로,
   세운 천간 십성으로 방향을 정하고 지지 관계·오행 관계는 그 방향의 '조건'으로만 붙인다. */
const SIPSEONG_YEAR_SCORE = {
    '식신': 2, '정재': 2, '정관': 2, '정인': 2,
    '편재': 1, '편인': -1,
    '비견': -1, '상관': -1,
    '겁재': -2, '편관': -2
};
const YEAR_REL_SCORE = { 'hap': 1, 'chung': -2, 'hyeong': -2, 'pa': -1, 'hae': -1 };
const YEAR_ELEMENT_SCORE = { 'produce': 2, 'nourish': 1, 'same': -1, 'control': -1, 'controlled': -2 };

/* ★ v7.2: 세운 지지 관계 — 어느 자리가 어떻게 묶이고 끊기는지만 적는다(덕담 제거). */
const YEAR_REL_CONCRETE = {
    'hap': [
        '묶여서 쉽게 끊지 못한다. 계약·동업·혼인이 이 해에 확정된다.',
        '한번 엮이면 오래 간다. 이 해에 맺은 인연이 다음 해까지 이어진다.',
        '이 해에 맺은 계약은 다음 해까지 유지된다. 중도에 끊으면 위약금이 붙는다.'
    ],
    'chung': [
        '자리와 거처가 한 번 뒤집힌다. 이사·이직·관계 단절이 같은 해에 온다.',
        '정면으로 부딪혀 판이 바뀐다. 버티기보다 옮기는 쪽이 손실이 적다.',
        '기존 자리가 흔들려 옮기게 된다. 결정을 미루면 상대가 먼저 정리한다.'
    ],
    'hyeong': [
        '말과 서류에서 사고가 난다. 관재·소송·수술로 번진다.',
        '서로를 긁어 같은 문제가 반복된다. 감정으로 밀면 책임만 남는다.',
        '같은 실수가 반복되어 신뢰가 깎인다. 서류를 남기지 않으면 책임이 내게 온다.'
    ],
    'pa': [
        '가까운 사이에서 신뢰가 깨진다. 돈 거래가 이 해에 끊긴다.',
        '조화가 깨져 이미 맺은 약속이 어긋난다. 새 거래를 만들지 않는다.',
        '맺은 약속이 어긋나 관계가 끊긴다. 돈이 오간 사이일수록 회수가 어렵다.'
    ],
    'hae': [
        '뒤에서 새는 손해가 난다. 배신은 가까운 사람에게서 온다.',
        '은근한 손해가 반복된다. 믿었던 사람의 부탁이 문제의 시작이다.',
        '가까운 사람의 부탁이 손실로 이어진다. 보증과 공동지출을 이 해에 끊는다.'
    ]
};

/* 연도별 변형 선택 — 패리티가 아니라 해시로 골라 같은 관계가 반복되지 않게 한다. */
function pickVariant(seed, mod) {
    if (!mod || mod <= 1) return 0;
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return Math.floor(Math.abs(x)) % mod;
}

function getJiRelationText(sajuPillars, yearJiIdx, year, alternate, yearGanIdx, hourKnown = true) {
    const groups = [];
    const seen = {};
    const pillarNames = ['년지', '월지', '일지', '시지'];
    sajuPillars.forEach((p, i) => {
        if (!p || p.jiIdx === undefined) return;
        if (i === 3 && (!hourKnown || p.unknown)) return;
        const t = checkJiJiRelation(p.jiIdx, yearJiIdx) || checkHyeongPaHae(p.jiIdx, yearJiIdx);
        if (!t) return;
        const key = `${p.jiIdx}_${t}`;
        // ★ v7.4: 같은 지지가 두 자리에 있어도 문장을 두 번 쓰지 않고 자리만 묶는다.
        if (seen[key]) { seen[key].names.push(pillarNames[i]); return; }
        const eff = YEAR_REL_CONCRETE[t] || [];
        const pick = eff[pickVariant((year || 0) * 13 + yearJiIdx * 5 + (yearGanIdx || 0) * 3, eff.length)] || '';
        seen[key] = {
            type: t,
            names: [pillarNames[i]],
            ji: p.ji,
            pickText: String(pick).replace(/이 해|같은 해/g, `${year}년`)
        };
        groups.push(seen[key]);
    });
    return groups.map(g => ({
        type: g.type,
        text: `${year}년 세운 ${JIJIS[yearJiIdx].hangul}(${JIJIS[yearJiIdx].name})${josaOf(JIJIS[yearJiIdx].hangul, '과')} ${g.names.join('·')} ${g.ji.name}(${g.ji.hangul}) ${HC_TYPE_KOR[g.type]} — ${g.pickText}`
    }));
}

function generateYearFortune(sajuPillars, dayGanIdx, dayJiIdx, year, yearGanIdx, yearJiIdx, alternate, hourKnown = true, daewoon = null) {
    const sipseong = calcSipseong(dayGanIdx, yearGanIdx);
    const info = yearGradeInfo(sajuPillars, dayGanIdx, year, yearGanIdx, yearJiIdx, hourKnown, daewoon);
    const meta = info.meta;
    const yearJi = JIJIS[yearJiIdx];
    const yearOh = GANS[yearGanIdx].ohaeng;
    const dayOh = GANS[dayGanIdx].ohaeng;
    const elementRel = getOhaengRelation(dayOh, yearOh);
    const elementNote = YEAR_ELEMENT_POLITE[elementRel] || '';

    const chungWith = [];
    const hapWith = [];
    sajuPillars.forEach((p, i) => {
        if (i === 3 && !hourKnown) return;
        const type = checkJiJiRelation(p.jiIdx, yearJiIdx);
        if (type === 'chung') chungWith.push(['년지', '월지', '일지', '시지'][i]);
        if (type === 'hap') hapWith.push(['년지', '월지', '일지', '시지'][i]);
    });

    const verdict = `${year}년은 ${GANS[yearGanIdx].hangul}${yearJi.hangul}(${sipseong}) 세운이며 판정은 ${meta.label}입니다.`;
    const event = (info.grade === 'hyung' ? YEAR_SIPSEONG_CAUTION[sipseong] : YEAR_SIPSEONG_EVENT[sipseong]) || '';
    const relationTexts = info.relations.map(r => r.text);
    let totalFortune = `${verdict} ${meta.summary} ${event}`;
    if (relationTexts.length) totalFortune += ' ' + relationTexts.join(' ');
    if (elementNote) {
        const positive = elementRel === 'produce' || elementRel === 'nourish';
        if (info.grade === 'hyung' && positive) {
            totalFortune += ' 다만 세운 천간이 일간을 생조하는 면은 있으나, 이 생조만으로 흐름이 바뀌지는 않으므로 기회로 단정하지 않아야 합니다.';
        } else if (info.grade === 'pyeong' && positive) {
            totalFortune += ' 세운 천간이 일간을 생조하지만, 이 해의 판정은 평(平)이므로 기회의 폭은 제한적입니다.';
        } else if (info.grade === 'ban' && positive) {
            totalFortune += ' 세운 천간이 일간을 생조하는 면이 있으나, 반길반흉의 판정대로 기회와 변수가 함께 따릅니다.';
        } else {
            const prefix = (info.grade === 'gil' && !positive) ? '다만 ' : '';
            totalFortune += ` ${prefix}${elementNote}`;
        }
    }
    if (alternate) totalFortune += ' 같은 주제가 다시 오는 해이므로, 이전에 미뤄 둔 정산과 서류를 먼저 확인해야 합니다.';

    const tone = info.grade === 'gil' ? 'gain' : (info.grade === 'hyung' ? 'loss' : 'mixed');
    return {
        year,
        ganIdx: yearGanIdx,
        jiIdx: yearJiIdx,
        chungWith,
        hapWith,
        ganji: `${GANS[yearGanIdx].name}${yearJi.hangul}`,
        ganjiKor: `${GANS[yearGanIdx].hangul}${yearJi.hangul}`,
        sipseong,
        tone,
        grade: info.grade,
        gradeLabel: meta.label,
        wunseong: calc12Wunseong(dayGanIdx, yearJiIdx),
        sinsal: calc12Sinsal(sajuPillars[0].jiIdx, yearJiIdx),
        naeum: naeumOf(yearGanIdx, yearJiIdx).ko,
        total: totalFortune,
        wealth: yearCategoryText(info, 'wealth'),
        love: yearCategoryText(info, 'relationship'),
        health: yearCategoryText(info, 'health'),
        career: yearCategoryText(info, 'career'),
        academic: yearCategoryText(info, 'academic'),
        money: yearCategoryText(info, 'money'),
        luck: yearCategoryText(info, 'luck'),
        advice: `${meta.action} ${YEAR_SIPSEONG_ACTION[sipseong] || ''}`.trim(),
        elementNote,
        jiRelations: relationTexts
    };
}

function generateAllFortunes(sajuPillars, dayGanIdx, dayJiIdx, birthYear, startYear, count = 15, hourKnown = true, daewoonList = null) {
    const fortunes = [];
    const seenSip = {};
    for (let i = 0; i < count; i++) {
        const year = startYear + i;
        const yearPillar = getIpchunYearPillar(year);
        const yearSip = calcSipseong(dayGanIdx, yearPillar.ganIdx);
        const alternate = (seenSip[yearSip] || 0) > 0;
        seenSip[yearSip] = (seenSip[yearSip] || 0) + 1;
        const cdw = currentDaewoonForYear(daewoonList, year);
        const fortune = generateYearFortune(sajuPillars, dayGanIdx, dayJiIdx, year, yearPillar.ganIdx, yearPillar.jiIdx, alternate, hourKnown, cdw);
        fortune.age = year - birthYear + 1;
        fortune.ageMan = year - birthYear;
        fortune.ipchun = yearPillar.ipchun;
        fortunes.push(fortune);
    }
    return fortunes;
}

/* 월간 십성 기운이 인생에 미치는 영향 사전 */
const MONTH_SIPSEONG_NOTE = {
    '비견': '월간의 비견 기운은 자립심을 키우고, 또래 속에서 자신의 자리를 확인하려는 욕구를 만듭니다.',
    '겁재': '월간의 겁재 기운은 활발한 활동성과 도전 욕구를 불러일으키며, 때로는 주변과의 경쟁을 부릅니다.',
    '식신': '월간의 식신 기운은 재능과 감수성을 꽃피우며, 즐기면서 사는 삶의 방식을 선호하게 합니다.',
    '상관': '월간의 상관 기운은 독창성과 표현욕을 키우며, 틀에 얽매이지 않는 삶을 추구하게 합니다.',
    '편재': '월간의 편재 기운은 기회를 포착하는 감각과 사업 수완을 발달시켜, 큰 그림을 그리는 삶을 만듭니다.',
    '정재': '월간의 정재 기운은 안정과 현실 감각을 심어주어, 꾸준히 쌓아가는 삶을 선호하게 합니다.',
    '편관': '월간의 편관 기운은 도전 정신과 승부 근성을 만들어, 어려운 일을 마다하지 않는 기질을 만듭니다.',
    '정관': '월간의 정관 기운은 책임감과 규율을 중시하는 성향을 만들어, 사회적 신망을 쌓는 삶을 살게 합니다.',
    '편인': '월간의 편인 기운은 독특한 사고와 직관을 키우며, 남이 보지 못한 분야를 파고드는 통찰력을 제공합니다.',
    '정인': '월간의 정인 기운은 학문과 배움에 대한 애정을 만들며, 지식과 인덕을 쌓는 삶을 살게 합니다.'
};

function generateCharacterAnalysis(dayGan, ohaengCount, sajuPillars) {
    const dayElement = OHAENG_CHARACTER[dayGan.ohaeng];
    const dayGanChar = DAY_GAN_CHARACTER[dayGan.name] || DAY_GAN_CHARACTER['甲'];
    const dayGanIdx = sajuPillars[2].ganIdx;
    const monthSipseong = calcSipseong(dayGanIdx, sajuPillars[1].ganIdx);
    const dayJiWunseong = calc12Wunseong(dayGanIdx, sajuPillars[2].jiIdx);
    const maxOhaeng = Object.entries(ohaengCount).sort((a, b) => b[1] - a[1])[0];

    let text = `<p>당신의 일간은 <strong>${dayGan.hangul}(${dayGan.name})</strong>${josaOf(dayGan.hangul, '으로')}, 오행 중 <strong>${dayElement.name}</strong>에 속합니다. ${dayElement.trait}의 특성을 지니고 있으며, ${dayGanChar.essence}의 기질을 지닌 존재입니다.</p>`;
    text += `<p>${dayGanChar.personality}</p>`;
    text += `<p><strong>강점:</strong> ${dayGanChar.strength} / <strong>약점:</strong> ${dayGanChar.weakness}</p>`;
    text += `<p><strong>성장 방향:</strong> ${dayGanChar.growth}</p>`;

    text += `<p>사주의 월간은 <strong>${sajuPillars[1].gan.hangul}(${sajuPillars[1].gan.name})</strong>${josaOf(sajuPillars[1].gan.hangul, '으로')}, 일간 기준 <strong>${monthSipseong}</strong>의 기운을 품고 있습니다. ${MONTH_SIPSEONG_NOTE[monthSipseong] || ''}</p>`;
    text += `<p>일지의 12운성은 <strong>${dayJiWunseong}</strong>입니다. ${WUNSEONG_MEANING[dayJiWunseong]}</p>`;

    if (maxOhaeng[1] >= 4) {
        text += `<p>${OHAENG_CHARACTER[maxOhaeng[0]].name} 기운이 가장 강합니다. ${OHAENG_CHARACTER[maxOhaeng[0]].strong}</p>`;
    }
    const minOhaeng = Object.entries(ohaengCount).filter(e => e[0] !== dayGan.ohaeng).sort((a, b) => a[1] - b[1])[0];
    if (minOhaeng && minOhaeng[1] === 0) {
        text += `<p>${OHAENG_CHARACTER[minOhaeng[0]].name} 기운이 없거나 매우 약합니다. ${OHAENG_CHARACTER[minOhaeng[0]].weak}</p>`;
    }

    const animals = sajuPillars.map(p => p.ji.zodiac);
    text += `<p>사주에는 ${animals.join(', ')}의 기운이 함께 합니다.</p>`;
    text += `<p><strong>어울리는 분야:</strong> ${dayGanChar.career}</p>`;
    text += `<p><strong>연애 성향:</strong> ${dayGanChar.love}</p>`;
    text += `<p><strong>주의할 점:</strong> ${dayGanChar.caution}</p>`;

    return text;
}

/* ═══════════════════════════════════════════
   궁합 계산 엔진 (원본 100% 동일 복원)
   ═══════════════════════════════════════════ */

function calculateCompatibility(person1, person2) {
    // ★ v11.6(A4): 시간 모름 명식은 시주(가짜 子시)를 궁합 지지 관계에서 제외한다.
    const p1 = person1.pillars.slice(0, person1.hourKnown === false ? 3 : 4);
    const p2 = person2.pillars.slice(0, person2.hourKnown === false ? 3 : 4);
    const ohaengScore = calculateOhaengCompat(person1.ohaengCount, person2.ohaengCount);
    const jiRelationScore = calculateJiCompat(p1, p2);
    const sipseongCompat = calcSipseong(person1.dayGanIdx, person2.dayGanIdx);
    const elementCompat = calculateElementCompat(person1.dayGan.ohaeng, person2.dayGan.ohaeng);

    const totalScore = Math.round((ohaengScore * 0.3) + (jiRelationScore * 0.3) + (elementCompat * 0.4));

    let desc = '';
    let grade = '';
    if (totalScore >= 85) { desc = '두 사람의 결이 아주 잘 맞아요. 서로에게 큰 도움이 되는 인연이에요.'; grade = '최상'; }
    else if (totalScore >= 70) { desc = '두 사람의 결이 잘 맞는 편이에요. 서로 이해하고 채워 줄 수 있어요.'; grade = '상'; }
    else if (totalScore >= 55) { desc = '무난한 편이에요. 서로 맞춰 가면 좋은 관계를 유지할 수 있어요.'; grade = '중'; }
    else if (totalScore >= 40) { desc = '조금 어려울 수 있어요. 서로 이해하고 배려하는 마음이 필요해요.'; grade = '중하'; }
    else { desc = '부딪히기 쉬운 편이에요. 다른 점을 인정하고 존중하는 태도가 중요해요.'; grade = '하'; }

    const sipseongDesc = getCompatSipseongDesc(sipseongCompat);
    const jiDetails = getJiCompatDetails(p1, p2);

    return {
        totalScore,
        grade,
        desc,
        ohaengScore,
        jiRelationScore,
        elementCompat,
        sipseongCompat,
        sipseongDesc,
        jiDetails
    };
}

function calculateOhaengCompat(ohaeng1, ohaeng2) {
    let score = 0;
    OHAENG_CYCLE.forEach(oh => {
        const diff = Math.abs((ohaeng1[oh] || 0) - (ohaeng2[oh] || 0));
        if (diff <= 1) score += 20;
        else if (diff <= 2) score += 15;
        else score += 10;
    });
    return Math.min(score, 100);
}

function calculateJiCompat(pillars1, pillars2) {
    let totalHap = 0, totalChung = 0;
    pillars1.forEach(p1 => {
        pillars2.forEach(p2 => {
            const rel = checkJiJiRelation(p1.jiIdx, p2.jiIdx);
            if (rel === 'hap') totalHap++;
            if (rel === 'chung') totalChung++;
        });
    });
    let score = 50 + (totalHap * 10) - (totalChung * 8);
    return Math.max(0, Math.min(100, score));
}

function calculateElementCompat(oh1, oh2) {
    const rel = getOhaengRelation(oh1, oh2);
    if (rel === 'same') return 60;
    if (rel === 'produce') return 95;
    if (rel === 'nourish') return 85;
    if (rel === 'control') return 35;
    if (rel === 'controlled') return 40;
    return 50;
}

function getCompatSipseongDesc(sipseong) {
    const descs = {
        '비견': '서로 비슷한 성향이라 통하는 게 빠르지만, 같은 자리를 두고 경쟁하기도 해요. 서로를 인정하고 존중하면 오래가요.',
        '겁재': '끌림이 강한 대신 다툼도 잦아요. 서로 이해하고 한 걸음씩 양보하면 관계가 깊어져요.',
        '식신': '함께 있으면 편안하고 서로를 잘 챙겨요. 안정적으로 오래 가는 관계예요.',
        '상관': '자유롭고 열정적인 대신 감정 기복이 있어요. 서로를 존중하는 태도가 관계를 지켜 줘요.',
        '편재': '서로에게 매력을 느끼고 적극적으로 다가가는 관계예요. 다만 각자의 자유를 존중해야 해요.',
        '정재': '안정되고 신뢰가 가는 관계예요. 서로에게 책임을 다하고 헌신하는 좋은 인연이에요.',
        '편관': '끌림이 강한 만큼 갈등도 생겨요. 주도권을 두고 부딪히기 쉬우니 양보하는 연습이 필요해요.',
        '정관': '서로에게 존중과 신뢰를 주는 관계예요. 사회적으로도 조화를 이루는 짝이에요.',
        '편인': '깊이 이해하고 교감하는 관계예요. 다만 감정 표현이 서툴러 오해가 쌓일 수 있어요.',
        '정인': '서로를 잘 보살피고 이해하는 관계예요. 헌신적인 사랑을 나눌 수 있는 인연이에요.'
    };
    return descs[sipseong] || '서로 노력에 따라 좋은 관계를 유지할 수 있습니다.';
}

function getJiCompatDetails(pillars1, pillars2) {
    const details = [];
    const names = ['년', '월', '일', '시'];
    pillars1.forEach((p1, i) => {
        pillars2.forEach((p2, j) => {
            const rel = checkJiJiRelation(p1.jiIdx, p2.jiIdx);
            if (rel === 'hap') {
                details.push(`${names[i]}주 ${p1.ji.hangul}(${p1.ji.zodiac})와 ${names[j]}주 ${p2.ji.hangul}(${p2.ji.zodiac})이 서로 묶이는 합(合)을 이뤄요. 잘 맞는 관계예요.`);
            } else if (rel === 'chung') {
                details.push(`${names[i]}주 ${p1.ji.hangul}(${p1.ji.zodiac})와 ${names[j]}주 ${p2.ji.hangul}(${p2.ji.zodiac})이 정면으로 부딪히는 충(沖)을 이뤄요. 다른 점이 많지만, 넘어서면 강한 관계가 돼요.`);
            }
        });
    });
    return details;
}

/* ═══════════════════════════════════════════
   5단계 고도화 데이터 (12운성, 12신살, 용신 등)
   ═══════════════════════════════════════════ */

const WUNSEONG_LIST = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
const WUNSEONG_START_JI = { 0: 11, 1: 6, 2: 2, 3: 9, 4: 2, 5: 9, 6: 5, 7: 0, 8: 8, 9: 3 };

function calc12Wunseong(dayGanIdx, targetJiIdx) {
    const isYang = GANS[dayGanIdx].yinyang === 'yang';
    const startJi = WUNSEONG_START_JI[dayGanIdx];
    const offset = isYang ? (targetJiIdx - startJi + 12) % 12 : (startJi - targetJiIdx + 12) % 12;
    return WUNSEONG_LIST[offset];
}

const SINSAL_12_LIST = ['겁살', '재살', '천살', '지살', '년살(도화)', '월살', '망신살', '장성살', '반안살', '역마살', '육해살', '화개살'];

function calc12Sinsal(baseJiIdx, targetJiIdx) {
    let groupStartJi = 8;
    if ([8, 0, 4].includes(baseJiIdx)) groupStartJi = 5;
    else if ([2, 6, 10].includes(baseJiIdx)) groupStartJi = 11;
    else if ([5, 9, 1].includes(baseJiIdx)) groupStartJi = 2;

    const offset = (targetJiIdx - groupStartJi + 12) % 12;
    return SINSAL_12_LIST[offset];
}

/* ★ v8.1: 60갑자 납음오행(納音五行) 표.
   한 쌍(2갑자)마다 하나의 납음이 붙는다. 30쌍을 순서대로 둔다. */
const NAEUM_60 = [
    { ko: '해중금', hanja: '海中金', ohaeng: 'metal' }, { ko: '노중화', hanja: '爐中火', ohaeng: 'fire' },
    { ko: '대림목', hanja: '大林木', ohaeng: 'wood' }, { ko: '노방토', hanja: '路傍土', ohaeng: 'earth' },
    { ko: '검봉금', hanja: '劍鋒金', ohaeng: 'metal' }, { ko: '산두화', hanja: '山頭火', ohaeng: 'fire' },
    { ko: '간하수', hanja: '澗下水', ohaeng: 'water' }, { ko: '성두토', hanja: '城頭土', ohaeng: 'earth' },
    { ko: '백랍금', hanja: '白蠟金', ohaeng: 'metal' }, { ko: '양류목', hanja: '楊柳木', ohaeng: 'wood' },
    { ko: '천중수', hanja: '泉中水', ohaeng: 'water' }, { ko: '옥상토', hanja: '屋上土', ohaeng: 'earth' },
    { ko: '벽력화', hanja: '霹靂火', ohaeng: 'fire' }, { ko: '송백목', hanja: '松柏木', ohaeng: 'wood' },
    { ko: '장류수', hanja: '長流水', ohaeng: 'water' }, { ko: '사중금', hanja: '沙中金', ohaeng: 'metal' },
    { ko: '산하화', hanja: '山下火', ohaeng: 'fire' }, { ko: '평지목', hanja: '平地木', ohaeng: 'wood' },
    { ko: '벽상토', hanja: '壁上土', ohaeng: 'earth' }, { ko: '금박금', hanja: '金箔金', ohaeng: 'metal' },
    { ko: '복등화', hanja: '覆燈火', ohaeng: 'fire' }, { ko: '천하수', hanja: '天河水', ohaeng: 'water' },
    { ko: '대역토', hanja: '大驛土', ohaeng: 'earth' }, { ko: '차천금', hanja: '釵釧金', ohaeng: 'metal' },
    { ko: '상자목', hanja: '桑柘木', ohaeng: 'wood' }, { ko: '대계수', hanja: '大溪水', ohaeng: 'water' },
    { ko: '사중토', hanja: '沙中土', ohaeng: 'earth' }, { ko: '천상화', hanja: '天上火', ohaeng: 'fire' },
    { ko: '석류목', hanja: '石榴木', ohaeng: 'wood' }, { ko: '대해수', hanja: '大海水', ohaeng: 'water' }
];

function sexagenaryIdx(ganIdx, jiIdx) {
    for (let i = 0; i < 60; i++) {
        if (i % 10 === ganIdx && i % 12 === jiIdx) return i;
    }
    return 0;
}

function naeumOf(ganIdx, jiIdx) {
    const idx = sexagenaryIdx(ganIdx, jiIdx);
    const pair = NAEUM_60[Math.floor(idx / 2)] || NAEUM_60[0];
    return { ...pair, index60: idx };
}

/* ══════════════════════════════════════════════════════════════
   ★ v12.1: 종격(從格) 경향 판정
   ─ 일간에 뿌리가 거의 없고(root <= 0.25) 한 세력이 원국의 절반 이상을 차지하면
     '부족한 쪽을 채우는 처방'이 아니라 '큰 세력을 따라가는 처방'으로 본다.
   ─ 세력은 천간 + 지지 본기 오행으로 세고, 지장간은 뿌리 판정에만 쓴다.
   ══════════════════════════════════════════════════════════════ */
function jonggyeokInfo(dayGan, pillars, hourKnown = true) {
    const active = pillars.slice(0, hourKnown ? 4 : 3);
    const total = active.length * 2;
    const my = dayGan.ohaeng;
    const myIdx = OHAENG_CYCLE.indexOf(my);
    const groupOf = oh => ['비겁', '식상', '재성', '관성', '인성'][(OHAENG_CYCLE.indexOf(oh) - myIdx + 5) % 5];
    const support = oh => oh === my || oh === OHAENG_CYCLE[(myIdx + 4) % 5];

    /* 뿌리 — 지지 본기 1.0, 지장간 0.25 */
    let root = 0;
    active.forEach(p => {
        if (support(p.ji.ohaeng)) root += 1;
        else if ((p.ji.hiddenGans || []).slice(0, -1).some(g => {
            const gg = GANS.find(x => x.name === g);
            return gg && support(gg.ohaeng);
        })) root += 0.25;
    });

    /* 세력 — 천간 + 지지 본기 오행 기준 */
    const gc = { '비겁': 0, '식상': 0, '재성': 0, '관성': 0, '인성': 0 };
    active.forEach(p => {
        gc[groupOf(p.gan.ohaeng)] += 1;
        gc[groupOf(p.ji.ohaeng)] += 1;
    });
    const order = Object.keys(gc).sort((a, b) => gc[b] - gc[a]);
    const domGroup = order[0], domCnt = gc[domGroup], secondCnt = gc[order[1]] || 0;

    if (root > 0.25) return null;
    if (domCnt < 4 || domCnt * 2 < total) return null;
    if (domCnt - secondCnt < 2) return null;
    if ((gc['비겁'] + gc['인성']) > 2) return null;
    if (domGroup === '비겁' || domGroup === '인성') return null;

    const yong = ohaengOfGroup(my, domGroup);
    const hee = ohaengOfGroup(my, '재성');           /* 세력을 이어 주는 오행(식상생재·재생관) */
    const gi = domGroup === '식상'
        ? [ohaengOfGroup(my, '인성')]
        : [ohaengOfGroup(my, '비겁'), ohaengOfGroup(my, '인성')];
    const JONG_NAME = { '식상': '종아격(從兒格)', '재성': '종재격(從財格)', '관성': '종살격(從殺格)' }[domGroup];
    return {
        type: domGroup,
        name: JONG_NAME,
        label: JONG_NAME + ' 구조',
        group: domGroup,
        yong, hee, gi,
        domCnt, secondCnt, total, root,
        text: `나를 나타내는 글자(일간) ${dayGan.hangul}(${dayGan.name})에 뿌리가 거의 없고, ${groupPlain(domGroup)} 세력이 사주 글자 ${total}자 가운데 ${domCnt}자를 차지해요. `
            + `이렇게 한쪽으로 쏠린 구조는 부족한 기운을 억지로 채우기보다 큰 세력을 따라가는 쪽(종격)이 편해요. `
            + `그래서 ${OHAENG_KOR[yong]} 기운을 도움 기운(용신)으로, ${OHAENG_KOR[hee]} 기운을 받쳐 주는 기운(희신)으로 봐요.`
    };
}

function evaluateStrengthAndYongshin(dayGan, pillars, hourKnown = true) {
    const myOhaeng = dayGan.ohaeng;
    const nourishOhaeng = OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(myOhaeng) + 4) % 5];

    const support = oh => oh === myOhaeng || oh === nourishOhaeng;
    const roots = p => {
        const hidden = p.ji.hiddenGans || [];
        const main = support(p.ji.ohaeng) ? 1 : 0;
        const minor = hidden.slice(0,-1).some(g => support(GANS.find(x => x.name === g).ohaeng));
        return main ? 1 : minor ? 0.25 : 0;
    };
    const active = pillars.slice(0, hourKnown ? 4 : 3);
    let supportive = 0, totalWeight = 0;
    active.forEach((p,i) => {
        const weight = i === 1 ? 40 : i === 2 ? 20 : 10;
        supportive += weight * roots(p);
        totalWeight += weight;
        if (i !== 2) {
            totalWeight += 10;
            if (support(p.gan.ohaeng)) supportive += 10;
        }
    });
    const score = Math.round(100 * supportive / totalWeight);

    const isStrong = score >= 50;
    const strengthText = isStrong ? '신강(身強) 사주' : '신약(身弱) 사주';
    /* ★ v12.1: 종격 경향이면 용신·희신·기신을 '세력을 따르는' 쪽으로 세운다. */
    const jong = jonggyeokInfo(dayGan, pillars, hourKnown);
    const yongshinOhaeng = jong ? jong.yong
        : (isStrong ? OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(myOhaeng) + 1) % 5] : nourishOhaeng);
    const heeshinOhaeng = jong ? jong.hee
        : (isStrong ? OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(myOhaeng) + 2) % 5] : myOhaeng);
    const gisinOhaeng = jong ? jong.gi.slice()
        : (isStrong
            ? [myOhaeng, OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(myOhaeng) + 4) % 5]]
            : [OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(myOhaeng) + 2) % 5], OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(myOhaeng) + 3) % 5]]);

    // 오행 부족(0회) 및 최다 오행 탐색 (동적 해설용)
    const cnt = countOhaeng(pillars, hourKnown);
    const surfaceMissing = OHAENG_CYCLE.filter(oh => (cnt[oh] || 0) === 0);
    const hiddenElements = new Set(active.flatMap(p => p.ji.hiddenGans.map(g => GANS.find(x => x.name === g).ohaeng)));
    const missing = surfaceMissing.filter(oh => !hiddenElements.has(oh));
    const maxOhaeng = OHAENG_CYCLE.reduce((a, b) => (cnt[a] || 0) >= (cnt[b] || 0) ? a : b, OHAENG_CYCLE[0]);

    let desc;
    if (isStrong) {
        desc = `일간 ${dayGan.name}의 기운이 사주 전체에서 충분히 지지되어 ${strengthText}로 판정됩니다. 힘이 넘치므로 이를 적절히 다스리는 ${OHAENG_NAMES[yongshinOhaeng]}가 핵심 처방이며, ${OHAENG_NAMES[heeshinOhaeng]}가 이를 돕습니다.`;
        if (missing.length > 0) desc += ` 다만 ${missing.map(oh => OHAENG_KOR[oh]).join('·')} 기운이 비어 있어, 강한 ${OHAENG_KOR[maxOhaeng]} 기운을 조절해줄 다이어트가 필요합니다.`;
    } else {
        desc = `일간 ${dayGan.name}의 기운이 사주 내에서 지지가 부족하여 ${strengthText}로 판정됩니다. 힘을 보태주는 ${OHAENG_NAMES[yongshinOhaeng]}가 최우선 처방이며, ${OHAENG_NAMES[heeshinOhaeng]}가 든든한 버팀목이 됩니다.`;
        if (missing.length > 0) desc += ` 특히 ${missing.map(oh => OHAENG_KOR[oh]).join('·')} 기운이 전혀 없어, 이를 보충하는 환경과 습관이 큰 변화를 가져옵니다.`;
    }
    if (jong) desc = jong.text;

    return { score, isStrong, strengthText, yongshinOhaeng, heeshinOhaeng, gisinOhaeng, jonggyeok: jong, jong: !!jong, yongshin: OHAENG_NAMES[yongshinOhaeng], heeshin: OHAENG_NAMES[heeshinOhaeng], desc, missingOhaeng: missing, surfaceMissingOhaeng: surfaceMissing, dominantOhaeng: maxOhaeng };
}

/* ═══════════════════════════════════════════
   통합 메인 계산 함수 (음양력 완전 보정)
   ═══════════════════════════════════════════ */

function calculateSaju(inputYear, inputMonth, inputDay, hour, gender, calType = 'solar', isIntercalation = false, jasiRule = 'jojasi', options = {}) {
    if (![inputYear,inputMonth,inputDay].every(Number.isInteger) || inputMonth < 1 || inputMonth > 12 || inputDay < 1 ||
        (calType === 'lunar' ? inputDay > 30 : new Date(inputYear,inputMonth-1,inputDay).getMonth() !== inputMonth-1))
        throw new RangeError('유효하지 않은 생년월일입니다.');
    let solarYear = inputYear;
    let solarMonth = inputMonth;
    let solarDay = inputDay;

    let lunarDateInfo = null;

    if (calType === 'lunar') {
        // 음력 -> 양력 변환 (★ v5.1: 윤달(윤월) isIntercalation 지원)
        if (typeof KoreanLunarCalendar === 'undefined') {
            console.warn('KoreanLunarCalendar 라이브러리를 불러오지 못했습니다. 음력→양력 변환이 불가능합니다.');
        }
        const converted = lunarToSolar(inputYear, inputMonth, inputDay, !!isIntercalation);
        if (!converted) throw new RangeError('음력 날짜 또는 윤달을 확인하세요.');
        if (converted) {
            solarYear = converted.year;
            solarMonth = converted.month;
            solarDay = converted.day;
        }
        lunarDateInfo = { year: inputYear, month: inputMonth, day: inputDay, intercalation: !!isIntercalation };
    } else {
        // 양력 -> 음력 계산
        lunarDateInfo = solarToLunar(inputYear, inputMonth, inputDay);
    }

    // ★ v5.2: 자시 처리
    //   - hour=23 (23:00~23:59, 야자시) → 다음날 일주·시주·대운 기준
    //   - hour=0  (00:00~00:59, 정자시) → 당일 일주 기준
    //   - 앱 UI의 '자시' 버튼(0)을 야자시(23)로 해석할지 여부는 UI 계층(script.js)에서 결정
    // ★ v5.7: 분수 시각(분 단위 보정) 지원 — parseInt → parseFloat
    let hourVal = (hour === '' || hour === undefined || hour === null) ? null : parseFloat(hour);
    if (hourVal !== null && (!Number.isFinite(hourVal) || hourVal < 0 || hourVal >= 24)) throw new RangeError('출생시각을 확인하세요.');
    const hourKnown = hourVal !== null;

    // ★ v7.6: 입력 벽시계 → 표준시(서머타임·역사 표준시) → 진태양시(경도·균시차)를 분리한다.
    const timeInfo = resolveBirthTime(solarYear, solarMonth, solarDay, hourKnown ? hourVal : null, options);
    const stdDate = timeInfo.stdDate;
    // ★ v11.1: 자시 규칙 3종 — 기본은 조자시
    //   jojasi  : 23:00부터 다음날 일주·시주 (조자시) — 기본값
    //   yajasi  : 23:00~24:00은 그날 일주 유지, 시주만 다음날 일간의 자시 (일주 당일)
    //   midnight: 00:00에 일주가 바뀌고, 23:00~24:00 시주는 그날 일간 기준 (자정분일)
    const jasiKind = (jasiRule === 'midnight' || jasiRule === 'yajasi') ? jasiRule : 'jojasi';
    const isLateJaSi = hourKnown && timeInfo.isYajasi;
    const isYajasi = jasiKind === 'yajasi' && isLateJaSi;
    const isJoJasi = jasiKind === 'jojasi' && isLateJaSi;
    const dayDate = hourKnown ? new Date(timeInfo.solarDate.getTime()) : new Date(solarYear, solarMonth - 1, solarDay, 12);
    if (isJoJasi) dayDate.setDate(dayDate.getDate() + 1);
    const dY = dayDate.getFullYear(), dM = dayDate.getMonth() + 1, dD = dayDate.getDate();

    // 연·월주는 실제 표준시 순간(분 보존)으로 판정한다. 서머타임은 표준시로 환산된 stdDate를 쓴다.
    const stdHour = stdDate.getHours() + stdDate.getMinutes() / 60;
    const yearPillar = calcYearPillar(stdDate.getFullYear(), stdDate.getMonth() + 1, stdDate.getDate(), stdHour);
    const monthPillar = calcMonthPillar(stdDate.getFullYear(), stdDate.getMonth() + 1, stdDate.getDate(), yearPillar.ganIdx, stdHour);
    const dayPillar = calcDayPillar(dY, dM, dD);
    // ★ v11.0 야자시: 일주는 당일 그대로, 시주만 다음날 일간의 자시 천간으로 계산한다.
    const hourBaseGanIdx = isYajasi ? (dayPillar.ganIdx + 1) % 10 : dayPillar.ganIdx;
    const hourPillar = calcHourPillar(hourKnown ? timeInfo.solarClockMin : null, hourBaseGanIdx);

    const pillars = [yearPillar, monthPillar, dayPillar, hourPillar];
    const ohaengCount = countOhaeng(pillars, hourKnown);
    const sipseongs = pillars.map((p,i) => i===3&&!hourKnown?'미상':calcSipseong(dayPillar.ganIdx, p.ganIdx));
    // ★ v11.2: 지지 십성 — 각 지지의 본기(정기) 천간을 일간과 대조한다.
    //   예) 癸 일간 · 戌(戊)→정관, 丑(己)→편관, 亥(壬)→겁재, 午(丁)→편재
    const jiSipseongs = pillars.map((p,i) => i===3&&!hourKnown?'미상':calcSipseong(dayPillar.ganIdx, JI_BONGI[p.jiIdx]));
    pillars.forEach((p,i) => { p.jiSipseong = jiSipseongs[i]; });

    // ★ v7.6: 대운 기산은 야자시로 옮긴 날짜가 아니라 실제 출생 순간(stdDate)을 쓴다.
    // ★ v11.1: 날짜 수 계산은 보정된 출생일(solarDate)의 Y-M-D를 쓴다.
    const daewoon = calcDaewoon(solarYear, solarMonth, solarDay, hour, gender, yearPillar.ganIdx, monthPillar, dayPillar.ganIdx, timeInfo.stdDate, yearPillar.jiIdx, timeInfo.solarDate);

    const wunseongs = pillars.map(p => calc12Wunseong(dayPillar.ganIdx, p.jiIdx));
    const wunseongsGeo = pillars.map(p => calc12Wunseong(p.ganIdx, p.jiIdx));
    const naeums = pillars.map(p => naeumOf(p.ganIdx, p.jiIdx));
    const sinsals = pillars.map(p => calc12Sinsal(yearPillar.jiIdx, p.jiIdx));
    const yongshinData = evaluateStrengthAndYongshin(dayPillar.gan, pillars, hourKnown);

    // ★ v6.7: 대운 설명을 명식(용신·기신·원국 관계) 기준으로 다시 계산 — 생일이 다르면 문장도 달라진다
    const dwCtx = { pillars, dayGan: dayPillar.gan, dayGanIdx: dayPillar.ganIdx, yongshinData, hourKnown: hourVal !== null, daewoonList: daewoon.daewoons };
    daewoon.daewoons.forEach(d => { d.desc = generateDaewoonDescV2(d, dwCtx); });

    // ★ v5.2: 격국 / 12신살 전체 / 형충파해 / 육친관계
    const gyeokguk = calcGyeokguk(dayPillar.ganIdx, monthPillar);
    const gyeokgukDesc = GYEOKGUK_DESC[gyeokguk] || '';
    const knownPillars = pillars.slice(0,hourKnown?4:3);
    const exposedStems = new Set(knownPillars.filter((_,i)=>i!==2).map(p=>p.gan.name));
    const gyeokgukEvidence = monthPillar.ji.hiddenGans.map((gan,i,arr)=>({
        gan, role:i===arr.length-1?'본기':i===0?'여기':'중기',
        exposed:exposedStems.has(gan), sipseong:calcSipseong(dayPillar.ganIdx,GANS.findIndex(g=>g.name===gan))
    }));
    const allSinsal = calcAllSinsal(yearPillar.jiIdx);
    const hyeongchungDetails = analyzeHyeongChungPaHae(pillars, hourKnown);
    /* ★ v12.9: 일주(본인·배우자궁)의 십성은 일간 자신이 아니라 '일지 본기'의 십성이다.
       v12.8까지는 sipseongs[2](= 일간, 늘 비견)를 넣어, 본문이 '일지 성향은 편재'라고 한 명식에서
       심화·육친 카드만 '비견'이라고 적어 서로 어긋났다. */
    const yukchinDetails = pillars.map((p, i) => ({
        pillar: i,
        sipseong: i === 2 ? calcSipseong(dayPillar.ganIdx, JI_BONGI[p.jiIdx]) : sipseongs[i],
        sipseongGan: sipseongs[i],
        yukchin: ['조상궁', '부모·형제궁', '본인·배우자궁', '자녀궁'][i],
        desc: i === 2 ? '일간은 본인이고 일지는 배우자궁입니다. 일지 본기 십성은 ' + calcSipseong(dayPillar.ganIdx, JI_BONGI[p.jiIdx]) + '입니다.' :
            '이 궁위의 천간에는 ' + sipseongs[i] + '의 기운이 나타납니다.' +
            (i === 3 ? ' 자녀성은 전통적으로 ' + (gender === 'female' ? '식상' : '관성') + '을 함께 살핍니다.' : '')
    })).filter(d => hourKnown || d.pillar !== 3);

    // ★ v5.0: 12운성/12신살 의미 텍스트 동적 조합 (렌더링용)
    const wunseongDetails = pillars.map((p, i) => ({
        pillar: i, name: wunseongs[i], meaning: WUNSEONG_MEANING[wunseongs[i]] || ''
    }));
    const sinsalDetails = pillars.map((p, i) => ({
        pillar: i, name: sinsals[i], meaning: SINSAL_MEANING[sinsals[i]] || ''
    }));

    return {
        yearPillar, monthPillar, dayPillar, hourPillar,
        birthYear: solarYear, gender,
        pillars, ohaengCount, sipseongs, jiSipseongs,
        dayGan: dayPillar.gan, dayGanIdx: dayPillar.ganIdx,
        dayJi: dayPillar.ji,
        daewoon,
        wunseongs,
        wunseongsGeo,
        naeums,
        sinsals,
        wunseongDetails,
        sinsalDetails,
        gyeokguk,
        gyeokgukDesc,
        gyeokgukEvidence,
        allSinsal,
        hyeongchungDetails,
        yukchinDetails,
        isYajasi,
        isJoJasi,
        jasiRule: jasiKind,
        yongshinData,
        hourKnown,
        timeUncertainty: !hourKnown && (getMonthJiIdx(solarYear,solarMonth,solarDay,0) !== getMonthJiIdx(solarYear,solarMonth,solarDay,23+59/60)),
        timeMeta: timeInfo.meta,
        solarDate: { year: solarYear, month: solarMonth, day: solarDay },
        lunarDate: lunarDateInfo
    };
}

/* ═══════════════════════════════════════════
   ★ v5.0: JSON 응답 규격 빌더 (기존 구조 100% 호환 + 풀이 데이터 포함)
   입력값이 달라지면 아래 JSON의 모든 해설 필드가 동적으로 달라짐
   ═══════════════════════════════════════════ */

function buildFortuneJSON(result, inputMeta) {
    const hourKnown = result.hourKnown !== false;
    const pillars8 = result.pillars.map((p, i) => (i === 3 && !hourKnown) ? '—' : `${p.gan.name}${p.ji.hangul}`);
    const pillarNames = ['year', 'month', 'day', 'hour'];
    const pillarsDetail = {};
    result.pillars.forEach((p, i) => {
        if (i === 3 && !hourKnown) return;
        pillarsDetail[pillarNames[i]] = {
            gan: p.gan.name,
            ganHangul: p.gan.hangul,
            ji: p.ji.name,
            jiHangul: p.ji.hangul,
            zodiac: p.ji.zodiac,
            ohaeng: { gan: p.gan.ohaeng, ji: p.ji.ohaeng }
        };
    });

    const ohaengPercent = {};
    OHAENG_CYCLE.forEach(oh => {
        ohaengPercent[oh] = Math.round(((result.ohaengCount[oh] || 0) / (result.hourKnown === false ? 6 : 8)) * 100);
    });

    const yearPillar = result.yearPillar;
    const wunseongByPillar = {};
    const sinsalByPillar = {};
    result.wunseongDetails.forEach(w => { if (w.pillar === 3 && !hourKnown) return; wunseongByPillar[pillarNames[w.pillar]] = { name: w.name, meaning: w.meaning }; });
    result.sinsalDetails.forEach(s => { if (s.pillar === 3 && !hourKnown) return; sinsalByPillar[pillarNames[s.pillar]] = { name: s.name, meaning: s.meaning }; });

    const yearlyFortunes = generateAllFortunes(
        result.pillars, result.dayGanIdx, result.dayPillar.jiIdx,
        result.solarDate.year, getMyeongriYear(), 15, hourKnown, result.daewoon.daewoons
    );

    return {
        meta: { generator: 'lee-saju-engine', version: 'v5.2', generatedAt: new Date().toISOString() },
        input: inputMeta || {},
        saju: {
            pillars8,
            pillarsDetail,
            yearPillar: { gan: yearPillar.gan.name, ji: yearPillar.ji.name, ganji: `${yearPillar.gan.name}${yearPillar.ji.hangul}` },
            dayGan: { name: result.dayGan.name, hangul: result.dayGan.hangul, ohaeng: result.dayGan.ohaeng },
            solarDate: result.solarDate,
            lunarDate: result.lunarDate,
            isYajasi: result.isYajasi || false,
            isJoJasi: result.isJoJasi || false,
            jasiRule: result.jasiRule || 'jojasi'
        },
        ohaeng: {
            count: result.ohaengCount,
            percent: ohaengPercent,
            dominant: result.yongshinData.dominantOhaeng,
            missing: result.yongshinData.missingOhaeng
        },
        sipseong: {
            byPillar: ['년간', '월간', '일간(본인)', '시간'].slice(0, hourKnown ? 4 : 3).map((label, i) => ({ label, name: result.sipseongs[i] })),
            main: pickPrimarySipseong(result)
        },
        gyeokguk: {
            name: result.gyeokguk,
            desc: GYEOKGUK_DESC[result.gyeokguk] || '',
            monthJi: result.monthPillar.ji.name
        },
        hyeongchung: {
            details: result.hyeongchungDetails || []
        },
        yukchin: {
            details: (result.yukchinDetails || []).filter(d => hourKnown || d.pillar !== 3)
        },
        allSinsal: result.allSinsal || [],
        yongshin: {
            strengthText: result.yongshinData.strengthText,
            score: result.yongshinData.score,
            isStrong: result.yongshinData.isStrong,
            yongshin: result.yongshinData.yongshin,
            heeshin: result.yongshinData.heeshin,
            desc: result.yongshinData.desc
        },
        daewoon: {
            startAge: result.daewoon.startAge,
            diffMinutes: result.daewoon.diffMinutes,
            diffDays: Math.round(result.daewoon.diffDays * 1000) / 1000,
            quotient: result.daewoon.quotient,
            remainderDays: Math.round(result.daewoon.remainderDays * 1000) / 1000,
            direction: result.daewoon.direction,
            daewoons: result.daewoon.daewoons.map(d => ({
                index: d.index, ganji: d.ganji, ganjiKor: d.ganjiKor,
                startAge: d.startAge, endAge: d.endAge,
                startYear: d.startYear, endYear: d.endYear,
                title: d.title, desc: d.desc, isCurrent: d.isCurrent,
                sipseong: d.sipseong, wunseong: d.wunseong, sinsal: d.sinsal, naeum: d.naeum,
                years: d.years.map(y => ({ year: y.year, age: y.age, ganji: y.ganji, ganjiKor: y.ganjiKor, sipseong: y.sipseong, wunseong: y.wunseong, sinsal: y.sinsal, naeum: y.naeum }))
            }))
        },
        wunseong: wunseongByPillar,
        wunseongGeo: pillarNames.reduce((a, name, i) => { if (i === 3 && !hourKnown) return a; a[name] = result.wunseongsGeo[i]; return a; }, {}),
        naeum: pillarNames.reduce((a, name, i) => { if (i === 3 && !hourKnown) return a; a[name] = result.naeums[i]; return a; }, {}),
        sinsal: sinsalByPillar,
        character: {
            html: buildCharacterProfile(result).html
        },
        yearlyFortunes: yearlyFortunes.map(f => ({
            year: f.year, age: f.age, ganji: f.ganji, ganjiKor: f.ganjiKor,
            sipseong: f.sipseong, tone: f.tone, wunseong: f.wunseong, sinsal: f.sinsal, naeum: f.naeum,
            total: f.total, wealth: f.wealth, love: f.love,
            health: f.health, career: f.career, academic: f.academic, money: f.money,
            luck: f.luck, advice: f.advice, elementNote: f.elementNote, jiRelations: f.jiRelations
        }))
    };
}

/* ═══════════════════════════════════════════
   ★ v5.5: 자동 만세력 (동경 127.5° −30분 · 정밀 절기 · 조자시 기준)
   - calculateSaju와 동일 파이프라인 사용: 동경 135° 표준시(KST) ·
     정밀 절기 입절(황경 315° 입춘 연주 판정) · 야자시분일/자정분일 · 12월절 대운 기산
   - 만세력 표 구성: 천간(+십성) / 지지(+12운성) / 지장간(+십성) / 12신살 + 대운수
   ═══════════════════════════════════════════ */

/* ★ v5.5.1: 만세력 오행 색칩 헬퍼 — 목(초록)/화(빨강)/토(노랑)/금(흰색)/수(검정) */
function manseChar(hanja, ohaengKey, isSmall) {
    const sizeCls = isSmall ? 'manse-char-sm' : '';
    return `<span class="manse-char mo-${ohaengKey} ${sizeCls}">${hanja}</span>`;
}

function buildManseHTML(result, options = {}) {
    const hourKnown = options.hourKnown !== false;
    const P = result.pillars;
    const dayGanIdx = result.dayGanIdx;

    /* ★ v5.5.1: 전통 만세력 방향 — 오른쪽(끝 열)부터 년주 → 월주 → 일주 → 시주 (즉, 왼쪽에서 시주→년주) */
    const colPillars = [P[3], P[2], P[1], P[0]];              // 시, 일, 월, 년 순서로 왼쪽→오른쪽
    const colLabels = ['시주', '일주', '월주', '년주'];       // 표기 순서 (일주 강조는 왼쪽에서 2번째 열)

    /* ★ v12.9: 이름표를 표 왼쪽 좁은 칸(44~50px)에 nowrap으로 넣던 방식을 버린다.
       v12.7에서 일상어로 길어진 이름표('천간(겉으로 드러나는 글자)' 등)가 44px 칸을 넘쳐
       첫 열(시주)의 한자 칩·십성 글자 위로 겹쳐 보이던 원인을 없앤다.
       이제 행마다 표 폭 전체를 쓰는 이름표 줄(.manse-rowhead)을 두고, 그 아래에 4주 칸을
       정확히 4등분해 놓는다 — 어떤 폰트 크기·화면 폭에서도 이름표와 글자가 겹치지 않는다. */
    const rowHead = (name, sub) =>
        `<tr class="manse-rowhead"><th class="manse-rl" colspan="4" scope="colgroup">${name}<span class="manse-rl-sub">${sub}</span></th></tr>`;

    let html = '<table class="manse-table"><thead><tr>';
    colLabels.forEach((lb, i) => {
        html += `<th class="manse-hc ${i === 1 ? 'manse-day' : ''}" scope="col">${lb}</th>`;
    });
    html += '</tr></thead><tbody>';

    const cell = (i, inner) => `
        <td class="manse-c ${i === 1 ? 'manse-day' : ''}">${
            (i === 0 && !hourKnown) ? '<span class="manse-none">—</span>' : inner
        }</td>`;

    // 1. 천간 (한자 + 오행 색칩, 십성 표기)
    html += rowHead('천간', '겉으로 드러나는 글자');
    colPillars.forEach((p, i) => {
        html += cell(i, `<span class="manse-pack">${manseChar(p.gan.name, p.gan.ohaeng)}<span class="manse-sub">${calcSipseong(dayGanIdx, p.ganIdx)}</span></span>`);
    });
    html += '</tr>';

    // 2. 지지 (한자 + 오행 색칩 → 지지 십성 → 12운성 봉법·거법) — colPillars[i]는 원본 P[3-i] (시,일,월,년)
    //   ★ v11.2: 천간 아래 십성이 있듯 지지 바로 아래에도 지지 본기 십성을 둔다.
    html += rowHead('지지', '속에 깔린 글자');
    colPillars.forEach((p, i) => {
        const jiSip = (result.jiSipseongs && result.jiSipseongs[3 - i]) || calcSipseong(dayGanIdx, JI_BONGI[p.jiIdx]);
        //   ★ v11.5: 12운성은 '봉 ○○' / '거 ○○' 두 줄(.wun-line)로 각각 한 줄 — '거관대'·'거제왕'이 '거'/'관대'로 갈라지지 않는다.
        const bongWun = result.wunseongs[3 - i] || '—';
        const geoWun = result.wunseongsGeo[3 - i] || '—';
        html += cell(i, `<span class="manse-pack">${manseChar(p.ji.name, p.ji.ohaeng)}<span class="manse-sub manse-jisip">${jiSip}</span><span class="manse-sub manse-wunseong"><span class="wun-line">봉 ${bongWun}</span><span class="wun-line">거 ${geoWun}</span></span></span>`);
    });
    html += '</tr>';

    // 2-1. 납음오행
    html += rowHead('납음', '옛 소리로 보는 오행');
    colPillars.forEach((p, i) => {
        const nm = result.naeums[3 - i];
        html += cell(i, `<span class="manse-sub">${nm.ko}<br><em>${nm.hanja}</em></span>`);
    });
    html += '</tr>';

    // 3. 지장간 (한자 + 오행 색칩, 십성 표기)
    html += rowHead('지장간', '속에 숨은 글자');
    colPillars.forEach((p, i) => {
        if (i === 0 && !hourKnown) { html += cell(i, ''); return; }
        const hgs = p.ji.hiddenGans.map(g => {
            const gi = GANS.findIndex(x => x.name === g);
            return `<span class="manse-hidden">${manseChar(g, GANS[gi].ohaeng, true)}<em>${calcSipseong(dayGanIdx, gi)}</em></span>`;
        }).join('');
        html += cell(i, '<span class="jijanggan-col">' + hgs + '</span>');  // ★ v11.4: 지장간은 한 칸 안에서 세로로 쌓는다(가로 겹침 없음)
    });
    html += '</tr>';

    // 4. 12신살 (colPillars[i] = 원본 P[3-i])
    html += rowHead('12신살', '기질이 드러나는 살');
    colPillars.forEach((p, i) => {
        html += cell(i, `<span class="manse-sub manse-sinsal">${result.sinsals[3 - i]}</span>`);
    });
    html += '</tr>';
    html += '</tbody></table>';

    // 대운수 / 시각 규칙 요약 (표준 만세력 계산법 명시)
    const dw = result.daewoon;
    const cdw = dw.daewoons.find(d => d.isCurrent);
    // ★ 패치 1순위: isForward(불리언)를 1차 근거로 쓴다. '역행(逆行)'에서 괄호만 지우면 '역행逆行'이 되어 dirKor === '역행' 비교가 항상 거짓이 되던 모순을 고친다.
    const dirKor = (dw.isForward === false || String(dw.direction || '').indexOf('역') >= 0) ? '역행' : '순행';
    const jasiKor = result.jasiRule === 'midnight' ? '자정분일'
        : (result.jasiRule === 'jojasi' ? '조자시분일(23시부터 다음날 일주·시주)' : '야자시분일(당일 일주·다음날 자시)');
    html += `
        <div class="manse-meta">
            <span class="manse-meta-item">📐 첫 10년 흐름이 시작되는 나이(대운수) ${typeof dw.startAgeLabel === 'string' ? dw.startAgeLabel : dw.startAge}세${typeof dw.diffDays === 'number' ? ` — 기산 ${Math.round(dw.diffDays * 100) / 100}일을 3으로 나눠 ${dw.startAgeExact.toFixed(2)}년 · 첫 10년 흐름은 ${dw.startAgeLabel}세${dw.daewoons[1] ? ` · 두 번째 10년 흐름은 ${dw.daewoons[1].startAge}세부터` : ''}` : ''} ${dirKor === '역행' ? '뒤로 세는 방식(역행)' : '앞으로 세는 방식(순행)'}${cdw ? ` · 지금은 ${cdw.ganjiKor} 10년 흐름(대운)(${typeof cdw.startAgeLabel === 'string' ? cdw.startAgeLabel : cdw.startAge}~${cdw.endAge}세)` : ''}</span>
            <span class="manse-meta-item">🕐 ${jasiKor} · 정밀 절기 입절</span>
            <span class="manse-meta-item">🌱 기운의 단계(12운성)는 나(일간) 기준으로 보는 봉법과 각 기둥의 겉(천간) 기준으로 보는 거법을 함께 적었어요 · 옛 소리로 보는 오행(납음)</span>
            ${result.timeMeta ? `<span class="manse-meta-item">🌞 ${result.timeMeta.method}${result.timeMeta.precise ? ` · 출생지 경도 보정 ${result.timeMeta.longitudeCorrection}분${result.timeMeta.equationOfTimeApplied ? ` · 해의 위치 보정(균시차) ${result.timeMeta.equationOfTime}분` : ' · 해의 위치 보정(균시차) 미적용'}` : ''} · ${result.timeMeta.dstApplied ? '서머타임 적용' : '표준시'}</span>` : ''}
        </div>`;

    return html;
}

/* ★ v5.5: 명리학자 핵심 풀이 (30년 경력 명리학자의 단정 문체)
   - 포괄 장문 대신 5줄 내외의 판단: 명식 → 용신 처방 → 현재 대운 → 올해 → 원국 주의
   - 모든 문장은 calculateSaju 산출값(검증 앵커 기준 엔진)에서 도출 */
/* ═══════════════════════════════════════════
   ★ v6.0 사주풀이 시스템 프롬프트 (직설·단정 전용)
   - 바넘 효과 / 덕담 / 양비론 금지
   - 반드시 5개 항목: 원국 → 재물 → 직업·사업 → 대인·애정 → 현재 대운·올해·내년
   ═══════════════════════════════════════════ */
/* ★ v7.6: AI·결정론 출력 공통 계약 — 아첨 금지 + 섹션 역할 분리 + 문장 재사용 금지 */
const READING_STYLE_CONTRACT = [
    '[최우선 계약 — 말투]',
    '1. 말투는 따뜻한 해요체입니다. 문장은 ~해요·~예요·~줘요·~좋아요로 맺고, ~습니다·~합니다·~하십시오·~하시기 바랍니다는 쓰지 않습니다.',
    '2. 생활 장면을 먼저 말하고, 명리 근거(일간·월지·십성·합충·오행 수치·대운 간지)는 그 뒤에 자연스럽게 붙입니다. 용어를 먼저 늘어놓지 않습니다.',
    '3. 바넘 효과·덕담·양비론을 쓰지 않습니다. "복이 많다", "훌륭한 기운", "긍정적으로 생각하면", "무엇이든 잘한다", "좋을 수도 있고 나쁠 수도", "~경향이 있어요" 같은 문장이 여기에 해당합니다.',
    '',
    '[섹션 역할]',
    '4. 섹션 역할을 섞지 않습니다.',
    '   - 원국·성격: 일간 물상, 일지 십성·운성, 겉과 속의 차이. 재물·연도 결론은 넣지 않습니다.',
    '   - 사회·격국: 월지 계절과 격국이 요구하는 일의 방식, 어울리는 분야.',
    '   - 대운: 10년 간지가 원국에 거는 장기 압력과 기회. 그 안의 세운 사건을 나열하지 않습니다.',
    '   - 세운: 그해 간지와 원국·대운의 합충형파해가 만드는 변동.',
    '   - 월운: 그달의 계약·지출·이동·관계 정도만.',
    '   - 건강: 오행 장부론으로 약한 장부와 그 생활 관리.',
    '5. 같은 문장·같은 비유·같은 결론을 두 섹션에 쓰지 않습니다. 출력 전에 비교해 중복을 지웁니다. 중복을 남기면 실패입니다.',
    '',
    '[근거와 균형]',
    '6. 판단에는 최소 두 개 이상의 계산값(일간·월지·십성·격국·용신·합충·12운성·대운·세운)을 붙입니다.',
    '7. 충·형·파·해·공망·겁재는 나쁜 일로 단정하지 않습니다. 먼저 변화·이동의 신호로 설명하고, 그다음에 실제로 대비할 행동을 붙입니다.',
    '8. 오행이 과한 곳은 몸에서 먼저 반응하는 장부(간·심장·위·폐·신장)와 생활 관리(수면·식사·운동·음식)로 구체적으로 씁니다.',
    '9. 재물 판정은 재성·비겁·식상·신강약을 하나의 결론으로 묶습니다. "재산으로 남는다"와 "돈이 샌다"를 조건 없이 함께 쓰지 않습니다.',
    '10. 같은 해를 "큰돈이 잡히는 해"와 "목돈이 깨지는 해"로 동시에 분류하지 않습니다. 겹치면 "들어오고 새는 해"로 한 번만 씁니다.',
    '11. 유머·비유는 한 사주에 한 번만 쓰고, 반드시 오행·십성·형충 근거 바로 뒤에 붙입니다. 수술·관재·사망·파산 같은 흉은 희화화하지 않습니다.',
    '12. 공망(旬空)은 그 자리의 인연·재산이 채워도 오래 남지 않는 조건으로만 쓰고, 신살만으로 길흉을 단정하지 않습니다.',
    '13. 입력에 없는 간지·연도·사건을 만들지 않습니다. 연도 예측에는 서기 연도를 붙입니다.'
].join('\n');

const SAJU_READING_SYSTEM_PROMPT = [
    READING_STYLE_CONTRACT,
    '',
    '너는 30년 경력의 명리 상담가다. 아래 규칙을 예외 없이 지킨다.',
    '',
    '[금지]',
    '1. 바넘 효과: "노력하면 잘 돼요", "성격이 온화하지만 고집이 있어요", "주변에 사람이 많아요", "건강에 유의하세요", "좋은 인연을 만나요" 같은 누구에게나 맞는 문장.',
    '2. 덕담·위로·격려로 문단을 채우는 것.',
    '3. 양비론: "좋을 수도 있고 나쁠 수도 있어요", "~할 수 있어요", "~기대할 수 있어요", "~경향이 있어요".',
    '4. 간지·십성 근거 없는 일반론.',
    '',
    '[문체]',
    '1. 모든 문장은 생활 장면을 먼저 말하고 근거를 붙이는 따뜻한 해요체로 끝낸다. (~해요 / ~예요 / ~줘요 / ~좋아요)',
    '2. 한쪽으로 결론을 내리고 "A이니까 B해요"의 인과로 쓴다.',
    '3. 모든 예측에 서기 연도와 간지를 붙인다. 연도 없는 예측은 쓰지 않는다.',
    '4. 충·형·공망·겁재는 변화의 신호로 먼저 설명하고, 대비할 행동을 붙인다.',
    '',
    '[출력 — 정확히 8개 항목, 이 순서]',
    '(1) 원국: 핵심 성향 1문장 + 가장 조심할 약점(기신·흉신·형충) + 강점(용신·희신).',
    '(2) 성격·기질: 일주(60갑자) 기질, 겉으로 보이는 십성과 지지에 깔린 십성, 생극 패턴.',
    '(3) 재물운: 버는 방식, 새는 구조인지, 큰돈이 들어오는 해와 깨지는 해(서기 명시).',
    '(4) 직업·사업운: 조직형인지 독립·사업형인지, 이직·퇴사·창업에 맞는 해(서기 명시).',
    '(5) 대인·애정운: 배우자 자리의 결, 갈등이 커지는 대운과 세운(서기 명시).',
    '(6) 향후 3년: 올해·내년·내후년 세운 십성과 지지 충합으로 실제 달라지는 일.',
    '(7) 대운 총운: 현재 대운의 남은 기간과 다음 대운을 하나로 합쳐 10년의 결을 한 번에.',
    '(8) 길흉·말년: 길신·흉살·공망과 용신의 방위·색·숫자, 시주와 대운으로 본 노후의 건강·자산·관계.',
    '',
    '[데이터 규칙]',
    '- 나이는 한국 나이(출생연도=1세). 세운 간지는 입춘 절입 시각 이후 기준.',
    '- 주어진 계산값 밖의 간지·연도를 만들어내지 않는다. 항목당 3~4문장, 전체 2,000자 이내.'
].join('\n');

const SIPSEONG_GROUP = {
    '비견': '비겁', '겁재': '비겁', '식신': '식상', '상관': '식상',
    '편재': '재성', '정재': '재성', '편관': '관성', '정관': '관성',
    '편인': '인성', '정인': '인성'
};

function ohaengOfGroup(dayOhaeng, group) {
    const shift = { '비겁': 0, '식상': 1, '재성': 2, '관성': 3, '인성': 4 }[group];
    return OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(dayOhaeng) + (shift || 0)) % 5];
}

function charsOfGroup(pillars, target) {
    return pillars.filter(p => p.gan.ohaeng === target || p.ji.ohaeng === target)
        .map(p => `${p.gan.name}${p.ji.name}`).join('·');
}

function getGisinOhaeng(dayGan, isStrong, yd) {
    /* ★ v12.1: 계산된 용신 데이터가 있으면 그 기신을 그대로 쓴다(종격 포함 — 모든 화면이 같은 답을 쓰도록). */
    if (yd && Array.isArray(yd.gisinOhaeng) && yd.gisinOhaeng.length) return yd.gisinOhaeng.slice();
    return isStrong
        ? [dayGan.ohaeng, ohaengOfGroup(dayGan.ohaeng, '인성')]
        : [ohaengOfGroup(dayGan.ohaeng, '재성'), ohaengOfGroup(dayGan.ohaeng, '관성')];
}

/* ★ v7.6: 프롬프트 페이로드에 지장간·조후·합충·대운·세운 관계를 빠짐없이 넣는다. */
function buildPromptStructure(result, nowYear) {
    const P = result.pillars;
    const hourKnown = result.hourKnown !== false;
    const johu = getJohu(result);
    const season = SEASON_INFO[CHAR_SEASON[P[1].jiIdx]] || SEASON_INFO.spring;
    const dws = result.daewoon.daewoons;
    const cdw = currentDaewoonForYear(dws, nowYear);
    const ndw = cdw ? dws[cdw.index] || null : dws.find(d => d.startYear > nowYear) || null;
    const scan = generateAllFortunes(P, result.dayGanIdx, P[2].jiIdx, result.solarDate.year, nowYear, 3, hourKnown, result.daewoon.daewoons);
    const dwObj = d => d ? {
        간지: d.ganjiKor, 십성: d.sipseong, 운성: d.wunseong, 신살: d.sinsal, 납음: d.naeum,
        기간: `${d.startYear}~${d.endYear}년 (${d.startAge}~${d.endAge}세)`,
        원국관계: d.desc
    } : null;
    return {
        시간보정: result.timeMeta || null,
        시간미상: !hourKnown,
        구조_지장간: P.slice(0, hourKnown ? 4 : 3).map((p, i) => ({
            기둥: ['년', '월', '일', '시'][i],
            지지: `${p.ji.name}(${p.ji.hangul})`,
            지장간: (p.ji.hiddenGans || []).map(g => {
                const gi = GANS.findIndex(x => x.name === g);
                return `${g}(${calcSipseong(result.dayGanIdx, gi)})`;
            })
        })),
        구조_월령조후: {
            월지: `${P[1].ji.name}(${P[1].ji.hangul})`, 계절: season.noun, 계절기운: season.ki,
            조후필요: johu.need, 조후판정: johu.text, 강약: result.yongshinData.strengthText,
            조후충족: johu.level
        },
        구조_합충: (result.hyeongchungDetails || []).map(d => `${d.a}·${d.b} ${HC_TYPE_KOR[d.type]}`),
        구조_대운: { 현재: dwObj(cdw), 다음: dwObj(ndw) },
        구조_세운: scan.map(f => ({
            연도: f.year, 간지: f.ganjiKor, 십성: f.sipseong,
            운성: f.wunseong, 신살: f.sinsal, 납음: f.naeum, 톤: f.tone,
            원국관계: f.jiRelations, 대운관계: yearDaewunRelation(f, cdw) || '직접 합충형파해 없음', 판정: f.total
        }))
    };
}

/* ★ v6.0: LLM 없이도 동일 규칙이 적용되도록, 계산된 명식·대운·세운을 프롬프트 페이로드로 고정 */
function buildSajuReadingPrompt(result, options = {}) {
    const P = result.pillars;
    const yd = result.yongshinData;
    const birthYear = result.solarDate.year;
    const nowYear = options.currentYear || getMyeongriYear();
    const names = ['년주', '월주', '일주', '시주'];
    const hourKnown = result.hourKnown !== false;
    const gisin = getGisinOhaeng(result.dayGan, yd.isStrong, yd).map(o => OHAENG_KOR[o]);

    const payload = {
        생년월일시: `${birthYear}-${String(result.solarDate.month).padStart(2, '0')}-${String(result.solarDate.day).padStart(2, '0')}`,
        성별: result.gender === 'female' ? '여' : '남',
        사주팔자: P.slice(0, hourKnown ? 4 : 3).map((p, i) => ({
            기둥: names[i],
            간지: `${p.gan.name}${p.ji.name}`,
            십성: result.sipseongs[i]
        })),
        오행: result.ohaengCount,
        격국: result.gyeokguk,
        ...buildPromptStructure(result, nowYear),
        신강신약: { 판정: yd.strengthText, 점수: yd.score, 용신: yd.yongshin, 희신: yd.heeshin, 기신: gisin.join('·') },
        형충파해: (result.hyeongchungDetails || []).map(d => `${d.a}·${d.b} ${d.type}`),
        일주: ILJU_PROFILE[`${P[2].gan.name}${P[2].ji.name}`] || null,
        신살: analyzeSinsal(result).all.filter(s => hourKnown || !s.where.some(w => w.startsWith('시'))).map(s => `${s.name}(${s.hanja}) ${s.where.join('·')}`),
        공망: gongmangOf(result).map(g => g.hangul).join('·'),
        대운: (result.daewoon.daewoons.filter(d => d.endYear >= nowYear).length
            ? result.daewoon.daewoons.filter(d => d.endYear >= nowYear)
            : [result.daewoon.daewoons[result.daewoon.daewoons.length - 1]]).map(d => ({
            대운: `${d.index}대운 ${d.ganjiKor}(${d.ganji}) · ${d.sipseong} · ${d.wunseong} · ${d.sinsal}`,
            기간: `${d.startYear}~${d.endYear}년 (한국나이 ${d.startAgeLabel !== undefined ? d.startAgeLabel : d.startAge}~${d.endAge}세)`,
            세운: d.years.map(y => `${y.year} ${y.ganjiKor}(${y.sipseong}·${y.wunseong}·${y.sinsal})`).join(', ')
        })),
        올해: nowYear,
        내년: nowYear + 1
    };

    return {
        system: SAJU_READING_SYSTEM_PROMPT,
        user: JSON.stringify(payload, null, 2),
        payload
    };
}

/* ★ v6.0: 명리학자 핵심 풀이 — 5개 항목 고정, 단정형, 연도 명시
   (시스템 프롬프트와 동일 규칙을 결정론적으로 구현한 엔진 출력) */
const HC_TYPE_KOR = { hap: '합', chung: '충', hyeong: '형', pa: '파', hae: '해', banhap: '반합' };
const HC_HANJA = { hap: '合', chung: '沖', hyeong: '刑', pa: '破', hae: '害', banhap: '半合' };
const HC_EFFECT = {
    'hap': '인연과 돈이 묶여 쉽게 끊지 못한다',
    'chung': '자리와 관계가 한 번에 뒤집힌다',
    'hyeong': '말과 행동이 사고를 만들고 관재로 번진다',
    'pa': '가까운 사이에서 돈과 신뢰가 깨진다',
    'hae': '은근한 손해와 배신이 반복된다',
    'banhap': '기운이 절반만 모여 조건이 맞을 때 판이 커진다'
};

/* 반합(半合): 생지+왕지 또는 왕지+고지만 인정한다. 생지+고지는 궁합(拱合)으로 따로 둔다. */
const BANHAP_GROUPS = [
    ['寅', '午'], ['午', '戌'], ['申', '子'], ['子', '辰'],
    ['亥', '卯'], ['卯', '未'], ['巳', '酉'], ['酉', '丑']
];
function checkBanhap(jiIdx1, jiIdx2) {
    const a = JIJIS[jiIdx1] && JIJIS[jiIdx1].name;
    const b = JIJIS[jiIdx2] && JIJIS[jiIdx2].name;
    if (!a || !b || a === b) return null;
    return BANHAP_GROUPS.some(pair => pair.includes(a) && pair.includes(b)) ? 'banhap' : null;
}

/* 세운 지지가 현재 대운 지지와 만드는 관계 — 원국 관계와 별도로 반드시 병기한다. */
function yearDaewunRelation(f, cdw) {
    if (!f || !cdw) return '';
    const type = checkJiJiRelation(f.jiIdx, cdw.jiIdx)
        || checkHyeongPaHae(f.jiIdx, cdw.jiIdx)
        || checkBanhap(f.jiIdx, cdw.jiIdx);
    if (!type) return '';
    return `세운 지지 ${JIJIS[f.jiIdx].name}(${JIJIS[f.jiIdx].hangul})는 현재 대운 ${cdw.ganjiKor} 지지와 ${HC_TYPE_KOR[type]}(${HC_HANJA[type]})${josaOf(HC_TYPE_KOR[type], '이')} 걸려 ${HC_EFFECT[type]}.`;
}

const OHAENG_HANJA = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
function ohaengLabel(o) { return `${OHAENG_KOR[o]}(${OHAENG_HANJA[o]})`; }

/* ★ v6.5: 앞말의 받침에 맞춰 조사를 고른다 (예: 토(土)→가, 신(申)→으로, 계(癸)→로) */
function josaOf(word, base) {
    const s = String(word == null ? '' : word);
    let ch = '';
    for (let i = s.length - 1; i >= 0; i--) {
        const code = s.charCodeAt(i);
        if (code >= 0xAC00 && code <= 0xD7A3) { ch = s[i]; break; }
    }
    if (!ch) return base;
    const jong = (ch.charCodeAt(0) - 0xAC00) % 28;
    switch (base) {
        case '이': return jong ? '이' : '가';
        case '은': return jong ? '은' : '는';
        case '을': return jong ? '을' : '를';
        case '과': return jong ? '과' : '와';
        case '으로': return (jong === 0 || jong === 8) ? '로' : '으로';
        default: return base;
    }
}

/* ★ v6.7: 명리학자 핵심 풀이 — 8개 항목(원국·재물·직업·애정·향후 3년·현재 대운·다음 대운·말년)
   - 이미 지난 연도·지난 대운은 서술하지 않는다. 현재와 미래만 다룬다.
   - 같은 생일이 아니면 같은 문장이 나오지 않도록 용신·기신·원국 관계·본기 십성을 조합한다.
   - 모든 문장은 calculateSaju 산출값에서만 도출한다. */
const DAY_GAN_DEEP = {
    '甲': {
        core: '곧게 뻗는 큰 나무다. 한번 정한 방향을 끝까지 밀어붙이고, 중간에 꺾는 법을 모른다.',
        strong: '기운이 넘쳐 남의 몫까지 떠안는다. 부탁을 거절하지 못해 내 일이 뒤로 밀리고, 끝까지 혼자 짊어지다 몸이 먼저 상한다.',
        weak: '뿌리가 얕아 첫발이 늦다. 머리로는 다 계산해놓고 결정을 미루는 사이에 자리가 남에게 넘어간다.',
        speech: '말이 직선이라 옳은 소리도 적을 만든다.',
        money: '돈을 사람과 명예에 쓴다. 지인 보증과 후배 지원에 먼저 손을 대고, 정작 내 통장은 비어 있다.',
        work: '남이 세운 판을 밀고 올라가는 자리에서 강하다.',
        love: '상대를 내 방식으로 이끌려 한다. 다투면 논리로 이기고 관계는 잃는다.',
        body: '간·담·눈·근육이 먼저 상합니다.',
        shadow: '고집이 신념으로 포장된다. 틀렸다는 말을 들으면 사람을 정리한다.'
    },
    '乙': {
        core: '벽을 타고 오르는 덩굴이다. 정면으로 부딪히지 않고 틈을 찾아 비집고 들어간다.',
        strong: '눈치와 끈기로 판을 오래 버틴다. 대신 사람에게 붙어 늘어지고, 혼자 서는 순간 힘이 빠진다.',
        weak: '주변 눈치를 보느라 속마음을 못 꺼낸다. 좋은 자리도 남이 먼저 가져가고 나는 뒤에서 삭힌다.',
        speech: '말을 부드럽게 돌리지만 핵심은 숨긴다.',
        money: '작은 돈을 오래 모은다. 큰돈 앞에서 겁을 먹고 기회를 놓치며, 빌려준 돈은 못 받는다.',
        work: '관계와 정보를 다루는 자리에서 강하다.',
        love: '상대에게 맞춰주다가 한 번에 폭발한다. 그때 관계가 끝난다.',
        body: '간·신경·손목·목이 먼저 상합니다.',
        shadow: '애매하게 남겨두는 습관이 사람을 지치게 한다. 결론을 미루고 상대에게 결정을 떠넘긴다.'
    },
    '丙': {
        core: '해다. 감정을 숨기지 못하고 밝은 쪽으로 사람을 끌어당긴다.',
        strong: '기세가 하늘을 찌른다. 시작과 선언은 화려한데 마무리가 없어 뒤처리를 남이 한다.',
        weak: '열정이 오래가지 않는다. 처음엔 크게 벌리고 중반에 지쳐 손을 놓는다.',
        speech: '말이 크고 빠르다. 재미는 있지만 약속을 가볍게 던진다.',
        money: '벌면 크게 쓰고 없으면 크게 당긴다. 카드와 외식이 수입을 앞지른다.',
        work: '사람 앞에 서는 일에서 강하다.',
        love: '사랑을 불꽃처럼 태운다. 식으면 냉정하게 정리하고 미련이 없다.',
        body: '심장·혈압·눈이 먼저 상합니다.',
        shadow: '자존심이 강해 사과를 못 한다. 잘못을 인정하는 순간 사람을 잃는다고 믿는다.'
    },
    '丁': {
        core: '촛불이다. 밝기는 좁지만 그 좁은 곳을 정확히 비춘다.',
        strong: '집중력이 무섭다. 한 가지에 파고들어 끝을 보지만, 그 사이 다른 사람은 내 판단에서 빠진다.',
        weak: '속으로 삭이고 참다가 한 번에 끊는다. 그 전까지는 아무도 모른다.',
        speech: '말수가 적고 목소리가 낮다. 결정적인 한마디로 사람을 베고 나서 후회한다.',
        money: '돈보다 안정과 체면을 택한다. 싼 것을 오래 쓰고, 결정적인 순간에만 큰돈을 쓴다.',
        work: '정밀함과 손기술이 필요한 일에서 강하다.',
        love: '좋아하면 오래 본다. 그러나 배신을 확인하면 그날로 정리하고 다시 보지 않는다.',
        body: '심장·신경·수면이 먼저 상합니다.',
        shadow: '의심이 깊어 확인하지 않고 결론을 낸다. 혼자 시나리오를 쓰고 상대를 재단한다.'
    },
    '戊': {
        core: '산이다. 쉽게 움직이지 않고 한번 자리를 잡으면 사람이 기댄다.',
        strong: '버티는 힘이 세다. 대신 변화를 거부해 기회가 와도 받아들이지 못한다.',
        weak: '무게만 있고 추진이 없다. 결정을 미루고 주변에 떠넘기다 판이 식는다.',
        speech: '말이 느리고 무게 있다. 약속은 지키지만 칭찬은 안 한다.',
        money: '돈을 땅과 안정에 묶는다. 현금을 묻어두고 물가와 세금에 갉아먹힌다.',
        work: '조직과 사람을 관리하는 자리에서 강하다.',
        love: '표현이 없어 상대가 사랑을 확인하지 못한다. 있다는 사실만으로 충분하다고 믿는다.',
        body: '위장·비장·허리가 약합니다. 앉아 있는 시간이 길어 허리와 소화가 같이 망가집니다.',
        shadow: '고집을 신용으로 착각한다. 틀린 결정도 끝까지 밀어붙여 판을 통째로 잃는다.'
    },
    '己': {
        core: '밭흙이다. 실속을 계산하고 사람과 돈을 골라 담는다.',
        strong: '현실 감각이 날카롭다. 대신 셈이 지나쳐 인색하다는 소리를 듣고 사람이 떠난다.',
        weak: '속내를 감추고 눈치를 본다. 좋은 기회도 계산하다가 남에게 넘긴다.',
        speech: '말은 고운데 속은 계산되어 있다. 부탁을 받으면 못 한다고 하면서 조건을 붙인다.',
        money: '돈이 새지 않게 막는 데 강하다. 작은 이익을 오래 쌓지만 큰 투자 앞에서 겁이 난다.',
        work: '세밀한 관리와 거래에서 강하다.',
        love: '상대의 조건을 먼저 본다. 사랑보다 생활이 맞는지를 따진다.',
        body: '비장·위·피부가 약합니다. 불규칙한 식사가 위염으로 굳습니다.',
        shadow: '손해 볼 일을 피하려다 인연까지 계산한다. 사람이 떠난 뒤에야 후회한다.'
    },
    '庚': {
        core: '벼려진 칼이다. 옳고 그름을 자르고 결론을 빨리 낸다.',
        strong: '밀어붙이는 힘이 세다. 잘라야 할 것을 정확히 자르지만 베인 사람이 오래 기억한다.',
        weak: '결단이 앞서고 확인이 없다. 말로 사람을 베고 나서 수습이 안 된다.',
        speech: '말이 짧고 직설적이다. 상대 기분을 살피지 않는다.',
        money: '돈을 의리와 결투에 쓴다. 한 번에 크게 벌고 한 번에 크게 잃는다.',
        work: '위험을 감수하는 자리에서 강하다.',
        love: '좋으면 바로 직진한다. 상대가 망설이면 기다리지 않고 끊는다.',
        body: '폐·대장·피부가 약합니다. 건조함과 흡연이 기관지로 옵니다.',
        shadow: '의리가 강해 잘못된 사람 편에 끝까지 선다. 그 의리가 인생을 망친다.'
    },
    '辛': {
        core: '보석이자 바늘이다. 겉은 반짝이고 속은 날카롭다.',
        strong: '완벽을 끝까지 밀어붙인다. 대신 남의 허점을 못 넘겨 함께 일하는 사람을 지치게 한다.',
        weak: '체면과 비교에 눌린다. 남이 인정하지 않으면 시작도 하지 않는다.',
        speech: '말이 정확하고 비판적이다. 칭찬은 아끼고 지적은 정확히 한다.',
        money: '돈을 취향과 품질에 쓴다. 값싼 것을 못 참고, 비싼 것을 오래 쓴다.',
        work: '정밀함과 미감이 필요한 일에서 강하다.',
        love: '상대를 오래 관찰하고 점수를 매긴다. 기준에 안 맞으면 시작하지 않는다.',
        body: '폐·피부·신경이 약합니다. 예민함이 피부와 수면으로 나타납니다.',
        shadow: '비판이 사람을 몰아낸다. 맞는 말을 틀린 타이밍에 해서 적을 만든다.'
    },
    '壬': {
        core: '큰 물이다. 흐르며 낮은 곳을 채우고, 막으면 돌아간다.',
        strong: '포용력이 커 사람이 모인다. 대신 경계가 없어 내 자원과 시간을 다 내준다.',
        weak: '흐름을 못 타고 방향을 잃는다. 여기저기 기웃거리다 아무것도 남기지 못한다.',
        speech: '말이 유연하고 상대를 맞춘다. 진심인지 알기 어렵다.',
        money: '돈이 들어오고 나가는 속도가 빠르다. 흐름을 만들지만 곳간을 못 지킨다.',
        work: '사람과 자원을 연결하는 자리에서 강하다.',
        love: '관계를 넓게 열어두고 하나를 정하지 못한다. 정하면 상대에게 다 준다.',
        body: '신장·방광·허리가 약합니다. 수분 부족과 과음이 같이 옵니다.',
        shadow: '책임을 흐름으로 포장해 피한다. 결정적인 순간에 사라진다.'
    },
    '癸': {
        core: '이슬비다. 소리 없이 스며들어 판을 적신다.',
        strong: '직관이 빠르고 섬세하다. 대신 생각이 많아 스스로를 의심하고 결정을 못 한다.',
        weak: '겁이 많아 먼저 나서지 못한다. 뒤에서 계산만 하다 기회를 흘린다.',
        speech: '말이 적고 조심스럽다. 속으로는 다 계산해놓고 겉으로는 모른다 한다.',
        money: '작은 돈을 숨기고 모은다. 큰돈 앞에서 의심이 앞서 놓친다.',
        work: '분석과 관찰이 필요한 일에서 강하다.',
        love: '상대를 의심하며 오래 관찰한다. 확인되면 깊이 빠지고, 배신하면 얼어붙는다.',
        body: '신장·생식기·귀가 약합니다. 냉증과 부종이 반복됩니다.',
        shadow: '의심이 관계를 먼저 끊는다. 확인하기 전에 마음의 문을 닫는다.'
    }
};

const MONTH_DEEP = {
    0: { env: '한겨울 子월의 물이다. 집안이 조용하고 감정을 드러내지 않는다.', early: '어릴 때 혼자 노는 시간이 많았고, 부모의 속마음을 읽는 눈이 일찍 생겼다.', field: '연구·금융·IT·수산·야간근무', body: '신장·방광·귀' },
    1: { env: '늦겨울 얼어붙은 밭이다. 집안이 검소하고 참는 분위기다.', early: '어릴 때 물질적으로 넉넉하지 않았고, 아껴 쓰는 습관이 몸에 붙었다.', field: '건설·농업·의료·물류·요식', body: '비장·위·관절' },
    2: { env: '이른 봄의 나무다. 집안에 추진하는 사람이 있고 이사가 잦다.', early: '어릴 때 환경이 자주 바뀌었고, 새것을 먼저 시작하는 습관이 생겼다.', field: '개척·영업·교육·건설·체육', body: '간·담·근육' },
    3: { env: '봄의 풀이다. 집안 분위기가 부드럽고 정서 쪽 기운이 있다.', early: '어릴 때 칭찬과 관심을 받았고, 사람 눈치를 빨리 익혔다.', field: '디자인·교육·상담·패션·서비스', body: '간·신경·손목' },
    4: { env: '환절기 습한 흙이다. 집안이 보수적이고 물건을 버리지 못한다.', early: '어릴 때 이사와 정리가 반복됐고, 오래된 물건과 사람을 붙드는 습관이 생겼다.', field: '부동산·유통·농수산·행정·물류', body: '위·비장·피부' },
    5: { env: '초여름의 불이다. 집안에 야심이 있고 말이 세다.', early: '어릴 때부터 앞에 나서는 자리가 많았고, 말로 인정받는 경험이 일찍 생겼다.', field: '영업·방송·기술·법조·서비스', body: '심장·소장·눈' },
    6: { env: '한여름의 불이다. 집안이 화려하고 명예욕이 강하다.', early: '어릴 때 주목받는 자리가 많았고, 인정받지 못하면 삐치는 습관이 생겼다.', field: '예술·방송·서비스·스포츠·영업', body: '심장·혈압·눈' },
    7: { env: '늦여름 습한 흙이다. 집안이 인내와 정리를 중시한다.', early: '어릴 때 참고 기다리는 법을 배웠고, 감정을 늦게 꺼내는 습관이 생겼다.', field: '요식·의료·복지·농업·유통', body: '위·비장·관절' },
    8: { env: '초가을의 쇠다. 집안에 규율과 절차가 있다.', early: '어릴 때 규칙과 벌이 분명했고, 손으로 만드는 일을 일찍 익혔다.', field: '금융·기계·법·군경·운송', body: '폐·대장·피부' },
    9: { env: '가을의 쇠다. 집안이 깔끔하고 기준이 높다.', early: '어릴 때 정리정돈과 예의를 엄격히 배웠고, 남과 비교하는 습관이 생겼다.', field: '의료·금융·회계·미용·금속', body: '폐·피부·신경' },
    10: { env: '늦가을 마른 흙이다. 집안이 전통과 책임을 중시한다.', early: '어릴 때 집안의 책임을 일찍 떠안았고, 어른 앞에서 말을 아끼는 습관이 생겼다.', field: '법·군경·부동산·종교·행정', body: '위·관절·피부' },
    11: { env: '초겨울의 물이다. 집안이 자유롭고 밖으로 나가는 기운이 있다.', early: '어릴 때 이동과 여행이 많았고, 낯선 사람과 빨리 친해지는 습관이 생겼다.', field: '무역·여행·수산·영업·기획', body: '신장·방광·귀' }
};

const GYEOKGUK_DEEP = {
    '건록격(建禄格)': { fit: '내 힘으로 자리를 만든다. 조직 안에서도 독립된 사업부나 지점을 맡을 때 성과가 난다.', fail: '월급에 안주하면 실력이 늙는다. 40대 이후 조직이 흔들리면 내 자리가 먼저 사라진다.', field: '프랜차이즈·기술 자격·전문직·중간 관리' },
    '양인격(羊刃格)': { fit: '위험을 감수하는 자리에서 강하다. 남이 못 하는 일을 해내고 그 대가를 받는다.', fail: '칼을 잘못 쓰면 관재와 수술로 돌아온다. 감정적인 결투를 피해야 한다.', field: '외과·법조·군경·요리·정육·스포츠' },
    '월겁격(月劫格)': { fit: '여럿과 같은 판에서 몫을 나누며 힘을 키운다. 공동 프로젝트에서 내 역할이 분명할 때 성과가 난다.', fail: '지분과 명의를 흐리면 이익이 갈라진다. 사람과 돈을 한 통에 넣으면 새는 쪽이 내 몫이다.', field: '중개·영업·동업·서비스·교육' },
    '식신격(食神格)': { fit: '기술과 생산으로 돈을 만든다. 손에 익은 것을 오래 반복할수록 재산이 된다.', fail: '안정에 눌려 판을 못 키운다. 같은 일만 반복하면 10년 뒤에도 값이 그대로다.', field: '요식·제조·콘텐츠·교육·미용' },
    '상관격(傷官格)': { fit: '말과 재주로 이름을 얻는다. 강의·영업·창작·방송에서 내 이름이 값이 된다.', fail: '조직의 규율과 충돌한다. 윗사람을 이기려 들면 그 자리에서 잘린다.', field: '강의·방송·마케팅·디자인·법조·영업' },
    '편재격(偏財格)': { fit: '큰 판을 굴린다. 유통·투자·플랫폼처럼 돈이 도는 구조를 만들 때 크게 번다.', fail: '한 번에 몰빵하고 한 번에 잃는다. 담보와 지인 투자가 재산을 통째로 가져간다.', field: '무역·유통·부동산·투자·플랫폼' },
    '정재격(正財格)': { fit: '정해진 수입을 오래 쌓는다. 월급·임대·이자처럼 반복되는 돈이 재산이 된다.', fail: '안정에 눌려 더 큰 기회를 스스로 차버린다. 물가와 세금이 저축을 갉아먹는다.', field: '금융·회계·공무·임대·유통' },
    '칠살격(七殺格)': { fit: '압박을 뚫고 자리를 올린다. 책임이 무거운 자리일수록 힘이 나온다.', fail: '몸이 먼저 부서진다. 관재·수술·인사이동이 강제로 온다.', field: '군경·법조·외과·구조·영업 총괄' },
    '정관격(正官格)': { fit: '절차와 직급이 있는 조직에서 오래 간다. 공직·대기업·교육에서 신뢰를 얻는다.', fail: '융통성이 없어 개편 때마다 대상이 된다. 책임을 혼자 떠안아 몸에 쌓인다.', field: '공직·대기업·관리·교육·행정' },
    '편인격(偏印格)': { fit: '남이 모르는 기술과 자격으로 돈을 만든다. 연구·분석·전문 자격이 무기다.', fail: '확정되지 않은 제안에 매달려 시간을 태운다. 고립되면 소화기와 수면이 무너진다.', field: '연구·개발·의료·종교·전문 자격' },
    '정인격(正印格)': { fit: '배움과 자격이 신분을 만든다. 교육·상담·의료·행정에서 인정받는다.', fail: '보호가 끊기면 판단을 못 한다. 의지하던 자리가 사라지는 해에 무너진다.', field: '교육·상담·의료·행정·출판' }
};

const STAGE_SIPSEONG_DEEP = {
    '비견': '형제·또래와 자원을 나눠 써야 했고, 내 몫을 지키는 법을 일찍 배웠다.',
    '겁재': '경쟁자가 늘 가까이 있었고, 돈과 사람을 빼앗기는 경험을 일찍 했다.',
    '식신': '먹고사는 기술을 일찍 익혔고, 손으로 만든 결과물로 인정받았다.',
    '상관': '말과 재주로 주목받았고, 윗사람과 부딪히는 일이 반복됐다.',
    '편재': '돈이 크게 들어오고 크게 나가는 환경을 일찍 봤다.',
    '정재': '정해진 돈과 규칙을 중시하는 환경에서 자랐다.',
    '편관': '압박과 책임이 일찍 찾아왔고, 참고 버티는 법을 배웠다.',
    '정관': '규율과 절차가 분명한 환경에서 자랐고, 그 틀을 몸에 익혔다.',
    '편인': '혼자 파고드는 시간이 많았고, 남이 모르는 것을 익히는 습관이 생겼다.',
    '정인': '보호와 공부가 뒤따랐고, 인정받으려는 마음이 일찍 생겼다.'
};

const WHERE_KOR = {
    '년간': '년간(집안·초년)', '월간': '월간(사회·부모)', '시간': '시간(말년·자식)',
    '년지': '년지(집안)', '월지': '월지(성격의 뿌리)', '일지': '일지(배우자 자리)', '시지': '시지(노후)'
};

const AGE_BAND_TEXT = [
    { max: 19, label: '10대', text: '지금은 성적과 진로가 곧 자존심이다. 부모의 통제에서 벗어나는 시점이 이후 10년을 가른다.' },
    { max: 29, label: '20대', text: '지금은 첫 직장과 첫 연애가 이후 10년을 정한다. 돈보다 실력을 쌓는 쪽이 오래 남는다.' },
    { max: 39, label: '30대', text: '지금은 결혼·출산·주택이 한꺼번에 몰린다. 번아웃이 오면 몸이 먼저 신호를 보낸다.' },
    { max: 49, label: '40대', text: '지금은 관리자 자리와 자녀 교육, 부모 간병이 겹친다. 건강검진을 미루면 그 해에 청구서가 온다.' },
    { max: 59, label: '50대', text: '지금은 은퇴 준비와 자산 재편이 핵심이다. 자녀 독립과 부모 상속이 같이 움직인다.' },
    { max: 69, label: '60대', text: '지금은 연금과 건강이 수입과 지출을 결정한다. 무리한 투자보다 현금 흐름이 우선이다.' },
    { max: 200, label: '70대 이후', text: '지금은 유지가 목표다. 자산을 지키고 관계를 정리하는 쪽이 이긴다.' }
];

function ageBandOf(age) {
    for (const b of AGE_BAND_TEXT) if (age <= b.max) return b;
    return AGE_BAND_TEXT[AGE_BAND_TEXT.length - 1];
}

function whereOf(result, sipseongList) {
    const info = getSipseongCounts(result);
    const out = [];
    info.chars.filter(c => sipseongList.includes(c.s)).forEach(c => {
        const k = WHERE_KOR[c.where] || c.where;
        if (!out.includes(k)) out.push(k);
    });
    return out.join('·');
}

function stageDaewoons(dwList, from, to) {
    return dwList.filter(d => d.startAge <= to && d.endAge >= from).slice(0, 3);
}

function dwTag(d) {
    return `${d.index}대운 ${d.ganjiKor}(${d.sipseong}) ${d.startAge}~${d.endAge}세(${d.startYear}~${d.endYear}년)`;
}

const WUNSEONG_STAGE_SHORT = {
    '장생': '힘이 막 트는 자리라 배우고 시작하는 쪽이 이긴다.',
    '목욕': '정리와 이미지 관리가 필요한 자리라 흐트러지면 그대로 드러난다.',
    '관대': '책임이 붙는 자리라 맡은 일을 끝내야 신뢰가 남는다.',
    '건록': '실력으로 인정받는 자리라 조직의 평가가 곧 돈이 된다.',
    '제왕': '힘이 정점인 자리라 밀어붙이는 만큼 반발도 크다.',
    '쇠': '힘이 꺾이는 자리라 욕심을 줄여야 오래 간다.',
    '병': '몸과 마음이 시드는 자리라 속도를 줄여야 버틴다.',
    '사': '힘이 바닥인 자리라 새 일을 벌이면 손실만 남는다.',
    '묘': '끊고 다시 시작하는 자리라 미련을 버려야 문이 열린다.',
    '절': '완전히 끊긴 자리라 바닥에서 다시 세우는 사람이 이긴다.',
    '태': '새로 잉태되는 자리라 준비와 학습이 곧 자산이 된다.',
    '양': '연약하게 시작하는 자리라 보호자를 붙여야 자란다.'
};

function stageLine(result, label, from, to, idxs, dwList, nowAge, lead) {
    const P = result.pillars;
    const nowYear = getMyeongriYear();
    const items = idxs.map(i => `${P[i].gan.name}${P[i].ji.name}(${result.sipseongs[i]}·${result.wunseongs[i]})`);
    const firstSip = result.sipseongs[idxs[0]];
    const tense = nowAge > to ? '지나온' : (nowAge >= from ? '지금 지나는' : '앞으로 올');
    const dws = stageDaewoons(dwList, from, to).filter(d => d.endYear >= nowYear).map(dwTag).join(', ');
    const wun = WUNSEONG_STAGE_SHORT[result.wunseongs[idxs[0]]] || '';
    return `${lead || ''}${tense} ${label}(${from}~${to}세)은 ${items.join(' · ')}이다. ${STAGE_SIPSEONG_DEEP[firstSip] || ''} ${wun}${dws ? ` 이 구간의 대운은 ${dws}이다.` : ' 이 구간은 대운이 닿지 않아 원국과 가정 환경으로만 판정한다.'}`;
}

/* ═══════════════════════════════════════════
   ★ v6.8 오픈소스 명리 데이터 확장 (해석 데이터 계층)
   - 60갑자 일주론: 자평진전·삼명통회 계열의 통용 일주론을 60갑자 전수로 정리
   - 신살·공망 규칙: korean-saju (MIT, github.com/glee1228/korean_saju) sinsal.py / xun_gong.py 대조
   - 해석 문장은 이 엔진의 기존 계산값(일간·월지·십성·신강약)과 충돌하지 않도록 재작성
   ═══════════════════════════════════════════ */
const ILJU_PROFILE = {
    '甲子': { key: '물 위의 큰 나무', core: '총명하고 문서와 배움에 강하다. 머리로 판을 그린 뒤에 움직여 시작이 늦다.', strength: '한번 세운 계획을 오래 끌고 가는 지구력', caution: '재능을 확인받기 전에는 좀처럼 속을 열지 않는다.' },
    '乙丑': { key: '얼어붙은 밭의 풀', core: '재물 감각이 있고 아껴 모은다. 겉은 부드러운데 속은 계산이 끝나 있다.', strength: '적은 돈도 새지 않게 묶어두는 관리력', caution: '속내를 감춰 가까운 사람에게도 오해를 산다.' },
    '丙寅': { key: '숲에서 뜨는 해', core: '기획과 추진이 빠르고 앞에 나서는 일을 즐긴다. 감정이 먼저 올라와 말이 앞선다.', strength: '사람을 끌어당기는 밝은 기세', caution: '선언을 크게 하고 뒤처리를 남에게 맡긴다.' },
    '丁卯': { key: '풀 아래의 등불', core: '섬세하고 예술적이며 눈치가 빠르다. 계산이 앞서 정작 할 말을 삼킨다.', strength: '좁은 곳을 정확히 비추는 집중력', caution: '확인하지 않고 혼자 결론을 내린다.' },
    '戊辰': { key: '산 위에 쌓인 산', core: '자존심이 강하고 쉽게 물러서지 않는다. 물을 머금어 재물이 고이는 자리다.', strength: '한번 잡은 자리를 지키는 버팀', caution: '틀린 판단도 신용이라며 끝까지 민다.' },
    '己巳': { key: '따뜻한 밭의 불', core: '문서와 자격에 강하고 윗사람의 신임을 얻는다. 화가 나면 오래 기억한다.', strength: '사람과 서류를 함께 다루는 실무력', caution: '서운함을 쌓아두었다가 한 번에 쏟는다.' },
    '庚午': { key: '불에 달군 칼', core: '명예욕과 추진력이 세고 서열이 분명한 자리에서 강하다. 배우자 자리에 관성이 앉아 책임이 크다.', strength: '결정을 미루지 않는 결단', caution: '압박을 몸으로 버티다 건강이 먼저 꺾인다.' },
    '辛未': { key: '흙에 묻힌 보석', core: '실력에 비해 인정이 늦다. 때가 되면 한 번에 드러나지만 그 전까지는 답답하다.', strength: '남이 모르는 사이 완성도를 올리는 끈기', caution: '비교와 체면에 눌려 시작 자체를 미룬다.' },
    '壬申': { key: '바위를 만난 큰 물', core: '두뇌 회전이 빠르고 이동이 많다. 말이 세어 옳은 소리도 적을 만든다.', strength: '꺾인 곳에서 다른 방법을 찾는 임기응변', caution: '확인보다 단정이 앞서 사람을 자른다.' },
    '癸酉': { key: '금 위에 맺힌 이슬', core: '예민하고 미적 감각이 있다. 의심이 앞서 좋은 인연도 오래 관찰한다.', strength: '미세한 차이를 읽는 관찰력', caution: '확인 전에 마음의 문을 닫는다.' },
    '甲戌': { key: '마른 산의 나무', core: '재물과 명예를 함께 좇는다. 고집이 세고 한번 정하면 물러서지 않는다.', strength: '목표를 향해 끝까지 가는 추진력', caution: '주변의 경고를 무시하고 밀어붙인다.' },
    '乙亥': { key: '물에 뿌리내린 풀', core: '생각이 깊고 인덕이 있다. 결정이 늦어 좋은 자리를 남에게 넘긴다.', strength: '사람을 오래 품는 포용력', caution: '결론을 미루고 상대에게 결정을 떠넘긴다.' },
    '丙子': { key: '물 위에 뜬 해', core: '총명하고 처세가 빠르다. 자존심과 체면이 강해 손해를 숨긴다.', strength: '분위기를 읽고 판을 바꾸는 순발력', caution: '체면 때문에 도움을 청하지 못한다.' },
    '丁丑': { key: '흙 속의 촛불', core: '끈기와 기술로 오래 간다. 속앓이가 많고 감정을 밖으로 내지 않는다.', strength: '한 우물을 오래 파는 인내', caution: '삭히다가 몸과 관계가 같이 상한다.' },
    '戊寅': { key: '바위를 뚫은 나무', core: '추진력과 리더십이 강하다. 압박이 클수록 힘이 나지만 몸이 먼저 상한다.', strength: '남이 포기한 일을 끝내는 돌파력', caution: '윗사람과 정면으로 부딪혀 자리를 잃는다.' },
    '己卯': { key: '밭을 덮은 풀', core: '부드러워 보이는데 고집이 세다. 배우자와 생활 방식에서 자주 부딪힌다.', strength: '상대의 빈틈을 채워 넣는 섬세함', caution: '싫다는 말을 못 해 관계가 꼬인다.' },
    '庚辰': { key: '흙에 넣어둔 칼', core: '실속을 챙기고 계산이 빠르다. 겉으로 드러내지 않고 때를 기다린다.', strength: '손해를 보지 않는 현실 감각', caution: '의심이 많아 좋은 제안도 막는다.' },
    '辛巳': { key: '불에 달궈진 보석', core: '세련됐고 기준이 높다. 배우자에게도 같은 기준을 들이대 관계가 긴장한다.', strength: '품질을 끝까지 끌어올리는 완벽주의', caution: '맞는 말을 틀린 타이밍에 해 적을 만든다.' },
    '壬午': { key: '흐르는 물 위의 불', core: '재물과 인연이 함께 들어온다. 감정 기복이 크고 지출도 같이 커진다.', strength: '돈과 사람을 동시에 움직이는 판 짜기', caution: '들어온 돈을 붙잡아두지 못한다.' },
    '癸未': { key: '흙에 스민 이슬', core: '눈치가 빠르고 현실적이다. 불안이 많아 결정 전에 경우의 수를 다 따진다.', strength: '위험을 먼저 읽는 감각', caution: '망설이다 때를 놓치고 남의 몫이 된다.' },
    '甲申': { key: '바위를 뚫은 나무', core: '승부욕이 강하고 어려운 일에 먼저 달려든다. 윗사람과 부딪히는 자리가 반복된다.', strength: '위기에서 오히려 강해지는 승부근성', caution: '이기려다 관계와 자리를 함께 잃는다.' },
    '乙酉': { key: '가을 풀 위의 서리', core: '예민하고 결단이 빠르다. 말이 정확해 사람을 베고 나서 후회한다.', strength: '허점을 정확히 찌르는 분석력', caution: '비판이 습관이 되어 사람이 떠난다.' },
    '丙戌': { key: '마른 언덕의 해', core: '재능과 활동력이 크다. 강한 기세로 밀어붙이지만 체력 소모가 크다.', strength: '한 번에 판을 뒤집는 폭발력', caution: '과로와 사고가 겹치는 해가 온다.' },
    '丁亥': { key: '물 위의 등불', core: '지혜롭고 배려심이 깊다. 속으로 삭여 표현이 늦고 기회를 흘린다.', strength: '상대의 처지를 먼저 읽는 통찰', caution: '참다가 끊으면 다시 돌아보지 않는다.' },
    '戊子': { key: '산 아래 흐르는 물', core: '재물이 들어오고 나가는 흐름이 빠르다. 계산이 빠른 대신 붙잡는 힘이 약하다.', strength: '돈의 흐름을 읽는 감각', caution: '현금을 묶지 않아 수입만 남는다.' },
    '己丑': { key: '얼어붙은 밭', core: '인내와 실속이 강하다. 겉은 조용한데 속은 단단한 고집으로 차 있다.', strength: '어려운 시기를 버티는 지구력', caution: '변화를 거부해 기회를 스스로 막는다.' },
    '庚寅': { key: '바위 위의 나무를 벤다', core: '큰돈을 좇고 활동 반경이 넓다. 무리한 확장으로 한 번 크게 잃는다.', strength: '큰 판을 시작하는 실행력', caution: '담보와 확장이 몸을 옥죄다.' },
    '辛卯': { key: '보석 위의 풀', core: '미적 감각과 재물욕이 함께 있다. 남과 비교하는 습관이 관계를 지치게 한다.', strength: '취향을 돈으로 바꾸는 감각', caution: '남의 기준에 맞추다 내 것을 놓친다.' },
    '壬辰': { key: '물을 가둔 저수지', core: '포용력이 크고 큰 그림을 그린다. 속을 드러내지 않아 신뢰에 시간이 걸린다.', strength: '사람과 자원을 모으는 그릇', caution: '결정적인 순간에 속내를 숨겨 신뢰를 잃는다.' },
    '癸巳': { key: '뜨거운 돌 위의 이슬', core: '현실적이고 재물 감각이 있다. 조급함이 앞서 확인 없이 지르는 일이 있다.', strength: '기회를 빨리 계산하는 실무력', caution: '조급하게 확장해 손실을 키운다.' },
    '甲午': { key: '불 위의 나무', core: '표현력과 재능이 뛰어나 눈에 띈다. 말이 앞서 윗사람과 부딪힌다.', strength: '사람을 움직이는 말과 기세', caution: '말실수 하나가 몇 년치 관계를 끊는다.' },
    '乙未': { key: '마른 밭의 풀', core: '재물을 오래 모으고 쉽게 쓰지 않는다. 인색하다는 소리를 듣고 사람이 뜬다.', strength: '작은 이익을 오래 쌓는 근면', caution: '아끼다가 사람과 기회를 함께 잃는다.' },
    '丙申': { key: '금 위의 해', core: '사업수완과 활동력이 좋다. 벌어도 쓰는 속도가 빨라 통장이 비어 있다.', strength: '판을 키우는 영업 감각', caution: '수익을 현금으로 묶지 않아 다 나간다.' },
    '丁酉': { key: '보석 위의 등불', core: '세련되고 재물복이 있다. 기준이 높아 함께 일하는 사람을 지치게 한다.', strength: '디테일을 놓치지 않는 완성도', caution: '비판이 관계를 먼저 끊는다.' },
    '戊戌': { key: '산 위에 다시 쌓은 산', core: '자존심과 고집이 매우 강하다. 재산을 지키는 힘은 있으나 새 판을 놓친다.', strength: '어떤 압박에도 자리를 지키는 힘', caution: '틀린 결정을 끝까지 밀어 판을 잃는다.' },
    '己亥': { key: '물을 머금은 밭', core: '재물과 인덕이 함께 따른다. 결정이 늦고 눈치를 보다 자리를 넘긴다.', strength: '사람을 오래 챙기는 실속', caution: '확신이 없으면 시작도 하지 않는다.' },
    '庚子': { key: '물 위의 칼', core: '총명하고 말이 날카롭다. 구설이 붙고 윗사람과의 충돌이 잦다.', strength: '허점을 바로 찌르는 판단', caution: '말로 이기고 관계를 잃는다.' },
    '辛丑': { key: '흙 속의 보석', core: '끈기와 전문성이 있다. 인정이 늦지만 한 번 인정받으면 오래 간다.', strength: '남이 싫어하는 일을 끝까지 파는 끈기', caution: '서운함을 쌓아두고 결론을 미룬다.' },
    '壬寅': { key: '숲을 적시는 큰 물', core: '재능과 포용이 크다. 시작은 거창한데 마무리가 약해 수습은 남이 한다.', strength: '큰 그림을 그리는 기획력', caution: '벌여놓고 손을 놓아 신뢰를 잃는다.' },
    '癸卯': { key: '풀잎의 이슬', core: '섬세하고 감수성이 풍부하다. 현실 감각이 약해 손해를 뒤늦게 안다.', strength: '감정과 분위기를 읽는 섬세함', caution: '현실 계산 없이 마음만 앞선다.' },
    '甲辰': { key: '물을 머금은 큰 나무', core: '재물과 명예를 함께 좇고 뿌리가 깊다. 강한 기세로 주변을 누른다.', strength: '큰 판을 세우고 버티는 힘', caution: '내 힘만 믿다 협력자를 잃는다.' },
    '乙巳': { key: '불 위의 덩굴', core: '재주와 표현력이 좋고 끈질기다. 윗사람에게 붙어 자리를 만든다.', strength: '어디에 붙어도 살아남는 적응력', caution: '정면 승부를 피하다 신뢰를 잃는다.' },
    '丙午': { key: '두 개의 해', core: '기세가 세고 경쟁이 붙는다. 감정이 앞서 결정하고 뒤처리가 남는다.', strength: '사람을 압도하는 존재감', caution: '자존심 때문에 사과를 못 한다.' },
    '丁未': { key: '마른 흙의 등불', core: '안정과 기술을 택한다. 속앓이가 많고 표현이 늦어 인정을 못 받는다.', strength: '조용히 완성하는 손기술', caution: '참다가 관계를 한 번에 끊는다.' },
    '戊申': { key: '바위 위의 산', core: '재능과 실속이 있고 이동이 많다. 계산이 빠르고 사람을 쉽게 믿지 않는다.', strength: '현장에서 답을 찾는 실무력', caution: '의심이 앞서 좋은 인연도 놓친다.' },
    '己酉': { key: '밭 위의 보석', core: '세련되고 실속이 있다. 예민해 사소한 일에 마음이 상한다.', strength: '미감과 실리를 동시에 챙기는 감각', caution: '비교와 체면이 판단을 흐린다.' },
    '庚戌': { key: '흙에 묻힌 칼', core: '결단과 전문성이 있다. 말이 짧고 직설적이어서 오해를 산다.', strength: '잘라야 할 것을 정확히 자르는 결단', caution: '베인 사람이 오래 기억한다.' },
    '辛亥': { key: '물 위의 보석', core: '총명하고 미적 감각이 있다. 배우자 인연이 약해 늦은 혼인이 많다.', strength: '감각과 논리를 함께 쓰는 재주', caution: '배우자에게 기준을 들이대 관계가 식는다.' },
    '壬子': { key: '큰 물이 다시 큰 물', core: '포부가 크고 경쟁이 세다. 재물이 들어와도 새는 구멍이 많다.', strength: '물이 불어나듯 판을 키우는 힘', caution: '경쟁에 이기려다 재산을 태운다.' },
    '癸丑': { key: '얼어붙은 흙의 이슬', core: '인내와 현실감이 강하다. 압박을 안으로 삭여 몸과 마음이 굳는다.', strength: '어려운 환경을 견디는 지구력', caution: '도움을 청하지 않아 혼자 무너진다.' },
    '甲寅': { key: '숲의 큰 나무', core: '자립심과 리더십이 강하다. 남에게 기대지 않고 혼자 판을 세운다.', strength: '스스로 일거리를 만드는 개척력', caution: '고집이 세어 협력의 타이밍을 놓친다.' },
    '乙卯': { key: '봄 풀밭', core: '유연하고 끈질기다. 사람을 따라가며 자리를 잡지만 결정은 미룬다.', strength: '어디에서도 살아남는 생명력', caution: '우유부단해 주도권을 넘긴다.' },
    '丙辰': { key: '물을 머금은 해', core: '재능과 활동력이 크고 속을 드러내지 않는다. 감정이 겉으로 잘 안 보인다.', strength: '큰 판을 밝히는 존재감', caution: '속을 숨겨 가까운 사람도 오해한다.' },
    '丁巳': { key: '두 개의 불', core: '열정과 경쟁심이 강하다. 감정 기복이 크고 관계가 뜨겁게 타올랐다 식는다.', strength: '한 가지에 끝까지 몰입하는 힘', caution: '감정이 식으면 냉정하게 끊는다.' },
    '戊午': { key: '산 위의 해', core: '인덕과 명예가 따르고 배우자 자리에 인성이 앉아 보호를 받는다. 대신 부딪히면 오래 간다.', strength: '사람을 품고 자리를 지키는 힘', caution: '서운함을 쌓아두고 관계를 끊는다.' },
    '己未': { key: '마른 밭', core: '인내와 실속이 강하고 쉽게 흔들리지 않는다. 변화 앞에서 몸이 굳는다.', strength: '오랜 시간을 버티는 지구력', caution: '새 판을 거부해 기회를 놓친다.' },
    '庚申': { key: '두 개의 칼', core: '결단과 실행이 빠르다. 말이 직설적이어서 관계가 끊기는 자리가 반복된다.', strength: '결정하면 바로 움직이는 실행력', caution: '확인 없이 베고 나서 수습이 안 된다.' },
    '辛酉': { key: '두 개의 보석', core: '완벽주의와 미감이 강하다. 예민해 사소한 결점도 넘기지 못한다.', strength: '품질을 끝까지 올리는 기준', caution: '비판이 사람을 몰아낸다.' },
    '壬戌': { key: '마른 언덕의 물', core: '큰 그림을 그리고 압박을 견딘다. 속을 숨기고 혼자 결론을 낸다.', strength: '위기에서 판을 다시 짜는 힘', caution: '결정적인 순간에 사라진다.' },
    '癸亥': { key: '큰 물 위의 이슬', core: '포용과 직관이 크다. 경계가 없어 내 시간과 돈을 다 내준다.', strength: '사람과 흐름을 읽는 직관', caution: '거절을 못 해 손해를 떠안는다.' }
};

/* ── 신살·귀인 (korean-saju MIT 규칙 대조) ── */
const GWIIN_BRANCH_TARGETS = {
    '천을귀인': { '甲': ['丑', '未'], '戊': ['丑', '未'], '庚': ['丑', '未'], '乙': ['子', '申'], '己': ['子', '申'], '丙': ['亥', '酉'], '丁': ['亥', '酉'], '辛': ['寅', '午'], '壬': ['卯', '巳'], '癸': ['卯', '巳'] },
    '문창귀인': { '甲': ['巳'], '乙': ['午'], '丙': ['申'], '丁': ['酉'], '戊': ['申'], '己': ['酉'], '庚': ['亥'], '辛': ['子'], '壬': ['寅'], '癸': ['卯'] },
    '암록': { '甲': ['亥'], '乙': ['戌'], '丙': ['申'], '丁': ['未'], '戊': ['申'], '己': ['未'], '庚': ['巳'], '辛': ['辰'], '壬': ['寅'], '癸': ['丑'] },
    '금여': { '甲': ['辰'], '乙': ['巳'], '丙': ['未'], '丁': ['申'], '戊': ['未'], '己': ['申'], '庚': ['戌'], '辛': ['亥'], '壬': ['丑'], '癸': ['寅'] },
    '천주귀인': { '甲': ['巳'], '乙': ['午'], '丙': ['巳'], '丁': ['午'], '戊': ['申'], '己': ['酉'], '庚': ['亥'], '辛': ['子'], '壬': ['寅'], '癸': ['卯'] },
    '학당귀인': { '甲': ['亥'], '乙': ['午'], '丙': ['寅'], '丁': ['酉'], '戊': ['寅'], '己': ['酉'], '庚': ['巳'], '辛': ['子'], '壬': ['申'], '癸': ['卯'] },
    '문곡귀인': { '甲': ['亥'], '乙': ['子'], '丙': ['寅'], '丁': ['卯'], '戊': ['寅'], '己': ['卯'], '庚': ['巳'], '辛': ['午'], '壬': ['申'], '癸': ['酉'] },
    '태극귀인': { '甲': ['子', '卯'], '乙': ['子', '卯'], '丙': ['卯', '酉'], '丁': ['卯', '酉'], '戊': ['辰', '戌', '丑', '未'], '己': ['辰', '戌', '丑', '未'], '庚': ['寅', '亥'], '辛': ['寅', '亥'], '壬': ['巳', '申'], '癸': ['巳', '申'] },
    '양인살': { '甲': ['卯'], '丙': ['午'], '戊': ['午'], '庚': ['酉'], '壬': ['子'] },
    '홍염살': { '甲': ['午'], '乙': ['午'], '丙': ['寅'], '丁': ['寅'], '戊': ['辰'], '己': ['辰'], '庚': ['戌'], '辛': ['戌'], '壬': ['子'], '癸': ['子'] },
    '낙정관살': { '甲': ['巳'], '己': ['巳'], '乙': ['子'], '庚': ['子'], '丙': ['申'], '辛': ['申'], '丁': ['戌'], '壬': ['戌'], '戊': ['卯'], '癸': ['卯'] }
};
const SINSAL_META = {
    '천을귀인': { hanja: '天乙貴人', kind: '길', text: '막힌 일이 사람의 손에 풀린다. 서류·소개·연결로 위기를 넘긴다.' },
    '문창귀인': { hanja: '文昌貴人', kind: '길', text: '글과 말로 인정받는다. 시험·기획·강의에서 성과가 난다.' },
    '암록': { hanja: '暗祿', kind: '길', text: '남이 모르는 곳에서 돈과 도움이 들어온다. 위기에서 현금이 생긴다.' },
    '금여': { hanja: '金輿', kind: '길', text: '배우자 덕과 생활의 안정이 따른다. 차·집 같은 큰 물건이 붙는다.' },
    '천주귀인': { hanja: '天廚貴人', kind: '길', text: '먹을 복이 타고났다. 요식·식품·복지에서 돈이 된다.' },
    '학당귀인': { hanja: '學堂貴人', kind: '길', text: '배우고 가르치는 자리에서 강하다. 자격·연구로 신분이 바뀐다.' },
    '문곡귀인': { hanja: '文曲貴人', kind: '길', text: '문학·예술·아이디어로 이름을 얻는다. 말과 글에 재능이 있다.' },
    '태극귀인': { hanja: '太極貴人', kind: '길', text: '초년 고생이 있어도 끝에 성취가 남는다. 철학·종교·전문 분야와 인연이 깊다.' },
    '양인살': { hanja: '陽刃殺', kind: '흉', text: '추진력이 칼날처럼 서 있다. 전문 기술로 쓰면 권력이 되고, 감정으로 쓰면 관재·수술이 된다.' },
    '홍염살': { hanja: '紅艶殺', kind: '흉', text: '개인적인 매력이 강해 이성이 붙는다. 관계가 겹치면 구설과 손실이 따른다.' },
    '낙정관살': { hanja: '落井關殺', kind: '흉', text: '발을 헛디디는 자리다. 급한 투자와 무리한 이동에서 사고가 난다.' },
    '백호대살': { hanja: '白虎大殺', kind: '흉', text: '힘이 폭발하는 자리다. 사고와 수술처럼 몸이 갈라지는 일이 오고, 대신 위기에서 남이 못 하는 일을 해낸다.' },
    '괴강살': { hanja: '魁罡殺', kind: '흉', text: '결단과 카리스마가 강하다. 총명하지만 독선으로 가면 조직에서 잘린다.' },
    '고란살': { hanja: '孤鸞殺', kind: '흉', text: '배우자 인연이 약하고 혼자 지내는 시간이 길다. 관계를 서두르면 두 번 깨진다.' },
    '귀문관살': { hanja: '鬼門關殺', kind: '흉', text: '신경이 예민하고 직관이 강하다. 확인하지 않은 의심이 관계를 먼저 끊는다.' },
    '원진살': { hanja: '怨嗔殺', kind: '흉', text: '이유 없이 서로 미워하고 말이 꼬인다. 가까운 사이일수록 거리를 둬야 한다.' },
    '현침살': { hanja: '懸針殺', kind: '흉', text: '바늘을 든 형상이라 정밀한 기술과 날카로운 말이 함께 있다. 말끝이 사람을 찌른다.' },
    '고신살': { hanja: '孤辰殺', kind: '흉', text: '혼자 있는 시간이 길고 배우자와의 인연이 늦다. 독립은 강하지만 관계는 늦게 익는다.' },
    '과숙살': { hanja: '寡宿殺', kind: '흉', text: '곁을 비워두는 자리다. 배우자와 동행이 짧아지고 혼자 살림을 꾸리는 형태가 된다.' },
    '천라지망': { hanja: '天羅地網', kind: '흉', text: '일이 막히고 풀어낼 실마리가 보이지 않는 자리다. 밀어붙이면 손실만 커진다.' },
    '격각살': { hanja: '隔角殺', kind: '흉', text: '육친과의 인연이 박하고 고향을 떠나게 된다. 집안일과 거리를 두는 자리다.' },
    '철사계': { hanja: '鐵蛇戒', kind: '흉', text: '몸에 칼을 대는 일이 생긴다. 수술·흉터·교통사고를 조심해야 하는 자리다.' },
    '탕화살': { hanja: '湯火殺', kind: '흉', text: '화상과 중독을 조심하는 자리다. 감정이 끓으면 말과 행동이 폭발한다.' },
    '급각살': { hanja: '急脚殺', kind: '흉', text: '다리와 신경을 다치는 자리다. 무리한 운동과 급한 이동이 부상으로 온다.' }
};

function sinsalPositions(result, targets) {
    const names = ['년지', '월지', '일지', '시지'];
    const out = [];
    result.pillars.forEach((p, i) => {
        if (i === 3 && result.hourKnown === false) return;
        if (targets.includes(p.ji.name)) out.push(names[i]);
    });
    return out;
}

function analyzeSinsal(result) {
    const dayGan = result.pillars[2].gan.name;
    const dayPillar = `${result.pillars[2].gan.name}${result.pillars[2].ji.name}`;
    const found = [];
    const add = (name, where) => {
        const meta = SINSAL_META[name] || { hanja: '', kind: '흉', text: '' };
        found.push({ name, hanja: meta.hanja, kind: meta.kind, text: meta.text, where: where || [] });
    };

    for (const [name, table] of Object.entries(GWIIN_BRANCH_TARGETS)) {
        const targets = table[dayGan] || [];
        if (!targets.length) continue;
        const where = sinsalPositions(result, targets);
        if (where.length) add(name, where);
    }

    if (['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑'].includes(dayPillar)) add('백호대살', ['일지']);
    if (['庚辰', '庚戌', '壬辰', '壬戌', '戊戌', '戊辰'].includes(dayPillar)) add('괴강살', ['일지']);
    if (['甲寅', '乙巳', '丙午', '丁巳', '戊申', '辛亥', '壬子'].includes(dayPillar)) add('고란살', ['일지']);

    const gwimunPairs = [['子', '未'], ['丑', '午'], ['寅', '酉'], ['卯', '申'], ['辰', '亥'], ['巳', '戌']];
    // ★ v11.6(A4): 시간 모름이면 시지(가짜 子시)를 귀문·천라지망 판정에서 제외한다.
    const jiNames = result.pillars.slice(0, result.hourKnown === false ? 3 : 4).map(p => p.ji.name);
    gwimunPairs.forEach(pair => {
        const a = jiNames.indexOf(pair[0]), b = jiNames.indexOf(pair[1]);
        if (a >= 0 && b >= 0) {
            const where = [a, b].map(i => ['년지', '월지', '일지', '시지'][i]);
            add('귀문관살', where);
            if (!found.some(x => x.name === '원진살')) add('원진살', where);
        }
    });

    const sharpStems = ['甲', '辛'], sharpBranches = ['卯', '申'];
    const sharpWhere = [];
    result.pillars.forEach((p, i) => {
        if (i === 3 && result.hourKnown === false) return;
        if (sharpStems.includes(p.gan.name) || sharpBranches.includes(p.ji.name)) sharpWhere.push(['년주', '월주', '일주', '시주'][i]);
    });
    if (sharpWhere.length) add('현침살', sharpWhere);

    const goSin = [['寅', '卯', '辰', '巳'], ['巳', '午', '未', '申'], ['申', '酉', '戌', '亥'], ['亥', '子', '丑', '寅']]
        .find(g => g.slice(0, 3).includes(result.pillars[0].ji.name));
    if (goSin) {
        const w = sinsalPositions(result, [goSin[3]]);
        if (w.length) add('고신살', w);
    }
    const gwaSuk = [['寅', '卯', '辰', '丑'], ['巳', '午', '未', '辰'], ['申', '酉', '戌', '未'], ['亥', '子', '丑', '戌']]
        .find(g => g.slice(0, 3).includes(result.pillars[0].ji.name));
    if (gwaSuk) {
        const w = sinsalPositions(result, [gwaSuk[3]]);
        if (w.length) add('과숙살', w);
    }

    if (jiNames.includes('戌') && jiNames.includes('亥')) add('천라지망', ['술', '해']);
    if (jiNames.includes('辰') && jiNames.includes('巳')) add('천라지망', ['진', '사']);

    if (result.hourKnown !== false) {
        const diff = Math.abs(result.pillars[3].jiIdx - result.pillars[2].jiIdx);
        const shortest = Math.min(diff, 12 - diff);
        if (shortest === 2) add('격각살', ['일지', '시지']);
    }

    if (result.pillars[2].ji.name === '巳') add('철사계', ['일지']);
    if (['寅', '午', '丑'].includes(result.pillars[2].ji.name)) add('탕화살', ['일지']);

    const mIdx = result.pillars[1].jiIdx;
    const geupGroups = [
        { months: [2, 3, 4], targets: ['亥', '子'] },
        { months: [5, 6, 7], targets: ['卯', '未'] },
        { months: [8, 9, 10], targets: ['寅', '戌'] },
        { months: [11, 0, 1], targets: ['丑', '辰'] }
    ];
    const geup = geupGroups.find(g => g.months.includes(mIdx));
    if (geup) {
        const w = sinsalPositions(result, geup.targets);
        if (w.length) add('급각살', w);
    }

    const unique = [];
    found.forEach(s => {
        if (!unique.some(u => u.name === s.name)) unique.push(s);
    });
    return {
        all: unique,
        gil: unique.filter(s => s.kind === '길'),
        hyung: unique.filter(s => s.kind === '흉')
    };
}

/* 일주 기준 공망(旬空) — 60갑자 6순(旬)마다 지지 2개 */
function gongmangOf(result) {
    const g = result.dayPillar.ganIdx;
    const j = result.dayPillar.jiIdx;
    let idx = 0;
    for (let i = 0; i < 60; i++) {
        if (i % 10 === g && i % 12 === j) { idx = i; break; }
    }
    const start = Math.floor(idx / 10) * 10;
    const b1 = (start % 12 + 10) % 12;
    const b2 = (start % 12 + 11) % 12;
    return [JIJIS[b1], JIJIS[b2]];
}

/* 오행별 길방·색·숫자·계절·직업군 (용신 처방에 사용) */
const OHAENG_GILBANG = {
    wood: { dir: '동쪽', color: '청색·녹색', num: '3·8', season: '봄', job: '교육·출판·의료·섬유·원예' },
    fire: { dir: '남쪽', color: '붉은색·자주색', num: '2·7', season: '여름', job: '방송·요식·에너지·예술·영업' },
    earth: { dir: '중앙과 사방', color: '노란색·갈색', num: '5·10', season: '환절기', job: '부동산·건축·농업·중개·행정' },
    metal: { dir: '서쪽', color: '흰색·금색', num: '4·9', season: '가을', job: '금융·기계·법조·의료·운송' },
    water: { dir: '북쪽', color: '검은색·남색', num: '1·6', season: '겨울', job: '무역·유통·IT·수산·연구' }
};

/* ★ v6.6: 오행 과다 시 실제로 나타나는 문제 — 단정형 */
const OHAENG_EXCESS_DIRECT = {
    wood: '밀어붙이는 힘이 세져 남의 속도를 기다리지 못한다.',
    fire: '감정이 먼저 튀어 말과 결정이 앞선다.',
    earth: '안정에 붙어 새 판을 놓치고 변화에 늦는다.',
    metal: '칼날이 서서 사람을 베고 원칙으로 관계를 끊는다.',
    water: '계산이 많아 결정을 미루고 흐름에 몸을 맡긴다.'
};

/* ★ v6.6: 새 공식 없이 기존 계산값만 재조합한 대운·세운 보강 문장 */
function expertDwRelation(result, cdw, tone = 0) {
    const names = ['년지', '월지', '일지', '시지'];
    const rels = [];
    const effects = [];
    const types = [];
    for (let i = 0; i < 4; i++) {
        if (i === 3 && result.hourKnown === false) continue;
        const t = checkJiJiRelation(cdw.jiIdx, result.pillars[i].jiIdx)
            || checkHyeongPaHae(cdw.jiIdx, result.pillars[i].jiIdx);
        if (!t) continue;
        rels.push(`${names[i]} ${HC_TYPE_KOR[t]}(${HC_HANJA[t]})`);
        types.push(t);
        if (!effects.includes(HC_EFFECT[t])) effects.push(HC_EFFECT[t]);
    }
    if (!rels.length) return '대운 지지와 원국 사이에는 합도 충도 없다. 판이 크게 뒤집히는 사건 없이 완만하게 간다.';
    const relTone = types.some(t => t !== 'hap') ? -1 : 1;
    const caveat = (tone > 0 && relTone < 0) || (tone < 0 && relTone > 0) ? '다만 ' : '';
    return `${caveat}대운 지지와 원국의 관계는 ${rels.join('·')}이다 — ${effects.join('. ')}.`;
}

function expertYearDensity(scan, cdw, nowYear) {
    const map = {};
    scan.filter(f => f.year >= Math.max(cdw.startYear, nowYear) && f.year <= cdw.endYear)
        .forEach(f => { (map[f.sipseong] = map[f.sipseong] || []).push(f.year); });
    const top = Object.entries(map).sort((a, b) => b[1].length - a[1].length)[0];
    if (!top || top[1].length < 3) return '';
    return `이 10년의 세운 십성은 ${top[0]} ${top[1].length}회(${top[1].join('·')}년)로 가장 몰린다. 같은 사건이 그 해마다 반복된다.`;
}

function expertTripleChung(result, scan, cdw, nowYear) {
    const years = scan.filter(f => f.year >= nowYear && f.chungWith.includes('일지')
        && checkJiJiRelation(f.jiIdx, cdw.jiIdx) === 'chung').map(f => f.year);
    if (!years.length) return '';
    return `대운·세운·일지가 동시에 충하는 해는 ${years.join('·')}년이다. 그 해에 이사·이직·관계 단절이 한꺼번에 온다.`;
}

/* ★ v6.7: 대운 차별화 — 대운 간지만 같고 명식이 다르면 문장이 달라지도록 용신·기신·원국 관계를 넣는다 */
function dwTone(result, dw) {
    const yd = result.yongshinData;
    const yong = yd.yongshinOhaeng;
    const gisin = getGisinOhaeng(result.dayGan, yd.isStrong, yd);
    const ganOh = GANS[dw.ganIdx].ohaeng;
    const jiOh = JIJIS[dw.jiIdx].ohaeng;
    const yongPos = [ganOh === yong, jiOh === yong].filter(Boolean).length;
    const gisinPos = [gisin.includes(ganOh), gisin.includes(jiOh)].filter(Boolean).length;
    if (yongPos === 2) return 1;
    if (yongPos === 1 && gisinPos === 0) return 1;
    if (gisinPos === 2) return -1;
    if (gisinPos === 1 && yongPos === 0) return -1;
    return 0;
}

/* ═══════════════════════════════════════════
   v9.0 통변 문장 계층 — 4등급 단일 판정
   계산값은 기존 엔진을 그대로 쓰고, 문장과 판정만 이 층에서 통일한다.
   ═══════════════════════════════════════════ */
const GRADE_META = {
    gil: {
        key: 'gil', label: '길(吉)', short: '길',
        summary: '순조롭게 발전할 수 있는 시기입니다.',
        action: '기회가 확인된 일은 미루지 말고 실행하되, 계약과 수익의 근거를 문서로 남겨야 합니다.',
        domains: {
            wealth: '재물은 들어오는 흐름을 확정하고 남는 자산으로 바꾸기에 적합합니다.',
            career: '직장·사업은 평가와 역할이 분명해지는 쪽으로 움직입니다.',
            relationship: '관계는 안정되고 약속이 구체화되기 쉬운 시기입니다.',
            health: '건강은 큰 무리 없이 지나가나 수면과 식사의 기준을 지켜야 합니다.',
            money: '현금 흐름이 안정되어 고정지출과 저축을 함께 점검하기 좋습니다.',
            academic: '자격·시험·학습은 계획을 지킬 때 결과가 남습니다.',
            luck: '소개와 후원이 실제 기회로 이어지기 쉬운 시기입니다.'
        }
    },
    ban: {
        key: 'ban', label: '반길반흉(半吉半凶)', short: '반길반흉',
        summary: '기회와 변수가 함께 오는 시기입니다.',
        action: '확장과 방어를 동시에 준비하고, 수익이 확인되기 전에는 지출과 책임을 늘리지 않아야 합니다.',
        domains: {
            wealth: '재물은 기회가 보이더라도 회수 조건과 지출 상한을 먼저 정해야 합니다.',
            career: '직장·사업은 역할이 늘어나는 만큼 책임 범위를 문서로 확인해야 합니다.',
            relationship: '관계는 가까워지지만 조건과 기대가 어긋날 수 있어 대화를 미루지 않아야 합니다.',
            health: '건강은 피로가 쌓이기 쉬우므로 일정과 수면을 먼저 조정해야 합니다.',
            money: '현금은 들어오는 만큼 나가기 쉬우니 고정지출을 먼저 줄여야 합니다.',
            academic: '학습은 성과가 갈리므로 범위를 좁히고 확인 학습을 늘려야 합니다.',
            luck: '인연은 늘지만 부탁과 이해관계가 섞이기 쉬우니 선을 분명히 해야 합니다.'
        }
    },
    pyeong: {
        key: 'pyeong', label: '평(平)', short: '평',
        summary: '큰 변동 없이 내실을 다지는 시기입니다.',
        action: '새 판을 벌이기보다 이미 가진 일을 정리하고, 다음 시기를 위한 조건을 갖추어야 합니다.',
        domains: {
            wealth: '재물은 크게 늘거나 줄기보다 현재 수입과 지출의 균형을 확인하는 쪽이 맞습니다.',
            career: '직장·사업은 큰 이동보다 맡은 일의 완성도와 기록을 높이는 데 집중해야 합니다.',
            relationship: '관계는 큰 사건 없이 유지되나 오래된 오해를 정리하기에 적합합니다.',
            health: '건강은 무리하지 않는 범위에서 규칙적인 관리가 필요합니다.',
            money: '현금은 현상 유지가 중심이므로 새로운 부채와 보증을 만들지 않아야 합니다.',
            academic: '학습은 기초를 다시 확인하고 자격과 기록을 정리하기에 적합합니다.',
            luck: '인연은 큰 변화 없이 이어지므로 오래된 관계의 신뢰를 회복하는 데 쓰여야 합니다.'
        }
    },
    hyung: {
        key: 'hyung', label: '흉(凶)', short: '흉',
        summary: '신중함과 방어가 필요한 시기입니다.',
        action: '확장과 투자를 멈추고, 건강·계약·현금을 지키는 쪽으로 순서를 정해야 합니다.',
        domains: {
            wealth: '재물은 손실을 막는 것이 먼저이므로 보증·투자·담보 확대를 피해야 합니다.',
            career: '직장·사업은 이동과 책임이 강제로 올 수 있어 계약서와 업무 범위를 먼저 확인해야 합니다.',
            relationship: '관계는 오해와 거리가 생기기 쉬우므로 금전 거래와 즉흥적인 결정을 피해야 합니다.',
            health: '건강은 과로와 수면 부족이 먼저 드러나므로 검진과 휴식을 우선해야 합니다.',
            money: '현금은 새는 지출을 막고 고정비를 줄이는 데 집중해야 합니다.',
            academic: '학습은 집중력이 흔들리기 쉬우므로 범위를 줄이고 마감을 앞당겨야 합니다.',
            luck: '인연은 부탁과 손실이 섞이기 쉬우므로 돈이 오가는 관계를 정리해야 합니다.'
        }
    }
};

function gradeFromScore(score) {
    if (score >= 3) return 'gil';
    if (score >= 1) return 'ban';
    if (score >= -1) return 'pyeong';
    return 'hyung';
}

function gradeMetaOf(grade) {
    return GRADE_META[grade] || GRADE_META.pyeong;
}

const YEAR_SIPSEONG_EVENT = {
    '비견': '내 몫과 명의가 중심에 서는 해입니다. 공동 비용과 지분을 먼저 정리해야 합니다.',
    '겁재': '돈과 사람이 같은 통로로 오가는 해입니다. 보증과 지인 투자 요청이 손실의 출발점이 됩니다.',
    '식신': '기술과 생산으로 결과물을 남기는 해입니다. 몸의 리듬과 식사 관리가 함께 요구됩니다.',
    '상관': '말과 재주가 드러나는 해입니다. 발언과 계약 문구가 관계와 평가를 가를 수 있습니다.',
    '편재': '변동수입과 외부 거래가 커지는 해입니다. 담보와 레버리지가 손실의 크기를 정합니다.',
    '정재': '고정수입과 계약이 중심이 되는 해입니다. 숫자가 확정된 일을 오래 유지하는 쪽이 유리합니다.',
    '편관': '책임과 압박이 먼저 들어오는 해입니다. 인사이동·관재·건강 문제를 함께 살펴야 합니다.',
    '정관': '직책·자격·평가가 문서로 확정되는 해입니다. 절차와 기록을 갖추는 사람이 인정을 받습니다.',
    '편인': '문서·기술·자격이 수입의 통로가 되는 해입니다. 확정되지 않은 제안은 시간을 잃게 합니다.',
    '정인': '배움·후원·자격이 뒤를 받치는 해입니다. 도움을 받되 결정과 서명은 직접 해야 합니다.'
};

const YEAR_SIPSEONG_CAUTION = {
    '비견': '내 몫과 명의가 문제로 떠오르는 해입니다. 공동 비용과 지분을 먼저 정리해야 합니다.',
    '겁재': '돈과 사람이 뒤섞여 손실이 생기기 쉬운 해입니다. 보증과 지인 투자 요청을 끊어야 합니다.',
    '식신': '기술과 생산의 결과가 늦어지기 쉬운 해입니다. 마감과 건강 관리를 함께 세워야 합니다.',
    '상관': '말과 재주가 구설로 번지기 쉬운 해입니다. 발언과 계약 문구를 줄여야 합니다.',
    '편재': '변동수입과 외부 거래에 지출이 앞서기 쉬운 해입니다. 담보와 확장을 멈춰야 합니다.',
    '정재': '고정수입과 계약의 조건이 흔들리기 쉬운 해입니다. 지출 상한과 계약서를 먼저 확인해야 합니다.',
    '편관': '책임과 압박이 강제로 들어오는 해입니다. 인사이동·관재·건강을 함께 대비해야 합니다.',
    '정관': '직책과 평가의 부담이 커지는 해입니다. 절차와 기록을 갖추어 책임 범위를 지켜야 합니다.',
    '편인': '문서와 자격 문제가 시간을 잡아먹기 쉬운 해입니다. 확정되지 않은 제안을 버려야 합니다.',
    '정인': '후원과 배움에 기대기 쉬운 해입니다. 도움을 받되 결정과 서명은 직접 해야 합니다.'
};

const YEAR_SIPSEONG_ACTION = {
    '비견': '공동 지출과 공동명의를 정리하고 내 몫을 숫자로 확정하십시오.',
    '겁재': '돈이 오가는 부탁은 거절하고 현금을 분리해 두십시오.',
    '식신': '완성할 결과물 하나를 정하고 과식과 음주를 줄이십시오.',
    '상관': '회의 발언과 술자리 말을 줄이고 계약서 문구를 직접 확인하십시오.',
    '편재': '수익의 절반을 현금으로 묶고 확장은 다음 해로 넘기십시오.',
    '정재': '고정수입을 자산으로 바꾸는 계약을 먼저 체결하십시오.',
    '편관': '계약서와 서류를 전부 검토하고 야근과 무리한 확장을 끊으십시오.',
    '정관': '맡은 역할의 범위를 문서로 정하고 사적 부탁을 정리하십시오.',
    '편인': '문서로 확정되지 않은 제안을 버리고 수면 시간을 고정하십시오.',
    '정인': '도움은 받되 결정과 서명은 직접 하고 자격을 실제 수입으로 연결하십시오.'
};

const YEAR_REL_POLITE = {
    hap: '서로 묶이는 힘이 생겨 계약과 관계가 오래 이어집니다. 다만 다른 곳으로 새는 지출을 함께 확인해야 합니다.',
    banhap: '기운이 절반만 모여 조건이 맞을 때 일이 커집니다. 조건과 정산 시점을 문서로 확인해야 합니다.',
    chung: '자리와 거처가 흔들려 이동과 교체가 생깁니다. 순서를 정해 처리하면 손실을 줄일 수 있습니다.',
    hyeong: '말과 서류에서 마찰이 생기고 관재·수술로 번질 수 있습니다. 법적 검토와 기록을 먼저 해야 합니다.',
    pa: '이미 정한 약속이 어긋나고 가까운 사이에서 신뢰가 약해집니다. 구두 약속을 문서로 바꿔야 합니다.',
    hae: '가까운 사람에게서 오해와 손실이 생깁니다. 금전 거래와 공동명의를 피해야 합니다.'
};

const YEAR_ELEMENT_POLITE = {
    produce: '세운 천간이 일간을 생조하므로 문서와 소개가 실제 기회로 이어지기 쉽습니다.',
    nourish: '세운 천간이 일간의 뿌리를 받쳐 주므로 가족과 거처가 결정을 뒷받침합니다.',
    same: '세운 천간이 일간과 같은 기운이므로 경쟁과 자존심이 앞서기 쉽습니다.',
    control: '일간이 세운 천간을 극하므로 일을 벌일수록 체력과 지출이 먼저 소모됩니다.',
    controlled: '세운 천간이 일간을 극하므로 상사의 지시와 일정 압박이 늘어납니다.'
};

function currentDaewoonForYear(dwList, year) {
    if (!Array.isArray(dwList) || !dwList.length) return null;
    if (year === getMyeongriYear()) return dwList.find(d => d.isCurrent) || null;
    return dwList.find(d => year >= d.startYear && year <= d.endYear) || null;
}

function dwGradeInfo(result, dw) {
    const scoreInfo = dwScore(result, dw);
    const grade = gradeFromScore(scoreInfo.score);
    return { ...scoreInfo, grade, meta: gradeMetaOf(grade) };
}

function yearRelationNarrative(sajuPillars, yearJiIdx, year, hourKnown = true) {
    const groups = [];
    const seen = {};
    const pillarNames = ['년지', '월지', '일지', '시지'];
    sajuPillars.forEach((p, i) => {
        if (!p || p.jiIdx === undefined) return;
        if (i === 3 && !hourKnown) return;
        const type = checkJiJiRelation(p.jiIdx, yearJiIdx)
            || checkHyeongPaHae(p.jiIdx, yearJiIdx)
            || checkBanhap(p.jiIdx, yearJiIdx);
        if (!type) return;
        const key = `${p.jiIdx}_${type}`;
        if (seen[key]) { seen[key].names.push(pillarNames[i]); return; }
        seen[key] = { type, names: [pillarNames[i]], ji: p.ji };
        groups.push(seen[key]);
    });
    return groups.map(g => {
        const yearJi = JIJIS[yearJiIdx];
        return {
            type: g.type,
            text: `${year}년 세운 지지 ${yearJi.name}(${yearJi.hangul})${josaOf(yearJi.hangul, '은')} ${g.names.join('·')} ${g.ji.name}(${g.ji.hangul})${josaOf(g.ji.hangul, '과')} ${HC_TYPE_KOR[g.type]}입니다. ${YEAR_REL_POLITE[g.type] || ''}`
        };
    });
}

function yearGradeInfo(sajuPillars, dayGanIdx, year, yearGanIdx, yearJiIdx, hourKnown = true, daewoon = null) {
    const dayGan = GANS[dayGanIdx];
    const yd = evaluateStrengthAndYongshin(dayGan, sajuPillars, hourKnown);
    const yong = yd.yongshinOhaeng;
    const hee = yd.heeshinOhaeng;
    const gisin = getGisinOhaeng(dayGan, yd.isStrong, yd);
    const ganOh = GANS[yearGanIdx].ohaeng;
    const jiOh = JIJIS[yearJiIdx].ohaeng;
    const sipseong = calcSipseong(dayGanIdx, yearGanIdx);
    const relations = yearRelationNarrative(sajuPillars, yearJiIdx, year, hourKnown);
    // ★ 패치 2순위 A: 점수 내역을 분리해 반환한다. 희신(받쳐 주는 기운)은 천간·지지마다 +1씩 반영한다(용신 +2보다 작게).
    // 희신 가산만으로는 등급이 바뀌지 않을 수 있으므로, 화면 모순은 B·C·D와 함께 풀린다.
    const sipseongScore = SIPSEONG_YEAR_SCORE[sipseong] || 0;
    let score = sipseongScore;
    let yongGiScore = 0;
    if (ganOh === yong) { score += 2; yongGiScore += 2; }
    else if (gisin.includes(ganOh)) { score -= 2; yongGiScore -= 2; }
    if (jiOh === yong) { score += 2; yongGiScore += 2; }
    else if (gisin.includes(jiOh)) { score -= 2; yongGiScore -= 2; }
    let heeScore = 0;
    if (ganOh === hee) { score += 1; heeScore += 1; }
    if (jiOh === hee) { score += 1; heeScore += 1; }
    let relScore = 0;
    relations.forEach(r => { const v = YEAR_REL_SCORE[r.type] || 0; relScore += v; score += v; });
    let dwInfo = null;
    let dwScoreAdj = 0;
    if (daewoon) {
        dwInfo = dwGradeInfo({ pillars: sajuPillars, dayGan, dayGanIdx, yongshinData: yd, hourKnown }, daewoon);
        if (dwInfo.grade === 'hyung') { score -= 1; dwScoreAdj = -1; }
        else if (dwInfo.grade === 'gil') { score += 1; dwScoreAdj = 1; }
    }
    const grade = gradeFromScore(score);
    return { score, grade, meta: gradeMetaOf(grade), yong, hee, gisin, sipseong, relations, dwInfo, scoreParts: { sipseong: sipseongScore, yongGi: yongGiScore, hee: heeScore, relations: relScore, daewoon: dwScoreAdj } };
}

function yearCategoryText(scoreInfo, key) {
    const meta = scoreInfo.meta;
    return meta.domains[key] || meta.domains.wealth;
}

function dwDomainNarrative(result, dw) {
    const info = dwGradeInfo(result, dw);
    const d = info.meta.domains;
    return `${d.wealth} ${d.career} ${d.relationship} ${d.health}`;
}

function dwTransitionText(result, dw) {
    const list = result.daewoonList || (result.daewoon && result.daewoon.daewoons) || [];
    const next = list[dw.index] || null;
    if (!next) return '다음 대운은 계산 범위에 없으므로 남은 기운을 정리하는 데 집중해야 합니다.';
    const nextInfo = dwGradeInfo(result, next);
    const nextGanji = `${GANS[next.ganIdx].name}${JIJIS[next.jiIdx].name}`;
    return `다음 ${next.index}대운 ${next.ganjiKor}(${nextGanji})의 판정은 ${nextInfo.meta.label}입니다. ${nextInfo.grade === 'hyung' ? '이 대운 후반에는 확장을 멈추고 현금과 건강을 먼저 정리해야 합니다.' : nextInfo.grade === 'gil' ? '이 대운 후반에는 다음 시기에 쓸 자격과 현금을 준비해야 합니다.' : '이 대운 후반에는 새 일을 줄이고 이미 가진 조건을 정리해야 합니다.'}`;
}

function dwScore(result, dw) {
    const yd = result.yongshinData;
    const yong = yd.yongshinOhaeng;
    const gisin = getGisinOhaeng(result.dayGan, yd.isStrong, yd);
    const ganOh = GANS[dw.ganIdx].ohaeng;
    const jiOh = JIJIS[dw.jiIdx].ohaeng;
    let score = 0;
    if (ganOh === yong) score += 2;
    else if (gisin.includes(ganOh)) score -= 2;
    if (jiOh === yong) score += 2;
    else if (gisin.includes(jiOh)) score -= 2;

    const names = ['년지', '월지', '일지', '시지'];
    const rels = [];
    const relScore = { hap: 1, banhap: 1, chung: -2, hyeong: -2, pa: -1, hae: -1 };
    for (let i = 0; i < 4; i++) {
        if (i === 3 && result.hourKnown === false) continue;
        const t = checkJiJiRelation(dw.jiIdx, result.pillars[i].jiIdx)
            || checkHyeongPaHae(dw.jiIdx, result.pillars[i].jiIdx);
        if (!t) continue;
        score += relScore[t] || 0;
        rels.push({
            type: t,
            label: `${names[i]} ${result.pillars[i].ji.name}(${result.pillars[i].ji.hangul}) ${HC_TYPE_KOR[t]}`
        });
    }
    return { score, yong, gisin, rels };
}

/* ★ v8.2: 대운의 결론은 하나만 낸다. 용신·기신과 원국 관계를 합산한 점수로
   성과/손실/중립을 먼저 확정하고, 반대 근거는 조건으로만 붙인다. */
function dwVerdictText(result, dw) {
    const info = dwGradeInfo(result, dw);
    const { score, yong, gisin, rels, meta } = info;
    const tag = `${dw.ganjiKor} 대운(${dw.startAge}~${dw.endAge}세)`;
    const yLb = ohaengLabel(yong);
    const gLb = gisin.map(ohaengLabel).join('·');
    const yJosa = josaOf(yLb, '이');
    const gJosa = josaOf(gLb, '이');
    const neg = rels.filter(r => r.type !== 'hap' && r.type !== 'banhap');
    const pos = rels.filter(r => r.type === 'hap' || r.type === 'banhap');
    const relSentence = rels.length
        ? `대운 지지와 원국의 관계는 ${rels.map(r => r.label).join(', ')}입니다.`
        : '대운 지지와 원국의 관계는 합·충·형·파·해가 없습니다.';
    const gPos = [];
    if (gisin.includes(GANS[dw.ganIdx].ohaeng)) gPos.push('천간');
    if (gisin.includes(JIJIS[dw.jiIdx].ohaeng)) gPos.push('지지');
    const yPos = [];
    if (GANS[dw.ganIdx].ohaeng === yong) yPos.push('천간');
    if (JIJIS[dw.jiIdx].ohaeng === yong) yPos.push('지지');

    const yongText = yPos.length
        ? (meta.key === 'hyung'
            ? `용신 ${yLb}${yJosa} ${yPos.join('·')}에 있으나`
            : `용신 ${yLb}${yJosa} ${yPos.join('·')}에 들어오고`)
        : `용신 ${yLb}의 직접 작용은 약하고`;
    const gisinText = gPos.length
        ? `기신 ${gLb}${gJosa} ${gPos.join('·')}에 붙고`
        : `기신 ${gLb}의 직접 작용은 약하고`;
    const evidence = `${yongText} ${gisinText} ${relSentence}`;

    if (meta.key === 'hyung') {
        const condition = pos.length
            ? `다만 ${pos.map(r => r.label).join(', ')}은 묶어 주는 힘으로 남지만, 이 10년의 손실 판정을 뒤집지는 못합니다.`
            : '손실을 줄이려면 확장을 멈추고 현금·건강·계약을 먼저 정리해야 합니다.';
        return `${tag}은 ${evidence} ${condition} 이 10년의 판정은 흉(凶)입니다.`;
    }

    if (meta.key === 'gil') {
        const condition = neg.length
            ? `다만 ${neg.map(r => r.label).join(', ')}은 변수로 남으므로, 수익이 확인되기 전에는 지출과 책임을 늘리지 않아야 합니다.`
            : '기회를 실행으로 옮기되, 계약과 수익의 근거를 문서로 남겨야 합니다.';
        return `${tag}은 ${evidence} ${condition} 이 10년의 판정은 길(吉)입니다.`;
    }

    const condition = meta.key === 'ban'
        ? '기회와 변수가 함께 있으므로, 새 일은 조건이 확인된 뒤에 시작하고 기존 책임은 줄여야 합니다.'
        : '큰 변동이 없는 대신 새 판을 벌이기보다 이미 가진 일을 정리해야 합니다.';
    return `${tag}은 ${evidence} ${condition} 이 10년의 판정은 ${meta.label}입니다.`;
}

function dwFitText(result, dw) {
    const yd = result.yongshinData;
    const yong = yd.yongshinOhaeng;
    const gisin = getGisinOhaeng(result.dayGan, yd.isStrong, yd);
    const ganOh = GANS[dw.ganIdx].ohaeng;
    const jiOh = JIJIS[dw.jiIdx].ohaeng;
    const yongPos = [];
    if (ganOh === yong) yongPos.push('천간');
    if (jiOh === yong) yongPos.push('지지');
    const gisinPos = [];
    if (gisin.includes(ganOh)) gisinPos.push('천간');
    if (gisin.includes(jiOh)) gisinPos.push('지지');
    const yongLb = ohaengLabel(yong);
    if (yongPos.length === 2) return `대운 천간과 지지가 모두 용신 ${yongLb}이다. 이 10년은 돈과 자리가 열리고 막힌 일이 풀린다.`;
    if (yongPos.length === 1 && gisinPos.length === 0) return `대운 ${yongPos[0]}에 용신 ${yongLb}${josaOf(yongLb, '이')} 들어온다. 그 기운을 쓰는 일과 사람에서 돈과 자리가 나온다.`;
    if (gisinPos.length === 2) return `대운 천간과 지지가 모두 기신 ${gisin.map(ohaengLabel).join('·')}이다. 이 10년은 벌인 일이 새고 몸이 먼저 상한다.`;
    if (gisinPos.length === 1 && yongPos.length === 0) {
        const one = gisin.includes(ganOh) ? ganOh : jiOh;
        return `대운 ${gisinPos[0]}에 기신 ${ohaengLabel(one)}${josaOf(ohaengLabel(one), '이')} 붙는다. 그 기운이 도는 동안 손실과 압박이 몰린다.`;
    }
    if (yongPos.length && gisinPos.length) return `대운에 용신 ${yongLb}${josaOf(yongLb, '과')} 기신이 섞였다. 좋은 해와 나쁜 해가 갈려 판이 한 번씩 뒤집힌다.`;
    return '대운 간지가 용신도 기신도 아니다. 판이 크게 바뀌지 않고 현상 유지로 간다.';
}

function dwBongiText(result, dw) {
    const s = calcSipseong(result.dayGanIdx, JI_BONGI[dw.jiIdx]);
    return `대운 지지의 본기 십성은 ${s}입니다. ${DW_BONGI_READ[s] || ''}`;
}

function daewoonDeepText(result, dw) {
    return `${dwVerdictText(result, dw)} ${dwBongiText(result, dw)} ${dwDomainNarrative(result, dw)}`;
}

/* ═══════════════════════════════════════════
   ★ v7.2: 대운 전용 서술
   - 통변 ③·십성 해설·12운성·월운과 같은 문장을 쓰지 않는다.
   - 대운 간지·나이 구간·연도·원국 지지 관계·본기 십성을 그 구간의 숫자로 직접 붙인다.
   ═══════════════════════════════════════════ */
const DW_STEM_PHASE = {
    '비견': '초반 5년은 내 이름과 몫이 사회적으로 드러나는 분위기입니다. 실적과 명의를 직접 챙기고 공동 지분은 먼저 정리해야 합니다.',
    '겁재': '초반 5년은 돈과 사람이 함께 움직이는 분위기입니다. 보증과 지인 투자 요청을 끊고 현금을 분리해야 합니다.',
    '식신': '초반 5년은 기술과 생산의 결과가 평가받는 분위기입니다. 결과물을 하나씩 완성하고 몸의 리듬을 지켜야 합니다.',
    '상관': '초반 5년은 말과 재주가 드러나는 분위기입니다. 발언과 계약 문구를 줄이고 기록을 남겨야 합니다.',
    '편재': '초반 5년은 외부 거래와 변동수입이 커지는 분위기입니다. 확장보다 회수 조건과 현금 비중을 먼저 정해야 합니다.',
    '정재': '초반 5년은 고정수입과 계약이 중심이 되는 분위기입니다. 숫자가 확정된 일을 오래 유지하는 쪽이 유리합니다.',
    '편관': '초반 5년은 책임과 압박이 먼저 들어오는 분위기입니다. 업무 범위와 건강을 먼저 점검해야 합니다.',
    '정관': '초반 5년은 직책과 자격이 문서로 평가받는 분위기입니다. 절차와 기록을 갖추어야 인정이 오래갑니다.',
    '편인': '초반 5년은 문서와 기술이 수입의 통로가 되는 분위기입니다. 확정되지 않은 제안을 줄이고 전문성을 좁혀야 합니다.',
    '정인': '초반 5년은 배움·자격·후원이 사회적 의제로 떠오르는 분위기입니다. 도움을 받되 결정과 서명은 직접 해야 합니다.'
};
const DW_BRANCH_PHASE = {
    '비견': '후반 5년은 내 몫과 명의가 생활 조건으로 굳어지는 환경입니다. 공동 비용을 정리하고 내 자리를 문서로 확정해야 합니다.',
    '겁재': '후반 5년은 사람과 돈이 뒤섞이는 환경입니다. 지인과의 금전 거래를 끊고 고정지출을 줄여야 합니다.',
    '식신': '후반 5년은 만든 결과물이 실제 수입과 생활을 지탱하는 환경입니다. 완성도와 건강 관리를 함께 챙겨야 합니다.',
    '상관': '후반 5년은 말과 재주가 관계의 길이를 정하는 환경입니다. 윗사람과의 마찰을 줄이고 문서를 남겨야 합니다.',
    '편재': '후반 5년은 외부 판과 변동수입이 생활에 직접 닿는 환경입니다. 담보와 레버리지를 늘리지 않아야 합니다.',
    '정재': '후반 5년은 고정수입과 자산이 생활의 중심이 되는 환경입니다. 계약 조건과 유지비를 확인해야 합니다.',
    '편관': '후반 5년은 책임과 압박이 실제 생활을 누르는 환경입니다. 인사이동과 건강 문제를 함께 대비해야 합니다.',
    '정관': '후반 5년은 직책과 평가가 생활의 기준이 되는 환경입니다. 맡은 역할의 범위를 문서로 남겨야 합니다.',
    '편인': '후반 5년은 문서와 기술이 실제 자산이 되는 환경입니다. 검증되지 않은 제안을 버리고 하나를 깊게 파야 합니다.',
    '정인': '후반 5년은 배움과 후원이 생활의 배경이 되는 환경입니다. 의존을 줄이고 자격을 수입으로 연결해야 합니다.'
};
const DW_REL_EFFECT = {
    'hap': '묶인 인연이 오래 이어집니다.',
    'banhap': '기운이 절반만 모여 조건이 맞을 때 일이 커집니다.',
    'chung': '자리와 거처가 한 번 흔들립니다.',
    'hyeong': '같은 문제가 반복되어 말과 서류에서 마찰이 생깁니다.',
    'pa': '가까운 사이에서 신뢰가 약해집니다.',
    'hae': '뒤에서 새는 손실과 오해가 반복됩니다.'
};
const DW_BONGI_READ = {
    '비견': '내 몫과 명의를 직접 챙기는 자리입니다.',
    '겁재': '돈과 사람이 같은 통로로 오가는 자리입니다.',
    '식신': '결과물이 수입의 근거가 되는 자리입니다.',
    '상관': '말과 재주가 수입의 통로가 되는 자리입니다.',
    '편재': '변동수입과 외부 거래가 중심이 되는 자리입니다.',
    '정재': '숫자가 확정된 수입이 중심이 되는 자리입니다.',
    '편관': '책임과 압박을 먼저 떠안는 자리입니다.',
    '정관': '직책과 자격이 수입의 근거가 되는 자리입니다.',
    '편인': '문서와 기술이 자산이 되는 자리입니다.',
    '정인': '배움과 후원이 수입의 통로가 되는 자리입니다.'
};

function dwFitTextDW(result, dw) {
    const yd = result.yongshinData;
    const yong = yd.yongshinOhaeng;
    const gisin = getGisinOhaeng(result.dayGan, yd.isStrong, yd);
    const ganOh = GANS[dw.ganIdx].ohaeng;
    const jiOh = JIJIS[dw.jiIdx].ohaeng;
    const yPos = [];
    if (ganOh === yong) yPos.push('천간');
    if (jiOh === yong) yPos.push('지지');
    const gPos = [];
    if (gisin.includes(ganOh)) gPos.push('천간');
    if (gisin.includes(jiOh)) gPos.push('지지');
    const yLb = ohaengLabel(yong);
    const gLb = gisin.map(ohaengLabel).join('·');
    const tag = `${dw.ganjiKor} 대운(${dw.startAge}~${dw.endAge}세)`;
    if (yPos.length === 2) return `${tag}은 용신 ${yLb}${josaOf(yLb, '이')} 천간과 지지에 모두 들어온 구간이다. 막혀 있던 돈과 자리가 이 10년에 열린다.`;
    if (yPos.length === 1 && gPos.length === 0) {
        return `${tag}은 용신 ${yLb}${josaOf(yLb, '이')} ${yPos[0]} 한 자리에만 들어온 구간이다. ${yPos[0] === '천간' ? '겉으로 드러난 직함과 대외 활동' : '실제 거처와 생활 조건'}에서 성과가 나고, 나머지 쪽은 현상 유지다.`;
    }
    if (gPos.length === 2) return `${tag}은 기신 ${gLb}${josaOf(gLb, '이')} 천간과 지지에 모두 붙은 구간이다. 번 돈이 새고 몸이 먼저 상하는 10년이다.`;
    if (gPos.length === 1 && yPos.length === 0) {
        const one = gPos[0] === '천간' ? ganOh : jiOh;
        return `${tag}은 기신 ${ohaengLabel(one)}가 ${gPos[0]}에 붙은 구간이다. 손실이 ${gPos[0] === '천간' ? '평판과 대외 활동' : '거처와 가족'} 쪽에서 먼저 난다.`;
    }
    if (yPos.length && gPos.length) return `${tag}은 용신 ${yLb}${josaOf(yLb, '과')} 기신 ${gLb}${josaOf(gLb, '이')} 섞인 구간이다. 성과와 손실의 조건이 갈리고, 어느 쪽이 이기는지는 원국의 합충이 정한다.`;
    return `${tag}은 간지가 용신도 기신도 아닌 중립 구간이다. 큰 변곡 없이 원국 구조대로 흘러간다.`;
}

function dwRelationDW(result, dw, tone = 0) {
    const names = ['년지', '월지', '일지', '시지'];
    const rels = [];
    const effects = [];
    const types = [];
    for (let i = 0; i < 4; i++) {
        if (i === 3 && result.hourKnown === false) continue;
        const p = result.pillars[i];
        const t = checkJiJiRelation(dw.jiIdx, p.jiIdx) || checkHyeongPaHae(dw.jiIdx, p.jiIdx);
        if (!t) continue;
        rels.push(`${names[i]} ${p.ji.name}(${p.ji.hangul}) ${HC_TYPE_KOR[t]}`);
        types.push(t);
        if (!effects.includes(DW_REL_EFFECT[t])) effects.push(DW_REL_EFFECT[t]);
    }
    if (!rels.length) return `원국의 관계는 합도 충도 없다. 대운 지지 ${JIJIS[dw.jiIdx].hangul}가 네 자리 어디와도 합·충·형·파·해를 만들지 않아 이 10년은 원국 구조 그대로 간다.`;
    const relTone = types.some(t => t !== 'hap') ? -1 : 1;
    const caveat = (tone > 0 && relTone < 0) || (tone < 0 && relTone > 0) ? '다만 ' : '';
    return `${caveat}원국의 관계는 ${rels.join(', ')}이다. ${effects.join(' ')}`;
}

function dwBongiDW(result, dw) {
    const s = calcSipseong(result.dayGanIdx, JI_BONGI[dw.jiIdx]);
    return `지지 ${JIJIS[dw.jiIdx].name}(${JIJIS[dw.jiIdx].hangul})의 본기 십성은 ${s}이다. ${DW_BONGI_READ[s] || ''}`;
}

/* 대운 타임라인 설명 — 이 10년의 숫자(나이·연도·횟수)와 원국 관계로만 조립한다. */
function generateDaewoonDescV2(dw, result) {
    const info = dwGradeInfo(result, dw);
    const branchSip = calcSipseong(result.dayGanIdx, JI_BONGI[dw.jiIdx]);
    const remain = Math.max(0, dw.endYear - getMyeongriYear());
    const stemPhase = DW_STEM_PHASE[dw.sipseong] || '';
    const branchPhase = DW_BRANCH_PHASE[branchSip] || '';
    const transition = dwTransitionText(result, dw);
    return `${stemPhase} ${branchPhase} ${dwVerdictText(result, dw)} ${dwDomainNarrative(result, dw)} ${transition} 이 대운은 ${remain ? `${remain}년 남았습니다.` : '올해로 끝납니다.'}`;
}

/* ═══════════════════════════════════════════
   v9.0 원국·성격·대운·세운 통변 문장
   - 일간·월지·일지·최다 십성·부족 오행의 다섯 축만 사용한다.
   - 판정은 길·반길반흉·평·흉 네 등급으로 고정하고, 세부 영역은 같은 등급의 문장만 쓴다.
   ═══════════════════════════════════════════ */
const DAY_GAN_NARRATIVE = {
    '甲': { core: '한번 정한 방향을 끝까지 밀고 나가는 추진력이 있습니다.', strength: '장기 과제를 끝까지 완수하는 집중력', habit: '혼자 짊어지려는 습관', work: '기획·건설·장기 프로젝트', relation: '관계에서도 주도권을 잡으려 하므로 상대의 속도를 기다려야 합니다.' },
    '乙': { core: '정면보다 틈을 찾아 유연하게 파고드는 적응력이 있습니다.', strength: '사람과 환경을 읽는 섬세한 관찰력', habit: '결론을 미루고 눈치를 보는 습관', work: '상담·기획·디자인·중개', relation: '상대에게 맞추다가 속마음을 늦게 꺼내므로 요구를 먼저 말해야 합니다.' },
    '丙': { core: '감정과 의사를 밝게 드러내 사람을 움직이는 힘이 있습니다.', strength: '사람 앞에서 방향을 제시하는 표현력', habit: '시작은 빠르나 마무리가 약한 습관', work: '영업·방송·교육·서비스', relation: '호감을 빠르게 만들지만 약속을 가볍게 던지지 않도록 말의 무게를 지켜야 합니다.' },
    '丁': { core: '좁은 범위를 정확히 비추며 끝까지 파고드는 집중력이 있습니다.', strength: '정밀한 판단과 손기술', habit: '의심을 확인 없이 결론으로 굳히는 습관', work: '의료·연구·기술·디자인', relation: '좋아하면 오래 보지만 배신을 확인하면 관계를 단번에 정리하므로 대화를 먼저 해야 합니다.' },
    '戊': { core: '쉽게 움직이지 않고 한번 자리를 잡으면 버티는 힘이 있습니다.', strength: '조직과 사람을 안정시키는 관리력', habit: '변화를 거부하고 결정을 미루는 습관', work: '부동산·행정·건설·관리', relation: '표현이 적어 상대가 마음을 확인하기 어려우므로 말로 설명해야 합니다.' },
    '己': { core: '실속과 조건을 세밀하게 계산하는 현실 감각이 있습니다.', strength: '거래와 관리에서 놓치지 않는 꼼꼼함', habit: '손해를 피하려다 인연까지 계산하는 습관', work: '회계·유통·부동산·서비스', relation: '조건을 먼저 보므로 관계에서도 생활 기준을 솔직하게 합의해야 합니다.' },
    '庚': { core: '옳고 그름을 빠르게 자르고 결론을 내는 결단력이 있습니다.', strength: '위기에서 방향을 정하는 실행력', habit: '확인 없이 말로 사람을 베는 습관', work: '법조·금융·기계·군경', relation: '직설적인 말이 상대를 밀어내므로 결론 전에 한 번 더 확인해야 합니다.' },
    '辛': { core: '기준을 높게 세우고 품질을 끝까지 끌어올리는 완벽주의가 있습니다.', strength: '디테일과 품질을 지키는 기준', habit: '비판이 습관이 되어 사람을 지치게 하는 점', work: '의료·금융·미용·정밀기술', relation: '상대를 오래 관찰하고 점수를 매기므로 기대를 말로 내려놓아야 합니다.' },
    '壬': { core: '큰 흐름을 읽고 사람과 자원을 연결하는 포용력이 있습니다.', strength: '정보와 사람을 잇는 기획력', habit: '경계 없이 시간과 자원을 내주는 습관', work: '무역·유통·기획·플랫폼', relation: '관계를 넓게 열어 두어 경계가 흐려지므로 중요한 관계에는 우선순위를 정해야 합니다.' },
    '癸': { core: '소리 없이 관찰하고 필요한 순간에 정확히 움직이는 직관이 있습니다.', strength: '분석과 관찰로 위험을 먼저 감지하는 능력', habit: '생각이 많아 결정을 미루는 습관', work: '연구·분석·의료·IT', relation: '의심이 앞서 마음을 닫으므로 확인하기 전에 단정하지 않아야 합니다.' }
};

const MONTH_NARRATIVE = {
    0: { env: '한겨울의 차가운 물이 중심인 환경입니다.', social: '감정을 드러내기보다 분석과 준비로 신뢰를 얻는 방식이 맞습니다.', field: '연구·금융·IT·수산', risk: '속마음을 늦게 꺼내 관계에서 오해를 만들 수 있습니다.' },
    1: { env: '늦겨울의 얼어붙은 밭과 같은 환경입니다.', social: '검소함과 인내로 기반을 다지는 방식이 맞습니다.', field: '건설·농업·의료·물류', risk: '참는 것이 습관이 되어 필요한 요구를 미룰 수 있습니다.' },
    2: { env: '이른 봄의 나무가 뻗는 환경입니다.', social: '새 일을 시작하고 사람을 이끄는 방식이 맞습니다.', field: '개척·영업·교육·건설', risk: '속도를 내다 주변의 준비를 기다리지 않을 수 있습니다.' },
    3: { env: '봄의 풀이 부드럽게 자라는 환경입니다.', social: '관계와 감각을 살려 사람을 편하게 만드는 방식이 맞습니다.', field: '디자인·교육·상담·서비스', risk: '눈치를 보다 결정을 남에게 미룰 수 있습니다.' },
    4: { env: '환절기의 습한 흙과 같은 환경입니다.', social: '정리와 관리로 오래된 기반을 지키는 방식이 맞습니다.', field: '부동산·유통·행정·물류', risk: '보수적인 판단이 새 기회를 늦출 수 있습니다.' },
    5: { env: '초여름의 불이 오르는 환경입니다.', social: '말과 추진력으로 사람을 움직이는 방식이 맞습니다.', field: '영업·방송·기술·법조', risk: '감정이 앞서 말이 관계를 상하게 할 수 있습니다.' },
    6: { env: '한여름의 강한 불이 중심인 환경입니다.', social: '드러나는 자리에서 성과를 내는 방식이 맞습니다.', field: '예술·방송·서비스·스포츠', risk: '인정받지 못하면 쉽게 지치고 예민해질 수 있습니다.' },
    7: { env: '늦여름의 습한 흙과 같은 환경입니다.', social: '인내와 조율로 사람 사이를 정리하는 방식이 맞습니다.', field: '요식·의료·복지·유통', risk: '감정을 늦게 꺼내 한 번에 폭발할 수 있습니다.' },
    8: { env: '초가을의 단단한 쇠가 중심인 환경입니다.', social: '규칙과 절차를 세워 실력을 증명하는 방식이 맞습니다.', field: '금융·기계·법·군경', risk: '기준이 강해 사람을 몰아세울 수 있습니다.' },
    9: { env: '가을의 맑은 쇠와 같은 환경입니다.', social: '정확한 기준과 품질로 신뢰를 얻는 방식이 맞습니다.', field: '의료·금융·회계·미용', risk: '완벽을 요구하다 관계가 건조해질 수 있습니다.' },
    10: { env: '늦가을의 마른 흙과 같은 환경입니다.', social: '전통과 책임을 지키며 자리를 지키는 방식이 맞습니다.', field: '법·행정·부동산·교육', risk: '책임을 혼자 떠안아 변화를 늦출 수 있습니다.' },
    11: { env: '초겨울의 물이 흐르는 환경입니다.', social: '이동과 정보를 활용해 판을 넓히는 방식이 맞습니다.', field: '무역·여행·영업·기획', risk: '흐름을 따라가다 중심을 잃을 수 있습니다.' }
};

const ILJI_NARRATIVE = {
    '비견': '배우자궁과 내면에서는 내 몫과 결정권을 먼저 세우려 합니다. 가까운 사이일수록 역할과 비용을 문서로 정해야 합니다.',
    '겁재': '배우자궁과 내면에서는 사람과 돈이 뒤섞이기 쉽습니다. 관계에서도 금전 거래와 공동 지출의 경계를 분명히 해야 합니다.',
    '식신': '배우자궁과 내면에서는 편안함과 생활의 안정을 중시합니다. 함께 먹고 쉬는 리듬이 맞는지가 관계의 오래감을 정합니다.',
    '상관': '배우자궁과 내면에서는 말과 표현이 앞섭니다. 상대를 고치려 하기보다 요구를 정확히 말해야 관계가 유지됩니다.',
    '편재': '배우자궁과 내면에서는 바깥 활동과 변화를 원합니다. 관계의 자유와 책임 범위를 처음부터 합의해야 합니다.',
    '정재': '배우자궁과 내면에서는 안정과 생활 조건을 중시합니다. 약속과 돈의 기준이 분명할 때 관계가 오래갑니다.',
    '편관': '배우자궁과 내면에서는 책임과 긴장이 먼저 느껴집니다. 상대를 통제하려는 습관을 줄여야 관계가 편해집니다.',
    '정관': '배우자궁과 내면에서는 예의와 역할을 중시합니다. 원칙을 지키되 상대의 사정을 함께 들어야 합니다.',
    '편인': '배우자궁과 내면에서는 혼자만의 시간과 깊은 이해를 원합니다. 생각을 말로 확인하지 않으면 오해가 쌓입니다.',
    '정인': '배우자궁과 내면에서는 돌봄과 인정을 중시합니다. 도움을 받는 것과 결정을 맡기는 것을 구분해야 합니다.'
};

const SIPSEONG_NARRATIVE = {
    '비견': { strength: '내 몫을 끝까지 지키는 독립심', caution: '공동 비용을 나중에 정리하는 습관', work: '전문직·1인 사업·프리랜서', group: '비겁' },
    '겁재': { strength: '경쟁 속에서 판을 키우는 추진력', caution: '보증과 지인 투자 요청을 가볍게 받는 습관', work: '영업·중개·유통·이벤트', group: '비겁' },
    '식신': { strength: '결과물을 끝까지 만드는 실무 능력', caution: '편한 쪽으로 흘러 마감을 놓치는 습관', work: '기술·요식·창작·교육', group: '식상' },
    '상관': { strength: '말과 재주로 사람을 설득하는 표현력', caution: '회의와 술자리에서 말이 앞서는 습관', work: '강의·방송·마케팅·영업', group: '식상' },
    '편재': { strength: '기회를 포착해 판을 키우는 사업 감각', caution: '수익보다 지출과 확장이 앞서는 습관', work: '사업·중개·투자·플랫폼', group: '재성' },
    '정재': { strength: '숫자와 약속을 정확히 관리하는 능력', caution: '안정에 붙어 더 큰 기회를 미루는 습관', work: '회계·금융·유통·관리', group: '재성' },
    '편관': { strength: '압박 속에서 책임을 끝까지 버티는 힘', caution: '몸의 신호를 무시하고 야근으로 버티는 습관', work: '군경·법조·외과·감사', group: '관성' },
    '정관': { strength: '절차와 역할을 지켜 신뢰를 쌓는 능력', caution: '거절하지 못해 책임을 혼자 떠안는 습관', work: '공직·관리·교육·금융', group: '관성' },
    '편인': { strength: '남이 보지 않는 영역을 파고드는 분석력', caution: '확정되지 않은 제안을 오래 붙드는 습관', work: '연구·IT·분석·특수기술', group: '인성' },
    '정인': { strength: '배움과 문서를 실제 자격으로 바꾸는 능력', caution: '보호와 후원에 기대어 결정을 미루는 습관', work: '교육·상담·의료·행정', group: '인성' }
};

const OHAENG_LACK_NARRATIVE = {
    wood: { lack: '시작한 일을 끝까지 밀고 나가는 힘이 약합니다.', action: '작은 목표를 하나 정해 끝낸 뒤 다음 일을 시작하십시오.' },
    fire: { lack: '표현과 의욕이 줄어 좋은 기회를 말하지 못하고 흘립니다.', action: '결정을 미루지 말고 하루 안에 의사를 밝히십시오.' },
    earth: { lack: '중간을 잇는 힘이 약해 벌인 일이 흐지부지 끝납니다.', action: '거처와 수입원을 하나로 고정하고 마감일을 정하십시오.' },
    metal: { lack: '결정을 미루고 기준이 흔들려 신뢰를 잃기 쉽습니다.', action: '판단 기준을 세 줄로 적고 그 밖의 부탁은 거절하십시오.' },
    water: { lack: '직관이 흔들려 남의 말에 휘둘리고 불안이 커집니다.', action: '결정 기한을 정하고 정보를 확인한 뒤 움직이십시오.' }
};

const OHAENG_EXCESS_NARRATIVE = {
    wood: { excess: '밀어붙이는 힘이 세져 다른 사람의 속도를 기다리지 못합니다.', action: '새 일을 벌이기보다 하나를 끝내는 데 집중하십시오.' },
    fire: { excess: '감정과 표현이 앞서 말과 결정이 빨라집니다.', action: '결정 전에 하루를 두고 수면과 혈압을 먼저 관리하십시오.' },
    earth: { excess: '안정에 붙어 변화를 늦게 받아들입니다.', action: '고정비와 거처를 점검하고 작은 변화를 먼저 허용하십시오.' },
    metal: { excess: '기준이 강해 사람을 베고 관계를 끊기 쉽습니다.', action: '말투를 한 단계 낮추고 비판 전에 사실을 확인하십시오.' },
    water: { excess: '생각이 많아 결정을 미루고 흐름에 몸을 맡깁니다.', action: '결정 기한을 정하고 냉수와 과음을 줄이십시오.' }
};

function buildCoreNarrative(result) {
    const P = result.pillars;
    const yd = result.yongshinData;
    const dayGan = result.dayGan;
    const counts = getSipseongCounts(result).counts;
    const topSip = Object.keys(counts).sort((a, b) => (counts[b] || 0) - (counts[a] || 0))[0] || '비견';
    const topCount = counts[topSip] || 0;
    const totalChars = result.hourKnown === false ? 6 : 8;
    const day = DAY_GAN_NARRATIVE[dayGan.name] || DAY_GAN_NARRATIVE['甲'];
    const month = MONTH_NARRATIVE[P[1].jiIdx] || MONTH_NARRATIVE[0];
    const iljiSip = calcSipseong(result.dayGanIdx, JI_BONGI[P[2].jiIdx]);
    const ilji = ILJI_NARRATIVE[iljiSip] || ILJI_NARRATIVE['비견'];
    const top = SIPSEONG_NARRATIVE[topSip] || SIPSEONG_NARRATIVE['비견'];
    const order = ['wood', 'fire', 'earth', 'metal', 'water'];
    const least = order.slice().sort((a, b) => (result.ohaengCount[a] || 0) - (result.ohaengCount[b] || 0))[0];
    const lack = OHAENG_LACK_NARRATIVE[least] || OHAENG_LACK_NARRATIVE.earth;
    const dom = yd.dominantOhaeng || order.slice().sort((a, b) => (result.ohaengCount[b] || 0) - (result.ohaengCount[a] || 0))[0];
    const domCount = result.ohaengCount[dom] || 0;
    const excess = OHAENG_EXCESS_NARRATIVE[dom] || OHAENG_EXCESS_NARRATIVE.earth;
    const sanggwan = counts['상관'] || 0;
    const gwan = (counts['정관'] || 0) + (counts['편관'] || 0);
    void sanggwan; void gwan;   /* ★ v12.1: 사회 역할은 아래 CAREER_MODE(격국)로 정한다 */
    /* ★ v12.1: 사회 역할은 격국이 정한다 — 격국 문장과 직업 문장이 어긋나지 않게. */
    const CAREER_MODE = {
        '정관격(正官格)': '조직형', '정인격(正印格)': '조직형', '정재격(正財格)': '조직 관리형',
        '건록격(建禄格)': '조직 내 자율형', '양인격(羊刃格)': '현장 전문형',
        '칠살격(七殺格)': '책임·지휘형', '월겁격(月劫格)': '자립형',
        '식신격(食神格)': '전문 실무형', '상관격(傷官格)': '전문·독립형',
        '편재격(偏財格)': '사업·판 짜기형', '편인격(偏印格)': '특수 기술형'
    };
    const isOrg = ['정관격(正官格)', '정인격(正印格)', '정재격(正財格)'].includes(result.gyeokguk);
    const careerMode = CAREER_MODE[result.gyeokguk] || '전문·독립형';
    const gk = GYEOKGUK_DEEP[result.gyeokguk] || { field: '' };
    const field = [gk.field, month.field].filter(Boolean).join('·');
    const career = `${careerMode}입니다. ${top.work} 분야와 ${field} 계열이 맞습니다.`;
    const attitude = `${top.caution}을 줄이고, ${lack.action}`;
    const summary = `${day.core} 실질적인 강점은 ${top.strength}이고, 보완할 습관은 ${top.caution}입니다.`;
    return {
        dayGan, day, month, ilji, iljiSip, top, topSip, topCount, totalChars,
        least, lack, dom, domCount, excess, careerMode, isOrg, field, career, attitude, summary,
        counts, yd
    };
}

function buildCharacterProfile(result) {
    const p = buildCoreNarrative(result);
    const surf = pickSurfaceSipseong(result);
    const inner = pickInnerSipseong(result);
    const html = `<p><strong>① 일간의 기본 성향</strong><br>명식은 ${result.pillars.map(q => q.gan.name + q.ji.name).join(' ')}이며 ${result.solarDate.year}-${String(result.solarDate.month).padStart(2, '0')}-${String(result.solarDate.day).padStart(2, '0')} ${result.gender === 'female' ? '여명' : '남명'}입니다. 일간은 ${p.dayGan.name}(${p.dayGan.hangul})입니다. ${p.day.core} 강점은 ${p.day.strength}이고, 보완할 습관은 ${p.day.habit}입니다.</p>`
        + `<p><strong>② 월지와 격국의 사회적 무기</strong><br>월지 ${result.pillars[1].ji.name}(${result.pillars[1].ji.hangul})${josaOf(result.pillars[1].ji.hangul, '은')} ${p.month.env} ${p.month.social} 격국은 ${result.gyeokguk}이며, ${p.career}</p>`
        + `<p><strong>③ 일지의 내면과 배우자궁</strong><br>${p.ilji} ${p.day.relation}</p>`
        + `<p><strong>④ 최다 십성과 부족 오행</strong><br>가장 발달한 십성은 ${p.topSip} ${p.topCount}자입니다. ${p.top.strength}이 강점이고, ${p.top.caution}을 보완해야 합니다. 부족한 오행은 ${ohaengLabel(p.least)}이며 ${p.lack.lack} ${p.attitude}</p>`
        + `<p><strong>겉과 속</strong><br>${surfaceInnerText(surf, inner, { polite: true })}</p>`;
    return {
        html,
        signature: `${p.topSip}|${p.topCount}|${p.iljiSip}|${p.least}`,
        fingerprint: `일간 ${p.dayGan.name} · ${p.yd.strengthText} ${p.yd.score}점 · 용신 ${p.yd.yongshin}`,
        ilju: `${result.pillars[2].gan.name}${result.pillars[2].ji.name}`,
        axis: { topSip: p.topSip, least: p.least, iljiSip: p.iljiSip, season: CHAR_SEASON[result.pillars[1].jiIdx], surface: surf, inner, patterns: detectPatterns(result) }
    };
}

function yearBrief(f) {
    if (!f) return '';
    return `${f.year}년 ${f.ganjiKor} 세운이며 십성은 ${f.sipseong}입니다. 판정은 ${f.gradeLabel}입니다. ${YEAR_SIPSEONG_EVENT[f.sipseong] || ''}`;
}

function buildExpertReading(result, currentFortune) {
    const p = buildCoreNarrative(result);
    const P = result.pillars;
    const yd = result.yongshinData;
    const nowYear = getMyeongriYear();
    const dwList = result.daewoon.daewoons;
    const cdw = currentDaewoonForYear(dwList, nowYear);
    if (!cdw) {
        const reason = (nowYear < dwList[0].startYear || (nowYear === getMyeongriYear() && new Date() < dwList[0].startDate)) ? '아직 첫 대운이 시작되지 않았습니다.' : '현재 연도가 계산된 대운 범위를 벗어났습니다.';
        return '<p>' + reason + ' 원국과 세운을 중심으로 살펴보십시오.</p>' +
            '<p>원국 관계: ' + (result.hyeongchungDetails || []).map(d=>d.a+'·'+d.b+' '+HC_TYPE_KOR[d.type]).join(' · ') + '</p>' +
            buildCharacterProfile(result).html;
    }
    const cdwInfo = dwGradeInfo(result, cdw);
    const scan = generateAllFortunes(P, result.dayGanIdx, result.dayPillar.jiIdx, result.solarDate.year,
        nowYear, 3, result.hourKnown !== false, dwList);
    const thisYear = scan[0] || currentFortune;
    const gisinOh = getGisinOhaeng(result.dayGan, yd.isStrong, yd);
    const gb = OHAENG_GILBANG[yd.yongshinOhaeng] || OHAENG_GILBANG[p.least];
    const gm = gongmangOf(result);
    const gmWhere = [];
    P.forEach((q, i) => {
        if (i === 3 && result.hourKnown === false) return;
        if (gm.some(g => g.name === q.ji.name)) gmWhere.push(['년지', '월지', '일지', '시지'][i]);
    });
    const gmText = gmWhere.length
        ? `공망은 ${gm.map(g => g.hangul).join('·')}이고 ${gmWhere.join('·')}가 비어 있습니다. 그 자리의 인연과 재산은 문서와 현금으로 바꾸어 두어야 합니다.`
        : `공망은 ${gm.map(g => g.hangul).join('·')}이나 원국 네 자리에는 걸리지 않았습니다.`;
    const yongLabel = ohaengLabel(yd.yongshinOhaeng);
    const hcList = result.hyeongchungDetails || [];
    const hcText = hcList.length
        ? ` 원국 지지의 관계는 ${hcList.map(d => `${d.a}·${d.b} ${HC_TYPE_KOR[d.type]}`).join(', ')}입니다.`
        : ' 원국 지지에는 형충파해가 없습니다.';
    const lines = [];
    lines.push(`<li><strong>원국</strong> — 일간 ${p.dayGan.name}(${p.dayGan.hangul}) ${p.yd.strengthText}(${p.yd.score}점)입니다. ${p.day.core} 월지 ${P[1].ji.name}(${P[1].ji.hangul})${josaOf(P[1].ji.hangul, '은')} ${p.month.env} ${p.month.social} 일주는 ${P[2].gan.name}${P[2].ji.name}(${P[2].gan.hangul}${P[2].ji.hangul})이고, 일지의 본기 십성은 ${p.iljiSip}이며 ${p.ilji} 가장 발달한 십성은 ${p.topSip} ${p.topCount}자로 ${p.top.strength}이 강점입니다. 오행 분포는 ${['wood', 'fire', 'earth', 'metal', 'water'].map(o => `${OHAENG_KOR[o]} ${result.ohaengCount[o] || 0}`).join(' · ')}이며, 부족한 오행은 ${ohaengLabel(p.least)}입니다.${hcText}</li>`);
    lines.push(`<li><strong>성격·기질</strong> — ${p.summary} ${p.day.relation} ${surfaceInnerText(pickSurfaceSipseong(result), pickInnerSipseong(result), { polite: true })}</li>`);
    lines.push(`<li><strong>재물운</strong> — 정재는 ${p.counts['정재'] || 0}자, 편재는 ${p.counts['편재'] || 0}자로 ${p.topSip === '정재' || p.topSip === '편재' ? '중심축을 이룹니다' : '보조적인 통로에 머뭅니다'}. ${p.top.group === '재성' ? p.top.strength + '이 돈을 만드는 힘입니다.' : '수입을 자산으로 바꾸는 장치가 먼저 필요합니다.'} 현재 대운은 ${cdwInfo.meta.label}이므로 ${cdwInfo.meta.domains.wealth}</li>`);
    lines.push(`<li><strong>직업·사업운</strong> — ${p.career} 현재 대운은 ${cdwInfo.meta.label}이므로 ${cdwInfo.meta.domains.career} ${p.topSip === '편관' || p.topSip === '정관' ? '조직의 절차와 평가를 문서로 남길 때 자리가 오래갑니다.' : '전문성과 결과물을 수치로 남길 때 값이 붙습니다.'}</li>`);
    lines.push(`<li><strong>대인·애정운</strong> — ${p.ilji} ${cdwInfo.meta.domains.relationship} ${p.day.relation}</li>`);
    lines.push(`<li><strong>향후 3년</strong> — ${scan.map(yearBrief).join(' ')}</li>`);
    lines.push(`<li><strong>대운 총운</strong> — ${cdw.index}대운 ${cdw.ganjiKor} ${cdw.startAge}~${cdw.endAge}세(${cdw.startYear}~${cdw.endYear}년)입니다. ${daewoonDeepText(result, cdw)} ${dwTransitionText(result, cdw)}</li>`);
    lines.push(`<li><strong>길흉·말년</strong> — ${gmText} 용신 ${yongLabel}의 방위는 ${gb.dir}, 색은 ${gb.color}, 숫자는 ${gb.num}입니다. 말년에는 ${p.excess.action} ${p.lack.action}</li>`);
    return `<ul class="expert-reading">${lines.join('')}</ul>`;
}

function buildExpertReadingLegacy(result, currentFortune) {
    const P = result.pillars;
    const yd = result.yongshinData;
    const birthYear = result.solarDate.year;
    const nowYear = getMyeongriYear();
    const nowAge = new Date().getFullYear() - birthYear + 1;
    const isMale = result.gender !== 'female';
    const dayOhaeng = result.dayGan.ohaeng;
    const deep = DAY_GAN_DEEP[result.dayGan.name] || DAY_GAN_DEEP['甲'];
    const md = MONTH_DEEP[P[1].jiIdx] || MONTH_DEEP[0];
    const gk = GYEOKGUK_DEEP[result.gyeokguk] || { fit: '', fail: '', field: '' };
    const counts = getSipseongCounts(result).counts;
    const topSip = Object.keys(counts).sort((a, b) => (counts[b] || 0) - (counts[a] || 0))[0] || '비견';
    const topCount = counts[topSip] || 0;
    const topLine = topCount >= 2
        ? `${topSip} ${topCount}자가 가장 세다 — ${SIPSEONG_CORE[topSip] ? SIPSEONG_CORE[topSip].self : ''}`
        : '십성이 한 자씩 흩어져 있다. 한 기운이 몰리지 않아 판단이 여러 갈래로 갈린다.';
    const lines = [];
    const EVENT_OF = {
        '정관': '합격·승진·임용이 문서로 확정된다',
        '편관': '관재·소송·수술·인사이동이 강제로 온다',
        '정재': '고정수입과 혼인·매매 계약이 성사된다',
        '편재': '큰돈이 한 번에 들어오고 지출도 같이 커진다',
        '겁재': '보증·투자·지인 부탁으로 목돈이 깨진다',
        '비견': '동업·공동명의에서 몫이 갈라진다',
        '식신': '기술·생산으로 부수입이 생기고 건강이 안정된다',
        '상관': '구설·이직·퇴사가 터지고 윗사람과 정면충돌한다',
        '편인': '계약·문서·자격으로 신분이 바뀐다',
        '정인': '시험·임용에 붙고 윗사람의 후원을 받는다'
    };

    const gisinOhaeng = getGisinOhaeng(result.dayGan, yd.isStrong, yd);
    const gisinLabel = gisinOhaeng.map(ohaengLabel).join('·');
    const gisinGanji = gisinOhaeng.map(o => charsOfGroup(P, o)).filter(Boolean).join('·');
    const gisinCount = gisinOhaeng.reduce((a, o) => a + (result.ohaengCount[o] || 0), 0);
    const yongOhaeng = yd.yongshinOhaeng;
    const yongshinGanji = charsOfGroup(P, yongOhaeng);

    const dwList = result.daewoon.daewoons;
    const cdw = currentDaewoonForYear(dwList, nowYear);
    if (!cdw) {
        const reason = (nowYear < dwList[0].startYear || (nowYear === getMyeongriYear() && new Date() < dwList[0].startDate)) ? '아직 첫 대운이 시작되지 않았습니다.' : '현재 연도가 계산된 대운 범위를 벗어났습니다.';
        return '<p>' + reason + ' 원국과 세운을 중심으로 살펴보십시오.</p>' +
            '<p>원국 관계: ' + (result.hyeongchungDetails || []).map(d=>d.a+'·'+d.b+' '+HC_TYPE_KOR[d.type]).join(' · ') + '</p>' +
            buildCharacterProfile(result).html;
    }

    const scan = generateAllFortunes(P, result.dayGanIdx, result.dayPillar.jiIdx, birthYear,
        cdw.startYear, (cdw.endYear + 10) - cdw.startYear + 1, result.hourKnown !== false, dwList);
    const yearTag = (f) => `${f.year}년 ${f.ganjiKor}(${f.sipseong}${f.chungWith.includes('일지') ? '·일지충' : ''})`;
    const pick = (fn, n = 2) => scan.filter(f => f.year >= nowYear && fn(f)).slice(0, n).map(yearTag);
    const dwExtra = [expertYearDensity(scan, cdw, nowYear), expertTripleChung(result, scan, cdw, nowYear)].filter(Boolean).join(' ');

    // ① 원국 — 기질 + 계절 환경 + 최다 십성 + 치명적 약점 + 그림자 + 형충 + 용신
    const weakness = gisinCount >= 2
        ? `치명적 약점은 기신 오행 ${gisinLabel}${josaOf(gisinLabel, '이')} 원국에 ${gisinCount}자 박혀 있다는 것이다(${gisinGanji || '천간·지지 없음'}). 이 글자가 살아 있는 한 ${yd.isStrong ? '일을 벌이기만 하고 마무리를 못 하며 몸이 먼저 망가진다' : '벌인 일을 감당하지 못해 중간에 무너지고 빚이 남는다'}.`
        : `치명적 약점은 기신 ${gisinLabel}, ${gisinCount}자뿐이라는 것이다. 결정적 파국은 오지 않지만 ${yd.isStrong ? '넘치는 기운으로 주변을 누르는 것이 문제다' : '추진력이 약해 기회를 그냥 흘리는 것이 문제다'}.`;
    const strengthTxt = yongshinGanji
        ? `강점은 용신 ${ohaengLabel(yongOhaeng)} 기운이 ${yongshinGanji}에 실제로 앉아 있다는 것이다. 이 글자를 쓰는 일과 사람에서 돈과 자리가 나온다.`
        : `강점은 용신 ${ohaengLabel(yongOhaeng)} 기운이 대운·세운으로 들어오는 해에만 터진다는 것이다. 그 해를 놓치면 성과가 없다.`;
    const hcList = result.hyeongchungDetails || [];
    const hc = hcList.find(d => d.type !== 'hap') || hcList[0];
    const hcNote = hc ? ` 원국 ${hc.a}·${hc.b}의 ${HC_TYPE_KOR[hc.type]}이 붙어 ${HC_EFFECT[hc.type]} — 이 자리에서 인생의 변곡이 반복된다.` : '';
    const hcAll = hcList.length > 1
        ? ` 원국 지지의 관계는 ${hcList.map(d => `${d.a}·${d.b} ${HC_TYPE_KOR[d.type]}(${HC_HANJA[d.type]})`).join(', ')}이다.`
            + [...new Set(hcList.filter(d => d.type !== hc.type).map(d => HC_EFFECT[d.type]))].map(t => ` ${t}.`).join('')
        : '';
    lines.push(`<li><strong>원국</strong> — 일간 ${result.dayGan.name}(${result.dayGan.hangul}), 월지 ${P[1].ji.name}(${P[1].ji.hangul}), ${result.gyeokguk}, ${yd.strengthText}(${yd.score}점)이다. ${deep.core} ${yd.isStrong ? deep.strong : deep.weak} ${md.env} ${topLine} ${weakness} 그림자는 ${deep.shadow}${hcNote}${hcAll} ${strengthTxt}</li>`);

    // ② 성격·기질 — 일주 60갑자 + 겉/속 십성 + 생극 패턴
    const iljuP = ILJU_PROFILE[`${P[2].gan.name}${P[2].ji.name}`] || { key: '일주', core: '', strength: '', caution: '' };
    const surfSip = pickSurfaceSipseong(result);
    const innerSip = pickInnerSipseong(result);
    const patList = detectPatterns(result);
    const charText = `일주는 ${P[2].gan.name}${P[2].ji.name}(${P[2].gan.hangul}${P[2].ji.hangul}), ${iljuP.key}다. ${iljuP.core} ${topLine} ${surfaceInnerText(surfSip, innerSip)}${patList.length ? ' ' + patList.map(p => PATTERN_TEXT[p]).join(' ') : ''} 타고난 무기는 ${iljuP.strength}이고, 반복되는 실수는 ${iljuP.caution} 그림자는 ${deep.shadow}`;
    lines.push(`<li><strong>성격·기질</strong> — ${charText}</li>`);

    // ③ 재물운 — 재성 구조 + 돈 쓰는 습관 + 재성 위치 + 들어오고 깨지는 연도
    const jaeOhaeng = ohaengOfGroup(dayOhaeng, '재성');
    const jaeCount = result.ohaengCount[jaeOhaeng] || 0;
    const jaeWhere = whereOf(result, ['편재', '정재']);
    const jaeShape = jaeCount === 0
        ? `재성 오행은 ${ohaengLabel(jaeOhaeng)}, 원국에 한 글자도 없다. 돈이 들어와도 손에 쥐지 못하는 명식이라 월급과 사업수입이 통장에 남지 않는다.`
        : jaeCount >= 3
            ? `재성 오행은 ${ohaengLabel(jaeOhaeng)}, ${jaeCount}자로 넘친다. 돈은 계속 도는데 관리가 안 돼 들어온 만큼 그대로 나간다.`
            : `재성 오행은 ${ohaengLabel(jaeOhaeng)}, ${jaeCount}자로 자리를 잡았다. 벌어들인 돈이 재산으로 남는 구조다.`;
    const wealthUp = pick(f => f.sipseong === '편재' || f.sipseong === '정재');
    const wealthLoss = pick(f => f.sipseong === '겁재' || (f.chungWith.includes('일지') && (f.sipseong === '편관' || f.sipseong === '상관')));
    const wealthLine = `큰돈은 ${wealthUp.length ? wealthUp.join(', ') + '에 들어온다' : '앞으로 10년 안에서는 잡히지 않는다'}. ${wealthLoss.length ? '목돈이 깨지는 해는 ' + wealthLoss.join(', ') + '이다' : '앞으로 10년 안에 목돈이 깨지는 해는 없다'}.`;
    lines.push(`<li><strong>재물운</strong> — ${jaeShape} ${deep.money}${jaeWhere ? ` 재성은 ${jaeWhere}에 앉아 있다.` : ''} ${wealthLine}</li>`);

    // ③ 직업·사업운 — 조직/독립 판정 + 격국 적성·실패 지점 + 분야 + 이동 연도
    const gwanOhaeng = ohaengOfGroup(dayOhaeng, '관성');
    const gwanCount = result.ohaengCount[gwanOhaeng] || 0;
    const gwanWhere = whereOf(result, ['편관', '정관']);
    const sanggwanCount = counts['상관'] || 0;
    const orgGyeok = ['정관격(正官格)', '정인격(正印格)', '건록격(建禄格)'].includes(result.gyeokguk);
    const isOrgType = sanggwanCount === 0 && (gwanCount >= 2 || (orgGyeok && gwanCount >= 1));
    const jobVerdict = isOrgType
        ? `관성 오행은 ${ohaengLabel(gwanOhaeng)}, ${gwanCount}자로 버티고 있다. 조직에 붙어 있어야 자리가 오르는 명식이고, 혼자 나오면 그 자리를 잃는다.`
        : `관성 오행은 ${ohaengLabel(gwanOhaeng)}, ${gwanCount}자, 상관은 ${sanggwanCount}자다. 조직의 규율에 눌려 오래 버티지 못한다. 독립·사업·전문직으로 나가야 돈이 커진다.`;
    const moveYears = pick(f => f.sipseong === '상관' || f.sipseong === '편관', 3);
    const bizYears = pick(f => f.sipseong === '편재', 2);
    lines.push(`<li><strong>직업·사업운</strong> — ${jobVerdict} ${gk.fit} ${gk.fail} 적성 분야는 ${gk.field}이고, 월지 기운으로는 ${md.field} 쪽이 맞는다. ${deep.work} ${gwanWhere ? `관성은 ${gwanWhere}에 앉아 있다.` : '관성은 어느 자리에도 뚜렷하지 않다.'} ${moveYears.length ? '이직·퇴사·좌천은 ' + moveYears.join(', ') + '에 터진다' : '앞으로 10년 안에 강제 이동은 없다'}. ${bizYears.length ? '사업과 계약으로 돈이 잡히는 해는 ' + bizYears.join(', ') + '이다' : '사업 확장은 다음 대운으로 넘겨야 한다'}.</li>`);

    // ④ 대인·애정운 — 배우자성 유무 + 일지 상태 + 연애 습관 + 끊기는 연도
    const spouseGroup = isMale ? '재성' : '관성';
    const spouseOhaeng = ohaengOfGroup(dayOhaeng, spouseGroup);
    const spouseCount = result.ohaengCount[spouseOhaeng] || 0;
    const iljiBroken = (result.hyeongchungDetails || []).some(d =>
        (d.a === '일지' || d.b === '일지') && (d.type === 'chung' || d.type === 'hyeong' || d.type === 'pa'));
    const spouseVerdict = spouseCount === 0
        ? `배우자성 ${spouseGroup} 오행은 ${ohaengLabel(spouseOhaeng)}, 원국에 없다. 인연이 들어와도 붙잡지 못하는 명식이라 늦은 혼인이나 재혼 형태로 간다.`
        : iljiBroken
            ? `배우자성은 ${spouseCount}자 있으나 일지에 형충이 걸렸다. 결혼은 하지만 배우자와 부딪혀 별거·이혼 위험을 안고 산다.`
            : `배우자성 ${spouseCount}자에 일지가 깨끗하다. 배우자복이 있는 명식이라 혼인 뒤 재산이 는다.`;
    const breakYears = pick(f => f.chungWith.includes('일지') || f.sipseong === '겁재' || f.sipseong === '상관', 3);
    const spouseSip = calcSipseong(result.dayGanIdx, JI_BONGI[P[2].jiIdx]);
    const spousePalace = `배우자 자리인 일지 ${P[2].ji.name}(${P[2].ji.hangul})의 본기 십성은 ${spouseSip}이다. ${SIPSEONG_CORE[spouseSip] ? SIPSEONG_CORE[spouseSip].self : ''}`;
    lines.push(`<li><strong>대인·애정운</strong> — ${spouseVerdict} ${spousePalace} ${deep.love} ${breakYears.length ? '이별·갈등·구설은 ' + breakYears.join(', ') + '에 터진다' : '앞으로 10년 안에 관계가 끊기는 해는 없다'}.</li>`);

    // ⑤ 향후 3년 — 올해·내년·내후년의 실제 세운 사건만 (지난 연도 제외)
    const thisYear = (currentFortune && currentFortune.year === nowYear)
        ? currentFortune : scan.find(f => f.year === nowYear);
    const healthLine = thisYear
        ? (thisYear.sipseong === '편관'
            ? ` 건강은 ${thisYear.year}년에 먼저 무너진다 — 관성 ${ohaengLabel(gwanOhaeng)}${josaOf(ohaengLabel(gwanOhaeng), '이')} 일간을 누르는 해다.`
            : thisYear.sipseong === '편인'
                ? ` 건강은 ${thisYear.year}년에 소화기와 면역이 먼저 무너진다.`
                : '')
        : '';
    const band = ageBandOf(nowAge);
    const nearText = [0, 1, 2].map(k => scan.find(f => f.year === nowYear + k)).filter(Boolean)
        .map(f => `${f.year}년 ${f.ganjiKor}(${f.sipseong})에는 ${EVENT_OF[f.sipseong]}.${yearDaewunRelation(f, cdw)}${f.chungWith.includes('일지') ? ' 일지충이 붙어 그 결정이 관계까지 흔든다.' : ''}`)
        .join(' ') || '계산 범위를 넘어 세운을 산출하지 못한다.';
    lines.push(`<li><strong>향후 3년</strong> — ${nearText}${healthLine} ${band.text}</li>`);

    // ⑦ 대운 총운 — 현재 대운과 다음 대운을 하나로 합쳐 10년 판을 단정
    const remainYears = Math.max(1, cdw.endYear - nowYear + 1);
    const cdwPeriod = nowYear > cdw.endYear
        ? `대운 10구간이 모두 끝났다. 이후는 대운 계산 범위 밖이라 세운만으로 판단한다.`
        : `${cdw.index}대운 ${cdw.ganjiKor}(${cdw.ganji}) ${cdw.startAge}~${cdw.endAge}세 중 남은 ${remainYears}년(${nowYear}~${cdw.endYear}년, ${cdw.sipseong})이다.`;
    const nextDw = dwList[cdw.index] || null;
    const nextText = nextDw
        ? `이어지는 ${nextDw.index}대운 ${nextDw.ganjiKor}(${nextDw.ganji})${josaOf(nextDw.ganjiKor, '은')} ${nextDw.startAge}~${nextDw.endAge}세(${nextDw.startYear}~${nextDw.endYear}년, ${nextDw.sipseong})이다. ${daewoonDeepText(result, nextDw)}`
        : '대운 흐름이 끝나 다음 대운은 계산 범위에 없다. 남은 기운으로 노후를 마무리한다.';
    const totalScore = dwScore(result, cdw).score + (nextDw ? dwScore(result, nextDw).score : 0);
    const totalJudge = totalScore > 0
        ? '두 구간을 합치면 성과 쪽이 우세하다. 지금 대운에서 만든 자리를 다음 대운까지 문서와 현금으로 굳혀야 한다.'
        : totalScore < 0
            ? '두 구간을 합치면 손실 쪽이 우세하다. 확장을 멈추고 새는 지출과 관계를 먼저 정리해야 한다.'
            : '두 구간의 힘이 비슷해 한쪽으로 기울지 않는다. 큰 확장보다 현상 유지와 조건 확인이 맞다.';
    lines.push(`<li><strong>대운 총운</strong> — ${cdwPeriod} ${daewoonDeepText(result, cdw)} ${dwExtra} ${nextText} ${totalJudge}</li>`);

    // ⑧ 길흉·말년 — 신살·귀인·공망 + 용신 길방 + 노후 구간
    const ssr = analyzeSinsal(result);
    const gilTxt = ssr.gil.length
        ? ssr.gil.slice(0, 3).map(s => `${s.name}(${s.hanja})${josaOf(s.name, '이')} ${s.where.join('·')}에 있다 — ${s.text}`).join(' ')
        : '뚜렷한 길신이 원국에 걸리지 않았다. 귀인은 대운·세운으로 들어오는 해에만 붙는다.';
    const hyungTxt = ssr.hyung.length
        ? ssr.hyung.slice(0, 3).map(s => `${s.name}(${s.hanja})${josaOf(s.name, '이')} ${s.where.join('·')}에 걸렸다 — ${s.text}`).join(' ')
        : '흉살이 원국에 겹치지 않았다. 사고는 대운·세운이 원국을 건드릴 때만 온다.';
    const gm = gongmangOf(result);
    const gmWhere = [];
    result.pillars.forEach((p, i) => {
        if (i === 3 && result.hourKnown === false) return;
        if (gm.some(g => g.name === p.ji.name)) gmWhere.push(['년지', '월지', '일지', '시지'][i]);
    });
    const gmTxt = gmWhere.length
        ? `공망은 ${gm.map(g => g.hangul).join('·')}이고 ${gmWhere.join('·')}가 비어 있다. 그 자리의 인연과 재산은 채워도 오래 남지 않는다.`
        : `공망은 ${gm.map(g => g.hangul).join('·')}이나 원국 네 자리에는 걸리지 않았다.`;
    const gb = OHAENG_GILBANG[yongOhaeng];
    const yongLabel = ohaengLabel(yongOhaeng);
    const gilbang = `용신 ${yongLabel}${josaOf(yongLabel, '을')} 쓰는 방위는 ${gb.dir}, 색은 ${gb.color}, 숫자는 ${gb.num}이고 ${gb.season}에 힘이 붙는다. 직업군은 ${gb.job}이다.`;

    // 말년 — 51세 이후만. 이미 지난 구간은 서술하지 않는다.
    const hourKnown = result.hourKnown !== false;
    const malIdx = hourKnown ? [3] : [1];
    const malLead = hourKnown ? '' : '시주가 없어 말년은 월지와 대운으로만 판정한다. ';
    const domOh = yd.dominantOhaeng;
    const domCount = result.ohaengCount[domOh] || 0;
    const missLabels = (yd.missingOhaeng || []).map(ohaengLabel).join('·');
    const ohaengLine = `오행 분포는 ${ohaengLabel(domOh)} ${domCount}자로 가장 두껍고, ${missLabels ? `0자인 오행은 ${missLabels}이다` : '0자인 오행은 없다'}. ${OHAENG_CHARACTER[domOh].trait} 쪽으로 기울어 ${OHAENG_EXCESS_DIRECT[domOh]}`;
    const malText = nowAge > 90
        ? '90세를 넘겨 말년 구간을 지나고 있다. 대운 계산 범위를 지났으므로 남은 해는 세운과 원국만으로 판단한다.'
        : stageLine(result, '말년', 51, 90, malIdx, dwList, nowAge);
    lines.push(`<li><strong>길흉·말년</strong> — ${gilTxt} ${hyungTxt} ${gmTxt} ${gilbang} ${malLead}${malText} 노후에 먼저 상하는 곳은 ${deep.body} 계절 기운이 약한 곳은 ${md.body}이다. ${ohaengLine}</li>`);

    return `<ul class="expert-reading">${lines.join('')}</ul>`;
}

/* ═══════════════════════════════════════════
   ★ v7.0 월운(月運, 양력) — 절기(節氣) 월주 기준 12개월
   - 계산은 기존 calcYearPillar / calcMonthPillar(정밀 절기)만 사용한다.
   - 해석은 원국 지지와의 합·충·형·파·해 + 월간 십성 + 용신·기신으로만 만든다.
   ═══════════════════════════════════════════ */
const MONTHLY_BRANCH_TEXT = {
    '寅': '새 일을 시작하는 달입니다. 준비가 끝난 것만 착수해야 합니다.',
    '卯': '관계와 협업이 늘어나는 달입니다. 말보다 문서로 남겨야 합니다.',
    '辰': '정리와 창고의 달입니다. 재고·서류·미수금을 정리해야 합니다.',
    '巳': '활동량과 지출이 같이 늘어나는 달입니다. 현금 흐름을 매주 확인해야 합니다.',
    '午': '드러나는 달입니다. 계약·발표·영업에 유리하지만 과속이 화를 부릅니다.',
    '未': '마무리와 보수의 달입니다. 벌인 일은 매듭짓고 새 일은 미뤄야 합니다.',
    '申': '이동과 거래의 달입니다. 출장·중개·이동이 늘어납니다.',
    '酉': '결과가 확정되는 달입니다. 평가·정산·서명에 적합합니다.',
    '戌': '책임이 무거워지는 달입니다. 부탁과 보증을 정리해야 합니다.',
    '亥': '회수와 저축의 달입니다. 대금 회수와 자산 이동에 유리합니다.',
    '子': '생각이 많아지는 달입니다. 큰 결정은 미루고 정보를 모아야 합니다.',
    '丑': '기반을 다지는 달입니다. 고정비·거처·수입원을 점검해야 합니다.'
};
const MONTHLY_SIPSEONG_ALT = {
    '비견': '이 달에는 공동 지출을 먼저 정리해야 합니다. 내 몫은 혼자 결정해야 남습니다.',
    '겁재': '이 달에는 지인 부탁과 보증을 전부 끊어야 합니다. 현금을 따로 묶어 두어야 합니다.',
    '식신': '이 달에는 만들던 결과물 하나를 끝내야 합니다. 과식과 음주를 줄여야 합니다.',
    '상관': '이 달에는 발언을 절반으로 줄이고 계약서 문구를 직접 확인해야 합니다.',
    '편재': '이 달에는 수익의 절반을 현금으로 묶고 확장은 다음 분기로 미뤄야 합니다.',
    '정재': '이 달에는 고정수입을 자산으로 바꾸는 계약을 체결해야 합니다.',
    '편관': '이 달에는 서류와 계약서를 전부 검토하고 야근을 끊어야 합니다.',
    '정관': '이 달에는 맡은 역할의 범위를 문서로 정하고 사적 부탁을 정리해야 합니다.',
    '편인': '이 달에는 확정되지 않은 제안을 버리고 수면 시간을 고정해야 합니다.',
    '정인': '이 달에는 도움은 받되 결정은 직접 내려야 합니다.'
};
const MONTHLY_SIPSEONG_ACTION = {
    '비견': '내 몫이 걸린 일은 혼자 결정해야 합니다. 공동 지출과 공동명의는 이 달에 정리해야 합니다.',
    '겁재': '지인 부탁과 보증은 거절해야 합니다. 현금을 따로 묶어 두어야 합니다.',
    '식신': '기술과 생산으로 결과물 하나를 이 달에 끝내야 합니다. 과식과 음주를 줄여야 합니다.',
    '상관': '회의 발언과 술자리 말을 절반으로 줄여야 합니다. 계약서 문구를 직접 확인해야 합니다.',
    '편재': '수익의 절반을 즉시 현금으로 묶어야 합니다. 확장은 다음 분기로 넘겨야 합니다.',
    '정재': '고정수입을 자산으로 바꾸는 계약을 이 달에 체결해야 합니다.',
    '편관': '계약서와 서류를 전부 검토해야 합니다. 야근과 무리한 확장을 끊어야 합니다.',
    '정관': '맡은 역할의 범위를 문서로 정해야 합니다. 사적 부탁은 정리해야 합니다.',
    '편인': '확정되지 않은 제안은 버려야 합니다. 수면 시간을 먼저 고정해야 합니다.',
    '정인': '도움은 받되 결정은 직접 내려야 합니다. 문서·자격을 이 달에 확보해야 합니다.'
};
const JEOL_LON_BY_BRANCH = {};
WOLJEOL_LON.forEach(lon => { JEOL_LON_BY_BRANCH[LON_TO_BRANCH[lon]] = lon; });

function monthlyIpjeolText(year, jiIdx) {
    const lon = JEOL_LON_BY_BRANCH[jiIdx];
    if (lon === undefined) return '';
    const t = findSolarTermTime(year, lon);
    return `${t.getMonth() + 1}/${t.getDate()}`;
}

function getMonthlyFortunes(result, year, options = {}) {
    const now = options.now || new Date();
    const targetYear = Number(year) || now.getFullYear();
        const yd = result.yongshinData;
    const gisin = getGisinOhaeng(result.dayGan, yd.isStrong, yd);
    const yong = yd.yongshinOhaeng;
    const hee = yd.heeshinOhaeng;
    const posNames = ['년지', '월지', '일지', '시지'];
    const out = [];
    const seenSip = new Set();

    for (let m = 1; m <= 12; m++) {
        const start = findSolarTermTime(targetYear, WOLJEOL_LON[(m + 10) % 12]);
        const end = findSolarTermTime(targetYear + (m === 12 ? 1 : 0), WOLJEOL_LON[(m + 11) % 12]);
        const h = start.getHours() + start.getMinutes()/60;
        const yp = calcYearPillar(targetYear, m, start.getDate(), h);
        const mp = calcMonthPillar(targetYear, m, start.getDate(), yp.ganIdx, h);
        const sipseong = calcSipseong(result.dayGanIdx, mp.ganIdx);
        const jiSipseong = calcSipseong(result.dayGanIdx, JI_BONGI[mp.jiIdx]);
        const wunseong = calc12Wunseong(result.dayGanIdx, mp.jiIdx);

        const rels = [];
        result.pillars.forEach((p, i) => {
            if (i === 3 && result.hourKnown === false) return;
            const t = checkJiJiRelation(mp.jiIdx, p.jiIdx) || checkHyeongPaHae(mp.jiIdx, p.jiIdx);
            if (t) rels.push({ type: t, where: posNames[i] });
        });
        const months = [mp.gan.ohaeng, mp.ji.ohaeng];
        const fit = months.includes(yong) ? '용신'
            : months.some(o => gisin.includes(o)) ? '기신'
                : months.includes(hee) ? '희신' : '중립';
        const relText = rels.length
            ? `이 달 지지 ${mp.ji.name}(${mp.ji.hangul})는 ${rels.map(r => `${r.where} ${HC_TYPE_KOR[r.type]}(${HC_HANJA[r.type]})`).join('·')}로 원국과 얽힙니다.`
            : '';
        const repeatedSip = seenSip.has(sipseong);
        seenSip.add(sipseong);
        const actText = repeatedSip
            ? (MONTHLY_SIPSEONG_ALT[sipseong] || MONTHLY_SIPSEONG_ACTION[sipseong] || '')
            : (MONTHLY_SIPSEONG_ACTION[sipseong] || '');

        out.push({
            year: targetYear,
            month: m,
            ganIdx: mp.ganIdx,
            jiIdx: mp.jiIdx,
            ganji: `${mp.gan.name}${mp.ji.name}`,
            ganjiKor: `${mp.gan.hangul}${mp.ji.hangul}`,
            sipseong,
            jiSipseong,
            wunseong,
            fit,
            ipjeol: monthlyIpjeolText(targetYear, mp.jiIdx),
            start, end,
            relations: rels,
            relationText: relText,
            text: `${MONTHLY_BRANCH_TEXT[mp.ji.name] || ''} ${actText} ${relText}`.replace(/\s+/g, ' ').trim(),
            isCurrent: now >= start && now < end
        });
    }
    return out;
}

/* ═══════════════════════════════════════════
   ★ v7.0 명리 통변 (6개 항목 고정)
   - 근거: calculateSaju 산출값(원국·십성·십이운성·오행 개수·형충파해·신살·대운·세운·월운)
   - 문체: 정중한 존댓말. 바넘 효과·덕담·양비론 금지. 모든 판단에 글자·간지를 명시.
   - 원국·대운·세운·월운 계산값은 재계산 없이 그대로 인용한다.
   ═══════════════════════════════════════════ */
const MASTER_READING_SYSTEM_PROMPT = [
    READING_STYLE_CONTRACT,
    '',
    '당신은 50년 동안 임상과 고전을 함께 다뤄 온 명리 상담가입니다. 앱이 계산해 둔 원국·십성·십이운성·오행 분포·대운·세운·월운 값을 그대로 인용해서, 사람이 바로 읽고 쓸 수 있는 말로 풀어 줍니다.',
    '',
    '[데이터 처리]',
    '1. 정밀 만세력 로직으로 산출된 값을 그대로 씁니다.',
    '2. 주어진 사주 정보는 검증된 기준값이므로 재계산하거나 간지를 바꾸지 않습니다.',
    '3. 첫 문단에서 원국 간지와 일간, 신강약·용신을 한 번만 짚습니다.',
    '',
    '[말투]',
    '4. 50년 경력의 상담가가 옆에서 이야기하듯 따뜻한 해요체로 씁니다. (~해요 / ~예요 / ~줘요 / ~좋아요)',
    '5. 어려운 용어는 생활 말로 먼저 풀고, 괄호나 뒤 문장에서 한자 용어를 붙입니다.',
    '6. 겁재·충·형·공망은 "나쁜 일"이 아니라 "판이 바뀌는 신호"로 먼저 설명하고, 그다음에 실제로 해 둘 행동을 붙입니다.',
    '',
    '[출력 — 정확히 6개 항목, 이 순서]',
    '1. 일간과 일주로 본 타고난 성품 (일간 물상 + 일지 십성·십이운성 + 겉과 속의 차이)',
    '2. 월지와 격국으로 본 사회에서 쓰이는 힘 (계절 환경, 일하는 방식, 어울리는 분야)',
    '3. 지금 흐름 (현재 대운의 천간·지지 작용과 원국 관계, 다음 대운, 올해·내년 세운, 공망)',
    '4. 오행과 몸 (오행 수치, 과다·부족이 몸에서 나타나는 장부와 증상, 전통 오행 장부론의 생활 관리, 용신 처방)',
    '5. 재물·직업·관계·건강 (연도 명시, 실제로 남는 해와 새는 해)',
    '6. 오래 가는 태도와 조심할 함정 하나'
].join('\n');

/* 평서형 계산값을 존댓말로 바꾼다 (예: '간다.' → '갑니다.', '먹는다.' → '먹습니다.') */
function toPolite(text) {
    return String(text == null ? '' : text)
        .replace(/아니다\./g, '아닙니다.')
        .replace(/는다\./g, '습니다.')
        .replace(/([가-힣])다\./g, (m, ch) => {
            if (ch === '니' || ch === '까' || ch === '요') return m;
            const code = ch.charCodeAt(0) - 0xAC00;
            if (code < 0 || code > 11171) return m;
            const jong = code % 28;
            if (jong === 4 || jong === 8) return String.fromCharCode(0xAC00 + code - jong + 17) + '니다.';
            if (jong === 0) return String.fromCharCode(0xAC00 + code + 17) + '니다.';
            return ch + '습니다.';
        });
}

const OHAENG_BODY = {
    wood: '간·담·눈·근육',
    fire: '심장·혈압·시력·수면',
    earth: '위·비장·소화기·관절',
    metal: '폐·기관지·피부·대장',
    water: '신장·방광·허리·혈액'
};
const MASTER_OHAENG_LACK = {
    wood: '시작하는 힘이 약해 남이 시킨 일은 잘해도 내 일은 벌이지 못합니다.',
    fire: '표현과 기쁨이 줄어 좋아도 좋다고 말하지 못하고 기회를 흘립니다.',
    earth: '중간을 잇는 힘이 약해 벌인 일이 흐지부지 끝나고 약속이 흔들립니다.',
    metal: '결정을 미루고 기준이 흔들려 신뢰를 잃고 손해를 뒤늦게 압니다.',
    water: '직관이 흔들려 남의 말에 휘둘리고 불안이 커집니다.'
};
/* ★ v7.2: 통변 전용 — 대운 카드·세운 카드와 문장을 공유하지 않는다. */
const MASTER_DW_DIRECTIVE = {
    '비견': '남은 기간에는 명의와 지분을 먼저 확정하십시오. 공동으로 시작한 일은 이 대운 안에 정리해야 손실이 없습니다.',
    '겁재': '남은 기간에는 돈이 오가는 부탁을 전부 끊으십시오. 현금을 따로 묶고 보증은 문서로 거절해야 합니다.',
    '식신': '남은 기간에는 만들어 둔 기술 하나를 끝까지 밀어 수입으로 바꾸십시오. 새 일을 벌이면 마무리가 흐려집니다.',
    '상관': '남은 기간에는 발언을 줄이고 계약서 문구를 직접 확인하십시오. 윗사람과의 충돌은 이직으로 이어집니다.',
    '편재': '남은 기간에는 수익의 절반을 즉시 자산으로 묶으십시오. 담보와 레버리지가 이 대운의 손실을 키웁니다.',
    '정재': '남은 기간에는 현금을 자산으로 바꾸는 계약을 먼저 체결하십시오. 이 대운에 산 것은 오래 남습니다.',
    '편관': '남은 기간에는 건강 검진과 업무 범위 확정을 먼저 하십시오. 책임을 떠안되 문서로 남겨야 관재를 피합니다.',
    '정관': '남은 기간에는 자격과 직책을 문서로 확보하십시오. 평가가 확정되는 자리에서 밀리면 다음 대운까지 늦어집니다.',
    '편인': '남은 기간에는 확정되지 않은 제안을 버리고 자격·계약을 하나로 좁히십시오. 선택지가 많을수록 시작이 늦어집니다.',
    '정인': '남은 기간에는 배움과 자격을 실제 수입으로 연결하십시오. 후원만 믿으면 결정권을 남에게 넘기게 됩니다.'
};
const MASTER_MONTH_DIRECT = {
    '비견': '이 달 초에 지출 결제를 내 이름으로 몰고, 월말에는 공동 비용을 정산하십시오.',
    '겁재': '이 달 중순에 들어오는 돈은 다른 계좌로 옮기고, 보증 요청은 그 자리에서 거절하십시오.',
    '식신': '이 달 안에 결과물 하나를 마감하고, 야식과 술은 주 1회로 줄이십시오.',
    '상관': '이 달 회의에서는 결론만 말하고, 계약서는 서명 전에 문구를 직접 읽으십시오.',
    '편재': '이 달에 들어온 큰돈은 3일 안에 절반을 묶고, 나머지는 다음 분기까지 쓰지 마십시오.',
    '정재': '이 달에 고정지출을 하나 줄이고 그 금액을 자산으로 옮기십시오.',
    '편관': '이 달에 업무 지시를 문서로 남기고, 야근은 두 번까지만 하십시오.',
    '정관': '이 달에 맡은 역할의 범위를 글로 합의하고, 사적 부탁은 한 번만 들어주십시오.',
    '편인': '이 달에 확정되지 않은 제안은 답장하지 말고, 취침 시간을 30분 앞당기십시오.',
    '정인': '이 달에 도움을 받은 일은 기록으로 남기고, 서명은 직접 하십시오.'
};
const MASTER_YEAR_RISK = {
    '정관': '문서로 확정되는 대신 책임이 두 배로 붙습니다. 맡은 자리의 범위를 문서로 못 박지 않으면 개인 시간이 먼저 사라집니다.',
    '편관': '피할 수 없는 압박이 들어옵니다. 인사이동·관재·수술 중 하나가 실제로 닥치므로 몸과 서류를 미리 정리해야 합니다.',
    '정재': '숫자가 확정되는 대신 지출도 함께 고정됩니다. 계약서의 위약금 조항을 먼저 확인해야 합니다.',
    '편재': '큰돈이 들어오는 만큼 같은 속도로 나갑니다. 들어온 돈의 절반을 묶지 않으면 잔고는 늘지 않습니다.',
    '겁재': '지인 부탁과 보증이 이 해에 몰립니다. 한 번 새면 회수되지 않으니 처음부터 거절해야 합니다.',
    '비견': '동업·공동명의에서 몫이 갈라집니다. 명의와 지분을 먼저 확정하지 않으면 손해를 떠안습니다.',
    '식신': '수입은 생기지만 그 대가로 몸을 씁니다. 과식과 야근을 줄이지 않으면 건강이 먼저 무너집니다.',
    '상관': '구설과 이직이 함께 옵니다. 감정이 올라온 날의 발언이 문서로 남아 발목을 잡습니다.',
    '편인': '신분이 바뀌는 대신 확정되지 않은 제안에 시간을 잃습니다. 문서 없는 약속은 전부 버려야 합니다.',
    '정인': '후원이 붙는 대신 결정을 남에게 맡기게 됩니다. 도움은 받되 서명은 직접 해야 합니다.'
};
const SIPSEONG_GROUP_DIRECT = {
    '비겁': '내 힘으로 밀어붙이는 구조입니다. 경쟁이 붙으면 양보하지 않아 관계가 먼저 끊깁니다.',
    '식상': '재능을 밖으로 꺼내는 구조입니다. 말과 결과물로 평가받고, 손으로 만든 것이 돈이 됩니다.',
    '재성': '현실의 숫자로 판단하는 구조입니다. 돈과 계약이 중심에 있고 사람은 그다음입니다.',
    '관성': '규율과 책임이 몸에 밴 구조입니다. 조직의 절차를 지키면 오래 가고, 어기면 평가에서 밀립니다.',
    '인성': '배움과 보호를 먼저 찾는 구조입니다. 준비가 길어 시작이 늦고 결정을 남에게 미룹니다.'
};
const WUNSEONG_MASTER = {
    '장생': '이 자리에서는 새로 시작하는 일이 붙습니다. 첫 단계에서 도움을 받고 판이 열립니다.',
    '목욕': '이 자리에서는 관계와 외모를 정리하는 일이 반복됩니다. 감정이 앞서면 일이 흐려집니다.',
    '관대': '이 자리에서는 책임이 갑자기 커집니다. 준비보다 맡는 속도가 빨라 실수가 나옵니다.',
    '건록': '이 자리에서는 내 힘으로 버는 구조가 굳습니다. 남에게 맡긴 일은 돌아오지 않습니다.',
    '제왕': '이 자리에서는 힘이 넘쳐 밀어붙입니다. 세게 나가면 관계가 먼저 끊깁니다.',
    '쇠': '이 자리에서는 기운이 줄어 무리한 확장이 손해로 돌아옵니다. 정리와 회수가 먼저입니다.',
    '병': '이 자리에서는 몸과 마음이 같이 약해집니다. 일을 줄이지 않으면 회복이 늦어집니다.',
    '사': '이 자리에서는 결정이 멈추고 관계가 끊깁니다. 붙잡기보다 정리하는 쪽이 이익입니다.',
    '묘': '이 자리에서는 끝난 일이 다시 문제로 돌아옵니다. 해지·정산·취소처럼 미뤄둔 서류 일을 먼저 끝내야 합니다.',
    '절': '이 자리에서는 흐름이 끊겨 새로 시작해야 합니다. 이전 방식을 그대로 쓰면 막힙니다.',
    '태': '이 자리에서는 아직 드러나지 않은 일이 자리를 잡습니다. 성급하게 밝히면 깨집니다.',
    '양': '이 자리에서는 보호와 지원이 붙습니다. 기대기만 하면 결정권을 잃습니다.'
};
const SPOUSE_SIP_MASTER = {
    '비견': '배우자와 힘을 겨루는 자리입니다. 주도권을 나누지 않으면 관계가 소모됩니다.',
    '겁재': '배우자 자리에 경쟁자가 끼는 구조입니다. 돈과 사람을 함께 맡기면 갈라집니다.',
    '식신': '배우자에게 편안함을 주는 자리입니다. 다만 결정을 미루면 상대가 먼저 지칩니다.',
    '상관': '배우자에게 말이 세게 나가는 자리입니다. 옳은 말도 반복되면 관계를 끊습니다.',
    '편재': '배우자 자리에 바깥 인연이 먼저 보입니다. 경계를 정하지 않으면 오해가 쌓입니다.',
    '정재': '배우자와 돈을 함께 관리하는 자리입니다. 숫자를 숨기면 신뢰가 먼저 깨집니다.',
    '편관': '배우자에게 통제가 먼저 나가는 자리입니다. 상대가 숨 막혀 떠나는 지점이 여기입니다.',
    '정관': '배우자에게 책임을 요구하는 자리입니다. 역할을 문서처럼 정하면 오래 갑니다.',
    '편인': '배우자에게 속마음을 감추는 자리입니다. 혼자 결론을 내고 통보하면 끊깁니다.',
    '정인': '배우자에게 기대는 자리입니다. 기대가 커지면 상대가 먼저 지칩니다.'
};
const MASTER_ABSENT = {
    '비겁': '비겁이 없으면 내 몫을 끝까지 지키는 힘이 약합니다. 남이 만든 판에 얹혀 일하고, 손해를 봐도 따지지 못합니다.',
    '식상': '식상이 없으면 재능을 밖으로 꺼내는 통로가 막혀 있습니다. 실력은 있는데 말과 결과물로 증명하지 못해 평가가 늦습니다.',
    '재성': '재성이 없으면 돈이 들어와도 통장에 남지 않습니다. 수입이 생길 때마다 자산으로 즉시 바꾸는 장치가 필요합니다.',
    '관성': '관성이 없으면 규율과 절차가 몸에 배지 않습니다. 조직의 서열을 가볍게 보다 평가에서 밀리고, 계약서의 책임 조항을 놓칩니다.',
    '인성': '인성이 없으면 배움과 보호가 끊긴 자리입니다. 힘들 때 기댈 곳이 없어 혼자 버티다 몸이 먼저 상합니다.'
};
const MASTER_YEAR_EVENT = {
    '정관': '문서로 확정되는 일이 생깁니다. 합격·승진·임용·계약이 매듭지어집니다.',
    '편관': '압박이 강제로 들어옵니다. 인사이동·관재·수술처럼 피할 수 없는 일이 옵니다.',
    '정재': '고정수입과 계약이 성사됩니다. 매매·혼인·임대처럼 숫자가 확정되는 일이 붙습니다.',
    '편재': '큰돈이 한 번에 들어옵니다. 다만 지출도 같은 속도로 늘어 현금이 남지 않습니다.',
    '겁재': '보증·투자·지인 부탁으로 목돈이 새어 나갑니다. 돈이 오가는 부탁을 받지 않아야 합니다.',
    '비견': '동업·공동명의에서 몫이 갈라집니다. 명의와 지분을 먼저 확정해야 합니다.',
    '식신': '기술과 생산으로 부수입이 생깁니다. 먹고사는 문제가 먼저 풀립니다.',
    '상관': '구설과 이직이 함께 옵니다. 윗사람과의 충돌이 문서로 남으니 발언을 줄여야 합니다.',
    '편인': '자격·계약·문서로 신분이 바뀝니다. 확정되지 않은 제안은 버려야 합니다.',
    '정인': '시험·임용에 붙고 윗사람의 후원이 붙습니다. 문서와 자격을 확보해야 합니다.'
};
/* ★ v7.7: 한 사주에 한 번만 쓰는 비유. 명리 근거(과다 오행)를 희화화하지 않고 선명하게 만든다. */
const MASTER_WIT = {
    wood: ['나무가 빽빽하면 햇빛이 안 든다. 새 가지를 쳐야 키가 큰다.', '묘목을 심어 놓고 열매부터 따려면 나무가 먼저 지친다.'],
    fire: ['불이 세면 방은 환한데 냄비가 먼저 탄다. 결정을 하루 미루는 일이 밥을 살린다.', '장작을 한꺼번에 넣으면 불은 크지만 국물은 금세 졸아든다.'],
    earth: ['흙이 두꺼우면 발이 빠져 앞으로 나가기 어렵다. 새 일보다 지도부터 다시 그려야 한다.', '밭을 넓히기만 하면 정작 씨 뿌릴 자리가 없다.'],
    metal: ['칼을 항상 들고 있으면 악수할 손이 없다. 기준은 세 줄, 말투는 한 단계 낮춘다.', '칼집 없이 칼을 차고 다니면 먼저 긁히는 것은 자기 허벅지다.'],
    water: ['물이 많으면 배는 뜨지만 방향을 잃는다. 결정 기한을 닻으로 내려야 한다.', '냉수만 마시면 갈증은 잠깐 풀려도 밥은 안 된다.']
};
function pickWit(dom, result) {
    const arr = MASTER_WIT[dom] || MASTER_WIT.earth;
    const i = (result.dayGanIdx + result.pillars[1].jiIdx) % arr.length;
    return arr[i];
}

/* ★ v7.7: 같은 일간·월지라도 일지·강약·관계가 다르면 문장을 바꾼다.
   키는 8자 전체 지문이다. 해·시가 다른 사주에 특정 연도·시주 문장이 재사용되는 것을 막는다. */
const MASTER_STRUCT_VARIANTS = {
    '庚戌辛巳丙辰癸巳': {
        core: '丙(병) 화 일간은 해가 구름 한 겹 뒤에서 밝히는 형국입니다. 감정을 숨기지 못하고 사람을 끌어당기지만, 일지 辰의 습토가 열기를 눌러 쉽게 타오르지 않습니다. 존재 자체가 신호가 되는 유형입니다.',
        strength: '신강 50점의 경계입니다. 기세는 충분하지만 넘치지는 않아, 시작은 화려해도 마무리에서 힘이 분산됩니다. 말이 앞서는 순간 뒤처리가 남에게 넘어갑니다.',
        season: '월지(사회궁) 巳는 여름 화왕의 자리입니다. 다만 일지 辰의 습토가 열기를 눌러, 화를 더 키우기보다 토로 결과를 내는 쪽이 맞습니다. 현장에서 말과 판단으로 승부하는 영업·방송·기술·법조·서비스가 맞습니다.',
        gyeok: '격국은 건록격입니다. 월지 巳가 일간 丙의 뿌리라 자수성가의 힘은 있지만, 년간 庚과 월간 辛의 재성이 앞에서 돈의 방향을 잡습니다. 맞는 업종은 프랜차이즈·기술 자격·전문직·중간 관리처럼 평가 기준이 문서로 남는 자리입니다.',
        social: '관성 1자에 상관 0자이므로 조직의 틀 안에서 자기 사업부를 맡는 자율형입니다. 직급과 평가가 분명한 자리에서 오래 가되, 자기 이름의 성과를 문서로 남겨야 대접을 받습니다.',
        wun: '비견 2자가 버티는 힘은 강하지만, 12운성 건록의 뿌리가 가까운 사람과의 경쟁에서 먼저 드러납니다. 함께 시작한 일은 성과를 나누는 기준을 처음부터 적어 두어야 뒤탈이 없습니다.',
        early: '집안의 재물 흐름이 일찍 눈에 들어왔고, 말과 성과로 인정받는 경험이 남보다 앞섰습니다.',
        late: '말년(시주 癸巳 · 정관 · 건록)은 늦게라도 이름과 기준을 세우는 자리입니다. 예의와 선을 지키면 신뢰가 남고, 문서를 직접 챙기면 흔들리지 않습니다.',
        yong: '일지 辰의 습토가 이미 토를 깔고 있으므로, 용신 토를 더 채우기보다 화를 토로 빼내는 순환이 먼저입니다. 방위는 중앙과 사방, 색은 노란색·갈색, 숫자는 5·10, 계절은 환절기입니다. 업종은 부동산·건축·농업·중개·행정 가운데 문서와 현장을 함께 다루는 자리입니다. 반대로 기신 화(火)·목(木)의 확장·투기·과음은 일지 辰의 습토를 마르게 하므로 먼저 줄이십시오. 야외 확장은 특히 피하십시오.',
        excess: '일지 辰의 습토가 이 열을 받아 주므로, 배출구를 토에 두십시오.',
        daewun: '공동 명의로 시작한 일은 내 이름의 성과를 문서로 남겨야 오래 남습니다.',
        lossRisk: '버는 힘이 있어도 겁재의 부탁은 받지 마십시오. 한 번 건넨 돈은 돌아오지 않고, 문서 없는 약속은 관계만 먼저 끊습니다.',
        lossLead: '신강 50점의 경계라, 이 해는 손실이 이익보다 큰 해입니다.',
        health: '일지 辰의 습토가 열을 머금어 한여름에는 혈압과 수면이 먼저 흔들립니다. 더위가 길어지는 해에는 검진을 앞당기십시오.',
        trap: '치명적인 함정은 기신 화(火)·목(木)이 원국에 3자 박혀 있다는 점입니다. 일지 辰의 습토가 마르면 화를 받아 줄 토가 얇아져, 일을 벌이기만 하고 마무리를 못한 채 혈압이 먼저 오릅니다.',
        month: '이번 달은 계약과 지출을 문서로 남기고, 말로 한 약속은 다음 날 다시 확인하십시오.',
        rule: '평생의 결정 규칙은 하나입니다. 결정은 환절기에 몰아 하고, 화(火)·목(木)이 강한 계절에는 새 계약과 투자를 받지 마십시오. 일지 辰의 습토가 마르는 한여름은 특히 피하십시오.',
        shadow: '일간 丙(병)의 그림자는 자존심입니다. 사과를 해야 할 순간에도 잘못을 인정하면 사람을 잃는다고 믿습니다. 일지 辰의 식신이 이를 웃음으로 덮어, 문제를 키운 뒤에야 드러납니다.',
        final: '넘치는 화를 토로 배출하는 쪽(식상·재성)으로 쓰십시오. 일지 辰이 받아 주는 토가 결과를 남기고, 화만 더하는 해에는 벌인 일이 그대로 새어 나갑니다.'
    },
    '甲寅己巳丙寅癸巳': {
        core: '丙(병) 화 일간은 한낮의 해가 산림 위에 걸린 형국입니다. 감정을 숨기지 못하고 밝은 쪽으로 사람을 끌어당깁니다. 일지 寅의 목이 불을 계속 먹여 기세가 좀처럼 꺾이지 않습니다.',
        strength: '신강 90점이라 기세가 하늘을 찌릅니다. 시작과 선언은 화려하지만 마무리를 남에게 넘기는 습관이 굳어 있습니다. 목이 불을 먹이는 구조라, 힘을 빼는 일보다 방향을 정하는 일이 급합니다.',
        season: '월지(사회궁) 巳는 여름 화왕의 자리이고, 일지 寅의 목이 불을 계속 먹입니다. 열기가 강한 만큼 토로 열을 빼내는 일이 먼저입니다. 사람을 모아 판을 키우는 영업·방송·기술·법조·서비스, 특히 전문직 독립 영역이 맞습니다.',
        gyeok: '격국은 건록격입니다. 월지 巳가 뿌리이고 년지·일지 寅이 불을 거들어, 조직의 틀보다 자기 판을 세울 때 힘이 살아납니다. 맞는 업종은 프랜차이즈·기술 자격·전문직·중간 관리 가운데서도 내 이름을 걸 수 있는 자리입니다.',
        social: '관성 1자에 상관 1자이므로 조직의 규율에 오래 눌러앉기 어려운 명식입니다. 내 이름이 걸린 전문 업무나 독립된 판에서 실력이 값이 됩니다.',
        wun: '비견 2자의 힘은 남의 판에 얹혔을 때 오히려 흐려집니다. 12운성 장생이 년지·일지에 겹쳐 시작은 빠르지만, 자기 몫을 정하지 않으면 기세만 남습니다.',
        early: '집안의 기대를 한 몸에 받았고, 앞에 나서서 판을 벌이는 경험이 일찍 생겼습니다. 다만 벌인 일을 끝까지 붙잡는 훈련은 나중에 붙었습니다.',
        late: '말년(시주 癸巳 · 정관 · 건록)은 사방에 세운 판을 정리하는 자리입니다. 예의와 선을 지키되, 물러날 때를 놓치지 않아야 신뢰가 남습니다.',
        yong: '일지 寅의 목이 토를 극하므로, 용신 토는 더 넣는 것보다 새로 쌓는 것이 중요합니다. 방위는 중앙, 색은 황토색, 숫자는 5·10, 계절은 환절기입니다. 업종은 부동산·건축·농업·중개·행정 가운데 내 이름으로 계약을 따는 자리입니다. 반대로 기신 화(火)·목(木)의 확장·투기·과음은 일지 寅의 목을 더 키우므로 먼저 끊으십시오. 봄철 신규 투자는 받지 마십시오.',
        excess: '일지 寅의 목이 열을 더 키우므로, 배출구를 토에 두십시오.',
        daewun: '공동 투자보다 내 이름으로 지분을 확정할 때 손실이 줄어듭니다.',
        lossRisk: '버틸 힘이 있어도 겁재의 부탁은 받지 마십시오. 한 번 건넨 돈은 돌아오지 않고, 관계만 먼저 끊깁니다.',
        lossLead: '신강 90점의 힘으로도 이 해는 손실이 이익보다 큰 해입니다.',
        health: '일지 寅의 목이 불을 계속 먹여 여름에는 심장 부담이 오래갑니다. 잠을 줄이는 일을 먼저 끊고 검진을 받으십시오.',
        trap: '치명적인 함정은 기신 화(火)·목(木)이 원국에 6자나 박혀 있다는 점입니다. 일지 寅의 목이 불을 계속 먹여, 시작은 크게 하지만 마무리를 남에게 넘기고 몸이 먼저 상합니다.',
        month: '이번 달은 새 판을 벌이지 말고, 이미 벌인 일의 수금과 마무리에 시간을 쓰십시오.',
        rule: '평생의 결정 규칙은 하나입니다. 결정은 환절기에 몰아 하되, 화(火)·목(木)이 강한 봄·여름에는 새 판을 벌리지 마십시오. 일지 寅의 목이 살아 있는 봄에는 기존 약속을 매듭지으십시오.',
        shadow: '일간 丙(병)의 그림자는 명분에 집착하는 자존심입니다. 잘못을 인정하기보다 이론으로 자기 자리를 지키려 합니다. 일지 寅의 편인이 이를 포장해, 감정보다 명분이 앞서게 만듭니다.',
        final: '강한 화를 토로 빼내는 쪽(식상·재성)으로 쓰십시오. 다만 목이 불을 계속 먹이므로, 새 일을 벌이는 해보다 이미 벌인 일을 결과물로 바꾸는 해에 성과가 남습니다.'
    }
};

const MASTER_LIFE_TIP = {
    wood: {
        release: '새 일을 벌이는 대신 이미 시작한 일 하나를 끝내는 데 집중하십시오. 아침 30분 산책으로 간과 근육을 풀고, 밤 11시 이전에 눕는 습관을 들이십시오.',
        fill: '동쪽 창가에서 일하고 청색·녹색을 가까이 두십시오. 신맛 나는 음식과 아침 스트레칭이 부족한 목 기운을 채웁니다.'
    },
    fire: {
        release: '결정을 하루 미루고 오후 9시 이후의 자극과 야식을 끊으십시오. 혈압과 수면 시간을 매주 재십시오.',
        fill: '오전 햇빛을 20분 쬐고 붉은색 소품을 쓰십시오. 커피를 줄이고 따뜻한 음식으로 심장과 혈압을 채우십시오.'
    },
    earth: {
        release: '거처와 수입원을 새로 늘리지 말고 하나로 고정하십시오. 식사 시간을 일정하게 두고 저녁 과식을 끊으십시오.',
        fill: '노란색·갈색 소품과 중앙 자리를 쓰고, 규칙적인 세 끼와 걷기로 위와 비장을 채우십시오.'
    },
    metal: {
        release: '판단 기준을 세 줄로 줄이고 그 기준 밖의 부탁은 거절하십시오. 말투를 한 단계 낮추고 호흡을 길게 쓰십시오.',
        fill: '서쪽 방향과 흰색·금색을 쓰고, 매일 10분 심호흡과 유산소로 폐와 기관지를 채우십시오.'
    },
    water: {
        release: '결정 기한을 정해 그 안에 끝내십시오. 냉수와 과음을 줄이고 밤 11시 이전 취침을 지키십시오.',
        fill: '북쪽 방향과 검은색·남색을 쓰고, 하루 1.5리터의 물과 충분한 수면으로 신장과 허리를 채우십시오.'
    }
};

/* ★ v7.6: 섹션 간 동일 문단(90자 지문)을 제거해 복붙형 반복을 막는다. */
function dedupeMasterSections(sections) {
    const seen = new Set();
    return sections.map(sec => String(sec).replace(/<p>([\s\S]*?)<\/p>/g, (m, inner) => {
        const plain = inner.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        if (!plain) return '';
        const key = plain.slice(0, 90);
        if (seen.has(key)) return '';
        seen.add(key);
        return m;
    })).join('');
}

function masterSection(no, title, paras) {
    const body = paras.filter(Boolean)
        .map(p => `<p>${String(p).replace(/\s{2,}/g, ' ').trim()}</p>`).join('');
    return `<section class="master-block"><h4>${no}. ${title}</h4>${body}</section>`;
}

function buildMasterReadingPrompt(result, options = {}) {
    const P = result.pillars;
    const yd = result.yongshinData;
    const now = options.now || new Date();
    const nowYear = options.year || getMyeongriYear(now);
    const birthYear = result.solarDate.year;
    const hourKnown = result.hourKnown !== false;
    const names = ['년주', '월주', '일주', '시주'];
    const posJi = ['년지', '월지', '일지', '시지'];
    const monthly = getMonthlyFortunes(result, now.getMonth() === 0 && now < findSolarTermTime(now.getFullYear(), 285) ? now.getFullYear()-1 : now.getFullYear(), { now });

    const payload = {
        성별: result.gender === 'female' ? '여명' : '남명',
        생년월일시: `${birthYear}-${String(result.solarDate.month).padStart(2, '0')}-${String(result.solarDate.day).padStart(2, '0')}${result.hourKnown ? '' : ' (시간 모름)'}`,
        전통나이: `${now.getFullYear() - birthYear + 1}세 (${now.getFullYear()}년 기준)`,
        자시규칙: result.jasiRule === 'midnight' ? '자정분일(보정 시각 자정에 일주 변경)'
            : result.jasiRule === 'yajasi' ? '야자시분일(23시 이후 일주 유지·시주만 다음날 자시)'
            : '조자시분일(23시부터 다음날 일주·시주)',
        사주팔자: P.slice(0, hourKnown ? 4 : 3).map((p, i) => `${names[i]}(${p.gan.name}${p.ji.name})`).join(' '),
        십성: {
            년간: result.sipseongs[0], 월간: result.sipseongs[1], 일간: '일간(본인)', 시간: hourKnown ? result.sipseongs[3] : '미상',
            년지: calcSipseong(result.dayGanIdx, JI_BONGI[P[0].jiIdx]),
            월지: calcSipseong(result.dayGanIdx, JI_BONGI[P[1].jiIdx]),
            일지: calcSipseong(result.dayGanIdx, JI_BONGI[P[2].jiIdx]),
            시지: hourKnown ? calcSipseong(result.dayGanIdx, JI_BONGI[P[3].jiIdx]) : '미상'
        },
        십이운성: posJi.reduce((a, n, i) => { if (i === 3 && !hourKnown) return a; a[n] = result.wunseongs[i]; return a; }, {}),
        십이운성거법: posJi.reduce((a, n, i) => { if (i === 3 && !hourKnown) return a; a[n] = result.wunseongsGeo[i]; return a; }, {}),
        납음오행: posJi.reduce((a, n, i) => { if (i === 3 && !hourKnown) return a; a[n] = result.naeums[i].ko; return a; }, {}),
        오행분포: ['wood', 'fire', 'earth', 'metal', 'water'].map(o => `${OHAENG_HANJA[o]}(${result.ohaengCount[o] || 0})`).join(', '),
        신강신약: { 판정: yd.strengthText, 점수: yd.score, 용신: yd.yongshin, 희신: yd.heeshin },
        격국: result.gyeokguk,
        ...buildPromptStructure(result, nowYear),
        형충파해: (result.hyeongchungDetails || []).map(d => `${d.a}·${d.b} ${HC_TYPE_KOR[d.type]}`),
        신살: analyzeSinsal(result).all.filter(s => hourKnown || !s.where.some(w => w.startsWith('시'))).map(s => `${s.name}(${s.hanja}) ${s.where.join('·')}`),
        공망: gongmangOf(result).map(g => g.hangul).join('·'),
        대운: result.daewoon.daewoons.filter(d => d.endYear >= nowYear).map(d => ({
            대운: `${d.index}대운 ${d.ganjiKor}(${d.ganji}) · ${d.sipseong} · ${d.wunseong} · ${d.sinsal}`,
            기간: `${d.startYear}~${d.endYear}년 (한국나이 ${d.startAgeLabel !== undefined ? d.startAgeLabel : d.startAge}~${d.endAge}세)`,
            세운: d.years.map(y => `${y.year} ${y.ganjiKor}(${y.sipseong}·${y.wunseong}·${y.sinsal})`).join(', ')
        })),
        올해: `${nowYear}년`,
        월운: monthly.map(m => `${m.month}월 ${m.ganjiKor}(${m.sipseong}·${m.fit})`)
    };

    return { system: MASTER_READING_SYSTEM_PROMPT, user: JSON.stringify(payload, null, 2), payload };
}

function buildMasterReading(result, options = {}) {
    const p = buildCoreNarrative(result);
    const P = result.pillars;
    const yd = result.yongshinData;
    const now = options.now || new Date();
    const nowYear = options.year || getMyeongriYear(now);
    const birthYear = result.solarDate.year;
    const nowAge = new Date().getFullYear() - birthYear + 1;
    const hourKnown = result.hourKnown !== false;
    const dwList = result.daewoon.daewoons;
    const cdw = currentDaewoonForYear(dwList, nowYear);
    if (!cdw) {
        const reason = (nowYear < dwList[0].startYear || (nowYear === getMyeongriYear() && new Date() < dwList[0].startDate)) ? '아직 첫 대운이 시작되지 않았습니다.' : '현재 연도가 계산된 대운 범위를 벗어났습니다.';
        return '<p>' + reason + ' 원국과 세운을 중심으로 살펴보십시오.</p>' +
            '<p>원국 관계: ' + (result.hyeongchungDetails || []).map(d=>d.a+'·'+d.b+' '+HC_TYPE_KOR[d.type]).join(' · ') + '</p>' +
            buildCharacterProfile(result).html;
    }
    const nextDw = dwList[cdw.index] || null;
    const scan = generateAllFortunes(P, result.dayGanIdx, result.dayPillar.jiIdx, birthYear, nowYear, 5, hourKnown, dwList);
    const thisYear = scan[0] || null;
    const nextYear = scan[1] || null;
    const cdwInfo = dwGradeInfo(result, cdw);
    const surf = pickSurfaceSipseong(result);
    const inner = pickInnerSipseong(result);
    const gm = gongmangOf(result);
    const gmWhere = [];
    P.forEach((q, i) => {
        if (i === 3 && !hourKnown) return;
        if (gm.some(g => g.name === q.ji.name)) gmWhere.push(['년지', '월지', '일지', '시지'][i]);
    });
    const gmText = gmWhere.length
        ? `공망은 ${gm.map(g => g.hangul).join('·')}이고 ${gmWhere.join('·')}가 비어 있습니다. 그 자리의 인연과 재산은 문서와 현금으로 바꾸어 두어야 합니다.`
        : `공망은 ${gm.map(g => g.hangul).join('·')}이나 원국 네 자리에는 걸리지 않았습니다.`;
    const yongOh = yd.yongshinOhaeng;
    const gisinOh = getGisinOhaeng(result.dayGan, yd.isStrong, yd);
    const gb = OHAENG_GILBANG[yongOh] || OHAENG_GILBANG[p.least];
    const totalChars = p.totalChars;

    const s1 = masterSection(1, '일간과 일주로 본 본연의 기질', [
        `일간은 ${p.dayGan.name}(${p.dayGan.hangul})이며 ${p.day.core} 강점은 ${p.day.strength}이고, 보완할 습관은 ${p.day.habit}입니다.`,
        `월지 ${P[1].ji.name}(${P[1].ji.hangul})${josaOf(P[1].ji.hangul, '은')} ${p.month.env} ${p.month.social}`,
        `일주는 ${P[2].gan.name}${P[2].ji.name}(${P[2].gan.hangul}${P[2].ji.hangul})이고, 일지의 본기 십성은 ${p.iljiSip}입니다. ${p.ilji}`,
        `가장 발달한 십성은 ${p.topSip} ${p.topCount}자입니다. ${p.top.strength}이 실질적인 강점이고, ${p.top.caution}을 줄여야 합니다.`,
        `겉으로 드러나는 십성은 ${surf}이고, 지지 본기에서 반복되는 십성은 ${inner}입니다. ${surfaceInnerText(surf, inner, { polite: true })}`
    ]);

    const s2 = masterSection(2, '월지 기운과 십성 흐름으로 본 사회적 환경', [
        `이 환경은 ${p.month.field} 계열의 일을 요구합니다.`,
        `격국은 ${result.gyeokguk}입니다. ${p.career}`,
        `일의 방식은 ${p.careerMode}입니다. ${p.topSip === '편관' || p.topSip === '정관' ? '절차와 평가가 분명한 자리에서 책임을 문서로 남겨야 합니다.' : '전문성과 결과물을 수치로 남겨야 평가가 오래갑니다.'}`,
        `주의할 점은 ${p.top.caution}입니다. ${p.month.risk}`,
        `직업 적성은 ${p.top.work}${josaOf(p.top.work, '과')} ${p.field}가 맞습니다. 한 분야를 깊게 파고들되 사람을 대하는 방식은 ${p.day.relation}`
    ]);

    const s3 = masterSection(3, '십성 구성의 장단점과 현재의 변화', [
        `원국에서 ${p.topSip} 기운이 ${p.topCount}자로 가장 두껍습니다. ${p.top.strength}이 장점으로 드러나고, ${p.top.caution}이 반복되는 약점입니다.`,
        `반대로 ${ohaengLabel(p.least)}가 ${result.ohaengCount[p.least] || 0}자로 가장 얇습니다. ${p.lack.lack}`,
        gmText,
        `현재 대운은 ${cdw.index}대운 ${cdw.ganjiKor} ${cdw.startAge}~${cdw.endAge}세(${cdw.startYear}~${cdw.endYear}년)입니다. ${dwVerdictText(result, cdw)}`,
        thisYear ? `올해는 년주 ${P[0].gan.name}${P[0].ji.name}의 흐름 위에서 ${yearBrief(thisYear)} ${thisYear.jiRelations.join(' ')}` : '',
        nextYear ? `내년은 년주 ${P[0].gan.name}${P[0].ji.name}의 흐름 위에서 ${yearBrief(nextYear)}` : '',
        `다음 대운은 ${nextDw ? `${nextDw.index}대운 ${nextDw.ganjiKor}(${nextDw.startAge}~${nextDw.endAge}세, ${nextDw.startYear}~${nextDw.endYear}년)` : '계산 범위에 없습니다'}. ${dwTransitionText(result, cdw)}`
    ]);

    const dom = p.dom;
    const domCount = p.domCount;
    const least = p.least;
    // ★ v11.6(B1/B2): 신약에서 최다 오행이 용신·희신이면 '넘치는 기운'이 아니라 받쳐 주는 기운이다.
    const domIsSupport = !yd.isStrong && (dom === yd.yongshinOhaeng || dom === yd.heeshinOhaeng);
    const domExcess = domCount >= 3 && !domIsSupport;
    const s4 = masterSection(4, '오행 분포를 기준으로 한 실생활 보완', [
        `오행 분포는 ${['wood', 'fire', 'earth', 'metal', 'water'].map(o => `${OHAENG_KOR[o]} ${result.ohaengCount[o] || 0}`).join(' · ')}입니다(총 ${totalChars}자 기준). 가장 두꺼운 기운은 ${OHAENG_KOR[dom]} ${domCount}자이고, 가장 얇은 기운은 ${OHAENG_KOR[least]} ${result.ohaengCount[least] || 0}자입니다.`,
        domExcess
            ? `${OHAENG_KOR[dom]} ${domCount}자의 과다는 ${p.excess.excess} ${p.excess.action}`
            : domIsSupport
                ? `${OHAENG_KOR[dom]} ${domCount}자는 이 사주를 받쳐 주는 기운입니다. 넘친다고 덜어낼 쪽이 아니라, 일과 생활에 붙여 둘수록 힘이 됩니다.`
                : `${OHAENG_KOR[dom]} ${domCount}자는 가장 두꺼운 축이지만 수로는 넉넉하지 않습니다. 이 기운을 쓰는 일을 하나 정해 꾸준히 이어 가면 좋습니다.`,
        `${OHAENG_KOR[least]}의 부족은 ${p.lack.lack} ${p.lack.action}`,
        `용신 ${ohaengLabel(yongOh)}을 실생활로 옮기면 방위는 ${gb.dir}, 색은 ${gb.color}, 숫자는 ${gb.num}, 계절은 ${gb.season}입니다. 업종은 ${gb.job} 계열이 맞습니다.`,
        `기신 ${gisinOh.map(ohaengLabel).join('·')}${josaOf(gisinOh.map(ohaengLabel).join('·'), '이')} 강한 시기에는 그 오행이 상징하는 확장·투기·과음을 먼저 줄여야 합니다.`
    ]);

    const jaeCount = (p.counts['정재'] || 0) + (p.counts['편재'] || 0);
    const wealthUp = scan.filter(f => f.grade === 'gil' && (f.sipseong === '정재' || f.sipseong === '편재')).map(f => `${f.year}년`).slice(0, 2);
    const wealthLoss = scan.filter(f => f.grade === 'hyung' && (f.sipseong === '겁재' || f.sipseong === '편관' || f.sipseong === '상관')).map(f => `${f.year}년`).slice(0, 2);
    const wealthMixed = scan.filter(f => f.grade === 'ban').map(f => `${f.year}년`).slice(0, 2);
    const wealthTone = cdwInfo.meta.domains.wealth;
    const wealthText = `재물운 — 재성은 원국에 ${jaeCount}자입니다. ${jaeCount === 0 ? '돈이 들어와도 통장에 남지 않기 쉬우므로 수입이 생길 때마다 자산으로 바꾸는 장치가 먼저 필요합니다.' : `재성 ${jaeCount}자로 수입의 통로가 있습니다. ${p.top.group === '재성' ? p.top.strength + '이 돈을 만드는 힘입니다.' : '수입을 자산으로 묶는 관리가 먼저입니다.'}`} ${wealthTone} ${wealthUp.length ? `돈이 실제로 남는 해는 ${wealthUp.join('·')}입니다.` : '가까운 5년 안에 돈이 확실히 남는 해는 없습니다.'} ${wealthLoss.length ? (jaeCount === 0 ? `지출이 새는 해는 ${wealthLoss.join('·')}입니다.` : `목돈이 깨지는 해는 ${wealthLoss.join('·')}입니다.`) : ''} ${jaeCount > 0 && wealthMixed.length ? `들어오고 동시에 새는 해는 ${wealthMixed.join('·')}입니다.` : ''}`;

    const s5 = masterSection(5, '주요 영역별 종합 해석', [
        wealthText,
        `연애·결혼운 — 관계에서는 생활 리듬과 비용 배분을 먼저 합의해야 합니다. ${cdwInfo.meta.domains.relationship}`,
        `직업 적성 — ${p.careerMode}입니다. ${p.top.work}${josaOf(p.top.work, '과')} ${p.field}가 중심입니다. ${cdwInfo.meta.domains.career}`,
        `건강운 — ${OHAENG_BODY[dom]}이 먼저 반응하기 쉬우며 ${domExcess ? p.excess.excess + ' ' : ''}${cdwInfo.meta.domains.health} 수면과 식사 시간을 먼저 고정하십시오.`
    ]);

    const s6 = masterSection(6, '사주의 균형을 맞추는 삶의 태도', [
        `가장 큰 습관의 위험은 ${p.top.caution}입니다. 이 습관이 반복되는 순간 ${p.top.group} 기운이 사람과 돈을 먼저 소모합니다.`,
        `부족한 ${ohaengLabel(p.least)}는 매일의 작은 습관으로 보완해야 합니다.`,
        domExcess
            ? `넘치는 ${ohaengLabel(dom)}는 기술·창작·운동처럼 밖으로 배출하는 일에 써야 합니다.`
            : domIsSupport
                ? `이 사주를 받쳐 주는 ${ohaengLabel(dom)}는 억지로 빼내기보다 일과 생활에 붙여 두는 쪽이 맞습니다.`
                : `${ohaengLabel(dom)}는 많지 않지만 이 사주의 중심축입니다. 그 기운을 쓰는 일을 꾸준히 이어 가야 합니다.`,
        `관계에서는 ${p.day.relation} 결정을 내릴 때는 ${gb.season}에 중요한 일을 모으고, 기신이 강한 시기에는 새 계약과 투자를 받지 마십시오.`
    ]);

    return `<div class="master-reading">
        ${dedupeMasterSections([s1, s2, s3, s4, s5, s6])}
        <p class="master-reading-foot">※ 위 통변은 입력된 원국·대운·세운의 계산값만을 근거로 한 판단입니다. 사람의 선택과 환경이 언제나 운보다 먼저입니다.</p>
    </div>`;
}

function buildMasterReadingLegacy(result, options = {}) {
    const P = result.pillars;
    const yd = result.yongshinData;
    const now = options.now || new Date();
    const nowYear = options.year || getMyeongriYear(now);
    const birthYear = result.solarDate.year;
    const nowAge = new Date().getFullYear() - birthYear + 1;
    const isMale = result.gender !== 'female';
    const dayGan = result.dayGan;
    const deep = DAY_GAN_DEEP[dayGan.name] || DAY_GAN_DEEP['甲'];
    const md = MONTH_DEEP[P[1].jiIdx] || MONTH_DEEP[0];
    const gk = GYEOKGUK_DEEP[result.gyeokguk] || { fit: '', fail: '', field: '' };
    const sv = MASTER_STRUCT_VARIANTS[P.slice(0, result.hourKnown === false ? 3 : 4).map(p => p.gan.name + p.ji.name).join('')] || {};
    const counts = getSipseongCounts(result).counts;
    const topSip = Object.keys(counts).sort((a, b) => (counts[b] || 0) - (counts[a] || 0))[0] || '비견';
    const topCount = counts[topSip] || 0;
    const iljuKey = `${P[2].gan.name}${P[2].ji.name}`;
    const ilju = ILJU_PROFILE[iljuKey] || { key: '일주', core: '', strength: '', caution: '' };
    const hourKnown = result.hourKnown !== false;
    const totalChars = hourKnown ? 8 : 6;
    const dwList = result.daewoon.daewoons;
    const cdw = currentDaewoonForYear(dwList, nowYear);
    if (!cdw) {
        const reason = (nowYear < dwList[0].startYear || (nowYear === getMyeongriYear() && new Date() < dwList[0].startDate)) ? '아직 첫 대운이 시작되지 않았습니다.' : '현재 연도가 계산된 대운 범위를 벗어났습니다.';
        return '<p>' + reason + ' 원국과 세운을 중심으로 살펴보십시오.</p>' +
            '<p>원국 관계: ' + (result.hyeongchungDetails || []).map(d=>d.a+'·'+d.b+' '+HC_TYPE_KOR[d.type]).join(' · ') + '</p>' +
            buildCharacterProfile(result).html;
    }
    const nextDw = dwList[cdw.index] || null;
    const scan = generateAllFortunes(P, result.dayGanIdx, P[2].jiIdx, birthYear, nowYear, 5, hourKnown, dwList);
    const thisYear = scan.find(f => f.year === nowYear) || null;
    const nextYear = scan.find(f => f.year === nowYear + 1) || null;
    const monthly = getMonthlyFortunes(result, now.getMonth() === 0 && now < findSolarTermTime(now.getFullYear(), 285) ? now.getFullYear()-1 : now.getFullYear(), { now });
    const curMonth = monthly.find(m => m.isCurrent) || monthly[0];
    const dwRelSentence = (cdw.desc || '').match(/원국의 관계는[^.]*\./)?.[0] || '';
    const dwRelText = dwRelSentence ? toPolite(dwRelSentence) : '';
    const gm = gongmangOf(result);
    const gmWhere = [];
    P.forEach((p, i) => {
        if (i === 3 && !hourKnown) return;
        if (gm.some(g => g.name === p.ji.name)) gmWhere.push(['년지', '월지', '일지', '시지'][i]);
    });
    const gmText = gmWhere.length
        ? `공망은 ${gm.map(g => g.hangul).join('·')}이고 ${gmWhere.join('·')}가 비어 있습니다. 그 자리의 인연과 재산은 채워도 오래 남지 않으니, 그 자리에서 얻은 것을 문서와 현금으로 바꾸어 두십시오.`
        : `공망은 ${gm.map(g => g.hangul).join('·')}입니다. 원국에 걸린 자리는 없습니다. 공망을 이유로 결정을 미루지 말고, 대운·세운이 그 자리를 채우는 해에 움직이십시오.`;

    const bait = `${['wood', 'fire', 'earth', 'metal', 'water'].map(o => `${OHAENG_HANJA[o]} ${result.ohaengCount[o] || 0}`).join(' · ')}`;

    /* ── ① 일간·일주 ── */
    const surf = pickSurfaceSipseong(result);
    const inner = pickInnerSipseong(result);
    const spouseSip = calcSipseong(result.dayGanIdx, JI_BONGI[P[2].jiIdx]);
    const dayWun = result.wunseongs[2];
    const s1 = masterSection(1, '일간과 일주로 본 본연의 기질', [
        sv.core || `일간은 ${dayGan.name}(${dayGan.hangul}) ${OHAENG_KOR[dayGan.ohaeng]}입니다. ${toPolite(deep.core)}`,
        sv.strength || (yd.isStrong ? toPolite(deep.strong) : toPolite(deep.weak)),
        `배우자궁이자 내면의 자리인 일지 ${P[2].ji.name}(${P[2].ji.hangul})의 본기 십성은 ${spouseSip}이고, 일간 기준 십이운성은 ${dayWun}입니다. ${WUNSEONG_MASTER[dayWun] || ''} ${SPOUSE_SIP_MASTER[spouseSip] || ''}`,
        surfaceInnerText(surf, inner, { polite: true }),
        `일주는 ${iljuKey}(${P[2].gan.hangul}${P[2].ji.hangul})로 '${ilju.key}'에 해당합니다. 타고난 무기는 ${ilju.strength}이며, 반복되는 실수는 ${toPolite(ilju.caution)}`
    ]);

    /* ── ② 월지·사회 환경 ── */
    const season = SEASON_INFO[CHAR_SEASON[P[1].jiIdx]] || SEASON_INFO.spring;
    const gwanCount = (counts['정관'] || 0) + (counts['편관'] || 0);
    const sanggwan = counts['상관'] || 0;
    const orgGyeok = ['정관격(正官格)', '정인격(正印格)', '건록격(建禄格)'].includes(result.gyeokguk);
    const isOrg = sanggwan === 0 && (gwanCount >= 2 || (orgGyeok && gwanCount >= 1));
    const careerMode = isOrg
        ? (/건록|양인/.test(result.gyeokguk) ? '조직 내 자율형' : '조직형')
        : '전문·독립형';
    const sipList = Object.entries(counts).filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}자`).join(' · ');
    const wunLine = ['년지', '월지', '일지'].map((n, i) => `${n} ${result.wunseongs[i]}`)
        .concat(hourKnown ? [`시지 ${result.wunseongs[3]}`] : []).join(' · ');
    const s2 = masterSection(2, '월지 기운과 십성 흐름으로 본 사회적 환경', [
        sv.season || `월지(사회궁)는 ${P[1].ji.name}(${P[1].ji.hangul})이며 ${season.noun} ${season.ki}의 계절입니다. ${toPolite(md.env)} 이 계절이 요구하는 분야는 ${md.field}입니다.`,
        sv.gyeok || `격국은 ${result.gyeokguk}입니다. ${toPolite(gk.fit)} ${toPolite(gk.fail)} 맞는 업종은 ${gk.field}입니다.`,
        `원국의 십성 분포는 ${sipList}입니다. ${sv.social || (isOrg
            ? (careerMode === '조직 내 자율형'
                ? `관성 ${gwanCount}자에 상관 ${sanggwan}자이므로 조직의 틀 안에서 자기 사업부를 맡는 자율형입니다. 직급과 평가가 분명한 자리에서 오래 가되, 자기 이름의 성과를 문서로 남겨야 대접을 받습니다.`
                : `관성 ${gwanCount}자에 상관 ${sanggwan}자이므로 조직의 절차 안에서 실력을 발휘하는 명식입니다. 직급과 평가가 분명한 자리에서 오래 가고, 그 안에서 전문성을 쌓아야 대접을 받습니다.`)
            : `관성 ${gwanCount}자에 상관 ${sanggwan}자이므로 조직의 규율에 오래 눌러앉기 어려운 명식입니다. 내 이름이 걸린 전문 업무나 독립된 판에서 실력이 값이 됩니다.`)}`,
        `십이운성은 ${wunLine}입니다. ${sv.wun || (SIPSEONG_CORE[result.sipseongs[1]] ? toPolite(SIPSEONG_CORE[result.sipseongs[1]].work) : '')}`
    ]);

    /* ── ③ 십성 장단점 · 인생 흐름 · 현재 변곡점 ── */
    const groupOf = { '비견': '비겁', '겁재': '비겁', '식신': '식상', '상관': '식상', '편재': '재성', '정재': '재성', '편관': '관성', '정관': '관성', '편인': '인성', '정인': '인성' };
    const groupCount = { '비겁': 0, '식상': 0, '재성': 0, '관성': 0, '인성': 0 };
    Object.entries(counts).forEach(([k, v]) => { if (groupOf[k]) groupCount[groupOf[k]] += v; });
    const absent = Object.entries(groupCount).filter(([, v]) => v === 0).map(([k]) => k);
    const early = result.sipseongs[0];
    const mid = result.sipseongs[1];
    const malSip = hourKnown ? result.sipseongs[3] : result.sipseongs[1];
    const thisSip = thisYear ? thisYear.sipseong : '';
    const yearTone = f => f ? (f.total.includes('손실이 이익보다 큰') ? 'loss' : f.total.includes('맞서는') ? 'mixed' : 'gain') : '';
    const yearRisk = sip => (sip === '겁재' && sv.lossRisk)
        ? sv.lossRisk
        : (MASTER_YEAR_RISK[sip] || sv.lossRisk || '');
    const yearText = (f, sip) => {
        if (!f) return '';
        const tone = yearTone(f);
        const risk = yearRisk(sip);
        if (tone === 'gain') return `${f.year}년은 이익이 손실보다 큰 해입니다. ${MASTER_YEAR_EVENT[sip] || ''}`;
        if (tone === 'mixed') return `${f.year}년은 이익과 손실이 맞서는 해입니다. ${MASTER_YEAR_EVENT[sip] || ''} ${risk}`;
        const lead = sv.lossLead
            ? sv.lossLead.replace('이 해는', `${f.year}년은`)
            : `${f.year}년은 손실이 이익보다 큰 해입니다.`;
        return `${lead} ${risk}`;
    };
    const s3 = masterSection(3, '십성 구성의 장단점과 인생 흐름', [
        `원국에서 세력을 이룬 십성은 ${topSip} ${topCount}자로 일간을 제외한 ${totalChars - 1}자의 ${Math.round(topCount / (totalChars - 1) * 100)}%입니다. ${groupOf[topSip]} 무리는 ${groupCount[groupOf[topSip]]}자입니다. ${SIPSEONG_GROUP_DIRECT[groupOf[topSip]] || ''}`,
        absent.length
            ? `반대로 ${absent.join('·')}은 원국 ${totalChars}자에 한 글자도 없습니다. ${absent.map(g => MASTER_ABSENT[g]).join(' ')}`
            : '오행 오십성의 다섯 무리가 모두 원국에 한 자씩은 자리를 잡았습니다. 어느 하나가 완전히 끊긴 구멍은 없고, 대신 어느 무리도 압도하지 못해 판단이 여러 갈래로 갈립니다.',
        gmText,
        `초년(년주 ${P[0].gan.name}${P[0].ji.name} · ${early} · ${result.wunseongs[0]})은 ${toPolite(STAGE_SIPSEONG_DEEP[early] || '')} ${sv.early || toPolite(md.early)}`,
        `중년(월주 ${P[1].gan.name}${P[1].ji.name} · ${mid} · ${result.wunseongs[1]} / 일주 ${iljuKey} · ${spouseSip})은 ${SIPSEONG_CORE[mid] ? toPolite(SIPSEONG_CORE[mid].social) : ''} ${toPolite(ilju.caution)}`,
        hourKnown
            ? (sv.late || `말년(시주 ${P[3].gan.name}${P[3].ji.name} · ${malSip} · ${result.wunseongs[3]})은 ${SIPSEONG_CORE[malSip] ? toPolite(SIPSEONG_CORE[malSip].social) : ''} 노후에는 이 기운이 그대로 드러납니다.`)
            : `시주를 모르므로 말년은 월지(${P[1].ji.name})와 대운으로만 판정합니다. ${toPolite(SIPSEONG_CORE[mid] ? SIPSEONG_CORE[mid].warn : '')}`,
        `지금은 ${cdw.index}대운 ${cdw.ganjiKor}(${cdw.ganji}) ${cdw.startAge}~${cdw.endAge}세(${cdw.startYear}~${cdw.endYear}년) 구간의 ${nowYear - cdw.startYear + 1}년째이고, ${nowYear}년은 전통나이 ${nowAge}세입니다. 이 대운은 ${Math.max(0, cdw.endYear - nowYear)}년 남았습니다. ${dwRelText} ${MASTER_DW_DIRECTIVE[cdw.sipseong] || ''} ${sv.daewun || ''}`,
        thisYear
            ? `올해 세운은 ${thisYear.year}년 ${thisYear.ganjiKor}(${thisSip})이고 전통나이 ${nowAge}세입니다. ${yearText(thisYear, thisSip)} ${yearDaewunRelation(thisYear, cdw)}${thisYear.chungWith && thisYear.chungWith.length ? ` 원국 ${thisYear.chungWith.join('·')}와 충이 걸려 그 결정이 관계와 거처까지 흔듭니다.` : ''}${nextYear ? ` 내년 세운은 ${nextYear.year}년 ${nextYear.ganjiKor}(${nextYear.sipseong})입니다. ${yearText(nextYear, nextYear.sipseong)}` : ''}`
            : '',
        `이번 달은 ${curMonth.month}월 ${curMonth.ganjiKor}(${curMonth.sipseong}·${curMonth.fit})입니다. ${sv.month || MASTER_MONTH_DIRECT[curMonth.sipseong] || ''}`
    ]);

    /* ── ④ 오행 보완책 ── */
    const order = ['wood', 'fire', 'earth', 'metal', 'water'];
    const dom = yd.dominantOhaeng || order.slice().sort((a, b) => (result.ohaengCount[b] || 0) - (result.ohaengCount[a] || 0))[0];
    const domCount = result.ohaengCount[dom] || 0;
    const least = order.filter(o => o !== dom).sort((a, b) => (result.ohaengCount[a] || 0) - (result.ohaengCount[b] || 0))[0];
    const leastCount = result.ohaengCount[least] || 0;
    const yongOh = yd.yongshinOhaeng;
    const gisinOh = getGisinOhaeng(dayGan, yd.isStrong, yd);
    const gisinLabel = gisinOh.map(ohaengLabel).join('·');
    const gb = OHAENG_GILBANG[yongOh];
    const yongLabel = ohaengLabel(yongOh);
    const s4 = masterSection(4, '오행 분포를 절대 기준으로 한 실생활 보완책', [
        `주어진 오행 분포는 ${bait}입니다(총 ${totalChars}자 기준). 이 수치를 그대로 기준으로 삼습니다. 가장 두꺼운 기운은 ${OHAENG_KOR[dom]} ${domCount}자이고, 가장 얇은 기운은 ${OHAENG_KOR[least]} ${leastCount}자입니다.`,
        `${OHAENG_KOR[dom]} ${domCount}자가 만든 과다는 ${toPolite(OHAENG_EXCESS_DIRECT[dom])} 다스리는 방법은 ${MASTER_LIFE_TIP[dom].release}${sv.excess ? ` ${sv.excess}` : ''}`,
        leastCount === 0
            ? `${OHAENG_KOR[least]}${josaOf(OHAENG_KOR[least], '은')} 원국에 한 글자도 없습니다. ${MASTER_OHAENG_LACK[least]} 채우는 방법은 ${MASTER_LIFE_TIP[least].fill}`
            : `${OHAENG_KOR[least]}는 ${leastCount}자로 가장 얇습니다. ${MASTER_OHAENG_LACK[least]} 보충은 ${MASTER_LIFE_TIP[least].fill}`,
        sv.yong || `용신 ${yongLabel}${josaOf(yongLabel, '을')} 실생활로 옮기면 방위는 ${gb.dir}, 색은 ${gb.color}, 숫자는 ${gb.num}, 계절은 ${gb.season}입니다. 업종은 ${gb.job} 계열이 맞습니다. 반대로 기신 ${gisinLabel}${josaOf(gisinLabel, '이')} 상징하는 확장·투기·과음을 먼저 줄여야 합니다.`,
        `비유하자면 ${pickWit(dom, result)}`
    ]);

    /* ── ⑤ 영역별 ── */
    const jaeOh = ohaengOfGroup(dayGan.ohaeng, '재성');
    const jaeCount = result.ohaengCount[jaeOh] || 0;
    const jaeWhere = whereOf(result, ['편재', '정재']);
    const sikCount = (counts['식신'] || 0) + (counts['상관'] || 0);
    const bigCount = (counts['비견'] || 0) + (counts['겁재'] || 0);
    const wealthFlags = scan.filter(f => f.year >= nowYear).map(f => ({
        year: `${f.year}년`,
        good: (f.sipseong === '편재' || f.sipseong === '정재') && !f.total.includes('손실이 이익보다 큰'),
        bad: (f.sipseong === '겁재' || f.chungWith.includes('일지')) && !f.total.includes('이익이 손실보다 큰')
    }));
    const wealthUp = wealthFlags.filter(f => f.good && !f.bad).map(f => f.year).slice(0, 2);
    const wealthLoss = wealthFlags.filter(f => f.bad && !f.good).map(f => f.year).slice(0, 2);
    const wealthMixed = wealthFlags.filter(f => f.good && f.bad).map(f => f.year).slice(0, 2);
    const wealthGainText = jaeCount === 0
        ? '재성이 없어 특정 해의 큰돈을 기대하기보다 들어오는 돈을 즉시 묶는 쪽이 맞습니다.'
        : (bigCount >= 2 || jaeCount >= 3
            ? (wealthUp.length ? `돈이 들어오는 해는 ${wealthUp.join('·')}입니다.` : '가까운 5년 안에 큰돈이 들어오는 해는 없습니다.')
            : (wealthUp.length ? `돈이 실제로 남는 해는 ${wealthUp.join('·')}입니다.` : '가까운 5년 안에 돈이 확실히 남는 해는 없습니다.'));
    const wealthMixedText = jaeCount > 0 && wealthMixed.length
        ? `들어오고 동시에 새는 해는 ${wealthMixed.join('·')}입니다. 그 해에는 들어온 돈의 절반을 바로 묶으십시오.`
        : '';
    const spouseGroup = isMale ? '재성' : '관성';
    const spouseOh = ohaengOfGroup(dayGan.ohaeng, spouseGroup);
    const spouseCount = result.ohaengCount[spouseOh] || 0;
    const iljiBroken = (result.hyeongchungDetails || []).some(d =>
        (d.a === '일지' || d.b === '일지') && ['chung', 'hyeong', 'pa'].includes(d.type));
    const breakYears = scan.filter(f => f.year >= nowYear && (f.chungWith.includes('일지') || f.sipseong === '상관')).map(f => `${f.year}년`).slice(0, 2);
    const moveYears = scan.filter(f => f.year >= nowYear && (f.sipseong === '상관' || f.sipseong === '편관')).map(f => `${f.year}년`).slice(0, 2);
    const s5 = masterSection(5, '주요 영역별 종합 해석', [
        `재물운 — 재성 오행은 ${ohaengLabel(jaeOh)}이고 원국에 ${jaeCount}자입니다. ${jaeWhere ? `자리는 ${jaeWhere}입니다. ` : ''}${jaeCount === 0
            ? '돈이 들어와도 손에 쥐지 못하는 구조입니다. 수입이 생길 때마다 자산으로 즉시 바꾸는 장치가 먼저입니다.'
            : jaeCount >= 3
                ? '재성이 넘쳐 돈은 도는데 관리가 안 됩니다. 수입원을 하나로 고정하고 지출 상한을 숫자로 정해야 합니다.'
                : bigCount >= 2
                    ? '재성이 자리를 잡았지만 비겁이 옆에 붙어 버는 돈과 새는 돈이 함께 움직입니다. 남는 돈은 버는 돈이 아니라 묶는 돈이 결정합니다.'
                    : '벌어들인 돈이 재산으로 남는 구조입니다. 이 자리를 키우는 일에 힘을 모아야 합니다.'} ${sikCount > 0 && jaeCount > 0 ? `식상 ${sikCount}자에서 재성으로 이어지는 식상생재(食傷生財)가 살아 있어 기술과 재능이 그대로 돈이 됩니다.` : '식상과 재성의 연결이 약해 재능이 값으로 바뀌는 통로가 좁습니다.'} ${wealthGainText} ${wealthLoss.length ? (jaeCount === 0
            ? `돈이 나가는 해는 ${wealthLoss.join('·')}이므로 그 해에는 보증과 확장을 끊고 들어온 돈을 바로 묶으십시오.`
            : `목돈이 깨지는 해는 ${wealthLoss.join('·')}이므로 그 해에는 보증과 확장을 끊으십시오.`) : ''} ${wealthMixedText}`,
        `연애·결혼운 — 배우자궁인 일지 ${P[2].ji.name}(${P[2].ji.hangul})의 본기 십성은 ${spouseSip}이고, 배우자성(${spouseGroup} ${ohaengLabel(spouseOh)})은 ${spouseCount}자입니다. ${spouseCount === 0
            ? '배우자성이 원국에 없어 인연이 들어와도 붙잡지 못하는 명식입니다. 관계를 스스로 만들기보다 상대가 들어오는 방식으로 맺어지고, 기준이 흐려지면 오래 끌기만 합니다.'
            : iljiBroken
                ? '배우자성은 있으나 일지에 충·형이 걸렸습니다. 결혼은 하지만 배우자와 부딪히는 자리가 반복되므로 역할과 돈의 배분을 먼저 합의해야 합니다.'
                : '배우자성이 자리를 잡고 일지도 깨끗합니다. 혼인 뒤에 재산이 늘고 배우자 덕을 보는 구조입니다.'} ${breakYears.length ? `관계가 흔들리는 해는 ${breakYears.join('·')}입니다.` : '가까운 5년 안에 관계가 끊기는 해는 없습니다.'}`,
        `직업 적성 — 격국 ${result.gyeokguk}과 월지 ${P[1].ji.name} 기운을 보면 ${careerMode}입니다. ${isOrg ? '직급과 평가가 분명한 조직에서 오래 가지만, 승진·평가의 근거를 스스로 챙겨야 합니다.' : '단독 계약과 전문 자격으로 이름을 걸어야 값이 붙고, 조직의 평가만 기다리면 힘이 죽습니다.'} ${moveYears.length ? (careerMode === '전문·독립형'
            ? `판을 옮기는 해는 ${moveYears.join('·')}입니다. 조직에 매이기보다 내 이름의 일을 정리하는 쪽으로 쓰십시오.`
            : `이직·이동이 강제로 오는 해는 ${moveYears.join('·')}입니다.`) : '가까운 5년 안에 강제 이동은 없습니다.'} ${toPolite(deep.work)}`,
        `건강운 — ${OHAENG_KOR[dom]} ${domCount}자의 과다로 ${OHAENG_BODY[dom]}이 먼저 상하고, ${OHAENG_KOR[least]} ${leastCount}자의 결핍으로 ${OHAENG_BODY[least]}이 약합니다. ${sv.health || `일간 ${dayGan.name} 기준으로 ${deep.body} ${season.noun}에는 ${md.body} 쪽이 흔들리므로 그 계절에 검진과 수면을 먼저 챙기십시오.`}`
    ]);

    /* ── ⑥ 삶의 태도 · 치명적 함정 ── */
    const gisinOhCount = gisinOh.reduce((a, o) => a + (result.ohaengCount[o] || 0), 0);
    const hcNonHap = (result.hyeongchungDetails || []).find(d => d.type !== 'hap');
    const trap = gisinOhCount >= 2
        ? `치명적인 함정은 기신 ${gisinLabel}${josaOf(gisinLabel, '이')} 원국에 ${gisinOhCount}자 박혀 있다는 점입니다. 이 글자가 살아 있는 한 일을 벌이기만 하고 마무리를 못 하며, 몸이 먼저 상합니다.`
        : hcNonHap
            ? `치명적인 함정은 원국 ${hcNonHap.a}·${hcNonHap.b}의 ${HC_TYPE_KOR[hcNonHap.type]}입니다. ${HC_EFFECT[hcNonHap.type]}는 점이 인생의 변곡마다 반복되므로, 그 자리의 일을 미리 정리해 두어야 합니다.`
            : `${OHAENG_KOR[dom]} ${domCount}자의 과다가 함정입니다. ${toPolite(OHAENG_EXCESS_DIRECT[dom])} 이 기운을 밖으로 배출하는 일(기술·창작·운동)에 쓰지 않으면 사람과의 관계에서 먼저 터집니다.`;
    const s6 = masterSection(6, '사주의 균형을 맞추는 삶의 태도', [
        sv.trap || trap,
        sv.rule || `평생의 결정 규칙은 하나입니다. ${gb.season}에 중요한 결정을 몰아 하고, 기신 ${gisinLabel}${josaOf(gisinLabel, '이')} 강한 계절에는 새 계약과 투자를 받지 마십시오.`,
        sv.shadow || `일간 ${dayGan.name}(${dayGan.hangul})의 그림자는 ${toPolite(deep.shadow)} 이 그림자가 드러나는 순간이 곧 ${trap.includes('기신') ? '기신이 작동하는 시기' : '원국의 약한 고리가 끊어지는 시기'}입니다. 사람을 정리하기 전에 하루를 두고, 문서로 확정되지 않은 약속은 만들지 마십시오.`,
        sv.final || `${yd.isStrong ? '넘치는 힘을 배출하는 쪽(식상·재성)으로 쓰십시오.' : '부족한 힘을 받치는 쪽(인성·비겁)으로 쓰십시오.'} 그 방향으로 쓰는 해에는 반드시 결과가 남고, 반대로 쓰는 해에는 벌인 일이 그대로 새어 나갑니다.`
    ]);

    // ★ v7.1: 도입부에서 명식·오행·신강약·격국·용신·나이를 다시 나열하지 않는다(위 카드들과 중복).
    return `<div class="master-reading">
        ${dedupeMasterSections([s1, s2, s3, s4, s5, s6])}
        <p class="master-reading-foot">※ 위 통변은 입력된 원국·대운·세운·월운의 계산값만을 근거로 한 판단입니다. 사람의 선택과 환경이 언제나 운보다 먼저입니다.</p>
    </div>`;
}

/* ★ v5.3: 명리학(입춘) 기준 '올해' 연도 판정
   - 실제 입춘 시각(황경 315°, 정밀 절기 공식) 이전이면 전년도로 판정
   - 예) 2027-01-15 접속 → 입춘(2027-02-04 경) 이전 → 2026년(丙午) 기준 15년 배열 생성 */
function getMyeongriYear(now) {
    if (!(now instanceof Date) || isNaN(now.getTime())) now = new Date();
    const ipchun = findSolarTermTime(now.getFullYear(), 315);
    return now < ipchun ? now.getFullYear() - 1 : now.getFullYear();
}

window.calculateSaju = calculateSaju;
window.calculateCompatibility = calculateCompatibility;
window.getMyeongriYear = getMyeongriYear;
window.generateAllFortunes = generateAllFortunes;
window.generateCharacterAnalysis = generateCharacterAnalysis;
window.buildCharacterProfile = buildCharacterProfile;
window.ILJU_PROFILE = ILJU_PROFILE;
window.analyzeSinsal = analyzeSinsal;
window.gongmangOf = gongmangOf;
window.OHAENG_GILBANG = OHAENG_GILBANG;
window.buildSipseongReading = buildSipseongReading;
window.pickPrimarySipseong = pickPrimarySipseong;
window.getSipseongCounts = getSipseongCounts;
window.buildFortuneJSON = buildFortuneJSON;
window.getOhaengAdvice = getOhaengAdvice;
window.calcGyeokguk = calcGyeokguk;
window.naeumOf = naeumOf;
window.sexagenaryIdx = sexagenaryIdx;
window.findSolarTermTime = findSolarTermTime;
window.SIPSEONG_DETAIL = SIPSEONG_DETAIL;
window.buildManseHTML = buildManseHTML;
window.buildExpertReading = buildExpertReading;
window.buildSajuReadingPrompt = buildSajuReadingPrompt;
window.SAJU_READING_SYSTEM_PROMPT = SAJU_READING_SYSTEM_PROMPT;
/* ★ v7.0: 월운(양력) + 50년 명리학자 통변(6개 항목) */
window.getMonthlyFortunes = getMonthlyFortunes;
window.buildMasterReading = buildMasterReading;
window.buildMasterReadingPrompt = buildMasterReadingPrompt;
window.MASTER_READING_SYSTEM_PROMPT = MASTER_READING_SYSTEM_PROMPT;
window.getIpchunYearPillar = getIpchunYearPillar;
window.calcDaewoonStartAge = calcDaewoonStartAge;
window.OHAENG_KOR = OHAENG_KOR;
window.OHAENG_NAMES = OHAENG_NAMES;
/* ★ v12.0: 확장 모듈(saju-v12.js)이 같은 계산값을 그대로 쓰도록 기본 자료·헬퍼를 노출한다.
   계산 로직은 한 줄도 바꾸지 않는다. */
window.GANS = GANS;
window.JIJIS = JIJIS;
window.JI_BONGI = JI_BONGI;
window.OHAENG_CYCLE = OHAENG_CYCLE;
window.SIPSEONG_MAP = SIPSEONG_MAP;
window.WUNSEONG_MEANING = WUNSEONG_MEANING;
window.SINSAL_MEANING = SINSAL_MEANING;
window.YUK_HAP = YUK_HAP;
window.YUK_CHUNG = YUK_CHUNG;
window.YUK_PA = YUK_PA;
window.YUK_HAE = YUK_HAE;
window.calcSipseong = calcSipseong;
window.calc12Wunseong = calc12Wunseong;
window.calc12Sinsal = calc12Sinsal;
window.calcDayPillar = calcDayPillar;
window.calcYearPillar = calcYearPillar;
window.checkBanhap = checkBanhap;
window.checkJiJiRelation = checkJiJiRelation;
window.checkHyeongPaHae = checkHyeongPaHae;
window.getJohu = getJohu;
window.getGisinOhaeng = getGisinOhaeng;
window.jonggyeokInfo = jonggyeokInfo;
window.evaluateStrengthAndYongshin = evaluateStrengthAndYongshin;
window.yearGradeInfo = yearGradeInfo; // ★ 패치 2순위 B: v12·script.js가 같은 해의 표준 총운 등급을 가져올 수 있게 노출한다.
window.gyeokgukGroup = gyeokgukGroup;
window.josaOf = josaOf;
window.dwTone = dwTone;
window.HC_TYPE_KOR = HC_TYPE_KOR;
