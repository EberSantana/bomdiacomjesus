{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const KEY='bdcj.v1';
const DEF=()=>({read:{},notes:{},deletedNotes:{},mode:'ritmo',start:ymd(new Date()),plan:'cron',theme:'auto',fs:0,onb:0,rt:'',bkAt:0,nudge:0,vd:''});
let S=DEF();
try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j)S=Object.assign(S,j)}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch(e){return false}};
let PER=[],totalCh=0;
function buildPer(){D=(PLANOS[S.plan]||PLANOS.cron).rows;PER=[];D.forEach(d=>{let p=PER.find(x=>x.n===d[3]);if(!p){p={n:d[3],days:[]};PER.push(p)}p.days.push(d[0])});totalCh=D.reduce((a,d)=>a+d[4].length,0)}
buildPer();
const parseLocal=s=>{const [y,m,dd]=s.split('-').map(Number);return new Date(y,m-1,dd)};
function todayDay(){
  if(S.mode==='cal'){const t=new Date();t.setHours(0,0,0,0);const n=Math.round((t-parseLocal(S.start))/864e5)+1;return Math.min(365,Math.max(1,n))}
  for(const d of D)if(!S.read[d[0]])return d[0];return 365;
}
let cur=todayDay(),noteEditDay=null;

function streak(){
  const dates=new Set(Object.values(S.read).map(t=>ymd(new Date(t))));
  const d=new Date();if(!dates.has(ymd(d)))d.setDate(d.getDate()-1);
  let n=0;while(dates.has(ymd(d))){n++;d.setDate(d.getDate()-1)}
  let best=0,run=0;[...dates].sort().forEach((s,i,a)=>{const prev=i&&Math.round((parseLocal(s)-parseLocal(a[i-1]))/864e5)===1;run=prev?run+1:1;best=Math.max(best,run)});
  return [n,best];
}

function drawSun(){
 const done=Object.keys(S.read).length,p=Math.max(0,Math.min(100,done/365*100));
 const meter=$('#sun');meter.setAttribute('aria-valuenow',Math.round(p));meter.querySelector('i').style.width=p+'%';
 $('#bd-percent').textContent=(p>0&&p<10?p.toFixed(1).replace('.',','):Math.round(p))+'%';
 $('#figcap').textContent=done+' de 365 dias concluídos';
}
function renderToday(){
  const d=D[cur-1],isRead=!!S.read[cur];
  $('#today').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
  $('#daynum').textContent=`Dia ${cur} de 365${cur===todayDay()?' · leitura de hoje':''}`;
  $('#reading').textContent=d[1];$('#note').textContent=d[2];$('#period').textContent=d[3];
  $('#chs').innerHTML=d[4].map(c=>{const [l,code]=c.split('|');return `<a href="https://www.bible.com/pt/bible/129/${esc(code)}.NVI" target="_blank" rel="noopener">${esc(l)}</a>`}).join('');
  const m=$('#mark');m.textContent=isRead?'✓ Lido':'Marcar como lido';m.classList.toggle('done',isRead);m.classList.toggle('pri',!isRead);
  $('#prev').disabled=cur<=1;$('#next').disabled=cur>=365;
  $('#momday').textContent=cur;const n=S.notes[cur]||{};$('#verse').value=n.v||'';$('#refl').value=n.r||'';if(noteEditDay!==cur)noteEditDay=null;noteControls();
}
function renderStats(){
  const done=Object.keys(S.read).map(Number),chs=done.reduce((a,n)=>a+D[n-1][4].length,0),[st,best]=streak();
  $('#stats').innerHTML=[[`${done.length}`,done.length===1?'dia lido':'dias lidos'],[`${(()=>{const v=chs/totalCh*100;return v>0&&v<10?v.toFixed(1).replace('.',','):Math.round(v)})()}%`,'da Bíblia lida'],[`${st}`,st===1?'dia seguido':'dias seguidos'],[`${best}`,'melhor sequência']].map(([b,s])=>`<div class="stat"><b>${b}</b><span>${s}</span></div>`).join('');
  $('#bar').innerHTML=PER.map(p=>{const r=p.days.filter(n=>S.read[n]).length;return `<i style="flex:${p.days.length}" title="${esc(p.n)}: ${r}/${p.days.length}"><u style="width:${r/p.days.length*100}%"></u></i>`}).join('');
}
function renderJourney(){
  const q=$('#q').value.trim().toLowerCase();const open=new Set([...document.querySelectorAll('details.per[open]')].map(x=>x.dataset.p));
  const html=PER.map(p=>{
    const days=p.days.filter(n=>!q||(D[n-1][1]+' '+D[n-1][2]).toLowerCase().includes(q));if(!days.length)return '';
    const r=p.days.filter(n=>S.read[n]).length,isOpen=q||open.has(p.n)||p.days.includes(cur);
    return `<details class="per" data-p="${esc(p.n)}"${isOpen?' open':''}><summary><span class="pn">${esc(p.n)}</span><span class="pc">${r}/${p.days.length} dias</span><span class="pb"><u style="width:${r/p.days.length*100}%"></u></span></summary><ul class="days">${days.map(n=>{const d=D[n-1];return `<li class="day${n===cur?' cur':''}"><input type="checkbox" data-n="${n}" aria-label="Dia ${n} lido"${S.read[n]?' checked':''}><span class="dn">Dia ${n}</span><button data-go="${n}"><span class="rt">${esc(d[1])}</span><br><span class="rn">${esc(d[2])}</span></button></li>`}).join('')}</ul></details>`}).join('');
  $('#pers').innerHTML=html||'<p class="empty">Nada encontrado. Tente outro nome, como "Moisés" ou "Salmos".</p>';
}
function renderJournal(){
  const ks=Object.keys(S.notes).map(Number).filter(n=>D[n-1]&&(S.notes[n].v||S.notes[n].r)).sort((a,b)=>b-a);
  $('#jlist').innerHTML=ks.length?ks.map(n=>{const x=S.notes[n];return `<div class="jent"><h3>Dia ${n} · ${esc(D[n-1][1])}</h3>${x.v?`<div class="v">${esc(x.v)}</div>`:''}${x.r?`<p>${esc(x.r)}</p>`:''}<div class="bd-note-actions"><button type="button" class="btn" data-note-edit="${n}"><svg class="bd-icon" aria-hidden="true"><use href="#i-journal"/></svg> Editar</button><button type="button" class="btn bd-note-delete" data-note-delete="${n}"><svg class="bd-icon" aria-hidden="true"><use href="#bd-note-trash"/></svg> Excluir</button></div></div>`}).join(''):'<p class="empty">Suas reflexões vão aparecer aqui. Comece escrevendo no "Momento com Deus".</p>';
}
const all=()=>{renderToday();renderStats();renderJourney();renderJournal();drawSun();nudge();renderPlanUI()};

function toggle(n,on){if(on)S.read[n]=Date.now();else delete S.read[n];save();queue([n]);all();if(on)celebrate(n)}
function celebrate(n){
  const done=Object.keys(S.read).length,[st]=streak();
  const marcos={7:'Uma semana de leitura! 🌱',30:'30 dias lidos! Já virou hábito. 🙌',100:'100 dias lidos! Que caminhada linda. 🌟',200:'200 dias lidos! Falta menos do que você andou. ✨',365:'Você terminou a Bíblia! Glória a Deus! 🎉'};
  let msg=marcos[done]||`Dia ${n} concluído! ✓`+(st>1?` ${st} dias seguidos.`:'');
  toast(msg,[]);
}
$('#mark').addEventListener('click',()=>toggle(cur,!S.read[cur]));
$('#prev').addEventListener('click',()=>{if(cur>1){cur--;all()}});
$('#next').addEventListener('click',()=>{if(cur<365){cur++;all()}});
$('#pers').addEventListener('change',e=>{const n=+e.target.dataset.n;if(n)toggle(n,e.target.checked)});
$('#pers').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b){cur=+b.dataset.go;all();$('#hoje').scrollIntoView()}});
$('#q').addEventListener('input',renderJourney);
function hasNote(n){return !!(S.notes[n]?.v||S.notes[n]?.r)}
function noteControls(message){
 const exists=hasNote(cur),editing=noteEditDay===cur||!exists;
 $('#verse').readOnly=!editing;$('#refl').readOnly=!editing;
 $('#note-save').disabled=!editing;
 $('#note-edit').disabled=!exists||editing;
 $('#note-delete').disabled=!exists;
 $('#saved').textContent=message!==undefined?message:exists?(editing?'Editando a anotação.':'Anotação salva. Clique em Editar para alterar.'):'Escreva seu versículo ou reflexão.';
}
function persistNote(explicit=false){
 const v=$('#verse').value.trim(),r=$('#refl').value.trim();
 if(!v&&!r){noteControls(hasNote(cur)?'Para apagar todo o registro, use Excluir.':'Escreva um versículo ou uma reflexão antes de salvar.');return false}
 const previous=S.notes[cur],deleted=(S.deletedNotes||{})[cur];S.notes[cur]={v,r,t:previous?.t||Date.now()};
 if(S.deletedNotes)delete S.deletedNotes[cur];
 if(!save()){if(previous)S.notes[cur]=previous;else delete S.notes[cur];if(deleted)(S.deletedNotes??={})[cur]=deleted;noteControls('Não foi possível salvar neste aparelho. Copie seu texto antes de sair.');return false}
 queue([cur]);renderJournal();if(explicit)noteEditDay=null;else noteEditDay=cur;
 noteControls(explicit?'Salvo com sucesso ✓':'Salvo automaticamente ✓');return true;
}
function editNote(n){
 if(!D[n-1]||!hasNote(n))return;cur=n;noteEditDay=n;all();location.hash='momento';$('#verse').focus();
 noteControls('Editando a anotação do dia '+n+'.');
}
function deleteNote(n){
 if(!D[n-1]||!hasNote(n))return;
 if(!window.confirm('Excluir o versículo e a reflexão do dia '+n+'? Esta ação não apaga o progresso da leitura.'))return;
 const previous=S.notes[n],prior=(S.deletedNotes||{})[n];delete S.notes[n];(S.deletedNotes??={})[n]=Date.now();
 if(!save()){S.notes[n]=previous;if(prior)S.deletedNotes[n]=prior;else delete S.deletedNotes[n];$('#saved').textContent='Não foi possível excluir neste aparelho.';return}
 queue([n]);renderJournal();
 if(n===cur){noteEditDay=null;$('#verse').value='';$('#refl').value='';noteControls('Anotação excluída.')}
 $('#journal-status').textContent='Anotação do dia '+n+' excluída.';
}
$('#verse').addEventListener('input',()=>persistNote());$('#refl').addEventListener('input',()=>persistNote());
$('#note-save').addEventListener('click',()=>persistNote(true));
$('#note-edit').addEventListener('click',()=>editNote(cur));
$('#note-delete').addEventListener('click',()=>deleteNote(cur));
$('#jlist').addEventListener('click',e=>{const edit=e.target.closest('[data-note-edit]'),del=e.target.closest('[data-note-delete]');if(edit)editNote(+edit.dataset.noteEdit);else if(del)deleteNote(+del.dataset.noteDelete)});

async function copy(txt,el){try{await navigator.clipboard.writeText(txt);el.textContent='Copiado ✓'}catch(e){el.textContent='Não foi possível copiar aqui. Selecione o texto e copie manualmente.'}}
$('#copyj').addEventListener('click',()=>{const ks=Object.keys(S.notes).map(Number).sort((a,b)=>a-b);copy(ks.map(n=>`Dia ${n} — ${D[n-1][1]}\n${S.notes[n].v?'Versículo: '+S.notes[n].v+'\n':''}${S.notes[n].r||''}`).join('\n\n')||'Diário vazio',$('#copymsg'))});
$('#bk').addEventListener('click',()=>{const t=JSON.stringify(S);$('#bktxt').value=t;S.bkAt=Date.now();save();copy(t,$('#bkmsg'));nudge()});
$('#rs').addEventListener('click',()=>{try{const j=JSON.parse($('#bktxt').value);if(!j||typeof j.read!=='object')throw 0;S=Object.assign(DEF(),j);buildPer();noteEditDay=null;save();queueAll();cur=todayDay();syncSet();applyLook();all();$('#bkmsg').textContent='Progresso restaurado ✓'}catch(e){$('#bkmsg').textContent='Código inválido. Confira se colou tudo.'}});
$('#reset').addEventListener('click',()=>{$('#conf').style.display='block'});
$('#no').addEventListener('click',()=>{$('#conf').style.display='none'});
$('#yes').addEventListener('click',()=>{const ds=[...new Set([...Object.keys(S.read),...Object.keys(S.notes)])].map(Number);for(const n of Object.keys(S.notes))(S.deletedNotes??={})[n]=Date.now();S.read={};S.notes={};noteEditDay=null;save();queue(ds);cur=todayDay();$('#conf').style.display='none';all()});
function syncSet(){document.querySelectorAll('input[name=mode]').forEach(r=>r.checked=r.value===S.mode);$('#start').value=S.start}
document.querySelectorAll('input[name=mode]').forEach(r=>r.addEventListener('change',()=>{S.mode=r.value;save();cur=todayDay();all()}));
$('#start').addEventListener('change',e=>{if(e.target.value){S.start=e.target.value;save();cur=todayDay();all()}});
let dp;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;$('#install').hidden=false});
$('#install').addEventListener('click',async()=>{if(!dp)return;dp.prompt();try{await dp.userChoice}catch(e){}dp=null;$('#install').hidden=true});
try{if('serviceWorker' in navigator&&location.protocol==='https:'&&!location.hostname.endsWith('claudeusercontent.com'))navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{})}catch(e){}
const h=new Date().getHours();$('#greet').firstChild.textContent=(h<12?'Bom dia! ':h<18?'Boa tarde! ':'Boa noite! ');
/* ---- sincronização com Google Planilhas (Apps Script) ----
   O nome + PIN geram um identificador secreto e uma chave de criptografia (PBKDF2).
   Versículo e reflexão são cifrados (AES-GCM) no aparelho: quem abre a planilha vê só texto cifrado. */
const URL_PADRAO='https://script.google.com/macros/s/AKfycbwWkIZfdRMjYkftjQW6fgXs_gRA7kV-QsUhogiaYsiJIkY547uzvlHh54wm6oTEwkNw/exec';
const SK='bdcj.sync';
let SY={url:URL_PADRAO,uid:'',name:'',ek:'',pend:[],last:0},CK=null;
try{const j=JSON.parse(localStorage.getItem(SK)||'null');if(j)SY=Object.assign(SY,j)}catch(e){}
if(!SY.url)SY.url=URL_PADRAO;
SY.name=SY.name||SY.user||'';
const saveSY=()=>{try{localStorage.setItem(SK,JSON.stringify(SY))}catch(e){}};
const on=()=>!!(SY.url&&SY.uid&&SY.ek);
const wire=()=>SY.uid+(S.plan==='cron'?'':'~'+S.plan);
const te=new TextEncoder(),td=new TextDecoder();
const b64=u=>{let s='';u.forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
const unb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const hex=u=>[...u].map(x=>x.toString(16).padStart(2,'0')).join('');
const capBytes=(s,n)=>{s=String(s||'');while(te.encode(s).length>n)s=s.slice(0,-50);return s};
async function loadKey(){if(!CK&&SY.ek)CK=await crypto.subtle.importKey('raw',unb64(SY.ek),'AES-GCM',false,['encrypt','decrypt']);return CK}
async function enc(s){if(!s)return '';const k=await loadKey(),iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,te.encode(capBytes(s,3000)))),o=new Uint8Array(12+ct.length);o.set(iv);o.set(ct,12);return 'enc1:'+b64(o)}
async function dec(s){s=String(s||'');if(!s.startsWith('enc1:'))return s;try{const k=await loadKey(),o=unb64(s.slice(5));return td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.slice(0,12)},k,o.slice(12)))}catch(e){return ''}}
async function derive(name,pin){
  const nm=name.trim().toLowerCase().replace(/\s+/g,' ');
  const base=await crypto.subtle.importKey('raw',te.encode(pin),'PBKDF2',false,['deriveBits']);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:te.encode('bdcj:'+nm),iterations:150000,hash:'SHA-256'},base,512));
  return {uid:nm+'#'+hex(bits.slice(0,8)),ek:b64(bits.slice(32))};
}
function status(t){$('#smsg').textContent=t;$('#sline').textContent=on()?t:''}
function item(n){const x=S.notes[n]||{};return {day:n,reading:D[n-1][1],read:S.read[n]||null,v:x.v||'',r:x.r||''}}
function queueAll(){queue([...new Set([...Object.keys(S.read),...Object.keys(S.notes),...Object.keys(S.deletedNotes||{})])].map(Number))}
let ft;function queue(ds){if(!on()||!ds.length)return;SY.pend=[...new Set([...SY.pend,...ds])];saveSY();status('Aguardando envio para a planilha...');clearTimeout(ft);ft=setTimeout(flush,1200)}
let busy=false;
async function flush(){
  if(!on()||busy||!SY.pend.length)return;busy=true;const ds=SY.pend.slice(0,365),sent=ds.map(item);
  try{
    const items=[];for(const it of sent)items.push({...it,v:await enc(it.v),r:await enc(it.r)});
    await fetch(SY.url,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({user:wire(),items})});
    SY.pend=SY.pend.filter(n=>!ds.includes(n)||JSON.stringify(item(n))!==JSON.stringify(sent[ds.indexOf(n)]));SY.last=Date.now();saveSY();
    status('☁ Salvo na planilha às '+new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}));
  }catch(e){status('Sem conexão: será enviado quando a internet voltar.')}
  busy=false;if(SY.pend.length)setTimeout(flush,2000);
}
async function pull(){
  if(!on())return;status('Buscando seu progresso na planilha...');
  try{
    const r=await fetch(SY.url+(SY.url.includes('?')?'&':'?')+'user='+encodeURIComponent(wire()));
    const j=await r.json();if(!j.ok)throw new Error(j.erro||'erro');
    let novos=0;
    for(const [k,t] of Object.entries(j.read||{})){if(D[k-1]&&!S.read[k]){S.read[k]=t;novos++}}
    for(const [k,x] of Object.entries(j.notes||{})){const l=S.notes[k];if((S.deletedNotes||{})[k]||!D[k-1])continue;const v=await dec(x.v),rr=await dec(x.r);if((v||rr)&&(!l||(!l.v&&!l.r))){S.notes[k]={v,r:rr,t:Date.now()};novos++}}
    save();cur=todayDay();all();queueAll();
    status(novos?`☁ ${novos} registro(s) trazidos da planilha.`:`☁ Conectado como ${SY.name}. Se você já usava o app e não apareceu nada, confira o nome e o PIN.`);
    return true;
  }catch(e){status('Não consegui falar com a planilha agora. Verifique a internet e tente de novo.');return false}
}
/* ---- código de recuperação do PIN ----
   Na primeira conexão o app cria um código (mostrado uma única vez). Ele cifra o identificador e a chave da pessoa
   e guarda só esse bloco cifrado na planilha. Com nome + código, qualquer aparelho recupera o acesso. */
const ALFA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode(){const r=crypto.getRandomValues(new Uint8Array(20));let s='';r.forEach((x,i)=>{s+=ALFA[x%32];if(i%4===3&&i<19)s+='-'});return s}
async function recDerive(name,code){
  const nm=name.trim().toLowerCase().replace(/\s+/g,' '),c=code.toUpperCase().replace(/[^A-Z0-9]/g,'');
  const base=await crypto.subtle.importKey('raw',te.encode(c),'PBKDF2',false,['deriveBits']);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:te.encode('bdcj-rec:'+nm),iterations:150000,hash:'SHA-256'},base,512));
  return {uid:nm+'#rec',key:await crypto.subtle.importKey('raw',bits.slice(32),'AES-GCM',false,['encrypt','decrypt'])};
}
async function recGet(uid){const r=await fetch(SY.url+(SY.url.includes('?')?'&':'?')+'user='+encodeURIComponent(uid));const j=await r.json();return j&&j.ok&&j.notes&&j.notes[1]?j.notes[1].v:''}
async function ensureRec(name){
  try{
    if(SY.rec||!(window.crypto&&crypto.subtle))return;
    const nm=name.trim().toLowerCase().replace(/\s+/g,' ');
    // se já existe um código para este nome (criado em outro aparelho), não cria outro para não invalidar o anterior
    if(await recGet(nm+'#rec')){SY.rec=1;saveSY();return}
    const code=newCode(),d=await recDerive(name,code);
    const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},d.key,te.encode(JSON.stringify({u:SY.uid,k:SY.ek}))));
    const o=new Uint8Array(12+ct.length);o.set(iv);o.set(ct,12);
    await fetch(SY.url,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({user:d.uid,items:[{day:1,reading:'recuperacao',read:null,v:'rec1:'+b64(o),r:''}]})});
    SY.rec=1;saveSY();
    $('#reccode').textContent=code;$('#recbox').hidden=false;location.hash='nuvem';
    toast('Anote seu código de recuperação. Ele aparece só desta vez.',[],12000);
  }catch(e){}
}
async function recover(){
  const msg=t=>{$('#smsg').textContent=t},name=$('#suser').value.trim(),code=$('#srec').value.trim();
  if(name.length<2){msg('Digite seu nome, igual ao que você usou ao conectar.');return}
  if(code.replace(/[^A-Za-z0-9]/g,'').length<20){msg('O código de recuperação tem 20 letras e números (ex.: ABCD-EFGH-JKLM-NPQR-STUV).');return}
  if(!(window.crypto&&crypto.subtle)){msg('Abra o app pelo endereço https para recuperar.');return}
  const b=$('#srecgo');b.disabled=true;msg('Procurando seu acesso...');
  try{
    const d=await recDerive(name,code),blob=await recGet(d.uid);
    if(!blob.startsWith('rec1:'))throw new Error('nf');
    const o=unb64(blob.slice(5)),j=JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.slice(0,12)},d.key,o.slice(12))));
    SY={...SY,name,uid:j.u,ek:j.k,pend:[],last:0,rec:1};CK=null;saveSY();syncUI();await pull();
  }catch(e){msg('Não encontrei esse acesso. Confira o nome e o código. O código só existe para quem conectou depois da versão 11.4.')}
  b.disabled=false;
}
$('#srecgo').addEventListener('click',recover);
$('#reccopy').addEventListener('click',()=>{const t=$('#reccode').textContent;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Código copiado.')).catch(()=>toast('Selecione e copie o código manualmente.'))});
$('#recdone').addEventListener('click',()=>{$('#reccode').textContent='';$('#recbox').hidden=true});
function syncUI(){
  $('#suser').value=SY.name||'';$('#spin').value='';
  $('#sgo').textContent=on()?'Atualizar agora':'Conectar e sincronizar';$('#soff').hidden=!on();
  $('#spinbox').hidden=on();$('#spinhelp').hidden=on();$('#forgot').hidden=on();
  if(on())status(SY.last?'☁ Conectado como '+SY.name+'.':'☁ Conectado como '+SY.name+'.');else status('');
}
$('#sgo').addEventListener('click',async()=>{
  const msg=t=>{$('#smsg').textContent=t};
  if(on()){await pull();flush();return}
  const name=$('#suser').value.trim(),pin=$('#spin').value.trim(),url=URL_PADRAO;
  if(!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)){msg('O link avançado precisa começar com https://script.google.com/. Deixe o campo vazio para usar o padrão.');return}
  if(name.length<2||name.length>40){msg('Digite seu nome (2 a 40 letras).');return}
  if(!/^\d{4,8}$/.test(pin)){msg('Crie um PIN só com números, de 4 a 8 dígitos. Você vai usá-lo nos outros aparelhos.');return}
  if(!(window.crypto&&crypto.subtle)){msg('Este navegador não consegue proteger o diário. Abra o app pelo endereço https.');return}
  const btn=$('#sgo');btn.disabled=true;msg('Protegendo e conectando...');
  try{const d=await derive(name,pin);SY={...SY,url,name,uid:d.uid,ek:d.ek,pend:[],last:0};delete SY.user;CK=null;saveSY();syncUI();const okp=await pull();if(okp)await ensureRec(name)}
  catch(e){msg('Não foi possível conectar. Tente novamente.')}
  btn.disabled=false;
});
$('#soff').addEventListener('click',()=>{SY={url:URL_PADRAO,uid:'',name:'',ek:'',pend:[],last:0};$('#recbox').hidden=true;CK=null;saveSY();syncUI();$('#smsg').textContent='Desconectado. O progresso continua salvo neste aparelho.';nudge()});
window.addEventListener('online',flush);

/* Exportação local — impressão nativa do navegador (PDF ou papel). */
function bdPrintNode(tag,cls,txt){const el=document.createElement(tag);if(cls)el.className=cls;if(txt!==undefined)el.textContent=String(txt);return el}
function bdPrintLines(parent,count){for(let i=0;i<count;i++)parent.append(bdPrintNode('div','bd-print-line'))}
function bdPrintDate(value){if(!value)return '';const d=new Date(value);return Number.isFinite(d.getTime())?d.toLocaleDateString('pt-BR'):''}
function bdPrintBase(title,subtitle){
 const root=bdPrintNode('article','bd-print-document');const header=bdPrintNode('header','bd-print-header');
 const logo=bdPrintNode('img');logo.src=document.querySelector('.bd-brand img').src;logo.alt='Bom dia com JESUS — Alimento para o Espírito';
 header.append(logo,bdPrintNode('h1','',title),bdPrintNode('p','',subtitle),bdPrintNode('p','bd-print-meta','Nome: __________________________________________________'),bdPrintNode('p','bd-print-meta','Gerado em '+new Date().toLocaleDateString('pt-BR')));
 root.append(header);return root;
}
function bdOpenPrint(root,title,msg){
 const previous=document.querySelector('.bd-print-document');if(previous)previous.remove();
 const footer=bdPrintNode('footer','bd-print-footer','Bom dia com JESUS • Alimento para o Espírito — '+location.origin+location.pathname);
 root.append(footer);document.body.append(root);document.body.classList.add('bd-printing');
 const priorTitle=document.title;document.title=title;
 const cleanup=()=>{document.body.classList.remove('bd-printing');root.remove();document.title=priorTitle;window.removeEventListener('afterprint',cleanup)};
 window.addEventListener('afterprint',cleanup,{once:true});
 msg.textContent='Na janela de impressão, escolha Salvar como PDF ou sua impressora.';
 try{window.print()}catch(e){cleanup();msg.textContent='Não foi possível abrir a impressão. Abra o portal no navegador e tente novamente.'}
}
$('#print-journey').addEventListener('click',()=>{
 const scope=$('#export-scope').value,showProgress=$('#export-progress').checked,showSummary=$('#export-summary').checked,showLines=$('#export-lines').checked;
 const rows=D.filter(d=>scope==='all'||(scope==='done'?!!S.read[d[0]]:!S.read[d[0]]));
 const msg=$('#export-journey-msg');if(!rows.length){msg.textContent='Não há leituras nesta seleção.';return}
 const scopeName={all:'Plano completo — 365 dias',pending:'Leituras pendentes',done:'Leituras concluídas'}[scope];
 const root=bdPrintBase('Minha jornada bíblica',scopeName+' • '+rows.length+' '+(rows.length===1?'dia':'dias'));
 root.append(bdPrintNode('p','bd-print-meta','Data de início do plano: '+(S.start?S.start.split('-').reverse().join('/'):'____/____/________')));
 if(showProgress){const done=D.filter(d=>!!S.read[d[0]]).length;root.append(bdPrintNode('div','bd-print-progress','Progresso geral: '+done+' de 365 dias concluídos ('+(done/365*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%).'))}
 let period=null,tbody;
 for(const d of rows){
  if(d[3]!==period){period=d[3];root.append(bdPrintNode('h2','bd-print-period',period));
   const table=bdPrintNode('table','bd-print-table'),thead=bdPrintNode('thead'),tr=bdPrintNode('tr');
   tr.append(bdPrintNode('th','bd-print-day','Dia'),bdPrintNode('th',showSummary?'bd-print-reading':'','Leitura bíblica'));
   if(showSummary)tr.append(bdPrintNode('th','','Resumo'));
   tr.append(bdPrintNode('th','bd-print-status','Lido'));
   if(showLines)tr.append(bdPrintNode('th','bd-print-notes','Anotações'));
   thead.append(tr);tbody=bdPrintNode('tbody');table.append(thead,tbody);root.append(table);
  }
  const row=bdPrintNode('tr'),status=bdPrintNode('td','bd-print-status'),box=bdPrintNode('span','bd-print-box',showProgress&&S.read[d[0]]?'✓':'');
  status.append(box);row.append(bdPrintNode('td','',d[0]),bdPrintNode('td','',d[1]));
  if(showSummary)row.append(bdPrintNode('td','',d[2]));row.append(status);
  if(showLines){const td=bdPrintNode('td');bdPrintLines(td,2);row.append(td)}tbody.append(row);
 }
 bdOpenPrint(root,'Bom-dia-com-JESUS-jornada',msg);
});
$('#print-diary').addEventListener('click',()=>{
 const msg=$('#export-diary-msg'),showDates=$('#diary-dates').checked,showLines=$('#diary-lines').checked,allDays=$('#diary-scope').value==='all';
 // Snapshot somente para exportação: inclui eventual texto ainda não salvo pelo debounce.
 const notes={...S.notes};const currentVerse=$('#verse').value.trim(),currentReflection=$('#refl').value.trim();
 if(currentVerse||currentReflection){notes[cur]={v:currentVerse,r:currentReflection,t:notes[cur]?.t||Date.now()}}else delete notes[cur];
 const rows=D.filter(d=>allDays||notes[d[0]]?.v||notes[d[0]]?.r);
 if(!rows.length){msg.textContent='Seu diário ainda está vazio. Escreva uma reflexão ou selecione o caderno completo.';return}
 const root=bdPrintBase('Meu diário espiritual',allDays?'Caderno devocional — 365 dias':rows.length+' '+(rows.length===1?'registro pessoal':'registros pessoais')+' • Versículos e reflexões');
 for(const d of rows){const note=notes[d[0]]||{},entry=bdPrintNode('section','bd-print-entry');
  entry.append(bdPrintNode('h2','','Dia '+d[0]+' · '+d[1]));
  const date=bdPrintDate(note.t);if(showDates&&date)entry.append(bdPrintNode('p','bd-print-meta','Registro: '+date));
  entry.append(bdPrintNode('h3','','Versículo'));if(note.v)entry.append(bdPrintNode('p','',note.v));else bdPrintLines(entry,1);
  entry.append(bdPrintNode('h3','','Reflexão e gratidão'));if(note.r)entry.append(bdPrintNode('p','',note.r));else bdPrintLines(entry,2);
  if(showLines){entry.append(bdPrintNode('h3','','Minhas anotações'));bdPrintLines(entry,3)}root.append(entry);
 }
 bdOpenPrint(root,'Bom-dia-com-JESUS-diario-espiritual',msg);
});


/* ---- aparência, plano, lembrete, boas-vindas e avisos ---- */
const mq=window.matchMedia?matchMedia('(prefers-color-scheme: dark)'):null;
function applyLook(){
  const t=S.theme==='dark'||(S.theme==='auto'&&mq&&mq.matches)?'dark':'light';
  document.documentElement.dataset.theme=t;document.documentElement.dataset.fs=String(S.fs||0);
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='dark'?'#10262d':'#0B5E66';
}
if(mq&&mq.addEventListener)mq.addEventListener('change',applyLook);
function lookUI(){document.querySelectorAll('input[name=theme]').forEach(r=>r.checked=r.value===S.theme);document.querySelectorAll('input[name=fs]').forEach(r=>r.checked=+r.value===(S.fs||0))}
document.querySelectorAll('input[name=theme]').forEach(r=>r.addEventListener('change',()=>{S.theme=r.value;save();applyLook()}));
document.querySelectorAll('input[name=fs]').forEach(r=>r.addEventListener('change',()=>{S.fs=+r.value;save();applyLook()}));

function toast(msg,actions=[],ms=6000){
  const box=$('#toasts'),t=document.createElement('div');t.className='toast';t.setAttribute('role','status');
  const p=document.createElement('span');p.textContent=msg;t.append(p);
  actions.forEach(a=>{const b=document.createElement('button');b.type='button';b.className='btn pri';b.textContent=a.label;b.addEventListener('click',()=>{t.remove();if(a.run)a.run()});t.append(b)});
  const x=document.createElement('button');x.type='button';x.className='x';x.setAttribute('aria-label','Fechar aviso');x.textContent='×';x.addEventListener('click',()=>t.remove());t.append(x);
  box.append(t);setTimeout(()=>t.remove(),ms);
}

function switchPlan(id){
  if(!PLANOS[id]||id===S.plan)return;
  const from=D,to=PLANOS[id].rows,pos={};to.forEach((r,i)=>{pos[r[5]]=i+1});
  const mv=o=>{const n={};for(const [k,v] of Object.entries(o||{})){const r=from[k-1];if(r&&pos[r[5]])n[pos[r[5]]]=v}return n};
  S.read=mv(S.read);S.notes=mv(S.notes);S.deletedNotes=mv(S.deletedNotes);
  SY.pend=[];S.plan=id;buildPer();noteEditDay=null;save();saveSY();cur=todayDay();all();
  if(on()){queueAll();pull()}
}
function renderPlanUI(){
  document.querySelectorAll('input[name=plan]').forEach(r=>r.checked=r.value===S.plan);
  const c=$('#plan-cur');if(c)c.textContent=PLANOS[S.plan].desc;
}
document.querySelectorAll('input[name=plan]').forEach(r=>r.addEventListener('change',()=>{
  if(r.value===S.plan)return;
  const has=Object.keys(S.read).length||Object.keys(S.notes).length;
  if(has&&!window.confirm('Trocar o plano muda a ordem dos dias. Suas leituras e anotações acompanham o conteúdo e não se perdem. Continuar?')){renderPlanUI();return}
  switchPlan(r.value);toast('Plano alterado: '+PLANOS[S.plan].curto+'.');
}));

/* Ao voltar do bible.com, pergunta se terminou a leitura. */
$('#chs').addEventListener('click',e=>{if(e.target.closest('a'))try{sessionStorage.setItem('bdcj.open',JSON.stringify({d:cur,t:Date.now()}))}catch(_){}});
function backFromReading(){
  let o=null;try{o=JSON.parse(sessionStorage.getItem('bdcj.open')||'null')}catch(_){}
  if(!o||Date.now()-o.t<15000)return;
  try{sessionStorage.removeItem('bdcj.open')}catch(_){}
  if(Date.now()-o.t>6*36e5||S.read[o.d]||!D[o.d-1])return;
  toast('Terminou de ler '+D[o.d-1][1]+'?',[{label:'Marcar como lido',run:()=>{cur=o.d;toggle(o.d,true)}}],20000);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)backFromReading()});
addEventListener('pageshow',backFromReading);

/* Compartilhar */
const APPURL='https://ebersantana.github.io/bomdiacomjesus/';
async function share(text){
  try{if(navigator.share){await navigator.share({title:'Bom dia com JESUS',text,url:APPURL});return}}catch(e){if(e&&e.name==='AbortError')return}
  window.open('https://wa.me/?text='+encodeURIComponent(text+'\n'+APPURL),'_blank','noopener');
}
$('#share-pray').addEventListener('click',()=>share($('#pray-text').textContent+' ('+$('#pray-theme').textContent+')'));
$('#share-verse').addEventListener('click',()=>{const v=$('#verse').value.trim();share(v?'Versículo que marcou meu dia: '+v+' ('+D[cur-1][1]+')':'Hoje li '+D[cur-1][1]+' no plano Bom dia com JESUS.')});
$('#share-app').addEventListener('click',()=>share('Estou lendo a Bíblia em 365 dias com o app Bom dia com JESUS. Venha ler comigo! 🙏'));

/* Lembrete diário: arquivo de calendário (.ics) que repete todo dia + aviso dentro do app */
const pad2=n=>String(n).padStart(2,'0');
$('#rtime').value=S.rt||'07:00';
$('#radd').addEventListener('click',()=>{
  const t=$('#rtime').value||'07:00';S.rt=t;save();
  const [hh,mm]=t.split(':').map(Number),d=new Date();if(d.getHours()*60+d.getMinutes()>hh*60+mm)d.setDate(d.getDate()+1);
  const ds=d.getFullYear()+pad2(d.getMonth()+1)+pad2(d.getDate())+'T'+pad2(hh)+pad2(mm)+'00';
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bom dia com JESUS//PT','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:lembrete-diario@bomdiacomjesus','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+ds,'DURATION:PT15M','RRULE:FREQ=DAILY','SUMMARY:Bom dia com JESUS: hora da leitura','DESCRIPTION:Abra o app e leia o capítulo de hoje. '+APPURL,'URL:'+APPURL,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Hora da leitura','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='lembrete-bom-dia-com-jesus.ics';document.body.append(a);a.click();a.remove();
  $('#rmsg').textContent='Lembrete das '+t+' criado. Abra o arquivo baixado e confirme para ele entrar no seu calendário, repetindo todo dia.';nudge();
});
$('#roff').addEventListener('click',()=>{S.rt='';save();$('#rmsg').textContent='Aviso dentro do app desligado. Para tirar o lembrete do calendário, apague o evento "Bom dia com JESUS" lá.';nudge()});

/* Avisos no topo da tela inicial */
function nudge(){
  const el=$('#nudge');if(!el)return;el.replaceChildren();
  const done=Object.keys(S.read).length,lido=!!S.read[todayDay()],now=new Date();
  const rtDue=S.rt&&!lido&&now.getHours()*60+now.getMinutes()>=(+S.rt.split(':')[0])*60+(+S.rt.split(':')[1]);
  const bk=done>=3&&!on()&&Date.now()-(S.bkAt||0)>7*864e5&&Date.now()-(S.nudge||0)>3*864e5;
  const mk=(text,btns)=>{const p=document.createElement('p');p.textContent=text;el.append(p);const w=document.createElement('div');w.className='tools';btns.forEach(([l,f,pri])=>{const b=document.createElement('button');b.type='button';b.className='btn'+(pri?' pri':'');b.textContent=l;b.addEventListener('click',f);w.append(b)});el.append(w)};
  if(rtDue)mk('Já é hora da sua leitura de hoje. Que tal agora? ☕',[['Ler agora',()=>{$('#read-details').open=true;$('#hoje').scrollIntoView()},1]]);
  else if(bk)mk('Seu progresso está só neste aparelho. Salve na nuvem para não perder se trocar de celular.',[['Salvar na nuvem',()=>{location.hash='nuvem'},1],['Copiar código',()=>{location.hash='ajustes';$('#bk').click()}],['Depois',()=>{S.nudge=Date.now();save();nudge()}]]);
  el.hidden=!el.childNodes.length;
}

/* Boas-vindas (primeira abertura) */
const onb=$('#onb');let ostep=0;
function onbShow(i){ostep=i;onb.querySelectorAll('[data-step]').forEach(s=>{s.hidden=+s.dataset.step!==i});$('#onb-back').hidden=i===0;$('#onb-next').textContent=i===2?'Começar':'Continuar';$('#onb-count').textContent=(i+1)+' de 3'}
function openOnb(){onbShow(0);document.querySelectorAll('input[name=onbplan]').forEach(r=>r.checked=r.value===S.plan);try{onb.showModal()}catch(e){onb.setAttribute('open','')}}
function closeOnb(){S.onb=1;save();try{onb.close()}catch(e){onb.removeAttribute('open')}}
$('#onb-next').addEventListener('click',()=>{if(ostep<2)return onbShow(ostep+1);const p=(document.querySelector('input[name=onbplan]:checked')||{}).value||S.plan;if(p!==S.plan)switchPlan(p);closeOnb();toast('Tudo pronto! Toque em "Começar leitura".')});
$('#onb-back').addEventListener('click',()=>onbShow(Math.max(0,ostep-1)));
$('#onb-skip').addEventListener('click',closeOnb);
onb.addEventListener('cancel',()=>{S.onb=1;save()});
$('#show-onb').addEventListener('click',openOnb);
if(!S.onb){if(Object.keys(S.read).length||Object.keys(S.notes).length){S.onb=1;save()}else setTimeout(openOnb,500)}

{const q=$('#q'),mq=matchMedia('(max-width:400px)'),f=()=>{q.placeholder=mq.matches?'Buscar livro ou tema':'Buscar livro, personagem ou tema'};f();mq.addEventListener&&mq.addEventListener('change',f)}

/* Versículo do dia: cartão na tela inicial e aviso ao abrir (uma vez por dia, depois da boas-vindas) */
{
const VD=window.VERSOS||[];
if(VD.length){
  const hoje=new Date(),doy=Math.floor((Date.UTC(hoje.getFullYear(),hoje.getMonth(),hoje.getDate())-Date.UTC(hoje.getFullYear(),0,0))/864e5);
  let off=0;const vcur=()=>VD[(doy+off)%VD.length];
  const txt=v=>'“'+v[1]+'” — '+v[0];
  const fill=()=>{const v=vcur();$('#vd-text').textContent=v[1];$('#vd-ref').textContent=v[0];$('#vdm-text').textContent=v[1];$('#vdm-ref').textContent=v[0]};
  fill();
  $('#vd-share').addEventListener('click',()=>share(txt(vcur())));
  $('#vd-copy').addEventListener('click',()=>{(navigator.clipboard?navigator.clipboard.writeText(txt(vcur())):Promise.reject()).then(()=>toast('Versículo copiado.')).catch(()=>toast('Não foi possível copiar aqui.'))});
  $('#vd-next').addEventListener('click',()=>{off++;fill()});
  const dlg=$('#vdia');
  const fecha=()=>{S.vd=ymd(hoje);save();try{dlg.close()}catch(e){dlg.removeAttribute('open')}};
  $('#vdm-ok').addEventListener('click',fecha);
  $('#vdm-share').addEventListener('click',()=>share(txt(vcur())));
  dlg.addEventListener('cancel',()=>{S.vd=ymd(hoje);save()});
  dlg.addEventListener('click',e=>{if(e.target===dlg)fecha()});
  if(S.onb&&S.vd!==ymd(hoje))setTimeout(()=>{if(!document.querySelector('dialog[open]')){try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}}},700);
}
}

/* Pede ao navegador para não apagar os dados do app e recarrega quando há versão nova */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
/* Contagem anônima de uso: um código aleatório, no máximo uma vez por dia. Não envia nome, PIN nem anotações. */
try{
  let iid=localStorage.getItem('bdcj.iid');if(!iid){iid=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem('bdcj.iid',iid)}
  const hoje=new Date().toDateString();
  if(localStorage.getItem('bdcj.ping')!==hoje&&navigator.onLine&&location.protocol==='https:'){localStorage.setItem('bdcj.ping',hoje);fetch(URL_PADRAO+'?ping='+iid+'&v=11',{mode:'no-cors'}).catch(()=>{})}
}catch(e){}
try{if('serviceWorker' in navigator&&navigator.serviceWorker.controller){let rl=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rl)return;rl=true;toast('App atualizado. Recarregando...',[],2500);setTimeout(()=>location.reload(),1200)})}}catch(e){}

syncUI();syncSet();lookUI();applyLook();all();
if(on()){pull()}
}
