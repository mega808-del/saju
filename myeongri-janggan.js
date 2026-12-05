// Conventional 30-day allotments, ordered as the engine's hidden stems.
MYEONGRI.janggan = {byBranch:Object.fromEntries(JIJIS.map((j,i)=>[j.name,j.hiddenGans.map((gan,k)=>({gan,days:[[10,20],[9,3,18],[7,7,16],[10,20],[9,3,18],[7,7,16],[10,9,11],[9,3,18],[7,7,16],[10,20],[9,3,18],[7,7,16]][i][k]}))]))};
