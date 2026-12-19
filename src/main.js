import {createAuthClient} from '@neon/auth';
import {authURL, vault, Conflict, LoginRequired} from './cloud.js';
const $=id=>document.getElementById(id);
const paths={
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
 const goal=current?.name?current:null;
 return {version:1,items,goal,previousGoal:goal?null:validGoal(data.previousGoal||current),customGoals:true};
}
let data={version:1,items:[],goal:null},isLight=true,privateMode=false,filter=0,shown=6,timer;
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
$('account').onclick = () => show('Minha conta',
  '<p class="muted" id="accountName">' + txt(account.email || account.name || 'Google') + '</p>',
  'Sair da conta', signOut);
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
  if (!restore && data.goal && total() >= data.goal.value &&
      (before < data.goal.value || previousGoal !== data.goal.value) && !privateMode) {
    celebrate();
    notice('Meta atingida! Parabéns!');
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
 const amount=total(),g=data.goal;
 showBalance(amount);fit();
 const period=day().slice(0,7),entries=data.items.filter(e=>e.date.startsWith(period));
 $('month').textContent=new Date().toLocaleDateString('pt-BR',{month:'short',year:'numeric'}).replace(' de ',' ').replace('.','');
 $('incoming').textContent=cash(entries.reduce((n,e)=>n+Math.max(e.value,0),0));
 $('outgoing').textContent=cash(entries.reduce((n,e)=>n-Math.min(e.value,0),0));
 $('net').textContent=cash(entries.reduce((n,e)=>n+e.value,0));
 updateGoal(g,amount);renderPlanner();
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
 ($('value')||$('controls').querySelector('button')||$('close')).focus();
}
function amountInput(n,label){return '<label for="value">'+label+'</label><div class="amount"><span>R$</span><input id="value" inputmode="decimal" placeholder="0,00" autocomplete="off" maxlength="19" value="'+(n?(n/100).toFixed(2).replace('.',','):'')+'"></div>'}
function readValue(){const n=parseMoney($('value').value);if(!n)throw Error('Digite um valor entre R$ 0,01 e '+real(limit)+'.');return n}
function entry(sign,index){
 const item=data.items[index],adding=sign>0;
 const buttons=[5,10,20,50,100].map(n=>'<button type="button" data-add="'+n+'">+'+n+'</button>').join('');
 show(item?'Editar '+(adding?'entrada':'saída'):adding?'Guardar dinheiro':'Tirar dinheiro',
 amountInput(item?Math.abs(item.value):0,adding?'Quanto você guardou?':'Quanto você tirou?')+'<div class="fast">'+buttons+'</div>'+
 '<label for="note">Descrição <small>(opcional)</small></label><input id="note" maxlength="70" placeholder="'+(adding?'Ex. Troco do dia':'Ex. Lanche')+'" value="'+txt(item?.note||'')+'">'+
 '<label for="date">Data</label><input id="date" type="date" min="1900-01-01" max="'+day()+'" value="'+(item?.date||day())+'" required>',item?'Salvar alterações':adding?'Confirmar entrada':'Confirmar retirada',()=>{
 const value=readValue()*sign;
 if(!adding&&-value>total()-(item?.value||0))throw Error('A retirada não pode passar do saldo disponível.');
 const e={date:$('date').value,note:$('note').value.trim(),value};
 const items=data.items.slice();
 if(item)items[index]=e;else items.unshift(e);
 commit({...data,items},item?'Registro atualizado.':adding?'Dinheiro guardado!':'Retirada registrada.');
 },item?'<button type="button" class="secondary negative" id="delete">Excluir registro</button>':'');
 document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{
 const n=parseMoney($('value').value)+Number(b.dataset.add)*100;
 $('value').value=(n/100).toFixed(2).replace('.',',');$('err').textContent='';
 });
 if(item)$('delete').onclick=()=>show('Excluir registro?','<p>O saldo será recalculado sem '+(adding?'essa entrada':'essa retirada')+' de '+cash(Math.abs(item.value))+'.</p>','Excluir registro',()=>commit({...data,items:data.items.filter((_,i)=>index!==i)},'Registro excluído.'),'<button type="button" class="secondary" id="cancel">Cancelar</button>');
}
function restoreData(saved){
 const clean=checked(saved);
 // Older backups did not distinguish an automatic preset from a user-entered goal.
 if(saved.customGoals!==true&&clean.goal)return {...clean,goal:null,previousGoal:clean.goal};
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
 sentence='Mantendo a média de '+real(Math.round(f.net*7/f.days))+' por semana, você chega à meta por volta de <b>'+prettyDate(f.eta)+'</b>.';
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
 show('Como calculo a previsão',facts+'<p class="muted">O primeiro dia conta como saldo inicial. Depois de 7 dias, uso até os últimos 30 dias corridos, inclusive os dias em que você não guardou nada.</p><p class="muted">Desconto as retiradas das entradas e divido o que falta pela média diária positiva. A data muda conforme seus registros. A simulação fica separada.</p>','Entendi',()=>modal.close());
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
 const amount=total(),g=data.goal;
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
 const amount=total(),g=data.goal,today=day();
 forecastCard(g,amount,today);
 const canPlan=!!g&&amount<g.value;
 if(!canPlan)view='balance';
 if(!view)view=data.items.length>0?'balance':'plan';
 $('modeSwitch').hidden=!canPlan||privateMode;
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

function updateGoal(g,amount){
 const info=$('goalInfo'),creator=$('creator');
 const oldProgress=Number(info.querySelector('.track')?.getAttribute('aria-valuenow') || 0);
 $('editGoal').hidden=!g;
 creator.hidden=!!g;
 info.hidden=!g;
 $('review').hidden=!data.previousGoal||!!g||privateMode;
 if(!g){info.innerHTML='';return}
 const reached=amount>=g.value;
 const progress=privateMode?0:Math.min(100,Math.floor(amount*1000/g.value)/10);
 const label=privateMode?'••':progress.toLocaleString('pt-BR')+'%';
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
function saveGoal(nameEl,valueEl){
 const next=goalValues(nameEl,valueEl);
 commit({...data,goal:next,previousGoal:null},'Meta salva.');
}
function goal(review=false){
 const g=review===true?data.previousGoal:data.goal;
 show(review===true?'Revisar meta anterior':'Editar meta',
 '<label for="name">Nome da meta</label><input id="name" maxlength="40" autocomplete="off" value="'+txt(g?.name||'')+'">'+amountInput(g?.value,'Valor da meta'),
 'Salvar meta',()=>saveGoal($('name'),$('value')),
 '<button type="button" class="secondary negative" id="remove">Remover meta</button>');
 $('name').focus();
 $('remove').onclick=()=>show('Remover meta?','<p>Seu saldo e seu histórico serão mantidos.</p>','Remover meta',()=>commit({...data,goal:null,previousGoal:null},'Meta removida.'),'<button type="button" class="secondary" id="cancel">Cancelar</button>');
}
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
 $('goalBox').animate?.([{transform:'scale(1)'},{transform:'scale(1.018)'},{transform:'scale(1)'}],{duration:480,easing:'ease-out'});
}

function backup(){
 show('Backup do cofrinho','<p class="muted">Baixe uma cópia dos seus registros e da sua meta ou restaure o arquivo JSON de um cofrinho anterior. Guarde essa cópia em um lugar seguro.</p><input hidden type="file" id="file" accept=".json,application/json">','',null,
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
 show('Restaurar backup?','<p>Este arquivo tem '+next.items.length+' registro(s) e saldo de '+cash(next.items.reduce((n,e)=>n+e.value,0))+'.</p><p class="muted" style="margin-top:12px">A restauração substitui o histórico e a meta atuais. Baixe uma cópia antes de continuar.</p>','Restaurar e substituir',()=>commit(next,'Backup restaurado.',true),'<button type="button" class="secondary" id="cancel">Cancelar</button>');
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
