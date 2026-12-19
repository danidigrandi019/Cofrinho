// All amounts are integer centavos. Goals partition the balance without creating ledger entries.
export const reserved = goals => goals.reduce((sum,g)=>sum+g.saved,0);
export const free = (goals,balance) => balance-reserved(goals);
export const denominations = [20000,10000,5000,2000,1000,500,200,100,50,25,10,5,1];
export function cashTotal(counts){
  return denominations.reduce((sum,unit)=>{
    const count=counts[unit] ?? 0;
    if(!Number.isSafeInteger(count)||count<0||count>999999) throw Error('Confira as quantidades.');
    return sum+unit*count;
  },0);
}
export function readGoals(list,legacy,balance,limit){
  if(list===undefined) return legacy ? [{...legacy,id:'original',saved:Math.min(legacy.value,balance)}] : [];
  if(!Array.isArray(list)) throw Error('Lista de metas inválida.');
  const seen=new Set();
  const goals=list.map(g=>{
    if(!g || typeof g.id!=='string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(g.id) || seen.has(g.id) ||
      typeof g.name!=='string'||!g.name.trim()||g.name.length>40||
      !Number.isSafeInteger(g.value)||g.value<=0||g.value>limit||
      !Number.isSafeInteger(g.saved)||g.saved<0||g.saved>g.value) throw Error('Confira os nomes e os valores das metas.');
    seen.add(g.id);
    return {id:g.id,name:g.name.trim(),value:g.value,saved:g.saved};
  });
  if(free(goals,balance)<0) throw Error('O total reservado ultrapassa seu saldo. Ajuste a divisão em Metas.');
  return goals;
}

export function moveCash(goals,balance,amount,id){
  const available=free(goals,balance);
  if(amount < -balance) throw Error('A retirada não pode passar do saldo.');
  if(!id){
    if(-amount>available) throw Error('O saldo livre é insuficiente. Selecione uma meta ou ajuste a divisão em Metas.');
    return goals;
  }
  if(!goals.some(g=>g.id===id))throw Error('Escolha uma meta disponível.');
  return goals.map(g=>{
    if(g.id!==id)return g;
    if(g.saved+amount<0)throw Error('O valor reservado é insuficiente. Ajuste a divisão em Metas.');
    return {...g,saved:Math.min(g.value,g.saved+amount)};
  });
}

export const monthKey=(year,index)=>new Date(Date.UTC(year,index,1)).toISOString().slice(0,7);
export function monthShift(key,n){
  const [y,m]=key.split('-').map(Number);
  return monthKey(y,m-1+n);
}
const dayNumber=d=>Date.parse(d+'T00:00:00Z')/86400000;
export function report(items,today){
  const months=new Map(), daily=new Map(), deposits=new Set();
  let peak=0, running=0;
  for(let i=items.length-1;i>=0;i--){
    const {date,value}=items[i], k=date.slice(0,7);
    const month=months.get(k) || {inflow:0,outflow:0,net:0,days:0};
    if(value>0){
      month.inflow+=value;
      if(!deposits.has(date))month.days++;
      deposits.add(date);
      daily.set(date,(daily.get(date)||0)+value);
    }else month.outflow-=value;
    month.net+=value;
    months.set(k,month);
    running+=value;
    peak=Math.max(peak,running);
  }
  let last=null,run=0,record=0,best=null;
  for(const date of deposits){
    const d=dayNumber(date);
    run=last===d-1?run+1:1;
    last=d;
    record=Math.max(record,run);
  }
  for(const [key,m] of months){
    if(m.net>0&&(!best||m.net>best.net))best={key,net:m.net};
  }
  const streak=last!=null && dayNumber(today)-last<=1 ? run : 0;
  return {daily,months,streak,record,peak,best,days:deposits.size};
}

export function monthlyComparison(stats,key,today){
  const prev=monthShift(key,-1);
  const dayLimit=key===today.slice(0,7)?+today.slice(8):31;
  const end=Math.min(dayLimit,new Date(Date.UTC(+prev.slice(0,4),+prev.slice(5),0)).getUTCDate());
  let current=0,previous=0;
  for(const [date,value] of stats.daily){
    if(+date.slice(8)>end && dayLimit<31)continue;
    if(date.startsWith(key))current+=value;
    if(date.startsWith(prev))previous+=value;
  }
  return {current,previous,end:dayLimit===31?null:end,delta:current-previous};
}
export function milestones(stats,goals,earned=[]){
  const flags=[
    ['start',stats.days>0],['three',stats.record>=3],
    ['five',stats.peak>=50000],['ten',stats.peak>=100000],
    ['half',goals.some(g=>g.saved*2>=g.value)],['done',goals.some(g=>g.saved===g.value)]
  ];
  return flags.filter(([id,test])=>test||earned.includes(id)).map(([id])=>id);
}
