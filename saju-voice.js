/* ══════════════════════════════════════════════════════════════
   saju-voice.js · v10.0 — 따뜻한 해요체 통변 레이어
   ─ 계산(saju-engine.js)은 손대지 않는다. 여기서는 화면에 나오는 문장만 새로 쓴다.
   ─ 대상: 명리 통변(buildMasterReading) · 성격 카드 · 대운 카드 · 세운 카드 ·
           월운 카드 · 십성 해설 · 12운성/12신살/육친/형충 해설 · 명리 심화
   ─ 문체: 생활 장면을 먼저 말하고, 근거(일간·십성·합충·오행)는 뒤에 자연스럽게 붙인다.
           끝은 ~해요/~예요/~줘요/~좋아요로 맺는다. ~습니다·~합니다·~하십시오는 쓰지 않는다.
   ══════════════════════════════════════════════════════════════ */
(function () {
'use strict';

/* ── 서술격 조사: 받침에 따라 '이에요/예요' ── */
function cop(word) {
    const s = String(word == null ? '' : word);
    for (let i = s.length - 1; i >= 0; i--) {
        const c = s.charCodeAt(i);
        if (c >= 0xAC00 && c <= 0xD7A3) return ((c - 0xAC00) % 28) ? '이에요' : '예요';
        if ((c >= 0x30 && c <= 0x39) || (c >= 0x41 && c <= 0x5A) || (c >= 0x61 && c <= 0x7A)) return '이에요';
    }
    return '이에요';
}
const J = (w, b) => josaOf(w, b);
const OHN = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
const OHFULL = { wood: '나무', fire: '불', earth: '흙', metal: '쇠', water: '물' };

/* ══════════════════════════════════════════════════════════════
   1. 일간 — 물상과 결
   ══════════════════════════════════════════════════════════════ */
const V_DAY = {
    '甲': { mul: '큰 나무', core: '한번 방향을 정하면 끝까지 밀고 나가요. 중간에 꺾는 법을 잘 몰라서, 잘못 잡은 방향도 오래 붙들고 가요.', strength: '오래 걸리는 일을 끝까지 완주하는 힘', habit: '혼자 다 짊어지려는 습관', relation: '관계에서도 주도권을 쥐려 해서, 상대의 속도를 한 박자 기다려 주면 훨씬 편안해져요.' },
    '乙': { mul: '담쟁이덩굴', core: '정면으로 부딪히기보다 틈을 찾아 유연하게 파고들어요. 사람과 분위기를 잘 읽어서 어디에 놓여도 금방 적응해요.', strength: '사람과 환경을 읽는 섬세한 관찰력', habit: '눈치를 보다가 결론을 미루는 습관', relation: '상대에게 맞추다 보면 속마음을 늦게 꺼내요. 원하는 것을 먼저 말해 두면 서운함이 줄어요.' },
    '丙': { mul: '한낮의 해', core: '감정과 의사를 밝게 드러내 사람을 움직여요. 존재감이 좋아서 앞에만 서도 분위기가 바뀌는 사람이에요.', strength: '사람 앞에서 방향을 제시하는 표현력', habit: '시작은 빠른데 마무리가 약한 습관', relation: '호감을 빨리 만들지만, 약속을 가볍게 던지면 그만큼 신뢰도 빨리 식어요.' },
    '丁': { mul: '촛불', core: '좁은 범위를 정확히 비추며 끝까지 파고들어요. 손기술과 판단이 정밀해서 한 번 맡은 일에는 디테일이 남아요.', strength: '정밀한 판단과 손기술', habit: '의심을 확인 없이 결론으로 굳히는 습관', relation: '좋아하면 오래 보지만 배신을 확인하면 단번에 정리해요. 그래서 따지기보다 대화가 먼저예요.' },
    '戊': { mul: '산', core: '쉽게 움직이지 않고, 한번 자리를 잡으면 잘 버텨요. 사람과 조직을 안정시키는 힘이 있어서, 주변이 이 결에 맞춰 정리돼요.', strength: '조직과 사람을 안정시키는 관리력', habit: '변화를 거부하고 결정을 미루는 습관', relation: '표현이 적어서 상대가 마음을 확인하기 어려워요. 짧게라도 말로 설명해 주면 오해가 줄어요.' },
    '己': { mul: '기름진 밭', core: '실속과 조건을 세밀하게 계산해요. 크게 벌이기보다 새지 않게 관리하는 감각이 좋은 사람이에요.', strength: '거래와 관리에서 놓치지 않는 꼼꼼함', habit: '손해를 피하려다 인연까지 계산하는 습관', relation: '조건을 먼저 보는 편이라, 생활 기준을 솔직하게 합의하면 관계가 한결 편해져요.' },
    '庚': { mul: '칼', core: '옳고 그름을 빠르게 자르고 결론을 내요. 위기에서 방향을 정하는 결단이 빨라서, 급할 때 가장 믿음직한 사람이에요.', strength: '위기에서 방향을 정하는 실행력', habit: '확인 없이 말로 사람을 베는 습관', relation: '직설적인 말이 상대를 밀어내요. 결론을 말하기 전에 한 번 더 물어보면 관계가 오래가요.' },
    '辛': { mul: '보석', core: '기준을 높게 세우고 품질을 끝까지 끌어올려요. 작은 결점이 눈에 들어와서 남보다 두세 번 더 다듬어요.', strength: '디테일과 품질을 지키는 기준', habit: '비판이 습관이 되어 사람을 지치게 하는 점', relation: '상대를 오래 관찰하고 점수를 매기기 때문에, 기대를 말로 내려놓으면 관계가 가벼워져요.' },
    '壬': { mul: '큰 강', core: '큰 흐름을 읽고 사람과 자원을 연결해요. 일의 범위가 넓을수록 힘이 살아나는 사람이에요.', strength: '정보와 사람을 잇는 기획력', habit: '경계 없이 시간과 자원을 내주는 습관', relation: '관계를 넓게 열어 두다 보면 경계가 흐려져요. 중요한 사람부터 순서를 정해 두면 좋아요.' },
    '癸': { mul: '샘물', core: '소리 없이 관찰하고 필요한 순간에 정확히 움직여요. 겉으로는 조용한데 속으로는 계산이 빠른 사람이에요.', strength: '분석과 관찰로 위험을 먼저 감지하는 능력', habit: '생각이 많아 결정을 미루는 습관', relation: '의심이 앞서 마음을 닫기 쉬워요. 확인하기 전에 단정하지 않으면 관계가 오래가요.' }
};

/* ══════════════════════════════════════════════════════════════
   2. 월지 — 계절이 만든 사회 환경
   ══════════════════════════════════════════════════════════════ */
const V_MONTH = {
    0: { env: '한겨울의 차고 맑은 물', social: '감정을 앞세우기보다 분석과 준비로 신뢰를 얻는 방식이 잘 맞아요.', field: '연구·금융·IT·수산', caution: '속마음을 늦게 꺼내 관계에서 오해를 만들기 쉬워요.' },
    1: { env: '늦겨울의 얼어붙은 밭', social: '검소함과 인내로 기반을 다지는 방식이 잘 맞아요.', field: '건설·농업·의료·물류', caution: '참는 게 습관이 되어 필요한 요구를 미루기 쉬워요.' },
    2: { env: '이른 봄에 힘차게 뻗는 나무', social: '먼저 시작하고 사람을 이끄는 방식이 잘 맞아요.', field: '개척·영업·교육·건설', caution: '속도를 내다가 주변의 준비를 기다리지 않기 쉬워요.' },
    3: { env: '봄의 부드러운 풀과 새순', social: '관계와 감각을 살려 사람을 편하게 만드는 방식이 잘 맞아요.', field: '디자인·교육·상담·서비스', caution: '눈치를 보다가 결정을 남에게 미루기 쉬워요.' },
    4: { env: '환절기의 촉촉한 흙', social: '정리와 관리로 오래된 기반을 지키는 방식이 잘 맞아요.', field: '부동산·유통·행정·물류', caution: '보수적인 판단이 새 기회를 늦추기 쉬워요.' },
    5: { env: '초여름에 오르는 불', social: '말과 추진력으로 사람을 움직이는 방식이 잘 맞아요.', field: '영업·방송·기술·법조', caution: '감정이 앞서서 말이 관계를 상하게 할 수 있어요.' },
    6: { env: '한여름의 뜨거운 해', social: '드러나는 자리에서 성과를 내는 방식이 잘 맞아요.', field: '예술·방송·서비스·스포츠', caution: '인정받지 못하면 쉽게 지치고 예민해질 수 있어요.' },
    7: { env: '늦여름의 무더운 흙', social: '인내와 조율로 사람 사이를 정리하는 방식이 잘 맞아요.', field: '요식·의료·복지·유통', caution: '감정을 늦게 꺼내 한 번에 폭발할 수 있어요.' },
    8: { env: '초가을의 단단한 쇠', social: '규칙과 절차를 세워 실력을 증명하는 방식이 잘 맞아요.', field: '금융·기계·법·군경', caution: '기준이 강해서 사람을 몰아세울 수 있어요.' },
    9: { env: '가을의 맑고 서늘한 쇠', social: '정확한 기준과 품질로 신뢰를 얻는 방식이 잘 맞아요.', field: '의료·금융·회계·미용', caution: '완벽을 요구하다 보면 관계가 건조해질 수 있어요.' },
    10: { env: '늦가을의 마른 흙', social: '전통과 책임을 지키며 자리를 지키는 방식이 잘 맞아요.', field: '법·행정·부동산·교육', caution: '책임을 혼자 떠안아서 변화가 늦어질 수 있어요.' },
    11: { env: '초겨울의 흐르는 물', social: '이동과 정보를 활용해 일의 범위를 넓히는 방식이 잘 맞아요.', field: '무역·여행·영업·기획', caution: '흐름을 따라가다가 중심을 잃을 수 있어요.' }
};

/* ══════════════════════════════════════════════════════════════
   3. 십성 — 생활 장면으로 옮긴 열 가지 결
   ══════════════════════════════════════════════════════════════ */
const V_SIP = {
    '비견': {
        branch: '내 몫과 명의가 생활 조건으로 굳어지는 자리예요.',
        core: '내 이름과 내 몫을 스스로 챙기려는 힘이에요. 남이 정해 준 판보다 내가 세운 기준으로 움직일 때 훨씬 살아나요.',
        strength: '내 몫을 끝까지 지키는 독립심',
        caution: '공동 비용이나 지분을 나중에 정리하는 습관',
        work: '전문직·1인 사업·프리랜서',
        money: '내 통장과 남의 통장을 섞지 않을 때 돈이 남아요.',
        love: '가까운 사이일수록 역할과 비용을 먼저 말해 두는 게 좋아요.',
        health: '어깨와 목에 힘이 들어가고, 혼자 다 하다 보면 잠이 얕아져요.',
        dw: '내 이름과 몫이 사회적으로 드러나는 10년이에요. 실적과 명의를 직접 챙기고, 공동 지분은 먼저 정리해 두면 좋아요.',
        month: '내 몫이 걸린 일은 혼자 결정하는 달이에요. 공동 지출은 이 달에 정리해 두세요.',
        yearBad: '내 몫과 명의가 문제로 떠오르는 해예요. 공동 비용과 지분을 정리하지 않으면 뒤탈이 생겨요.',
        year: '내 몫과 명의가 앞에 서는 해예요. 공동 비용과 지분을 먼저 정리하면 뒤탈이 없어요.'
    },
    '겁재': {
        branch: '사람과 돈이 뒤섞이며 새는 지출이 늘어나는 자리예요.',
        core: '사람과 돈이 같은 통로로 오가는 자리예요. 인정이 많아 부탁을 잘 들어주는데, 그 인정이 새는 돈의 출발점이 되기 쉬워요.',
        strength: '경쟁 속에서 일의 규모를 키우는 추진력',
        caution: '보증이나 지인 투자 부탁을 가볍게 받는 습관',
        work: '영업·중개·유통·이벤트',
        money: '들어오는 돈과 나가는 돈이 같이 커져요. 들어온 날 절반을 다른 계좌로 옮겨 두세요.',
        love: '관계에서 돈과 사람을 함께 맡기면 갈라지기 쉬워요. 경계를 미리 말해 두세요.',
        health: '술자리와 야식이 늘면 간과 위가 먼저 피곤해져요.',
        dw: '사람과 돈이 뒤섞이는 10년이에요. 보증과 지인 투자 요청을 끊고 현금을 따로 묶어 두면 손실이 줄어요.',
        month: '지인 부탁과 보증은 이 달에 정중히 거절하세요. 현금을 따로 묶어 두면 편해요.',
        yearBad: '돈과 사람이 뒤섞여 손실이 생기기 쉬운 해예요. 보증과 지인 투자 요청을 끊어야 해요.',
        year: '돈과 사람이 같은 통로로 오가는 해예요. 보증과 지인 투자 부탁을 받지 않는 게 가장 큰 재테크예요.'
    },
    '식신': {
        branch: '만든 결과물이 실제 수입과 생활을 지탱하는 자리예요.',
        core: '만들고 먹이고 돌보는 힘이에요. 손으로 결과물을 남길 때 가장 편안하고, 그 결과물이 그대로 돈이 돼요.',
        strength: '결과물을 끝까지 만드는 실무 능력',
        caution: '편한 쪽으로 흘러 마감을 놓치는 습관',
        work: '기술·요식·창작·교육',
        money: '기술 하나를 끝까지 밀어 수입으로 바꾸는 방식이 잘 맞아요.',
        love: '함께 먹고 쉬는 리듬이 맞는지가 관계의 오래감을 정해요.',
        health: '과식과 야식이 습관이 되면 위와 체중이 먼저 반응해요.',
        dw: '기술과 생산의 결과가 평가받는 10년이에요. 만들던 것 하나를 끝내 수입으로 바꾸면 좋아요.',
        month: '만들던 결과물 하나를 이 달에 끝내 보세요. 과식과 야식은 줄이는 게 좋아요.',
        yearBad: '기술과 생산의 결과가 늦어지기 쉬운 해예요. 마감과 건강 관리를 함께 세워 두세요.',
        year: '기술과 생산으로 결과물이 남는 해예요. 먹고사는 문제가 먼저 풀리고, 몸의 리듬을 같이 챙기면 좋아요.'
    },
    '상관': {
        branch: '말과 재주가 관계의 길이를 정하는 자리예요.',
        core: '말과 재주로 사람을 움직이는 힘이에요. 눈에 띄고 설명을 잘하는 대신, 말이 앞서면 관계가 먼저 상해요.',
        strength: '말과 재주로 사람을 설득하는 표현력',
        caution: '회의나 술자리에서 말이 앞서는 습관',
        work: '강의·방송·마케팅·영업',
        money: '재능을 밖으로 꺼내 평가받을 때 돈이 돼요. 말로 번 돈은 말로 새기 쉬워요.',
        love: '옳은 말도 반복하면 관계를 끊어요. 결론만 말하고 감정은 따로 풀어야 해요.',
        health: '말이 많고 잠이 짧으면 목과 심장이 먼저 지쳐요.',
        dw: '말과 재주가 드러나는 10년이에요. 발언을 줄이고 계약 문구를 직접 확인하면 손실이 줄어요.',
        month: '회의 발언과 술자리 말을 절반으로 줄이세요. 계약서 문구는 직접 확인하세요.',
        yearBad: '말과 재주가 구설로 번지기 쉬운 해예요. 발언과 계약 문구를 줄이는 게 좋아요.',
        year: '말과 재주가 드러나는 해예요. 발언이 문서로 남을 수 있으니, 계약 문구는 직접 읽어 보세요.'
    },
    '편재': {
        branch: '바깥 거래와 변동수입이 생활에 직접 닿는 자리예요.',
        core: '기회를 보는 눈이 빠른 사람이에요. 큰 그림을 그리고 일의 규모를 키우는 감각이 있지만, 손에 들어온 돈을 붙잡아 두는 일은 서툴러요.',
        strength: '기회를 포착해 일의 규모를 키우는 사업 감각',
        caution: '수익보다 지출과 확장이 앞서는 습관',
        work: '사업·중개·투자·플랫폼',
        money: '큰돈이 한 번에 들어오지만 같은 속도로 나가요. 들어온 날 바로 절반을 묶어 두세요.',
        love: '바깥 활동이 많아서 관계의 자유와 책임 범위를 먼저 합의하는 게 좋아요.',
        health: '이동과 술자리가 많으면 간과 혈압이 먼저 올라요.',
        dw: '바깥 거래와 변동수입이 커지는 10년이에요. 확장보다 회수 조건과 현금 비중을 먼저 정하면 좋아요.',
        month: '수익의 절반은 바로 묶어 두세요. 확장은 다음 분기로 넘기면 좋아요.',
        yearBad: '변동수입과 외부 거래에 지출이 앞서기 쉬운 해예요. 담보와 확장을 잠시 멈추세요.',
        year: '큰돈이 한 번에 들어오는 해예요. 다만 지출도 같은 속도로 늘어서, 들어온 절반을 묶지 않으면 잔고는 늘지 않아요.'
    },
    '정재': {
        branch: '고정수입과 자산이 생활의 중심이 되는 자리예요.',
        core: '숫자와 약속을 정확히 관리하는 사람이에요. 크게 벌기보다 새지 않게 지키는 힘이 좋고, 그 힘으로 오래 쌓아요.',
        strength: '숫자와 약속을 정확히 관리하는 능력',
        caution: '안정에 붙어 더 큰 기회를 미루는 습관',
        work: '회계·금융·유통·관리',
        money: '수입을 자산으로 바꾸는 계약을 먼저 체결할 때 돈이 남아요.',
        love: '생활비와 약속을 투명하게 나눌 때 관계가 오래가요.',
        health: '책임을 혼자 떠안으면 소화기와 어깨가 먼저 굳어요.',
        dw: '고정수입과 계약이 중심이 되는 10년이에요. 숫자가 확정된 일을 오래 유지하는 쪽이 유리해요.',
        month: '고정수입을 자산으로 바꾸는 계약을 이 달에 체결해 보세요.',
        yearBad: '고정수입과 계약 조건이 흔들리기 쉬운 해예요. 지출 상한과 계약서를 먼저 확인하세요.',
        year: '고정수입과 계약이 확정되는 해예요. 매매·혼인·임대처럼 숫자가 정해지는 일이 붙어요.'
    },
    '편관': {
        branch: '책임과 압박이 실제 생활을 누르는 자리예요.',
        core: '압박을 견디고 책임을 떠안는 힘이에요. 남들이 피하는 자리를 맡아 해내지만, 그 책임이 몸으로 먼저 와요.',
        strength: '압박 속에서도 책임을 끝까지 버티는 힘',
        caution: '몸의 신호를 무시하고 야근으로 버티는 습관',
        work: '군경·법조·외과·감사',
        money: '책임이 커지는 만큼 대가도 커져요. 다만 업무 범위를 문서로 못 박지 않으면 개인 시간이 먼저 사라져요.',
        love: '상대를 통제하려는 마음이 앞서면 숨이 막혀요. 기준을 말하되 결정은 맡겨 주세요.',
        health: '긴장이 길어지면 혈압과 위가 먼저 반응해요. 검진 시기를 앞당기세요.',
        dw: '책임과 압박이 먼저 들어오는 10년이에요. 업무 범위를 문서로 정하고 검진을 앞당기면 좋아요.',
        month: '업무 지시를 문서로 남기고, 야근은 두 번까지만 하는 게 좋아요.',
        yearBad: '책임과 압박이 앞당겨 들어오는 해예요. 업무 범위와 건강 검진 일정을 미리 적어 두면 한 해가 한결 편해요.',
        year: '책임이 무거워지는 해예요. 맡는 자리가 커지는 대신 일정이 빽빽해지니, 업무 범위와 회복 시간을 함께 정해 두세요.'
    },
    '정관': {
        branch: '직책과 평가가 생활의 기준이 되는 자리예요.',
        core: '절차와 역할을 지키는 힘이에요. 조직 안에서 신뢰를 쌓는 데 강하고, 그 신뢰가 자리와 이름이 돼요.',
        strength: '절차와 역할을 지켜 신뢰를 쌓는 능력',
        caution: '거절하지 못해 책임을 혼자 떠안는 습관',
        work: '공직·관리·교육·금융',
        money: '자격과 직책이 붙으면 수입이 따라와요. 문서로 확정된 수입만 오래 남아요.',
        love: '예의와 역할을 지키되, 상대 사정을 함께 들어야 관계가 편해져요.',
        health: '어깨와 목, 소화기가 긴장으로 먼저 굳어요.',
        dw: '직책과 자격이 문서로 평가받는 10년이에요. 절차를 갖추고 기록을 남기면 인정이 오래가요.',
        month: '맡은 역할의 범위를 글로 합의하고, 사적 부탁은 한 번만 들어주세요.',
        yearBad: '직책과 평가의 부담이 커지는 해예요. 절차와 기록을 갖춰 책임 범위를 지키세요.',
        year: '문서로 확정되는 일이 생기는 해예요. 합격·승진·임용·계약이 매듭지어지고, 대신 책임도 함께 붙어요.'
    },
    '편인': {
        branch: '문서와 기술이 실제 자산으로 바뀌는 자리예요.',
        core: '남이 보지 않는 곳을 파고드는 관찰력이에요. 혼자 오래 생각하고 자기만의 방식을 만드는 데 강해요.',
        strength: '남이 보지 않는 영역을 파고드는 분석력',
        caution: '확정되지 않은 제안을 오래 붙드는 습관',
        work: '연구·IT·분석·특수기술',
        money: '기술과 문서가 수입의 통로가 돼요. 하나를 깊게 팔 때 값이 붙어요.',
        love: '속마음을 말로 확인하지 않으면 오해가 쌓여요. 혼자 결론 내고 통보하지 마세요.',
        health: '생각이 많아 잠이 얕고, 위와 머리가 먼저 피곤해져요.',
        dw: '문서와 기술이 자산이 되는 10년이에요. 확정되지 않은 제안을 버리고 하나를 깊게 파면 좋아요.',
        month: '확정되지 않은 제안은 답장하지 말고, 잠자리 시간을 30분 앞당겨 보세요.',
        yearBad: '문서와 자격 문제가 시간을 잡아먹기 쉬운 해예요. 확정되지 않은 제안은 버리세요.',
        year: '자격·계약·문서로 신분이 바뀌는 해예요. 확정되지 않은 제안은 과감히 버리는 게 좋아요.'
    },
    '정인': {
        branch: '배움과 후원이 생활의 배경이 되는 자리예요.',
        core: '배우고 받쳐 주는 힘이에요. 배움과 후원이 뒤에서 밀어 주지만, 기대가 커지면 결정을 남에게 맡기게 돼요.',
        strength: '배움과 문서를 자격으로 바꾸는 능력',
        caution: '보호와 후원에 기대어 결정을 미루는 습관',
        work: '교육·상담·의료·행정',
        money: '자격을 실제 수입으로 연결할 때 돈이 붙어요. 도움은 받되 서명은 직접 하세요.',
        love: '돌봄을 주고받는 게 편하지만, 기대가 커지면 상대가 먼저 지쳐요.',
        health: '활동이 줄고 생각이 많아지면 소화와 수면이 먼저 흔들려요.',
        dw: '배움과 후원이 배경이 되는 10년이에요. 자격을 수입으로 연결하고 서명은 직접 하면 좋아요.',
        month: '도움을 받은 일은 기록으로 남기고, 서명은 직접 하세요.',
        yearBad: '후원과 배움에 기대기 쉬운 해예요. 도움은 받되 결정과 서명은 직접 하세요.',
        year: '시험·임용에 붙고 윗사람의 후원이 붙는 해예요. 도움은 받되 결정과 서명은 직접 하세요.'
    }
};
const V_GROUP = {
    비겁: '내 힘으로 밀어붙이는 결이에요. 내 몫을 지키는 힘은 좋지만, 경쟁이 붙으면 양보를 잘 못해서 관계가 먼저 끊기기 쉬워요.',
    식상: '재능을 밖으로 꺼내는 결이에요. 말과 결과물로 평가받고, 손으로 만든 것이 그대로 돈이 돼요.',
    재성: '현실의 숫자로 판단하는 결이에요. 돈과 계약이 생활의 중심에 있고, 사람은 그다음에 놓여요.',
    관성: '규율과 책임이 몸에 밴 결이에요. 절차를 지키면 오래 가고, 어기면 평가에서 밀려요.',
    인성: '배움과 보호를 먼저 찾는 결이에요. 준비가 길어서 시작이 늦고, 결정을 남에게 미루기 쉬워요.'
};
const V_GROUP_STEM = {
    비겁: '내 이름과 몫이 직접 드러나는 자리예요. 내 일을 스스로 챙기는 만큼 결과가 남아요.',
    식상: '표현과 결과물이 밖으로 나가는 자리예요. 만들고 말하는 일이 돈과 평가로 이어져요.',
    재성: '수입의 통로가 넓어지는 자리예요. 버는 방식이 구체적인 숫자로 바뀌어서, 들어온 돈을 자산으로 묶는 습관이 그대로 결과가 돼요.',
    관성: '규율과 책임이 사회적으로 붙는 자리예요. 맡은 자리의 범위를 문서로 정할수록 편해져요.',
    인성: '배움과 문서가 뒤에서 받쳐 주는 자리예요. 자격과 경험이 자산이 되고, 결정을 미루면 흐름이 늦어져요.'
};

/* ══════════════════════════════════════════════════════════════
   4. 오행 — 장부와 생활 관리 (전통 오행 장부론)
   ══════════════════════════════════════════════════════════════ */
const V_OH = {
    wood: {
        organ: '간과 담, 눈, 근육과 힘줄',
        symptom: '눈이 쉽게 피로하고 목과 어깨가 뭉치며, 사소한 일에 짜증이 올라오는 게 목 기운이 막힌 신호예요.',
        care: '자는 시간을 30분 앞당기고, 아침에 10분 스트레칭으로 힘줄을 풀어 주세요. 술과 늦은 야식이 간에 가장 먼저 부담을 줘요.',
        food: '푸른 잎 채소와 신맛(레몬·매실·오미자)',
        excess: '밀어붙이는 힘이 세져서 다른 사람의 속도를 기다리지 못해요.',
        lack: '시작한 일을 끝까지 밀고 나가는 힘이 약해서, 벌여 놓고 마무리가 흐려져요.',
        lackAct: '작은 목표 하나를 정해 끝낸 뒤에 다음 일을 시작해 보세요.',
        fill: '동쪽 창가에서 일하고, 청색이나 녹색 소품을 가까이 두면 좋아요.'
    },
    fire: {
        organ: '심장과 혈관, 소장, 혀',
        symptom: '가슴이 두근거리거나 얼굴이 달아오르고 잠이 얕아지며, 입이 자주 마르는 게 화 기운이 과한 신호예요.',
        care: '오후 카페인을 끊고 잠자리 시간을 고정하세요. 혈압을 주 1회 재 보면 몸이 먼저 알려 줘요.',
        food: '쓴맛 나는 채소(상추·연근·녹두)와 따뜻한 물',
        excess: '감정과 표현이 앞서서 말과 결정이 빨라져요.',
        lack: '기쁨과 표현이 줄어서 좋은 기회에도 좋다는 말을 못 하고 흘려보내요.',
        lackAct: '결정을 하루 안에 말로 밝히는 연습을 해 보세요.',
        fill: '오전 햇빛을 20분 쬐고 붉은색 소품을 쓰면 좋아요.'
    },
    earth: {
        organ: '위와 비장, 입, 소화기',
        symptom: '배가 더부룩하고 식욕이 들쭉날쭉하며 몸이 무거운 게 토 기운이 흐트러진 신호예요.',
        care: '세 끼 시간을 일정하게 두고 저녁 과식과 야식을 먼저 끊어 보세요. 식후 15분 걷기가 소화를 가장 잘 도와요.',
        food: '단맛(고구마·대추·마)과 익힌 음식',
        excess: '안정에 붙어서 변화를 늦게 받아들여요.',
        lack: '중간을 잇는 힘이 약해서 벌인 일이 흐지부지 끝나기 쉬워요.',
        lackAct: '거처와 수입원을 하나로 고정하고 마감일을 정해 보세요.',
        fill: '노란색이나 갈색 소품을 쓰고, 규칙적인 세 끼와 걷기를 지키면 좋아요.'
    },
    metal: {
        organ: '폐와 기관지, 코, 피부',
        symptom: '기침이나 비염이 잦고 피부가 건조하며 변비가 오래가는 게 금 기운이 흐트러진 신호예요.',
        care: '하루 10분 심호흡과 유산소, 실내 환기와 보습을 챙기세요. 담배와 술이 폐에 가장 먼저 부담을 줘요.',
        food: '흰 음식(무·배·도라지·생강)과 은은한 매운맛',
        excess: '기준이 강해서 사람을 베고 관계를 끊기 쉬워요.',
        lack: '결정을 미루고 기준이 흔들려서, 뒤늦게 손해를 알아차려요.',
        lackAct: '판단 기준을 세 줄로 적고, 그 밖의 부탁은 정중히 거절해 보세요.',
        fill: '서쪽 방향과 흰색·금색 소품, 매일 10분 심호흡이 도움이 돼요.'
    },
    water: {
        organ: '신장과 방광, 귀, 허리와 뼈',
        symptom: '허리가 시리고 손발이 붓거나 밤에 화장실을 자주 가고 귀울림이 있는 게 수 기운이 지친 신호예요.',
        care: '허리와 발목을 따뜻하게 하고 밤 11시 전에 눕는 습관이 가장 큰 보약이에요. 짠 음식과 과음이 신장을 먼저 피곤하게 해요.',
        food: '검은콩·미역·김 같은 바다 음식과 충분한 물',
        excess: '생각이 많아 결정을 미루고 흐름에 몸을 맡기기 쉬워요.',
        lack: '직관이 흔들려 남의 말에 휘둘리고 불안이 커져요.',
        lackAct: '결정 기한을 정하고, 확인한 정보로만 움직여 보세요.',
        fill: '북쪽 방향과 검은색·남색 소품, 하루 1.5리터의 물이 도움이 돼요.'
    }
};

/* ══════════════════════════════════════════════════════════════
   5. 합·충·형·파·해 — 나쁜 일로 단정하지 않고 신호로 읽기
   ══════════════════════════════════════════════════════════════ */
const V_REL = {
    hap: [
        '계약·동업·혼인처럼 한번 묶이면 오래 가는 일이 이 시기에 붙어요. 묶인 만큼 책임도 같이 늘어나니, 시작 전에 해지 조건과 정산 주기를 계약서에 적어 두세요.',
        '이 시기에 맺은 인연은 다음 해까지 이어져요. 새로 맺는 약속은 인원·금액·기간 세 가지만 문서로 남기고 시작하면, 나중에 끊을 때도 깔끔해요.'
    ],
    banhap: [
        '혼자 밀어붙이기보다 동업자나 거래처와 조건이 맞물릴 때 일이 순조롭게 진행돼요. 구두 약속만 믿지 말고 계약서와 정산 기준부터 맞춘 뒤에 움직이세요.',
        '절반만 붙는 관계라 상대의 조건이 확정되기 전에는 내 돈과 시간을 먼저 넣지 마세요. 상대가 금액과 기한을 문서로 확정해 오면, 그때 일의 규모를 키우면 돼요.',
        '양쪽 조건이 반만 맞는 관계예요. 내가 먼저 투자하면 상대가 맞춰 오지 않을 수 있으니, 상대의 금액과 기한이 정해진 뒤에 내 몫을 넣으세요.',
        '절반만 모이는 인연이라 확정을 서두르면 흔들려요. 계약서에 조건과 해지 시점을 적고, 첫 정산은 짧게 잡아 서로 맞는지 확인하세요.'
    ],
    chung: [
        '이사·이직·역할 교체처럼 자리를 옮기는 일이 붙어요. 옮길 곳과 날짜를 먼저 정해 두고, 지금 자리에서는 인수인계 서류를 남기면 손실이 줄어요.',
        '판이 한 번 뒤집히는 관계예요. 옮길 곳 후보 두 곳, 옮기는 날짜, 정산할 돈 순서로 적어 두고 한 번에 하나씩 처리하세요.'
    ],
    hyeong: [
        '같은 자리에서 서로를 긁는 관계예요. 말로 밀면 책임만 남으니, 금액이 오가는 약속은 서명 전에 금액·기한·해지 세 조항을 눈으로 읽고 남기세요.',
        '같은 문제가 반복되는 관계예요. 말은 짧게, 서류는 한 번 더 읽으세요. 서명 직전에 날짜와 금액을 소리 내어 확인하면 트집이 줄어요.'
    ],
    pa: [
        '맺은 약속이 어긋나는 관계예요. 돈이 오간 사이일수록 정산 날짜를 지금 정해 두세요. "다음에"라고 미룬 정산이 이 시기에 가장 크게 깨져요.',
        '이미 정한 일이 흔들리는 관계예요. 구두 약속을 오늘 안에 문자나 메일로 남기세요. 글로 남긴 것만 다시 맞출 수 있어요.'
    ],
    hae: [
        '겉으로는 괜찮은데 손실이 조금씩 새는 관계예요. 보증과 공동 지출을 이 시기에 만들지 마세요. 이미 들어간 공동 계좌는 이번 달에 정리하세요.',
        '믿었던 사람의 부탁이 손실의 시작점이 되기 쉬운 관계예요. 돈이 오가는 부탁은 "일주일만 생각해 보고 답한다"로 미루세요. 그 한 주가 손실을 막아요.'
    ]
};
const _relRot = {};
function relText(type, seed) {
    const arr = V_REL[type] || [];
    if (!arr.length) return '서로 얽히는 관계는 아니에요. 이 자리에서는 새 약속을 늘리지 말고 하던 일의 마감부터 지키세요.';
    const x = Math.sin((Number(seed) || 0) * 12.9898 + String(type).length * 78.233) * 43758.5453;
    const base = Math.floor(Math.abs(x));
    const n = (_relRot[type] = (_relRot[type] || 0) + 1);
    return arr[(base + n) % arr.length];
}
function ohJ(oh, josa) { return `${OHN[oh]}(${OHFULL[oh]})${J(OHFULL[oh], josa)}`; }
function ohN(oh) { return `${OHN[oh]}(${OHFULL[oh]})`; }


/* ══════════════════════════════════════════════════════════════
   6. 판정(길·반길반흉·평·흉)의 말투
   ══════════════════════════════════════════════════════════════ */
const V_GRADE = {
    gil: { tone: '순하게 풀리는 결', summary: '막힌 일이 풀리고 평가가 붙는 결이에요. 확인된 기회는 그 달 안에 실행하세요.', action: '기회가 확인된 일은 미루지 말고 실행하고, 계약과 수익의 근거는 문서로 남겨 두세요.' },
    ban: { tone: '좋은 것과 변수가 같이 오는 결', summary: '기회와 변수가 함께 오는 결이에요. 확장은 절반만 하고 나머지는 회수에 대비하세요.', action: '확장은 절반만 하고, 수익이 확인되기 전에는 지출과 책임을 늘리지 마세요. 새 계약은 회수 조건을 먼저 적고 시작하세요.' },
    pyeong: { tone: '크게 벌어지지 않고 내실을 다지는 결', summary: '크게 벌어지지도 무너지지도 않는 결이라, 미뤄 둔 일을 끝내 두면 그만큼 이득이 쌓여요.', action: '새 일은 벌이지 말고 미뤄 둔 정산·서류·검진을 끝내세요. 다음에 벌일 일의 견적과 조건은 지금 문서로 만들어 두세요.' },
    hyung: { tone: '가진 것을 지키는 쪽이 이기는 결', summary: '가진 일과 돈을 신중하게 지키는 쪽이 이기는 결이에요. 새로 벌이는 일보다 가진 것을 지키는 게 먼저예요.', action: '확장과 투자를 멈추고, 가진 것을 건강·계약·현금 순서로 지키세요. 새 보증과 담보는 이 기간에 만들지 마세요.' }
};
const V_YEAR_DOM = {
    gil: {
        wealth: '재물은 들어온 돈을 자산으로 바꾸기 좋은 해예요. 수입이 생기면 그 주에 절반을 적금·예금으로 옮기세요.',
        career: '직장·사업에서 역할이 분명해지는 해예요. 맡고 싶은 일을 문서로 한 번 제안해 두세요.',
        relationship: '관계가 안정되고 약속이 구체적으로 굳는 해예요. 미뤄 둔 상견례·계약·이사 날짜를 이 해에 잡으세요.',
        health: '건강은 큰 무리 없이 지나가요. 대신 잠자는 시간과 아침 식사 시간을 고정하세요. 그 두 개만 지키면 체력이 유지돼요.',
        money: '현금 흐름이 안정되는 해예요. 고정지출을 다섯 개만 골라 줄이고, 줄인 만큼을 자동이체로 묶으세요.',
        academic: '자격·시험은 계획표대로만 하면 결과가 남는 해예요. 시험 날짜에서 거꾸로 12주 계획을 짜서 벽에 붙이세요.',
        luck: '소개와 후원이 실제 기회로 이어지는 해예요. 만나자는 제안은 미루지 말고 그 주에 약속을 잡으세요.'
    },
    ban: {
        wealth: '재물은 기회가 보여도 회수 조건을 먼저 확인하세요. 지출 상한을 정하고, 그 위로는 계약해도 돈을 넣지 마세요.',
        career: '역할은 늘지만 책임 범위가 흐릴 수 있어요. 새 업무를 맡기 전에 범위·기한·보고선을 문서로 확인하세요.',
        relationship: '가까워질수록 기대가 어긋나기 쉬운 해예요. 돈과 역할 이야기를 미루지 말고 좋을 때 먼저 꺼내세요.',
        health: '피로가 쌓이기 쉬운 해예요. 일정과 수면을 먼저 조정하고, 주 2회는 일정을 비워 두세요.',
        money: '들어오는 만큼 나가는 해예요. 새 고정지출을 만들지 말고 기존 고정비부터 두 개 줄이세요.',
        academic: '성과가 갈리는 해예요. 범위를 좁히고, 배운 것을 소리 내어 설명하는 확인 학습을 늘리세요.',
        luck: '인연은 늘지만 부탁과 이해관계가 섞이는 해예요. 돈 이야기가 나오면 그 자리에서 금액과 기한을 정하세요.'
    },
    pyeong: {
        wealth: '재물은 크게 늘지도 줄지도 않는 해예요. 세 달치 카드 내역을 뽑아 새는 항목 하나를 끊는 데 쓰세요.',
        career: '큰 이동은 없는 해예요. 대신 올해 끝낼 일 하나를 정해 마감일을 달력에 박고, 결과를 문서로 남기세요.',
        relationship: '관계에 큰 사건이 없는 해예요. 그래서 미뤄 둔 안부와 사과를 먼저 꺼내기 좋아요. 연락할 사람 한 명을 이번 달에 만나세요.',
        health: '병원에 미뤄 둔 검진 하나를 이 해에 예약하세요. 주 3회 30분 걷기처럼 셀 수 있는 규칙 하나를 정하면 다음 해 체력이 달라져요.',
        money: '현상 유지가 중심인 해예요. 새 부채와 보증은 만들지 말고, 카드 할부도 새로 시작하지 마세요.',
        academic: '기초를 다시 확인하기 좋은 해예요. 갖고 있는 자격증과 경력을 한 장으로 정리해 두세요.',
        luck: '큰 변화 없이 이어지는 해예요. 오래된 관계의 신뢰를 회복하는 데 쓰세요. 먼저 연락할 사람 세 명을 정해 안부를 물으세요.'
    },
    hyung: {
        wealth: '재물은 버는 것보다 지키는 게 먼저예요. 보증·투자·담보 확대를 이 해에는 하지 마세요.',
        career: '이동과 책임이 갑자기 올 수 있어요. 계약서와 업무 범위를 먼저 확인하고, 구두 지시는 메일로 다시 받으세요.',
        relationship: '오해와 거리가 생기기 쉬운 해예요. 금전 거래와 즉흥적인 결정을 피하고, 다툼이 생기면 하루를 두고 다시 말하세요.',
        health: '과로와 수면 부족이 몸으로 먼저 드러나요. 검진 날짜를 잡고, 주 1회는 일정을 비워 두세요.',
        money: '새는 지출을 먼저 막으세요. 고정비 목록을 만들고 두 개를 끊는 것부터 시작하세요.',
        academic: '집중력이 흔들리기 쉬운 해예요. 범위를 줄이고 마감을 실제보다 일주일 앞당겨 잡으세요.',
        luck: '부탁과 손실이 섞이기 쉬운 해예요. 돈이 오가는 관계는 이 해에 정리하고, 새 부탁은 받지 마세요.'
    }
};
/* 대운·세운 상담 문장 — 등급별로 생활 영역을 짧게 짚는다 */
/* 대운·세운 상담 문장 — 등급별로 생활 영역을 짧게 짚는다 */
const V_DOM = {
    gil: {
        relationship: '가까운 사람과 약속이 굳어지는 시기예요. 미뤄 둔 이야기를 이 시기에 꺼내면 다음까지 편해져요.',
        career: '맡은 역할이 평가로 남는 시기예요. 한 일을 문서와 숫자로 남길수록 자리가 굳어요.',
        health: '큰 무리는 없어요. 대신 잠과 식사 시간을 고정하세요. 그 두 개가 다음 시기의 체력을 만들어요.'
    },
    ban: {
        relationship: '가까워질수록 기대가 어긋나기 쉬운 시기예요. 돈과 역할은 좋을 때 먼저 말해 두세요.',
        career: '역할이 늘어나는 시기예요. 새 업무를 맡을 때 범위·기한·보고선을 문서로 확인하세요.',
        health: '피로가 쌓이기 쉬운 시기예요. 일정을 20% 줄이고 잠을 먼저 채우세요.'
    },
    pyeong: {
        relationship: '관계에 큰 사건이 없는 시기예요. 그래서 오래된 오해를 풀기에 가장 좋아요. 먼저 연락할 사람 한 명을 이번 달에 만나세요.',
        career: '크게 움직이지 않는 시기예요. 맡은 일 하나를 끝까지 마무리해 결과를 남기세요. 그 결과가 다음 시기의 발판이 돼요.',
        health: '몸에 무리만 하지 않으면 되는 시기예요. 대신 주 3회 30분 걷기 같은 규칙 하나를 지금 시작하세요.'
    },
    hyung: {
        relationship: '오해와 거리가 생기기 쉬운 시기예요. 금전 거래와 즉흥적인 결정을 피하고, 다툼이 생기면 하루를 두고 다시 말하세요.',
        career: '이동과 책임이 갑자기 올 수 있어요. 계약서와 업무 범위를 먼저 확인해 두세요.',
        health: '과로와 수면 부족이 먼저 드러나는 시기예요. 검진과 휴식을 일정에 먼저 넣어 두세요.'
    }
};
const V_ELEMENT = {
    produce: '올해의 글자가 내 글자를 밀어 줘서, 문서와 소개가 실제 기회로 이어지기 쉬워요.',
    nourish: '올해의 글자가 내 뿌리를 받쳐 줘서, 가족과 거처가 결정을 뒷받침해요.',
    same: '올해의 글자가 내 글자와 같은 기운이라, 경쟁심과 자존심이 앞서기 쉬워요.',
    control: '내 글자가 올해의 글자를 누르는 해라서, 일을 벌일수록 체력과 지출이 먼저 줄어들어요.',
    controlled: '올해의 글자가 내 글자를 누르는 해라서, 상사의 지시와 일정 압박이 늘어나요.'
};

/* ══════════════════════════════════════════════════════════════
   7. 12운성 · 12신살 · 육친 해설 (해요체)
   ══════════════════════════════════════════════════════════════ */
const V_WUN = {
    '장생': '새로 시작하는 힘이 붙는 자리예요. 새 일은 첫 달에 작게라도 시작하세요. 미루면 그 새싹이 말라요.',
    '목욕': '몸을 씻고 단장하는 자리예요. 새 사람을 만나기 전에 옷·머리·프로필처럼 보이는 것부터 정리하세요.',
    '관대': '책임이 갑자기 커지는 자리예요. 맡기 전에 업무 범위를 문서로 확인하고, 처음 한 달은 확인 질문을 줄이지 마세요.',
    '건록': '내 힘으로 버는 구조가 굳는 자리예요. 남에게 맡긴 일은 중간 점검 날짜를 정해 두세요.',
    '제왕': '기운이 절정인 자리예요. 밀어붙이는 힘이 세니, 결정 전에 한 사람 검토를 거치면 관계가 덜 상해요.',
    '쇠': '속도를 낮춰야 하는 자리예요. 새 일은 하나만 남기고 나머지는 정리 목록에 올리세요.',
    '병': '몸과 마음이 같이 약해지는 자리예요. 일정을 20% 줄이고 잠을 먼저 채우세요.',
    '사': '결정이 멈추는 자리예요. 끝낼 일 목록을 만들고 이번 주에 하나씩 지우세요.',
    '묘': '끝난 일이 다시 돌아오는 자리예요. 해지·정산·취소 서류를 이번 달 안에 끝내세요.',
    '절': '흐름이 끊기는 자리예요. 이전 방식을 그대로 쓰면 막히니, 같은 일을 다른 순서로 한 번 해 보세요.',
    '태': '아직 드러나지 않는 자리예요. 계획을 밖에 말하지 말고 준비물과 일정부터 채우세요.',
    '양': '보호와 지원이 붙는 자리예요. 도움은 받되 결정과 서명은 직접 하세요.'
};
const V_SAL = {
    '겁살': '다툼과 경쟁이 따라붙는 자리예요. 말로 이기려 하지 말고 확인 질문을 한 번 더 하세요.',
    '재살': '뜻하지 않은 변화가 오는 자리예요. 안전과 건강을 먼저 챙기세요. 운전과 운동은 평소보다 천천히 하세요.',
    '천살': '예측할 수 없는 변수가 오는 자리예요. 기본만 지키면 큰 손실은 피해요. 약속 시간과 서류 마감을 앞당겨 두세요.',
    '지살': '땅과 자리가 얽힌 자리예요. 이사나 사무실 이동이 실제로 생기기 쉬워요. 옮길 곳과 날짜를 미리 정해 두세요.',
    '년살(도화)': '매력과 인기가 올라오는 자리예요. 관심이 몰리는 만큼 선을 그으세요. 사적인 만남은 낮 시간대로 잡으세요.',
    '월살': '감정이 출렁이는 자리예요. 부모나 연장자와 말이 오가기 쉬우니, 답하기 전에 한 번 숨을 고르세요.',
    '망신살': '체면이 상할 일이 생기기 쉬운 자리예요. 말과 행동을 한 박자 늦추세요. 특히 술자리에서 결정하지 마세요.',
    '장성살': '권위와 리더십이 붙는 자리예요. 단점을 다스리면 사람을 이끄는 힘이 돼요. 결정 전에 먼저 듣고 정하세요.',
    '반안살': '직장과 생활이 안정되는 길한 자리예요. 꾸준히 쌓은 것이 성취로 남아요. 지금 하던 일을 3년 단위로 계속 가져가세요.',
    '역마살': '멀리 움직이는 자리예요. 출장·이사·해외처럼 활동 반경이 넓어져요. 이동 일정이 생기면 건강 검진도 같이 잡으세요.',
    '육해살': '고민이 따라붙는 자리예요. 마음을 비우고 쉬어 가는 게 가장 좋은 처방이에요. 잠을 30분 앞당기세요.',
    '화개살': '예술과 학문, 통찰이 열리는 길한 자리예요. 혼자 깊이 파는 일에서 재능이 드러나요. 배운 것을 글로 한 편 남기세요.'
};
const V_YUK = {
    조상궁: '집안의 기반과 초년의 환경을 보는 자리예요',
    '부모·형제궁': '부모와 형제, 직장의 환경을 보는 자리예요',
    '본인·배우자궁': '내 중심과 배우자 자리를 함께 보는 자리예요',
    자녀궁: '자녀와 노후, 내가 남기는 것을 보는 자리예요'
};

/* ══════════════════════════════════════════════════════════════
   8. 작은 도우미
   ══════════════════════════════════════════════════════════════ */
function sipCounts(result) {
    try { return getSipseongCounts(result).counts || {}; } catch (e) { return {}; }
}
function groupCount(result, group) {
    const c = sipCounts(result);
    let n = 0;
    Object.keys(c).forEach(k => { if (SIPSEONG_GROUP[k] === group) n += (c[k] || 0); });
    return n;
}
function topSipOf(c) {
    return Object.keys(c).sort((a, b) => (c[b] || 0) - (c[a] || 0))[0] || '비견';
}
function ganOhLabel(oh) { return `${OHN[oh]}(${OHFULL[oh]})`; }
function vRelations(result, jiIdx) {
    const names = ['년지', '월지', '일지', '시지'];
    const seen = {}; const groups = [];
    result.pillars.forEach((q, i) => {
        if (i === 3 && result.hourKnown === false) return;
        const t = checkJiJiRelation(q.jiIdx, jiIdx) || checkHyeongPaHae(q.jiIdx, jiIdx) || checkBanhap(q.jiIdx, jiIdx);
        if (!t) return;
        const key = `${q.jiIdx}_${t}`;
        if (seen[key]) { seen[key].names.push(names[i]); return; }
        seen[key] = { type: t, names: [names[i]], ji: q.ji };
        groups.push(seen[key]);
    });
    return groups;
}
function vRelLine(groups, hangul, name, subject, seed) {
    // ★ v11.6(B4): 대운·세운 지지를 설명할 때는 '대운과/세운과 원국의 관계'로 주어를 분명히 한다.
    const isDw = String(subject).indexOf('대운') >= 0 || String(subject).indexOf('10년') >= 0;
    const relHead = isDw ? '이 10년의 글자가 사주 여덟 글자와 맺는 관계는' : '올해 들어오는 글자가 사주 여덟 글자와 맺는 관계는';
    if (!groups.length) return `${relHead} 합도 충도 없어요. ${subject} ${hangul}(${name})${J(hangul, '이')} 사주 어느 자리와도 합·충·형·파·해를 만들지 않아서, 이 시기는 새 변수 없이 사주 구조대로 흘러가니, 하던 일의 마감을 앞당겨 끝내는 데 쓰세요.`;
    const summary = groups.map(g => `${g.names.join('·')} ${g.ji.hangul}(${g.ji.name}) ${HC_TYPE_KOR[g.type]}`).join(', ');
    const detail = groups.map((g, i) => `${subject} ${hangul}(${name})${J(hangul, '이')} ${g.names.join('·')} ${g.ji.hangul}(${g.ji.name})${J(g.ji.hangul, '과')} ${HC_TYPE_KOR[g.type]}${J(HC_TYPE_KOR[g.type], '을')} 이뤄요. ${relText(g.type, (seed || 0) + i)}`).join(' ');
    return `${relHead} ${summary}${cop(summary)}. ${detail}`;
}
function vGrade(key) { return V_GRADE[key] || V_GRADE.pyeong; }
function vYearEvent(sip, grade) {
    const v = V_SIP[sip] || {};
    return (grade === 'hyung' ? (v.yearBad || v.year) : v.year) || '';
}

/* ══════════════════════════════════════════════════════════════
   9. 대운 문장
   ══════════════════════════════════════════════════════════════ */
function vDwStemText(result, dw) {
    const sip = dw.sipseong;
    const group = SIPSEONG_GROUP[sip] || '비겁';
    const head = `이 10년의 첫 글자 ${GANS[dw.ganIdx].hangul}(${GANS[dw.ganIdx].name})${J(GANS[dw.ganIdx].hangul, '은')} ${V_SIP_PLAIN[sip] || sip} 자리예요(${sip}). `;
    let body = V_GROUP_STEM[group] || '';
    if (group === '관성' && groupCount(result, '비겁') > 0) {
        const bip = groupCount(result, '비겁');
        body = `이 기운은 사주 글자 안의 비겁 ${bip}자를 눌러 주는 역할을 해요. 주변 경쟁이나 돈이 새는 흐름을 잠가 주고, 내 역할과 자리를 지키게 해 줘요.`;
    } else if (group === '재성' && groupCount(result, '비겁') > 0) {
        body = `버는 통로가 넓어지는 자리예요. 다만 사주 글자 안의 비겁 ${groupCount(result, '비겁')}자가 같은 돈을 나눠 가지려 하니, 명의와 지분을 먼저 정해 두는 게 좋아요.`;
    } else if (group === '식상' && groupCount(result, '재성') > 0) {
        body = `만들고 말하는 힘이 재성으로 이어지는 자리예요. 손으로 만든 결과물이 그대로 수입이 되는 흐름이라, 완성도를 높이는 데 시간을 쓰면 그 결과물이 수입으로 이어져요.`;
    } else if (group === '인성' && groupCount(result, '관성') > 0) {
        body = `맡은 자리를 문서와 자격으로 받쳐 주는 흐름이에요. 조직 안에서 평가가 굳어지고, 배운 것이 실제 자리로 바뀌어요.`;
    }
    return head + body;
}
function vDwText(result, dw) {
    const info = dwGradeInfo(result, dw);
    const g = vGrade(info.meta.key || info.grade);
    const relGroups = vRelations(result, dw.jiIdx);
    const yong = info.yong, gisin = info.gisin || [];
    const ganOh = GANS[dw.ganIdx].ohaeng, jiOh = JIJIS[dw.jiIdx].ohaeng;
    const yPos = []; const gPos = [];
    if (ganOh === yong) yPos.push('천간'); else if (gisin.includes(ganOh)) gPos.push('천간');
    if (jiOh === yong) yPos.push('지지'); else if (gisin.includes(jiOh)) gPos.push('지지');

    let bal = '';
    if (yPos.length && !gPos.length) bal = `도움이 되는 기운(용신)인 ${ohJ(yong, '이')} ${yPos.join('·')}에 들어와요.`;
    else if (gPos.length && !yPos.length) bal = `거스르는 기운(기신)인 ${gisin.map(o => `${OHN[o]}(${OHFULL[o]})`).join('·')}${J(OHFULL[gisin[gisin.length - 1]], '이')} ${gPos.join('·')}에 붙어요.`;
    else if (yPos.length && gPos.length) bal = `도움이 되는 기운(용신) ${ohJ(yong, '과')} 거스르는 기운(기신) ${gisin.map(o => `${OHN[o]}(${OHFULL[o]})`).join('·')}${J(OHFULL[gisin[gisin.length - 1]], '이')} 섞여 있어요.`;
    else bal = `도움이 되는 기운(용신)도 거스르는 기운(기신)도 뚜렷하게 붙지 않아서, 사주 글자의 구조를 그대로 따라가는 10년이에요.`;

    const branchSip = calcSipseong(result.dayGanIdx, JI_BONGI[dw.jiIdx]);
    const bongiLine = `이 10년의 두 번째 글자 ${JIJIS[dw.jiIdx].hangul}(${JIJIS[dw.jiIdx].name})${J(JIJIS[dw.jiIdx].hangul, '은')} ${V_SIP_PLAIN[branchSip] || branchSip} 자리예요(${branchSip}). ${(V_SIP[branchSip] || {}).branch || ''}`;
    const relLine = vRelLine(relGroups, JIJIS[dw.jiIdx].hangul, JIJIS[dw.jiIdx].name, '10년 흐름의 글자', dw.index * 3 + dw.jiIdx);
    const nowY = getMyeongriYear();
    const startsIn = dw.startYear - nowY;
    const remain = Math.max(0, dw.endYear - nowY);
    const ageFrom = dw.startAgeLabel !== undefined ? dw.startAgeLabel : dw.startAge;

    const tag = `${dw.ganjiKor} 10년(${ageFrom}~${dw.endAge}세, ${dw.startYear}~${dw.endYear}년)`;
    return `${tag}${J('년', '은')} ${g.tone}${cop(g.tone)}. `
        + vDwStemText(result, dw) + ' '
        + bongiLine + ' '
        + relLine + ' '
        + `${bal} 그래서 이 10년의 판정은 ${info.meta.label}${cop(info.meta.label)}. ${g.action} `
        + (startsIn > 0 ? `이 대운은 ${startsIn}년 뒤에 시작해요.`
            : remain ? `이 대운은 ${remain}년 남았어요.` : '이 대운은 올해로 끝나요.');
}

/* ══════════════════════════════════════════════════════════════
   10. 세운 문장
   ══════════════════════════════════════════════════════════════ */
function vYearNow(result, year, cdw) {
    const yearPillar = getIpchunYearPillar(year);
    const info = yearGradeInfo(result.pillars, result.dayGanIdx, year, yearPillar.ganIdx, yearPillar.jiIdx, result.hourKnown !== false, cdw);
    return { info, yearPillar };
}
function vYearTotal(result, year, sipseong, info, alternate) {
    const meta = info.meta;
    const key = meta.key || info.grade;
    const g = vGrade(key);
    const yp = getIpchunYearPillar(year);
    const yJi = JIJIS[yp.jiIdx];
    const event = vYearEvent(sipseong, info.grade);
    let out = `${year}년은 ${GANS[yp.ganIdx].hangul}${yJi.hangul}(${sipseong}) 세운이고, 판정은 ${meta.label}${cop(meta.label)}. ${event}`;
    const relGroups = vRelations(result, yp.jiIdx);
    if (relGroups.length) out += ' ' + vRelLine(relGroups, yJi.hangul, yJi.name, `${year}년 올해의 글자`, year);
    const dayOh = result.dayGan.ohaeng;
    const rel = getOhaengRelation(dayOh, GANS[yp.ganIdx].ohaeng);
    const positive = (rel === 'produce' || rel === 'nourish');
    if (info.grade === 'hyung' && positive) out += ' 올해의 글자가 내 글자를 밀어 주는 면은 있지만, 그 힘만으로 흐름이 바뀌지는 않아요.';
    else if (info.grade === 'pyeong' && positive) out += ' 올해의 글자가 내 글자를 밀어 주긴 하지만, 이 해는 평(平)이라 기회의 폭이 넓지 않아요.';
    else if (info.grade === 'ban' && positive) out += ' 올해의 글자가 내 글자를 밀어 주는 면이 있으니, 기회와 변수가 함께 오는 해로 보면 돼요.';
    else out += ` ${V_ELEMENT[rel] || ''}`;
    if (alternate) out += ' 같은 주제가 다시 돌아오는 해라서, 지난번에 미뤄 둔 정산과 서류를 먼저 확인해 보세요.';
    out += ` ${g.summary}`;
    return out;
}

/* ══════════════════════════════════════════════════════════════
   11. 성격 카드
   ══════════════════════════════════════════════════════════════ */
window.buildCharacterProfile = function (result) {
    const p = buildCoreNarrative(result);
    const P = result.pillars;
    const day = V_DAY[p.dayGan.name] || V_DAY['甲'];
    const month = V_MONTH[P[1].jiIdx] || V_MONTH[0];
    const surf = pickSurfaceSipseong(result);
    const inner = pickInnerSipseong(result);
    const topS = V_SIP[p.topSip] || V_SIP['비견'];
    const topN = p.topCount;
    const lack = V_OH[p.least] || V_OH.earth;
    const iljiSip = p.iljiSip;
    const iljiN = V_SIP[iljiSip] || V_SIP['비견'];
    const hourKnown = result.hourKnown !== false;
    const birth = `${result.solarDate.year}-${String(result.solarDate.month).padStart(2, '0')}-${String(result.solarDate.day).padStart(2, '0')}`;

    const surLine = surf === inner
        ? `겉으로 드러난 결도 ${surf}, 속에 깔린 결도 ${surf}${cop(surf)}. 겉과 속이 같은 방향이라 사람을 대하는 태도와 판단 기준이 한결같아요. 그래서 처음 보는 사람도 이 결을 금방 알아봐요.`
        : `겉으로 드러난 결은 ${surf}이고, 속에 깔린 결은 ${inner}${cop(inner)}. 겉으로는 ${surf}처럼 보이는데, 가까워지면 ${inner}의 결이 올라와요. 그 차이를 아는 사람만 진짜 속도를 알아요.`;

    const html = `<p><strong>① 일간의 기본 성향</strong><br>명식은 ${P.slice(0, hourKnown ? 4 : 3).map(q => q.gan.hangul + q.ji.hangul).join('·')}이고 ${birth} ${result.gender === 'female' ? '여명' : '남명'}이에요. 일간 ${p.dayGan.hangul}(${p.dayGan.name})${J(p.dayGan.hangul, '은')} ${day.mul}에 비유되는 사람이에요. ${day.core} 강점은 ${day.strength}이고, 보완할 습관은 ${day.habit}이에요.</p>`
        + `<p><strong>② 월지와 격국의 사회적 무기</strong><br>월지 ${P[1].ji.hangul}(${P[1].ji.name})${J(P[1].ji.hangul, '은')} ${month.env}${cop(month.env)}. ${month.social} 격국은 ${result.gyeokguk}으로 잡혀서 ${p.careerMode}에 가까워요. ${month.field} 계열의 일에서 실력이 값을 받아요.</p>`
        + `<p><strong>③ 일지의 내면과 배우자궁</strong><br>일지 본기 십성은 ${iljiSip}${cop(iljiSip)}. ${iljiN.core} ${day.relation}</p>`
        + `<p><strong>④ 최다 십성과 부족 오행</strong><br>가장 두꺼운 십성은 ${p.topSip} ${topN}자예요. ${topS.core} 강점은 ${topS.strength}이고, 보완할 습관은 ${topS.caution}이에요. 반대로 ${OHN[p.least]} 기운이 ${result.ohaengCount[p.least] || 0}자로 얇아서 ${lack.lack} ${lack.lackAct}</p>`
        + `<p><strong>겉과 속</strong><br>${surLine}</p>`;

    return {
        html,
        signature: `${p.topSip}|${p.topCount}|${p.iljiSip}|${p.least}`,
        fingerprint: `일간 ${p.dayGan.name} · ${p.yd.strengthText} ${p.yd.score}점 · 용신 ${p.yd.yongshin}`,
        ilju: `${P[2].gan.name}${P[2].ji.name}`,
        axis: { topSip: p.topSip, least: p.least, iljiSip: p.iljiSip, season: CHAR_SEASON[P[1].jiIdx], surface: surf, inner, patterns: detectPatterns(result) }
    };
};

/* ══════════════════════════════════════════════════════════════
   12. 십성 해설 카드
   ══════════════════════════════════════════════════════════════ */
window.buildSipseongReading = function (result, sipseong) {
    const info = getSipseongCounts(result);
    const n = info.counts[sipseong] || 0;
    if (n === 0) return null;
    const v = V_SIP[sipseong];
    if (!v) return null;
    const where = info.chars.filter(c => c.s === sipseong);
    let mainWhere = where[0].where, bestRank = 99;
    where.forEach(c => {
        const r = PRIMARY_POS_ORDER.indexOf(c.where);
        if (r >= 0 && r < bestRank) { bestRank = r; mainWhere = c.where; }
    });
    const strong = result.yongshinData.isStrong;
    const strengthLine = strong
        ? `신강한 원국이라 ${sipseong} 기운이 밖으로 힘껏 나와요.`
        : `신약한 원국이라 ${sipseong} 기운을 아껴서 방어적으로 써요.`;
    const countLine = n === 1
        ? '한 자뿐이라 인생의 한 국면에서만 또렷하게 드러나요.'
        : (n === 2 ? '두 자에 있어서 삶의 중심축으로 크게 작동해요.' : `${n}자로 겹쳐 있어서 다른 기운을 눌러 버리는 힘이 있어요.`);
    const items = [
        { label: '🧠 성격', text: `${strengthLine} ${v.core}` },
        { label: '👥 관계', text: `${mainWhere}${J(mainWhere, '에서')} 드러나는 결이에요. ${v.love}` },
        { label: '⚙️ 일 처리', text: `${countLine} ${v.work} 쪽 일에서 오래 가요.` },
        { label: '⚠️ 주의', text: `${v.caution}이 가장 큰 걸림돌이에요.` }
    ];
    return {
        sipseong, count: n, where: where.map(w => w.where), mainWhere, items,
        signature: `SP|${sipseong}|${strong ? 'S' : 'W'}|${mainWhere}|${n >= 3 ? '3' : n}`
    };
};

/* ══════════════════════════════════════════════════════════════
   13. 대운 카드 설명
   ══════════════════════════════════════════════════════════════ */
window.generateDaewoonDescV2 = function (dw, result) {
    return vDwText(result, dw);
};

/* ══════════════════════════════════════════════════════════════
   14. 세운 카드 (연도별 운세)
   ══════════════════════════════════════════════════════════════ */
window.generateYearFortune = function (sajuPillars, dayGanIdx, dayJiIdx, year, yearGanIdx, yearJiIdx, alternate, hourKnown = true, daewoon = null) {
    const sipseong = calcSipseong(dayGanIdx, yearGanIdx);
    const info = yearGradeInfo(sajuPillars, dayGanIdx, year, yearGanIdx, yearJiIdx, hourKnown, daewoon);
    const meta = info.meta;
    const key = meta.key || info.grade;
    const yearJi = JIJIS[yearJiIdx];
    const dom = V_YEAR_DOM[key] || V_YEAR_DOM.pyeong;
    const ctx = { pillars: sajuPillars, hourKnown, dayGan: GANS[dayGanIdx], dayGanIdx };

    const chungWith = []; const hapWith = [];
    sajuPillars.forEach((p, i) => {
        if (i === 3 && !hourKnown) return;
        const type = checkJiJiRelation(p.jiIdx, yearJiIdx);
        if (type === 'chung') chungWith.push(['년지', '월지', '일지', '시지'][i]);
        if (type === 'hap') hapWith.push(['년지', '월지', '일지', '시지'][i]);
    });

    const relGroups = vRelations(ctx, yearJiIdx);
    const relationTexts = relGroups.map((g, i) =>
        `${year}년 올해의 글자 ${JIJIS[yearJiIdx].hangul}(${JIJIS[yearJiIdx].name})${J(JIJIS[yearJiIdx].hangul, '은')} ${g.names.join('·')} ${g.ji.hangul}(${g.ji.name})${J(g.ji.hangul, '과')} ${HC_TYPE_KOR[g.type]}${J(HC_TYPE_KOR[g.type], '을')} 이뤄요. ${relText(g.type, year + i)}`
    );

    return {
        year, ganIdx: yearGanIdx, jiIdx: yearJiIdx, chungWith, hapWith,
        ganji: `${GANS[yearGanIdx].name}${yearJi.hangul}`,
        ganjiKor: `${GANS[yearGanIdx].hangul}${yearJi.hangul}`,
        sipseong,
        tone: info.grade === 'gil' ? 'gain' : (info.grade === 'hyung' ? 'loss' : 'mixed'),
        grade: info.grade,
        gradeLabel: meta.label,
        wunseong: calc12Wunseong(dayGanIdx, yearJiIdx),
        sinsal: calc12Sinsal(sajuPillars[0].jiIdx, yearJiIdx),
        naeum: naeumOf(yearGanIdx, yearJiIdx).ko,
        total: vYearTotal(ctx, year, sipseong, info, alternate),
        wealth: dom.wealth,
        love: dom.relationship,
        health: dom.health,
        career: dom.career,
        academic: dom.academic,
        money: dom.money,
        luck: dom.luck,
        advice: `${vYearEvent(sipseong, info.grade)} ${vGrade(key).action}`.trim(),
        elementNote: V_ELEMENT[getOhaengRelation(GANS[dayGanIdx].ohaeng, GANS[yearGanIdx].ohaeng)] || '',
        jiRelations: relationTexts
    };
};

/* ══════════════════════════════════════════════════════════════
   15. 월운 카드
   ══════════════════════════════════════════════════════════════ */
const V_MONTH_BRANCH = {
    '寅': '새 일을 시작하는 달이에요. 준비가 끝난 것만 착수하면 좋아요.',
    '卯': '관계와 협업이 늘어나는 달이에요. 말보다 문서로 남기면 편해요.',
    '辰': '정리와 창고의 달이에요. 재고·서류·미수금을 정리하기 좋아요.',
    '巳': '활동량과 지출이 같이 늘어나는 달이에요. 현금 흐름을 매주 확인해 보세요.',
    '午': '드러나는 달이에요. 계약·발표·영업에 유리하지만 과속은 화를 불러요.',
    '未': '마무리와 보수의 달이에요. 벌인 일은 매듭짓고 새 일은 미루는 게 좋아요.',
    '申': '이동과 거래의 달이에요. 출장·중개·이동이 늘어나요.',
    '酉': '결과가 확정되는 달이에요. 평가·정산·서명에 잘 맞아요.',
    '戌': '책임이 무거워지는 달이에요. 부탁과 보증을 정리하면 편해요.',
    '亥': '회수와 저축의 달이에요. 대금 회수와 자산 이동에 유리해요.',
    '子': '생각이 많아지는 달이에요. 큰 결정은 미루고 정보를 모으는 게 좋아요.',
    '丑': '기반을 다지는 달이에요. 고정비·거처·수입원을 점검해 보세요.'
};
(function wrapMonthly() {
    const orig = window.getMonthlyFortunes;
    if (typeof orig !== 'function') return;
    window.getMonthlyFortunes = function (result, year, options) {
        const list = orig(result, year, options);
        if (!Array.isArray(list)) return list;
        return list.map(m => {
            const jm = JIJIS[m.jiIdx] || {};
            const branch = jm.hangul || '';
            const v = V_SIP[m.sipseong] || {};
            const relList = (m.relations || []).map(r => `${r.where} ${HC_TYPE_KOR[r.type]}`).join('·');
            const relText = relList
                ? `이 달 지지 ${branch}(${jm.name || ''})${J(branch, '은')} ${relList}${J(relList, '으로')} 원국과 얽혀요.`
                : '';
            const text = `${m.month}월 ${m.ganjiKor}${J(m.ganjiKor, '은')} ${V_MONTH_BRANCH[jm.name] || ''} ${v.month || ''} ${relText}`.replace(/\s+/g, ' ').trim();
            return Object.assign({}, m, { text });
        });
    };
})();

/* ══════════════════════════════════════════════════════════════
   16. 12운성 · 12신살 · 육친 · 형충 해설 (상세 섹션에서 사용)
   ══════════════════════════════════════════════════════════════ */
const V_GYEOK = {
    '건록격(建禄格)': '내 이름으로 버는 힘이 센 격이에요(건록격). 누가 시켜서 하는 일보다 내가 기준을 잡는 일에서 실력이 나와요. 대신 남에게 맡기지 못해 혼자 다 떠안는 게 약점이에요.',
    '양인격(羊刃格)': '추진력이 칼날 같은 격이에요(양인격). 밀어붙이는 힘이 세서 기술과 전문성에 쓰면 권한이 되고, 감정에 쓰면 충돌이 돼요. 결정 전에 한 사람 검토를 거치세요.',
    '월겁격(月劫格)': '내 몫을 직접 챙기며 일의 규모를 키우는 격이에요(월겁격). 몫을 나누는 자리가 많으니, 지분과 비용을 처음에 정해 두면 오래 갈 수 있어요.',
    '식신격(食神格)': '만들고 먹이고 돌보는 격이에요(식신격). 손으로 결과물을 남길 때 값이 붙으니, 하나를 끝까지 완성하는 쪽으로 가세요.',
    '상관격(傷官格)': '말과 재주로 평가받는 격이에요(상관격). 실력을 밖으로 보여 줄 때 값이 붙어요. 대신 말이 앞서면 관계가 먼저 상하니, 발언을 문서로 남기세요.',
    '편재격(偏財格)': '큰돈과 큰 거래를 보는 눈이 있는 격이에요(편재격). 바깥 거래와 큰돈이 오가는 일이 잘 맞아요. 다만 들어온 돈을 붙잡아 두는 힘이 약해서, 수입의 절반은 들어온 그날 다른 계좌로 옮겨 두어야 돈이 모여요.',
    '정재격(正財格)': '숫자와 약속을 정확히 관리하는 격이에요(정재격). 크게 벌기보다 새지 않게 지키는 힘이 좋아요. 수입을 자산으로 바꾸는 계약을 먼저 체결하세요.',
    '칠살격(七殺格)': '압박을 견디고 책임을 맡는 격이에요(칠살격). 남들이 피하는 자리를 맡아 해내요. 대신 업무 범위를 문서로 정하지 않으면 개인 시간이 먼저 사라져요.',
    '정관격(正官格)': '직책과 절차가 몸에 밴 격이에요(정관격). 자격과 기록이 남는 자리에서 신뢰가 쌓이고, 그 신뢰가 자리와 이름이 돼요. 거절을 못 해 책임이 몰리면 먼저 지쳐요.',
    '편인격(偏印格)': '남이 안 보는 곳을 파고드는 격이에요(편인격). 혼자 깊게 파는 전문성으로 서요. 확정되지 않은 제안을 붙들고 있으면 시간만 사라지니, 하나를 고르세요.',
    '정인격(正印格)': '배움과 후원이 뒤에서 받쳐 주는 격이에요(정인격). 자격과 문서를 수입으로 연결할 때 값이 붙어요. 도움은 받되 결정과 서명은 직접 하세요.'
};
window.warmGyeokgukDesc = function (name) { return V_GYEOK[name] || ''; };
window.warmYongshinDesc = function (result) {
    const yd = result.yongshinData || {};
    const jong = yd.jonggyeok || null;
    const yong = OHN[yd.yongshinOhaeng] || '', hee = OHN[yd.heeshinOhaeng] || '';
    const gset = yd.gisinOhaeng || [];
    let out = jong
        ? `한 세력이 원국의 절반을 넘고 일간에 뿌리가 거의 없어서 ${jong.label}으로 봐요. 그래서 ${yong} 기운을 따라가는 쪽이 처방이고, ${hee} 기운이 그 흐름을 받쳐 줘요.`
        : yd.isStrong
            ? `일간의 힘이 충분해서 ${yong} 기운으로 힘을 빼 주는 쪽이 처방이에요. ${hee} 기운이 그 일을 거들어요.`
            : `일간의 힘이 조금 부족해서 ${yong} 기운으로 받쳐 주는 쪽이 처방이에요. ${hee} 기운이 버팀목이 돼요.`;
    const miss = (yd.missingOhaeng || []).map(o => OHN[o]);
    const missFill = (yd.missingOhaeng || []).filter(o => !gset.includes(o)).map(o => OHN[o]);
    if (miss.length) {
        out += missFill.length
            ? ` 다만 ${missFill.join('·')} 기운이 비어 있어서, 생활에서 채워 주면 훨씬 편해져요.`
            : ` 다만 ${miss.join('·')} 기운이 비어 있지만 이 구조에서는 기신 쪽이라, 억지로 채우기보다 필요한 만큼만 두면 좋아요.`;
    }
    return out;
};
window.warmWunseong = function (name) { return V_WUN[name] || ''; };
window.warmSinsal = function (name) { return V_SAL[name] || ''; };
window.warmYukchin = function (item) {
    if (!item) return '';
    const palace = V_YUK[item.yukchin] || '이 자리의 환경을 보는 자리예요';
    const sip = item.sipseong || '';
    const v = V_SIP[sip];
    return `${palace}. 여기에 ${sip} 기운이 올라와서 ${v ? v.love : '역할과 책임을 함께 보게 돼요.'}`;
};
window.warmHyeongchung = function (d) {
    if (!d) return '';
    const t = d.type;
    const head = `${d.a}와 ${d.b}${J(d.b, '이')} ${HC_TYPE_KOR[t]}${J(HC_TYPE_KOR[t], '을')} 이뤄요. `;
    const c = {
        hap: '서로 묶여서 쉽게 끊지 못하는 자리예요. 이 자리의 인연과 돈은 오래 남는 대신, 한번 엮이면 정리할 때 시간이 걸려요.',
        chung: '자리와 거처가 한 번 흔들리는 자리예요. 나쁘게만 보지 말고 옮길 곳을 미리 정해 두면 오히려 판이 넓어져요.',
        hyeong: '같은 문제가 반복되는 자리예요. 말과 서류에서 마찰이 생기니, 약속은 글로 남기고 서명 전에 한 번 더 읽어 보세요.',
        pa: '맺은 약속이 어긋나는 자리예요. 가까운 사이일수록 정산 시점을 미리 정해 두면 신뢰가 덜 깨져요.',
        hae: '뒤에서 조금씩 새는 자리예요. 보증과 공동 지출만 피해도 손실의 절반은 막을 수 있어요.',
        banhap: '절반만 모이는 자리예요. 조건이 맞으면 일이 커지고, 어긋나면 힘이 빠져요. 정산 시점을 문서로 남기세요.'
    };
    return head + (c[t] || '서로 얽히는 관계는 아니에요. 새 약속을 늘리지 말고 하던 일의 마감부터 지키세요.');
};

/* ══════════════════════════════════════════════════════════════
   17. 명리 심화 박스 (해요체)
   ══════════════════════════════════════════════════════════════ */
window.buildMyeongriDeepReading = function (result) {
    const hourKnown = result.hourKnown !== false;
    const active = result.pillars.slice(0, hourKnown ? 4 : 3);
    const names = ['년주', '월주', '일주', '시주'];
    const rows = [];
    const item = (title, body) => rows.push('<div class="sipseong-detail-item"><span class="sipseong-detail-label">' + title + '</span><span class="sipseong-detail-text">' + body + '</span></div>');

    item('원국 ' + (active.length * 2) + '자의 물상', active.map((p, i) => names[i] + ' ' + p.gan.hangul + p.ji.hangul + ' · ' + result.yukchinDetails[i].yukchin).join(' / '));
    active.forEach((p, i) => item(names[i] + ' 지장간', p.ji.hiddenGans.map(g => g + '(' + calcSipseong(result.dayGanIdx, GANS.findIndex(x => x.name === g)) + ')').join(' · ') + ' — 본기는 ' + p.ji.hiddenGans[p.ji.hiddenGans.length - 1] + '이에요.'));
    item('오행 생극제화', Object.entries(result.ohaengCount).map(([k, v]) => OHN[k] + ' ' + v + '자').join(' · ') + ' (표면 기준)이에요. ' + (result.yongshinData.isStrong ? `일간의 힘이 충분해서 ${OHN[result.yongshinData.yongshinOhaeng]} 기운으로 힘을 빼 주는 쪽이 처방이에요.` : `일간의 힘이 아직 부족해서 ${OHN[result.yongshinData.yongshinOhaeng]} 기운으로 받쳐 주는 쪽이 처방이에요.`));
    // ★ v11.6(B5): 같은 십성이 두 궁위에 겹치면 같은 문장을 그대로 반복하지 않는다.
    const palaceRole = ['집안·초년', '부모·직장', '배우자·내면', '자녀·노후'];
    const seenDeepSip = {};
    item('십성(十星) 심화', result.yukchinDetails.map(x => {
        const dup = seenDeepSip[x.sipseong];
        seenDeepSip[x.sipseong] = (seenDeepSip[x.sipseong] || 0) + 1;
        if (dup) return `${x.yukchin}(${names[x.pillar]}) — 같은 ${x.sipseong} 기운이 ${palaceRole[x.pillar]}에도 겹쳐 있어요. 한 자리에서 드러난 방식이 다른 자리에서도 비슷하게 반복돼요.`;
        return `${x.yukchin}(${names[x.pillar]}) — ${((V_SIP[x.sipseong] || {}).core || x.desc)}`;
    }).join(' / '));
    item('합·충·형·해·파', (result.hyeongchungDetails || []).map(x => x.a + '·' + x.b + ' ' + HC_TYPE_KOR[x.type]).join(' / ') || '원국 안에 특별한 관계는 없어요');
    item('12운성 · 신살', active.map((p, i) => names[i] + ' ' + result.wunseongs[i] + ' · ' + result.sinsals[i]).join(' / '));
    const dw = result.daewoon.daewoons.find(x => x.isCurrent);
    item('대운 — 10년의 앞 5년과 뒤 5년', dw ? (dw.ganjiKor + ' ' + dw.startYear + '~' + dw.endYear + '년이에요. 앞 5년의 천간 십성은 ' + dw.sipseong + ', 뒤 5년의 지지 본기 십성은 ' + calcSipseong(result.dayGanIdx, JI_BONGI[dw.jiIdx]) + '이에요.') : '지금은 적용되는 대운이 없어요.');
    item('세운 — 올해의 단기 변화', generateAllFortunes(result.pillars, result.dayGanIdx, result.dayPillar.jiIdx, result.birthYear, getMyeongriYear(), 3, result.hourKnown, result.daewoon.daewoons).map(f => f.year + '년 ' + f.ganjiKor + ' ' + f.sipseong).join(' / '));
    const jo = getJohu(result);
    const joLine = jo && jo.need
        ? `${OHN[jo.need]} 기운이 조후 처방이에요. ${jo.level === 'tutu' ? '천간에 그 기운이 드러나 있어서 숨통이 트이는 구조예요.' : jo.level === 'root' ? '지지에 뿌리가 내려 있어서 버티는 힘이 있어요.' : jo.level === 'hidden' ? '지장간에 숨어 있어서 필요할 때만 나와요.' : '원국에는 거의 없어서 생활 습관으로 채워야 해요.'}`
        : '계절이 한쪽으로 치우치지 않아서 몸의 온도를 따로 맞출 필요가 없어요. 대신 힘의 균형(억부)을 기준으로 방위와 색을 고르세요.';
    item('격국과 조후', result.gyeokguk + ' (월지 본기 기준)이고, ' + result.gyeokgukEvidence.map(e => e.gan + ' ' + e.role + ' ' + e.sipseong + (e.exposed ? ' 투간' : ' 미투간')).join(' / ') + '으로 잡혀요. ' + joLine);
    if (result.timeUncertainty) item('출생시간 미상', '절입일 출생이라 시간에 따라 년주나 월주가 바뀔 수 있어요. 지금 계산은 정오 기준 참고값이에요.');
    return '<div class="sipseong-detail-box"><div class="sipseong-detail-title">명리 심화 분석</div><div class="sipseong-detail-grid">' + rows.join('') + '</div></div>';
};

/* ══════════════════════════════════════════════════════════════
   17-b. 격국별 사회 역할 틀 — 격과 직업 문장이 서로 어긋나지 않게
   ══════════════════════════════════════════════════════════════ */
const V_GYEOK_CAREER = {
    '정관격(正官格)': { role: '회사나 기관에서 절차와 직책을 맡아 신뢰를 쌓는 일', tip: '직책이 붙는 자리일수록 기록과 절차가 방패가 돼요.' },
    '정인격(正印格)': { role: '배움과 자격을 바탕으로 조직·기관에서 문서와 사람을 잇는 일', tip: '자격과 문서가 있으면 조직 안에서 자리가 흔들리지 않아요.' },
    '정재격(正財格)': { role: '숫자와 계약이 정해진 자리에서 자산을 오래 관리하는 일', tip: '숫자가 확정된 일을 오래 맡을수록 유리해요.' },
    '칠살격(七殺格)': { role: '책임과 압박이 큰 자리를 맡아 권한을 쓰는 일', tip: '책임이 큰 자리일수록 업무 범위를 먼저 문서로 정해 두세요.' },
    '상관격(傷官格)': { role: '내 이름과 실력을 밖으로 보여 주는 일', tip: '실력이 밖으로 보이는 자리에서 값이 붙어요.' },
    '식신격(食神格)': { role: '손으로 결과물을 만들어 실력을 증명하는 일', tip: '결과물 하나를 끝까지 완성하는 쪽이 유리해요.' },
    '편재격(偏財格)': { role: '바깥 거래와 큰돈을 직접 다루며 수익을 내는 일', tip: '기회를 보는 눈을 살리되 회수 조건을 먼저 정하세요.' },
    '편인격(偏印格)': { role: '남이 잘 보지 않는 분야를 깊게 파는 일', tip: '하나를 깊게 팔수록 대체하기 어려운 자리가 돼요.' },
    '건록격(建禄格)': { role: '내가 기준을 세우고 직접 밀고 나가는 일', tip: '내가 기준을 잡을 수 있는 일에서 힘이 살아나요.' },
    '월겁격(月劫格)': { role: '내 몫과 지분을 직접 챙기는 일', tip: '몫과 지분을 처음에 정해 두면 오래 갈 수 있어요.' },
    '양인격(羊刃格)': { role: '위험을 감수하는 전문 영역에서 실력으로 서는 일', tip: '칼날 같은 추진력을 전문 기술에만 쓰면 권한이 돼요.' }
};
/* 일을 풀어내는 방식 — '어디서'가 아니라 '어떻게'만 말한다(격국 역할과 부딪히지 않게) */
const V_WORKSTYLE = {
    비겁: '내가 기준을 잡고 직접 밀고 나가는 방식',
    식상: '만들고 말해 결과물로 보여 주는 방식',
    재성: '숫자와 조건을 먼저 확인하고 손익으로 판단하는 방식',
    관성: '순서와 기록을 남겨 신뢰를 쌓는 방식',
    인성: '배우고 정리한 것을 문서로 남기는 방식'
};
/* 오래 인정받는 습관 — 가장 두꺼운 십성에 따라 달라진다 */
const V_HABIT = {
    비겁: '여럿이 함께하는 판에서는 몫과 역할을 처음에 정해 두는 습관이 오래 가요. 혼자 다 해내려는 순간 주변이 물러서고, 그 빈자리가 다음 평가에서 감점이 돼요.',
    식상: '만든 것과 말한 것을 함께 남기는 습관이 오래 가요. 설명이 앞서면 결과가 가려지고, 기록이 뒤따르면 같은 실력도 두 배로 인정받아요.',
    재성: '들어온 돈과 나간 돈을 같은 자리에서 확인하는 습관이 오래 가요. 숫자가 맞지 않는 달은 판단도 같이 흔들려요.',
    관성: '맡은 일의 범위를 글로 남기는 습관이 오래 가요. 말로만 떠안은 책임은 평가에서 사라지고, 기록으로 남긴 책임만 자리가 돼요.',
    인성: '배운 것을 꺼내 쓰는 시점을 정하는 습관이 오래 가요. 준비만 길어지면 기회는 다른 사람 손에 먼저 들어가요.'
};
/* 조심할 함정 — 습관이 아니라 '결정의 실수'로 짚는다 */
const V_TRAP = {
    비겁: '여럿이 나눠야 할 판에서 내 몫부터 챙기면, 한 번의 승리 뒤에 오래 쓸 사람이 줄어요.',
    식상: '옳은 말을 반복하는 순간 상대는 내용이 아니라 태도를 기억해요.',
    재성: '조건을 따지다 인연까지 계산에 넣으면, 남는 돈보다 남는 사람이 없어요.',
    관성: '거절을 미루고 떠안은 책임은 평가에서 가장 늦게 인정돼요.',
    인성: '결정을 미루는 동안 판은 다른 사람 손에 정리돼요.'
};
/* 일지 12운성 — 배우자 자리의 결 */
const V_ILJI_WUN = {
    '장생': '새로 시작하는 힘이 배우자 자리에 있어요. 관계도 처음의 마음으로 다시 세우는 편이니, 미뤄 둔 말이 있으면 먼저 꺼내세요.',
    '목욕': '씻고 갈아입는 자리라, 관계에서도 인상과 분위기를 자주 정리하게 돼요. 만나기 전에 보이는 것부터 손보세요.',
    '관대': '책임이 빨리 붙는 자리라, 가까운 사이에서도 맡는 역할이 먼저 커져요. 맡기 전에 역할을 말로 정하세요.',
    '건록': '내 힘으로 버는 자리라, 생활의 기반을 혼자 세우려는 마음이 강해요. 생활비 비율을 먼저 합의하세요.',
    '제왕': '기운이 절정인 자리라, 관계에서도 주도권이 세게 나와요. 결정을 말하기 전에 상대의 속도를 한 번 기다리세요.',
    '쇠': '한풀 꺾이는 자리라, 관계에서도 무리한 확장보다 정리를 먼저 하게 돼요. 정산할 일을 이번 달에 끝내세요.',
    '병': '몸과 마음이 같이 약해지는 자리라, 가까운 사람의 돌봄이 크게 작용해요. 아플 때를 대비해 서로 도울 일을 정해 두세요.',
    '사': '결정이 멈추는 자리라, 관계에서도 매듭을 미루기 쉬워요. 끝내야 할 대화를 이번 주에 잡으세요.',
    '묘': '끝난 일이 돌아오는 자리라, 지난 인연의 서류와 정산이 다시 올라와요. 미뤄 둔 정산을 먼저 끝내세요.',
    '절': '흐름이 끊기는 자리라, 관계의 방식을 한 번 새로 짜야 할 때가 와요. 같은 방식이 안 통하면 규칙을 다시 정하세요.',
    '태': '아직 드러나지 않는 자리라, 마음을 바로 밝히기보다 때를 보게 돼요. 다만 준비만 길어지면 기회가 지나가니 기한을 정하세요.',
    '양': '보호가 붙는 자리라, 가까운 사람에게 기대는 쪽이 편해요. 대신 결정은 직접 하세요.'
};
/* 지장간까지 포함한 십성 그룹 수 — '재성이 겉에 없다'를 단정하지 않기 위해 쓴다 */
function hiddenGroupCount(result, group) {
    let n = 0;
    const active = result.pillars.slice(0, result.hourKnown === false ? 3 : 4);
    active.forEach(p => {
        (p.ji.hiddenGans || []).forEach(g => {
            const gi = GANS.findIndex(x => x.name === g);
            if (gi < 0) return;
            if ((SIPSEONG_GROUP[calcSipseong(result.dayGanIdx, gi)] || '비겁') === group) n++;
        });
    });
    return n;
}

function dedupeSentences(html) {
    const seen = new Set();
    return String(html).replace(/<p>([\s\S]*?)<\/p>/g, (m, inner) => {
        const parts = inner.match(/[^.!?]+[.!?]+\s*|[^.!?]+$/g) || [inner];
        const kept = parts.filter(seg => {
            const k = seg.replace(/<[^>]+>/g, '').trim();
            if (k.length < 25) return true;
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
        });
        const out = kept.join('').replace(/\s{2,}/g, ' ').trim();
        return out ? `<p>${out}</p>` : '';
    });
}

/* 번호 목차 없이 주제 제목만 세운다 — 읽는 사람이 상담받는 느낌이 나도록 */
function vSection(title, paras) {
    const body = paras.filter(Boolean)
        .map(p => `<p>${String(p).replace(/\s{2,}/g, ' ').trim()}</p>`).join('');
    return `<section class="master-block"><h4>${title}</h4>${body}</section>`;
}

/* ══════════════════════════════════════════════════════════════
   15-a. 한눈에 보는 핵심 총평 · 올해 행동 지침 (v12.2)
   ─ 상담을 시작할 때 3줄로 결론을 먼저 주고, 끝에 할 것/멈출 것을 하나씩 남긴다.
   ══════════════════════════════════════════════════════════════ */
const V_DAY_GLANCE = {
    '甲': '한번 정한 방향을 끝까지 밀고 나가는 사람',
    '乙': '틈을 찾아 유연하게 파고드는 사람',
    '丙': '밝게 드러내 사람을 움직이는 사람',
    '丁': '좁은 곳을 정확히 비추며 파고드는 사람',
    '戊': '한번 자리를 잡으면 잘 버티는 사람',
    '己': '실속과 조건을 꼼꼼히 챙기는 사람',
    '庚': '옳고 그름을 빠르게 자르는 사람',
    '辛': '기준을 높게 세우고 끝까지 다듬는 사람',
    '壬': '큰 흐름을 읽고 사람을 잇는 사람',
    '癸': '조용히 관찰하다 때를 맞춰 움직이는 사람'
};
const V_SIP_PLAIN = {
    '비견': '내 몫과 이름', '겁재': '경쟁과 몫', '식신': '만들고 돌보는 힘', '상관': '말과 재주',
    '편재': '큰 거래와 변동수입', '정재': '고정수입과 계약', '편관': '책임과 압박', '정관': '직책과 절차',
    '편인': '혼자 파는 기술', '정인': '배움과 후원'
};
const V_MONEY_DIR = {
    비겁: '내 통장과 일의 통장을 따로 두는 것',
    식상: '기술 하나를 끝까지 완성해 수입으로 바꾸는 것',
    재성: '들어온 돈의 절반을 자동이체로 묶어 두는 것',
    관성: '자격과 직책을 문서로 확정해 월급과 계약을 굳혀 두는 것',
    인성: '배운 것을 자격증이나 계약서로 바꾸어 수입으로 연결하는 것'
};
const V_MONTH_ACT = {
    0: '중요한 이야기는 결론부터 꺼내고, 서운한 감정은 그날 안에 한 문장으로 말하세요.',
    1: '필요한 부탁은 "이번 주 안에"처럼 기한을 붙여 먼저 꺼내세요.',
    2: '주변의 준비 속도를 확인하려고 "언제까지 가능해?"를 한 번은 물으세요.',
    3: '결정을 미루는 대신 두 가지 중 하나를 그 자리에서 고르세요.',
    4: '새 제안은 한 번은 받아 보고, 판단은 사흘 뒤에 하세요.',
    5: '감정이 올라오면 답장을 하루 묵혔다가 보내세요.',
    6: '인정받지 못한 날은 실적을 숫자로 남겨 스스로 확인하세요.',
    7: '쌓인 감정은 한 달에 한 번, 짧게 나눠 말하세요.',
    8: '기준을 말할 때는 사람이 아니라 일을 가리켜 말하세요.',
    9: '완벽을 요구하기 전에 "지금으로 충분한가"를 한 번 물으세요.',
    10: '혼자 떠안은 책임은 목록으로 만들어 하나씩 넘기세요.',
    11: '일의 범위가 넓어질수록 돌아올 중심(집·가족·건강)을 먼저 정하세요.'
};
/* 올해 세운의 십성 → 할 것 1가지 / 멈출 것 1가지 */
const V_ACTION = {
    '비견': { do: '내 이름으로 남는 일 하나를 올해 안에 끝내고, 결과를 문서나 포트폴리오로 남기세요.', stop: '공동 비용을 나중에 정리하는 방식을 멈추세요. 모임·동업 비용은 시작 전에 몫을 정하세요.' },
    '겁재': { do: '들어온 돈의 절반을 다른 계좌로 옮겨 이 해의 현금을 지키세요.', stop: '지인 부탁과 보증은 "일주일 뒤에 답한다"로 미루고, 그 사이에 결정하지 마세요.' },
    '식신': { do: '만들던 결과물 하나를 이 해에 끝내 수입으로 바꾸세요.', stop: '마감을 "다음 주"로 미루는 습관을 멈추세요. 마감일을 하루 앞당겨 달력에 박으세요.' },
    '상관': { do: '발언과 계약 문구를 직접 확인하고, 말로 한 약속은 그날 문서로 남기세요.', stop: '회의·술자리에서 결론을 말하는 습관을 멈추세요. 결론은 다음 날 오전에 말하세요.' },
    '편재': { do: '새 거래는 숫자를 확인한 뒤 절반 규모로 시작하고, 회수 날짜를 계약서에 적으세요.', stop: '담보와 확장을 늘리는 결정을 멈추세요. 지출 상한을 먼저 정하세요.' },
    '정재': { do: '수입을 자산으로 바꾸는 계약 하나를 이 해에 체결하세요(적금 자동이체·임대 갱신 등).', stop: '새 할부와 새 고정지출을 만드는 것을 멈추세요. 기존 고정비 두 개를 먼저 줄이세요.' },
    '편관': { do: '업무 범위를 문서로 정하고, 검진 날짜를 이 해에 먼저 잡으세요.', stop: '말로 받은 지시를 그대로 실행하는 것을 멈추세요. 지시는 메일로 다시 받으세요.' },
    '정관': { do: '자격·승진·계약처럼 문서로 확정되는 일 하나를 이 해에 끝내세요.', stop: '거절하지 못해 책임을 떠안는 습관을 멈추세요. 새 업무는 범위와 기한을 확인한 뒤 받으세요.' },
    '편인': { do: '확정된 제안 하나만 골라 깊게 파서 결과물로 남기세요.', stop: '확정되지 않은 제안에 답장하거나 시간을 내는 것을 멈추세요. 답은 사흘 뒤에 하세요.' },
    '정인': { do: '배운 것을 자격증이나 계약서로 바꾸는 일 하나를 이 해에 끝내세요.', stop: '도움을 기다리며 결정을 미루는 습관을 멈추세요. 서명과 결정은 직접 하세요.' }
};

/* 지금 시기의 한 줄 결론 — 대운 판정 × 올해 판정 */
function glanceVerdict(dwKey, yKey) {
    if (dwKey === 'hyung' && yKey === 'hyung') return { line: '새로 벌이기보다 이미 가진 일과 돈을 지키는 때예요.', act: '새 계약·투자·보증을 멈추고, 현금과 건강부터 챙기세요.' };
    if (dwKey === 'hyung') return {
        line: yKey === 'gil' ? '10년 흐름은 지키는 쪽이지만, 올해는 새 기회가 눈에 보이는 때예요.' : '10년 흐름이 지키는 쪽이라, 올해도 일과 지출의 규모를 줄이는 게 맞는 때예요.',
        act: '확인이 끝난 일만 작은 규모로 받고, 돈을 회수할 조건은 문서로 남기세요.'
    };
    if (yKey === 'hyung') return { line: '올해는 변수가 커서 새로 벌이는 일보다 가진 일을 지키는 게 이득인 때예요.', act: '확장은 내년으로 미루고, 이미 맡은 일의 마감부터 지키세요.' };
    if (dwKey === 'gil' && yKey === 'gil') return { line: '10년 흐름과 올해가 같은 방향으로 좋게 풀리는 때예요.', act: '확인된 기회는 미루지 말고, 계약과 수입을 확정하세요.' };
    if (yKey === 'ban') return { line: '기회와 변수가 같이 오니 새 일은 절반만 넓히는 게 맞는 때예요.', act: '확장은 절반만 하고, 수익이 확인된 뒤에 다음 단계로 가세요.' };
    return { line: '새 일을 벌이기보다 내실과 자격, 현금을 확보하는 데 집중할 때예요.', act: '새 일은 벌이지 말고, 미뤄 둔 정산과 자격을 올해 안에 끝내세요.' };
}

function buildGlanceData(result, options) {
    const o = options || {};
    const nowYear = o.year || getMyeongriYear();
    const P = result.pillars;
    const hourKnown = result.hourKnown !== false;
    const day = V_DAY[result.dayGan.name] || V_DAY['甲'];
    const counts = sipCounts(result);
    const topSip = topSipOf(counts);
    const topGroup = SIPSEONG_GROUP[topSip] || '비겁';
    const topV = V_SIP[topSip] || V_SIP['비견'];
    const month = V_MONTH[P[1].jiIdx] || V_MONTH[0];
    const frame = V_GYEOK_CAREER[result.gyeokguk] || { role: '맡은 일을 결과로 증명하며 내 자리를 넓히는 일', tip: '' };
    const fields = [...new Set([((GYEOKGUK_DEEP[result.gyeokguk] || {}).field || ''), month.field, topV.work]
        .filter(Boolean).join('·').split('·').map(s => s.trim()).filter(Boolean))].slice(0, 4);
    const dwList = result.daewoon.daewoons;
    const cdw = currentDaewoonForYear(dwList, nowYear);
    const scan = generateAllFortunes(P, result.dayGanIdx, result.dayPillar.jiIdx, result.solarDate.year, nowYear, 2, hourKnown, dwList);
    const yf = scan[0] || null;
    let dwKey = 'pyeong';
    if (cdw) { try { dwKey = dwGradeInfo(result, cdw).meta.key || 'pyeong'; } catch (e) { dwKey = 'pyeong'; } }
    const yKey = yf ? yf.grade : 'pyeong';
    const v = glanceVerdict(dwKey, yKey);
    const l1 = `타고난 결은 ${day.mul}처럼 ${V_DAY_GLANCE[result.dayGan.name] || day.core.split('.')[0]}${cop(V_DAY_GLANCE[result.dayGan.name] || '사람')}. 그래서 ${day.strength}${J(day.strength, '이')} 가장 큰 무기예요.`;
    const l2 = `직업과 사업 방향은 ${frame.role}${cop(frame.role)}. 잘 맞는 분야는 ${fields.length ? fields.join('·') + cop(fields[fields.length - 1]) : '아직 뚜렷하지 않아요'}. 번 돈이 새지 않고 통장에 쌓이게 하려면 ${V_MONEY_DIR[topGroup] || V_MONEY_DIR.비겁}부터 해 두세요.`;
    const l3 = cdw
        ? `지금은 ${nowYear}년 ${yf ? yf.ganjiKor : ''} 해이고, ${cdw.ganjiKor} 10년 흐름(${cdw.startYear}~${cdw.endYear}년)에 들어 있어요. 그래서 ${v.line}`
        : `지금은 ${nowYear}년 ${yf ? yf.ganjiKor : ''} 해예요. 그래서 ${v.line}`;
    return {
        lines: [l1, l2, l3], action: v.act, cdw, yf, sip: (yf && yf.sipseong) || '비견',
        year: nowYear, topGroup, frame, fields, dwKey, yKey
    };
}

function renderGlance(g) {
    const row = (tagText, text) => `<div class="glance-row"><span class="glance-tag">${tagText}</span><p>${text}</p></div>`;
    return `<div class="master-glance">
            <p class="glance-title">한눈에 보는 핵심 총평</p>
            ${row('타고난 강점', g.lines[0])}
            ${row('일·돈 방향', g.lines[1])}
            ${row('지금 시기', g.lines[2])}
        </div>`;
}

function renderActionGuide(g) {
    const act = V_ACTION[g.sip] || V_ACTION['비견'];
    const when = `${g.year}년${g.yf ? ' ' + g.yf.ganjiKor : ''} 해${g.cdw ? ` · ${g.cdw.ganjiKor} 10년(${g.cdw.startYear}~${g.cdw.endYear}년)` : ''}`;
    return `<div class="master-action">
        <p class="action-title">올해 행동 지침 — 할 것 1가지 · 멈출 것 1가지</p>
        <p class="action-when">${when}</p>
        <div class="action-row action-do"><span class="action-tag">할 것</span><p>${act.do}</p></div>
        <div class="action-row action-stop"><span class="action-tag">멈출 것</span><p>${act.stop}</p></div>
    </div>`;
}

window.buildGlanceSummary = function (result, options) {
    const g = buildGlanceData(result, options);
    return { lines: g.lines, html: renderGlance(g), data: g };
};

window.buildMasterReading = function (result, options) {
    options = options || {};
    const P = result.pillars;
    const yd = result.yongshinData;
    const jong = yd.jonggyeok || null;
    const hourKnown = result.hourKnown !== false;
    const nowYear = options.year || getMyeongriYear();
    const birthYear = result.solarDate.year;
    const dwList = result.daewoon.daewoons;
    const cdw = currentDaewoonForYear(dwList, nowYear);
    if (!cdw) {
        const firstDw = dwList[0];
        const lastDw = dwList[dwList.length - 1];
        // ★ v11.6(A1): 첫 대운 전과 대운 흐름을 지난 뒤(100세 이후)를 구분한다.
        const leadNoDw = (nowYear < birthYear)
            ? '아직 태어나기 전 해라서 대운은 출생 이후부터 볼 수 있어요. 지금은 원국과 세운을 중심으로 보면 돼요.'
            : (lastDw && nowYear > lastDw.endYear)
                ? '주요 대운 흐름은 지나갔고, 지금은 원국과 올해 세운을 중심으로 보면 돼요.'
                : (firstDw && nowYear < firstDw.startYear)
                    ? '아직 첫 대운이 시작되기 전이라, 지금은 원국과 올해 세운을 중심으로 보면 돼요.'
                    : '지금은 적용되는 대운이 없어서, 원국과 올해 세운을 중심으로 보면 돼요.';
        return '<div class="master-reading"><p>' + leadNoDw + '</p>'
            + '<p>원국의 관계는 ' + ((result.hyeongchungDetails || []).map(d => d.a + '·' + d.b + ' ' + HC_TYPE_KOR[d.type]).join(' · ') || '특별한 합충이 없어요') + '.</p>'
            + window.buildCharacterProfile(result).html + '</div>';
    }
    const nextDw = dwList[cdw.index] || null;
    const scan = generateAllFortunes(P, result.dayGanIdx, result.dayPillar.jiIdx, birthYear, nowYear, 5, hourKnown, dwList);
    const thisYear = scan[0] || null;
    const nextYear = scan[1] || null;
    const scan10 = generateAllFortunes(P, result.dayGanIdx, result.dayPillar.jiIdx, birthYear, nowYear, 10, hourKnown, dwList);
    const cdwInfo = dwGradeInfo(result, cdw);
    const counts = sipCounts(result);
    const topSip = topSipOf(counts);
    const topN = counts[topSip] || 0;
    const topV = V_SIP[topSip] || V_SIP['비견'];
    const topGroup = SIPSEONG_GROUP[topSip] || '비겁';
    const surf = pickSurfaceSipseong(result);
    const inner = pickInnerSipseong(result);
    const day = V_DAY[result.dayGan.name] || V_DAY['甲'];
    const month = V_MONTH[P[1].jiIdx] || V_MONTH[0];
    const iljiSip = calcSipseong(result.dayGanIdx, JI_BONGI[P[2].jiIdx]);
    const iljiV = V_SIP[iljiSip] || V_SIP['비견'];
    const iljiGroup = SIPSEONG_GROUP[iljiSip] || '비겁';
    const branchSip = calcSipseong(result.dayGanIdx, JI_BONGI[P[1].jiIdx]);
    const branchGroup = SIPSEONG_GROUP[branchSip] || '비겁';
    const order = ['wood', 'fire', 'earth', 'metal', 'water'];
    const least = order.slice().sort((a, b) => (result.ohaengCount[a] || 0) - (result.ohaengCount[b] || 0))[0];
    const dom = yd.dominantOhaeng || order.slice().sort((a, b) => (result.ohaengCount[b] || 0) - (result.ohaengCount[a] || 0))[0];
    const domCnt = result.ohaengCount[dom] || 0;
    const leastCnt = result.ohaengCount[least] || 0;
    const domV = V_OH[dom] || V_OH.earth;
    const leastV = V_OH[least] || V_OH.earth;
    const yongOh = yd.yongshinOhaeng;
    const heeOh = yd.heeshinOhaeng;
    const gisinOh = getGisinOhaeng(result.dayGan, yd.isStrong, yd);
    const gb = OHAENG_GILBANG[yongOh] || OHAENG_GILBANG[least];
    /* ★ v12.1: 화면의 용신 입체(v12)와 같은 판단을 본문에서도 쓴다 — 조후가 먼저면 조후를 앞세운다. */
    let ys = null;
    const V12s = (typeof window !== 'undefined' && window.SajuV12) ? window.SajuV12 : null;
    if (V12s && typeof V12s.yongshin === 'function') { try { ys = V12s.yongshin(result); } catch (e) { ys = null; } }
    const johuFirst = !!(ys && ys.priority === '조후' && ys.johu && ys.johu.need);
    const primaryOh = johuFirst ? ys.johu.need : yongOh;
    const gbp = OHAENG_GILBANG[primaryOh] || gb;
    const totalChars = hourKnown ? 8 : 6;
    // ★ v11.6(B1/B2): 신약에서 최다 오행이 용신·희신이거나 2자 이하면 '넘치는 기운'으로 쓰지 않는다.
    const domIsSupport = !yd.isStrong && (dom === yongOh || dom === heeOh);
    const domExcess = domCnt >= 3 && !domIsSupport;
    const domBodyLine = domExcess
        ? `${OHN[dom]} ${domCnt}자가 두껍게 잡혀서, ${domV.excess} 몸에서는 ${domV.organ}${J(domV.organ, '이')} 먼저 신호를 보내요. ${domV.symptom} ${domV.care}`
        : domIsSupport
            ? `${OHN[dom]} ${domCnt}자는 이 사주를 받쳐 주는 기운이에요. 넘친다고 덜어낼 쪽이 아니라, 일과 생활에 붙여 둘수록 힘이 돼요. 몸에서는 ${domV.organ}${J(domV.organ, '이')} 먼저 반응하니, 무리한 날에는 그 신호를 살펴보세요.`
            : `${OHN[dom]} ${domCnt}자는 가장 두꺼운 축이지만 수로는 넉넉하지 않아요. 이 기운을 쓰는 일을 하나 정해 꾸준히 이어 가면 좋아요. 몸에서는 ${domV.organ}${J(domV.organ, '이')} 먼저 신호를 보내니, ${domV.care}`;
    const gender = result.gender === 'female' ? '여명' : '남명';
    const ganji = P.slice(0, hourKnown ? 4 : 3).map(q => q.gan.hangul + q.ji.hangul).join('·');
    // ★ v11.6(B6): 프로필 카드와 같은 달력연도 기준 세는나이로 통일한다.
    const calendarYear = new Date().getFullYear();
    const age = calendarYear - birthYear + 1;
    const gm = gongmangOf(result);
    const gmWhere = [];
    P.forEach((q, i) => {
        if (i === 3 && !hourKnown) return;
        if (gm.some(g => g.name === q.ji.name)) gmWhere.push(['년지', '월지', '일지', '시지'][i]);
    });
    const frame = V_GYEOK_CAREER[result.gyeokguk] || {
        role: '맡은 일을 결과로 증명하며 자기 자리를 넓히는 쪽', tip: '맡은 일의 범위를 글로 남기면 평가가 오래가요.'
    };

    /* ── 도입 ── */
    const lead = `태어난 ${hourKnown ? '여덟' : '여섯'} 글자는 ${ganji}이고, 그중 나를 나타내는 글자인 일간은 ${result.dayGan.hangul}(${result.dayGan.name})이에요. ${gender}이고 지금은 ${age}세(${calendarYear}년 기준)이에요. ${day.mul}에 비유되는 사주라, 타고난 결부터 지금 흐르는 대운까지 차례로 풀어 볼게요.`;

    /* ── 타고난 결 ── */
    const iljiWun = (result.wunseongs && result.wunseongs[2]) || '장생';
    const s1 = vSection('타고난 결 — 일간과 일주', [
        `잘 풀릴 때는 ${day.strength}${J(day.strength, '이')} 그대로 드러나요. 반대로 힘들 때는 ${day.habit}${J(day.habit, '이')} 발목을 잡아요.`,
        day.core,
        `내 배우자와 내면을 보는 자리(일주)는 ${P[2].gan.hangul}${P[2].ji.hangul}(${P[2].gan.name}${P[2].ji.name})이고, 여기 앉은 기운은 '${V_SIP_PLAIN[iljiSip] || iljiSip}'${cop(V_SIP_PLAIN[iljiSip] || iljiSip)}(${iljiSip}). ${iljiV.core} 기운의 단계(12운성)로는 '${iljiWun}' 자리예요. ${V_ILJI_WUN[iljiWun] || ''} ${day.relation}`,
        surf === inner
            ? `겉으로 드러난 결도 ${surf}, 속에 깔린 결도 ${surf}${cop(surf)}. 겉과 속이 같은 방향이라 판단 기준이 흔들리지 않고, 처음 본 사람도 이 결을 금방 알아봐요.`
            : `겉으로 드러난 결은 ${surf}이고, 속에 깔린 결은 ${inner}${cop(inner)}. 처음에는 ${surf}처럼 보이는데 가까워지면 ${inner}의 결이 올라와요. 그래서 오래 아는 사람과 처음 만난 사람이 다르게 기억해요.`,
        iljiSip === topSip
            ? `사주 글자에서 ${topSip} 기운이 ${topN}자로 가장 두꺼워요. 배우자 자리에서 본 결이 사주 글자 전체로 퍼져 있는 셈이라, ${topV.strength}${J(topV.strength, '이')} 기본값이 돼요. 반대로 ${topV.caution}${J(topV.caution, '이')} 반복되면 그 장점이 먼저 무뎌져요.`
            : `사주 글자에서 ${topSip} 기운이 ${topN}자로 가장 두꺼워요. ${topV.core} 그래서 실제 강점은 ${topV.strength}${J(topV.strength, '으로')} 드러나고, ${topV.caution}${J(topV.caution, '이')} 반복될 때 힘이 빠져요.`
    ]);

    /* ── 사회에서 쓰이는 힘 (격국 + 구조·제화) ── */
    const fieldTxt = [...new Set([((GYEOKGUK_DEEP[result.gyeokguk] || {}).field || ''), month.field]
        .filter(Boolean).join('·').split('·').map(s => s.trim()).filter(Boolean))].join('·');
    const mergedField = [...new Set((topV.work + '·' + fieldTxt).split('·').map(x => x.trim()).filter(Boolean))].slice(0, 6).join('·');
    const structParas = [];
    const V12 = (typeof window !== 'undefined' && window.SajuV12) ? window.SajuV12 : null;
    if (V12 && typeof V12.structures === 'function') {
        try {
            const sc = V12.structures(result);
            if (sc && sc.seongpae) structParas.push(`이 힘이 살아 있는지(격의 성패)를 보면 ${sc.seongpae.state}${cop(sc.seongpae.state)}. ${sc.seongpae.text}`);
            const extra = ((sc && sc.list) || []).filter(x => x.key !== 'jonggyeok')[0];
            if (extra) structParas.push(`${extra.name}${J(extra.name, '이')} ${extra.state === '주의' ? '걸려 있어요' : '살아 있어요'}. ${extra.text}`);
        } catch (e) { /* 구조 판정 실패는 통변을 막지 않는다 */ }
    }
    const tie = topGroup === branchGroup
        ? `태어난 달에 깔린 기본 기운도 ${branchSip}${cop(branchSip)}(월지 본기). 이 습관은 겉이 아니라 생활 깊은 곳에서 나와요`
        : `태어난 달에 깔린 기본 기운은 ${branchSip}${cop(branchSip)}(월지 본기). 그런데 가장 두꺼운 결은 ${topGroup}이라, 일할 때와 쉴 때의 태도가 다르게 보여요`;
    const s2 = vSection('사회에서 쓰이는 힘 — 격국과 제화', [
        `태어난 달의 기운은 ${month.env}${cop(month.env)}(월지 ${P[1].ji.hangul}). 태어난 계절이 사회에서 요구하는 역할을 정해요. ${month.social}`,
        `사회에서 쓰이는 힘의 틀(격국)은 ${result.gyeokguk}이에요. 이 틀에는 ${frame.role}이 잘 맞아요. ${mergedField} 계열에서 실력이 값을 받아요.`,
        ...(structParas.length ? [structParas[0]] : []),
        `일을 풀어내는 방식은 ${V_WORKSTYLE[topGroup] || V_WORKSTYLE.비겁}이에요. ${month.caution} 그래서 ${V_MONTH_ACT[P[1].jiIdx] || V_MONTH_ACT[0]} 이 하나만 바뀌어도 같은 실수가 반복되지 않아요.`,
        `${V_HABIT[topGroup] || V_HABIT.비겁} ${tie}.`,
        ...(structParas.length > 1 ? [structParas[1]] : [])
    ]);

    /* ── 지금 흐름 ── */
    const dwLine = vDwText(result, cdw);
    const nextLine = nextDw
        ? `다음 10년은 ${nextDw.ganjiKor}(${nextDw.startAge}~${nextDw.endAge}세, ${nextDw.startYear}~${nextDw.endYear}년)이에요. ${((V_SIP[nextDw.sipseong] || {}).dw) || ''}`
        : '다음 대운은 계산 범위 밖이라, 남은 기운을 정리하는 쪽이 좋아요.';
    const thisLine = thisYear
        ? `올해 ${thisYear.year}년은 ${thisYear.ganjiKor} 해이고, ${V_SIP_PLAIN[thisYear.sipseong] || thisYear.sipseong} 기운이 들어와요(${thisYear.sipseong}). 판정은 ${thisYear.gradeLabel}${cop(thisYear.gradeLabel)}. ${vYearEvent(thisYear.sipseong, thisYear.grade)} ${(thisYear.jiRelations || []).join(' ')}`
        : '';
    const nextLineY = nextYear
        ? `내년 ${nextYear.year}년은 ${nextYear.ganjiKor} 해이고, ${V_SIP_PLAIN[nextYear.sipseong] || nextYear.sipseong} 기운이 들어와요(${nextYear.sipseong}). 판정은 ${nextYear.gradeLabel}${cop(nextYear.gradeLabel)}. ${vYearEvent(nextYear.sipseong, nextYear.grade)}`
        : '';
    const gmLine = gmWhere.length
        ? `비어 있는 자리인 공망은 ${gm.map(g => g.hangul).join('·')}이고, ${gmWhere.join('·')}가 비어 있어요. 그 자리의 인연과 재산은 문서와 현금으로 바꿔 두면 오래 남아요.`
        : `비어 있는 자리인 공망은 ${gm.map(g => g.hangul).join('·')}${cop(gm.map(g => g.hangul).join('·'))}. 다만 사주 자리에는 걸리지 않아서, 비어 있는 자리가 없다는 뜻이에요. 그래서 계약과 서류가 막힘없이 진행돼요. 다만 확인 절차는 그대로 밟으세요.`;
    const s3 = vSection('지금 흐르는 대운과 세운', [
        dwLine,
        nextLine,
        thisLine,
        nextLineY,
        gmLine
    ]);

    /* ── 오행과 몸 ── */
    const yongLine = jong
        ? `이 구조의 처방은 ${ohJ(yongOh, '을')} 더 키우는 쪽이에요. ${jong.group} 세력을 그대로 따라가는 구조라, ${OHFULL[yongOh]}${J(OHFULL[yongOh], '을')} 억지로 덜어내기보다 그 방향으로 일을 키울 때 편해요. 생활로 옮기면 방위는 ${gb.dir}, 색은 ${gb.color}, 숫자는 ${gb.num}, 계절은 ${gb.season}${cop(gb.season)}. ${(V_OH[yongOh] || {}).fill || ''}`
        : johuFirst
            ? `처방은 두 겹이에요. 힘의 균형(억부)으로는 ${ohN(yongOh)}이고, 계절의 한난을 고르는 조후로는 ${ohJ(primaryOh, '이')} 앞서요. 두 처방을 같이 보면 몸과 생활은 ${ohJ(primaryOh, '으로')} 먼저 덥히고, 일과 돈의 방향은 ${ohJ(yongOh, '으로')} 잡으면 좋아요. 생활로 옮기면 방위는 ${gbp.dir}, 색은 ${gbp.color}, 숫자는 ${gbp.num}, 계절은 ${gbp.season}${cop(gbp.season)}. ${(V_OH[primaryOh] || {}).fill || ''}`
            : `이 사주를 편하게 해 주는 기운(용신)인 ${ohJ(yongOh, '은')} 일과 생활을 가볍게 만들어 줘요. 생활로 옮기면 방위는 ${gb.dir}, 색은 ${gb.color}, 숫자는 ${gb.num}, 계절은 ${gb.season}${cop(gb.season)}. ${(V_OH[yongOh] || {}).fill || ''}`;
    const gisinLine = jong
        ? `반대로 기신인 ${gisinOh.map(o => `${OHN[o]}(${OHFULL[o]})`).join('·')}${J(OHFULL[gisinOh[gisinOh.length - 1]], '이')} 세력을 거스르는 쪽이라, 이 기운이 강해지는 시기에는 흐름을 끊는 결정을 미루는 게 좋아요.`
        : `이 사주를 거스르는 기운(기신)인 ${gisinOh.map(o => `${OHN[o]}(${OHFULL[o]})`).join('·')}${J(OHFULL[gisinOh[gisinOh.length - 1]], '이')} 강해지는 시기에는 그 기운이 상징하는 확장·투기·과음을 먼저 줄이면 몸이 편해져요.`;
    const leastIsGisin = gisinOh.includes(least);
    const leastLine = leastIsGisin
        ? `반대로 ${OHN[least]}${J(OHN[least], '은')} ${leastCnt}자로 얇아요. ${leastV.lack} 다만 이 기운은 이 사주의 기신 쪽이라 억지로 채우기보다 필요한 만큼만 두고, 몸에서는 ${leastV.organ}${J(leastV.organ, '이')} 먼저 지치는지 살펴보세요.`
        : `반대로 ${OHN[least]}${J(OHN[least], '은')} ${leastCnt}자로 얇아요. ${leastV.lack} ${leastV.lackAct} 몸에서는 ${leastV.organ}${J(leastV.organ, '이')} 먼저 지치기 쉬우니, ${leastV.food}${J(leastV.food, '을')} 챙기면 도움이 돼요.`;
    const s4 = vSection('오행과 몸 — 균형 잡는 생활', [
        `오행 분포를 세어 보면 ${order.map(o => `${OHN[o]} ${result.ohaengCount[o] || 0}`).join(', ')}이고 총 ${totalChars}자예요. 가장 두꺼운 기운은 ${OHN[dom]} ${domCnt}자, 가장 얇은 기운은 ${OHN[least]} ${leastCnt}자로 잡혀요.`,
        domBodyLine,
        leastLine,
        yongLine,
        gisinLine
    ]);

    /* ── 재물·관계·일·건강 ── */
    const jae = (counts['정재'] || 0) + (counts['편재'] || 0);
    const jaeHidden = hiddenGroupCount(result, '재성');
    const up = scan10.filter(f => f.grade === 'gil' && (f.sipseong === '정재' || f.sipseong === '편재')).map(f => `${f.year}년`).slice(0, 2);
    const loss = scan10.filter(f => f.grade === 'hyung' && (f.sipseong === '겁재' || f.sipseong === '편관' || f.sipseong === '상관')).map(f => `${f.year}년`).slice(0, 2);
    const mixed = scan10.filter(f => f.grade === 'ban').map(f => `${f.year}년`).slice(0, 2);
    const jaeBase = jae > 0
        ? `재물 — 재성은 원국에 ${jae}자예요. 수입이 들어오는 통로는 열려 있어요. ${topGroup === '재성' ? topV.strength + '이 돈을 만드는 힘이에요.' : '버는 힘보다 지키는 관리가 더 중요하니, 수입이 생길 때마다 자동이체로 먼저 묶으세요.'}`
        : jaeHidden > 0
            ? `재물 — 돈을 버는 기운(재성)은 겉에 없고 여덟 글자 속(지장간)에 ${jaeHidden}자 깔려 있어요. 큰돈이 한 번에 들어오기보다 기술과 거래로 조금씩 쌓이는 구조라, 숨은 재성을 꺼내 쓰는 일을 하나 정하면 좋아요.`
            : '재물 — 돈을 버는 기운(재성)이 겉에도 속(지장간)에도 없어요. 돈이 통장에 머무는 힘이 약한 편이라, 수입이 생길 때마다 자산으로 바꾸는 장치를 먼저 두는 게 좋아요.';
    const wealthLine = `${jaeBase} ${up.length
        ? `재성이 세운에서 힘을 받아 돈이 실제로 남기 좋은 해는 ${up.join('·')}${cop(up[up.length - 1])}.`
        : `재성 세운이 길(吉)로 잡히는 해가 앞으로 10년에 드물어요. ${topGroup === '재성' ? '버는 통로는 넓은데 들어온 돈이 그대로 남지 않는 구조라, 비율을 정해 자동으로 묶어 두는 장치가 답이에요.' : topGroup === '비겁' ? '같은 돈을 나눠 쓸 자리가 많은 사주라, 명의와 지출 상한을 먼저 정해 두는 게 답이에요.' : topGroup === '관성' ? '버는 힘보다 지키는 절차가 중요한 사주라, 고정지출을 먼저 줄이는 쪽이 답이에요.' : topGroup === '인성' ? '생각이 길어지면 돈도 늦게 움직이는 사주라, 결정 기한을 정해 두는 게 답이에요.' : '쓰는 힘이 큰 사주라, 들어온 날 절반을 다른 계좌로 옮기는 게 답이에요.'}`} ${loss.length ? (jae === 0 ? `지출이 새기 쉬운 해는 ${loss.join('·')}${cop(loss[loss.length - 1])}.` : `목돈이 깨지기 쉬운 해는 ${loss.join('·')}${cop(loss[loss.length - 1])}.`) : ''} ${jae > 0 && mixed.length ? `들어오고 동시에 새기 쉬운 해는 ${mixed.join('·')}${cop(mixed[mixed.length - 1])}.` : ''}`;
    const dwTag = `${cdw.ganjiKor} 대운 ${cdwInfo.meta.label}`;
    const loveLine = `관계 — 배우자 자리(일지)에 ${V_SIP_PLAIN[iljiSip] || iljiSip} 기운이 앉아 있어요(${iljiSip}). ${iljiV.love} 지금 ${dwTag}에서는 ${V_DOM[cdwInfo.meta.key || cdwInfo.grade].relationship}`;
    const careerLine = `일 — ${mergedField} 계열이 중심이고, ${frame.tip} 지금 ${dwTag}에서는 ${V_DOM[cdwInfo.meta.key || cdwInfo.grade].career}`;
    const healthLine = `건강 — ${domV.organ}${J(domV.organ, '이')} 먼저 상하기 쉬워요. 지금 ${dwTag}에서는 ${V_DOM[cdwInfo.meta.key || cdwInfo.grade].health} 그리고 ${leastV.organ}${J(leastV.organ, '도')} 함께 살펴보면 좋아요.`;
    const s5 = vSection('재물·관계·일·건강', [wealthLine, loveLine, careerLine, healthLine]);

    /* ── 오래 가는 태도 ── */
    const s6 = vSection('오래 가는 태도 — 조심할 함정', [
        `${V_TRAP[topGroup] || V_TRAP.비겁} ${iljiGroup === topGroup ? '배우자 자리에도 같은 결이 앉아 있어서 가까운 사람에게 이 실수가 먼저 나와요' : iljiGroup === branchGroup ? `월지와 배우자 자리가 모두 ${iljiGroup} 결이라 이 실수가 관계에서 되풀이돼요` : '특히 가까운 사이에서 이 실수가 나오면 회복에 시간이 걸려요'}. ${iljiV.caution}${J(iljiV.caution, '이')} 여기에 겹치면 더 크게 드러나요.`,
        domExcess
            ? `넘치는 ${OHN[dom]}${J(OHN[dom], '은')} 기술·창작·운동처럼 밖으로 배출하는 일에 쓰는 게 좋아요. ${leastIsGisin ? `부족한 ${OHN[least]}${J(OHN[least], '은')} 기신 쪽이라 억지로 채우기보다 필요한 만큼만 두세요.` : `부족한 ${OHN[least]}${J(OHN[least], '은')} 매일의 작은 습관으로 채워 보세요. 채우는 일은 생활 동선을 조금 바꾸는 것부터 시작하면 오래가요.`}`
            : domIsSupport
                ? `이 사주를 받쳐 주는 ${OHN[dom]}${J(OHN[dom], '은')} 억지로 빼내기보다 일과 생활에 붙여 두는 쪽이 맞아요. ${leastIsGisin ? `부족한 ${OHN[least]}${J(OHN[least], '은')} 기신 쪽이라 많이 들이지 말고 필요한 만큼만 두세요.` : `부족한 ${OHN[least]}${J(OHN[least], '은')} 매일의 작은 습관으로 채우면 균형이 잡혀요.`}`
                : `${OHN[dom]}${J(OHN[dom], '은')} 많지 않지만 이 사주의 중심축이에요. 그 기운을 쓰는 일을 하나 정해 꾸준히 이어 가고, 부족한 ${OHN[least]}${J(OHN[least], '은')} ${leastIsGisin ? '기신 쪽이라 필요한 만큼만 채워 보세요.' : '매일의 작은 습관으로 채워 보세요.'}`,
        `결정은 ${gbp.season}에 중요한 일을 몰아서 하고, 기신 ${gisinOh.map(o => OHN[o]).join('·')}${J(OHN[gisinOh[gisinOh.length - 1]], '이')} 강한 계절에는 새 계약과 투자를 받지 않는 게 좋아요. 이 규칙 하나만 지켜도 손실의 절반은 막을 수 있어요.`,
        `${yd.isStrong ? '내 힘(일간)이 넉넉해서 밀어붙이는 힘은 이미 갖춰져 있고' : '내 힘(일간)이 아직 얇아서 한 번에 크게 벌이기보다 하나씩 쌓는 쪽이 맞고'}, ${cdwInfo.meta.key === 'hyung' ? '지금은 벌이기보다 지키는 순서로 움직이면 손실이 줄고' : cdwInfo.meta.key === 'gil' ? '지금은 확인된 기회를 미루지 않는 편이 이득이고' : '지금은 새 일보다 가진 일의 완성도를 높이는 쪽이 편하고'}, ${P[1].ji.hangul}(${P[1].ji.name}) 월에 깔린 ${month.field.split('·')[0]} 감각을 오래 쓰는 사람이 결국 남는 게 많아요.`
    ]);

    const copyBtn = '<button type="button" class="copy-prompt-btn" id="copyPromptBtn">📋 챗GPT용 프롬프트+데이터 복사</button>';
    const glance = (typeof window.buildGlanceSummary === 'function')
        ? window.buildGlanceSummary(result, { year: nowYear })
        : { html: '', data: null };
    const actionGuide = glance.data ? renderActionGuide(glance.data) : '';

    return `<div class="master-reading">
        ${glance.html}
        <p class="master-reading-lead">${lead}</p>
        ${dedupeSentences(s1 + s2 + s3 + s4 + s5 + s6)}
        ${actionGuide}
        ${copyBtn}
        <p class="master-reading-foot">※ 위 통변은 원국·대운·세운의 계산값과 전통 오행 장부론을 근거로 쓴 글이에요. 사람의 선택과 환경이 언제나 운보다 먼저예요.</p>
    </div>`;
};

window.SAJU_VOICE_VERSION = 'v12.5';
})();
