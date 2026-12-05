// Reconstructed renderer: uses canonical engine output, never recalculates pillars independently.
window.buildMyeongriDeepReading = function(result) {
 const active=result.pillars.slice(0,result.hourKnown===false?3:4);
 const names=['년주','월주','일주','시주'];
 const rows=[];
 const item=(title,body)=>rows.push('<div class="sipseong-detail-item"><span class="sipseong-detail-label">'+title+'</span><span class="sipseong-detail-text">'+body+'</span></div>');
 item('원국 '+(active.length*2)+'자의 물상',active.map((p,i)=>names[i]+' '+p.gan.name+p.ji.name+' · '+result.yukchinDetails[i].yukchin).join(' / '));
 active.forEach((p,i)=>item(names[i]+' 지장간',p.ji.hiddenGans.map(g=>g+'('+calcSipseong(result.dayGanIdx,GANS.findIndex(x=>x.name===g))+')').join(' · ')+' — 본기는 '+p.ji.hiddenGans.at(-1)+'입니다.'));
 item('오행 생극제화',Object.entries(result.ohaengCount).map(([k,v])=>OHAENG_KOR[k]+' '+v+'자').join(' · ')+' (표면 기준). '+result.yongshinData.desc);
 const palaceRole=['집안·초년','부모·직장','배우자·내면','자녀·노후'];
 const seenDeepSip={};
 item('십성(十星) 심화',result.yukchinDetails.map(x=>{
  const dup=seenDeepSip[x.sipseong];
  seenDeepSip[x.sipseong]=(seenDeepSip[x.sipseong]||0)+1;
  if(dup) return x.yukchin+'('+names[x.pillar]+') — 같은 '+x.sipseong+' 기운이 '+palaceRole[x.pillar]+'에도 겹쳐 있어요. 한 자리에서 드러난 방식이 다른 자리에서도 비슷하게 반복돼요.';
  return x.yukchin+' — '+x.desc;
 }).join(' / '));
 item('합·충·형·해·파',result.hyeongchungDetails.map(x=>x.a+'·'+x.b+' '+HC_TYPE_KOR[x.type]).join(' / ')||'해당 관계 없음');
 item('12운성 · 신살',active.map((p,i)=>names[i]+' '+result.wunseongs[i]+' · '+result.sinsals[i]).join(' / '));
 const dw=result.daewoon.daewoons.find(x=>x.isCurrent);
 item('대운 — 10년의 앞 5년과 뒤 5년',dw?dw.ganjiKor+' '+dw.startYear+'~'+dw.endYear+'년. 앞 5년의 천간 십성은 '+dw.sipseong+', 뒤 5년의 지지 본기 십성은 '+calcSipseong(result.dayGanIdx,JI_BONGI[dw.jiIdx])+'입니다. '+dw.desc:'현재 적용되는 대운 없음');
 item('세운 — 올해의 단기 변화',generateAllFortunes(result.pillars,result.dayGanIdx,result.dayPillar.jiIdx,result.birthYear,getMyeongriYear(),3,result.hourKnown,result.daewoon.daewoons).map(f=>f.year+'년 '+f.ganjiKor+' '+f.sipseong).join(' / '));
 item('격국과 조후',result.gyeokguk+' (월지 본기 기준) · '+result.gyeokgukEvidence.map(e=>e.gan+' '+e.role+' '+e.sipseong+(e.exposed?' 투간':' 미투간')).join(' / ')+' · '+getJohu(result).text);
 if(result.timeUncertainty) item('출생시간 미상','절입일 출생이므로 시간에 따라 년주 또는 월주가 바뀔 수 있습니다. 현재 계산은 정오 기준 참고값입니다.');
 return '<div class="sipseong-detail-box"><div class="sipseong-detail-title">명리 심화 분석</div><div class="sipseong-detail-grid">'+rows.join('')+'</div></div>';
};
