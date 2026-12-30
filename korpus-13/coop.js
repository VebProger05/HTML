'use strict';
// Two people, one simulation. Split screen is fully offline. The network
// route uses only a data channel on the LAN, with manual offer / answer.
function createCoop({T,renderer,sound,home,muted,flash,scene,level,gear,actor,cam,nav,valid,clear,move}){
 const {max,min,sin,cos,hypot,atan2,PI}=Math;
 const clamp=(n,a,b)=>max(a,min(b,n)),angle=a=>atan2(sin(a),cos(a));
 const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const canNet=typeof RTCPeerConnection==='function';
 const root=document.createElement('section');
 root.id='duo';root.hidden=true;
 const slot=n=>`<section class="duoView" id="duoView${n}" data-side="${n}">
   <div class="duoSight"></div><div class="duoCross"></div>
   <div class="duoName"><i></i><b>Игрок ${n+1}</b><span></span></div>
   <div class="duoHelp"></div>
   <div class="duoCompass"><b>▲</b><span></span></div>
   <div class="duoFoot"></div>
   <div class="duoPad"><i></i></div>
   <button class="duoLight" aria-label="Вспышка"><svg><use href="#bolt"/></svg><b></b></button>
   <button class="duoRun" aria-label="Переключить бег"><svg><use href="#run"/></svg></button>
  </section>`;
 root.innerHTML=`
 <section id="duoWorld" hidden>
   ${slot(0)}${slot(1)}
   <div id="duoScore"><i></i><span></span><b></b></div>
   <button id="duoPause" aria-label="Пауза"><svg><use href="#pause"/></svg></button>
 </section>
 <div id="duoSheets">
  <div id="duoBox">
   <div class="duoOver"><i></i> КОРПУС 13 &nbsp; / &nbsp; КООПЕРАТИВ</div>
   <button id="duoBack" aria-label="Назад"><svg><use href="#close"/></svg></button>
   <section id="duoChoose">
    <h2>Побег вдвоём</h2>
    <p>Разделитесь, чтобы собрать три предохранителя на первом этаже. Вернитесь <strong>вдвоём к южному выходу</strong>. Если смотритель ранит друга, у тебя 30 секунд, чтобы его спасти.</p>
    <button id="duoHere" class="duoMain">На одном устройстве <span>01 + 02</span></button>
    <div class="duoChoices">
      <button id="duoHost">Создать игру</button>
      <button id="duoJoin">Подключиться</button>
    </div>
    <small id="duoHint"></small>
   </section>
   <section id="duoPair" hidden>
    <h2 id="duoRole"></h2>
    <p id="duoStep"></p>
    <div id="duoSend" hidden>
      <label id="duoOutLabel" for="duoOutput"></label>
      <div class="duoCode"><textarea id="duoOutput" rows="2" readonly spellcheck="false"></textarea><button id="duoCopy">Копировать</button></div>
    </div>
    <div id="duoReceive" hidden>
     <label id="duoInLabel" for="duoInput"></label>
     <textarea id="duoInput" rows="2" placeholder="Вставь код целиком" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="16000"></textarea>
     <button id="duoAccept" class="duoMain"></button>
    </div>
    <div id="duoStatus" role="status"></div>
    <button class="duoSub" id="duoRetry" hidden>Новые коды</button>
    <small>Коды содержат данные локальной сети. Передавай их только напарнику. Оставь обе вкладки открытыми.</small>
   </section>
   <section id="duoBrief" hidden>
    <h2 id="duoTitle"></h2>
    <p id="duoIntro"></p>
    <div id="duoControls"></div>
    <p class="duoTip">Подбор автоматический. Направь вспышку на смотрителя в радиусе 9 м. Для спасения стой рядом с раненым 1,5 секунды. Цветная стрелка указывает на напарника.</p>
    <button id="duoStart" class="duoMain">Начать побег</button>
   </section>
   <section id="duoFinish" hidden>
    <h2 id="duoEnding"></h2><p id="duoStory"></p>
    <div id="duoResults"></div>
    <button id="duoAgain" class="duoMain">Сыграть ещё</button>
   </section>
   <button id="duoCancel" class="duoSub">Назад</button>
  </div>
 </div>`;
 document.body.appendChild(root);
 const find=id=>root.querySelector('#duo'+id);
 const put=(element,str)=>{if(element.textContent!==str)element.textContent=str};
 const sheets=['Choose','Pair','Brief','Finish'];
 const views=[0,1].map(n=>{
   const host=find('View'+n),q=name=>host.querySelector('.duo'+name);
   return {host,name:q('Name').querySelector('span'),help:q('Help'),foot:q('Foot'),arrow:q('Compass').querySelector('b'),range:q('Compass').querySelector('span'),pad:q('Pad'),light:q('Light'),run:q('Run')};
 });
 const goal=find('Score').querySelector('span'),timeLabel=find('Score').querySelector('b');
 const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
 const touch=()=>document.body.classList.contains('touch')||navigator.maxTouchPoints>0;
 const down=new Set(),sticks=[{},{}],drag=[{},{}];
 let visible=false,stage='off',role='',session=0,lastPaint='',saved=null;
 let link=null,channel=null,watchdog=0,lastSignal=0,opened=false;
 let sim=null,sendIn=0,remoteAge=0,remote=null,shot=0,prevShot=0;
 let input=[],avatars=null,walk=[0,0],cachedWalls=null;
 const own=()=>role==='guest'?1:0;
 const exit={x:0,z:14.42};
 const camera=cam;
 const header=document.createElement('canvas');
 // A single map texture shared by both displays, painted in map coordinates.
 header.id='duoChart';header.width=304;header.height=252;
 header.setAttribute('aria-label','План этажа и напарники');
 find('World').appendChild(header);
 function mapBase(){
   const bg=document.createElement('canvas');bg.width=304;bg.height=252;
   const g=bg.getContext('2d');g.scale(8,8);g.translate(19,15.75);
   g.fillStyle='#03090cc1';g.fillRect(-19,-16,38,32);
   g.fillStyle='#90a3a8';
   for(const v of level.walls) g.fillRect(v.x-v.w/2,v.z-v.d/2,max(.28,v.w),max(.28,v.d));
   g.fillStyle='#feeee5';g.fillRect(-1.9,14.58,3.8,.59);return bg
 }
 const colors=['#7af3db','#ffae79'];
 function map(){
   if(!cachedWalls)cachedWalls=mapBase();
   const g=header.getContext('2d');g.clearRect(0,0,304,252);g.drawImage(cachedWalls,0,0);
   g.save();g.scale(8,8);g.translate(19,15.75);
   const dot=(v,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(v.x,v.z,r,0,PI*2);g.fill()};
   if(sim.fuses===7)dot(exit,1.3,'#9bff99');
   for(const v of level.items)if(!(sim.fuses&(1<<v.i)))dot(v,1,'#ffec68');
   if(sim.people.some(h=>distance(h,sim.enemy)<8&&clear(h,sim.enemy)))dot(sim.enemy,1.05,'#fb4535');
   sim.people.forEach((v,i)=>{
    g.save();g.translate(v.x,v.z);g.rotate(v.yaw);
    g.strokeStyle='#011115';g.lineWidth=.25;g.fillStyle=colors[i];
    if(!v.down){g.beginPath();g.moveTo(0,-2.16);g.lineTo(-1.25,1.2);g.lineTo(0,.64);g.lineTo(1.25,1.2);g.closePath();g.fill();g.stroke()}
    else {g.fillRect(-.46,-1.55,.92,3.1);g.fillRect(-1.55,-.46,3.1,.92)}
    g.restore()
   });
   g.restore();
 }
 function clearKeys(){
   down.clear();remote=null;
   input.forEach((v,i)=>{
     v.step=v.side=0;v.fast=false;v.fired=false;
     sticks[i]={x:0,y:0};drag[i]={};views[i].hover.reset();
     views[i].pad.firstElementChild.style.transform='';
     views[i].run.classList.remove('lit')
   })
 }
 function show(s){
   stage=s;lastPaint='';clearKeys();
   find('World').hidden=s!=='play';find('Sheets').hidden=s==='play';
   for(const name of sheets)find(name).hidden=name!==s;
   const inPlay=s==='play',paused=s==='Brief'&&!!sim;
   if(!inPlay){sound.pause(true);find('Box').scrollTop=0}
   find('Cancel').textContent=s==='Choose'||paused||sim?'В главное меню':'К выбору связи';
   if(s==='Choose'){
     find('Host').disabled=find('Join').disabled=!canNet;
     find('Hint').textContent=canNet?'Для двух устройств подключитесь к одной сети Wi-Fi. Один создаёт игру, второй подключается. Обменяйтесь двумя кодами в любом чате.':'В браузере нет WebRTC. Играйте на разделённом экране.'
   }
 }
 function briefing(){
   const local=role==='local',paused=!!sim;
   show('Brief');
   find('Title').textContent=paused?'Игра на паузе':local?'Разделённый экран':'Связь установлена';
   find('Intro').textContent=paused?'Оба игрока в безопасности.':local?'Жёлтые метки на плане указывают на предохранители. Соберите все три и выйдите через южную дверь.':('Ты играешь за игрока '+(own()+1)+'. Соберите три предохранителя и вернитесь к южной двери.');
   find('Controls').innerHTML=touch()?
    '<div>Джойстик отвечает за движение. Проведи пальцем по экрану, чтобы осмотреться. Бегун включает бег, молния запускает вспышку.</div>':
    local?'<div>Для обзора веди мышью по своей половине экрана.</div><div><b>01</b> W S — ходьба, A D — поворот, Q E — шаг вбок, левый Shift — бег, пробел — вспышка</div><div><b>02</b> ↑ ↓ — ходьба, ← → — поворот, правый Shift — бег, Enter — вспышка</div>':
    '<div>W A S D — движение, веди мышью или нажимай ← → для поворота. Shift — бег, пробел — вспышка.</div>';
   const start=find('Start');
   start.disabled=role==='guest';
   start.textContent=start.disabled?'Ждём ведущего…':paused?'Продолжить':'Начать побег'
 }
 function finish(){
   show('Finish');
   const won=sim.outcome===1;
   find('Ending').textContent=won?'Оба на свободе':'Вы остались внутри';
   find('Story').textContent=won?'У двери сработал замок. Выйдя во двор, вы услышали за спиной третий шаг.':'Смотритель настиг вас. В следующий раз держитесь ближе и ослепите его перед спасением напарника.';
   find('Results').textContent='Время  '+fmt(sim.t)+'   /   Предохранители  '+count()+' из 3   /   Спасений  '+sim.saves;
   find('Again').hidden=false;find('Again').disabled=role==='guest';find('Again').textContent=role==='guest'?'Ведущий может начать заново':'Сыграть ещё';
   sound.pause(false);sound.effect(won?'win':'caught')
 }
 // Exchanging SDP is deliberate. No signalling service, camera, microphone,
 // third-party ICE servers or user profile is requested by this mode.
 function encode(desc){
   const bytes=new TextEncoder().encode(desc.sdp);
   return 'K13-'+(desc.type==='offer'?'A':'B')+'-'+btoa(String.fromCharCode(...bytes))
 }
 function decode(value,type){
   const text=value.trim().replace(/\s/g,''),prefix='K13-'+(type==='offer'?'A':'B')+'-';
   if(text.length>16000||!text.startsWith(prefix))throw Error('code');
   const sdp=new TextDecoder().decode(Uint8Array.from(atob(text.slice(prefix.length)),c=>c.charCodeAt(0)));
   if(!sdp.startsWith('v=0')||sdp.split(/(?:^|\n)m=/).length!==2||!/^m=application .+webrtc-datachannel/im.test(sdp))throw Error('code');
   return {type,sdp}
 }
 function disconnect(){
   ++session;opened=false;clearInterval(watchdog);watchdog=0;
   if(channel){channel.onclose=channel.onerror=channel.onmessage=channel.onopen=null;channel.close();channel=null}
   if(link){link.ondatachannel=link.onconnectionstatechange=null;link.close();link=null}
 }
 function lost(){
   if(!visible||!link)return;
   disconnect();show('Finish');
   find('Ending').textContent='Потеряна связь';
   find('Story').textContent='Проверьте общую сеть Wi-Fi. Для повторного подключения создайте и передайте новые коды.';
   find('Results').textContent='';find('Again').hidden=false;find('Again').disabled=false;
   find('Again').textContent='Назад к подключению';
 }
 function send(packet){
   if(channel?.readyState!=='open'||channel.bufferedAmount>131072)return false;
   try{channel.send(JSON.stringify(packet));return true}catch{return false}
 }
 function bind(ch,id){
   if(!visible||id!==session||channel||ch.label!=='campus13'){ch.close();return}
   channel=ch;
   ch.onclose=ch.onerror=()=>{if(id===session)lost()};
   ch.onopen=()=>{
     if(id!==session||opened)return;
     opened=true;lastSignal=performance.now();
     briefing();
     watchdog=setInterval(()=>{
       if(id!==session)return;
       if(performance.now()-lastSignal>26000){lost();return}
       send({k:'beat'})
     },2200)
   };
   ch.onmessage=e=>{
     if(id!==session||typeof e.data!=='string'||e.data.length>2600)return;
     try{receive(JSON.parse(e.data));lastSignal=performance.now()}catch{}
   };
   if(ch.readyState==='open')ch.onopen()
 }
 function peer(id){
   const pc=link=new RTCPeerConnection({iceServers:[]});
   pc.ondatachannel=e=>bind(e.channel,id);
   pc.onconnectionstatechange=()=>{
     if(id!==session)return;
     if(['failed','closed'].includes(pc.connectionState))lost()
   };
   return pc
 }
 async function gather(pc,desc){
   await pc.setLocalDescription(desc);
   if(pc.iceGatheringState!=='complete'){
     await new Promise(resolve=>{
       const end=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',done);resolve()};
       const done=()=>{if(pc.iceGatheringState==='complete')end()};
       const timer=setTimeout(end,4200);
       pc.addEventListener('icegatheringstatechange',done);
       done()
     })
   }
   if(!pc.localDescription?.sdp.includes('a=candidate:'))throw Error('lan');
   return encode(pc.localDescription)
 }
 function problem(e,id){
   if(id!==session||opened)return;
   find('Status').textContent=e?.message==='lan'?'Браузер не видит локальную сеть. Разреши доступ к ней или выбери разделённый экран.':'Не удалось прочитать код. Проверь, целиком ли он скопирован, и создай новые коды.';
   find('Retry').hidden=false;find('Accept').disabled=true
 }
 function connectionNotice(id){
   if(id!==session||opened)return;
   find('Status').textContent='Ожидаем прямое соединение…';
   setTimeout(()=>{
     if(id!==session||opened)return;
     find('Status').textContent='Нет связи. Проверьте Wi-Fi и доступ к сети. Гостевой Wi-Fi с изоляцией устройств может блокировать игру.';
     find('Retry').hidden=false
   },30000)
 }
 async function pair(asHost){
   disconnect();role=asHost?'host':'guest';sim=null;const id=session;
   show('Pair');find('Send').hidden=asHost?false:true;find('Receive').hidden=asHost;
   find('Role').textContent=asHost?'Создать игру':'Подключиться';
   find('InLabel').textContent=asHost?'2   /   Ответ друга':'1   /   Приглашение';
   find('OutLabel').textContent=asHost?'1   /   Твоё приглашение':'2   /   Твой ответ';
   find('Step').textContent=asHost?'Отправь приглашение другу. Когда он пришлёт ответ, вставь его в нижнее поле.':'Вставь приглашение ведущего. Получив ответный код, отправь его обратно ведущему.';
   find('Accept').textContent=asHost?'Соединиться':'Получить ответный код';
   find('Input').value=find('Output').value='';find('Accept').disabled=false;
   find('Retry').hidden=true;find('Copy').disabled=true;find('Status').textContent='';
   if(!asHost)return;
   try{
     find('Status').textContent='Готовим приглашение…';
     const pc=peer(id);bind(pc.createDataChannel('campus13'),id);
     const text=await gather(pc,await pc.createOffer());
     if(id!==session)return;
     find('Output').value=text;find('Copy').disabled=false;find('Receive').hidden=false;
     find('Status').textContent=''
   }catch(e){problem(e,id)}
 }
 find('Copy').onclick=async()=>{
   const out=find('Output');out.focus();out.select();
   try{await navigator.clipboard.writeText(out.value);find('Status').textContent='Код скопирован.'}
   catch{find('Status').textContent='Код выделен. Выбери «Копировать» в меню или нажми Ctrl+C.'}
 };
 find('Accept').onclick=async()=>{
   const id=session,host=role==='host';
   unlock();find('Accept').disabled=true;
   try{
     const desc=decode(find('Input').value,host?'answer':'offer');
     const pc=host?link:peer(id);
     await pc.setRemoteDescription(desc);if(id!==session)return;
     if(!host){
       const answer=await gather(pc,await pc.createAnswer());
       if(id!==session)return;
       find('Output').value=answer;find('Copy').disabled=false;
       find('Send').hidden=false;find('Receive').hidden=true;
       find('Step').textContent='Отправь код ведущему и вернись в игру.';
       find('Box').scrollTop=0
     }
     connectionNotice(id)
   }catch(e){
     if(e?.message==='code'||e?.name==='InvalidCharacterError'){
       find('Status').textContent='Это другой или неполный код. Вставь его заново.';
       find('Accept').disabled=false;
     }else problem(e,id)
   }
 };
 // Only the host can award a fuse, stun the keeper, revive, or end a match.
 // The guest transmits bounded controls, never its position.
 let route=[],thought=0,memory=null,interest=0,patrol=0,serial=0;
 const patrolPoints=[[-15.55,-12.9],[-8,-10.65],[-.2,0],[.1,10.6],[5.4,8],[5.4,0],[8,-10.25],[0,-12.8],[-15.6,0],[-15.7,12.6]].map(([x,z])=>({x,z}));
 const count=()=>level.items.reduce((a,v)=>a+((sim.fuses>>v.i)&1),0);
 const intent=()=>({yaw:0,pitch:0,step:0,side:0,fast:false,fired:false});
 const person=x=>({x,z:12.42,yaw:0,pitch:0,v:0,down:0,cd:0,save:0,grace:3,flared:0});
 function resetSim(){
   sim={people:[person(-.78),person(.78)],enemy:{x:-15.55,z:-12.9,v:0,yaw:PI*.5,stun:0,target:-1},fuses:0,t:0,outcome:0,saves:0};
   sendIn=0;remoteAge=0;shot=prevShot=0;
   input=[intent(),intent()];route=[];thought=0;memory=null;interest=0;patrol=1;walk=[0,0];
   for(const v of level.items)v.got=false;
   gear.update(0,null,false,true);
   for(const v of gear.all)v.group.visible=false;
   actor.root.visible=true;actor.root.scale.setScalar(1);
   if(!avatars)avatars=[makeRunner(0),makeRunner(1)];
   root.classList.toggle('duoLocal',role==='local');
   views[0].host.hidden=role==='guest';views[1].host.hidden=role==='host'
 }
 function unlock(){sound.start();sound.mute(muted())}
 function play(fresh){
   if(fresh)resetSim();
   show('play');sound.pause(false);
   if(fresh)sound.effect('start');
   if(role==='host'){
     if(fresh)serial++;
     send({k:'run',fresh,id:serial});broadcast()
   }
 }
 function start(){
   if(role==='guest'&&opened)return;
   unlock();play(stage!=='Brief'||!sim)
 }
 function pause(){
   if(!visible||stage!=='play')return;
   if(role!=='local')send({k:'pause',id:serial});
   briefing()
 }
 function usable(a,n){return Array.isArray(a)&&a.length===n&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<1e6)}
 function broadcast(){
   const e=sim.enemy;
   send({k:'world',id:serial,
      p:sim.people.map(v=>[v.x,v.z,v.yaw,v.pitch,v.v,v.down,v.cd,v.save,v.grace,v.flared]),
      e:[e.x,e.z,e.yaw,e.v,e.stun,e.target],m:[sim.fuses,sim.t,sim.outcome,sim.saves]})
 }
 function receive(q){
   if(!opened||!q||typeof q!=='object')return;
   if(q.k==='run'&&role==='guest'){
     if(!Number.isSafeInteger(q.id)||!['Finish','Brief'].includes(stage))return;
     serial=q.id;play(!sim||q.fresh===true);return
   }
   if(q.id!==serial||stage!=='play')return;
   if(q.k==='pause'){
     briefing();return
   }
   if(q.k==='keys'&&role==='host'&&usable(q.c,6)){
     const [a,b,yaw,pitch,run,click]=q.c;
     remote={side:clamp(a,-1,1),step:clamp(b,-1,1),yaw:angle(yaw),pitch:clamp(pitch,-1,1),
        running:run===1,fired:!!remote?.fired||click!==prevShot};
     prevShot=click;remoteAge=0;return
   }
   if(q.k!=='world'||role!=='guest'||!Array.isArray(q.p)||q.p.length!==2||
      !q.p.every(r=>usable(r,10))||!usable(q.e,6)||!usable(q.m,4))return;
   if(q.m[0]<0||q.m[0]>7||![0,1,2].includes(q.m[2])||q.m[1]<sim.t)return;
   const next=q.p.map(([x,z,yaw,pitch,v,down,cd,save,grace,flared])=>({
     x:clamp(x,-18,18),z:clamp(z,-15,15),yaw:angle(yaw),pitch:clamp(pitch,-1,1),v:clamp(v,0,8),
     down:clamp(down,0,30),cd:clamp(cd,0,6),save:clamp(save,0,1.5),grace:clamp(grace,0,5),flared:clamp(flared,0,1)
   }));
   if(q.m[0]!==sim.fuses)sound.effect(q.m[0]===7?'unlock':'pick');
   if(q.m[3]>sim.saves)sound.effect('escape');
   if(q.e[5]>=0&&sim.enemy.target<0)sound.effect('chase');
   for(let i=0;i<2;i++){
      if(next[i].down>0&&!sim.people[i].down)sound.effect('caught');
      if(next[i].cd>sim.people[i].cd+.7)sound.effect('burst')
   }
   const [x,z,yaw,v,stun,target]=q.e;
   sim.people=next;
   sim.enemy={x:clamp(x,-18,18),z:clamp(z,-15,15),yaw:angle(yaw),v:clamp(v,0,5),stun:clamp(stun,0,5),target:clamp(target,-1,1)};
   [sim.fuses,sim.t,sim.outcome,sim.saves]=q.m;
   if(sim.outcome)finish()
 }
 function aim(v,e){
   return !v.down&&!e.stun&&distance(v,e)<=9.05&&clear(v,e)&&
    (distance(v,e)<1.55||cos(v.yaw-atan2(e.x-v.x,v.z-e.z))>.69&&absPitch(v,e))
 }
 function absPitch(v,e){return Math.abs(v.pitch-atan2(.18,distance(v,e)))<.85}
 function drive(d,v,c){
   const e=sim.enemy;
   v.grace=max(0,v.grace-d);v.cd=max(0,v.cd-d);v.flared=max(0,v.flared-d);
   v.v=0;if(!c||v.down)return;
   const oldX=v.x,oldZ=v.z,n=max(1,hypot(c.side,c.step));
   v.yaw=c.yaw;v.pitch=c.pitch;
   const speed=(c.running?6.25:3.18)/n;
   const dx=(cos(v.yaw)*c.side+sin(v.yaw)*c.step)*speed;
   const dz=(sin(v.yaw)*c.side-cos(v.yaw)*c.step)*speed;
   move(v,d*dx,d*dz,.285);
   v.v=hypot(v.x-oldX,v.z-oldZ)/max(d,.0001);
   if(c.fired){
     c.fired=false;
     if(!v.cd){
       v.cd=6;v.flared=.32;sound.effect('burst');
       if(aim(v,e)){
         e.stun=3.7;e.target=-1;e.v=0;
         memory=null;interest=0;route=[];thought=0;
         sound.effect('dazed')
       }
     }
   }
   for(const it of level.items){
     if(!(sim.fuses&(1<<it.i))&&distance(v,it)<2.06&&clear(v,it)){
       sim.fuses|=(1<<it.i);sound.effect(sim.fuses===7?'unlock':'pick');
       memory={x:v.x,z:v.z};interest=7;thought=0
     }
   }
 }
 function hunt(d){
   const e=sim.enemy;e.v=0;
   if(e.stun>0){e.stun=max(0,e.stun-d);return}
   if(sim.t<2.5)return;
   let best=99,target=-1;
   sim.people.forEach((v,i)=>{
     if(v.down||v.grace>0)return;
     const r=distance(e,v),see=clear(e,v),score=r-(e.target===i?1.7:0);
     if((see&&r<14.2||r<(v.v>4?9:4)||sim.t>45&&r<19)&&score<best){
       best=score;target=i
     }
   });
   if(target!==e.target){thought=0;if(target!==-1&&e.target===-1)sound.effect('chase')}
   e.target=target;
   if(target>=0){
     const t=sim.people[target];memory={x:t.x,z:t.z};interest=5;
     if(distance(t,e)<1.04&&clear(t,e)){
       t.down=30;t.save=0;t.v=0;e.stun=2.15;e.target=-1;
       thought=0;route=[];memory=null;interest=0;patrol=(patrol+2)%patrolPoints.length;
       sound.effect('caught');return
     }
   }else if((interest-=d)<0||memory&&distance(e,memory)<.42)memory=null;
   const goal=memory||patrolPoints[patrol];
   if(!memory&&distance(goal,e)<.5){patrol=(patrol+1)%patrolPoints.length;thought=0;return}
   thought-=d;
   if(thought<=0){
     thought=target>=0?.20:.56;route=nav.path(e,goal);
     if(!route.length){memory=null;patrol=(patrol+1)%patrolPoints.length;return}
   }
   while(route.length>1&&(distance(route[0],e)<.09||clear(e,route[1],.285,false)))route.shift();
   if(!route.length)return;
   const cur=route[0],a=atan2(cur.x-e.x,cur.z-e.z);
   e.yaw=angle(e.yaw+angle(a-e.yaw)*min(1,d*12));
   const speed=target>=0?(3.46+.204*count()):memory?2.45:1.75;
   const stride=min(speed*d,distance(e,cur)),x=e.x,z=e.z;
   move(e,sin(a)*stride,cos(a)*stride,.265);
   e.v=hypot(e.x-x,e.z-z)/max(.0001,d);
   if(e.v<.02){thought=0;if(!memory)patrol=(patrol+1)%patrolPoints.length}
 }
 function advance(d){
   sim.t+=d;remoteAge+=d;
   drive(d,sim.people[0],input[0]);
   drive(d,sim.people[1],role==='local'?input[1]:remoteAge>.55?null:remote);
   hunt(d);
   if(sim.people.every(p=>p.down>0)){sim.outcome=2;return}
   for(let n=0;n<2;n++){
     const v=sim.people[n],ally=sim.people[1-n];
     if(!v.down)continue;
     v.down-=d;
     if(v.down<=0){sim.outcome=2;return}
     if(distance(v,ally)<2.12&&clear(v,ally)){
       v.save+=d;
       if(v.save>=1.5){
        v.down=0;v.save=0;v.grace=4;ally.grace=3;sim.saves++;
        sim.enemy.stun=max(1.7,sim.enemy.stun);sim.enemy.target=-1;
        memory=null;route=[];thought=0;sound.effect('escape')
       }
     }else v.save=0
   }
   if(sim.fuses===7&&sim.people.every(v=>!v.down&&distance(v,exit)<2.66))sim.outcome=1
 }
 function localControls(d,i){
   views[i].hover.step(d);
   const v=input[i],s=sticks[i],second=role==='local'&&i===1;
   const axis=(a,b)=>+down.has(a)-down.has(b);
   const heading=role==='local'&&!second?axis('KeyD','KeyA'):axis('ArrowRight','ArrowLeft');
   v.yaw=angle(v.yaw+d*heading*2.7);
   v.step=(second?axis('ArrowUp','ArrowDown'):axis('KeyW','KeyS'))-s.y;
   v.side=(second?0:role==='local'?axis('KeyE','KeyQ'):axis('KeyD','KeyA'))+s.x;
   v.running=v.fast||down.has(second?'ShiftRight':'ShiftLeft')||role!=='local'&&down.has('ShiftRight');
 }
 function inputTick(d){
   if(role==='local')localControls(d,1);
   localControls(d,own());
   sendIn-=d;
   if(role==='guest'){
     const v=input[1];
     if(sendIn<=0||v.fired){
       sendIn=.036;if(v.fired){shot=(shot+1)%65536;v.fired=false}
       send({k:'keys',id:serial,c:[v.side,v.step,v.yaw,v.pitch,+v.running,shot]})
     }
   }else{
     let left=d;
     while(left>0&&!sim.outcome){const delta=min(.03,left);advance(delta);left-=delta}
     if(role==='host'&&(sendIn<=0||sim.outcome)){broadcast();sendIn=.036}
     if(sim.outcome)finish()
   }
 }
 // Two low-cost, articulated student silhouettes. Fluorescent jacket and
 // pack strips identify the other player in the dark, including from behind.
 function makeRunner(index){
   const basic=(color,glow=false)=>glow?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color});
   const jacket=basic(index?0xb95729:0x147978),stripe=basic(colors[index],true),pants=basic(0x15191f),cap=basic(0x38373b),boots=basic(0x121111),skin=basic(index?0xb7744e:0xc19674),pack=basic(0x332c28);
   const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,12,8),capGeo=new T.CapsuleGeometry(.5,.7,3,8);
   function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
   function part(parent,shape,mat,x,y,z,w,h,d){
     const n=new T.Mesh(shape,mat);n.position.set(x,y,z);n.scale.set(w,h,d);parent.add(n);return n
   }
   const model=group(scene),hip=group(model),chest=group(hip);
   part(hip,capGeo,pants,0,.03,0,.40,.19,.255);
   part(chest,capGeo,jacket,0,.38,0,.49,.436,.335);
   part(chest,cube,pack,0,.354,-.19,.36,.484,.194);
   part(chest,cube,stripe,0,.413,-.293,.345,.033,.011);
   part(chest,cube,stripe,0,.445,.155,.405,.026,.026);
   const upper=group(chest,0,.80,.018);
   part(upper,ball,skin,0,0,.018,.129,.15,.129);
   part(upper,ball,cap,0,.061,-.013,.142,.135,.146);
   part(upper,ball,cap,0,.04,.113,.135,.023,.091);
   part(upper,ball,boots,0,-.076,.072,.126,.082,.084);
   part(chest,ball,jacket,0,.667,-.049,.207,.136,.181);
   const limbs=[];
   for(const s of [-1,1]){
     const leg=group(hip,.11*s,.01),shin=group(leg,0,-.411);
     part(leg,capGeo,pants,0,-.193,0,.184,.313,.203);
     part(shin,capGeo,pants,0,-.18,0,.139,.29,.145);
     part(shin,ball,boots,0,-.392,.057,.091,.092,.171);
     const arm=group(chest,.243*s,.572),elbow=group(arm,0,-.31);
     part(arm,capGeo,jacket,0,-.14,0,.157,.246,.158);
     part(arm,capGeo,stripe,0,-.16,0,.167,.037,.168);
     part(elbow,capGeo,jacket,0,-.12,0,.136,.21,.139);
     part(elbow,ball,boots,0,-.277,0,.063,.09,.078);
     if(s>0)part(elbow,ball,stripe,0,-.392,.02,.054,.03,.054);
     limbs.push({s,leg,shin,arm,elbow})
   }
   model.visible=false;
   function step(v,t,dt){
     model.position.set(v.x,0,v.z);model.rotation.y=PI-v.yaw;
     walk[index]+=dt*v.v*3.13;
     const pulse=sin(walk[index]),rate=min(1,v.v/3),breath=sin(t*3)*.008;
     hip.position.y=v.down?.29:.895-.036*rate*Math.abs(pulse);
     chest.rotation.x=v.down?.44:.04+.13*rate+breath;
     upper.rotation.x=-chest.rotation.x-v.pitch*.65+(v.down?.45:0);
     upper.rotation.y=.048*sin(t*2);
     for(const {s,leg,shin,arm,elbow} of limbs){
       const sw=pulse*s*rate;
       leg.rotation.x=v.down?-1.31:-.136-.614*sw;
       shin.rotation.x=v.down?1.69:.196+.69*max(0,sw);
       arm.rotation.z=s*(v.down?.21:.136);
       arm.rotation.x=v.down?-.65:s>0?-.3+.33*sw:-.11+.65*sw;
       elbow.rotation.x=v.down?-.34:s>0?-1.29:-.31-.38*rate
     }
   }
   return {model,step}
 }
 let mapWait=0;
 function hud(d){
   const total=count(),e=sim.enemy;
   put(goal,total===3?'Южный выход':'Предохранители '+total+'/3');put(timeLabel,fmt(sim.t));
   root.classList.toggle('duoPowered',total===3);
   views.forEach((v,i)=>{
     if(v.host.hidden)return;
     const p=sim.people[i],ally=sim.people[1-i],range=distance(p,ally);
     const target=total===3&&!ally.down&&range<2.8?exit:ally;
     const az=atan2(target.x-p.x,p.z-target.z)-(i===own()?input[i].yaw:p.yaw);
     v.arrow.style.transform='rotate('+az+'rad)';
     put(v.range,(target===exit?'Выход':'Друг')+' · '+Math.round(distance(p,target))+' м');
     v.host.classList.toggle('danger',!p.down&&e.target===i&&distance(p,e)<8);
     v.host.classList.toggle('hurt',p.down>0);
     v.host.classList.toggle('ready',aim(p,e)&&!p.cd);
     v.host.classList.toggle('spent',p.cd>0);
     v.host.classList.toggle('lost',ally.down>0);
     v.host.style.setProperty('--flash-strength',String(flash()?p.flared*1.83:0));
     put(v.light.querySelector('b'),p.cd?String(Math.ceil(p.cd)):'');
     const lead=ally.down?'Помоги другу · '+Math.ceil(ally.down)+' с':p.down?'Ранен · '+Math.ceil(p.down)+' с':p.grace?'Защита · '+Math.ceil(p.grace)+' с':e.target===i?'Погоня':'';
     put(v.name,lead);
     const rescue=max(p.save,ally.save);
     const help=rescue?'Спасение  '+Math.round(rescue/1.5*100)+'%':p.down?'Жди напарника':
       ally.down?'Подойди к напарнику':e.stun?'Смотритель оглушён':
       total===3&&distance(p,exit)<2.66?'Подожди здесь второго игрока':
       total===3?'Вдвоём к южной двери':aim(p,e)&&!p.cd?'Ослепи смотрителя!':'';
     put(v.help,help);
     const keys=role==='local'&&i===1?'Стрелки   /   Enter':'W A S D   /   Пробел';
     put(v.foot,keys+'  ·  '+(p.cd?'Вспышка через '+Math.ceil(p.cd)+' с':'Вспышка готова'))
   });
   mapWait-=d;
   if(!K13Perf.mobile||!d||mapWait<=0){map();mapWait=.1}
 }
 function paint(dt){
   const e=sim.enemy,split=role==='local',vertical=innerWidth<innerHeight;
   const w=innerWidth,h=innerHeight;
   root.classList.toggle('duoTall',vertical);
   for(const v of level.items)v.got=!!(sim.fuses&(1<<v.i));
   actor.root.position.set(e.x,0,e.z);actor.root.rotation.set(0,e.yaw,0);
   actor.step(sim.t,dt,e.v,e.target>=0,0,min(1,e.stun*3));actor.knock(-1);
   avatars.forEach((r,i)=>r.step(sim.people[i],sim.t,dt));
   renderer.setScissorTest(true);
   const ratio=renderer.getPixelRatio?renderer.getPixelRatio():1,trim=1/max(.25,ratio);
   for(let i=0;i<2;i++){
     if(!split&&i!==own())continue;
     const height=split&&vertical?h/2:h,width=split&&!vertical?w/2:w;
     const x=split&&!vertical&&i===1?width:0,y=split&&vertical&&i===0?height:0;
     const v=sim.people[i],view=role==='guest'?input[1]:v;
     avatars[i].model.visible=false;
     avatars[1-i].model.visible=!K13Perf.behindWall(v,sim.people[1-i],1,level.walls);
     actor.root.visible=!K13Perf.behindWall(v,e,1.2,level.walls);
     camera.aspect=width/height;camera.fov=width<height?84:72;camera.near=.026;camera.updateProjectionMatrix();
     camera.position.set(v.x,v.down?.73:1.602+.032*sin(walk[i]*2)*min(1,v.v/3),v.z);
     camera.rotation.set(v.down?.12:view.pitch,-view.yaw,v.down?.21:0,'YXZ');
     const glow=flash()?max(...sim.people.map(a=>a.flared))/.32:0;
     level.update(sim.t,1,actor.root,Number(document.getElementById('brightness')?.value)||1,0,false,
      {flash:glow*glow,powered:sim.fuses===7,occluded:!clear(v,e),high:!K13Perf.mobile&&!split&&ratio>.79});
     renderer.setViewport(x,y,width,height);renderer.setScissor(x,y,width+trim,height+trim);
     renderer.render(scene,camera)
   }
   renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);
   actor.root.visible=true;avatars.forEach(r=>r.model.visible=false);
   hud(dt)
 }
 function audio(dt){
   const e=sim.enemy,who=role==='local'&&e.target>=0?e.target:own(),v=sim.people[who],dist=distance(v,e);
   const pan=clamp(((e.x-v.x)*cos(v.yaw)+(e.z-v.z)*sin(v.yaw))/max(.1,dist),-1,1);
   sound.update(dt,{speed:v.v,running:v.v>4,hidden:false,dist,pan,pursuerSpeed:e.v,chasing:e.target>=0,occluded:!clear(v,e),stunned:e.stun>0,flashReady:!v.cd})
 }
 function frame(dt){
   if(!visible)return;
   if(stage!=='play'){
     const changed=[stage,innerWidth,innerHeight].join('/');
     if(lastPaint===changed)return;
     lastPaint=changed;
     if(sim){paint(0);return}
     actor.root.visible=true;actor.root.scale.setScalar(1);
     actor.root.position.set(0,0,6.37);actor.root.rotation.set(0,-.18,0);actor.step(1,.044,0,false);actor.knock(-1);
     camera.position.set(-.49,1.52,10.43);camera.rotation.set(-.03,.22,0,'YXZ');
     camera.aspect=innerWidth/innerHeight;camera.fov=68;camera.near=.026;camera.updateProjectionMatrix();
     level.update(0,.29,actor.root,.92,0,true,{high:false});gear.update(0,null,false,true);
     renderer.render(scene,camera);return
   }
   const d=clamp(dt,.00001,.18);
   inputTick(d);
   if(stage!=='play')return;
   paint(d);audio(d)
 }
 // Control surfaces are scoped to a view. Both joysticks, both look drags
 // and the two action buttons can all capture different pointers at once.
 for(let i=0;i<2;i++){
   const v=views[i];
   v.hover=createHoverLook(v.host,()=>stage==='play'&&(role==='local'||i===own()),(dx,dy,gain)=>{
     input[i].yaw=angle(input[i].yaw+dx*.004*gain);
     input[i].pitch=clamp(input[i].pitch-dy*.00272*gain,-1,1)
   });
   v.host.addEventListener('pointerdown',e=>{
     if(e.target.closest('button,.duoPad')||stage!=='play')return;
     if(e.button===2){input[i].fired=true;return}
     drag[i]={id:e.pointerId,x:e.clientX,y:e.clientY};v.host.setPointerCapture(e.pointerId)
   });
   v.host.addEventListener('pointermove',e=>{
     const src=drag[i];
     if(!src||src.id!==e.pointerId||stage!=='play')return;
     const scale=e.pointerType==='touch'?2.9/max(185,min(v.host.clientWidth,v.host.clientHeight)):.004;
     input[i].yaw=angle(input[i].yaw+(e.clientX-src.x)*scale);
     input[i].pitch=clamp(input[i].pitch-(e.clientY-src.y)*scale,-1,1);
     src.x=e.clientX;src.y=e.clientY
   });
   const release=e=>{if(drag[i]?.id===e.pointerId)drag[i]={}};
   v.host.onpointerup=v.host.onpointercancel=v.host.onlostpointercapture=release;
   const thumb=e=>{
     if(sticks[i].id!==e.pointerId||stage!=='play')return;
     const b=v.pad.getBoundingClientRect(),x=e.clientX-b.left-b.width*.5,y=e.clientY-b.top-b.height*.5;
     const radius=b.width*.318,mag=max(radius,hypot(x,y));
     sticks[i].x=x/mag;sticks[i].y=y/mag;
     v.pad.firstElementChild.style.transform='translate('+x*radius/mag+'px,'+y*radius/mag+'px)'
   };
   v.pad.onpointerdown=e=>{
     e.stopPropagation();sticks[i].id=e.pointerId;v.pad.setPointerCapture(e.pointerId);thumb(e)
   };
   v.pad.onpointermove=thumb;
   v.pad.onpointerup=v.pad.onpointercancel=v.pad.onlostpointercapture=e=>{
     if(sticks[i].id===e.pointerId){sticks[i]={x:0,y:0};v.pad.firstElementChild.style.transform=''}
   };
   v.run.onclick=()=>{if(stage==='play'){input[i].fast=!input[i].fast;v.run.classList.toggle('lit',input[i].fast)}};
   v.light.onclick=()=>{if(stage==='play')input[i].fired=true};
 }
 root.oncontextmenu=e=>{if(stage==='play')e.preventDefault()};
 function leave(){
   if(stage==='Brief'&&sim&&role!=='guest'){start();return}
   if(stage==='Pair'||stage==='Brief'&&!sim||stage==='Finish'&&!opened&&role!=='local'){choose();return}
   home()
 }
 function key(e){
   if(!visible)return;
   if(e.code==='Escape'){
     e.stopImmediatePropagation();e.preventDefault();if(e.repeat)return;
     if(stage==='play')pause();else leave();return
   }
   if(stage!=='play'||e.ctrlKey||e.metaKey||e.altKey)return;
   if(!['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftRight','ShiftLeft','Space','Enter','NumpadEnter','KeyP'].includes(e.code))return;
   e.stopImmediatePropagation();e.preventDefault();
   if(e.repeat)return;
   if(e.code==='KeyP'){pause();return}
   down.add(e.code);
   if(e.code==='Space')input[own()].fired=true;
   if(e.code==='Enter'||e.code==='NumpadEnter')input[role==='local'?1:own()].fired=true
 }
 function keyup(e){down.delete(e.code)}
 function choose(){
   disconnect();role='';sim=null;
   find('Output').value=find('Input').value='';
   show('Choose')
 }
 find('Host').onclick=()=>pair(true);
 find('Join').onclick=()=>pair(false);
 find('Retry').onclick=()=>pair(role==='host');
 find('Here').onclick=()=>{disconnect();role='local';sim=null;briefing()};
 find('Start').onclick=start;
 find('Pause').onclick=pause;
 find('Again').onclick=()=>{if(role!=='local'&&!opened)choose();else start()};
 find('Cancel').onclick=()=>{if(sim||stage==='Choose')home();else choose()};
 find('Back').onclick=()=>{if(stage==='Brief'&&sim&&role==='guest')home();else leave()};
 function open(){
   if(visible)return;
   visible=true;saved={near:camera.near,fov:camera.fov,items:level.items.map(x=>x.got),visible:actor.root.visible};
   root.hidden=false;root.classList.toggle('duoTouch',touch());
   document.exitPointerLock?.();
   window.addEventListener('keydown',key,true);window.addEventListener('keyup',keyup,true);
   choose()
 }
 function close(){
   if(!visible)return;
   visible=false;root.hidden=true;disconnect();clearKeys();stage='off';sim=null;
   find('Output').value=find('Input').value='';
   window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',keyup,true);
   sound.pause(true);
   avatars?.forEach(r=>r.model.visible=false);
   actor.root.visible=saved.visible;actor.root.scale.setScalar(1);
   level.items.forEach((v,i)=>{v.got=saved.items[i]});
   gear.update(0,null,false,true);
   renderer.setScissorTest(false);renderer.setViewport(0,0,innerWidth,innerHeight);
   camera.aspect=innerWidth/innerHeight;camera.near=saved.near;camera.fov=saved.fov;
   camera.updateProjectionMatrix()
 }
 return {open,close,frame,pause}
}
