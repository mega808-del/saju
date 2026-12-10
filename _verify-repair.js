'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({console});ctx.window=ctx;
const html=fs.readFileSync('index.html','utf8');
const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0]).filter(x=>!x.startsWith('http'));
for(const file of scripts) assert.ok(fs.existsSync(file),file);
for(const file of scripts.filter(x=>!['script.js','pinch-zoom.js','saju-pwa-share.js'].includes(x))) vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
const check=code=>vm.runInContext(code,ctx);
let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name);}
test('all local html assets and manifest icons exist',()=>{
 for(const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)){const u=m[1].split('?')[0];if(!/^(https?:|data:|mailto:)/.test(u))assert.ok(fs.existsSync(u),u);}
 for(const icon of JSON.parse(fs.readFileSync('manifest.json','utf8')).icons)assert.ok(fs.existsSync(icon.src));
});
test('96 KASI solar term boundaries',()=>{
 assert.equal(check('Object.values(KASI_TERM_TABLE).flat().length'),96);
 assert.equal(check('findSolarTermTime(2024,315).getMinutes()'),27);
 assert.equal(check('findSolarTermTime(2026,255).getMinutes()'),53);
 assert.equal(check('calcYearPillar(2024,2,4,17+26/60).year'),2023);
 assert.equal(check('calcYearPillar(2024,2,4,17+27/60).year'),2024);
 assert.equal(check('(()=>{for(const yr of Object.keys(KASI_TERM_TABLE).map(Number))for(const lon of WOLJEOL_LON){const t=findSolarTermTime(yr,lon),p=new Date(t.getTime()-60000);if(getMonthJiIdx(t.getFullYear(),t.getMonth()+1,t.getDate(),t.getHours()+t.getMinutes()/60)===getMonthJiIdx(p.getFullYear(),p.getMonth()+1,p.getDate(),p.getHours()+p.getMinutes()/60))return false;}return true;})()'),true);
});
test('monthly before and after Daeseol',()=>{
 assert.equal(check("getMonthlyFortunes(calculateSaju(1990,1,1,12,'male'),2026,{now:new Date(2026,11,7,11,52)}).find(m=>m.isCurrent).ganji"),'己亥');
 assert.equal(check("getMonthlyFortunes(calculateSaju(1990,1,1,12,'male'),2026,{now:new Date(2026,11,7,11,53)}).find(m=>m.isCurrent).ganji"),'庚子');
});
test('January calendar year separate from Myeongri year',()=>{
 assert.equal(check("getMonthlyFortunes(calculateSaju(1990,1,1,12,'male'),2027,{now:new Date(2027,0,15)}).find(m=>m.isCurrent).ganji"),'辛丑');
});
test('local lunar conversion, leap month and invalid date',()=>{
 assert.equal(check("JSON.stringify(calculateSaju(2025,6,1,12,'male','lunar',true).solarDate)"),'{"year":2025,"month":7,"day":25}');
 assert.equal(check("JSON.stringify(calculateSaju(2025,6,1,12,'male','lunar',false).solarDate)"),'{"year":2025,"month":6,"day":25}');
 assert.throws(()=>check("calculateSaju(2025,1,1,12,'male','lunar',true)"));
 assert.throws(()=>check("calculateSaju(2025,2,29,12,'male')"));
});
test('independent Korean calendar daily ganji sampling 1900–2049',()=>{
 assert.equal(check("(()=>{for(let y=1900;y<2050;y++)for(let m=1;m<=12;m++){const p=calcDayPillar(y,m,15),l=korLunar.toLunar(y,m,15);if(p.gan.name+p.ji.name!==l.iljinHanja)return y+'-'+m;}return 'ok';})()"),'ok');
});
test('day rollover and historical offset',()=>{
 assert.equal(check("calculateSaju(1995,5,20,0,'male','solar',false,'midnight').dayPillar.gan.name+calculateSaju(1995,5,20,0,'male','solar',false,'midnight').dayPillar.ji.name"),check("calcDayPillar(1995,5,19).gan.name+calcDayPillar(1995,5,19).ji.name"));
 assert.equal(check("resolveBirthTime(1957,1,1,12).stdClockMin"),750);
});
test('unknown birth hour, correct family palaces and distributions',()=>{
 assert.equal(check("(()=>{const r=calculateSaju(1990,6,7,'','female');return r.yukchinDetails.length===3&&r.yukchinDetails[2].yukchin==='본인·배우자궁'&&getSipseongCounts(r).chars.length===5&&Object.values(r.ohaengCount).reduce((a,b)=>a+b,0)===6;})()"),true);
 assert.equal(check("calculateSaju(1990,6,7,12,'male').yukchinDetails[3].yukchin"),'자녀궁');
});
test('render normal and unknown-time cases, no undefined or NaN',()=>{
 assert.equal(check("(()=>{for(const h of [0,12,23.5,''])for(const g of ['male','female']){const r=calculateSaju(1990,6,7,h,g);for(const x of [buildManseHTML(r),buildMasterReading(r),buildExpertReading(r),buildMyeongriDeepReading(r)])if(/undefined|NaN/.test(x))return false;}return true;})()"),true);
});
// ★ v12.0: 마지막 조건이 `!noneWrong`로 뒤집혀 있어 현재 대운이 없는 신생아에서 항상 실패했다(앱이 아니라 검사식 오류).
//   의도(현재 대운이 없으면 '현재 대운은' 문장이 나오면 안 된다)에 맞게 `noneWrong`으로 바로잡는다.
test('newborn current decade matches the table years (v11.6 A2)',()=>{
 assert.equal(check("(()=>{const n=new Date(),r=calculateSaju(n.getFullYear(),n.getMonth()+1,n.getDate(),12,'male');const my=getMyeongriYear();const cur=r.daewoon.daewoons.filter(d=>d.isCurrent);const okCur=cur.every(d=>my>=d.startYear&&my<=d.endYear);const t=buildMasterReading(r);const wrong=cur.length>0&&/아직 첫 대운이 시작되/.test(t);const noneWrong=cur.length===0&&!/현재 대운은/.test(t);return okCur&&!wrong&&noneWrong;})()"),true);
});
console.log('PASS '+count+' / FAIL 0');
