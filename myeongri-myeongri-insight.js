// 명리 심화 분석 — v12.7: 명리 용어는 괄호에 두고, 일상어 설명을 앞세운다.
window.buildMyeongriDeepReading = function(result) {
 const active = result.pillars.slice(0, result.hourKnown === false ? 3 : 4);
 const names = ['년주', '월주', '일주', '시주'];
 const palaceRole = ['집안·초년', '부모·직장', '배우자·내면', '자녀·노후'];
 const rows = [];
 const item = (title, body) => rows.push('<div class="sipseong-detail-item"><span class="sipseong-detail-label">' + title + '</span><span class="sipseong-detail-text">' + body + '</span></div>');

 /* 12운성 · 12신살의 짧은 일상어 */
 const WUN_SHORT = {
  '장생': '새로 시작하는 단계', '목욕': '단장하고 정리하는 단계', '관대': '갖춰 입고 나서는 단계',
  '건록': '내 몫의 땅을 받은 단계', '제왕': '기운이 절정인 단계', '쇠': '기운이 줄어드는 단계',
  '병': '기운이 시드는 단계', '사': '기운이 멈춘 단계', '묘': '기운을 창고에 넣는 단계',
  '절': '끊겼다가 다시 이어지는 단계', '태': '새싹이 배어 있는 단계', '양': '낳을 준비를 마친 단계'
 };
 const SAL_SHORT = {
  '겁살': '다툼이 따르는 살', '재살': '뜻밖의 변수가 오는 살', '천살': '예측 못 할 변수가 오는 살',
  '지살': '사는 곳이 옮겨지는 살', '년살(도화)': '매력이 드러나는 살', '월살': '감정이 출렁이는 살',
  '망신살': '체면이 상하기 쉬운 살', '장성살': '권위와 리더십이 서는 살', '반안살': '안정을 주는 살',
  '역마살': '이동이 잦은 살', '육해살': '고민이 따르는 살', '화개살': '예술과 학문에 트이는 살'
 };
 const sipOf = g => sipType(calcSipseong(result.dayGanIdx, GANS.findIndex(x => x.name === g)));

 item('타고난 원국 ' + (active.length * 2) + '자의 모습', active.map((p, i) => names[i] + ' ' + p.gan.name + p.ji.name + ' · ' + result.yukchinDetails[i].yukchin).join(' / '));

 active.forEach((p, i) => item(names[i] + ' 속에 숨은 글자(지장간)', p.ji.hiddenGans.map(g => g + ' ' + sipOf(g)).join(' · ') + ' — 이 중 가장 중심이 되는 글자(본기)는 ' + p.ji.hiddenGans.at(-1) + '이에요.'));

 item('오행 생극제화', Object.entries(result.ohaengCount).map(([k, v]) => OHAENG_KOR[k] + ' ' + v + '자').join(' · ') + ' (겉으로 드러난 글자 기준). ' + result.yongshinData.desc);

 const seenDeepSip = {};
 item('성향 열 가지(십성) 심화', result.yukchinDetails.map(x => {
  const dup = seenDeepSip[x.sipseong];
  seenDeepSip[x.sipseong] = (seenDeepSip[x.sipseong] || 0) + 1;
  const where = palaceRole[x.pillar] + ' 자리';
  if (dup) return x.yukchin + '(' + names[x.pillar] + ') — 같은 ' + sipType(x.sipseong) + ' 결이 ' + where + '에도 겹쳐 있어요. 한 자리에서 드러난 방식이 다른 자리에서도 비슷하게 반복돼요.';
  return x.yukchin + ' — ' + where + '의 성향은 ' + sipPlain(x.sipseong, x.pillar) + '이에요.';
 }).join(' / '));

 item('합·충·형·해·파', result.hyeongchungDetails.map(x => x.a + '·' + x.b + ' ' + relPlain(x.type)).join(' / ') || '서로 부딪히거나 묶이는 관계는 없어요');

 item('12운성 · 신살', active.map((p, i) => names[i] + ' ' + result.wunseongs[i] + '(' + (WUN_SHORT[result.wunseongs[i]] || '기운의 단계') + ') · ' + result.sinsals[i] + '(' + (SAL_SHORT[result.sinsals[i]] || '기질이 드러나는 살') + ')').join(' / '));

 const dw = result.daewoon.daewoons.find(x => x.isCurrent);
 item('대운 — 10년의 앞 5년과 뒤 5년', dw
  ? dw.ganjiKor + ' ' + dw.startYear + '~' + dw.endYear + '년. 앞 5년은 ' + sipType(dw.sipseong) + ' 기운, 뒤 5년은 ' + sipType(calcSipseong(result.dayGanIdx, JI_BONGI[dw.jiIdx])) + ' 기운이에요. ' + dw.desc
  : '지금 적용되는 10년 흐름(대운)은 없어요');

 item('세운 — 올해의 단기 변화', generateAllFortunes(result.pillars, result.dayGanIdx, result.dayPillar.jiIdx, result.birthYear, getMyeongriYear(), 3, result.hourKnown, result.daewoon.daewoons).map(f => f.year + '년 ' + f.ganjiKor + ' ' + sipType(f.sipseong)).join(' / '));

 item('격국과 조후', gyeokPlain(result.gyeokguk) + ' (태어난 달 자리, 월지 본기 기준) · ' + result.gyeokgukEvidence.map(e => e.gan + ' ' + e.role + ' ' + sipType(e.sipseong) + (e.exposed ? ' 겉으로 드러남(투간)' : ' 속에만 있음(미투간)')).join(' / ') + ' · ' + getJohu(result).text);

 if (result.timeUncertainty) item('출생시간 미상', '절입일 출생이므로 시간에 따라 년주 또는 월주가 바뀔 수 있습니다. 현재 계산은 정오 기준 참고값입니다.');
 return '<div class="sipseong-detail-box"><div class="sipseong-detail-title">명리 심화 분석</div><div class="sipseong-detail-grid">' + rows.join('') + '</div></div>';
};
