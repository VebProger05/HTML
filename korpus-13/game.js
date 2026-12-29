'use strict';
(()=>{
const $=id=>document.getElementById(id),T=window.THREE, canvas=$('world'), sound=createCampusSound();
const {sin,cos,atan2,hypot,abs,min,max,floor,round,PI}=Math;
const clamp=(x,a,b)=>min(b,max(a,x)),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),copy=({x,z})=>({x,z});
let time=0,playTime=0,state='loading',ui='',cameFrom='',cam,scene,level,actor,renderer,nav;
let p,enemy,rescue,deviceScale=1,count,torch=true,running=false,runTouch=false,hidden=null,muted=false;
let attack=0,walk=0,noticeTime=0,near=null,lastFrame=0,menuPhase=0,autoScale=1,frameAvg=0,frames=0;
const keys=new Set(),stick={x:0,z:0},exit={x:0,z:14.51},lookVec=new T.Vector3(),headPos=new T.Vector3();
let touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const rnd=x=>Math.random()*x;
function switchInput(value){touch=value;document.body.classList.toggle('touch',touch);$('full').hidden=!document.documentElement.requestFullscreen;}
switchInput(touch);
let gear,optics,items,mode=1,record={},digits='',pin='',notes=new Set(),charges=0,clocks=0,bag=false,key=false;
let burst=0,delay=0,blackout=0,crouch=false,low=0,ring=null,shots=0,usedAlarm=0,slips=0,speedNow=0,savedTarget=null;
const rank=['Знакомство','Обычная','Кошмар'];
const diary=[
 ['00:06','Лекторий','Я проверил лекторий дважды. На заднем ряду опять лежал мой рюкзак. Внутри — лист из завтрашнего журнала с моей подписью.\n\nНа полях кто-то просил не ходить к главному выходу.'],
 ['00:09','Лаборатория','Я узнал его на старой фотографии. Он стоит за моим плечом, хотя в тот день я пришёл один.\n\nПока срабатывает вспышка, он закрывает лицо. После третьего снимка я не стал ждать.'],
 ['00:12','Южное крыло','Я запер плёнку и запасной ключ в сейфе у северного окна. Введи цифры в порядке записей, от первой до последней.\n\nИщи дверь «Б» на западной стене. Если увидишь за стеклом второго себя — не открывай ему.']
];
function readPrefs(){
 try{
  let s=JSON.parse(localStorage.getItem('k13.preferences.v2')||'{}');
  if([0,1,2].includes(s.mode))mode=s.mode;
  record=s.record||{};
  for(const id of ['brightness','sensitivity','quality','sway','flash','equipment','logo']){
    const el=$(id);
    if(s[id]!=null){if(el.type==='checkbox')el.checked=!!s[id];else if(id!=='quality'||['0.68','1','1.35'].includes(s[id]))el.value=s[id]}
  }
 }catch{}
 $('modeLabel').textContent=rank[mode];
}
function persist(){
 const data={mode,record};
 for(const id of ['brightness','sensitivity','quality','sway','flash','equipment','logo'])data[id]=$(id).type==='checkbox'?$(id).checked:$(id).value;
 try{localStorage.setItem('k13.preferences.v2',JSON.stringify(data))}catch{}
}
function codeHint(){return Array.from(digits,(s,i)=>notes.has(i)?s:'·').join(' ')}
function mapNotes(){
 const mem=$('memory'),list=$('pageList');
 mem.textContent=key?'Ключ у тебя. Найди дверь «Б» на западе.':'Журнал '+notes.size+'/3  ·  Сейф на севере  [ '+codeHint()+' ]';
 list.replaceChildren();
 for(let i=0;i<3;i++)if(notes.has(i)){
  let d=document.createElement('details'),h=document.createElement('summary'),body=document.createElement('p');
  h.textContent='№ '+(i+1)+'   /   '+diary[i][1]+'   ·   '+diary[i][0];body.textContent=diary[i][2];d.append(h,body);list.append(d);
 }
}
function takeNote(v){
 v.got=true;notes.add(v.idx);
 const [stamp,title,entry]=diary[v.idx];
 $('pageNo').textContent='ЖУРНАЛ  /  '+stamp+'  /  ЛИСТ '+(v.idx+1);
 $('clueTitle').textContent=title;$('entry').textContent=entry;
 $('digit').textContent='Цифра № '+(v.idx+1)+' — '+digits[v.idx]+'     [ '+codeHint()+' ]';
 panel('find');sound.pause(false);sound.effect('note');
}
function padAction(k){
 if(ui!=='lock')return;
 if(k==='⌫')pin=pin.slice(0,-1);
 else if(k==='OK'){
  if(pin===digits){
   key=true;items.find(v=>v.type==='safe').got=true;
   resume();sound.effect('safe');alertText('Ключ и плёнка у тебя. Ищи выход «Б» на западе!',4.2);
   return
  }
  pin='';$('safeCode').textContent='Неверный код. В журнале — '+codeHint();sound.effect('empty');
 }else if(pin.length<3&&/^[0-9]$/.test(k))pin+=k;
 $('pin').textContent=pin.padEnd(3,'–');
}
function spare(pick){
 let v=pick.target;
 if(v.type==='note')return takeNote(v);
 if(v.type==='gate'){
  if(key)return end(true,true);
  sound.effect('locked');alertText('Дверь «Б». Ключ заперт в северном сейфе.');return
 }
 if(v.type==='safe'){
  if(notes.size<3){alertText('Нужны три записи дежурного. В журнале '+notes.size+' из 3.');sound.effect('locked');return}
  pin='';$('safeCode').textContent='Код из журнала  [ '+codeHint()+' ]';$('pin').textContent='–––';panel('lock');return
 }
 if(v.type==='supply'){
  charges++;clocks++;v.got=true;sound.effect('supply');alertText('В ящике один заряд вспышки и один будильник.');return
 }
 if(v.type==='bag'){
  if(bag){alertText('Рюкзак уже на тебе. Запасной останется здесь.');return}
  bag=true;v.got=true;sound.effect('supply');alertText('Рюкзак на тебе. При захвате он даст шанс вырваться.',3.9);
 }
}
function setCrouch(enabled){
 crouch=enabled;$('quietStep').classList.toggle('active',enabled);
 if(enabled){runTouch=false;showSprint(false)}
}
function showSprint(on){
 for(const id of ['sprint','runKey']){
   const b=$(id);
   if(b.classList.contains('on')!==on){b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}
 }
}
function sprint(){
 if(state!=='play'||rescue.active)return;
 runTouch=!runTouch;if(runTouch)setCrouch(false);
 showSprint(runTouch);
}
function chat(){
 if(state!=='play'||!rescue.available())return;
 state='dialogue';ui='dialogue';resetInput();sound.pause(true);
 document.exitPointerLock?.();$('top').hidden=$('hud').hidden=$('strips').hidden=true;
 $('hurt').style.opacity=0;
 $('talk').querySelector('span').textContent='ПОГОВОРИТЬ';
 rescue.startChat(()=>{
    rescue.stopChat();$('hud').hidden=false;$('strips').hidden=!hidden;
    resume()
 },muted);
}
function assist(){
 if(state==='play'&&rescue.available()){chat();return}
 if((state!=='play'&&state!=='attack')||rescue.active||enemy.down)return;
 if(!rescue.enter(enemy))return;
 $('talk').querySelector('span').textContent='ПОЗДОРОВАТЬСЯ';
 state='play';attack=0;ring=null;burst=0;running=false;
 document.body.classList.remove('grabbed');
 $('strips').hidden=true;$('top').hidden=$('hud').hidden=false;
 $('hurt').style.opacity=0;$('notice').style.opacity=0;noticeTime=0;
}
function quiet(){if(state==='play'&&!hidden&&!rescue.active)setCrouch(!crouch)}
function freeEscape(sec){
 const e=enemy;Object.assign(e,{chase:false,stun:sec,speed:0,knows:false,check:0,focus:0,memory:null,track:[],rethink:0,index:(e.index+3)%route.length});
 hidden=null;$('strips').hidden=true;
}
function inSights(){
 if(hidden||!enemy||enemy.stun>0)return false;
 const r=dist(p,enemy),pitch=atan2(1.795-cam.position.y,r);
 return r<9.01&&look(p,enemy)>(touch?.77:.843)&&abs(pitch-p.pitch)<.72&&clear(p,enemy);
}
function defend(){
 if(state!=='play'||hidden||rescue.active)return;
 if(!charges||delay>0){sound.effect('empty');alertText(!charges?'Зарядов нет. Проверь ящики на скамьях.':'Вспышка заряжается…',1.6);return}
 if(!inSights()){alertText('Наведи прицел на смотрителя с расстояния до 9 м.',1.9);return}
 charges--;shots++;burst=.43;delay=3.3;
 enemy.angle=faceYaw(p.x-enemy.x,p.z-enemy.z);
 freeEscape([4.8,3.8,2.55][mode]);sound.effect('burst');sound.effect('dazed');alertText('Уходи, пока он не видит!',1.8)
}
function distract(){
 if(state!=='play'||hidden||rescue.active)return;
 if(!clocks||ring){sound.effect('empty');alertText(ring?'Будильник ещё звенит.':'Будильников нет. Поищи ящики с припасами.',1.7);return}
 const dx=sin(p.yaw),dz=-cos(p.yaw);
 let hit=copy(p);
 // Stop at the first obstacle, keeping the resting point reachable on the navigation grid.
 for(let s=.34;s<9.3;s+=.14){
   const point={x:p.x+dx*s,z:p.z+dz*s};if(!valid(point.x,point.z,.34))break;hit=point
 }
 const d=dist(p,hit);
 if(d<1.7){alertText('Слишком близко к стене. Брось вдоль коридора.',1.9);return}
 ring={...hit,age:0,from:{...copy(p),y:cam.position.y-.21},yaw:PI-p.yaw,flight:.25+d*.044,rings:0};
 clocks--;usedAlarm++;sound.effect('lure');alertText('Будильник брошен. Уйди из поля зрения.',2.5)
}
function tickTools(dt,elapsed=dt){
 burst=max(0,burst-dt);delay=max(0,delay-dt);blackout=max(0,blackout-dt);
 const previousStun=enemy.stun;
 // Count actual foreground time even on devices that render below 10 fps.
 enemy.stun=max(0,enemy.stun-(enemy.down?elapsed:dt));
 if(enemy.down){
   if(previousStun>1.3&&enemy.stun<=1.3)sound.effect('waking');
   if(enemy.stun<1e-7){
    enemy.down=false;enemy.stun=0;
    alertText('Смотритель снова на ногах!',2.1)
   }
 }
 enemy.distract=max(0,enemy.distract-dt);
 if(ring){
  ring.age+=dt;
  const elapsed=ring.age-ring.flight;
  if(elapsed>=ring.rings*1.6&&ring.rings<3){
   const pan=clamp(((ring.x-p.x)*cos(p.yaw)+(ring.z-p.z)*sin(p.yaw))/max(.001,dist(ring,p)),-1,1);
   sound.effect('ring',pan);
   if(!ring.rings){
    enemy.distract=[2.6,1.82,1.17][mode];enemy.chase=false;enemy.knows=false;enemy.focus=0;enemy.check=0;
   }
   if(!enemy.chase){enemy.memory=copy(ring);enemy.rethink=0}
   ring.rings++;
  }
  if(elapsed>4.95)ring=null;
 }
}
function gearUI(){
 const ok=inSights()&&delay===0&&charges>0;
 $('reticle').classList.toggle('ready',ok);$('burst').classList.toggle('active',ok);
 $('burst').classList.toggle('spent',!charges||delay>0);
 $('lure').classList.toggle('spent',!clocks||!!ring);
 $('lure').classList.toggle('active',!!ring);
 for(const [el,n] of [['#burst b',charges],['#lure b',clocks],['#noteCount b',notes.size+'/3']]){
   const tag=document.querySelector(el);if(tag.textContent!==String(n))tag.textContent=n
 }
 $('bagState').hidden=!bag;$('keyState').hidden=!key;
 $('daze').textContent=!enemy.down&&enemy.stun>0?'Можно бежать  ·  '+enemy.stun.toFixed(1).replace('.',',')+' с':'';
 $('whiteout').style.opacity=$('flash').checked?Math.pow(burst/.43,2)*.73:0;
}
function setupExtras(){
 readPrefs();
 for(let el of document.querySelectorAll('#settings input, #settings select'))el.addEventListener('change',()=>{persist();actor?.setLogo?.($('logo').checked)});
 $('modes').onclick=()=>{for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('picked',Number(b.dataset.mode)===mode);panel('modePanel')};
 for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=Number(b.dataset.mode);$('modeLabel').textContent=rank[mode];persist();back()};
 for(const k of ['1','2','3','4','5','6','7','8','9','⌫','0','OK']){
  let b=document.createElement('button');b.textContent=k;b.onclick=()=>padAction(k);$('pad').append(b)
 }
 $('burst').onclick=defend;$('lure').onclick=distract;$('quietStep').onclick=quiet;
 canvas.oncontextmenu=e=>e.preventDefault();
}

function resetInput(){
 keys.clear();running=false;stick.x=stick.z=0;
 $('stick').firstElementChild.style.transform='';showSprint(runTouch);
 drag=null;thumb=null;
}
function zone(x,z){
 if(abs(x)<2.3)return z>10.9?'Южный холл':z<-10.9?'Северный холл':'Главный холл';
 if(abs(x)>13.5)return x<0?'Западное крыло':'Восточное крыло';
 if(abs(z)<2)return 'Переход';
 if(abs(z)>11)return z>0?'Южный коридор':'Северный коридор';
 return z<0?(x<0?'101 · Библиотека':'102 · Лаборатория'):(x<0?'103 · Лекторий':'104 · Деканат');
}
function valid(x,z,r){
 if(abs(x)>18-r||abs(z)>15-r)return false;
 for(const v of level.solids)if(x>v.x1-r&&x<v.x2+r&&z>v.z1-r&&z<v.z2+r)return false;
 return true;
}
function clear(a,b,r=0,eye=true){
 const dx=b.x-a.x,dz=b.z-a.z;
 for(const v of level.solids){
  if(eye&&!v.high)continue;
  const x1=v.x1-r,x2=v.x2+r,z1=v.z1-r,z2=v.z2+r;
  if(max(a.x,b.x)<x1||min(a.x,b.x)>x2||max(a.z,b.z)<z1||min(a.z,b.z)>z2)continue;
  let x0=(x1-a.x)/(dx||1e-8),x3=(x2-a.x)/(dx||1e-8),z0=(z1-a.z)/(dz||1e-8),z3=(z2-a.z)/(dz||1e-8);
  if(max(0,min(x0,x3),min(z0,z3))<=min(1,max(x0,x3),max(z0,z3)))return false;
 }
 return true;
}
function move(v,dx,dz,r=.28){
 if(valid(v.x+dx,v.z,r))v.x+=dx;
 if(valid(v.x,v.z+dz,r))v.z+=dz;
}
// Precompute traversable space. Flood fill only after a change in destination.
function paths(){
 const W=91,H=76,size=W*H,N=new Array(size),prev=new Int32Array(size),q=new Int32Array(size);
 for(let i=0;i<size;i++){
  const x=i%W*.4-18,z=floor(i/W)*.4-15;
  if(valid(x,z,.318))N[i]={x,z,i};
 }
 function point(v){
  let k=round((v.z+15)/.4)*W+round((v.x+18)/.4);
  if(N[k])return k;
  let best=Infinity,r=0;
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
   let id=k+j*W+i,n=N[id];if(!n)continue;
   const d=dist(v,n);if(d<best&&clear(v,n,.23,false)){r=id;best=d}
  }
  return r;
 }
 function path(from,to){
  if(clear(from,to,.285,false))return [copy(to)];
  const a=point(from),b=point(to);if(!a||!b)return [];
  let lo=0,hi=1;q[0]=a;prev.fill(-1);prev[a]=a;
  while(lo<hi&&prev[b]===-1){
   let j=q[lo++];
   for(let id of [j+1,j-1,j+W,j-W])if(N[id]&&prev[id]===-1){q[hi++]=id;prev[id]=j}
  }
  if(prev[b]===-1)return [];
  let arr=[copy(to)];
  for(let i=b;i!==a;i=prev[i])arr.push(N[i]);
  if(!clear(from,arr.at(-1),.28,false))arr.push(N[a]);
  return arr.reverse();
 }
 return {path,point,N};
}
const route=[[-15.55,-12.9],[-10.8,-9.35],[-6.8,-5.12],[-5.6,0],[0,0],[0,10.5],[10.8,12.91],[15.6,6.4],[15.7,-.3],[5.6,0],[6.4,-7.84],[10.8,-12.96],[0,-12.91],[0,-3],[-15.77,0],[-15.76,12.96],[-5.6,12.93],[-5.6,0]].map(([x,z])=>({x,z}));
function alertText(text,seconds=3){$('notice').textContent=text;$('notice').style.opacity=1;noticeTime=seconds}
function faceYaw(dx,dz){return atan2(dx,dz)}
function look(a,b){return (sin(p.yaw)*(b.x-a.x)-cos(p.yaw)*(b.z-a.z))/max(.001,dist(a,b))}
function pursue(dt,speed){
 let e=enemy,d=dist(e,p),visible=clear(e,p),toPlayer=faceYaw(p.x-e.x,p.z-e.z);
 if(e.stun>0){e.speed=0;return}
 const vision=(torch?13.8:(crouch?3.9:6.4))+count*.52;
 const sense=[.80,1,1.2][mode];
 let seen=e.distract<=0&&!hidden&&visible&&d<vision*sense*(blackout&&!torch?.6:1)&&(cos(toPlayer-e.angle)>-.05||d<3.45||running&&d<7);
 let heard=e.distract<=0&&!hidden&&speed>.5&&d<sense*(running?(visible?15.5:9.6):crouch?.74:(visible?3.4:1.85));
 e.rethink-=dt;e.focus-=dt;e.check-=dt;if(e.distract>0&&ring){e.memory=copy(ring);e.check=0}
 if(e.distract>0&&d<1.05){e.speed=0;return}
 if(e.check>0&&!seen){e.speed=0;return}
 if(seen||heard){
  e.memory=copy(p);e.focus=seen?3.1:1.94;
  if(seen&&!e.chase){e.chase=true;sound.effect('chase');e.rethink=0}
  if(!seen&&heard&&!e.chase)e.rethink=min(e.rethink,.45);
 }
 if(e.focus<=0&&e.chase)e.chase=false;
 if(d<1.035&&visible&&(!hidden||e.knows)&&abs(p.x-e.x)+abs(p.z-e.z)<1.55){
   e.angle=toPlayer;
   if(bag){
    bag=false;slips++;freeEscape(3.25);setCrouch(false);
    sound.effect('escape');alertText('Он схватил рюкзак. Ты вырвался! Беги!',2.9);return
   }
   capture();return;
 }
 let goal=e.memory||route[e.index];
 if(dist(e,goal)<.44){
  if(e.memory){
   if(!seen&&!heard){e.memory=null;e.chase=false;e.focus=0;e.knows=false;e.check=.8; e.index=(e.index+2)%route.length}
  }else e.index=(e.index+1)%route.length;
  e.rethink=0;goal=e.memory||route[e.index];
 }
 if(e.rethink<=0){
  e.rethink=e.chase?.22:.66;
  e.track=nav.path(e,goal);
  if(!e.track.length){e.memory=null;e.index=(e.index+1)%route.length}
 }
 while(e.track.length>1 && (dist(e,e.track[0])<.085||clear(e,e.track[1],.295,false)))e.track.shift();
 const dest=e.track[0];
 let rate=e.chase?(touch?2.76+count*.104:2.92+count*.125):e.memory?(touch?1.86:1.99):1.38+count*.086;
 rate*=[.80,1,1.16][mode];let old=copy(e);
 if(dest){
  let a=faceYaw(dest.x-e.x,dest.z-e.z);
  e.angle+=atan2(sin(a-e.angle),cos(a-e.angle))*min(1,12*dt);
  let s=min(dist(e,dest),rate*dt);
  move(e,sin(a)*s,cos(a)*s,.265);
 }
 e.speed=dist(old,e)/max(.00001,dt);
 if(e.speed<.05)e.rethink=0;
}
function focus(){
 if(hidden)return {type:'out',message:'Выйти из шкафа'};
 let picks=[];
 if(rescue.available()&&dist(p,rescue.root.position)<4.4&&look(p,rescue.root.position)>.55&&clear(p,rescue.root.position))return {type:'talk',message:'Поговорить с Латифовым'};
 for(const v of items)if(!v.got&&dist(v,p)<(v.type==='gate'?2.36:2.02)&&clear(p,v)&&look(p,v)>.27)
   picks.push({type:'spare',target:v,message:v.type==='gate'&&key?'Отпереть выход «Б»':v.message});
 for(const item of level.items)if(!item.got&&dist(p,item)<2.42&&look(p,item)>.24&&clear(p,item))picks.push({type:'item',target:item,message:'Забрать предохранитель'});
 if(dist(p,exit)<2.57&&look(p,exit)>-.12)picks.push({type:'exit',target:exit,message:count===3?'Открыть аварийный выход':'Проверить выход'});
 for(let v of level.lockers){
  if(dist(v,p)<1.88&&(p.x-v.x)*v.dir>.46&&look(p,v)>.07)picks.push({type:'hide',target:v,message:'Спрятаться в шкафу'});
 }
 return picks.sort((a,b)=>dist(a.target,p)-dist(b.target,p))[0];
}
function use(){
 if(state!=='play'||rescue.active)return;
 const pick=focus();
 if(!pick){if(touch)alertText('Подойди ближе и посмотри на предмет',1.7);return}
 const e=enemy;
 if(pick.type==='talk'){chat();return}
 if(pick.type==='spare'){spare(pick);gearUI();return}
 if(pick.type==='out'){
  hidden=null;e.knows=false;sound.effect('unhide');alertText('',0);
 }else if(pick.type==='hide'){
  e.knows=e.chase&&clear(e,p)&&dist(e,p)<10.2;
  hidden=pick.target;if(e.knows){e.memory=copy(p);e.focus=6}
  sound.effect('hide');alertText(e.knows?'Он видел тебя! Выбирайся!':'Ты в укрытии. Прислушайся к шагам.',2.8);
  p.yaw=hidden.dir*PI/2;p.pitch=0;
 }else if(pick.type==='exit'){
  if(count===3){end(true);return}
  sound.effect('locked');alertText('Выход обесточен. Предохранителей не хватает — '+(3-count)+'.',2.7)
 }else{
  pick.target.got=true;count++;
  if(count<3){blackout=mode===0?1.25:3.15;sound.effect('blackout')}else blackout=0;
  sound.effect(count===3?'unlock':'pick');
  alertText(count===3?'Питание восстановлено. Беги к южному выходу!':'Щелчок разнёсся по коридору. Уходи!',3.2);
  e.memory=copy(p);e.rethink=0;e.check=0;
 }
}
function flashlight(){
 if(state!=='play'||hidden||rescue.active)return;
 torch=!torch;$('lamp').classList.toggle('on',torch);sound.effect('torch');
}
function player(dt,elapsed=dt){
 // Keep the first 1.29 s of the knockdown in sync with the spinning kick
 // even if a slow frame delays the cinematic. Resume real time afterwards.
 tickTools(dt,rescue.active?dt:elapsed);
 if(rescue.update(time,dt,enemy,p)){
   sound.update(dt,{speed:0,dist:99,stunned:true,occluded:true});
   return;
 }
 let x=+keys.has('KeyD')-keys.has('KeyA')+stick.x,z=+keys.has('KeyW')-keys.has('KeyS')-stick.z;
 let f=hypot(x,z);if(f>1){x/=f;z/=f}
 if(keys.has('ArrowRight'))p.yaw+=dt*1.84;if(keys.has('ArrowLeft'))p.yaw-=dt*1.84;
 if(keys.has('ArrowUp'))p.pitch+=dt*1.21;if(keys.has('ArrowDown'))p.pitch-=dt*1.21;
 p.pitch=clamp(p.pitch,-1.24,1.24);
 if(crouch&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||runTouch))setCrouch(false);
 low+=((crouch?1:0)-low)*(1-Math.exp(-dt*10));
 const fast=runTouch||keys.has('ShiftLeft')||keys.has('ShiftRight');
 running=!hidden&&f>.09&&fast;
 showSprint(fast);
 const old=copy(p),d=(running?6.6:crouch?1.39:2.73)*dt;
 if(!hidden){
   const steps=max(1,Math.ceil(d/.12)),step=d/steps;
   const dx=step*(cos(p.yaw)*x+sin(p.yaw)*z),dz=step*(sin(p.yaw)*x-cos(p.yaw)*z);
   for(let i=0;i<steps;i++)move(p,dx,dz)
 }
 let speed=dist(p,old)/max(.0001,dt);
 walk+=speed*dt*2.82;
 let sway=$('sway').checked?min(speed*.31,1):0;
 cam.position.set(p.x,1.615-.53*low+sin(walk*2)*.029*sway+sin(time*2)*.005,p.z);
 if(hidden){
  const h=hidden;
  p.yaw=h.dir*PI/2+clamp(atan2(sin(p.yaw-h.dir*PI/2),cos(p.yaw-h.dir*PI/2)),-1.1,1.1);
  cam.position.set(h.x+h.dir*.56,1.687,h.z);
 }
 cam.rotation.set(p.pitch,-p.yaw,sin(walk)*sway*.008,'YXZ');
 speedNow=speed;pursue(dt,speed);
 if(state!=='play')return;
 gearUI();
 const e=enemy,r=dist(p,e);
 let panic=clamp((8.5-r)/7.5,0,1)*(e.chase?1:.44);
 $('hurt').style.opacity=panic*(.64+.24*sin(10*time));
 $('strips').hidden=!hidden;
 if(!hidden&&e.chase&&r<4&&torch&&$('flash').checked&&sin(time*46)>.83)cam.rotation.z+=.013;
 $('zone').textContent=hidden?'Укрытие':zone(p.x,p.z);
 const task=key?'Выход «Б» · Запад':count===3?'Вернись к выходу':'Предохранители <b>'+count+' / 3</b>';
 if($('goal').innerHTML!==task)$('goal').innerHTML=task;
 near=focus();
 let text=near?(touch?'': '[ E ]  ')+near.message:'';
 if(!text&&e.chase&&!hidden&&r<11)text=inSights()&&charges>0&&delay<=0?(touch?'Жми на молнию!':'[ Q ]  Ослепить'):'Беги!';
 if($('hint').textContent!==text)$('hint').textContent=text;
 $('use').classList.toggle('ready',!!near);
 if((noticeTime-=dt)<0)$('notice').style.opacity=0;
 const pan=((e.x-p.x)*cos(p.yaw)+(e.z-p.z)*sin(p.yaw))/max(.1,r);
 sound.update(dt,{speed,running,hidden:!!hidden,dist:r,pan:clamp(pan,-1,1),pursuerSpeed:e.speed,chasing:e.chase,occluded:!clear(p,e),crouch,stunned:e.stun>0,flashReady:charges>0&&!delay,blackout:blackout>0});
}
function capture(){
 state='attack';attack=.001;hidden=null;$('strips').hidden=true;$('top').hidden=true;$('hud').hidden=false;document.body.classList.add('grabbed');
 sound.effect('caught');resetInput();enemy.speed=0;enemy.angle=faceYaw(p.x-enemy.x,p.z-enemy.z);
}
function catchView(dt){
 attack+=dt;
 let a=min(attack/.44,1),e=enemy;
 actor.head.getWorldPosition(headPos);
 const kick=$('sway').checked?.065*Math.exp(-(((attack-.86)/.21)**2)):0;
 const d=(cam.aspect<.82?.57:.512)+max(0,.32*(1-a)*(1-a))-kick;
 const v=lookVec.set(headPos.x+d*sin(e.angle),headPos.y-.019,headPos.z+d*cos(e.angle));
 cam.position.lerp(v,min(1,dt*17));
 cam.lookAt(headPos);
 if($('sway').checked)cam.rotation.z+=.029*sin(attack*18);
 $('hurt').style.opacity=$('flash').checked?.49+.21*sin(attack*19):.44;
 if(attack>1.48)end(false);
}
function drawMap(){
 const g=$('map').getContext('2d');g.save();g.scale(24,24);g.translate(20,17);
 function rect(x,z,w,d,col){g.fillStyle=col;g.fillRect(x-w/2,z-d/2,w,d)}
 function dot(x,z,r,col){g.beginPath();g.arc(x,z,r,0,PI*2);g.fillStyle=col;g.fill()}
 rect(0,0,36,30,'#29363a');
 for(let x of [-8,8])for(let z of [-6.5,6.5])rect(x,z,11.2,8.9,'#1c2728');
 for(let v of level.walls)rect(v.x,v.z,max(v.w,.22),max(v.d,.22),'#bcc4be');
 for(let v of level.lockers)rect(v.x,v.z,1.05,1.65,'#6bacbf');
 g.fillStyle='#eff1d3';g.textAlign='center';g.font='1.25px Oswald';
 for(let [x,z] of [[-8,-6.5],[8,-6.5],[-8,6.5],[8,6.5]]){
  let [number,name]=zone(x,z).split(' · ');g.fillText(number,x,z-2.15);g.fillText(name,x,z+2.42,10);
 }
 for(let v of level.items)if(!v.got)dot(v.x,v.z,.53,'#ffb339');
 rect(0,14.98,4.4,.51,'#e95840');g.fillStyle='#ffa080';g.fillText('ВЫХОД',0,16.59);
 for(const v of items)if(!v.got){
   if(v.type==='note')rect(v.x,v.z,.76,.92,'#a4d3ff');
   else if(v.type==='safe'||v.type==='gate'){
    dot(v.x,v.z,.89,v.type==='safe'?'#acd2ef':'#e95840');g.font='1.22px Oswald';g.fillStyle='#122626';g.fillText(v.type==='safe'?'С':'Б',v.x,v.z+.43)
   }else{
    rect(v.x,v.z,1,.34,'#86dbaf');rect(v.x,v.z,.34,1,'#86dbaf')
   }
  }
 if(ring)dot(ring.x,ring.z,.42,'#ffa17d');
 mapNotes();
 g.translate(p.x,p.z);g.rotate(p.yaw);g.fillStyle='white';g.strokeStyle='#0c212b';g.lineWidth=.17;
 g.beginPath();g.moveTo(0,-1.1);g.lineTo(-.73,.81);g.lineTo(0,.51);g.lineTo(.73,.81);g.closePath();g.fill();g.stroke();g.restore();
}
function begin(){
 if(!level)return;
 state='play';ui='';count=0;runTouch=false;rescue.reset();document.body.classList.remove('grabbed');
 notes.clear();digits=String(floor(100+rnd(900)));pin='';charges=clocks=[3,2,1][mode];
 bag=mode===0;key=false;ring=null;burst=delay=blackout=shots=usedAlarm=slips=speedNow=low=0;setCrouch(false);
 for(const v of items)v.got=false;
 torch=true;hidden=null;playTime=0;walk=0;attack=0;
 p={x:0,z:13,yaw:0,pitch:-.028};
 enemy={x:-15.55,z:-12.9,index:1,angle:PI*.36,chase:false,speed:0,knows:false,focus:0,rethink:0,track:[],memory:null,check:mode===2?.4:2.8,stun:0,distract:0};
 for(let f of level.items)f.got=false;
 resetInput();gearUI();sound.start();sound.pause(false);sound.effect('start');
 $('menu').hidden=$('panel').hidden=true;$('hud').hidden=$('top').hidden=$('plan').hidden=$('stop').hidden=false;
 $('lamp').classList.add('on');$('hurt').style.opacity=0;
 alertText(touch?'Включи «БЕГ» и двигай джойстик. Щит зовёт Латифова.':'Shift — бег   ·   R — бег вкл/выкл   ·   H — помощь   ·   E — действие   ·   M — план',5.7);
 requestLook();lastFrame=performance.now();
}
function end(won,secret=false){
 document.body.classList.remove('grabbed');state='end';sound.effect(won?'win':'locked');
 $('ending').textContent=won?'СНАРУЖИ   /   00:13':'КОРПУС 13   /   ЗАПИСЬ ПРЕРВАНА';
 $('headline').textContent=won?'Ты выбрался':'Он тебя нашёл';
 $('epilogue').textContent=won?'За спиной захлопнулась дверь. В тёмном окне на первом этаже кто-то всё ещё смотрит тебе вслед.':'Сверни за угол, выключи фонарь и спрячься, пока смотритель не видит тебя. Беги только в опасности.';
 $('score').textContent='ВРЕМЯ  '+fmt(playTime)+'    /    НАЙДЕНО  '+count+' ИЗ 3';
 if(secret){
    $('ending').textContent='ВЫХОД Б   /   АРХИВ 13';
    $('headline').textContent='Последний кадр';
    $('epilogue').textContent='Ты вышел через пожарную дверь. Утром в проявленной плёнке нашёлся снимок двора. Под окном стоял ты. Смотритель был по эту сторону камеры.';
  }
  let best='';
  if(won){
   const k=mode+'_'+(secret?'west':'main');
   if(!record[k]||playTime<record[k]){record[k]=playTime;persist()}
   best='  ·  РЕКОРД '+fmt(record[k]);
  }
  $('score').textContent=rank[mode].toUpperCase()+'  ·  '+fmt(playTime)+best+'\nПРЕДОХРАНИТЕЛИ '+count+'/3   ·   ЗАПИСИ '+notes.size+'/3\nВСПЫШКИ '+shots+'   ·   ПРИМАНКИ '+usedAlarm+'\nВЫЗОВЫ ЛАТИФОВА  '+rescue.uses;
  $('top').hidden=$('hud').hidden=true;$('strips').hidden=true;$('hurt').style.opacity=won?0:.46;
 panel('result');$('closePanel').hidden=true;
}
function home(){
 state='menu';ui='';rescue.reset();runTouch=false;document.body.classList.remove('grabbed');ring=null;key=false;blackout=burst=0;resetInput();document.exitPointerLock?.();sound.pause(true);
 $('top').hidden=$('menu').hidden=false;$('hud').hidden=$('panel').hidden=$('plan').hidden=$('stop').hidden=$('strips').hidden=true;
 $('hurt').style.opacity=0;attack=0;menuPhase=0;
}
function panel(which){
 if(state==='attack')return;
 if(state==='play'){state='paused';sound.pause(true);resetInput();document.exitPointerLock?.()}
 if(which==='settings'||which==='info')cameFrom=ui;
 ui=which;
 if(which==='mapPanel')drawMap();
 $('top').hidden=true;$('panel').hidden=false;$('closePanel').hidden=false;
 for(let n of document.querySelectorAll('article>div'))n.hidden=n.id!==which;
 document.querySelector('article').scrollTop=0;
}
function resume(){
 state='play';ui='';$('panel').hidden=true;$('top').hidden=false;
 resetInput();sound.pause(false);requestLook();lastFrame=performance.now();
}
function back(){
 if(ui==='photo'){panel('settings');cameFrom=state==='menu'?'':'paused';return}
 if(state==='end')return home();
 if(state==='menu'){$('panel').hidden=true;$('top').hidden=false;ui='';return}
 if(ui==='info'||ui==='settings')return panel('paused');
 if(state==='paused')resume();
}
function plan(){if(rescue.active)return;if(ui==='mapPanel')return back();if(state==='play'){sound.effect('map');panel('mapPanel')}}
function requestLook(){
 if(touch||document.pointerLockElement||!canvas.requestPointerLock)return;
 try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
}
$('play').onclick=$('again').onclick=$('retry').onclick=begin;
$('guide').onclick=$('how').onclick=()=>panel('info');
$('prefs').onclick=$('configure').onclick=()=>panel('settings');
$('portrait').onclick=()=>panel('photo');
$('resume').onclick=resume;$('stop').onclick=()=>panel('paused');$('plan').onclick=plan;
$('closePanel').onclick=back;
for(let n of document.querySelectorAll('.back'))n.onclick=back;
for(let n of document.querySelectorAll('.home'))n.onclick=home;
$('audio').onclick=()=>{muted=!muted;sound.mute(muted);$('audio').querySelector('use').setAttribute('href',muted?'#muted':'#sound');$('audio').title=muted?'Включить звук':'Выключить звук'};
$('full').onclick=()=>{let a=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();a?.catch(()=>{})};
$('quality').onchange=()=>{autoScale=1;size()};
$('use').onclick=use;$('lamp').onclick=flashlight;
$('talk').onclick=chat;$('sprint').onclick=$('runKey').onclick=sprint;$('assist').onclick=assist;
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 let k=e.code;
 if(state==='dialogue'){rescue.conversation.keyboard(e);return}
 if(k==='KeyH'&&(state==='play'||state==='attack')){e.preventDefault();assist();return}
 if(k==='Escape'){if(state==='play')panel('paused');else if(ui)back();return}
 if(ui==='lock'){
  if(k==='Backspace'||k==='Enter'||/^[0-9]$/.test(e.key)){e.preventDefault();padAction(k==='Backspace'?'⌫':k==='Enter'?'OK':e.key)}
  return
 }
 if(k==='KeyM'||k==='Tab'&&state==='play'){e.preventDefault();plan();return}
 if(state!=='play')return;
 keys.add(k);if(k==='KeyR')sprint();if(k==='KeyC')quiet();if(k==='KeyQ')defend();if(k==='KeyG')distract();if(k==='KeyE'||k==='Space')use();if(k==='KeyF')flashlight();if(k==='KeyP')panel('paused');
});
window.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('pointerlockchange',()=>{if(state==='play'&&!document.pointerLockElement&&!touch)panel('paused')});
function left(){if(state==='play')panel('paused');else resetInput()}
window.addEventListener('blur',left);document.addEventListener('visibilitychange',()=>{if(document.hidden)left()});
let drag=null,thumb=null;
function turn(dx,dy,rate){
 if(state!=='play'||rescue.active)return;
 const f=Number($('sensitivity').value)*rate;
 p.yaw+=dx*f;p.pitch=clamp(p.pitch-dy*f,-1.24,1.24);
}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)turn(e.movementX,e.movementY,.00242)});
canvas.onpointerdown=e=>{
 if(state!=='play'||drag)return;
 if(e.pointerType==='touch')switchInput(true);
 if(!touch&&document.pointerLockElement===canvas){if(e.button===0)defend();if(e.button===2)distract();if(e.button===1)assist();return}
 if(!touch&&!document.pointerLockElement)requestLook();
 drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
 if(drag?.id!==e.pointerId||document.pointerLockElement)return;
 turn(e.clientX-drag.x,e.clientY-drag.y,touch?3.2/min(innerHeight,innerWidth):.004);
 drag.x=e.clientX;drag.y=e.clientY;
};
canvas.onpointercancel=canvas.onpointerup=e=>{if(e.pointerId===drag?.id)drag=null};
function joy(e){
 if(e.pointerId!==thumb)return;
 const b=$('stick').getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2;
 const f=max(b.width*.32,hypot(x,y));
 stick.x=x/f;stick.z=y/f;
 $('stick').firstElementChild.style.transform='translate('+stick.x*b.width*.32+'px,'+stick.z*b.width*.32+'px)';
}
$('stick').onpointerdown=e=>{thumb=e.pointerId;$('stick').setPointerCapture(thumb);joy(e)};
$('stick').onpointermove=joy;
$('stick').onpointerup=$('stick').onpointercancel=e=>{if(thumb===e.pointerId){thumb=null;stick.x=stick.z=0;$('stick').firstElementChild.style.transform=''}};
// Optional local replacement. A user-selected image never leaves the browser.
const crop=$('faceView'),cx=crop.getContext('2d');
let portrait=null,dx=0,dy=0,grab=null,userTex=null;
function draw(){
 if(!portrait)return;
 let s=Number($('zoom').value)*max(crop.width/portrait.width,crop.height/portrait.height);
 cx.fillStyle='#332a24';cx.fillRect(0,0,384,512);
 cx.drawImage(portrait,192+dx-portrait.width*s/2,256+dy-portrait.height*s/2,portrait.width*s,portrait.height*s);
}
$('file').onchange=()=>{
 let f=$('file').files[0];if(!f)return;
 let a=new Image(),url=URL.createObjectURL(f);
 a.onload=()=>{portrait=a;dx=dy=0;$('zoom').value=1;draw();$('apply').disabled=false;URL.revokeObjectURL(url)};
 a.onerror=()=>{URL.revokeObjectURL(url);alert('Не удалось открыть фото. Попробуй JPG или PNG.')};a.src=url;
};
$('zoom').oninput=draw;
crop.onpointerdown=e=>{grab=[e.clientX,e.clientY];crop.setPointerCapture(e.pointerId)};
crop.onpointermove=e=>{if(!grab)return;let f=384/crop.clientWidth;dx+=(e.clientX-grab[0])*f;dy+=(e.clientY-grab[1])*f;grab=[e.clientX,e.clientY];draw()};
crop.onpointerup=crop.onpointercancel=()=>grab=null;
$('apply').onclick=()=>{let c=document.createElement('canvas');c.width=384;c.height=512;c.getContext('2d').drawImage(crop,0,0);
 userTex?.dispose();userTex=new T.CanvasTexture(c);userTex.colorSpace=T.SRGBColorSpace;actor.setFace(userTex);back()};
$('resetFace').onclick=()=>{actor.setFace(null);userTex?.dispose();userTex=null;portrait=null;cx.clearRect(0,0,384,512);$('apply').disabled=true;$('file').value='';back()};
function size(){
 if(!renderer)return;
 lastFrame=performance.now()-65;
 deviceScale=min(1.6,Number($('quality').value)*autoScale,Math.sqrt((touch?1160000:2150000)/(innerWidth*innerHeight)));
 renderer.setPixelRatio(deviceScale);renderer.setSize(innerWidth,innerHeight,false);optics?.resize();
 cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:68;cam.updateProjectionMatrix();
}
window.addEventListener('resize',size);
const fmt=s=>String(floor(s/60)).padStart(2,'0')+':'+String(floor(s)%60).padStart(2,'0');
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden||state==='loading')return;
 let frameDuration=now-lastFrame;
 if((state==='menu'||ui)&&frameDuration<49)return;
 lastFrame=now;const dt=clamp(frameDuration*.001,.0001,.1);
 time+=dt;
 if(state==='play'){
  playTime+=dt;player(dt,max(0,frameDuration*.001));
  if(++frames>6){frameAvg=frameAvg*.94+frameDuration*.06;
   if(frames>25&&frameAvg>38&&autoScale>.63){autoScale*=.82;size();frames=frameAvg=0}
  }
 }
 const menu=state==='menu';
 if(menu){
   menuPhase+=dt;let v=cam.aspect;
   const u=sin(menuPhase*.26);
   cam.position.set((v<1?-.25:-.58)+u*.063,1.54+sin(menuPhase*.55)*.018,11.72);
   const horizontal=v<1?clamp(.62-v*.3,.34,.477):.252;
   cam.rotation.set(v<1?-.015:-.067,Math.atan(min(.61,v*horizontal)),.014,'YXZ');
   actor.root.position.set(v<1?-.1:.04,0,v<1?6.3:7.45);
   actor.root.rotation.y=v<1?-.038:-.142;
   actor.step(time,dt,0,false,0);actor.knock(-1);
   $('stamp').textContent='00:'+fmt(780+menuPhase);
 }else if(state==='dialogue'){
   rescue.conversation.draw(time,dt)
 }else if(state==='play'||state==='attack'){
   actor.root.position.set(enemy.x,0,enemy.z);actor.root.rotation.y=enemy.angle;
   actor.step(time,dt,enemy.speed,enemy.chase,min(1,attack*2.67),enemy.down?0:min(1,enemy.stun*2.8));
   actor.knock(enemy.down?30-enemy.stun:-1,enemy.space,enemy.flight||0);
   if(state==='attack')catchView(dt);
 }
 const talking=state==='dialogue';
 let intensity=talking?.32:rescue.active?.61:menu?.10:torch&&!hidden?1:0;
 if(state==='attack'||state==='end'&&attack)intensity=.44;
 const f=$('flash').checked?Math.pow(burst/.43,2):0;
 const high=$('quality').value!=='0.68'&&autoScale>.72;
 const dark=blackout&&!talking?min(1,blackout*2.3):0;
 const gain=Number($('brightness').value)*(1-dark*(torch?.38:.59));
 const danger=!menu&&enemy.chase?clamp(1-dist(p,enemy)/11,0,1):0;
 level.update(time,intensity*(1+dark*.45),actor.root,gain,attack,menu,{flash:f,powered:!menu&&count===3,occluded:!menu&&!rescue.active&&!clear(p,enemy),high,talking,assist:rescue.active||talking,air:!menu&&enemy.down&&enemy.stun<29.96&&enemy.stun>29.22,down:!menu&&enemy.down&&enemy.stun<29.5});
 gear.update(time,ring,key,menu);
 optics.draw({t:time,dt,menu,walk,speed:speedNow,running,low,burst,charges,delay,panic:danger,attack,high,torch,touch,blackout:dark,showCamera:!menu&&!talking&&!rescue.active&&!attack&&!hidden&&$('equipment').checked,sway:$('sway').checked,flash:f});
}
function init(){
 try{
  const grain=document.createElement('canvas');grain.width=grain.height=170;let g=grain.getContext('2d'),px=g.createImageData(170,170);
  for(let i=0;i<px.data.length;i+=4){px.data[i]=px.data[i+1]=px.data[i+2]=rnd(255);px.data[i+3]=255}
  g.putImageData(px,0,0);$('film').style.backgroundImage='url('+grain.toDataURL()+')';
  renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
  scene=new T.Scene();scene.background=new T.Color(0x111b20);scene.fog=new T.FogExp2(0x17232b,.047);
  cam=new T.PerspectiveCamera(68,1,.026,59);size();
  level=buildCampus(T,scene,cam,makeSurfaces(T));actor=createStalker(T);scene.add(actor.root);
  gear=makeGear(T,scene);items=gear.all;
  actor.setLogo?.($('logo').checked);
  optics=makeOptics(T,renderer,scene,cam);
  level.solids.push({x1:2.63,x2:4.06,z1:-15,z2:-14.25,high:false},{x1:-18,x2:-17.55,z1:2.3,z2:4.16,high:false});
  nav=paths();rescue=createRescue(T,scene,cam,valid,clear,nav,sound);home();lastFrame=performance.now()-100;
  frame(performance.now());$('load').hidden=true;
 }catch(err){
  $('loadText').textContent='Для игры нужен WebGL. Открой страницу в браузере с аппаратным ускорением.';
  console.error(err);
 }
}
setupExtras();
Promise.race([document.fonts.load('18px Oswald'),new Promise(r=>setTimeout(r,1400))]).catch(()=>{}).then(()=>requestAnimationFrame(init));
})();
