MYEONGRI.hapChung = {
cheonganHap:[['甲己','earth'],['乙庚','metal'],['丙辛','water'],['丁壬','wood'],['戊癸','fire']].map(([p,huaKey])=>({pair:[...p],huaKey})),
yukChung:JIJIS.slice(0,6).map((j,i)=>({pair:[j.name,JIJIS[i+6].name]})),
samHap:[['申子辰','water'],['亥卯未','wood'],['寅午戌','fire'],['巳酉丑','metal']].map(([p,huaKey])=>({branches:[...p],huaKey})),
samHyeong:['寅巳申','丑戌未','子卯'].map(p=>({branches:[...p]}))
};
