/* Корпус 13 / Ночная вахта. The host owns the simulation. Separate local
   tabs and PeerJS transports use the very same input and state protocol. */
(()=>{
'use strict';
const base=new URL('.',document.currentScript?.src||location.href);
const $url=(name)=>new URL(name,base).href;
function site(s){
 try{const u=new URL(String(s||''));if(!u.username&&!u.password&&(u.protocol==='https:'||u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)))return u.origin}catch{}return ''
}
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('k13.link.'+key))??fallback}catch{return fallback}};
const write=(key,data)=>{try{localStorage.setItem('k13.link.'+key,JSON.stringify(data))}catch{}};
const clean=(s,n=16)=>typeof s==='string'?s.replace(/[^\p{L}\p{N}_.!?+\- ]/gu,'').trim().slice(0,n):'';
const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t)%60).padStart(2,'0');
const rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>'23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[x%32]).join('');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const delay=(s,fn)=>setTimeout(fn,s);
const modeNames=['Побег вместе','Игрок-смотритель','Две команды 2 × 2','Предатель'];
const explain=[
'Включите все три рубильника. Доберитесь до южной двери всей уцелевшей группой. Приятеля можно поднять за 24 секунды.',
'Хозяин комнаты играет за смотрителя. Студентам нужно подать питание на все три щитка и уйти к южному выходу. Смотритель ловит при касании и умеет делать рывки.',
'Две команды собирают питание параллельно. Каждой нужны все три щитка. Победит команда, которая первой добежит до выхода. Поднимать и снабжать можно только своих.',
'Одному тайно достанется роль предателя. Он может обесточить щиток или поднять тревогу. Найдите предателя и постарайтесь сбежать хотя бы вдвоём. Нужно от трёх участников.'
];
const shades=['#76f1d0','#ffc476','#9ac6ff','#f2a4e7'], bands=['#6ff6d9','#ffb56a'];
const point=(x,y)=>({x:x+.5,y:y+.5});
const W=35,H=25, door=point(17,23), boxes=[point(3,3),point(31,3),point(4,20)], cells=[point(13,11),point(30,21),point(18,3),point(10,6),point(23,16)];
const grid=Array.from({length:H},(_,y)=>Array.from({length:W},(_,x)=>x===0||y===0||x===W-1||y===H-1?1:0));
function bar(x,y,w,h,t=1){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)grid[j][i]=t}
for(const x of [11,23]){
 bar(x,1,1,3);bar(x,6,1,4);bar(x,15,1,4);bar(x,21,1,3);
}
for(const y of [9,15]){
 bar(1,y,4,1);bar(7,y,5,1);bar(14,y,2,1);bar(19,y,2,1);bar(23,y,5,1);bar(30,y,4,1)
}
for(const [x,y,w,h,t] of [
 [2,6,5,1,2],[8,2,1,4,2],[5,4,1,1,3],[14,2,1,4,4],[20,4,1,3,4],[16,7,3,1,3],
 [26,3,1,4,4],[29,6,4,1,4],[29,2,1,1,3],[2,11,2,1,2],[8,12,2,1,3],[24,12,2,1,3],[31,13,2,1,2],
 [2,17,5,1,4],[8,19,1,4,2],[3,22,3,1,2],[14,17,2,1,3],[19,17,2,1,3],[13,20,1,3,2],[21,20,1,3,2],
 [25,17,3,1,2],[31,17,2,1,2],[26,20,1,3,4],[29,19,4,1,2],[16,12,3,1,5]
])bar(x,y,w,h,t);
const solid=(x,y)=>grid[Math.floor(y)]?.[Math.floor(x)]!==0;
function clear(a,b){
 const n=Math.ceil(len(a,b)*5);
 for(let i=1;i<n;i++)if(solid(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
 return true
}
function move(a,x,y,ghost=false){
 const ok=(i,j)=>ghost||![[-.25,-.25],[.25,-.25],[-.25,.25],[.25,.25]].some(([u,v])=>solid(i+u,j+v));
 if(x||y)a.f=Math.atan2(y,x);
 const n=Math.ceil(Math.max(Math.abs(x),Math.abs(y))/.12);
 for(let k=0;k<n;k++){
   let i=clamp(a.x+x/n,1.3,W-1.3),j=clamp(a.y+y/n,1.3,H-1.3);
   if(ok(i,a.y))a.x=i;if(ok(a.x,j))a.y=j
 }
}
// Cardinal BFS. Reconstruct waypoints and cut corners where clearance allows.
function path(a,b){
 const start=Math.floor(a.y)*W+Math.floor(a.x),end=Math.floor(b.y)*W+Math.floor(b.x);
 const q=[start],came=[];came[start]=-1;
 for(let i=0;i<q.length;i++){
   let p=q[i];if(p===end)break;
   for(const v of [p-1,p+1,p+W,p-W])if(came[v]===undefined&&grid[Math.floor(v/W)]?.[v%W]===0){
    came[v]=p;q.push(v)
   }
 }
 const list=[];
 if(came[end]!==undefined)for(let v=end;v!==start;v=came[v])list.push(point(v%W,Math.floor(v/W)));
 return list.reverse()
}
const count=n=>Number(!!(n&1))+Number(!!(n&2))+Number(!!(n&4));
const record=(m,s)=>{
 const mode=clean(m,32); if(!mode||!Number.isFinite(s)||s<1||s>86400)return;
 let b=best(read('mine',[]));write('mine',best([...b,{mode,seconds:Math.ceil(s),nick:'Я'}]));
};
function best(rows){
 let out=[],kinds=new Map(),seen=new Set();
 if(!Array.isArray(rows))return out;
 for(const r of rows.slice(0,600).filter(r=>r&&Number.isInteger(r.seconds)&&r.seconds>0&&r.seconds<=86400).sort((a,b)=>a.seconds-b.seconds)){
  const nick=clean(r.nick),mode=clean(r.mode,32),id=mode+'|'+nick;
  if(!mode||!nick||seen.has(id)||(kinds.get(mode)||0)>=10)continue;
  seen.add(id);kinds.set(mode,(kinds.get(mode)||0)+1);out.push({nick,mode,seconds:r.seconds});if(out.length>=100)break
 }
 return out
}
let dep=null,current=null;
function peerLib(){
 if(window.Peer)return Promise.resolve(window.Peer);
 if(!dep)dep=new Promise((ok,no)=>{
  const t=document.createElement('script');t.src=$url('peer13.js?v=13');
  t.onload=()=>window.Peer?ok(window.Peer):no();t.onerror=()=>{dep=null;no()};document.head.append(t)
 });
 return dep
}
const peerOptions={debug:0};
function open({exit,sound,muted,award,board=false}={}){
 if(current)current();
 const el=document.createElement('section');
 el.id='lk13';el.innerHTML=`
 <canvas id="lCanvas" aria-hidden="true"></canvas>
 <div class="lu" hidden>
  <div id="lTop">
   <div class="goal"><div class="meter" id="lRole"></div><b id="lGoal"></b><div id="lTeam"></div><span id="lTicks"></span></div>
   <div id="lCtrl"><button id="lMic" hidden>Микр.</button><button id="lShowMap">Карта</button><button id="lQuit">Выйти</button></div>
  </div>
  <canvas id="lMap" hidden width="420" height="300"></canvas><div id="lCaption" hidden></div><div id="lAlert" hidden></div>
  <div id="lBottom">
   <div class="controls">WASD / стрелки · движение<br>Shift · бег &nbsp; M · карта<br>Подойди к цели и нажми E</div>
   <div id="lPad"><i></i></div>
   <div id="lCmd"><button id="lTea" data-act="tea">B · Чай</button><button id="lDo" data-act="act">E · Действие</button><button id="lFire" data-act="fire">F · Вспышка</button>
    <button id="lGive" data-act="give">G · Отдать</button><button id="lRun">Бег</button></div>
  </div>
 </div>
 <div class="sh"><div id="lPane" role="dialog" aria-modal="true" aria-label="Ночная вахта"></div></div>`;
 document.body.append(el);
 const $=s=>el.querySelector(s),pane=$('#lPane'),hud=$('.lu'),canvas=$('#lCanvas'),ctx=canvas.getContext('2d'),map=$('#lMap'),mc=map.getContext('2d');
 const text=(s,t)=>{const a=$(s);if(a&&a.textContent!==t)a.textContent=t};
 const fx=n=>{if(!muted?.())sound?.effect?.(n)};
 const earn=k=>{try{award?.(k,1)}catch{}};
 const show=(label,title,body,close=menu)=>{
  $('.sh').hidden=false;pane.innerHTML='<button class="lx" id="lClose" aria-label="Назад">×</button><div class="over">13 / '+label+'</div><h2>'+title+'</h2>'+body;pane.scrollTop=0;$('#lClose').onclick=close
 };
 const sheet=()=>$('.sh').hidden;
 if(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches)hud.classList.add('lua');
 let gone=false,phase='menu',epoch=0,net='cloud',ownURL=read('server',''),socket=null,room='',nick=clean(read('name',''))||'Студент '+rand(2),choice=0,host=false,uid='',peer=null,chan=null,conn=new Map(),friends=[],deal=null,sim=null,view=null,role='',keys=new Set(),pending=[],joy=[0,0],runner=false,ptr=-1;
 let id=0,alarm=0,served=0,beat=0,sendAt=0,seq=0,noted=0,lastSent={},motion=new Map(),track=null,asking=false,voice=new Map(),calls=new Map(),scores=null,quiz=0;
 const web=()=>net!=='tabs',now=()=>performance.now(),alive=e=>!gone&&epoch===e;
 function status(msg){text('#lStatus',msg)}
 function notice(t,sec=2.4){text('#lCaption',t);$('#lCaption').hidden=false;noted=now()+sec*1000}
 function disconnect(){
   epoch++;clearTimeout(alarm);clearInterval(beat);micOff(false);remoteOff();
   if(chan){chan.close();chan=null}if(socket){socket.close();socket=null}
   for(const c of conn.values())c.close();conn.clear();peer?.destroy();peer=null;
   scores?.();scores=null;friends=[];view=null;sim=null;deal=null;served=0;motion.clear();lastSent={};
   host=false;uid='';room='';role='';phase='menu';hud.hidden=true;map.hidden=true;clearInput()
 }
 function leave(going=false){
  if(room&&phase!=='error'){if(host)broadcast({t:'end'});else uplink({t:'bye'})}
  disconnect();if(!going)menu()
 }
 function destroy(){
   if(gone)return;gone=true;leave(true);current=null;pcmContext?.close().catch(()=>{});pcmContext=null;
   removeEventListener('keydown',down,true);removeEventListener('keyup',up,true);removeEventListener('blur',blur);
   removeEventListener('resize',resize);removeEventListener('pagehide',destroy);document.removeEventListener('visibilitychange',focusChanged);
   cancelAnimationFrame(id);el.remove()
 }
 current=destroy;
 function quit(){destroy();exit?.()}
 function fail(msg){
  disconnect();phase='error';show('Связь','Эфир прерван','<p id="lFail"></p><button class="lp lw" id="lRetry">К подключению</button>');text('#lFail',msg);$('#lRetry').onclick=menu
 }
 function menu(){
  disconnect();
  show('Ночная вахта · 2–4 игрока','Братство студентов',`
    <div class="line"><label class="ln">Позывной<input id="lNick" value="${nick}" maxlength="16" spellcheck="false"></label>
    <label class="ln">Соединение<select id="lNet"><option value="cloud">Интернет</option><option value="tabs">Вкладки</option><option value="own">Сервер</option></select></label></div>
    <label class="ln" id="lOwn" hidden>Адрес HTTPS-сервера<input type="url" id="lURL" placeholder="https://example.org"></label>
    <p class="m" id="lTransport"></p><div class="sep"></div>
    <label class="ln">Новая комната<select id="lMode">${modeNames.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')}</select></label>
    <p id="lAbout"></p>
    <button class="lw lp" id="lCreate">Создать комнату</button>
    <div class="line"><label class="ln">Код друга<input id="lCode" maxlength="14" placeholder="XXXXXXXXXX" spellcheck="false" autocapitalize="characters" autocomplete="off"></label><button class="tight" id="lJoin">Войти</button></div>
    <p class="m err" id="lStatus"></p><div class="sep"></div>
    <button id="lBoard" class="small">Таблица рекордов</button>
    <button class="small" id="lHome">В меню</button>`,quit);
  const channel=$('#lNet'),mode=$('#lMode');channel.value=net;mode.value=choice;$('#lURL').value=site(ownURL);
  channel.onchange=()=>{
   net=channel.value;
   $('#lOwn').hidden=net!=='own';
   text('#lTransport',net==='own'?'Свой сервер. Он передаёт игровые данные и голос при включённом микрофоне. Доступ к общей таблице через этот же адрес. Используй только доверенный сервер.':web()?'Комната по коду через PeerJS и WebRTC. Участники могут видеть сетевой адрес друг друга. Микрофон включается вручную. Не публикуй код.':'Открой игру ещё в одной вкладке того же браузера, выбери «Вкладки» и введи код. Для 2–4 вкладок, без микрофона и внешних сервисов.')
  };
  mode.onchange=()=>{choice=+mode.value;text('#lAbout',explain[choice])};channel.onchange();mode.onchange();
  function name(){
   nick=clean($('#lNick').value)||nick;write('name',nick);
   if(net==='own'){ownURL=site($('#lURL').value);if(!ownURL){status('Укажи доверенный сервер через https://');return false}write('server',ownURL)}
   return true
  }
  $('#lCreate').onclick=()=>{if(name())connect(true,rand(10))};
  $('#lJoin').onclick=()=>{
    if(!name())return;const key=$('#lCode').value.toUpperCase().replace(/[- ]/g,'');
    if(!/^[A-HJ-NP-Z2-9]{10}$/.test(key))return status('Проверь код. В нём 10 латинских букв и цифр от 2 до 9.');
    connect(false,key)
  };
  $('#lCode').onkeydown=e=>{if(e.key==='Enter')$('#lJoin').click()};
  $('#lHome').onclick=quit;$('#lBoard').onclick=()=>{if(name())leaderboard()}
 }
 const hostId=()=> 'k13shift13-'+room;
 function send(to,data){
  if(net==='own'){if(socket?.readyState===1&&socket.bufferedAmount<128000)socket.send(JSON.stringify({to,data}));return}
  if(!web()){chan?.postMessage({from:uid,to,data});return}
  const c=conn.get(to);if(c?.open&&(c.dataChannel?.bufferedAmount||0)<100000)try{c.send(data)}catch{}
 }
 const uplink=o=>send(hostId(),o);
 function broadcast(o){for(const f of friends)if(f.id!==uid)send(f.id,o)}
 function link(c,mark){
  const who=c.peer;
  if((host&&(conn.size>=6||!/^[A-Za-z0-9-]{4,60}$/.test(who)))||conn.has(who)){c.close();return}
  conn.set(who,c);
  c.on('open',()=>{if(!alive(mark))return;if(!host)hello()});
  c.on('data',data=>{if(alive(mark)&&conn.get(who)===c)receive(who,data)});
  function closed(){
   if(!alive(mark)||conn.get(who)!==c)return;
   conn.delete(who);if(host)lost(who);else fail('Создатель комнаты отключился. Создай новую игру или войди снова.')
  }
  c.on('close',closed);c.on('error',closed);
  if(host)delay(11000,()=>{if(alive(mark)&&!byId(who)){c.close();if(conn.get(who)===c)conn.delete(who)}})
 }
 async function connect(create,key){
  disconnect();phase='connect';host=create;room=key;uid=host?hostId():'student-'+rand(14);
  const mark=epoch;
  show('Ночная вахта',create?'Создаём комнату':'Ищем комнату','<p id="lStatus">Устанавливаем соединение…</p><button class="lw" id="lCancel">Отмена</button>',()=>leave());
  $('#lCancel').onclick=()=>leave();
  alarm=delay(web()?21000:4000,()=>{if(alive(mark))fail(web()?'Нет ответа от комнаты. Проверь код и доступность сети PeerJS, затем повтори попытку.':'Открой комнату в другой вкладке в режиме «Вкладки» и проверь код.')});
  if(net==='own'){
    try{
       const u=new URL('/play',ownURL);u.protocol=u.protocol==='https:'?'wss:':'ws:';
       socket=new WebSocket(u);
       socket.onopen=()=>{if(alive(mark))socket.send(JSON.stringify({room,uid,create}))};
       socket.onmessage=({data})=>{
        if(!alive(mark)||typeof data!=='string'||data.length>16000)return;
        let msg;try{msg=JSON.parse(data)}catch{return}
        if(msg?.type==='ready'){if(host)created();else hello()}
        else if(msg?.type==='lost'){if(host)lost(msg.id);else fail('Комната закрыта хозяином.')}
        else if(msg?.type==='busy')fail('Проверь код. Комната заполнена или уже закрыта.');
        else if(msg?.data?.t==='voice')hearPCM(msg.from,msg.data.audio);
        else if(msg?.from)receive(msg.from,msg.data)
       };
       socket.onclose=()=>{if(alive(mark))fail('Сервер закрыл подключение. Проверь адрес и связь.')}
    }catch{fail('Не удалось подключиться к этому серверу. Проверь адрес.')}
  }else if(web()){
   try{
    const Peer=await peerLib();if(!alive(mark))return;
    if(!window.RTCPeerConnection)return fail('Этот браузер не поддерживает WebRTC. Выбери «Вкладки».');
    peer=new Peer(uid,peerOptions);
    peer.on('open',()=>{
     if(!alive(mark))return;
     if(create)created();else link(peer.connect(hostId(),{serialization:'json',reliable:true}),mark)
    });
    peer.on('connection',c=>{if(alive(mark)&&host)link(c,mark);else c.close()});
    peer.on('call',call=>{if(alive(mark)&&byId(call.peer)&&phase==='play')incoming(call);else call.close()});
    peer.on('error',err=>{
     if(!alive(mark))return;
     if(phase==='connect'||peer?.destroyed)fail(err.type==='peer-unavailable'?'Комнаты нет в сети. Проверь код и попроси друга дождаться тебя в лобби.':'Не удалось подключиться к PeerJS. Попробуй другую сеть или две вкладки.');
     else if(phase==='play')notice('Проверь интернет. Не все подключения доступны.')
    })
   }catch{if(alive(mark))fail('Не загрузился модуль сети PeerJS. Обнови страницу или выбери две вкладки.')}
  }else{
   if(!window.BroadcastChannel)return fail('Этот браузер не поддерживает связь между вкладками.');
   chan=new BroadcastChannel('k13-tabs-'+room);
   chan.onmessage=e=>{if(e.data?.to===uid&&alive(mark))receive(e.data.from,e.data.data)};
   if(create)created();else hello()
  }
  if(alive(mark))beat=setInterval(tick,1000/30)
 }
 function hello(){uplink({t:'hello',name:nick})}
 const byId=id=>friends.find(v=>v.id===id);
 function created(){
  clearTimeout(alarm);friends=[{id:uid,nick,slot:0,ready:true}];lobby()
 }
 function lobby(){
  phase='lobby';clearTimeout(alarm);micOff(false);remoteOff();sim=null;view=null;deal=null;hud.hidden=true;clearInput();motion.clear();
  show('Вахта / '+(net==='own'?'Сервер':web()?'Интернет':'Вкладки'),modeNames[choice],`
   <div class="pin"><b>${room}</b><button id="lCopy" class="small">Копировать</button></div>
   <p class="m">Передай код друзьям. Они должны выбрать тот же тип соединения и нажать «Войти». Оставь вкладку хозяина открытой.</p>
   <div id="lRoster"></div><p>${explain[choice]}</p>
   <p class="m">Вспышка оглушает врага на три секунды. G — отдать заряд. B — передать чай товарищу рядом или выпить в одиночку, чтобы восстановить силы. Призраки замедляют смотрителя. ${web()?'Если включить микрофон, тебя слышат все рядом, включая игрока-смотрителя.':''}</p>
   <p class="m err" id="lStatus"></p>
   <button id="lReady" class="lw lp"></button><button class="lw" id="lLeave">Покинуть комнату</button>`,()=>leave());
  $('#lCopy').onclick=async()=>{try{await navigator.clipboard.writeText(room);text('#lCopy','Готово')}catch{status('Скопируй код вручную.');const range=document.createRange();range.selectNodeContents($('.pin b'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range)}};
  $('#lLeave').onclick=()=>leave();
  $('#lReady').onclick=()=>{preparePCM();if(host)start();else uplink({t:'ready'})};
  roster()
 }
 function roster(){
  if(phase!=='lobby')return;
  $('#lRoster').innerHTML=friends.map(v=>'<div class="row"><i style="background:'+shades[v.slot]+'"></i><span>'+v.nick+(v.id===uid?' · ты':'')+'</span><b class="tag">'+(v.slot===0?'ХОЗЯИН':v.ready?'ГОТОВ':'ЖДЁМ')+'</b></div>').join('');
  let n=choice===3?3:choice===2?4:2;
  if(host){
   const enough=friends.length>=n,ready=friends.every(v=>v.ready);
   status(!enough?'Нужно игроков — '+n+'. В комнате — '+friends.length+'.':!ready?'Пусть каждый нажмёт «Готов».':'Все в сборе!');
   $('#lReady').disabled=!ready||!enough;text('#lReady','Начать матч')
  }else{
    text('#lReady',byId(uid)?.ready?'Отменить готовность':'Готов');
    status(byId(uid)?.ready?'Ждём старта от хозяина комнаты.':'')
  }
 }
 function distribute(){
  broadcast({t:'lobby',mode:choice,list:friends});roster()
 }
 function lost(who){
  if(!byId(who))return;
  friends=friends.filter(f=>f.id!==who);voice.get(who)?.close();calls.get(who)?.close();
  if(phase==='lobby'){distribute();return}
  if(phase==='play'&&sim){
    const p=sim.ps.find(v=>v.id===who);if(p){p.dead=true;p.left=true;p.down=0;const b=sim.ps.filter(v=>!v.left);
     if(b.length<2||(choice===3&&who===deal.spy))finish(-1,'Участник отключился. Соберитесь снова.');
     else announce(p.nick+' потерял связь.','map')}
  }
 }
 function receive(who,o){
  if(typeof who!=='string'||!o||typeof o!=='object'||who===uid||(!host&&who!==hostId()))return;
  if(host){
   let friend=byId(who);
   if(o.t==='hello'&&!friend){
    if(!/^student-[A-Z2-9]{14}$/.test(who)||friends.length>=4||phase!=='lobby')return send(who,{t:'busy'});
    const slot=[0,1,2,3].find(v=>!friends.some(f=>f.slot===v));
    friend={id:who,nick:clean(o.name)||'Студент '+slot,slot,ready:false};friends.push(friend);friends.sort((a,b)=>a.slot-b.slot);
    lastSent[who]=now();distribute();return
   }
   if(!friend)return;
   lastSent[who]=now();
   if(o.t==='bye'){lost(who);return}
   if(o.t==='ready'&&phase==='lobby'){friend.ready=!friend.ready;distribute();return}
   if(o.t==='in'&&phase==='play'&&deal){
    const c=deal.inputs.get(who);
    if(!c||!Number.isFinite(o.x)||!Number.isFinite(o.y))return;
    c.x=clamp(o.x,-1,1);c.y=clamp(o.y,-1,1);c.run=!!o.run;c.last=now();
    if(Array.isArray(o.a))for(const a of o.a.slice(0,3))if(['act','give','fire','tea'].includes(a)&&c.a.length<4)c.a.push(a)
   }
   return
  }
  served=now();
  if(o.t==='end')return fail('Хозяин закрыл комнату.');
  if(o.t==='busy')return fail('Матч уже идёт или все четыре места заняты.');
  if(o.t==='lobby'&&Array.isArray(o.list)&&modeNames[o.mode]){
    const f=o.list.slice(0,4).filter(v=>v&&Number.isInteger(v.slot)&&shades[v.slot]&&typeof v.id==='string'&&/^[A-Za-z0-9-]{4,60}$/.test(v.id)).map(v=>({id:v.id,slot:v.slot,ready:!!v.ready,nick:clean(v.nick)}));
    if(!f.some(v=>v.id===uid))return;
    friends=f;choice=Number(o.mode);if(phase!=='lobby')lobby();else roster()
  }
  if(o.t==='begin'&&phase==='lobby'&&typeof o.spy==='boolean'&&validView(o.state)){playing(o.spy,o.state);return}
  if(o.t==='finish'&&phase==='play'&&validView(o.state)){view=o.state;result(o.winner,clean(o.reason,120),clean(o.spyNick));return}
  if(phase!=='play')return;
  if(o.t==='world'&&validView(o.state))view=o.state;
  if(o.t==='tell'){notice(clean(o.msg,110));if(['unlock','pick','burst','dazed','map','chase','escape','caught','ring','start'].includes(o.fx))fx(o.fx)}
  if(o.t==='prize'&&['netSave','netGive','netGhost','netBetray','netCatch','netPower'].includes(o.k))earn(o.k)
 }
 function validView(q){
  if(!q||!Number.isFinite(q.t)||!Array.isArray(q.ps)||!Array.isArray(q.masks)||!Array.isArray(q.bat)||q.ps.length>4||!q.ps.some(v=>v?.id===uid))return false;
  return [q.ai,...q.ps].every(v=>v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.f)&&typeof v.nick==='string'&&v.nick.length<=18)
 }
 function prize(p,k){if(p.id===uid)earn(k);else if(p.id)send(p.id,{t:'prize',k})}
 function tell(p,msg,sfx){if(p.id===uid){notice(msg);if(sfx)fx(sfx)}else if(p.id)send(p.id,{t:'tell',msg,fx:sfx})}
 function announce(msg,sfx){broadcast({t:'tell',msg,fx:sfx});notice(msg);if(sfx)fx(sfx)}
 function start(){
  if(!host||phase!=='lobby'||$('#lReady').disabled)return;
  const ps=friends.map((v,i)=>({...v,...point([16,18,15,19][i],i<2?21:22),team:choice===2?i%2:0,
    f:-Math.PI/2,dead:false,down:0,run:false,left:false,energy:5,charge:2,tea:1,cd:0,flash:0,guard:3,stun:0,dash:0,ghost:0,
    hunter:choice===1&&i===0,dist:0,moves:0,actCD:0}));
  if(choice===1)Object.assign(ps[0],point(17,2),{f:Math.PI/2});
  const spy=choice===3?ps[Math.floor(Math.random()*ps.length)].id:'';
  deal={spy,inputs:new Map(ps.map(p=>[p.id,{x:0,y:0,a:[],last:0}])),route:[],plan:0,sabotage:0,noise:'',alarm:0,finish:0,clock:now(),tx:0};
  sim={t:210,ps,ai:{...point(17,2),nick:'Смотритель',hunter:true,f:1.55,stun:0,dash:0,flash:0,guard:0},masks:[0,0],bat:cells.map(()=>0),leak:0};
  for(const p of ps)if(p.id!==uid)send(p.id,{t:'begin',spy:p.id===spy,state:sim});
  playing(uid===spy,sim)
 }
 const player=()=>view?.ps.find(p=>p.id===uid);
 const watcher=q=>choice===1?q.ps.find(v=>v.hunter):q.ai;
 const free=p=>!p.dead&&!p.down&&!p.hunter;
 const canTouch=(a,b,r=1.55)=>len(a,b)<=r&&clear(a,b);
 function playing(isSpy,state){
  phase='play';view=state;motion.clear();clearInput();role=isSpy?'spy':player().hunter?'hunter':'student';
  $('.sh').hidden=true;hud.hidden=false;map.hidden=true;$('#lShowMap').classList.remove('on');$('#lMic').hidden=!web();$('#lCaption').hidden=true;
  notice(isSpy?'Тайная роль — предатель. Сорви питание, когда никто не видит.':role==='hunter'?'Лови студентов касанием. F — рывок.':choice===2?'Твоя команда — '+(player().team?'янтарная':'бирюзовая')+'.':choice===3?'Среди вас есть предатель. Уходите вдвоём!':'Найди три щитка с цифрами. Включай их кнопкой E.',5);
  sendAt=0;fx('start');earn('netPlay');updateHUD()
 }
 function nearest(p,q,down){
  const list=q.ps.filter(v=>v!==p&&!v.dead&&!v.hunter&&p.team===v.team&&!!v.down===down&&canTouch(p,v,1.8));
  return list.sort((a,b)=>len(a,p)-len(b,p))[0]
 }
 function actionHint(p,q,spy){
  if(p.dead)return 'Подлети к смотрителю и нажми F';
  if(p.down)return 'Тебя могут поднять · '+Math.ceil(p.down)+' с';
  if(p.hunter)return '';
  const patient=nearest(p,q,true);if(patient)return 'E · Поднять · '+patient.nick;
  const n=boxes.findIndex(b=>canTouch(p,b));
  if(n>=0){
    if(!(q.masks[p.team]&(1<<n)))return 'E · Включить щиток № '+(n+1);
    if(spy)return 'E · Отключить питание';
    return 'Щиток № '+(n+1)+' включён'
  }
  if(canTouch(p,door,2.1)){
    if(q.masks[p.team]!==7)return 'Сначала нужны три щитка';
    if(choice===3)return 'Соберитесь вдвоём у двери';
    return choice===2?'Выход открыт!':'Дождись товарищей у двери'
  }
  if(nearest(p,q,false))return 'G · Заряд   /   B · Чай';
  return ''
 }
 function interact(p,a){
  if(p.down)return;
  const h=watcher(sim),spy=p.id===deal.spy;
  if(p.dead){
   if(a==='fire'&&!p.ghost){
     if(len(p,h)>3.6)return tell(p,'Подлети ближе к смотрителю.');
     p.ghost=14;h.stun=Math.max(h.stun,1.7);p.flash=.5;prize(p,'netGhost');announce('Призрак замедлил смотрителя!','dazed')
   }
   return
  }
  if(p.hunter){
   if(a==='fire'&&p.cd<=0&&p.stun<=0){p.dash=.75;p.cd=7;announce('Смотритель делает рывок!','chase')}
   if(a==='act'&&p.actCD<=0){p.actCD=13;sim.leak=3;tell(p,'Метки видны на карте 3 секунды.','map');if(p.id===uid)map.hidden=false}
   return
  }
  if(a==='tea'){
   if(!p.tea)return tell(p,'Термос пуст.');
   const v=nearest(p,sim,false);
   if(v){
     if(v.tea>=3)return tell(p,'Термос товарища полон.');
     p.tea--;v.tea++;prize(p,'netGive');tell(p,'Передал чай · '+v.nick,'pick');tell(v,p.nick+' поделился горячим чаем.','pick')
   }else if(p.energy<4.75){
     p.tea--;p.energy=5;p.tired=false;tell(p,'Горячий чай восстановил силы.','escape')
   }else tell(p,'Сил хватает. Сбереги чай для товарища.');
   return
  }
  if(a==='give'){
   let v=nearest(p,sim,false);
   if(!v||p.charge<=0||v.charge>=5)return tell(p,'Нужен заряд и товарищ рядом. Максимум — 5 зарядов.');
   p.charge--;v.charge++;tell(p,'Заряд передан.','pick');tell(v,p.nick+' поделился зарядом.','pick');prize(p,'netGive');return
  }
  if(a==='fire'){
   if(p.cd>0)return;
   if(!p.charge)return tell(p,'Найди батарейку или попроси заряд.');
   p.charge--;p.flash=.38;p.cd=2.7;
   if(canTouch(p,h,5.1)){h.stun=Math.max(h.stun,3);h.dash=0;announce('Смотритель ослепл на 3 секунды.','burst')}
   else tell(p,'Слишком далеко или мешает стена.','burst');
   return
  }
  if(a!=='act'||p.actCD>0)return;
  p.actCD=.3;
  const v=nearest(p,sim,true);
  if(v){v.down=0;v.guard=4;v.energy=5;prize(p,'netSave');announce(v.nick+' снова на ногах!','escape');return}
  const i=boxes.findIndex(b=>canTouch(p,b));
  if(i>=0&&!(sim.masks[p.team]&(1<<i))){
   sim.masks[p.team]|=1<<i;p.moves++;prize(p,'netPower');
   const side=choice===2?(p.team?'Янтарные':'Бирюзовые'):'Корпус';
   announce(side+' · щиток № '+(i+1)+' включён. '+(sim.masks[p.team]===7?'К южной двери!':''),'unlock');
   return
  }
  if(spy){
    if(deal.sabotage>0)return tell(p,'Диверсия доступна через '+Math.ceil(deal.sabotage)+' с.');
    deal.sabotage=16;prize(p,'netBetray');
    if(i>=0){sim.masks[0]&=~(1<<i);announce('Диверсия! Обесточен щиток № '+(i+1)+'.','ring')}
    else{deal.alarm=7;announce('Сирена! Смотритель бежит быстрее.','ring')}
    return
  }
  tell(p,actionHint(p,sim,false)||'Подойди к щитку или раненому товарищу.')
 }
 function chase(h,dt){
  if(h.stun>0)return;
  const options=sim.ps.filter(p=>free(p)&&!p.guard&&p.id!==deal.spy);
  if(!options.length)return;
  const target=options.sort((a,b)=>(len(a,h)-a.run*2.4)-(len(b,h)-b.run*2.4))[0];
  if((deal.plan-=dt)<=0){deal.plan=.36;deal.route=path(h,target)}
  if(deal.route.length&&len(h,deal.route[0])<.17)deal.route.shift();
  const goal=clear(h,target)&&len(h,target)<2.9?target:deal.route[0]||target;
  const v=(deal.alarm>0?4.65:2.55+(210-sim.t)*.003)*dt/Math.max(.05,len(h,goal));
  move(h,(goal.x-h.x)*v,(goal.y-h.y)*v)
 }
 function simulate(dt){
  const s=sim,h=watcher(s);
  s.t=Math.max(0,s.t-dt);s.leak=Math.max(0,s.leak-dt);deal.sabotage=Math.max(0,deal.sabotage-dt);deal.alarm=Math.max(0,deal.alarm-dt);
  s.bat=s.bat.map(t=>Math.max(0,t-dt));if(choice!==1)s.ai.stun=Math.max(0,s.ai.stun-dt);
  for(const p of s.ps){
    if(p.left)continue;
    for(const k of ['stun','dash','cd','guard','flash','ghost','actCD'])p[k]=Math.max(0,p[k]-dt);
    if(p.down>0){
      p.down=Math.max(0,p.down-dt);
      if(!p.down){p.dead=true;announce(p.nick+' стал призраком.','map')}
    }
    const it=deal.inputs.get(p.id);
    for(const a of it.a.splice(0))interact(p,a);
    p.run=false;
    if(p.down||p.stun||it.last<now()-550)continue;
    const r=Math.hypot(it.x,it.y);
    p.run=!!it.run&&p.energy>.03&&r>.05&&!p.dead&&!p.hunter&&!p.tired;
    p.energy=clamp(p.energy+(p.run?-1:.58)*dt,0,5);
    if(p.energy<.05)p.tired=true;
    if(p.energy>1.3)p.tired=false;
    const speed=p.dead?5.8:p.hunter?(p.dash?8.2:3.88):p.run?5.75:3.32;
    const factor=speed*dt/Math.max(1,r);move(p,it.x*factor,it.y*factor,p.dead);
    if(p.run)p.dist+=speed*dt;
    if(free(p)&&p.charge<5)for(let i=0;i<cells.length;i++)if(!s.bat[i]&&canTouch(p,cells[i],.8)){
       p.charge++;s.bat[i]=19;tell(p,'Подобран заряд вспышки.','pick')
    }
  }
  if(choice!==1)chase(h,dt);
  for(const p of s.ps)if(!h.stun&&!p.guard&&free(p)&&p.id!==deal.spy&&canTouch(p,h,.82)){
    p.down=24;h.stun=1.45;if(h.id)prize(h,'netCatch');announce(p.nick+' пойман! Подойди и нажми E.','caught')
  }
  const survivors=s.ps.filter(p=>!p.hunter&&!p.dead&&p.id!==deal.spy),living=survivors.filter(free);
  if(!s.t)return finish(2,'Вышло время. Дверь захлопнулась.');
  if(!living.length)return finish(2,'Все студенты пойманы.');
  if(choice===2){
    for(const p of living)if(s.masks[p.team]===7&&canTouch(p,door,2.15))return finish(p.team,'Команда первой включила питание и добралась до двери.');
    for(const t of [0,1])if(!living.some(p=>p.team===t))return finish(1-t,'Соперники выбыли из игры.');
  }else if(s.masks[0]===7){
    const inside=living.filter(p=>canTouch(p,door,2.15));
    if(choice===3?inside.length>=2:inside.length===survivors.length)return finish(0,'Передача закончена. Выход открыт!');
  }
  if(choice===3&&survivors.length<2)return finish(2,'Уцелело меньше двух студентов.')
 }
 function finish(winner,reason){
  const spyNick=sim.ps.find(v=>v.id===deal.spy)?.nick||'';
  broadcast({t:'finish',winner,reason,spyNick,state:sim});result(winner,reason,spyNick)
 }
 function result(winner,reason,spyNick){
  const p=player(),won=winner!==-1&&(role==='spy'||role==='hunter'?winner===2:winner===p.team&&!p.dead);
  phase='result';micOff(false);remoteOff();clearInput();hud.hidden=true;
  const seconds=Math.max(1,Math.ceil(210-view.t));
  if(won){earn('netWin');record(modeNames[choice]+(role==='hunter'?' охота':role==='spy'?' саботаж':''),seconds)}
  fx(won?'win':'caught');
  show('Итоги / '+modeNames[choice],winner===-1?'Матч прерван':won?'Победа':'Поражение',`
    <p id="lReason"></p><p class="tag">${clock(seconds)} · ${choice===2?count(view.masks[0])+' против '+count(view.masks[1]):'Щитки '+count(view.masks[0])+'/3'}</p>
    ${view.ps.map(v=>'<div class="row"><i style="background:'+shades[v.slot]+'"></i><span>'+clean(v.nick)+'</span><b class="tag">'+(v.left?'ОФЛАЙН':v.dead?'ПРИЗРАК':v.hunter?'СМОТРИТЕЛЬ':'ЩИТКИ '+(Number(v.moves)||0))+'</b></div>').join('')}
    <button class="lw lp" id="lAgain" ${host?'':'disabled'}>${host?'Снова в лобби':'Ждём хозяина комнаты'}</button>
    <button id="lOut" class="lw">Выйти из комнаты</button>`,()=>leave());
  text('#lReason',reason+(spyNick?' Предателем был '+spyNick+'.':''));
  $('#lAgain').onclick=()=>{if(host){for(const f of friends)f.ready=f.id===uid;lobby();distribute()}};
  $('#lOut').onclick=()=>leave()
 }
 function clearInput(){keys.clear();pending=[];runner=false;joy=[0,0];ptr=-1;$('#lPad i').style.transform='none';$('#lRun').classList.remove('on')}
 function input(){
  const k=(a,b)=>Number(keys.has(a)||keys.has(b));
  const open=sheet()&&!document.hidden;
  return {t:'in',x:open?k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+joy[0]:0,y:open?k('KeyS','ArrowDown')-k('KeyW','ArrowUp')+joy[1]:0,run:open&&(runner||k('ShiftLeft','ShiftRight')),a:pending.splice(0,4)}
 }
 function tick(){
  const t=now();
  if(!room||phase==='connect')return;
  if(host){
    for(const f of friends.slice(1))if(t-lastSent[f.id]>23000)lost(f.id)
  }else if(served&&t-served>24000)return fail('Нет ответа от хозяина комнаты.');
  if(t>seq){seq=t+2400;if(host)broadcast({t:'ping'});else uplink({t:'ping'})}
  if(phase!=='play')return;
  if(host){
   const c=input();c.last=t;deal.inputs.set(uid,c);
   const elapsed=Math.max(0,Math.min(.25,(t-deal.clock)/1000));deal.clock=t;
   const n=Math.ceil(elapsed/.04);for(let i=0;i<n&&phase==='play';i++)simulate(elapsed/n);
   if(phase==='play'&&t>=deal.tx){deal.tx=t+60;broadcast({t:'world',state:sim})}
  }else if(t>sendAt||pending.length){uplink(input());sendAt=t+40}
 }
 // Direct peer-to-peer proximity voice. Stop sending the stream completely
 // outside earshot. Neither the host nor the scoreboard relays microphone audio.
  let pcmContext=null,pcmSource=null,pcmRecorder=null,readyVoice=null;
 const queues=new Map();
 function preparePCM(){
   if(net!=='own'||!window.AudioContext)return;
   try{
    if(!pcmContext)pcmContext=new AudioContext({sampleRate:16000});
    pcmContext.resume().catch(()=>{})
   }catch{}
 }
 function endPCM(){
   pcmSource?.disconnect();pcmSource=null;
   if(pcmRecorder){pcmRecorder.port.onmessage=null;pcmRecorder.disconnect();pcmRecorder=null}
 }
 function flushPCM(){
   for(const v of queues.values()){for(const s of v.nodes)try{s.stop()}catch{}v.amp.disconnect()}
   queues.clear()
 }
 async function startPCM(stream){
   const ac=pcmContext;
   if(!ac?.audioWorklet)throw Error('audio worklet unavailable');
   if(!readyVoice){
    const src='class Annex extends AudioWorkletProcessor{constructor(){super();this.b=new Uint8Array(640);this.i=0}process(ins){const a=ins[0]?.[0];if(a)for(let i=0;i<a.length;i+=2){this.b[this.i++]=Math.min(255,Math.max(0,128+Math.round((a[i]+a[i+1])*63.5)));if(this.i===640){this.port.postMessage(this.b);this.i=0}}return true}}registerProcessor("annex-voice",Annex);';
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));
    readyVoice=ac.audioWorklet.addModule(url).finally(()=>URL.revokeObjectURL(url))
   }
   await readyVoice;if(track!==stream)return;
   pcmSource=ac.createMediaStreamSource(stream);pcmRecorder=new AudioWorkletNode(ac,'annex-voice');
   pcmRecorder.port.onmessage=({data})=>{
    if(track!==stream||phase!=='play'||document.hidden)return;
    const packet={t:'voice',audio:btoa(String.fromCharCode(...data))};
    for(const f of friends)if(vicinity(f.id)>0)send(f.id,packet)
   };
   pcmSource.connect(pcmRecorder);pcmRecorder.connect(ac.destination)
 }
 function hearPCM(who,packet){
  const ac=pcmContext;
  if(!ac||typeof packet!=='string'||packet.length>900||muted?.()||!byId(who))return;
  const gain=vicinity(who);if(!gain)return;
  let data;try{data=atob(packet)}catch{return}if(data.length!==640)return;
  let v=queues.get(who);
  if(!v){v={when:0,amp:ac.createGain(),nodes:new Set()};v.amp.connect(ac.destination);queues.set(who,v)}
  if(v.when-ac.currentTime>.32)return;
  const buf=ac.createBuffer(1,data.length,8000),ch=buf.getChannelData(0);
  for(let i=0;i<ch.length;i++)ch[i]=(data.charCodeAt(i)-128)/128;
  v.amp.gain.value=gain;const node=ac.createBufferSource();node.buffer=buf;node.connect(v.amp);
  v.nodes.add(node);node.onended=()=>{v.nodes.delete(node);node.disconnect()};
  v.when=Math.max(v.when,ac.currentTime+.015);node.start(v.when);v.when+=buf.duration
 }

 function vicinity(who){
  if(phase!=='play'||!view||document.hidden)return 0;
  const me=player(),p=view.ps.find(v=>v.id===who);
  if(!me||!p||p.left||me.dead||p.dead||me.id===p.id)return 0;
  const d=len(me,p),through=clear(me,p);
  return clamp(1-(d-1)/(through?7:3.2),0,1)*(through?1:.4)
 }
 function remoteOff(){flushPCM();
  for(const entry of [...voice.values()])entry.close();voice.clear()
 }
 function micOff(inform=true){endPCM();
  quiz++;asking=false;
  for(const c of calls.values())c.close();calls.clear();
  if(track)track.getTracks().forEach(t=>t.stop());track=null;
  text('#lMic','Микр.');$('#lMic').classList.remove('on');
  if(inform)notice('Микрофон выключен.')
 }
 async function microphone(){
  if(track||asking){micOff();return}
  if(!web()||phase!=='play'||player()?.dead)return;
  if(!navigator.mediaDevices?.getUserMedia)return notice('Микрофон доступен по HTTPS с разрешения браузера.');
  preparePCM();const q=++quiz;asking=true;text('#lMic','Ждём');
  try{
   const stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:true,noiseSuppression:true}});
   if(q!==quiz||phase!=='play'||document.hidden){stream.getTracks().forEach(v=>v.stop());return}
   asking=false;track=stream;if(net==='own'){await startPCM(stream);if(quiz!==q)return}track.getAudioTracks()[0].onended=()=>{if(track===stream)micOff()};
   text('#lMic','В эфире');$('#lMic').classList.add('on');
   notice('Тебя слышат все рядом, включая живого смотрителя. Нажми ещё раз для отключения.',5);volume()
  }catch{if(q===quiz){micOff(false);notice('Нет доступа к микрофону. Проверь разрешения браузера.',4)}}
 }
 function incoming(c){
  const who=c.peer;
  if(vicinity(who)<=0||voice.has(who)){c.close();return}
  let a=null;
  const entry={close:()=>{cleanup();c.close()}};
  function cleanup(){
   if(voice.get(who)!==entry)return;
   if(a){a.pause();a.srcObject=null;a.remove()}voice.delete(who)
  }
  c.on('stream',stream=>{
   if(voice.get(who)!==entry||a)return;
   a=document.createElement('audio');a.autoplay=true;a.setAttribute('playsinline','');entry.a=a;
   a.volume=muted?.()?0:vicinity(who);a.muted=!!muted?.();a.srcObject=stream;el.append(a);
   a.play().catch(()=>{notice('Коснись экрана, чтобы слышать игроков.')})
  });
  c.on('close',cleanup);c.on('error',cleanup);
  voice.set(who,entry);c.answer()
 }
 function volume(){
  if(!web()||phase!=='play')return;
  if(player().dead&&(track||asking))micOff(false);
  for(const [who,v] of queues)v.amp.gain.value=muted?.()?0:vicinity(who);
  for(const [who,v] of voice){
   const gain=vicinity(who);
   if(!gain){v.close();continue}
   if(v.a){v.a.muted=!!muted?.();v.a.volume=gain}
  }
  if(track&&peer){
   for(const f of friends)if(f.id!==uid){
    const who=f.id,c=calls.get(who);
    if(vicinity(who)<=0){
      if(c){c.close();calls.delete(who)}
    }else if(!c&&byId(who)&&!peer.disconnected){
     try{
      const out=peer.call(who,track);if(!out)continue;
      calls.set(who,out);
      const clean=()=>{if(calls.get(who)===out)calls.delete(who)};
      out.on('close',clean);out.on('error',clean)
     }catch{}
    }
   }
  }
 }
 el.addEventListener('pointerdown',()=>{if(phase==='play')preparePCM();for(const v of voice.values())if(v.a?.paused)v.a.play().catch(()=>{})});
 // Each device keeps a local table. The first volunteer runs the public
 // rendezvous; connecting players exchange the best known results. A
 // self-hosted records endpoint can be configured for durable shared storage.
 function leaderboard(){
  disconnect();phase='board';const e=epoch;
  show('Рекорды','Доска почёта',`
    <label class="ln">Позывной для публикации<input id="lAlias" maxlength="16" spellcheck="false" value="${nick}"></label>
    <p class="m" id="lPolicy"></p>
    <div class="line"><button id="lSync">Обновить</button><button id="lPublic" class="lp">Поделиться</button></div>
    <p class="m err" id="lStatus"></p>
    <h3>Мои рекорды</h3><div id="lMine"></div>
    <h3>Общая таблица</h3><p class="m"><a href="https://korpus13-noch-rekordy.igrk5374.chatgpt.site" target="_blank" rel="noopener noreferrer" style="color:#89dfc6">Открыть доску почёта во вкладке</a></p><div id="lGlobal"></div>
    <button class="lw" id="lBack">К подключениям</button>`,()=>board?quit():menu());
  const server=net==='own'?site(ownURL)+'/records':"https://korpus13-noch-rekordy.igrk5374.chatgpt.site/records";
  text('#lPolicy',server?'«Поделиться» отправит на сервер таблицы позывной, режимы и лучшие времена. Рекорды публичны. Не указывай личные данные.':'Общая таблица без центральной базы. «Обновить» подключается к другим участникам через PeerJS и обменивается публичным кэшем. Участники могут видеть сетевой адрес друг друга. «Поделиться» добавит твой позывной, режимы и время. Закрыв доску, ты прервёшь обмен.');
  const mine=best(read('mine',[]));
  let rows=best(read('shared',[])),hub=null,master=false,links=new Set(),pendingBoard=null,task=0,published=false;
  const row=({nick,seconds,mode})=>'<div class="row"><span>'+mode+'</span><span>'+nick+'</span><b class="tag">'+clock(seconds)+'</b></div>';
  $('#lMine').innerHTML=mine.map(row).join('')||'<p class="m">Выиграй матч или заверши одну из глав на время.</p>';
  $('#lPublic').disabled=mine.length===0;
  function refresh(arr){
   if(!alive(e))return;
   rows=best([...(arr||[]),...rows]);write('shared',rows);
   $('#lGlobal').innerHTML=rows.slice().sort((a,b)=>a.mode.localeCompare(b.mode,'ru')||a.seconds-b.seconds).map(row).join('')||'<p class="m">Нет сохранённых рекордов участников.</p>'
  }
  refresh();
  $('#lBack').onclick=menu;
  function stop(){
   clearTimeout(task);pendingBoard?.abort();pendingBoard=null;for(const c of links)c.close();links.clear();hub?.destroy();hub=null
  }
  scores=stop;
  function sendTable(c){if(c.open)try{c.send(rows)}catch{}}
  function hook(c){
   if(links.size>30){c.close();return}
   links.add(c);
   c.on('open',()=>sendTable(c));
   c.on('data',a=>{
    if(!alive(e)||!Array.isArray(a)||a.length>100)return;
    const before=JSON.stringify(rows);refresh(a);
    if(master&&before!==JSON.stringify(rows))for(const other of links)sendTable(other);
    clearTimeout(task);status('Рекорды синхронизированы. Участников на связи — '+links.size+'.')
   });
   c.on('close',()=>{links.delete(c);if(!master&&alive(e))status('Ведущий вышел. Нажми «Обновить», чтобы найти других игроков.')});
   c.on('error',()=>links.delete(c))
  }
  async function sync(publish){
   const alias=clean($('#lAlias').value);
   if(publish&&!alias)return status('Укажи позывной.');
   if(publish){nick=alias;write('name',nick)}
   const fresh=publish?mine.map(r=>({...r,nick:alias})):[];
   if(server){
    pendingBoard?.abort();const abort=pendingBoard=new AbortController();
    try{
     status('Обмен с сервером…');
     const opt={signal:abort.signal,credentials:'omit',cache:'no-store'};
     if(publish)Object.assign(opt,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(fresh)});
     clearTimeout(task);task=delay(12000,()=>abort.abort());
     const result=await fetch(server,opt);
     if(!result.ok)throw Error();
     const b=await result.json();if(!Array.isArray(b)||!alive(e))throw Error();
     refresh(b);status('Данные сервера получены.')
    }catch{if(alive(e)){status('Сервер таблицы не ответил. Сохранённые данные остались на устройстве.');if(publish&&net!=='own'){const a=document.createElement('a');a.textContent='Поделиться через страницу таблицы';a.href=server.replace(/\/records$/, '')+'/#results='+encodeURIComponent(JSON.stringify(fresh));a.target='_blank';a.rel='noopener noreferrer';a.style.color='#afeddf';$('#lStatus').append(document.createElement('br'),a)}}}
    return
   }
   if(publish){published=true;refresh(fresh)}
   if(hub?.open&&(master||links.size)){
    for(const c of links)sendTable(c);
    status(links.size?'Синхронизация…':'Таблица открыта для обмена. Других игроков пока нет.');return
   }
   stop();status('Подключение к доске…');
   let Peer;try{Peer=await peerLib()}catch{if(alive(e))status('Сетевая библиотека не загрузилась.');return}
   if(!alive(e))return;
   const root='korpus13-ru-honorboard-v13';
   function boot(primary){
    if(!alive(e))return;
    master=primary;const own=hub=new Peer(primary?root:'scores-'+rand(15),peerOptions);
    own.on('open',()=>{
     if(!alive(e)||own!==hub)return;
     if(primary){clearTimeout(task);status((published?'Запись добавлена. ':'')+'Ты первый на связи. Оставь доску открытой для обмена.')}
     else hook(own.connect(root,{serialization:'json',reliable:true}))
    });
    own.on('connection',c=>{if(primary&&alive(e)&&own===hub)hook(c);else c.close()});
    own.on('error',err=>{
     if(!alive(e)||own!==hub)return;
     if(primary&&err.type==='unavailable-id'){own.destroy();boot(false)}
     else{clearTimeout(task);status('Нет связи с общей таблицей. Показан последний кэш.')}
    })
   }
   task=delay(19000,()=>{if(alive(e))status('Обмен пока не состоялся. Повтори попытку.')});boot(true)
  }
  $('#lSync').onclick=()=>sync(false);$('#lPublic').onclick=()=>sync(true);if(server&&net!=='own')sync(false)
 }
 // Weathered maintenance annex. All props, floor wear and portraits are
 // generated once, before the match. Draw moving lights in world space.
 const paper=document.createElement('canvas'),pg=paper.getContext('2d'),D=48;
 paper.width=D*W;paper.height=D*H;
 const circle=(g,x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
 const light=(g,x,y,r,c)=>{
   let grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,c);grad.addColorStop(1,c.slice(0,7)+'00');
   g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)
 };
 function paint(){
  const g=pg;g.scale(D,D);let seed=13041996;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  fill(0,0,W,H,'#0e191a');
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    let left=x<11,right=x>23,lower=y>15,above=y<9;
    const floor=left&&above?'#454339':left&&lower?'#2d4341':right&&above?'#353b40':right&&lower?'#424038':'#314344';
    fill(x,y,1,1,floor);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++)fill(x+i*.5,y+j*.5,.485,.485,'rgba(9,15,16,'+(.03+r()*.2)+')');
    if(r()<.22){
     g.save();g.translate(x+r(),y+r());g.rotate(r()*3);fill(-.13,-.09,.26,.18,'#c7c0a287');
     for(let k=0;k<4;k++)fill(-.11,-.06+k*.035,.11+r()*.10,.01,'#1b2b2f80');g.restore()
    }
  }
  for(let j=0;j<14500;j++)fill(r()*W,r()*H,.01+r()*.065,.01+r()*.04,r()<.5?'#bcebe41a':'#0a16194d');
  for(let j=0;j<77;j++)light(g,r()*W,r()*H,.45+r()*2,'#0b111485');
  for(let i=0;i<34;i++){fill(i+.22,10.43,.44,.04,'#96bc9473');fill(i+.22,14.53,.44,.04,'#96bc9473')}
  for(let y=9;y<23;y++){fill(15.23,y+.2,.04,.48,'#d7c39066');fill(19.76,y+.2,.04,.48,'#d7c39066')}
  g.textAlign='center';g.fillStyle='#cee2c943';g.font='600 .52px Oswald, sans-serif';
  for(let [x,y,t] of [[5.6,8.35,'01   ЧИТАЛЬНЯ'],[29.55,8.35,'02   ЛАБОРАТОРИЯ'],[5,19.1,'03   АРХИВ'],[29.9,22.72,'МАСТЕРСКАЯ'],[17.45,5.25,'РЕКТОРАТ'],[17.5,19.85,'↓    ЮЖНЫЙ ВЫХОД    ↓']]){
   g.save();g.translate(x,y);g.scale(.01,.01);g.font='600 49px Oswald, sans-serif';g.fillText(t,0,0);g.restore()
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(grid[y][x]){
    let t=grid[y][x];fill(x-.06,y-.06,1.21,1.35,'#050a0d80');
    if(t===1){fill(x-.1,y-.13,1.23,1.52,'#050c0d42')}
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   let t=grid[y][x];if(!t)continue;
   if(t===1){
    fill(x,y,1.003,1.002,'#0c191d');fill(x+.04,y+.07,.92,.82,'#112125');
    if(!solid(x,y-1))fill(x,y,.999,.054,'#6a8987');
    if(!solid(x,y+1)){fill(x,y+.76,1,.24,'#1d3335');fill(x,y+.71,1,.05,'#698584');fill(x+.12,y+.86,.81,.032,'#516063')}
    if(!solid(x-1,y))fill(x,y,.046,1,'#42635f');
    if(!solid(x+1,y))fill(x+.95,y,.05,1,'#40615e')
   }else if(t===2){
    fill(x,y+.02,.997,.96,'#352623');fill(x+.04,y,.92,.82,'#715441');
    fill(x+.05,y,.90,.04,'#a37e5a');
    for(let i=0;i<4;i++)fill(x+.09,y+.09+i*.18,.8,.013,'#3b302b77');
    if(r()>.3){fill(x+.36,y+.22,.31,.36,'#918f7d');fill(x+.61,y+.23,.07,.29,'#7c4837')}
   }else if(t===3){
    fill(x+.035,y+.04,.93,.9,'#292822');fill(x+.06,y+.02,.87,.79,'#74563e');
    fill(x+.12,y+.08,.75,.66,'#59422e');g.save();g.translate(x+.5,y+.41);g.rotate(.66);fill(-.47,-.05,.94,.10,'#997952');g.restore()
   }else if(t===4){
    fill(x+.01,y+.01,.97,.94,'#263033');fill(x+.05,y,.89,.76,'#586866');
    for(let k=0;k<5;k++)fill(x+.2,y+.13+k*.09,.6,.046,'#2c3f40');
    fill(x+.13,y+.69,.21,.03,'#aeb4a3')
   }else{
    fill(x,y,1,1,'#193134');fill(x+.03,y+.02,.94,.75,'#657472');fill(x+.07,y+.06,.84,.57,'#131d1e');
    for(let k=0;k<8;k++)fill(x+.12+k*.099,y+.11,.038,.45,k%3?'#747f70':'#f3a05f')
   }
  }
  for(const [x,y] of [[5,9],[30,9],[5,15],[30,15],[17,1],[17,23],[2,12],[32,12]]){
    light(g,x,y,3.8,'#c4fbc129');light(g,x,y,2,'#caf9d317');
    fill(x-.52,y-.05,1.04,.105,'#bbe1c275')
  }
  for(const y of [5,12,19])for(const x of [.5,34.5]){light(g,x,y,4.5,'#61bdd941');fill(x-.07,y-1.42,.14,2.84,'#699baa')}
  for(let x=16;x<=18;x++)for(let k=0;k<4;k++){
    g.save();g.translate(x+.12+k*.25,23.72);g.rotate(.52);fill(-.04,-.16,.11,.32,'#d5a25c');g.restore()
  }
 }
 paint();
 let vw=1,vh=1,dpr=1,cx=17,cy=16,unit=40,paintAt=0,voiced=0,hudAt=0;
 function resize(){
  vw=el.clientWidth||innerWidth;vh=el.clientHeight||innerHeight;
  dpr=Math.min(devicePixelRatio||1,K13Perf.mobile?1:1.6,2200/Math.max(vw,vh));
  canvas.width=Math.round(vw*dpr);canvas.height=Math.round(vh*dpr);
  unit=Math.max(vw/34,vh/24,Math.min(vw/(vw<vh?10:12),vh/10.5,78));
  ctx.setTransform(dpr,0,0,dpr,0,0);paintAt=0
 }
 function stamp(g,s,x,y,n,color,bg=null){
  g.save();g.translate(x,y);g.scale(.01,.01);g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.floor(100*n)+'px Arial';
  if(bg){let w=g.measureText(s).width;g.fillStyle=bg;g.fillRect(-w/2-9,-n*65,w+18,n*130);g.fillStyle=color}
  g.fillText(s,0,0);g.restore()
 }
 function marks(g,q,t){
  const me=player(),mask=q?.masks[me?.team||0]||0;
  boxes.forEach((b,i)=>{
   const lit=mask&(1<<i),c=lit?'#83eac1':'#ffc675';
   light(g,b.x,b.y,1.88+Math.sin(t*2+i)*.16,c+'83');
   g.fillStyle='#101e21';g.fillRect(b.x-.47,b.y-.53,.94,1.1);g.fillStyle=c;g.fillRect(b.x-.44,b.y-.51,.88,.09);
   stamp(g,lit?'✓':String(i+1),b.x,b.y+.02,.59,c)
  });
  const col=mask===7?'#71efae':'#ff7164';
  light(g,door.x,door.y,2.1,col+'68');stamp(g,'ВЫХОД',door.x,door.y-.62,.43,col,'#040b0dde');
  cells.forEach((b,i)=>{
    if(q?.bat[i]>0)return;
    light(g,b.x,b.y,.86,'#72eaff69');g.fillStyle='#9cdcda';g.fillRect(b.x-.14,b.y-.24,.28,.48);
    g.fillRect(b.x-.06,b.y-.31,.12,.1);stamp(g,'+',b.x,b.y,.32,'#123239')
  })
 }
 function beam(g,p){
  if(p.dead||p.down||p.stun)return;
  g.save();g.beginPath();g.moveTo(p.x,p.y);
  for(let i=-16;i<=16;i++){
   const a=p.f+i*.031,dx=Math.cos(a),dy=Math.sin(a);
   let r=.3;while(r<5.7&&!solid(p.x+dx*r,p.y+dy*r))r+=.15;
   g.lineTo(p.x+dx*r,p.y+dy*r)
  }
  g.closePath();g.clip();light(g,p.x,p.y,5.85,p.hunter?'#ff3d2c75':'#ffe6ad65');g.restore()
 }
 function actor(g,p,t){
  const me=p.id===uid,c=p.hunter?'#ff6a50':choice===2?bands[p.team]:shades[p.slot];
  if(p.left||p.dead&&!me&&!player()?.dead)return;
  if(p.flash>0)light(g,p.x,p.y,4.2*p.flash/.38,'#f1ffff7a');
  g.save();g.translate(p.x,p.y);
  if(p.dead)g.globalAlpha=.6;
  circle(g,.07,.15,p.hunter?.55:.41,'#0008');
  g.save();g.rotate(p.down?t*.3:p.f);
  const step=Math.sin(t*(p.run?16:9))*(p.run?.18:.08);
  if(p.hunter)g.scale(1.27,1.27);
  if(p.down)g.scale(1.2,.7);
  for(const k of [-1,1]){
    circle(g,-.10+step*k,k*.15,.136,'#0c1012');
    circle(g,.20-step*k,k*.28,.115,'#110f10');
    circle(g,.21-step*k,k*.28,.084,p.hunter?'#be7c5c':'#d7b192')
  }
  g.fillStyle='#071315';g.beginPath();g.ellipse(0,0,.305,.459,0,0,Math.PI*2);g.fill();
  g.fillStyle=p.hunter?'#6c3225':c;g.beginPath();g.ellipse(-.02,0,.257,.397,0,0,Math.PI*2);g.fill();
  circle(g,.06,0,.24,'#15222a');circle(g,.111,0,.188,p.hunter?'#b28572':'#efc097');circle(g,.01,0,.209,p.hunter?'#7c8280':'#3b302b');
  if(p.hunter){circle(g,.24,.093,.046,'#ff4328');circle(g,.24,-.093,.046,'#ff4328')}
  g.restore();
  if(p.guard||me){g.strokeStyle=p.guard?'#f9efceaa':c;g.lineWidth=.036;g.beginPath();g.arc(0,0,.596,0,Math.PI*2);g.stroke()}
  const title=p.stun?'ОГЛУШЁН':p.down?'✚ '+Math.ceil(p.down):me?'ТЫ':p.hunter?'СМОТРИТЕЛЬ':p.nick;
  stamp(g,title,0,-.83,Math.max(.26,10/unit),p.down?'#ff9b82':c,'#061016d9');
  if(me&&!p.hunter&&!p.dead&&!p.down){
   g.fillStyle='#020607c9';g.fillRect(-.59,.66,1.18,.11);g.fillStyle=p.tired?'#ff926b':c;g.fillRect(-.55,.68,1.1*p.energy/5,.065)
  }
  g.restore()
 }
 function chart(q){
  const g=mc,n=map.width/W,me=player();g.setTransform(n,0,0,n,0,0);g.fillStyle='#0a1718';g.fillRect(0,0,W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(grid[y][x]){
    g.fillStyle=grid[y][x]===1?'#658684':'#34474a';g.fillRect(x,y,1,1)
  }
  const mask=q.masks[me.team];
  boxes.forEach((b,i)=>stamp(g,String(i+1),b.x,b.y,1.35,mask&(1<<i)?'#76e6b3':'#ffbf6a'));
  stamp(g,'↓',door.x,door.y-.46,1.6,'#ddf5d2');
  cells.forEach((b,i)=>{if(!q.bat[i])circle(g,b.x,b.y,.26,'#d4faff')});
  for(const p of q.ps){
    if(p.left||p.dead&&me!==p||me.hunter&&!q.leak&&me!==p&&len(me,p)>7)continue;
    if(me===p)circle(g,p.x,p.y,.9,'#fff');
    circle(g,p.x,p.y,.60,p.hunter?'#f96646':choice===2?bands[p.team]:shades[p.slot])
  }
  if(choice!==1&&len(me,q.ai)<7)circle(g,q.ai.x,q.ai.y,.65,'#ef4e39')
 }
 function animated(p,dt){
  const k=p.id||'ai',v=motion.get(k)||{x:p.x,y:p.y};
  const u=len(v,p)>1.5?1:1-Math.exp(-22*dt);v.x+=(p.x-v.x)*u;v.y+=(p.y-v.y)*u;motion.set(k,v);
  return {...p,x:v.x,y:v.y}
 }
 function draw(t,dt){
  const g=ctx,active=phase==='play'&&view;
  const mine=active?player():null;
  const ps=mine?view.ps.map(v=>animated(v,dt)):[];
  const me=ps.find(p=>p.id===uid);
  const a=me?.x||17+Math.sin(t*.06)*4,b=me?.y||12+Math.cos(t*.09)*3;
  cx=clamp(a,Math.min(4.5,vw/unit*.32),W-Math.min(4.5,vw/unit*.32));cy=clamp(b,Math.min(4,vh/unit*.27),H-Math.min(4,vh/unit*.27));
  g.fillStyle='#071113';g.fillRect(0,0,vw,vh);g.save();g.translate(vw/2,vh/2);g.scale(unit,unit);g.translate(-cx,-cy);g.drawImage(paper,0,0,W,H);
  const shade=g.createRadialGradient(a,b,1.2,a,b,Math.max(7.6,vw/unit*.60));shade.addColorStop(0,'#00060b18');shade.addColorStop(.52,'#03080a68');shade.addColorStop(1,'#03070ae5');g.fillStyle=shade;g.fillRect(0,0,W,H);
  marks(g,mine?view:null,t);
  if(mine){
    if(choice!==1)ps.push(animated(view.ai,dt));
    for(const v of ps)if(!v.left&&len(v,me)<12)beam(g,v);
    for(const v of ps)if(!v.left&&len(v,me)<12)actor(g,v,t);
    if(!map.hidden)chart(view)
  }
  g.restore();
  if(mine){
   const h=watcher(view),risk=!mine.hunter&&!mine.dead&&len(mine,h)<4.5;
   if(risk||mine.down){
    const fog=g.createRadialGradient(vw/2,vh/2,vh*.2,vw/2,vh/2,Math.hypot(vw,vh)*.59);
    fog.addColorStop(0,'#ff463400');fog.addColorStop(1,'rgba(214,49,22,'+(.37+Math.sin(t*4)*.08)+')');
    g.fillStyle=fog;g.fillRect(0,0,vw,vh)
   }
  }
 }
 function updateHUD(){
   const p=player(),spy=role==='spy',mask=view.masks[p.team],go=mask===7;
   text('#lRole',p.dead?'Призрак':p.hunter?'Смотритель':spy?'Предатель':choice===2?(p.team?'Янтарные':'Бирюзовые'):'Студент');
   text('#lGoal',p.dead?'Замедляй врага рядом':p.hunter?'Поймай студентов':spy?'Сорви побег':go?'К южной двери ↓':'Щитки · '+count(mask)+'/3');
   text('#lTeam',choice===2?'Бирюзовые '+count(view.masks[0])+' · Янтарные '+count(view.masks[1]):'На ногах '+view.ps.filter(free).length+' / '+view.ps.filter(v=>!v.hunter).length);
   text('#lTicks',clock(Math.ceil(view.t)));
   const hint=actionHint(p,view,spy);
   text('#lAlert',hint);$('#lAlert').hidden=!hint||!map.hidden;
   $('#lTea').hidden=p.hunter||p.dead||p.down||!p.tea;
   text('#lTea','B · '+(nearest(p,view,false)?'Передать чай':'Выпить чай')+' ×'+p.tea);
   $('#lDo').hidden=p.dead;$('#lGive').hidden=p.dead||p.hunter;$('#lRun').hidden=p.dead||p.hunter;$('#lMic').hidden=!web()||p.dead;
   $('#lDo').disabled=!!p.down;$('#lFire').disabled=!!p.down;$('#lGive').disabled=!!p.down||!p.charge;
   text('#lDo',p.hunter?(p.actCD>0?'Метки '+Math.ceil(p.actCD):'E · Метки'):spy?'E · Диверсия':'E · Действие');
   text('#lFire',p.dead?'F · Помеха'+(p.ghost>0?' '+Math.ceil(p.ghost):''):p.hunter?'F · Рывок'+(p.cd>0?' '+Math.ceil(p.cd):''):'F · Свет '+(p.cd>0?Math.ceil(p.cd)+'с':'×'+p.charge));
   if(now()>noted)$('#lCaption').hidden=true
 }
 function frame(t){
   if(gone)return;
   id=requestAnimationFrame(frame);
   if(document.hidden||t-paintAt<(phase==='play'?(K13Perf.mobile?31:15):100))return;
   const dt=Math.max(.001,Math.min(.2,(t-paintAt)/1000));paintAt=t;
   if(phase==='play'&&view){if(t>=hudAt){updateHUD();hudAt=t+90}if(t>voiced){volume();voiced=t+190}}
   draw(t*.001,dt)
 }
 function quitSheet(){
  if(phase!=='play')return;
  function cancel(){if(phase==='play')$('.sh').hidden=true}
  if(!sheet())return cancel();
  clearInput();micOff(false);
  show('Ночная вахта','Покинуть комнату?',`<p>Игра идёт без паузы. ${host?'При выходе хозяина матч закончится для всех.':'Ты потеряешь место в матче.'}</p><button id="lStay" class="lp lw">Вернуться</button><button id="lConfirm" class="lw">Выйти</button>`,cancel);
  $('#lStay').onclick=cancel;$('#lConfirm').onclick=()=>leave()
 }
 function toggleMap(){map.hidden=!map.hidden;$('#lShowMap').classList.toggle('on',!map.hidden)}
 function task(k){if(phase==='play'&&sheet()&&pending.length<5)pending.push(k)}
 function down(e){
   if(e.code==='Escape'){
    if(e.repeat)return;e.preventDefault();e.stopImmediatePropagation();
    if(phase==='play'){if(!map.hidden&&sheet())toggleMap();else quitSheet()}else $('#lClose')?.click();return
   }
   if(phase!=='play'||!sheet())return;
   const c=e.code;if(!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','KeyM','KeyE','KeyF','KeyG','KeyB','Space'].includes(c))return;
   e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
   keys.add(c);if(c==='KeyM')toggleMap();if(c==='KeyE'||c==='Space')task('act');if(c==='KeyF')task('fire');if(c==='KeyG')task('give');if(c==='KeyB')task('tea')
 }
 function up(e){keys.delete(e.code)}
 function blur(){clearInput()}
 function focusChanged(){if(document.hidden){clearInput();micOff(false);remoteOff()}}
 for(const b of el.querySelectorAll('[data-act]'))b.onclick=()=>task(b.dataset.act);
 $('#lShowMap').onclick=toggleMap;$('#lQuit').onclick=quitSheet;$('#lMic').onclick=microphone;
 $('#lRun').onclick=()=>{runner=!runner;$('#lRun').classList.toggle('on',runner)};
 const pad=$('#lPad');
 function padMove(e){
   if(e.pointerId!==ptr)return;
   const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
   let n=Math.max(Math.hypot(x,y),b.width*.32);
   joy=[x/n,y/n];$('#lPad i').style.transform='translate('+joy[0]*59+'%,'+joy[1]*59+'%)'
 }
 pad.onpointerdown=e=>{if(ptr>=0)return;ptr=e.pointerId;pad.setPointerCapture(ptr);padMove(e)};
 pad.onpointermove=padMove;
 pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{if(ptr===e.pointerId){ptr=-1;joy=[0,0];$('#lPad i').style.transform='none'}};
 addEventListener('keydown',down,true);addEventListener('keyup',up,true);addEventListener('blur',blur);
 addEventListener('resize',resize);addEventListener('pagehide',destroy);document.addEventListener('visibilitychange',focusChanged);
 resize();sound?.start?.();if(board)leaderboard();else menu();id=requestAnimationFrame(frame)
}
window.Link13={open,record,close:()=>current?.()};
})();
