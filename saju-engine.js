/* ═══════════════════════════════════════════════════
   이성효의 명리학 - 사주팔자 운세 엔진 v5.2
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
   - 검증 앵커: 2024 입춘=2/4 16:27 KST / 2000 입춘=2/4 21:40 / 1984 입춘=2/5 00:19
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

function findSolarTermTime(year, targetLon) {
    // 해당 연도의 특정 황경 절입 시각(KST 벽시계 기준 Date) 반환
    const key = year + '-' + targetLon;
    if (_termCache[key]) return _termCache[key];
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

function getMonthJiIdx(year, month, day, hour = 12) {
    // ★ v5.2: 연도별 실제 12월절 시각 기준으로 월지 판정 (고정일 근사 제거)
    const hh = (hour === null || hour === undefined) ? 12 : hour;
    const now = new Date(year, month - 1, day, hh);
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
    const hh = (hour === null || hour === undefined) ? 12 : hour;
    const ipchun = findSolarTermTime(year, 315);
    const now = new Date(year, month - 1, day, hh);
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

/* ★ v5.7: 원광만세력과 동일 시각 규칙 — 서울 진태양시 보정
   동경 135° 표준시(KST)는 서울 실제 태양시(동경 127°)보다 약 30분 빠르므로,
   시지 판정 시 표준시에서 30분을 뺀 진태양시를 기준으로 2시간 지지 구간을 판정한다.
   예) 표준시 11:00 → 진태양시 10:30 → 사時(巳)  → 시주 천간 일간 丁이면 乙巳
       표준시 11:30 → 진태양시 11:00 → 午時 (오시 진입 경계 = 표준시 xx:30) */
function calcHourPillar(hour24, dayGanIdx) {
    let jiIdx;
    if (hour24 === null || hour24 === undefined || hour24 === '') {
        jiIdx = 0;
    } else {
        // 분수 시각(예: 23.5 = 23:30) 지원 + 서울 진태양시(−30분) 보정 후 지지 구간 판정
        const totalMin = Math.round(parseFloat(hour24) * 60);
        const sunMin = ((totalMin - 30) + 1440) % 1440;  // 진태양시(분)
        jiIdx = Math.floor(((sunMin + 60) % 1440) / 120);
    }
    const jaSiGan = ((dayGanIdx % 5) * 2) % 10;
    const ganIdx = (jaSiGan + jiIdx) % 10;
    return { gan: GANS[ganIdx], ji: JIJIS[jiIdx], ganIdx, jiIdx };
}

function countOhaeng(pillars) {
    const count = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    pillars.forEach(p => {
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
   ★ v6.0 대운(大運) 엔진 — 원광만세력 기준
   1) 기산: 실제 12월절 절입 일시(연·월·일·시·분)와 출생 일시(분 단위)의 차이
      - 순행(양남·음녀): 다음 절입일시 - 출생일시
      - 역행(음남·양녀): 출생일시 - 이전 절입일시
   2) 대운수: 3일 = 1년, 1일 = 4개월.
      몫을 기본 대운수로 하고, 나머지가 1일(24시간) 이상이면 1년을 올린다(+1).
      최소 대운수는 1세.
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

/* 대운수 산출 — 분 단위 차이 → 일수 환산 → 3으로 나눈 몫 + 나머지 1일 이상 올림 */
function calcDaewoonStartAge(birthDate, isForward) {
    const jeolgi = findAdjacentJeolgi(birthDate, isForward);
    if (!jeolgi) {
        return { startAge: 1, diffMinutes: 0, diffDays: 0, quotient: 0, remainderDays: 0, jeolgiDate: null };
    }
    const diffMinutes = Math.abs(Math.round((jeolgi.getTime() - birthDate.getTime()) / 60000));
    const diffDays = diffMinutes / 1440;
    const quotient = Math.floor(diffDays / 3);
    const remainderDays = diffDays - quotient * 3;
    let startAge = quotient + (remainderDays >= 1 ? 1 : 0);
    if (!isFinite(startAge) || startAge < 1) startAge = 1;
    return { startAge, diffMinutes, diffDays, quotient, remainderDays, jeolgiDate: jeolgi };
}

/* 세운 간지 — 서기 Y년은 입춘 절입 시각부터 적용되는 (Y-4)의 60갑자 */
function getIpchunYearPillar(year) {
    const ganIdx = ((year - 4) % 10 + 10) % 10;
    const jiIdx = ((year - 4) % 12 + 12) % 12;
    return { gan: GANS[ganIdx], ji: JIJIS[jiIdx], ganIdx, jiIdx, ipchun: findSolarTermTime(year, 315) };
}

/* 대운 1개 구간의 10년 치 세운 배열 (연도·한국나이·간지·십성) */
function buildDaewoonYears(startYear, birthYear, dayGanIdx, nowYear) {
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
            ipchun: yp.ipchun,
            isCurrent: year === nowYear
        });
    }
    return years;
}

function calcDaewoon(birthYear, birthMonth, birthDay, hour, gender, yearGanIdx, monthPillar, dayGanIdx) {
    const isYangYear = yearGanIdx % 2 === 0;
    // 순행: 양간 년 + 남 / 음간 년 + 여 · 역행: 음간 년 + 남 / 양간 년 + 여
    const isForward = (isYangYear && gender === 'male') || (!isYangYear && gender === 'female');
    const directionKor = isForward ? '순행(順行)' : '역행(逆行)';

    const hourVal = (hour === '' || hour === null || hour === undefined) ? 12 : parseFloat(hour);
    const birthDate = new Date(birthYear, birthMonth - 1, birthDay,
        Math.floor(hourVal), Math.round((hourVal - Math.floor(hourVal)) * 60));

    const start = calcDaewoonStartAge(birthDate, isForward);
    const daewoonStartAge = start.startAge;
    const nowYear = getMyeongriYear();

    const daewoons = [];
    let currentGanIdx = monthPillar.ganIdx;
    let currentJiIdx = monthPillar.jiIdx;

    for (let i = 0; i < 8; i++) {
        const startAge = daewoonStartAge + i * 10;
        const endAge = startAge + 9;                        // 한국 나이 10년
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

        daewoons.push({
            index: i + 1,
            startAge,
            endAge,
            ganIdx: currentGanIdx,
            jiIdx: currentJiIdx,
            ganji,
            ganjiKor,
            sipseong: calcSipseong(dayGanIdx, currentGanIdx),
            startYear,
            endYear,
            title: DAEWOON_DESCRIPTIONS[titleIdx].title,
            desc: generateDaewoonDesc(currentGanIdx, currentJiIdx, dayGanIdx, i),
            isCurrent: nowYear >= startYear && nowYear <= endYear,
            years: buildDaewoonYears(startYear, birthYear, dayGanIdx, nowYear)
        });
    }

    return {
        daewoons,
        startAge: daewoonStartAge,
        direction: directionKor,
        isForward,
        birthDate,
        jeolgiDate: start.jeolgiDate,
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
    wood: { name: '목(木)', trait: '성장과 확장', desc: '인자하고 포용력 있으며, 계획적이고 진취적입니다. 곧은 의지와 강한 생명력을 지녔습니다.', strong: '리더십과 창의력이 뛰어납니다. 다소 고집이 세고 완고할 수 있습니다.', weak: '의존적이고 결단력이 부족할 수 있습니다.', color: '#27ae60' },
    fire: { name: '화(火)', trait: '열정과 활동', desc: '열정적이고 활동적이며, 사교적이고 표현력이 풍부합니다.', strong: '열정과 추진력이 뛰어나지만, 쉽게 흥분하고 충동적일 수 있습니다.', weak: '소극적이고 우유부단하며, 리더십이 부족할 수 있습니다.', color: '#e74c3c' },
    earth: { name: '토(土)', trait: '안정과 조화', desc: '신중하고 현실적이며, 신뢰감을 주고 책임감이 강합니다.', strong: '안정적이고 신뢰할 수 있으나, 고집이 세고 변화에 둔감할 수 있습니다.', weak: '불안정하고 집중력이 부족하며, 현실 감각이 떨어질 수 있습니다.', color: '#c9a96c' },
    metal: { name: '금(金)', trait: '의리와 결단', desc: '강한 의지와 정의감을 지녔으며, 결단력이 빠르고 실행력이 뛰어납니다.', strong: '강한 추진력과 카리스마가 있으나, 차갑고 냉철해 보일 수 있습니다.', weak: '결단력이 부족하고 쉽게 흔들리며, 자신감이 부족할 수 있습니다.', color: '#5dade2' },
    water: { name: '수(水)', trait: '지혜와 유연', desc: '지혜롭고 직관력이 뛰어나며, 상황에 유연하게 대처합니다.', strong: '지혜롭고 통찰력이 뛰어나지만, 지나치게 신중하고 소극적일 수 있습니다.', weak: '직관력이 부족하고, 불안감이 많으며 쉽게 흔들립니다.', color: '#3498db' }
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
        growth: '산이 굳건할수록 골짜기가 깊듯, 안정된 내면이 있기에 큰 성취가 가능합니다. 때로는 새로운 길도 열어야 합니다.',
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
        growth: '보석은 갈고 닦을수록 가치가 높아지듯, 끊임없는 자기 연마가 당신의 길입니다.',
        career: '금융, 보석·패션, 예술, 약학, 정밀 기술 등 정교함이 필요한 분야에 적합합니다.',
        love: '깊이 있고 섬세한 사랑을 합니다. 완벽한 연인보다 서로를 있는 그대로 받아들이는 관계가 필요합니다.',
        caution: '예민함을 관리하는 것이 중요합니다. 세상은 완벽할 필요가 없으며, 당신도 완벽할 필요가 없습니다.'
    },
    '壬': {
        essence: '거대한 바다와 큰 강물',
        personality: '넓은 포용력과 큰 그림을 보는 혜안을 지녔습니다. 지혜롭고 유연하며, 어떤 상황에서도 새로운 길을 만들어내는 창의력이 있습니다.',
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
    cold_hidden: '겨울 生이고 火는 지장간에만 숨어 있다. 온기가 밖으로 못 나와 좋다는 말을 아끼고, 상대가 눈치로 알아차려야 관계가 굴러간다.',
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
    const need = cl.temp === 'cold' ? 'fire' : cl.temp === 'hot' ? 'water' : null;
    if (!need) {
        const key = cl.hum === 'wet' ? 'mild_wet' : cl.hum === 'dry' ? 'mild_dry' : 'mild_neutral';
        return { need: null, level: 'balance', key, hum: cl.hum, text: JOHU_TEXT[key] };
    }
    const ganCnt = result.pillars.filter(p => p.gan.ohaeng === need).length;
    const jiCnt = result.pillars.filter(p => p.ji.ohaeng === need).length;
    let hidden = 0;
    result.pillars.forEach(p => {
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
    result.pillars.forEach((p, i) => {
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
    result.pillars.forEach((p, i) => {
        if (i !== 2) chars.push({ s: result.sipseongs[i], where: ganPos[i], isGan: true, pos: i });
    });
    result.pillars.forEach((p, i) => {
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
    if (/건록|양인/.test(g)) return 'bigyeop';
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
    const order = [1, 3, 0];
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
    const order = [1, 2, 3, 0];
    const sips = order.map(i => calcSipseong(result.dayGanIdx, JI_BONGI[result.pillars[i].jiIdx]));
    const counts = {};
    sips.forEach(s => { counts[s] = (counts[s] || 0) + 1; });
    let best = sips[0], bestC = -1;
    sips.forEach(s => { if (counts[s] > bestC) { bestC = counts[s]; best = s; } });
    return best;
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
function buildCharacterProfile(result) {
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
    let ax4;
    if (surface === inner) {
        ax4 = `겉과 속이 같은 ${surface}이다. ${SURFACE_TEXT[surface]} 겉과 속의 계산이 같아 사람을 대할 때 태도가 바뀌지 않는다. 대신 속이 그대로 읽혀 협상에서 불리하다.`;
    } else {
        ax4 = `겉으로는 ${surface} 기운이 보인다 — ${SURFACE_TEXT[surface]} 그런데 지지에 깔린 것은 ${inner}이다. ${INNER_TEXT[inner]} 이 둘이 달라, 처음 만난 사람과 오래 본 사람의 평가가 갈린다.`;
    }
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
    const gisinNow = getGisinOhaeng(dayGan, yd.isStrong);
    const gisinCnt = gisinNow.reduce((a, o) => a + (result.ohaengCount[o] || 0), 0);
    const gisinJoin = gisinNow.map(ohaengLabel).join('·');
    const weaponLine = `가장 두꺼운 십성은 ${cTop} ${cTopN}자다. ${SIPSEONG_CORE[cTop] ? SIPSEONG_CORE[cTop].work : ''} 기신 오행은 ${gisinJoin}${josaOf(gisinJoin, '으로')} 원국에 ${gisinCnt}자다. ${gisinCnt >= 3 ? '이 기운이 살아 있는 동안 같은 손실이 반복된다.' : '결정적 파국은 아니지만 이 기운이 도는 해에 손실이 몰린다.'}`;

    const html = `<p class="char-fingerprint" style="font-size:0.82rem;color:var(--text-secondary);border-left:3px solid var(--gold-bright);padding-left:10px;">${fp}</p>`
        + `<p><strong>① 기본 기질 — 일간 × 월령</strong><br>${ax1}</p>`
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
    '건록격(建禄格)': '월지가 일간과 같은 오행으로, 자립심과 주체성이 강한 격입니다. 스스로 길을 개척하는 독립형 인생을 살게 됩니다.',
    '양인격(羊刃格)': '강한 추진력과 카리스마를 가진 격입니다. 큰 힘을 지녔으나 이를 다스리는 지혜가 필요합니다.',
    '식신격(食神格)': '재능과 감수성이 뛰어난 격입니다. 예술과 창작, 복록이 따르는 길을 걷게 됩니다.',
    '상관격(傷官格)': '탁월한 표현력과 두뇌를 가진 격입니다. 전문성과 창의성으로 승부하는 인생입니다.',
    '편재격(偏財格)': '사업수완과 기회 포착력이 탁월한 격입니다. 큰 재물을 움직이는 활동적인 인생입니다.',
    '정재격(正財格)': '성실과 신뢰로 재물을 쌓아가는 격입니다. 안정적인 가정과 재산을 일구는 인생입니다.',
    '칠살격(七殺格)': '위기를 기회로 바꾸는 강인한 격입니다. 극복과 도전이 성장의 원동력이 됩니다.',
    '정관격(正官格)': '품위와 책임감이 돋보이는 격입니다. 사회적 신망과 명예를 쌓는 인생입니다.',
    '편인격(偏印格)': '독창적인 통찰력과 영감을 가진 격입니다. 남다른 길을 가는 지적 인생입니다.',
    '정인격(正印格)': '학식과 인덕이 풍부한 격입니다. 배움과 도움을 주고받으며 성장하는 인생입니다.'
};

function calcGyeokguk(dayGanIdx, monthPillar) {
    // ★ v6.2: 월지 격국은 본기(정기, hiddenGans의 마지막 글자) 기준으로 잡는다.
    //   이전에는 hiddenGans[0](여기)을 본기로 써서 卯月 戊日을 칠살격으로 오판했다.
    const _hidden = monthPillar.ji.hiddenGans || [];
    const benGi = _hidden[_hidden.length - 1] || monthPillar.gan.name;
    const benGiIdx = GANS.findIndex(g => g.name === benGi);
    const sipseong = calcSipseong(dayGanIdx, benGiIdx);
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

function analyzeHyeongChungPaHae(pillars) {
    const names = ['년지', '월지', '일지', '시지'];
    const details = [];
    for (let i = 0; i < 4; i++) {
        for (let j = i + 1; j < 4; j++) {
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
    '편재': '큰돈이 한 번에 들어오고 한 번에 나가는 10년이다. 사업·투자로 재미를 보되 담보대출은 전부 잃는 길이다.',
    '정재': '월급과 저축으로 재산이 쌓이는 10년이다. 이 안에 산 집과 땅은 그대로 남는다.',
    '편관': '압박과 책임이 몰아치는 10년이다. 승진은 하지만 몸이 먼저 상하고 관재·소송이 붙는다.',
    '정관': '직장과 자격으로 신분이 올라가는 10년이다. 임용·승진·합격이 이 안에서 결정된다.',
    '편인': '계약서와 문서로 신분이 바뀌는 10년이다. 남이 모르는 자격과 기술이 돈이 된다.',
    '정인': '배움과 자격이 뒷받침하는 10년이다. 시험·임용에 붙고 윗사람의 보호를 받는다.'
};

/* 5) 세운(년) 오행 관계별 해설 — 단정형 */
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

function getJiRelationText(sajuPillars, yearJiIdx) {
    const texts = [];
    const pillarNames = ['년지', '월지', '일지', '시지'];
    sajuPillars.forEach((p, i) => {
        const relation = checkJiJiRelation(p.jiIdx, yearJiIdx);
        if (relation === 'hap') {
            texts.push(`${pillarNames[i]}과 세운이 합(合)합니다. 좋은 변화와 기회가 찾아옵니다.`);
        } else if (relation === 'chung') {
            texts.push(`${pillarNames[i]}과 세운이 충(沖)합니다. 예상치 못한 변화나 도전이 있을 수 있습니다.`);
        }
    });
    return texts;
}

function generateYearFortune(sajuPillars, dayGanIdx, dayJiIdx, year, yearGanIdx, yearJiIdx) {
    const sipseong = calcSipseong(dayGanIdx, yearGanIdx);
    const fortune = SIPSEONG_FORTUNE[sipseong] || SIPSEONG_FORTUNE['비견'];
    const jiRelations = getJiRelationText(sajuPillars, yearJiIdx);

    // ★ v5.0: 올해 오행과 일간 오행의 관계에 따른 개인 맞춤 보충 해설
    const dayOhaeng = GANS[dayGanIdx].ohaeng;
    const yearOhaeng = GANS[yearGanIdx].ohaeng;
    const rel = getOhaengRelation(dayOhaeng, yearOhaeng);
    const elementNote = ELEMENT_YEAR_NOTE[rel] || '';

    const relNames = ['년지', '월지', '일지', '시지'];
    const chungWith = [], hapWith = [];
    sajuPillars.forEach((p, i) => {
        const rel = checkJiJiRelation(p.jiIdx, yearJiIdx);
        if (rel === 'chung') chungWith.push(relNames[i]);
        if (rel === 'hap') hapWith.push(relNames[i]);
    });

    let totalFortune = fortune.positive + ' ' + fortune.negative;
    if (jiRelations.length > 0) totalFortune += ' ' + jiRelations.join(' ');
    totalFortune += ' ' + elementNote;

    return {
        year,
        ganIdx: yearGanIdx,
        jiIdx: yearJiIdx,
        chungWith,
        hapWith,
        ganji: `${GANS[yearGanIdx].name}${JIJIS[yearJiIdx].hangul}`,
        ganjiKor: `${GANS[yearGanIdx].hangul}${JIJIS[yearJiIdx].hangul}`,
        sipseong,
        total: totalFortune,
        wealth: getCategoryFortune(sipseong, '재물운'),
        love: getCategoryFortune(sipseong, '애정운'),
        health: getCategoryFortune(sipseong, '건강운'),
        career: getCategoryFortune(sipseong, '직장운'),
        academic: getCategoryFortune(sipseong, '학업운'),
        money: getCategoryFortune(sipseong, '금전운'),
        luck: getCategoryFortune(sipseong, '인덕운'),
        advice: fortune.advice,
        elementNote,
        jiRelations
    };
}

function generateAllFortunes(sajuPillars, dayGanIdx, dayJiIdx, birthYear, startYear, count = 15) {
    const fortunes = [];
    for (let i = 0; i < count; i++) {
        const year = startYear + i;
        // ★ v6.0: 세운 간지는 양력 1/1이 아니라 입춘(황경 315°) 절입 시각 이후 기준
        const yearPillar = getIpchunYearPillar(year);
        const fortune = generateYearFortune(sajuPillars, dayGanIdx, dayJiIdx, year, yearPillar.ganIdx, yearPillar.jiIdx);
        fortune.age = year - birthYear + 1;   // 한국 나이(출생연도 = 1세)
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
    '편인': '월간의 편인 기운은 독특한 사고와 직관을 키우며, 남과 다른 길을 가는 통찰력을 제공합니다.',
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
    const ohaengScore = calculateOhaengCompat(person1.ohaengCount, person2.ohaengCount);
    const jiRelationScore = calculateJiCompat(person1.pillars, person2.pillars);
    const sipseongCompat = calcSipseong(person1.dayGanIdx, person2.dayGanIdx);
    const elementCompat = calculateElementCompat(person1.dayGan.ohaeng, person2.dayGan.ohaeng);

    const totalScore = Math.round((ohaengScore * 0.3) + (jiRelationScore * 0.3) + (elementCompat * 0.4));

    let desc = '';
    let grade = '';
    if (totalScore >= 85) { desc = '매우 좋은 궁합입니다! 서로에게 큰 도움이 되는 인연입니다.'; grade = '최상'; }
    else if (totalScore >= 70) { desc = '좋은 궁합입니다. 서로를 이해하고 보완해줄 수 있는 관계입니다.'; grade = '상'; }
    else if (totalScore >= 55) { desc = '무난한 궁합입니다. 서로 노력하면 좋은 관계를 유지할 수 있습니다.'; grade = '중'; }
    else if (totalScore >= 40) { desc = '다소 어려움이 있을 수 있습니다. 서로에 대한 이해와 배려가 필요합니다.'; grade = '중하'; }
    else { desc = '충돌이 있을 수 있는 궁합입니다. 서로 다른 점을 인정하고 존중하는 태도가 중요합니다.'; grade = '하'; }

    const sipseongDesc = getCompatSipseongDesc(sipseongCompat);
    const jiDetails = getJiCompatDetails(person1.pillars, person2.pillars);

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
        '비견': '서로 비슷한 성향으로 이해는 빠르지만, 경쟁 관계가 될 수 있습니다. 서로를 인정하고 존중해야 합니다.',
        '겁재': '강한 끌림이 있지만 다툼도 많을 수 있습니다. 서로에 대한 이해와 양보가 필요합니다.',
        '식신': '상대방에게 편안함을 느끼고, 서로를 잘 챙겨주는 좋은 관계입니다. 안정적인 궁합입니다.',
        '상관': '자유분방하고 열정적인 관계이나, 감정 기복이 있을 수 있습니다. 서로를 존중하는 태도가 중요합니다.',
        '편재': '서로에게 매력을 느끼고 적극적으로 다가가는 관계입니다. 다만 자유로움을 존중해야 합니다.',
        '정재': '안정적이고 신뢰할 수 있는 관계입니다. 서로에게 책임감을 느끼고 헌신하는 좋은 인연입니다.',
        '편관': '강한 끌림과 동시에 갈등이 있을 수 있는 관계입니다. 카리스마 넘치는 궁합이지만 양보가 필요합니다.',
        '정관': '서로에게 존중과 신뢰를 주는 좋은 관계입니다. 사회적으로도 조화로운 커플입니다.',
        '편인': '깊은 이해와 교감이 가능한 관계입니다. 다만 감정 표현이 서툴러 오해가 있을 수 있습니다.',
        '정인': '서로를 잘 보살피고 이해하는 좋은 관계입니다. 헌신적인 사랑을 나눌 수 있는 인연입니다.'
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
                details.push(`${names[i]}주 ${p1.ji.hangul}(${p1.ji.zodiac})와 ${names[j]}주 ${p2.ji.hangul}(${p2.ji.zodiac})이(가) 합(合)합니다. 서로 잘 맞는 관계입니다.`);
            } else if (rel === 'chung') {
                details.push(`${names[i]}주 ${p1.ji.hangul}(${p1.ji.zodiac})와 ${names[j]}주 ${p2.ji.hangul}(${p2.ji.zodiac})이(가) 충(沖)합니다. 서로 다른 부분이 많지만, 극복하면 강한 관계가 됩니다.`);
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

function evaluateStrengthAndYongshin(dayGan, pillars) {
    const myOhaeng = dayGan.ohaeng;
    const nourishOhaeng = OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(myOhaeng) + 4) % 5];

    let score = 0;
    if (pillars[1].ji.ohaeng === myOhaeng || pillars[1].ji.ohaeng === nourishOhaeng) score += 40;
    if (pillars[2].ji.ohaeng === myOhaeng || pillars[2].ji.ohaeng === nourishOhaeng) score += 20;
    [pillars[0], pillars[3]].forEach(p => {
        if (p.gan.ohaeng === myOhaeng || p.gan.ohaeng === nourishOhaeng) score += 10;
        if (p.ji.ohaeng === myOhaeng || p.ji.ohaeng === nourishOhaeng) score += 10;
    });

    const isStrong = score >= 50;
    const strengthText = isStrong ? '신강(身強) 사주' : '신약(身弱) 사주';
    const yongshinOhaeng = isStrong ? OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(myOhaeng) + 2) % 5] : nourishOhaeng;
    const heeshinOhaeng = isStrong ? OHAENG_CYCLE[(OHAENG_CYCLE.indexOf(myOhaeng) + 1) % 5] : myOhaeng;

    // 오행 부족(0회) 및 최다 오행 탐색 (동적 해설용)
    const cnt = countOhaeng(pillars);
    const missing = OHAENG_CYCLE.filter(oh => (cnt[oh] || 0) === 0);
    const maxOhaeng = OHAENG_CYCLE.reduce((a, b) => (cnt[a] || 0) >= (cnt[b] || 0) ? a : b, OHAENG_CYCLE[0]);

    let desc;
    if (isStrong) {
        desc = `일간 ${dayGan.name}의 기운이 사주 전체에서 충분히 지지되어 ${strengthText}로 판정됩니다. 힘이 넘치므로 이를 적절히 다스리는 ${OHAENG_NAMES[yongshinOhaeng]}가 핵심 처방이며, ${OHAENG_NAMES[heeshinOhaeng]}가 이를 돕습니다.`;
        if (missing.length > 0) desc += ` 다만 ${missing.map(oh => OHAENG_KOR[oh]).join('·')} 기운이 비어 있어, 강한 ${OHAENG_KOR[maxOhaeng]} 기운을 조절해줄 다이어트가 필요합니다.`;
    } else {
        desc = `일간 ${dayGan.name}의 기운이 사주 내에서 지지가 부족하여 ${strengthText}로 판정됩니다. 힘을 보태주는 ${OHAENG_NAMES[yongshinOhaeng]}가 최우선 처방이며, ${OHAENG_NAMES[heeshinOhaeng]}가 든든한 버팀목이 됩니다.`;
        if (missing.length > 0) desc += ` 특히 ${missing.map(oh => OHAENG_KOR[oh]).join('·')} 기운이 전혀 없어, 이를 보충하는 환경과 습관이 큰 변화를 가져옵니다.`;
    }

    return { score, isStrong, strengthText, yongshin: OHAENG_NAMES[yongshinOhaeng], heeshin: OHAENG_NAMES[heeshinOhaeng], desc, missingOhaeng: missing, dominantOhaeng: maxOhaeng };
}

/* ═══════════════════════════════════════════
   통합 메인 계산 함수 (음양력 완전 보정)
   ═══════════════════════════════════════════ */

function calculateSaju(inputYear, inputMonth, inputDay, hour, gender, calType = 'solar', isIntercalation = false, jasiRule = 'yajasi') {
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

    // ★ v5.2/v5.7: 야자시(진태양시 23:00~23:59 = 표준시 23:30~23:59)는 다음날 일주·시주·대운 기준
    // (년·월주는 원래 날짜. 야자시 시작 경계도 서울 진태양시 보정에 맞춰 23:30으로 판정)
    let dY = solarYear, dM = solarMonth, dD = solarDay;
    const isYajasi = hourVal !== null && hourVal >= 23.5;
    if (isYajasi) {
        const next = new Date(solarYear, solarMonth - 1, solarDay + 1);
        dY = next.getFullYear(); dM = next.getMonth() + 1; dD = next.getDate();
    }

    const yearPillar = calcYearPillar(solarYear, solarMonth, solarDay, hourVal);
    const monthPillar = calcMonthPillar(solarYear, solarMonth, solarDay, yearPillar.ganIdx, hourVal);
    const dayPillar = calcDayPillar(dY, dM, dD);
    const hourPillar = calcHourPillar(hourVal, dayPillar.ganIdx);

    const pillars = [yearPillar, monthPillar, dayPillar, hourPillar];
    const ohaengCount = countOhaeng(pillars);
    const sipseongs = pillars.map(p => calcSipseong(dayPillar.ganIdx, p.ganIdx));

    const daewoon = calcDaewoon(dY, dM, dD, hour, gender, yearPillar.ganIdx, monthPillar, dayPillar.ganIdx);

    const wunseongs = pillars.map(p => calc12Wunseong(dayPillar.ganIdx, p.jiIdx));
    const sinsals = pillars.map(p => calc12Sinsal(yearPillar.jiIdx, p.jiIdx));
    const yongshinData = evaluateStrengthAndYongshin(dayPillar.gan, pillars);

    // ★ v6.7: 대운 설명을 명식(용신·기신·원국 관계) 기준으로 다시 계산 — 생일이 다르면 문장도 달라진다
    const dwCtx = { pillars, dayGan: dayPillar.gan, dayGanIdx: dayPillar.ganIdx, yongshinData, hourKnown: hourVal !== null };
    daewoon.daewoons.forEach(d => { d.desc = generateDaewoonDescV2(d, dwCtx); });

    // ★ v5.2: 격국 / 12신살 전체 / 형충파해 / 육친관계
    const gyeokguk = calcGyeokguk(dayPillar.ganIdx, monthPillar);
    const gyeokgukDesc = GYEOKGUK_DESC[gyeokguk] || '';
    const allSinsal = calcAllSinsal(yearPillar.jiIdx);
    const hyeongchungDetails = analyzeHyeongChungPaHae(pillars);
    const yukchinDetails = pillars.map((p, i) => ({
        pillar: i,
        sipseong: sipseongs[i],
        yukchin: YUKCHIN_BY_SIPSEONG[sipseongs[i]] || '',
        desc: YUKCHIN_DESC[sipseongs[i]] || ''
    }));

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
        pillars, ohaengCount, sipseongs,
        dayGan: dayPillar.gan, dayGanIdx: dayPillar.ganIdx,
        dayJi: dayPillar.ji,
        daewoon,
        wunseongs,
        sinsals,
        wunseongDetails,
        sinsalDetails,
        gyeokguk,
        gyeokgukDesc,
        allSinsal,
        hyeongchungDetails,
        yukchinDetails,
        isYajasi,
        jasiRule,
        yongshinData,
        hourKnown: hourVal !== null,
        solarDate: { year: solarYear, month: solarMonth, day: solarDay },
        lunarDate: lunarDateInfo
    };
}

/* ═══════════════════════════════════════════
   ★ v5.0: JSON 응답 규격 빌더 (기존 구조 100% 호환 + 풀이 데이터 포함)
   입력값이 달라지면 아래 JSON의 모든 해설 필드가 동적으로 달라짐
   ═══════════════════════════════════════════ */

function buildFortuneJSON(result, inputMeta) {
    const pillars8 = result.pillars.map(p => `${p.gan.name}${p.ji.hangul}`);
    const pillarNames = ['year', 'month', 'day', 'hour'];
    const pillarsDetail = {};
    result.pillars.forEach((p, i) => {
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
        ohaengPercent[oh] = Math.round(((result.ohaengCount[oh] || 0) / 8) * 100);
    });

    const yearPillar = result.yearPillar;
    const wunseongByPillar = {};
    const sinsalByPillar = {};
    result.wunseongDetails.forEach(w => { wunseongByPillar[pillarNames[w.pillar]] = { name: w.name, meaning: w.meaning }; });
    result.sinsalDetails.forEach(s => { sinsalByPillar[pillarNames[s.pillar]] = { name: s.name, meaning: s.meaning }; });

    const yearlyFortunes = generateAllFortunes(
        result.pillars, result.dayGanIdx, result.dayPillar.jiIdx,
        result.solarDate.year, getMyeongriYear(), 15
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
            jasiRule: result.jasiRule || 'yajasi'
        },
        ohaeng: {
            count: result.ohaengCount,
            percent: ohaengPercent,
            dominant: result.yongshinData.dominantOhaeng,
            missing: result.yongshinData.missingOhaeng
        },
        sipseong: {
            byPillar: ['년간', '월간', '일간(본인)', '시간'].map((label, i) => ({ label, name: result.sipseongs[i] })),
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
            details: result.yukchinDetails || []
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
                sipseong: d.sipseong,
                years: d.years.map(y => ({ year: y.year, age: y.age, ganji: y.ganji, ganjiKor: y.ganjiKor, sipseong: y.sipseong }))
            }))
        },
        wunseong: wunseongByPillar,
        sinsal: sinsalByPillar,
        character: {
            html: buildCharacterProfile(result).html
        },
        yearlyFortunes: yearlyFortunes.map(f => ({
            year: f.year, age: f.age, ganji: f.ganji, ganjiKor: f.ganjiKor,
            sipseong: f.sipseong, total: f.total, wealth: f.wealth, love: f.love,
            health: f.health, career: f.career, academic: f.academic, money: f.money,
            luck: f.luck, advice: f.advice, elementNote: f.elementNote
        }))
    };
}

/* ═══════════════════════════════════════════
   ★ v5.5: 자동 만세력 (천을귀인·원광만세력 동일 시각 규칙 기준)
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

    let html = '<table class="manse-table"><thead><tr>';
    html += '<th class="manse-hl"></th>';
    colLabels.forEach((lb, i) => {
        html += `<th class="manse-hc ${i === 1 ? 'manse-day' : ''}" scope="col">${lb}</th>`;
    });
    html += '</tr></thead><tbody>';

    const cell = (i, inner) => `
        <td class="manse-c ${i === 1 ? 'manse-day' : ''}">${
            (i === 0 && !hourKnown) ? '<span class="manse-none">—</span>' : inner
        }</td>`;

    // 1. 천간 (한자 + 오행 색칩, 십성 표기)
    html += '<tr><td class="manse-rl" scope="row">천간</td>';
    colPillars.forEach((p, i) => {
        html += cell(i, `<span class="manse-pack">${manseChar(p.gan.name, p.gan.ohaeng)}<span class="manse-sub">${calcSipseong(dayGanIdx, p.ganIdx)}</span></span>`);
    });
    html += '</tr>';

    // 2. 지지 (한자 + 오행 색칩, 12운성 표기) — colPillars[i]는 원본 P[3-i] (시,일,월,년)
    html += '<tr><td class="manse-rl" scope="row">지지</td>';
    colPillars.forEach((p, i) => {
        html += cell(i, `<span class="manse-pack">${manseChar(p.ji.name, p.ji.ohaeng)}<span class="manse-sub">${result.wunseongs[3 - i]}</span></span>`);
    });
    html += '</tr>';

    // 3. 지장간 (한자 + 오행 색칩, 십성 표기)
    html += '<tr><td class="manse-rl" scope="row">지장간</td>';
    colPillars.forEach((p, i) => {
        if (i === 0 && !hourKnown) { html += cell(i, ''); return; }
        const hgs = p.ji.hiddenGans.map(g => {
            const gi = GANS.findIndex(x => x.name === g);
            return `<span class="manse-hidden">${manseChar(g, GANS[gi].ohaeng, true)}<em>${calcSipseong(dayGanIdx, gi)}</em></span>`;
        }).join('');
        html += cell(i, hgs);
    });
    html += '</tr>';

    // 4. 12신살 (colPillars[i] = 원본 P[3-i])
    html += '<tr><td class="manse-rl" scope="row">12신살</td>';
    colPillars.forEach((p, i) => {
        html += cell(i, `<span class="manse-sub manse-sinsal">${result.sinsals[3 - i]}</span>`);
    });
    html += '</tr>';
    html += '</tbody></table>';

    // 대운수 / 시각 규칙 요약 (표준 만세력 계산법 명시)
    const dw = result.daewoon;
    const cdw = dw.daewoons.find(d => d.isCurrent);
    const dirKor = dw.direction.replace(/\(|\)/g, '');
    const jasiKor = result.jasiRule === 'midnight' ? '자정분일' : '야자시분일';
    html += `
        <div class="manse-meta">
            <span class="manse-meta-item">📐 대운수 ${dw.startAge}세 ${dirKor}${cdw ? ` · 현재 ${cdw.ganjiKor}운(${cdw.startAge}~${cdw.endAge}세)` : ''}</span>
            <span class="manse-meta-item">🕐 ${jasiKor} · KST(동경 135°) 정밀 절기 입절</span>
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
const SAJU_READING_SYSTEM_PROMPT = [
    '너는 30년 경력의 명리학자다. 아래 규칙을 예외 없이 지킨다.',
    '',
    '[금지]',
    '1. 바넘 효과: "노력하면 잘 된다", "성격이 온화하지만 고집이 있다", "주변에 사람이 많다", "건강에 유의하라", "좋은 인연을 만난다" 같은 누구에게나 맞는 문장.',
    '2. 덕담·위로·격려. 칭찬으로 문단을 채우지 않는다.',
    '3. 양비론: "좋을 수도 있고 나쁠 수도 있다", "~할 수 있습니다", "~기대할 수 있습니다", "~경향이 있습니다".',
    '4. 간지·십성 근거 없는 일반론.',
    '',
    '[문체]',
    '1. 모든 문장은 "~한다 / ~할 운이다 / ~로 인해 ~가 깨진다"로 끝내는 단정형.',
    '2. 한쪽으로 결론을 내리고 "A이므로 B한다"의 인과로 쓴다.',
    '3. 모든 예측에 서기 연도와 간지를 붙인다. 연도 없는 예측은 쓰지 않는다.',
    '',
    '[출력 — 정확히 8개 항목, 이 순서]',
    '(1) 원국: 핵심 성향 1문장 + 가장 치명적인 약점(기신·흉신·형충) + 강점(용신·희신).',
    '(2) 성격·기질: 일주(60갑자) 기질, 겉으로 보이는 십성과 지지에 깔린 십성, 생극 패턴을 근거로 단정.',
    '(3) 재물운: 버는 방식, 벌어도 새는 구조인지, 큰돈이 들어오는 연도와 깨지는 연도(서기 명시).',
    '(4) 직업·사업운: 조직 생활인지 독립·사업인지 단정. 이직·퇴사·창업 연도(서기 명시).',
    '(5) 대인·애정운: 배우자복 유무 단정. 이별·갈등·구설이 터지는 대운과 세운 연도(서기 명시).',
    '(6) 향후 3년: 올해·내년·내후년 세운 십성과 지지 충합으로 실제 사건을 연도별로 단정.',
    '(7) 대운 총운: 현재 대운의 남은 기간과 다음 대운을 하나로 합쳐 10년 판을 단정. 대운을 여러 항목으로 쪼개지 않는다.',
    '(8) 길흉·말년: 길신·흉살·공망과 용신의 방위·색·숫자를 제시하고, 시주와 대운으로 노후 자산·건강·관계를 단정.',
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

function getGisinOhaeng(dayGan, isStrong) {
    return isStrong
        ? [dayGan.ohaeng, ohaengOfGroup(dayGan.ohaeng, '인성')]
        : [ohaengOfGroup(dayGan.ohaeng, '재성'), ohaengOfGroup(dayGan.ohaeng, '관성')];
}

/* ★ v6.0: LLM 없이도 동일 규칙이 적용되도록, 계산된 명식·대운·세운을 프롬프트 페이로드로 고정 */
function buildSajuReadingPrompt(result, options = {}) {
    const P = result.pillars;
    const yd = result.yongshinData;
    const birthYear = result.solarDate.year;
    const nowYear = options.currentYear || getMyeongriYear();
    const names = ['년주', '월주', '일주', '시주'];
    const gisin = getGisinOhaeng(result.dayGan, yd.isStrong).map(o => OHAENG_KOR[o]);

    const payload = {
        생년월일시: `${birthYear}-${String(result.solarDate.month).padStart(2, '0')}-${String(result.solarDate.day).padStart(2, '0')}`,
        성별: result.gender === 'female' ? '여' : '남',
        사주팔자: P.map((p, i) => ({
            기둥: names[i],
            간지: `${p.gan.name}${p.ji.name}`,
            십성: result.sipseongs[i]
        })),
        오행: result.ohaengCount,
        격국: result.gyeokguk,
        신강신약: { 판정: yd.strengthText, 점수: yd.score, 용신: yd.yongshin, 희신: yd.heeshin, 기신: gisin.join('·') },
        형충파해: (result.hyeongchungDetails || []).map(d => `${d.a}·${d.b} ${d.type}`),
        일주: ILJU_PROFILE[`${P[2].gan.name}${P[2].ji.name}`] || null,
        신살: analyzeSinsal(result).all.map(s => `${s.name}(${s.hanja}) ${s.where.join('·')}`),
        공망: gongmangOf(result).map(g => g.hangul).join('·'),
        대운: (result.daewoon.daewoons.filter(d => d.endYear >= nowYear).length
            ? result.daewoon.daewoons.filter(d => d.endYear >= nowYear)
            : [result.daewoon.daewoons[result.daewoon.daewoons.length - 1]]).map(d => ({
            대운: `${d.index}대운 ${d.ganjiKor}(${d.ganji})`,
            기간: `${d.startYear}~${d.endYear}년 (한국나이 ${d.startAge}~${d.endAge}세)`,
            세운: d.years.map(y => `${y.year} ${y.ganjiKor}(${y.sipseong})`).join(', ')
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
const HC_TYPE_KOR = { hap: '합', chung: '충', hyeong: '형', pa: '파', hae: '해' };
const HC_HANJA = { hap: '合', chung: '沖', hyeong: '刑', pa: '破', hae: '害' };
const HC_EFFECT = {
    'hap': '인연과 돈이 묶여 쉽게 끊지 못한다',
    'chung': '자리와 관계가 한 번에 뒤집힌다',
    'hyeong': '말과 행동이 사고를 만들고 관재로 번진다',
    'pa': '가까운 사이에서 돈과 신뢰가 깨진다',
    'hae': '은근한 손해와 배신이 반복된다'
};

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
        body: '간·담·눈·근육이 먼저 상한다.',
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
        body: '간·신경·손목·목이 먼저 상한다.',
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
        body: '심장·혈압·눈이 먼저 상한다.',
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
        body: '심장·신경·수면이 먼저 상한다.',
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
        body: '위장·비장·허리다. 앉아 있는 시간이 길어 허리와 소화가 같이 망가진다.',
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
        body: '비장·위·피부다. 불규칙한 식사가 위염으로 굳는다.',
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
        body: '폐·대장·피부다. 건조함과 흡연이 기관지로 온다.',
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
        body: '폐·피부·신경이다. 예민함이 피부와 수면으로 나타난다.',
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
        body: '신장·방광·허리다. 수분 부족과 과음이 같이 온다.',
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
        body: '신장·생식기·귀다. 냉증과 부종이 반복된다.',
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
    '壬申': { key: '바위를 만난 큰 물', core: '두뇌 회전이 빠르고 이동이 많다. 말이 세어 옳은 소리도 적을 만든다.', strength: '돌아갈 길을 찾아내는 임기응변', caution: '확인보다 단정이 앞서 사람을 자른다.' },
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
    '甲寅': { key: '숲의 큰 나무', core: '자립심과 리더십이 강하다. 남에게 기대지 않고 혼자 판을 세운다.', strength: '스스로 길을 만드는 개척력', caution: '고집이 세어 협력의 타이밍을 놓친다.' },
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
    '천라지망': { hanja: '天羅地網', kind: '흉', text: '일이 막히고 빠져나갈 길이 보이지 않는 자리다. 밀어붙이면 손실만 커진다.' },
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
    const jiNames = result.pillars.map(p => p.ji.name);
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
function expertDwRelation(result, cdw) {
    const names = ['년지', '월지', '일지', '시지'];
    const rels = [];
    const effects = [];
    for (let i = 0; i < 4; i++) {
        if (i === 3 && result.hourKnown === false) continue;
        const t = checkJiJiRelation(cdw.jiIdx, result.pillars[i].jiIdx)
            || checkHyeongPaHae(cdw.jiIdx, result.pillars[i].jiIdx);
        if (!t) continue;
        rels.push(`${names[i]} ${HC_TYPE_KOR[t]}(${HC_HANJA[t]})`);
        if (!effects.includes(HC_EFFECT[t])) effects.push(HC_EFFECT[t]);
    }
    if (!rels.length) return '대운 지지와 원국 사이에는 합도 충도 없다. 판이 크게 뒤집히는 사건 없이 완만하게 간다.';
    return `대운 지지와 원국의 관계는 ${rels.join('·')}이다 — ${effects.join('. ')}.`;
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
function dwFitText(result, dw) {
    const yd = result.yongshinData;
    const yong = ohaengOfGroup(result.dayGan.ohaeng, yd.isStrong ? '식상' : '인성');
    const gisin = getGisinOhaeng(result.dayGan, yd.isStrong);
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
    const core = SIPSEONG_CORE[s] ? SIPSEONG_CORE[s].self : '';
    return `대운 지지의 본기 십성은 ${s}이다. ${core}`;
}

function daewoonDeepText(result, dw) {
    return `${dwFitText(result, dw)} ${expertDwRelation(result, dw)} ${dwBongiText(result, dw)}`;
}

/* 대운 타임라인 설명 — 고정 연차 문구 대신 명식 맞춤(용신·기신 + 원국 관계 + 본기 십성) */
function generateDaewoonDescV2(dw, result) {
    return `${SIPSEONG_PHASE[dw.sipseong] || ''} ${dwFitText(result, dw)} ${expertDwRelation(result, dw)} ${dwBongiText(result, dw)}`;
}

function buildExpertReading(result, currentFortune) {
    const P = result.pillars;
    const yd = result.yongshinData;
    const birthYear = result.solarDate.year;
    const nowYear = getMyeongriYear();
    const nowAge = nowYear - birthYear + 1;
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

    const gisinOhaeng = getGisinOhaeng(result.dayGan, yd.isStrong);
    const gisinLabel = gisinOhaeng.map(ohaengLabel).join('·');
    const gisinGanji = gisinOhaeng.map(o => charsOfGroup(P, o)).filter(Boolean).join('·');
    const gisinCount = gisinOhaeng.reduce((a, o) => a + (result.ohaengCount[o] || 0), 0);
    const yongOhaeng = ohaengOfGroup(dayOhaeng, yd.isStrong ? '식상' : '인성');
    const yongshinGanji = charsOfGroup(P, yongOhaeng);

    const dwList = result.daewoon.daewoons;
    const cdw = dwList.find(d => nowYear >= d.startYear && nowYear <= d.endYear)
        || (nowYear > dwList[dwList.length - 1].endYear ? dwList[dwList.length - 1] : dwList[0]);

    const scan = generateAllFortunes(P, result.dayGanIdx, result.dayPillar.jiIdx, birthYear,
        cdw.startYear, (cdw.endYear + 10) - cdw.startYear + 1);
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
    const charText = `일주는 ${P[2].gan.name}${P[2].ji.name}(${P[2].gan.hangul}${P[2].ji.hangul}), ${iljuP.key}다. ${iljuP.core} ${topLine} 겉으로는 ${surfSip} 기운이 보이고, 속에는 ${innerSip}${josaOf(innerSip, '이')} 깔렸다. ${SURFACE_TEXT[surfSip]} ${INNER_TEXT[innerSip]}${patList.length ? ' ' + patList.map(p => PATTERN_TEXT[p]).join(' ') : ''} 타고난 무기는 ${iljuP.strength}이고, 반복되는 실수는 ${iljuP.caution} 그림자는 ${deep.shadow}`;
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
    const sanggwanCount = result.sipseongs.filter(x => x === '상관').length;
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
        .map(f => `${f.year}년 ${f.ganjiKor}(${f.sipseong})에는 ${EVENT_OF[f.sipseong]}.${f.chungWith.includes('일지') ? ' 일지충이 붙어 그 결정이 관계까지 흔든다.' : ''}`)
        .join(' ') || '계산 범위를 넘어 세운을 산출하지 못한다.';
    lines.push(`<li><strong>향후 3년</strong> — ${nearText}${healthLine} ${band.text}</li>`);

    // ⑦ 대운 총운 — 현재 대운과 다음 대운을 하나로 합쳐 10년 판을 단정
    const remainYears = Math.max(1, cdw.endYear - nowYear + 1);
    const cdwPeriod = nowYear > cdw.endYear
        ? `대운 8구간이 모두 끝났다. 이후는 대운 계산 범위 밖이라 세운만으로 판단한다.`
        : `${cdw.index}대운 ${cdw.ganjiKor}(${cdw.ganji}) ${cdw.startAge}~${cdw.endAge}세 중 남은 ${remainYears}년(${nowYear}~${cdw.endYear}년, ${cdw.sipseong})이다.`;
    const nextDw = dwList[cdw.index] || null;
    const nextText = nextDw
        ? `이어지는 ${nextDw.index}대운 ${nextDw.ganjiKor}(${nextDw.ganji})${josaOf(nextDw.ganjiKor, '은')} ${nextDw.startAge}~${nextDw.endAge}세(${nextDw.startYear}~${nextDw.endYear}년, ${nextDw.sipseong})이다. ${daewoonDeepText(result, nextDw)} ${SIPSEONG_PHASE[nextDw.sipseong] || ''}`
        : '8대운이 끝나 다음 대운은 계산 범위에 없다. 남은 기운으로 노후를 마무리한다.';
    const fitNow = dwFitText(result, cdw);
    const fitNext = nextDw ? dwFitText(result, nextDw) : '';
    const yongCount = [fitNow, fitNext].filter(t => t.includes('용신') && !t.includes('기신')).length;
    const gisinCountDw = [fitNow, fitNext].filter(t => t.includes('기신') && !t.includes('용신')).length;
    const totalJudge = yongCount === 2
        ? '두 구간이 모두 용신을 쓰는 판이라 지금부터 10년은 밀어붙이는 만큼 남는다. 돈과 자리를 한 번에 키우고, 다음 대운이 끝나기 전에 현금으로 바꿔야 한다.'
        : gisinCountDw === 2
            ? '두 구간이 모두 기신을 쓰는 판이라 지금부터 10년은 벌이는 만큼 새는 구간이다. 확장을 멈추고 몸과 현금을 지키는 쪽으로 판을 짜야 한다.'
            : '한 구간은 열리고 한 구간은 닫히는 판이다. 지금 대운에서 만든 것을 다음 대운에서 지켜야 하고, 순서를 바꾸면 만든 것도 잃는다.';
    lines.push(`<li><strong>대운 총운</strong> — ${cdwPeriod} ${daewoonDeepText(result, cdw)} ${dwExtra} ${SIPSEONG_PHASE[cdw.sipseong] || ''} ${nextText} ${totalJudge}</li>`);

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
window.findSolarTermTime = findSolarTermTime;
window.SIPSEONG_DETAIL = SIPSEONG_DETAIL;
window.buildManseHTML = buildManseHTML;
window.buildExpertReading = buildExpertReading;
window.buildSajuReadingPrompt = buildSajuReadingPrompt;
window.SAJU_READING_SYSTEM_PROMPT = SAJU_READING_SYSTEM_PROMPT;
window.getIpchunYearPillar = getIpchunYearPillar;
window.calcDaewoonStartAge = calcDaewoonStartAge;
window.OHAENG_KOR = OHAENG_KOR;
window.OHAENG_NAMES = OHAENG_NAMES;
