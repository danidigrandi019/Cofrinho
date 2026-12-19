import {createAuthClient} from '@neon/auth';
import {authURL, vault, Conflict, LoginRequired} from './cloud.js';
const $=id=>document.getElementById(id);
import {readGoals,free,reserved,moveCash,report,monthShift,monthlyComparison,denominations,cashTotal,milestones} from './savings.js';
const paths={
 home:'M3 10l9-7 9 7v9q0 2-2 2h-5v-7h-4v7H5q-2 0-2-2z',
 bars:'M4 20v-6h3v6zM11 20V4h3v16zM18 20V9h3v11z',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 exit:'M10 3H5q-2 0-2 2v14q0 2 2 2h5M10 12h11m-5-5 5 5-5 5',
 counter:'M6 2h12q2 0 2 2v16q0 2-2 2H6q-2 0-2-2V4q0-2 2-2M8 7h8M8 12h.1m4 0h.1m4 0h.1M8 17h.1m4 0h.1m4 0h.1',
 lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2M8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 trophy:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3q0 6 5 6M17 5h4q0 6-5 6M12 15v5m-4 1h8',
 check:'M4 12l5 5L20 6',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0',
 chart:'M3 4v15q0 2 2 2h16M7 14l4-5 4 3 6-8',
 info:'M21.5 12A9.5 9.5 0 1 1 2.5 12a9.5 9.5 0 0 1 19 0M12 11v5m0-9v.5',
 spark:'M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6',

 clock:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',

save:'M4 17a4 4 0 0 1 1-7.9A7 7 0 0 1 18.5 8a5 5 0 0 1 1 9M12 12v9m-4-4 4 4 4-4',
plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'M6 6l12 12M6 18 18 6',
target:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M8 3v4m8-4v4M3 10h18m-13 5h.3m3.7 0h.3m3.7 0h.3',
eye:'M2 12Q12-4 22 12 12 28 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
off:'M3 3l18 18M9 5q7-3 13 7l-3 4M6 7l-4 5q6 10 14 6M10 10q-3 5 4 4',
edit:'M4 16 17 3q1-1 3 1t1 3L8 20l-5 1zM15 5l4 4',
shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 12l2 2 4-5',
sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z'};
const icon=id=>'<svg class="i" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[id]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon)));
const prefs='cofrinho.display',limit=99999999999;
const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const real=n=>money.format(n/100);
const day=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const dateAt=d=>new Date(d+'T12:00:00');
const dateValid=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&day(dateAt(d))===d&&d>='1900-01-01'&&d<=day();
const txt=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function parseMoney(s){
 s=s.trim().replace(/^R\$\s*/,'');
 if(/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s))s=s.replaceAll('.','');
 if(!/^\d+([,.]\d{1,2})?$/.test(s))return 0;
 const [a,b='']=s.split(/[.,]/),v=Number(a)*100+Number(b.padEnd(2,'0'));
 return v<=limit?v:0;
}
function checked(data){
 const bad='Este arquivo não é um backup válido do Cofrinho.';
 if(data?.version!==1||!Array.isArray(data.items)||data.items.length>30000)throw Error(bad);
 const items=data.items.map(e=>{
 if(!e||!Number.isSafeInteger(e.value)||!e.value||Math.abs(e.value)>limit||!dateValid(e.date)||typeof e.note!=='string'||e.note.length>70)throw Error(bad);
 return {value:e.value,date:e.date,note:e.note};
 }).sort((a,b)=>b.date.localeCompare(a.date));
 let balance=0;
 for(let i=items.length-1;i>=0;i--){
 balance+=items[i].value;
 if(balance<0)throw Error('Esse registro deixaria o saldo negativo em '+items[i].date.split('-').reverse().join('/')+'. Confira o valor e a data.');
 if(balance>limit)throw Error('O saldo ultrapassa o limite de '+real(limit)+'.');
 }
 function validGoal(g){
 if(g==null)return null;
 if(!Number.isSafeInteger(g.value)||g.value<=0||g.value>limit||typeof g.name!=='string'||g.name.length>40)throw Error(bad);
 return {name:g.name.trim(),value:g.value};
 }
 if(data.goal===undefined)throw Error(bad);
 const current=validGoal(data.goal);
 const goals=readGoals(data.goals,current?.name?current:null,balance,limit);
 const goal=goals.length?{name:goals[0].name,value:goals[0].value}:null;
 const earned=milestones(report(items,day()),goals,Array.isArray(data.earned)?data.earned:[]);
 return {version:1,items,goal,goals,earned,previousGoal:goal?null:validGoal(data.previousGoal||current),customGoals:true};
}
let data={version:1,items:[],goal:null,goals:[],earned:[]},isLight=true,privateMode=false,filter=0,shown=6,timer;
const modal=$('modal'),cash=n=>privateMode?'R$ ••••':real(n),total=()=>data.items.reduce((n,e)=>n+e.value,0);
const auth = createAuthClient(authURL);
let account, db, revision = 0, recovery = null, saving = false, refreshing = false;
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('cofrinho-session') : null;

function gate(message, mode='busy') {
  modal.close();
  $('dashboard').hidden = true;
  $('gate').dataset.mode = mode;
  $('gate').hidden = false;
  $('gateStatus').textContent = message;
  $('login').hidden = mode !== 'login';
  $('retry').hidden = mode !== 'retry';
  $('switchAccount').hidden = mode !== 'retry' || !account;
}

async function start(message = 'Abrindo seu cofrinho…') {
  try {
    const p = JSON.parse(localStorage.getItem(prefs));
    isLight = p?.light !== false;
    privateMode = !!p?.hide;
  } catch {}
  document.documentElement.classList.toggle('light', isLight);
  gate(message);
  try {
    const {data:session, error} = await auth.getSession();
    if (error && error.status !== 401) throw error;
    if (!session?.user) {
      gate(new URL(location.href).searchParams.has('error') ? 'Não foi possível concluir o login.' : '', 'login');
      return;
    }
    account = session.user;
    db = vault(auth, account.id);
    $('gateStatus').textContent = 'Sincronizando seus dados…';
    const row = await db.read();
    $('gate').hidden = true;
    $('dashboard').hidden = false;
    applyRow(row);
  } catch {
    gate('Não foi possível abrir seu cofrinho. Verifique a conexão e tente novamente.', 'retry');
  }
}

function applyRow(row) {
  data = row ? checked(row.payload) : checked({version:1,items:[],goal:null});
  revision = row?.revision || 0;
  recovery = row?.recovery || null;
  view = null;
  render();
}

async function refresh() {
  if (!db || saving || refreshing || modal.open || $('dashboard').hidden) return;
  refreshing = true;
  $('sync').hidden = false;
  const previous = revision;
  try {
    const session = await auth.getSession();
    if (session.error) throw new Error();
    if (session.data?.user?.id !== account.id) return location.reload();
    const row = await db.read();
    if (saving || modal.open || previous !== revision) return;
    $('warning').textContent = '';
    if ((row?.revision || 0) !== revision) {
      applyRow(row);
      notice('Cofrinho atualizado.');
    }
  } catch (err) {
    if (err instanceof LoginRequired) gate('Entre novamente para continuar.', 'login');
    else $('warning').textContent = 'Sem sincronização. Os valores podem estar desatualizados.';
  } finally {
    refreshing = false;
    $('sync').hidden = true;
  }
}

$('login').onclick = async () => {
  gate('Abrindo o Google…');
  try {
    const result = await auth.signIn.social({provider:'google', callbackURL:location.origin + '/'});
    if (result.error) throw result.error;
    if (result.data?.url) location.assign(result.data.url);
  } catch {
    gate('Não foi possível entrar. Tente novamente.', 'login');
  }
};
$('retry').onclick = () => location.reload();
async function signOut() {
  gate('Saindo…');
  try {
    const result = await auth.signOut();
    if (result.error) throw result.error;
    channel?.postMessage('logout');
    location.replace(location.origin + '/');
  } catch {
    gate('Não foi possível encerrar a sessão. Tente sair novamente.', 'retry');
  }
}
$('switchAccount').onclick = signOut;

if (channel) channel.onmessage = event => {
  if (event.data === 'logout') location.reload();
  else refresh();
};
window.addEventListener('focus', refresh);
window.addEventListener('online', refresh);
window.addEventListener('pageshow', event => { if (event.persisted) location.reload() });
modal.addEventListener('cancel', event => { if (saving) event.preventDefault() });
function notice(s){clearTimeout(timer);$('toast').textContent=s;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3100)}
function commit(next,msg,restore=false) {
  if (saving) return;
  const value = checked(next);
  persist(value,msg,restore);
}

async function persist(value,msg,restore) {
  const before = total(), previousGoal = data.goal?.value;
  const award = value.earned.filter(k=>!data.earned.includes(k)).at(-1);
  const achieved = value.goals.some(g=>g.saved===g.value&&!data.goals.some(old=>old.id===g.id&&old.saved===old.value));
  const submit = (modal.open ? $('form') : $('creator')).querySelector('button[type=submit],button.primary');
  const label = submit?.innerHTML;
  saving = true;
  $('dashboard').inert = modal.inert = true;
  if (submit) {
    submit.setAttribute('aria-busy','true');
    submit.textContent = 'Salvando…';
  }
  try {
    revision = await db.save(revision, value, restore && revision ? data : undefined);
    if (restore && revision > 1) recovery = data;
  } catch (err) {
    if (err instanceof Conflict) {
      modal.close();
      await start('O cofrinho mudou em outro dispositivo. Atualizando…');
      if (!$('dashboard').hidden) notice('Dados atualizados. Confira e repita a alteração.');
    } else if (err instanceof LoginRequired) {
      gate('Entre novamente para continuar.', 'login');
    } else {
      $(modal.open ? 'err' : 'goalError').textContent = 'Não foi possível confirmar a gravação. Confira a conexão e tente novamente.';
    }
    return;
  } finally {
    saving = false;
    $('dashboard').inert = modal.inert = false;
    if (submit) {
      submit.removeAttribute('aria-busy');
      submit.innerHTML = label;
    }
  }
  if (restore || previousGoal !== value.goal?.value || (!data.items.length && value.items.length)) view = null;
  data = value;
  $('warning').textContent = '';
  if (data.goal) {
    $('goalName').value = $('goalValue').value = $('goalError').textContent = '';
  }
  modal.close();
  shown = 6;
  filter = 0;
  render();
  if (!privateMode && before !== total()) animateBalance();
  channel?.postMessage('updated');
  if (!restore && !privateMode && (achieved||award)) {
    celebrate();
    notice(achieved?'Meta atingida! Parabéns!':'Conquista desbloqueada · '+awards[award][0]);
  } else notice(msg);
}
function fit(){
 const el=$('balance');el.style.fontSize='';
 let size=parseFloat(getComputedStyle(el).fontSize);
 while(el.scrollWidth>el.clientWidth+1&&size>15){size-=1;el.style.fontSize=size+'px'}
}
function setIcon(id,name,label){$(id).innerHTML=icon(name);$(id).title=label;$(id).setAttribute('aria-label',label)}
function fitMetric(id){
 const el=$(id);el.style.fontSize='';
 let size=parseFloat(getComputedStyle(el).fontSize);
 while(el.scrollWidth>el.clientWidth+1&&size>12){size--;el.style.fontSize=size+'px'}
}
function showBalance(amount){
 const el=$('balance');
 if(privateMode){el.textContent='R$ ••••';return}
 const parts=real(amount).replace(/^R\$\s*/,'').split(',');
 el.innerHTML='<span class="currency">R$</span>'+parts[0]+'<span class="cents">,'+parts[1]+'</span>';
}
function animateBalance(){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 for(const id of ['balance','net']){
   $(id).animate?.([
     {opacity:.5,transform:'translateY(5px)'},
     {opacity:1,transform:'translateY(0)'}
   ],{duration:330,easing:'cubic-bezier(.2,.8,.2,1)'});
 }
}
function render(){
 document.documentElement.classList.toggle('light',isLight);
 document.querySelector('meta[name=theme-color]').content=isLight?'#f4f7fc':'#0d1524';
 setIcon('theme',isLight?'moon':'sun',isLight?'Usar tema escuro':'Usar tema claro');
 setIcon('visibility',privateMode?'off':'eye',privateMode?'Mostrar valores':'Ocultar valores');
 const amount=total(),g=focused();
 showBalance(amount);fit();
 const period=day().slice(0,7),entries=data.items.filter(e=>e.date.startsWith(period));
 $('month').textContent=new Date().toLocaleDateString('pt-BR',{month:'short',year:'numeric'}).replace(' de ',' ').replace('.','');
 $('incoming').textContent=cash(entries.reduce((n,e)=>n+Math.max(e.value,0),0));
 $('outgoing').textContent=cash(entries.reduce((n,e)=>n-Math.min(e.value,0),0));
 $('net').textContent=cash(entries.reduce((n,e)=>n+e.value,0));
 updateGoal(g,g?.saved||0);renderPlanner();renderExtras();
 fitMetric('incoming');fitMetric('outgoing');fitMetric('net');
 renderList();
}
function renderList(){
 const matches=data.items.map((e,i)=>({...e,i})).filter(e=>!filter||Math.sign(e.value)===filter);
 $('count').textContent=matches.length?matches.length+(matches.length===1?' registro':' registros'):'';
 document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.filter===filter)));
 const empty='<div class="empty">'+icon('clock')+'<h3>'+(filter?'Nenhuma '+(filter===1?'entrada':'saída'):'Nenhum registro ainda')+'</h3><p>'+(filter?'Os registros desse tipo aparecerão aqui.':'Toque em <strong>Guardar</strong> para registrar o primeiro valor.')+'</p></div>';
 $('list').innerHTML=matches.length?matches.slice(0,shown).map(e=>{
 const plus=e.value>0;
 const date=dateAt(e.date).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'});
 return '<button class="row" data-index="'+e.i+'" title="Editar registro"><span class="mini '+(plus?'':'minus')+'">'+icon(plus?'plus':'minus')+'</span><span><strong>'+txt(e.note||(plus?'Dinheiro guardado':'Retirada'))+'</strong><small>'+date+'</small></span><b class="'+(plus?'positive':'negative')+'">'+(privateMode?'':plus?'+ ':'− ')+cash(Math.abs(e.value))+'</b></button>';
 }).join('')+(matches.length>shown?'<button class="link" id="more">Ver mais</button>':''):empty;
}
function show(title,fields,action,fn,extras=''){
 $('title').textContent=title;$('fields').innerHTML=fields;$('err').textContent='';
 $('controls').innerHTML=(action?'<button class="primary" type="submit">'+action+'</button>':'')+extras;
 $('form').onsubmit=e=>{e.preventDefault();try{fn?.()}catch(error){$('err').textContent=error.message}};
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
 ($('value')||$('countType')||$('controls').querySelector('button')||$('close')).focus({preventScroll:true});
}
function amountInput(n,label){return '<label for="value">'+label+'</label><div class="amount"><span>R$</span><input id="value" inputmode="decimal" placeholder="0,00" autocomplete="off" maxlength="19" value="'+(n?(n/100).toFixed(2).replace('.',','):'')+'"></div>'}
function readValue(){const n=parseMoney($('value').value);if(!n)throw Error('Digite um valor entre R$ 0,01 e '+real(limit)+'.');return n}
function entry(sign,index,preset=null){
 const item=data.items[index],adding=sign>0;
 const buttons=[5,10,20,50,100].map(n=>'<button type="button" data-add="'+n+'">+'+n+'</button>').join('');
 show(item?'Editar '+(adding?'entrada':'saída'):adding?'Guardar dinheiro':'Tirar dinheiro',
 amountInput(item?Math.abs(item.value):preset?.amount||0,adding?'Quanto você guardou?':'Quanto você tirou?')+'<div class="fast">'+buttons+'</div>'+
 '<label for="note">Descrição <small>(opcional)</small></label><input id="note" maxlength="70" placeholder="'+(adding?'Ex. Troco do dia':'Ex. Lanche')+'" value="'+txt(item?.note||preset?.note||'')+'">'+
 (item?'':destination(sign))+'<label for="date">Data</label><input id="date" type="date" min="1900-01-01" max="'+day()+'" value="'+(item?.date||day())+'" required>',item?'Salvar alterações':adding?'Confirmar entrada':'Confirmar retirada',()=>{
 const value=readValue()*sign;
 if(!adding&&-value>total()-(item?.value||0))throw Error('A retirada não pode passar do saldo disponível.');
 const e={date:$('date').value,note:$('note').value.trim(),value};
 const items=data.items.slice();
 if(item)items[index]=e;else items.unshift(e);
 if(item)return amend(items,'Registro atualizado.');
 const target=$('dest')?.value;
 if(target==='*')return amend(items,'Retirada registrada.');
 const goals=moveCash(data.goals,total(),value,target);
 commit({...data,items,goals},adding?'Dinheiro guardado!':'Retirada registrada.');
 },item?'<button type="button" class="secondary negative" id="delete">Excluir registro</button>':'');
 document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{
 const n=parseMoney($('value').value)+Number(b.dataset.add)*100;
 $('value').value=(n/100).toFixed(2).replace('.',',');$('err').textContent='';
 });
 if(item)$('delete').onclick=()=>show('Excluir registro?','<p>O saldo será recalculado sem '+(adding?'essa entrada':'essa retirada')+' de '+cash(Math.abs(item.value))+'.</p>','Excluir registro',()=>amend(data.items.filter((_,i)=>index!==i),'Registro excluído.'),'<button type="button" class="secondary" id="cancel">Cancelar</button>');
}
function restoreData(saved){
 const clean=checked(saved);
 // Older backups did not distinguish an automatic preset from a user-entered goal.
 if(saved.customGoals!==true&&saved.goals===undefined&&clean.goal)return {...clean,goals:[],earned:milestones(report(clean.items,day()),[]),goal:null,previousGoal:clean.goal};
 return clean;
}
const dayMs=86400000;
const serial=d=>Date.parse(d+'T00:00:00Z')/dayMs;
const shift=(d,n)=>new Date((serial(d)+n)*dayMs).toISOString().slice(0,10);
const prettyDate=(d,wide=false)=>dateAt(d).toLocaleDateString('pt-BR',{day:'numeric',month:wide?'long':'short',year:'numeric'});
const shortDate=d=>d.slice(8)+'/'+d.slice(5,7);
const cashShort=n=>n%100?real(n):real(n).replace(/,00$/,'');
const defaultPlan={value:0,unit:'week'};
let plan={...defaultPlan},view=null,span=30,points=[],forecastNow=null;
function pace(items,amount,goal,today){
 if(!goal)return {state:'off'};
 const gap=goal.value-amount;
 if(gap<=0)return {state:'done',gap:0};
 const days=items.length?Math.max(0,Math.min(30,serial(today)-serial(items[items.length-1].date))):0;
 const start=shift(today,1-days);
 const net=items.reduce((s,e)=>e.date>=start&&e.date<=today?s+e.value:s,0);
 const common={gap,days,net,start};
 if(days<7)return {...common,state:'short'};
 if(net<=0)return {...common,state:'slow'};
 const left=Math.ceil(gap*days/net);
 return {...common,state:left>36525?'far':'ready',left,eta:left>36525?null:shift(today,left)};
}
function periodDate(today,count,unit){
 if(unit!=='month')return shift(today,count*(unit==='week'?7:1));
 const date=dateAt(today),target=new Date(date.getFullYear(),date.getMonth()+count,1,12);
 const last=new Date(target.getFullYear(),target.getMonth()+1,0,12).getDate();
 target.setDate(Math.min(date.getDate(),last));
 return day(target);
}
function simulate(gap,value,unit,today){
 if(gap<=0||!value)return null;
 const times=Math.ceil(gap/value);
 if(times>({day:36525,week:5217,month:1200})[unit])return {times,far:true};
 const eta=periodDate(today,times,unit);
 return {times,eta,days:serial(eta)-serial(today),last:gap-(times-1)*value};
}
function dateDistance(n){
 if(n<60)return n===1?'1 dia':n+' dias';
 const months=Math.round(n/30.4375);
 if(months<12)return 'cerca de '+months+' meses';
 const years=Math.floor(months/12),rest=months%12;
 return 'cerca de '+years+(years===1?' ano':' anos')+(rest?' e '+rest+(rest===1?' mês':' meses'):'');
}
function forecastCard(g,amount,today){
 const f=forecastNow=pace(data.items,amount,g,today);
 const box=$('outlook');
 box.hidden=!g||privateMode;
 if(box.hidden){box.innerHTML='';return}
 let title='',sentence='';
 if(f.state==='ready'){
 title='Em '+dateDistance(f.left);
 sentence='Se destinar a esta meta sua média de '+real(Math.round(f.net*7/f.days))+' por semana, você chega à meta por volta de <b>'+prettyDate(f.eta)+'</b>.';
 }else if(f.state==='short'){
 title='Previsão de chegada';
 sentence=f.days===0?'A previsão usa 7 dias de histórico. Você já pode testar um valor em Simular.':'Falta'+(7-f.days===1?' 1 dia':'m '+(7-f.days)+' dias')+' de histórico para estimar seu ritmo.';
 }else if(f.state==='done'){
 title='Você chegou lá!';
 sentence='Você já tem o valor da meta.'+(amount>g.value?' Sobram '+real(amount-g.value)+'.':'');
 }else if(f.state==='far'){
 title='Prazo acima de 100 anos';
 sentence='A média ainda é baixa para estimar uma data útil. Teste um valor maior na simulação.';
 }else{
 title='Seu saldo '+(f.net<0?'diminuiu':'ficou estável');
 sentence='Nos últimos '+f.days+' dias, '+(f.net<0?'saiu mais do que entrou.':'as entradas e saídas se equilibraram.')+' Para estimar uma data, o saldo precisa crescer.';
 }
 box.innerHTML='<div class="outTitle">'+icon('spark')+'<strong>'+title+'</strong>'+(f.state!=='done'?'<button type="button" id="explain" aria-label="Como a previsão é calculada" title="Como a previsão é calculada">'+icon('info')+'</button>':'')+'</div><p>'+sentence+'</p>';
 if(f.state!=='done')$('explain').onclick=explainPace;
}
function explainPace(){
 const f=forecastNow;
 const facts=f.days>0?'<div class="facts"><p>Período <b>'+shortDate(f.start)+' a '+shortDate(day())+'</b></p><p>Entradas menos saídas <b>'+real(f.net)+'</b></p><p>Média por dia <b>'+real(Math.round(f.net/f.days))+'</b></p><p>Falta guardar <b>'+real(f.gap)+'</b></p></div>':'';
 show('Como calculo a previsão',facts+'<p class="muted">O primeiro dia conta como saldo inicial. Depois de 7 dias, uso até os últimos 30 dias corridos, inclusive os dias em que você não guardou nada.</p><p class="muted">Desconto as retiradas das entradas e divido o que falta pela média diária positiva. A estimativa considera que toda a economia futura irá para a meta escolhida. A simulação fica separada.</p>','Entendi',()=>modal.close());
}
function historyPoints(items,amount,days,today){
 if(!items.length)return [];
 const n=Math.min(days,serial(today)-serial(items[items.length-1].date)+1);
 const dates=new Map();
 for(const e of items)dates.set(e.date,(dates.get(e.date)||0)+e.value);
 const series=[];
 for(let i=0;i<n;i++){
 const d=shift(today,-i);
 series.unshift({date:d,value:amount,x:n===1?1:(n-1-i)/(n-1)});
 amount-=dates.get(d)||0;
 }
 return series;
}
function futurePoints(today,amount,gap,value,unit,result){
 const count=Math.min(result.times,366),series=[];
 for(let i=0;i<=count;i++){
 const k=Math.round(result.times*i/count),date=periodDate(today,k,unit);
 series.push({date,value:amount+Math.min(k*value,gap),x:(serial(date)-serial(today))/result.days});
 }
 return series;
}
function plot(series,future){
 points=series;
 const chart=$('plot');
 if(!series.length){chart.innerHTML='<div class="noChart"><div class="hint">'+icon('chart')+'<span>Registre uma entrada para ver a evolução.</span></div></div>';return}
 const low=Math.min(...series.map(p=>p.value)),high=Math.max(...series.map(p=>p.value));
 const floor=low===high?0:Math.max(0,low-(high-low)*.12);
 const ceiling=high===floor?100:high;
 const y=v=>8+84*(ceiling-v)/(ceiling-floor);
 const last=series[series.length-1];
 let line='';
 series.forEach((p,i)=>{
 const x=(p.x*500).toFixed(2);
 line+=(i===0?'M'+x+' '+y(p.value):future&&series.length>90?' L'+x+' '+y(p.value):' H'+x+' V'+y(p.value));
 });
 const cardId=future?'projected':'actual';
 const label=(d)=>future&&serial(last.date)-serial(series[0].date)>350?dateAt(d).toLocaleDateString('pt-BR',{month:'short',year:'2-digit'}):shortDate(d);
 const labels=series.length===1?['Hoje']:[future?'Hoje':label(series[0].date),series.length>=4?label(series[Math.floor((series.length-1)/2)].date):'',future?label(last.date):'Hoje'];
 const grid=[8,50,92].map(h=>'<path d="M0 '+h+'H500" vector-effect="non-scaling-stroke" stroke="var(--line)" stroke-dasharray="4 5" fill="none"/>').join('');
 chart.innerHTML='<div class="readout"><span id="pointLabel"></span><b id="pointAmount"></b></div><div class="lineChart '+cardId+'"><svg viewBox="0 0 500 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fade" x1="0%" x2="0%" y1="0%" y2="100%"><stop offset="0%" stop-color="currentColor" stop-opacity=".32"/><stop offset="100%" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>'+grid+'<path d="'+line+' L500 100 L'+(series[0].x*500)+' 100Z" fill="url(#fade)"/><path d="'+line+'" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" '+(future?'stroke-dasharray="6 5"':'')+'/></svg><span id="guide"></span><span id="dot"></span><input aria-label="'+(future?'Explorar saldo simulado':'Explorar saldo por dia')+'" id="scrub" type="range" min="0" step="1" max="'+(series.length-1)+'" value="'+(series.length-1)+'" '+(series.length===1?'disabled':'')+'></div><div class="axis">'+labels.map(t=>'<span>'+t+'</span>').join('')+'</div>';
 const read=i=>{
 const p=series[i],str=prettyDate(p.date);
 $('pointLabel').textContent=future?(i===0?'Hoje':(i===series.length-1?'Meta em ':'Simulação em ')+str):(p.date===day()?'Hoje':str);
 $('pointAmount').textContent=real(p.value);
 $('dot').style.left=$('guide').style.left=p.x*100+'%';
 $('dot').style.top=y(p.value)+'%';
 $('scrub').setAttribute('aria-valuetext',str+', '+real(p.value));
 };
 $('scrub').oninput=e=>read(Number(e.target.value));
 read(series.length-1);
}
function scenario(){
 const g=focused(),amount=g?.saved||0;
 if(privateMode||!g||amount>=g.value)return;
 const gap=g.value-amount,today=day(),value=parseMoney($('perValue').value),unit=$('perUnit').value;
 const result=simulate(gap,value,unit,today);
 let msg='';
 if(!result)msg=$('perValue').value.trim()?'Digite um valor válido para simular.':'Escolha quanto guardar para ver quando você alcança a meta.';
 else{
 plan={value,unit};
 if(result.far)msg='Nesse cenário, o prazo passa de 100 anos.';
 else{
 const avg=forecastNow?.state==='ready'?forecastNow.left:null;
 const gain=avg===null?0:avg-result.days;
 msg='<b>'+result.times+(result.times===1?' depósito':' depósitos')+'</b> em '+result.days+(result.days===1?' dia':' dias')+'.';
 if(result.last!==value)msg+=' Último depósito de '+cashShort(result.last)+'.';
 if(gain)msg+=' <span class="compare">'+Math.abs(gain)+(Math.abs(gain)===1?' dia':' dias')+(gain>0?' antes':' depois')+' do ritmo atual.</span>';
 }
 }
 if(!result||result.far){points=[];$('plot').innerHTML='<div class="noChart"><div class="hint">'+icon('calendar')+'<span>Simulação de prazo</span></div></div>'}else plot(futurePoints(today,amount,gap,value,unit,result),true);
 $('planMessage').innerHTML=msg;
}
function renderPlanner(){
 const amount=total(),g=focused(),today=day();
 forecastCard(g,g?.saved||0,today);
 const canPlan=!!g&&g.saved<g.value;
 $('trends').hidden=screen==='goals'&&(!canPlan||privateMode);
 if(screen==='goals'&&canPlan)view='plan';
 if(!canPlan)view='balance';
 if(!view)view=data.items.length>0?'balance':'plan';
 $('modeSwitch').hidden=screen==='goals'||!canPlan||privateMode;
 $('chartTitle').textContent=view==='plan'?'Simulação':'Evolução';
 $('actual').setAttribute('aria-pressed',String(view==='balance'));
 $('whatif').setAttribute('aria-pressed',String(view==='plan'));
 $('planControls').hidden=view!=='plan'||privateMode;
 $('ranges').hidden=view!=='balance'||privateMode||!data.items.length;
 $('planMessage').textContent='';
 if(privateMode){
 points=[];$('planControls').innerHTML='';$('plot').innerHTML='<div class="noChart">'+icon('off')+'<span>Valores ocultos</span></div>';return;
 }
 if(view==='balance'){
 $('planControls').innerHTML='';
 document.querySelectorAll('[data-span]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.span===span)));
 const series=historyPoints(data.items,amount,span,today);
 plot(series,false);
 if(series.length===1)$('planMessage').textContent='Este é o primeiro dia do histórico.';
 else if(series.length>1){
 const diff=amount-series[0].value;
 $('planMessage').innerHTML='Desde '+shortDate(series[0].date)+' <b class="'+(diff>=0?'positive':'negative')+'">'+(diff>0?'+ ':'')+real(diff)+'</b>';
 }
 }else{
 $('planControls').innerHTML='<label for="perValue">Se eu guardar</label><div class="simInput"><span>R$</span><input id="perValue" placeholder="0,00" value="'+(plan.value?(plan.value/100).toFixed(2).replace('.',','):'')+'" inputmode="decimal" autocomplete="off" maxlength="17"></div><div class="choose"><select id="perUnit" aria-label="Frequência dos depósitos"><option value="day">por dia</option><option value="week">por semana</option><option value="month">por mês</option></select></div>';
 $('perUnit').value=plan.unit;
 $('perUnit').onchange=scenario;
 $('perValue').oninput=scenario;
 $('perValue').onfocus=e=>e.target.select();
 $('perValue').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
 $('perValue').onblur=e=>{const n=parseMoney(e.target.value);if(n)e.target.value=(n/100).toFixed(2).replace('.',',')};
 scenario();
 }
}
$('actual').onclick=()=>{view='balance';renderPlanner()};
$('whatif').onclick=()=>{view='plan';renderPlanner()};
document.querySelectorAll('[data-span]').forEach(b=>b.onclick=()=>{span=+b.dataset.span;renderPlanner()});

function progressOf(g){
 return Math.min(100,Math.floor(g.saved*1000/g.value)/10);
}
function progressLabel(g){
 return privateMode?'••':progressOf(g).toLocaleString('pt-BR')+'%';
}
function updateGoal(g,amount){
 const info=$('goalInfo'),creator=$('creator');
 const oldProgress=Number(info.querySelector('.track')?.getAttribute('aria-valuenow') || 0);
 $('editGoal').hidden=!g;
 creator.hidden=!!g;
 info.hidden=!g;
 $('review').hidden=!data.previousGoal||!!g||privateMode;
 if(!g){info.innerHTML='';return}
 const reached=amount>=g.value;
 const progress=privateMode?0:progressOf(g);
 const label=progressLabel(g);
 const remaining=privateMode?'Valores ocultos':reached?'Meta atingida':'Faltam '+cash(g.value-amount);
 info.innerHTML='<div class="goalTop"><h3>'+txt(g.name)+'</h3><strong>'+label+'</strong></div><div class="track" role="progressbar" aria-label="Progresso da meta" aria-valuemin="0" aria-valuemax="100" '+(privateMode?'':'aria-valuenow="'+progress+'"')+'><div style="width:'+progress+'%"></div></div><div class="goalBottom"><span>'+remaining+'</span><span>Meta de '+cash(g.value)+'</span></div>';
 if(!privateMode && progress!==oldProgress && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
   info.querySelector('.track div')?.animate?.(
     [{width:oldProgress+'%'},{width:progress+'%'}],
     {duration:520,easing:'cubic-bezier(.2,.8,.2,1)'}
   );
 }
}
function goalValues(nameEl,valueEl){
 const name=nameEl.value.trim();
 if(!name){nameEl.focus();throw Error('Escreva o nome da meta.')}
 const value=parseMoney(valueEl.value);
 if(!value){valueEl.focus();throw Error('Informe um valor entre R$ 0,01 e '+real(limit)+'.')}
 return {name,value};
}
let screen='home', selectedId=null, period=day().slice(0,7), stats;
const focused=()=>data.goals.find(g=>g.id===selectedId)||data.goals.find(g=>g.saved<g.value)||data.goals[0]||null;
const decimal=n=>(n/100).toFixed(2).replace('.',',');
const shortMonth=m=>dateAt(m+'-01').toLocaleDateString('pt-BR',{month:'short',year:'numeric'}).replace(' de ',' ').replace('.','');
const daysText=n=>n+(n===1?' dia':' dias');
const palette=['#347afa','#16af99','#9972ee','#f59d45','#ed7198'];
const colors=i=>palette[i%palette.length];
const cancel='<button type="button" class="secondary" id="cancel">Cancelar</button>';
function go(next){
  screen=next;
  for(const id of ['home','goals','analysis','profile'])$(id).hidden=id!==screen;
  document.querySelectorAll('[data-screen]').forEach(b=>{
    if(b.dataset.screen===next)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  });
  if(next==='goals'){
    $('goalFocus').append($('goalBox'),$('trends'));
    view='plan';
  }else if(next==='home'){
    $('home').insertBefore($('goalBox'),$('homeInsight'));
    $('home').insertBefore($('trends'),$('homeInsight'));
    view='balance';
  }
  render();
  window.scrollTo({top:0,behavior:'instant'});
}
document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>go(b.dataset.screen));
$('account').onclick=()=>go('profile');
$('homeInsight').onclick=()=>go('analysis');
$('moreGoals').onclick=()=>go('goals');
$('createGoal').onclick=()=>goal('new');
$('distribute').onclick=()=>division();
$('goalList').onclick=e=>{
  const btn=e.target.closest('[data-goal]');
  if(!btn)return;
  selectedId=btn.dataset.goal;
  view='plan';
  render();
  if(window.matchMedia?.('(max-width:835px)').matches)$('goalBox').scrollIntoView({block:'start'});
};
function renderGoals(){
  const current=focused(), all=total(), left=free(data.goals,all);
  $('distribute').hidden=!data.goals.length||privateMode;
  $('createGoal').hidden=!data.goals.length;
  $('goalTitle').textContent=screen==='goals'?'Detalhes da meta':'Minha meta';
  $('moreGoals').hidden=screen==='goals'||!current;
  $('moreGoals').textContent=data.goals.length>1?'Ver as '+data.goals.length+' metas':'Gerenciar metas';
  $('allocation').innerHTML='<div class="heading"><span>Saldo livre</span><strong>'+cash(left)+'</strong></div>'+
    (privateMode?'':'<div class="strip">'+data.goals.map((g,i)=>'<i style="width:'+(all?g.saved/all*100:0)+'%;background:'+colors(i)+'"></i>').join('')+'</div>')+
    '<small>'+cash(reserved(data.goals))+' em metas de um total de '+cash(all)+'.</small>';
  $('goalList').innerHTML=data.goals.map((g,i)=>
    '<button class="goalRow" data-goal="'+g.id+'" aria-pressed="'+(g.id===current?.id)+'"><i style="background:'+colors(i)+'"></i><span><b>'+txt(g.name)+'</b><small>'+cash(g.saved)+' de '+cash(g.value)+'</small></span><strong>'+progressLabel(g)+'</strong>'+icon('next')+'</button>'
  ).join('')||'<p class="muted">Crie sua primeira meta para separar uma parte do saldo.</p>';
}
function division(){
  const all=total();
  const body='<p class="muted">Defina o total de cada meta. O restante fica livre. Seu histórico não muda.</p>'+
    data.goals.map((g,i)=>'<label for="part'+i+'">'+txt(g.name)+' · até '+real(g.value)+'</label><input inputmode="decimal" maxlength="19" id="part'+i+'" value="'+decimal(g.saved)+'">').join('')+
    '<p id="freeHint" role="status"></p>';
  const calculate=()=>data.goals.map((g,i)=>{
    const s=$('part'+i).value.trim();
    const saved=parseMoney(s);
    if(s&&!saved&&!/^0+([,.]0{1,2})?$/.test(s))throw Error('Valor inválido em '+g.name+'.');
    if(saved>g.value)throw Error('O valor de '+g.name+' ultrapassa a meta.');
    return {...g,saved};
  });
  show('Redistribuir saldo',body,'Salvar divisão',()=>{
    const goals=calculate();
    if(free(goals,all)<0)throw Error('A divisão excede o saldo disponível.');
    commit({...data,goals},'Saldo redistribuído.');
  },cancel);
  function preview(){
    $('err').textContent='';
    try{
      const available=free(calculate(),all);
      $('freeHint').textContent=available<0?'Acima do saldo em '+real(-available):'Saldo livre após a divisão · '+real(available);
    }catch(e){$('freeHint').textContent=e.message}
  }
  data.goals.forEach((_,i)=>$('part'+i).oninput=preview);
  preview();
}
function saveGoal(nameEl,valueEl,existing=null){
 const next=goalValues(nameEl,valueEl);
 if(data.goals.some(g=>g.id!==existing?.id&&g.name.toLocaleLowerCase('pt-BR')===next.name.toLocaleLowerCase('pt-BR')))throw Error('Já existe uma meta com esse nome.');
 const id=existing?.id||crypto.randomUUID();
 const saved=Math.min(next.value,existing?.saved??free(data.goals,total()));
 const g={...next,id,saved};
 const goals=existing?data.goals.map(old=>old.id===id?g:old):[...data.goals,g];
 selectedId=id;
 commit({...data,goals,previousGoal:null},'Meta salva.');
}
function goal(mode){
 const review=mode===true, adding=mode==='new';
 const g=review?data.previousGoal:adding?null:focused();
 const hint=adding?'O saldo livre será reservado até o valor da meta. Você pode ajustar em Redistribuir.':'Se reduzir o valor abaixo do reservado, a diferença fica livre.';
 show(review?'Revisar meta anterior':adding?'Nova meta':'Editar meta',
 '<label for="name">Nome da meta</label><input id="name" maxlength="40" autocomplete="off" value="'+txt(g?.name||'')+'">'+amountInput(g?.value,'Valor da meta')+'<p class="muted help">'+hint+'</p>',
 'Salvar meta',()=>saveGoal($('name'),$('value'),review?null:g),
 adding?cancel:'<button type="button" class="secondary negative" id="remove">Remover meta</button>');
 $('name').focus();
 if(!adding)$('remove').onclick=()=>show('Remover meta?','<p>O dinheiro reservado volta ao saldo livre. Seu histórico será mantido.</p>','Remover meta',()=>commit({...data,goals:data.goals.filter(old=>old.id!==g.id),previousGoal:null},'Meta removida.'),cancel);
}
function amend(items,message){
 const amount=items.reduce((sum,e)=>sum+e.value,0);
 let needed=reserved(data.goals)-amount;
 if(needed<=0||amount<0)return commit({...data,items},message);
 const changes=[];
 const goals=data.goals.map(g=>{
   const remove=Math.min(needed,g.saved);
   if(!remove)return g;
   needed-=remove;
   changes.push('<p>'+txt(g.name)+' · − '+cash(remove)+'</p>');
   return {...g,saved:g.saved-remove};
 });
 const next=checked({...data,items,goals});
 show('Ajustar as reservas?', '<p>Para manter as metas dentro do novo saldo, esta alteração também reduz os valores reservados.</p>'+changes.join('')+'<p class="muted">Se preferir outra divisão, cancele e redistribua em Metas.</p>', 'Confirmar ajuste',()=>commit(next,message),cancel);
}
function destination(sign){
 if(!data.goals.length)return '';
 const left=free(data.goals,total());
 const auto=sign>0?(focused()?.saved<focused()?.value?focused():data.goals.find(g=>g.saved<g.value)):left?null:data.goals.find(g=>g.saved>0);
 return '<label for="dest">'+(sign>0?'Guardar em':'Tirar de')+'</label><select id="dest"><option value="">Saldo livre · '+cash(left)+'</option>'+
 (sign<0&&left<total()&&(left>0||data.goals.filter(g=>g.saved>0).length>1)?'<option value="*">Saldo livre e metas · '+cash(total())+'</option>':'')+
 data.goals.map(g=>'<option value="'+g.id+'" '+(auto===g?'selected':'')+((sign>0?g.saved===g.value:!g.saved)?' disabled':'')+'>'+txt(g.name)+' · '+cash(g.saved)+'</option>').join('')+'</select>'+
 (sign>0?'<small>O que ultrapassar a meta fica livre.</small>':'');
}

function countMoney(){
 const rows=denominations.map(unit=>{
   const label=cashShort(unit);
   return (unit===20000?'<h3>Notas</h3>':unit===100?'<h3>Moedas</h3>':'')+
    '<div class="denom"><label for="qty'+unit+'">'+label+'</label><button type="button" data-step="-1" data-unit="'+unit+'" aria-label="Remover '+label+'">'+icon('minus')+'</button><input id="qty'+unit+'" inputmode="numeric" maxlength="6" placeholder="0" autocomplete="off"><button type="button" data-step="1" data-unit="'+unit+'" aria-label="Adicionar '+label+'">'+icon('plus')+'</button></div>';
 }).join('');
 const calculate=()=>cashTotal(Object.fromEntries(denominations.map(unit=>{
   const value=$('qty'+unit).value.trim();
   return [unit,/^\d{0,6}$/.test(value)?Number(value):NaN];
 })));
 const choice='<div class="countTop"><label for="countType">O que você está contando?</label><select id="countType"><option value="entry">Só o dinheiro novo</option><option value="all">Todo o cofrinho</option></select><strong id="sumCash" aria-live="polite"></strong><small id="difference"></small></div>';
 show('Contar dinheiro',choice+'<div class="denoms" id="cashRows">'+rows+'</div>','Revisar lançamento',()=>{
   const sum=calculate(),all=$('countType').value==='all',amount=sum-(all?total():0);
   if(!sum||sum>limit)throw Error('Confira o total contado.');
   if(!amount)throw Error('A contagem já confere com o saldo.');
   entry(Math.sign(amount),undefined,{amount:Math.abs(amount),note:all?'Ajuste de contagem':'Notas e moedas'});
 });
 function update(){
   $('err').textContent='';
   try{
     const sum=calculate(),diff=sum-total();
     $('sumCash').textContent=real(sum);
     $('difference').textContent=$('countType').value==='all'?(diff?(diff>0?'Entrada de ':'Retirada de ')+real(Math.abs(diff)):'O saldo confere.'):'Confira o valor antes de confirmar a entrada.';
   }catch(e){$('sumCash').textContent='—';$('difference').textContent=e.message}
 }
 $('cashRows').scrollTop=0;
 $('countType').onchange=update;
 for(const unit of denominations)$('qty'+unit).oninput=update;
 document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{
   const input=$('qty'+b.dataset.unit);
   const n=Number(input.value)||0;
   input.value=String(Math.min(999999,Math.max(0,Math.floor(n)+Number(b.dataset.step))));
   update();
 });
 update();
}
$('countMoney').onclick=countMoney;

const awards={
 start:['Primeira entrada','Registre um depósito','plus'],
 three:['Ritmo de 3 dias','Guarde por 3 dias seguidos','calendar'],
 five:['Primeiros R$ 500','Alcance R$ 500 de saldo','spark'],
 ten:['Primeiros R$ 1.000','Alcance R$ 1.000 de saldo','trophy'],
 half:['Metade do caminho','Complete 50% de uma meta','target'],
 done:['Meta atingida','Complete uma meta','check']
};
function comparison(key){
 const {previous,end,delta}=monthlyComparison(stats,key,day());
 if(!previous)return '';
 const periodText=end?'até o dia '+end+' de cada mês':'nos dois meses completos';
 const variation=Math.abs(delta)*100/previous;
 const pct=variation<.1?'menos de 0,1':variation.toLocaleString('pt-BR',{maximumFractionDigits:1});
 return delta?'Em depósitos, '+pct+'% a '+(delta>0?'mais':'menos')+' que no mês anterior, '+periodText+'.':'Mesmo total de depósitos que no mês anterior, '+periodText+'.';
}
function tip(){
 const f=forecastNow, m=day().slice(0,7);
 if(privateMode)return 'Veja sua sequência e as conquistas em Análises.';
 if(f?.state==='ready'){
   const saved=f.left-Math.ceil(f.gap*f.days/(f.net+500*f.days));
   if(saved>0)return 'Com mais '+real(500)+' por dia, você pode antecipar '+txt(focused().name)+' em '+daysText(saved)+', se dedicar todo o ritmo de economia a essa meta.';
 }
 const insight=comparison(m);
 if(insight)return insight;
 if(stats.streak>=2)return 'Você guardou dinheiro por '+daysText(stats.streak)+' seguidos. Seu recorde é de '+daysText(stats.record)+'.';
 if(f?.gap>0)return 'Para alcançar '+txt(focused().name)+' em 30 dias, reserve '+real(Math.ceil(f.gap/30))+' por dia.';
 if(stats.months.get(m)?.days)return 'Você guardou dinheiro em '+daysText(stats.months.get(m).days)+' neste mês. Confira seu calendário.';
 return 'Conte as notas e moedas do seu cofrinho para registrar uma entrada.';
}
function recap(){
 const today=day(),now=today.slice(0,7);
 const current=stats.months.get(period)||{net:0,inflow:0,outflow:0,days:0};
 $('periodLabel').textContent=shortMonth(period);
 $('nextMonth').disabled=period>=now;
 $('prevMonth').disabled=period<='1900-01';
 const best=stats.best;
 const detail=privateMode?'Valores ocultos':comparison(period)||(current.days?'Média de '+real(Math.round(current.inflow/current.days))+' por dia com depósitos.':'Ainda não há depósitos neste mês.');
 $('recap').innerHTML='<small>Saldo do mês</small><b class="big">'+cash(current.net)+'</b>'+
 '<div class="twins"><div>Entradas<b class="positive">'+cash(current.inflow)+'</b></div><div>Saídas<b class="negative">'+cash(current.outflow)+'</b></div></div>'+
 '<p class="trendTip">'+icon('spark')+'<span>'+detail+'</span></p>'+
 '<p class="muted">'+(best&&!privateMode?'Melhor mês pelo saldo líquido · '+shortMonth(best.key)+' · '+real(best.net):'O melhor mês considera as entradas menos as saídas.')+'</p>';
 const months=Array.from({length:6},(_,i)=>{
   const k=monthShift(period,i-5);
   return {k,...(stats.months.get(k)||{inflow:0,outflow:0})};
 });
 const max=Math.max(1,...months.flatMap(m=>[m.inflow,m.outflow]));
 $('bars').innerHTML=privateMode?'<p class="muted">Valores ocultos</p>':'<div class="columns">'+months.map(m=>{
   const label=shortMonth(m.k)+' · Entradas '+cash(m.inflow)+' · Saídas '+cash(m.outflow);
   return '<button data-month="'+m.k+'" title="'+label+'" aria-label="'+label+'" aria-pressed="'+(m.k===period)+'"><span><i style="height:'+m.inflow/max*100+'%"></i><i style="height:'+m.outflow/max*100+'%"></i></span>'+shortMonth(m.k).split(' ')[0]+'</button>';
 }).join('')+'</div><div class="legend"><span>Entradas</span><span>Saídas</span></div>';
 $('dayCount').textContent=daysText(current.days);
 const start=dateAt(period+'-01').getDay();
 const end=new Date(+period.slice(0,4),+period.slice(5),0).getDate();
 let cells=['D','S','T','Q','Q','S','S'].map(s=>'<small>'+s+'</small>').join('')+'<i></i>'.repeat(start);
 for(let i=1;i<=end;i++){
   const d=period+'-'+String(i).padStart(2,'0'),deposit=stats.daily.get(d);
   cells+='<button data-day="'+d+'" '+(d>today?'disabled':'')+' aria-label="'+prettyDate(d)+(deposit?', com depósito':'')+'" class="'+(deposit?'marked ':'')+(d===today?'today':'')+'">'+i+'</button>';
 }
 $('calendar').innerHTML=cells;
 $('dayDetail').innerHTML='<div class="twins"><div>Sequência atual<b>'+daysText(stats.streak)+'</b></div><div>Recorde<b>'+daysText(stats.record)+'</b></div></div><small id="selectedDay">Dias em azul indicam depósitos. Toque para ver o total.</small>';
 const visible=Object.keys(awards).filter(k=>!privateMode||['start','three'].includes(k));
 $('earnedCount').textContent=visible.filter(k=>data.earned.includes(k)).length+' de '+visible.length;
 $('medals').innerHTML=visible.map(k=>{
   const [name,,mark]=awards[k],done=data.earned.includes(k);
   return '<button data-award="'+k+'" class="'+(done?'won':'')+'" aria-label="'+name+' · '+(done?'Conquistado':'Pendente')+'"><span class="glyph">'+icon(done?mark:'lock')+'</span>'+name+'</button>';
 }).join('');
}
$('calendar').onclick=e=>{
 const d=e.target.closest('[data-day]')?.dataset.day;
 if(!d)return;
 const same=data.items.filter(item=>item.date===d);
 $('selectedDay').textContent=shortDate(d)+' · '+(same.length?'Entradas '+cash(stats.daily.get(d)||0)+' · Saídas '+cash(same.reduce((sum,i)=>sum+Math.max(0,-i.value),0)):'Sem movimentações');
};
$('prevMonth').onclick=()=>{period=monthShift(period,-1);recap()};
$('nextMonth').onclick=()=>{period=monthShift(period,1);recap()};
$('bars').onclick=e=>{
 const m=e.target.closest('[data-month]')?.dataset.month;
 if(m&&m>='1900-01'){period=m;recap()}
};
$('medals').onclick=e=>{
 const k=e.target.closest('[data-award]')?.dataset.award;
 if(k)show(awards[k][0],'<p>'+awards[k][1]+'.</p><p class="muted">'+(data.earned.includes(k)?'Conquista desbloqueada.':'Ainda em andamento.')+'</p>','Entendi',()=>modal.close());
};
function renderExtras(){
 stats=report(data.items,day());
 $('homeTip').innerHTML='<b>Seu ritmo</b><small>'+tip()+'</small>';
 renderGoals();
 if(screen==='analysis')recap();
 if(screen==='profile'){
   const name=account?.name||'Minha conta';
   $('userName').textContent=name;
   $('initial').textContent=Array.from(name)[0].toUpperCase();
   $('accountName').textContent=account?.email||'Google';
   $('dark').setAttribute('aria-checked',String(!isLight));
   $('hideCash').setAttribute('aria-checked',String(privateMode));
 }
}
$('dark').onclick=()=>{isLight=!isLight;changeDisplay()};
$('hideCash').onclick=()=>{privateMode=!privateMode;changeDisplay()};
$('leave').onclick=()=>show('Sair da conta?','<p>Você precisará entrar novamente para acessar seu cofrinho.</p>','Sair',signOut,cancel);
$('security').onclick=()=>show('Acesso e segurança','<p>Você entrou com o Google. Use a mesma conta para acessar seus registros em outro aparelho.</p><p class="muted">Em um aparelho compartilhado, saia ao terminar. Ocultar valores protege a visualização do painel, mas não bloqueia o acesso aos registros nem aos backups.</p>','Entendi',()=>modal.close());

$('creator').onsubmit=e=>{
 e.preventDefault();
 $('goalError').textContent='';
 try{saveGoal($('goalName'),$('goalValue'))}
 catch(error){$('goalError').textContent=error.message}
};
$('review').onclick=()=>goal(true);
$('goalName').oninput=$('goalValue').oninput=()=>{$('goalError').textContent=''};
function celebrate(){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 $(screen==='home'?'balance':'goalBox').animate?.([{transform:'scale(1)'},{transform:'scale(1.018)'},{transform:'scale(1)'}],{duration:480,easing:'ease-out'});
}

function backup(){
 show('Backup do cofrinho','<p class="muted">Baixe uma cópia dos seus registros e das suas metas ou restaure o arquivo JSON de um cofrinho anterior. Guarde essa cópia em um lugar seguro.</p><input hidden type="file" id="file" accept=".json,application/json">','',null,
 '<button type="button" class="primary" id="download">Baixar backup</button><button type="button" class="secondary" id="restore">Restaurar backup</button>'+(recovery?'<button type="button" class="secondary" id="previous">Recuperar cópia anterior</button>':''));
 $('download').onclick=()=>{
 const a=document.createElement('a');a.download='cofrinho-'+day()+'.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
 $('restore').onclick=()=>$('file').click();
 $('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 e.target.value='';
 if(file.size>8000000){$('err').textContent='O arquivo é grande demais.';return}
 try{const s=await file.text();if(modal.open&&e.target.isConnected)previewBackup(s)}catch{$('err').textContent='Não foi possível ler esse arquivo.'}
 };
 if($('previous'))$('previous').onclick=()=>previewBackup(JSON.stringify(recovery));
}
function previewBackup(s){
 try{
 const next=restoreData(JSON.parse(s));
 show('Restaurar backup?','<p>Este arquivo tem '+next.items.length+' registro(s) e saldo de '+cash(next.items.reduce((n,e)=>n+e.value,0))+'.</p><p class="muted" style="margin-top:12px">A restauração substitui o histórico, as metas e as conquistas atuais. Baixe uma cópia antes de continuar.</p>','Restaurar e substituir',()=>commit(next,'Backup restaurado.',true),'<button type="button" class="secondary" id="cancel">Cancelar</button>');
 }catch{$('err').textContent='Arquivo inválido. Selecione um backup JSON deste cofrinho.'}
}
function changeDisplay(){try{localStorage.setItem(prefs,JSON.stringify({light:isLight,hide:privateMode}))}catch{}render()}
$('visibility').onclick=()=>{privateMode=!privateMode;changeDisplay()};
$('theme').onclick=()=>{isLight=!isLight;changeDisplay()};
$('backup').onclick=backup;
$('close').onclick=()=>modal.close();
$('controls').onclick=e=>{if(e.target.id==='cancel')modal.close()};
$('add').onclick=()=>entry(1);
$('take').onclick=()=>{if(!total())return notice('Seu saldo está zerado. Registre uma entrada primeiro.');entry(-1)};
$('editGoal').onclick=goal;
document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=+b.dataset.filter;shown=6;renderList()});
$('list').onclick=e=>{
 const row=e.target.closest('[data-index]');
 if(row){const i=Number(row.dataset.index);entry(Math.sign(data.items[i].value),i)}
 if(e.target.id==='more'){shown+=10;renderList()}
};
window.addEventListener('resize',()=>{fit();fitMetric('incoming');fitMetric('outgoing');fitMetric('net')});
start();
