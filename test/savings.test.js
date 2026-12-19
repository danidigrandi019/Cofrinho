import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readGoals,moveCash,free,report,milestones,monthlyComparison,cashTotal,monthShift} from '../src/savings.js';

const goal={name:'Viagem',value:10000};
const old=readGoals(undefined,goal,13000,999999);
const pair=[...old,{id:'second',name:'Curso',saved:1000,value:5000}];

test('migração conserva o valor da meta e deixa o excedente livre',()=>{
  assert.equal(free(old,13000),3000);
  assert.equal(readGoals(undefined,goal,200,999999)[0].saved,200);
  assert.deepEqual(readGoals(undefined,null,0,999999),[]);
});
test('alocação em duas metas sem dupla contagem',()=>{
  const next=moveCash(pair,13000,5000,'second');
  assert.equal(next[1].saved,5000);
  assert.equal(free(next,18000),3000);
  assert.equal(free(moveCash(next,18000,-2500,'second'),15500),3000);
  assert.equal(free(moveCash(next,18000,-1500,''),16500),1500);
  assert.throws(()=>moveCash(pair,13000,-3000,''));
  assert.throws(()=>moveCash(pair,13000,-2000,'second'));
});
test('backup rejeita metas duplicadas, valores negativos e excesso reservado',()=>{
  assert.throws(()=>readGoals([...pair,old[0]],null,40000,999999));
  assert.throws(()=>readGoals([{...old[0],saved:-1}],null,40000,999999));
  assert.throws(()=>readGoals(pair,null,10000,999999));
});
test('contagem exata em centavos e validação das quantidades',()=>{
  assert.equal(cashTotal({20000:2,1000:3,100:1,25:3,10:1,5:1,1:1}),43191);
  assert.throws(()=>cashTotal({25:-3}));
  assert.throws(()=>cashTotal({100:.5}));
});
const history=[
  {date:'2026-01-03',value:-15000},
  {date:'2026-01-02',value:10000},
  {date:'2026-01-02',value:20000},
  {date:'2026-01-01',value:10000},
  {date:'2025-12-31',value:50000},
  {date:'2025-12-01',value:10000}
];
test('sequências ignoram retiradas, contam uma vez por dia e cruzam a virada do ano',()=>{
  const r=report(history,'2026-01-03');
  assert.equal(r.streak,3);
  assert.equal(r.record,3);
  assert.equal(r.months.get('2026-01').net,25000);
  assert.equal(r.best.key,'2025-12');
  assert.equal(report(history,'2026-01-04').streak,0);
  assert.equal(monthShift('2026-01',-1),'2025-12');
  assert.equal(monthShift('2024-02',1),'2024-03');
  assert.deepEqual(monthlyComparison(r,'2026-01','2026-01-03'),{current:40000,previous:10000,end:3,delta:30000});
});
test('conquistas consideram o maior saldo e preservam marcos anteriores',()=>{
  const earned=milestones(report(history,'2026-01-03'),pair);
  assert.deepEqual(earned,['start','three','five','ten','half','done']);
  assert.deepEqual(milestones(report([],'2026-01-04'),[],earned),earned);
});
