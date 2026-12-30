'use strict';
(()=>{
const $=id=>document.getElementById(id),T=window.THREE, canvas=$('world'), sound=createCampusSound();
const {sin,cos,atan2,hypot,abs,min,max,floor,round,PI}=Math;
const clamp=(x,a,b)=>min(b,max(a,x)),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),copy=({x,z})=>({x,z});
let time=0,playTime=0,state='loading',ui='',cameFrom='',cam,scene,level,actor,renderer,nav;
let p,enemy,rescue,deviceScale=1,count,torch=true,running=false,runTouch=false,hidden=null,muted=false;
let attack=0,walk=0,noticeTime=0,near=null,lastFrame=0,menuPhase=0,autoScale=1,frameAvg=0,frames=0;
const keys=new Set(),stick={x:0,z:0},exit={x:0,z:14.51},lookVec=new T.Vector3(),headPos=new T.Vector3();
const perf=window.K13Perf;
if(perf.mobile){
 const quality=$('quality');
 quality.add(new Option('Авто','auto'),0);
 quality.value='auto'
}
let touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const rnd=x=>Math.random()*x;
function switchInput(value){touch=value;document.body.classList.toggle('touch',touch);$('full').hidden=!document.documentElement.requestFullscreen;}
switchInput(touch);
let gear,optics,items,mode=1,record={},digits='',pin='',notes=new Set(),charges=0,clocks=0,bag=false,key=false;
let burst=0,delay=0,blackout=0,crouch=false,low=0,ring=null,shots=0,usedAlarm=0,slips=0,speedNow=0,savedTarget=null;
const rank=['Знакомство','Обычная','Тяжёлая'];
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
  for(const id of ['brightness','sensitivity','quality','sway','flash','equipment','logo','scares6']){
    const el=$(id);
    // Old builds saved "1" even when the default had never been changed.
    if(id==='quality'&&perf.mobile&&!s.graphics14&&s[id]==='1')continue;
    if(s[id]!=null){if(el.type==='checkbox')el.checked=!!s[id];else if(id!=='quality'||Array.from(el.options).some(o=>o.value===s[id]))el.value=s[id]}
  }
 }catch{}
 $('modeLabel').textContent=rank[mode];
}
function persist(){
 const data={mode,record,graphics14:true};
 for(const id of ['brightness','sensitivity','quality','sway','flash','equipment','logo','scares6'])data[id]=$(id).type==='checkbox'?$(id).checked:$(id).value;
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
 $('readDone').textContent='Забрать страницу';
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
  if(exam())return alertText('Сдать экзамен можно только на крыше.');
  if(survival())return alertText('Снаружи опасно до шести утра.');if(key)return end(true,true);
  sound.effect('locked');alertText('Дверь «Б». Ключ заперт в северном сейфе.');return
 }
 if(v.type==='safe'){
  if(notes.size<3){alertText('Нужны три записи дежурного. В журнале '+notes.size+' из 3.');sound.effect('locked');return}
  pin='';$('safeCode').textContent='Код из журнала  [ '+codeHint()+' ]';$('pin').textContent='–––';panel('lock');return
 }
 if(v.type==='supply'){
  if(!exam()||!N.zero)charges++;clocks++;v.got=true;if(exam()&&N.zero)return alertText('Взял будильник. Вспышка отключена.');sound.effect('supply');alertText('В ящике один заряд вспышки и один будильник.');return
 }
 if(v.type==='bag'){
  if(exam())return alertText('Рюкзак не спасёт на экзамене.');
  if(bag){alertText('Рюкзак уже на тебе. Запасной останется здесь.');return}
  bag=true;v.got=true;sound.effect('supply');alertText('Рюкзак на тебе. При захвате он даст шанс вырваться.',3.9);
 }
}
function setCrouch(enabled){
 crouch=enabled;$('quietStep').classList.toggle('active',enabled);$('quietStep').setAttribute('aria-pressed',String(enabled));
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
 quietVoice();const escortBefore=rescue.following;state='dialogue';ui='dialogue';resetInput();sound.pause(true);
 document.exitPointerLock?.();$('top').hidden=$('hud').hidden=$('strips').hidden=true;
 $('hurt').style.opacity=0;
 $('talk').querySelector('span').textContent='ПОГОВОРИТЬ';
 rescue.startChat(()=>{
    rescue.stopChat();$('hud').hidden=false;if($('strips').hidden!==!hidden)$('strips').hidden=!hidden;
    resume();if(rescue.following!==escortBefore)alertText(rescue.following?'Латифов идёт с тобой.':'Латифов останется здесь.',3)
 },muted,askGuide);
}
function assist(){
 if(in404())return;
 if(!allowsHero()||watch>=0||duct)return;
 if(state==='play'&&enemy.down&&rescue.available()){chat();return}
 if((state!=='play'&&state!=='attack')||rescue.active||enemy.down)return;
 if(!rescue.enter(enemy,voice)){
   if(state==='play')alertText(rescue.cooldown?'Латифову нужен отдых. Ещё '+Math.ceil(rescue.cooldown)+' с.':'Слишком тесно для поединка. Выйди в коридор.');return
 }
 XIII.award("heroCall");hp=max(hp,30);N.crawl=N.rage=N.scare=0;N.imm=3;actor.root.rotation.x=actor.root.rotation.z=actor.root.position.y=0;hidden=null;
 lastFrame=performance.now();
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
 if(in404())return roomUse();
 if(state!=='play'||duct)return;
 if(watch>=0)return cctv((watch+1)%6);
 if(hunts())return runnerAction('shout');
 if(rescue.active)return rescue.help();
 if(state!=='play'||hidden||rescue.active)return;
 if(exam()&&N.zero)return alertText('Вспышка отключена в этом билете.');
 if(!charges||delay>0){sound.effect('empty');alertText(!charges?'Зарядов нет. Проверь ящики на скамьях.':'Вспышка заряжается…',1.6);return}
 const echo=echoActive()&&look(p,N.echo)>.68&&clear(p,N.echo)&&dist(p,N.echo)<9;
 const red=deanActive()&&look(p,N.dean)>.71&&clear(p,N.dean)&&dist(p,N.dean)<9;
 if(!red&&!echo&&!inSights()){alertText('Наведи прицел на смотрителя с расстояния до 9 м.',1.9);return}
 charges--;shots++;burst=.43;delay=3.3;
 if(red){N.dean.freeze=4.2;if(!echo&&!inSights()){sound.effect('burst');alertText('Декан ослепл!');return}}
 if(echo){
  N.echo.freeze=5;N.cloneTime=0;
  if(!inSights()){sound.effect('burst');alertText(nightmare()?'Тень замерла на 5 секунд.':'Тень рассеялась.');return}
 }
 N.crawl=0;enemy.angle=faceYaw(p.x-enemy.x,p.z-enemy.z);
 freeEscape(exam()?2.55:[4.8,3.8,2.55][mode]);sound.effect('burst');sound.effect('dazed');alertText('Уходи, пока он не видит!',1.8)
}
function distract(){
 if(in404())return;
 if(duct||watch>=0)return;if(hunts())return runnerAction('dash');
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
 ring={...hit,joke:mission==='story'&&N.bonus7,age:0,from:{...copy(p),y:cam.position.y-.21},yaw:PI-p.yaw,flight:.25+d*.044,rings:0};
 clocks--;usedAlarm++;sound.effect('lure');
 if(ring.joke){N.bonus7=false;alertText('Хохот отвлечёт смотрителя на 7 секунд!');return}alertText('Будильник брошен. Уйди из поля зрения.',2.5)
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
   if(ring.joke){if(!ring.rings)laugh()}else sound.effect('ring',pan);
   if(!ring.rings){
    enemy.distract=ring.joke?7:[2.6,1.82,1.17][mode];enemy.chase=false;enemy.knows=false;enemy.focus=0;enemy.check=0;
   }
   if(!enemy.chase){enemy.memory=copy(ring);enemy.rethink=0}
   ring.rings++;
  }
  if(elapsed>(ring.joke?7.04:4.95))ring=null;
 }
}
function label(node,value){
 if(node.textContent!==String(value))node.textContent=value
}
function gearUI(){
 label($('vitals').querySelector('b'),hp);
 $('vitals').classList.toggle('low',hp<40);
 label($('loot6'),stashSize()+'/'+maxSlots());
 const charged=!!N.bonus7&&mission==='story';
 $('lure').classList.toggle('bonus7',charged);
 const labelG=hunts()?'Рывок':charged?'Хохот':'Будильник';
 if($('lure').querySelector('span').textContent!==labelG)$('lure').querySelector('span').textContent=labelG;
 const ok=!hunts()&&inSights()&&delay===0&&charges>0;
 $('reticle').classList.toggle('ready',ok);$('burst').classList.toggle('active',ok);
 $('burst').classList.toggle('spent',hunts()?N.shoutCD>0:!charges||delay>0);
 $('lure').classList.toggle('spent',hunts()?N.dashCD>0:!clocks||!!ring);
 $('lure').classList.toggle('active',!!ring);
 for(const [el,n] of [['#burst b',hunts()?(Math.ceil(N.shoutCD)||'✓'):charges],['#lure b',hunts()?(Math.ceil(N.dashCD)||'✓'):clocks],['#noteCount b',notes.size+'/3']]){
   const tag=document.querySelector(el);if(tag.textContent!==String(n))tag.textContent=n
 }
 if($('bagState').hidden!==!bag)$('bagState').hidden=!bag;
 if($('keyState').hidden!==!key)$('keyState').hidden=!key;
 if(!hunts())label($('daze'),!enemy.down&&enemy.stun>0?'Можно бежать  ·  '+enemy.stun.toFixed(1).replace('.',',')+' с':'');
 $('whiteout').style.opacity=$('flash').checked?Math.pow(burst/.43,2)*.73:0;
}
function hub13(section){
 home();state='external';ui='';for(const id of ['menu','top','hud','panel','hurt','strips'])$(id).hidden=true;
 XIII.open({T,renderer,tex:surfaces7,sound,muted:()=>muted,resize:size,exit(){size();home()}},section)
}
function setupExtras(){
 $('hub13').onclick=()=>hub13('case');
 $('plus13').onclick=()=>{if(!in404()||state!=='play')return;state='external';resetInput();document.exitPointerLock?.();$('hud').hidden=$('top').hidden=true;
 Jokes13.open({sound,muted:()=>muted,award:XIII.award,deaths:XIII.recent(),exit(){state='play';$('hud').hidden=false;resume()}})};

 $('fun7').onclick=()=>enter404(true);$('exit7').onclick=exit404;$('list7').onclick=list404;
 $('hard7').onclick=()=>launch('exam');
 $('sign7').onclick=()=>{mission='exam';begin()};
 $('edit7').onclick=()=>{home();launch('exam')};
 $('all7').onclick=()=>{const v=!flags().every(Boolean);for(const n of document.querySelectorAll('#ticket7 input'))n.checked=v;updateTicket()};
 for(const n of document.querySelectorAll('#ticket7 input'))n.onchange=updateTicket;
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
 drag=null;thumb=null;hover.reset();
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
function clear(a,b,r=0,eye=true,solids=level.solids){
 const dx=b.x-a.x,dz=b.z-a.z;
 for(const v of solids){
  if(eye&&!v.high)continue;
  const x1=v.x1-r,x2=v.x2+r,z1=v.z1-r,z2=v.z2+r;
  if(max(a.x,b.x)<x1||min(a.x,b.x)>x2||max(a.z,b.z)<z1||min(a.z,b.z)>z2)continue;
  let x0=(x1-a.x)/(dx||1e-8),x3=(x2-a.x)/(dx||1e-8),z0=(z1-a.z)/(dz||1e-8),z3=(z2-a.z)/(dz||1e-8);
  if(max(0,min(x0,x3),min(z0,z3))<=min(1,max(x0,x3),max(z0,z3)))return false;
 }
 return true;
}
function move(v,dx,dz,r=.28){
 if(dx&&valid(v.x+dx,v.z,r)&&(state!=='play'||!collide(v,dx,0,r)))v.x+=dx;
 if(dz&&valid(v.x,v.z+dz,r)&&(state!=='play'||!collide(v,0,dz,r)))v.z+=dz;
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
 return {path,point,N,width:W};
}
// Latifov's directions. Fuses sit on solid desks, so seed the walking grid
// with places where the player can actually reach an item, not the desks.
let guideField=null,guideStep=null;
const guidePoint=new T.Vector3();
const halfX=v=>v.type==='door'?(v.axis==='x'?v.w*.5:.08):.606;
const halfZ=v=>v.type==='door'?(v.axis==='z'?v.w*.5:.08):.305;
const blocksWalk=v=>v.sealed||v.type==='desk'&&!v.tipped;
function guideGoals(){
 return floorId===1?campus.items.filter(v=>!v.got):points.filter(v=>v.type==='stairs'&&(floorId<1?v.to>floorId:v.to<floorId))
}
function guideName(v){
 return v.type==='stairs'?(v.to>floorId?'Вверх':'Вниз')+' · '+fName(v.to):v.type==='door'?'Разбери баррикаду':zone(v.x,v.z)
}
function guideGrid(){
 // A single reverse flood serves all subsequent positions, even after a detour.
 const blocks=points.filter(blocksWalk),goals=guideGoals();
 const extra=blocks.map(v=>({x1:v.x-halfX(v),x2:v.x+halfX(v),z1:v.z-halfZ(v),z2:v.z+halfZ(v)}));
 const cells=nav.N,dirs=[1,-1,nav.width,-nav.width];
 const next=new Int32Array(cells.length),ends=[],q=new Int32Array(cells.length);
 let head=0,tail=0;
 for(const n of cells)if(n){
   if(extra.some(b=>n.x>b.x1-.29&&n.x<b.x2+.29&&n.z>b.z1-.29&&n.z<b.z2+.29)){next[n.i]=-1;continue}
   for(const v of goals)if((n.x-v.x)**2+(n.z-v.z)**2<=3.24&&clear(n,v)){
     next[n.i]=n.i;ends[n.i]=v;q[tail++]=n.i;break
   }
 }
 function flood(){
   while(head<tail){
     const i=q[head++];
     for(const d of dirs){
       const j=i+d;
       if(cells[j]&&!next[j]){next[j]=i;ends[j]=ends[i];q[tail++]=j}
     }
   }
 }
 flood();
 // If every exit from a room is boarded up, lead to a removable barrier.
 for(const door of blocks)if(door.sealed)for(const n of cells){
   if(n&&!next[n.i]&&dist(n,door)<1.64&&clear(n,door)){
     next[n.i]=n.i;ends[n.i]=door;q[tail++]=n.i
   }
 }
 flood();
 return {nav,blocks,count,next,ends,extra};
}
function guideRoute(){
 if(!N.guide||!allowsHero()||count>=3||in404())return null;
 const field=guideField;
 if(!field||field.nav!==nav||field.count!==count||field.blocks.some(v=>!blocksWalk(v))||
    points.some(v=>blocksWalk(v)&&!field.blocks.includes(v))){
   guideField=guideGrid();guideStep=null
 }
 if(guideStep&&dist(guideStep.origin,p)<.21)return guideStep;
 const {next,ends,extra}=guideField,cells=nav.N;
 const open=v=>clear(p,v,.28,false)&&clear(p,v,.28,false,extra);
 let i=nav.point(p);
 if(!ends[i]){
   // Feet may touch a wall or a newly placed board between two grid cells.
   let best=1.25;
   for(const n of cells)if(n&&ends[n.i]&&dist(p,n)<best&&clear(p,n,.19,false)&&clear(p,n,.19,false,extra)){i=n.i;best=dist(p,n)}
 }
 if(!ends[i])return null;
 const goal=ends[i],line=[copy(p)];
 while(next[i]!==i){line.push(cells[i]);i=next[i]}
 line.push(cells[i],goal);
 let turn=1;
 for(let j=1;j<line.length-1&&j<=14;j++)if(open(line[j]))turn=j;
 const close=dist(p,goal)<(goal.type==='stairs'?2.74:goal.type==='door'?2.14:2.31)&&clear(p,goal);
 const ahead=close?goal:line[turn];
 let meters=dist(p,ahead);
 if(!close)for(let j=turn+1;j<line.length;j++)meters+=dist(line[j-1],line[j]);
 return guideStep={origin:line[0],line,goal,ahead,meters,close}
}
function hideGuide(){
 $('fuseGuide').hidden=$('guidePin').hidden=true
}
function showGuide(){
 if(!N.guide||hidden||count>=3){
   if(!$('fuseGuide').hidden)hideGuide();
   return
 }
 const step=guideRoute();
 if(!step)return hideGuide();
 const {goal,ahead,meters,close}=step;
 const angle=atan2(ahead.x-p.x,p.z-ahead.z)-p.yaw;
 $('fuseGuide').hidden=false;
 label($('guideRoom'),guideName(goal));
 label($('guideMeters'),close?'рядом':round(meters)+' м');
 $('guideArrow').style.transform='rotate('+angle+'rad)';
 const pin=$('guidePin');
 // Anchor the diamond above the actual fuse, never on the other side of a wall.
 if(!goal.type&&dist(p,goal)<8&&clear(p,goal)){
    cam.updateMatrixWorld();
    const v=guidePoint.set(goal.x,2.04,goal.z).project(cam);
    if(v.z<1&&v.z>0&&abs(v.x)<.93&&abs(v.y)<.84){
      pin.style.left=(50+v.x*50)+'%';pin.style.top=(50-v.y*50)+'%';pin.hidden=false;return
    }
 }
 pin.hidden=true
}
function askGuide(){
 if(count===3)return {reply:survival()?'Все три у тебя, брат. Держись до шести утра!':'Все три у тебя, брат. Южный выход открыт!'};
 N.guide=true;
 const step=guideRoute();
 return {reply:survival()?'Я отметил предохранители на плане. Смотри на стрелку и продержись до шести утра.':null,
   route:'Первый этаж · '+campus.items.filter(v=>!v.got).map(v=>zone(v.x,v.z).replace(' · ',' ')).join(', '),
   next:step?'Идти по стрелке · '+guideName(step.goal):'Идти по стрелке'}
}
function traceGuide(g){
 const button=$('guideSwitch');
 button.hidden=!allowsHero()||N.guide==null||count===3;
 if(button.hidden)return;
 button.setAttribute('aria-pressed',String(N.guide));
 label(button,N.guide?'Скрыть маршрут Латифова':'Показать маршрут Латифова');
 const step=guideRoute();if(!step)return;
 const v=step.goal;
 $('mapKey').textContent='Латифов → '+guideName(v)+'  ·  '+round(step.meters)+' м. '+$('mapKey').textContent;
 g.save();g.lineJoin=g.lineCap='round';g.strokeStyle='#081718';g.lineWidth=.38;
 g.beginPath();g.moveTo(p.x,p.z);
 for(const a of step.line)g.lineTo(a.x,a.z);
 g.stroke();g.strokeStyle='#79ffe3';g.lineWidth=.2;g.setLineDash([.38,.25]);g.stroke();
 g.setLineDash([]);g.lineWidth=.16;g.beginPath();g.arc(v.x,v.z,1.07,0,2*PI);g.stroke();g.restore()
}
$('fuseGuide').onclick=plan;
$('guideSwitch').onclick=()=>{
 if(ui!=='mapPanel')return;
 N.guide=!N.guide;drawMap();if(!N.guide)hideGuide()
};

const standardRoute=[[-15.55,-12.9],[-10.8,-9.35],[-6.8,-5.12],[-5.6,0],[0,0],[0,10.5],[10.8,12.91],[15.6,6.4],[15.7,-.3],[5.6,0],[6.4,-7.84],[10.8,-12.96],[0,-12.91],[0,-3],[-15.77,0],[-15.76,12.96],[-5.6,12.93],[-5.6,0]].map(([x,z])=>({x,z}));
// Night modes. The main level, loot, equipment and unlocks share one save.
let mission='story',campus,campusGroup,floors,props,arena,coop,shade,people=[],storeys=new Map(),route=standardRoute,mainItems;
let floorId=1,points=[],hp=100,hold={},story=new Set(),visited=new Set(),claims=0;
let N,watch=-1,duct=null,student=[],manual='k13.run.6',auto='k13.auto.6',nightVoice;
const levels=[-1,1,2,3,4],inventoryNames={med:'Аптечка',foam:'Огнетушитель',shock:'Электрошокер',board:'Доски'};
const relics=[
 ['Плёнка из подвала','На катушке нацарапано «Команда 13». На последнем кадре парень в спортивной форме входит в лифт. Секунду спустя двери открываются, но в зеркале остаётся только его отражение. На рукаве виден вымпел.','Осмотри борцовский зал на втором этаже.'],
 ['Вымпел сборной','На вымпеле две подписи Латифовых. Под выцветшей бахромой зашит ключ от комнаты общежития. К нему привязан клочок бумаги. «Если забудешь моё имя, посмотри на оборот тетради».','Тетрадь лежит в общежитии на третьем этаже.'],
 ['Пропавший брат','«Мы с братом тренировались каждый вечер. После турнира он не вернулся. Его голос я услышал из старого передатчика на крыше, но тогда у меня не было ни записи, ни его позывного. Теперь мне нужен тот, кто запустит плёнку».','Собери плёнку и вымпел. Поднимись к передатчику на крыше.']
];
const hunts=()=>mission==='hunt',survival=()=>mission==='survival',nightmare=()=>mission==='nightmare'||exam(),allowsHero=()=>!hunts()&&!nightmare();
const fName=id=>({'-1':'Подвал',1:'Первый этаж',2:'Второй этаж',3:'Общежитие',4:'Крыша'})[id];
const saveModes={story:'Сюжет',nightmare:'Кошмар',survival:'Выживание',hunt:'Обратная охота'};
const floorNames={stairs:'Лестница',camera:'Камеры',lift:'Лифт',vent:'Вентиляция'};
const stashSize=()=>Object.values(hold).reduce((a,b)=>a+b,0),maxSlots=()=>bag?8:6;
function voice(n,rate=1){
 quietVoice();if(muted)return;
 const a=nightVoice=new Audio('voice/'+n+'.mp3?v=6');a.volume=.93;a.playbackRate=rate;
 if(rate!==1)a.preservesPitch=false;a.play().catch(()=>{});
}
function quietVoice(){if(nightVoice){nightVoice.pause();nightVoice=null}}
function createState(){
 return {imm:2.4,rage:0,fear:0,shout:16,anger:24,scare:0,spook:17+rnd(28),lure:12+rnd(12),crawl:0,climb:26+rnd(15),visits:{},memoryAt:23,
  target:0,cloneCD:39,cloneTime:0,echo:{x:14,z:4,angle:0,freeze:0,repath:0,path:[]},dash:0,shoutCD:0,dashCD:0,tagCD:0,
  qte:0,time6:0,freeze:0,stage:0,boards:0,med:0,jam:0,boost:0,lastStun:0,flashCD:0,foot:0}
}
function setPointState(v){
 if(v.type==='door'){v.sealed=false;v.fall=2;v.push=0}
 if(v.type==='desk'){v.tipped=false;v.fall=0}
 if(v.type==='pickup'||v.type==='relic')v.got=false;
}
function locate(layer,x,z,r=.48){
 const a=layer.nav.N;let best=null,d=Infinity;
 for(const n of a)if(n){
   const f=(n.x-x)**2+(n.z-z)**2;
   if(f<d&&valid(n.x,n.z,r)){best=n;d=f}
 }
 return copy(best||a.find(Boolean))
}
function prepFloor(id){
 if(storeys.has(id))return storeys.get(id);
 const saved=level;level=floors.get(id);
 const layer={level,nav:paths(),points:level.points||[]};
 const list=[['med',-3.8,11.9],['board',3.65,11.5],['foam',-15.93,2.1],['shock',15.84,-2],['med',-4,-12.4],['board',10,-12.62]];
 for(const [kind,x,z] of list)layer.points.push({...locate(layer,x,z,.55),type:'pickup',kind});
 for(const [x,z] of [[-15.7,-3.6],[15.65,5.7],[.46,-5.7]])layer.points.push({...locate(layer,x,z,.98),type:'desk'});
 for(const v of layer.points)setPointState(v);
 storeys.set(id,layer);level=saved;return layer
}
function goFloor(id,init=false){
 guideField=guideStep=null;hideGuide();
 const l=prepFloor(id);floorId=id;level=l.level;
 floors.show(id);campusGroup.visible=id===1;
 items=id===1?mainItems:[];route=id===1?standardRoute:level.patrol;
 nav=l.nav;points=l.points;props.show(points);
 rescue?.setNav(nav);watch=-1;duct=null;document.body.classList.remove('observer6','venting6');
 $('watch6').hidden=$('duct6').hidden=true;
 if(init)return;
 quietVoice();const help=rescue.following,uses=rescue.uses,cool=rescue.cooldown,stun=enemy.stun,down=enemy.down;
 rescue.reset();p={...level.spawn,x:0,z:13,yaw:0,pitch:-.025};hidden=null;ring=null;attack=0;setCrouch(false);resetInput();
 Object.assign(enemy,copy(route[0]),{angle:1.04,index:1%route.length,chase:false,speed:0,focus:0,rethink:0,track:[],memory:null,check:3,knows:false,distract:0});
 if(down){enemy.stun=stun;enemy.space=1.5;enemy.flight=0}
 rescue.arrive(p,help,uses,enemy,cool);resetAI();if(exam())examFloor();visited.add(id);
 sound.effect('unlock');alertText(fName(id)+(touch?'  ·  Открой план вверху':'  ·  M — план этажа'),2.9);saveRun(false)
}
function resetAI(){
 Object.assign(N,{rage:0,fear:0,scare:0,crawl:0,climb:21+rnd(15),cloneTime:0,cloneCD:26+rnd(18),imm:3});
 Object.assign(N.echo,locate(storeys.get(floorId),15,-9),{path:[],freeze:1,repath:0});
 actor.root.rotation.x=actor.root.rotation.z=0;actor.root.scale.setScalar(1);
 if(shade)shade.root.visible=false
}
function setHUD(){
 $('examHUD').hidden=!exam();document.body.classList.toggle('exam7',exam());
 $('talk').querySelector('span').textContent='ПОЗДОРОВАТЬСЯ';
 document.body.classList.toggle('nohero6',!allowsHero());document.body.classList.toggle('hunt6',hunts());
 $('watch6').querySelector('button').textContent=touch?'Следующая':'Следующая · Q';
 $('watch6').lastElementChild.textContent=touch?'Выйти':'Выйти · E';
 $('packBtn').hidden=hunts();$('save6').hidden=exam();
 $('burst').querySelector('span').textContent=hunts()?'Крик':'Вспышка';
 $('lure').querySelector('span').textContent=hunts()?'Рывок':'Будильник';
 $('burst').title=hunts()?'Оглушить криком (Q)':'Вспышка (Q)';
 $('burst').setAttribute('aria-label',$('burst').title);
 $('lure').setAttribute('aria-label',hunts()?'Рывок':'Бросить будильник');
 $('burst').querySelector('use').setAttribute('href',hunts()?'#sound':'#bolt');
 $('lure').querySelector('use').setAttribute('href',hunts()?'#run':'#clock');
 $('lure').title=hunts()?'Рывок (G)':'Бросить будильник (G)';
 $('assist').disabled=!allowsHero();$('watch6').hidden=$('duct6').hidden=true;
 document.body.classList.remove('observer6','venting6');
}
function newNight(){
 quietVoice();N=createState();story.clear();visited=new Set([1]);hp=100;hold={med:1,foam:1,shock:1,board:1};claims=0;
 for(const l of storeys.values())for(const v of l.points)setPointState(v);
 resetAI();setHUD();props.group.visible=true;actor.root.visible=!hunts();
 student=[[-14,-9],[13,-7],[-7,6]].map(([x,z],i)=>({...locate(storeys.get(1),x,z),angle:0,index:i,wait:0,tag:false,route:[],fear:0,stun:0}));
 for(const m of people)m.root.visible=false;
 if(mission==='story'&&won404.size===5){N.bonus7=true;clocks++}
 if(hunts())for(const item of campus.items)item.got=true;
 if(hunts()&&!people.length)for(let i=0;i<3;i++)people.push(nightRunner(T,scene,i));
 if(nightmare())makeShade();if(exam())examBegin();
}
function menuScene(){
 restore404();portal7.visible=false;laugh7?.pause();update404();
 if(dean)dean.root.visible=false;$('examHUD').hidden=true;document.body.classList.remove('exam7');
 if(state==='arena')arena?.close();if(state==='coop')coop?.close();
 quietVoice();if(!floors)return;
 goFloor(1,true);props.group.visible=false;actor.root.visible=true;actor.root.rotation.x=actor.root.rotation.z=0;
 if(shade)shade.root.visible=false;
 people.forEach(a=>a.root.visible=false);
 document.body.classList.remove('observer6','venting6','hunt6','nohero6');
 $('packBtn').hidden=true;
 const slot=loadSlot();$('continue6').hidden=!slot;
 if(slot)$('continue6').querySelector('span').textContent=saveModes[slot.mission]+' · '+(slot.id===-1?'−1':slot.id);
}
function launch(kind){
 if(kind==='exam'){updateTicket();panel('ticket7');return}
 if(kind==='arena'||kind==='tournament'||kind==='coop'){
   home();state=kind==='coop'?'coop':'arena';ui='';document.exitPointerLock?.();resetInput();
   for(const id of ['menu','top','hud','panel','hurt','strips'])$(id).hidden=true;
   const opts={T,renderer,sound,home,muted:()=>muted,flash:()=>$('flash').checked};
   sound.start();sound.pause(false);
   if(state==='arena'){arena??=createArena(opts);arena.open(kind)}
   else{coop??=createCoop({...opts,scene,level,gear,actor,cam,nav,valid,clear,move});coop.open()}
   lastFrame=performance.now();return
 }
 mission=kind;begin()
}
function saveRun(ask){
 if(in404())return false;
 if(!N||!saveModes[mission]||rescue.active||attack||duct||watch>=0||hp<=0)return false;
 const snapshot={ver:6,mission,mode,id:floorId,stamp:Date.now(),p:{...p},hp,hold:{...hold},story:[...story],visited:[...visited],
  guide:N.guide,count,key,bag,torch,playTime,charges,clocks,shots,slips,usedAlarm,notes:[...notes],digits,uses:rescue.uses,cool:rescue.cooldown,help:rescue.following,
  claimed:mainItems.map(m=>m.got),fuses:campus.items.map(m=>m.got),enemy:{x:enemy.x,z:enemy.z,angle:enemy.angle,index:enemy.index,down:!!enemy.down,stun:enemy.stun,flight:enemy.flight,space:enemy.space},
  hidden:level.lockers.indexOf(hidden),crouch,knows:enemy.knows,
  special:Object.fromEntries(['bonus7','rage','shout','climb','cloneCD','cloneTime','anger','memoryAt','fear','spook','lure','dashCD','shoutCD'].map(k=>[k,N[k]])),
  shadow:{x:N.echo.x,z:N.echo.z,angle:N.echo.angle,freeze:N.echo.freeze},
  lockers:N.visits,claims,student:student.map(({x,z,angle,index,tag,stun})=>({x,z,angle,index,tag,stun})),
  objects:[...storeys].map(([id,f])=>[id,f.points.map(v=>[!!v.got,!!v.sealed,!!v.tipped])])};
 try{localStorage.setItem(ask?manual:auto,JSON.stringify(snapshot));return true}catch{return false}
}
function loadSlot(name){
 const slots=[];for(const k of name?[name]:[manual,auto]){
  try{const a=JSON.parse(localStorage.getItem(k));if(a?.ver===6&&levels.includes(a.id)&&saveModes[a.mission]&&Number.isFinite(a.p?.x))slots.push(a)}catch{}
 }
 return slots.sort((a,b)=>b.stamp-a.stamp)[0]
}
function restore(slot){
 if(!slot)return;
 mission=slot.mission;mode=slot.mode;$('modeLabel').textContent=rank[mode];begin();goFloor(slot.id,true);
 for(const [id,rows] of slot.objects){
  const layers=prepFloor(id);rows.forEach(([got,sealed,tipped],i)=>{
    const v=layers.points[i];if(!v)return;v.got=got;v.sealed=sealed;v.tipped=tipped;v.fall=v.type==='door'?(sealed?0:2):Number(tipped)
  })
 }
 mainItems.forEach((v,i)=>v.got=!!slot.claimed[i]);campus.items.forEach((v,i)=>v.got=!!slot.fuses[i]);
 p={...slot.p};if(!valid(p.x,p.z,.23))Object.assign(p,locate(storeys.get(floorId),p.x,p.z));
 ({hp,hold,count,key,bag,torch,playTime,charges,clocks,shots,slips,usedAlarm,digits,claims}=slot);
 notes=new Set(slot.notes);visited=new Set(slot.visited);story=new Set(slot.story);
 Object.assign(enemy,slot.enemy,{chase:false,check:2.2,speed:0,track:[],memory:null});
 if(allowsHero()&&typeof slot.guide==='boolean')N.guide=slot.guide;
 N.visits=slot.lockers;N.imm=2.5;
 if(slot.hidden>=0){hidden=level.lockers[slot.hidden]||null;enemy.knows=!!slot.knows&&!!hidden}
 setCrouch(!!slot.crouch);N.echo.freeze=2.5;
 if(slot.special)Object.assign(N,slot.special);
 if(slot.shadow){Object.assign(N.echo,slot.shadow);if(echoActive())makeShade()}
 
 floors.show(slot.id);
 student.forEach((s,i)=>Object.assign(s,slot.student[i]));rescue.arrive(p,slot.help,slot.uses,enemy,slot.cool);
 $('lamp').classList.toggle('on',torch);gearUI();alertText('Игра загружена · '+fName(floorId))
}
function bagMenu(){
 if(hunts()||rescue.active||duct||watch>=0)return;
 if(ui==='bag6')return back();
 if(state!=='play')return;
 panel('bag6');refreshBag(touch?'Коснись предмета, чтобы его использовать.':'Выбери предмет. Для действия в мире можно использовать клавиши 1–3.')
}
function refreshBag(note){
 $('capacity').textContent='Здоровье '+hp+' / 100     ·     Места '+stashSize()+' / '+maxSlots();
 $('bagNote').textContent=note;const list=$('bagItems');list.replaceChildren();
 const texts={med:'Восстановить 45 здоровья',foam:'Погасить ярость и скрыться в дыму',shock:'Обездвижить цель вблизи',board:touch?'Укрепить дверной проём':'Поставить у двери клавишей E'};
 for(const [kind,title] of Object.entries(inventoryNames)){
  let row=document.createElement('div'),action=document.createElement('button'),drop=document.createElement('button');
  action.innerHTML='<b>'+title+' × '+hold[kind]+'</b><br>'+texts[kind];
  action.disabled=hold[kind]<1;action.onclick=()=>useTool(kind,true);
  drop.textContent='Выбросить';drop.disabled=!hold[kind];drop.onclick=()=>{hold[kind]--;refreshBag('Убрано из инвентаря · '+title)};
  row.append(action,drop);list.append(row)
 }
}
function useTool(kind,inside=false,selected){
 if(hunts()||rescue.active||duct||watch>=0||(!inside&&state!=='play'))return;
 const bad=s=>inside?refreshBag(s):alertText(s);
 if(!hold[kind])return bad('Предмет закончился');
 if(kind==='med'){
  if(hp>=100)return bad('Здоровье уже полное.');
  hp=min(100,hp+45);sound.effect('supply')
 }else if(kind==='board'){
  const v=selected||points.find(v=>v.type==='door'&&dist(v,p)<2.25&&!v.sealed&&clear(p,v));
  if(!v)return bad('Встань рядом с дверным проёмом, отмеченным на плане.');
  if(abs(v.axis==='x'?p.z-v.z:p.x-v.x)<.42)return bad('Отступи на шаг от проёма.');
  v.sealed=true;v.push=0;v.fall=0;sound.effect('clinch')
 }else{
  const range=kind==='foam'?6.5:3.3;
  const hit=a=>dist(a,p)<range&&clear(a,p)&&look(p,a)>(kind==='foam'?.3:.52);
  const primary=hit(enemy)&&!enemy.down,second=echoActive()&&hit(N.echo);
  const red=deanActive()&&hit(N.dean);if(red)N.dean.freeze=kind==='foam'?5:7;
  if(!primary&&!second&&!red)return bad('Повернись к врагу. Дальность до '+range.toFixed(1).replace('.',',')+' м.');
  if(primary){freeEscape(kind==='foam'?6:8);N.rage=N.crawl=0}
  if(second){N.echo.freeze=kind==='foam'?6:8;if(!nightmare())N.cloneTime=0}
  if(kind==='foam'){props.fire(p);sound.effect('foam')}else{burst=.22;sound.effect('shock')}
 }
 hold[kind]--;if(inside)resume();alertText(inventoryNames[kind]+' · Осталось '+hold[kind],2)
}
function promptFor(v){
 if(v.type==='stairs')return 'Лестница · '+fName(v.to);
 if(v.type==='lift')return 'Вызвать лифт';
 if(v.type==='camera')return 'Видеонаблюдение';
 if(v.type==='vent')return 'Пролезть в вентиляцию';
 if(v.type==='relic')return v.idx===3?'Включить передатчик':'Осмотреть · '+relics[v.idx][0];
 if(v.type==='pickup')return 'Взять · '+inventoryNames[v.kind];
 if(v.type==='door')return v.sealed?'Разобрать баррикаду':hold.board?'Забаррикадировать дверь':'';
 return ''
}
function liftMenu(){
 panel('lift6');$('liftInfo').textContent=count===3?'Питание восстановлено. Выбери этаж.':'Лифт обесточен. Для запуска собери три предохранителя на первом этаже. Рядом есть лестница.';
 const list=$('liftOptions');list.replaceChildren();
 for(const id of levels.filter(id=>id!==floorId)){
   const b=document.createElement('button');b.textContent=(id===-1?'−1':id)+'   /   '+fName(id);
   b.disabled=count!==3;b.onclick=()=>{
      resume();if(!N.jam&&rnd(1)<.27){N.jam=1;sound.effect('blackout');blackout=2.5;enemy.memory=copy(p);alertText('Лифт заело! Нажми вызов ещё раз.');return}
      N.jam=0;goFloor(id)
   };list.append(b)
 }
}
function cctv(n){
 watch=n;document.body.classList.toggle('observer6',watch>=0);$('watch6').hidden=watch<0;
 if(watch>=0){$('watch6').querySelector('span').textContent='●  КАМ. 0'+(n+1)+'   /   '+fName(floorId);sound.effect('torch')}
 else cam.fov=cam.aspect<1?78:68;
 cam.updateProjectionMatrix()
}
function liveFeed(){
 const loc=[[0,12.4],[-15,-12.5],[15,-11.8],[0,-12.4],[-15,12],[15,11.8]][watch];
 const src=locate(storeys.get(floorId),loc[0],loc[1],.46);
 cam.position.set(src.x,4.35,src.z);
 cam.lookAt(src.x*.3,1,src.z*.35);cam.fov=76;cam.updateProjectionMatrix()
}
function interact(v){
 switch(v.type){
  case 'stairs':if(exam()&&N.broadcast)return alertText('Идёт передача. Оставайся на крыше!');goFloor(v.to);return;
  case 'lift':if(exam()&&N.broadcast)return alertText('Идёт передача. Оставайся на крыше!');liftMenu();return;
  case 'camera':cctv(0);return;
  case 'vent':
   if(exam()&&N.bare)return alertText('Вентиляция заперта по условиям билета.');
   duct={to:v.to,t:1.55};document.body.classList.add('venting6');$('duct6').hidden=false;
   sound.effect('clinch');return;
  case 'relic':
   if(v.idx===3){
     if(exam()&&count!==3)return alertText('Сначала собери три предохранителя на первом этаже.');
     if(survival())return alertText('Сигнал отправлен. Поддержка прибудет к шести утра.');
     if(story.size<3)return alertText('Для передачи нужны плёнка из подвала, вымпел из зала и тетрадь из общежития.',5.3);
     if(exam()&&N.wave){
       if(!N.broadcast){N.broadcast=13;sound.effect('ring');alertText('Эфир пошёл! Продержись на крыше 13 секунд.',3.1)}
       return
     }
     return end(true,'roof')
   }
   story.add(v.idx);v.got=true;
   const [title,entry,task]=relics[v.idx];$('pageNo').textContent='ДЕЛО 13   /   '+story.size+' из 3';
   $('clueTitle').textContent=title;$('entry').textContent=entry;$('digit').textContent=task;$('readDone').textContent='Забрать улику';
   panel('find');if(v.idx===2)voice(12);return;
  case 'pickup':
   if(stashSize()>=maxSlots())return alertText('Места закончились. Открой инвентарь и освободи слот.');
   hold[v.kind]++;v.got=true;sound.effect('supply');alertText('Получено · '+inventoryNames[v.kind]);return;
  case 'door':
   if(!v.sealed)return useTool('board',false,v);
   if(stashSize()>=maxSlots())return alertText('Для досок нужно одно свободное место.');
   hold.board++;v.sealed=false;v.fall=2;sound.effect('scuff');alertText('Доски вернулись в инвентарь.')
 }
}
function obstacle(a,b,r,forEnemy=false){
 if(hunts())return;
 for(const v of points)if(blocksWalk(v)){
   const x=halfX(v),z=halfZ(v);
   const d=max(abs(b.x-v.x)-x,abs(b.z-v.z)-z);
   if(d<r&&d<max(abs(a.x-v.x)-x,abs(a.z-v.z)-z)+.000001)return v
 }
}
function collide(v,dx,dz,r){
 const hit=obstacle(v,{x:v.x+dx,z:v.z+dz},r);
 if(!hit)return false;
 if(v!==p){
   if(v===enemy&&N.crawl>0)return false;
   if(hit.type==='desk'){hit.tipped=true;sound.effect('slam');return false}
   if(hit.push===0)sound.effect('body');
   if(hit.lastPush!==time){
      hit.lastPush=time;hit.push+=max(.001,min(.1,N.frameTime||.016))*(N.rage>0?4.3:1)
   }
   if(hit.push>=1.8){hit.fall=0;hit.sealed=false;hit.push=0;sound.effect('smash');alertText('Он выломал баррикаду!',1.8)}
 }
 return true
}
function makeShade(){
 if(shade)return;
 shade=createStalker(T);shade.setLogo(false);
 const mats=new Map();
 shade.root.traverse(o=>{if(o.isMesh&&o.material?.color){
   const m=o.material;if(!mats.has(m)){
    const c=m.clone();c.color.multiplyScalar(.23);if(c.emissive)c.emissive.setHex(0x100814);
    if(c.emissiveMap)c.emissiveMap=null;mats.set(m,c)
   }o.material=mats.get(m)
 }});
 scene.add(shade.root);shade.root.visible=false
}
function echoActive(){return !hunts()&&(nightmare()||N.cloneTime>0)}
function renderShade(dt){
 if(!shade)return;
 const e=N.echo;
 const ghost=N.scare>0&&state==='play'&&!rescue.active&&!duct&&watch<0;
 shade.root.visible=(ghost||echoActive())&&!rescue.active&&state!=='menu'&&state!=='dialogue';
 if(!shade.root.visible)return;
 if(ghost){
   const d=.54+.68*(N.scare/.61)**2;
   shade.root.position.set(p.x+d*sin(p.yaw),cam.position.y-1.82,p.z-d*cos(p.yaw));
   shade.root.rotation.y=-p.yaw;shade.step(time,dt,0,true,.66);return
 }
 shade.root.position.set(e.x,0,e.z);shade.root.rotation.y=e.angle;
 shade.step(time,dt,e.speed||0,true,0,e.freeze>0?1:0)
}
function hitPlayer(isShadow=false){
 if(N.imm>0||state!=='play')return;
 if(exam()){if(isShadow)N.reason='Тень';N.hitAt=playTime;hp=1;bag=false}
 if(watch>=0)cctv(-1);
 if(bag){
   bag=false;slips++;freeEscape(3.35);N.echo.freeze=3;N.imm=3.3;setCrouch(false);sound.effect('escape');
   const lost=[];for(const k of ['board','med','foam','shock'])while(stashSize()>maxSlots()&&hold[k]){hold[k]--;lost.push(inventoryNames[k])}
   alertText('Рюкзак спас тебя! Беги!'+(lost.length?' Потеряно · '+lost.join(', '):''));return
 }
 hp=max(0,hp-(isShadow?31:N.rage>0?58:nightmare()?54:mode===0?32:44));
 N.imm=2.75;N.fear=.75;N.crawl=0;N.echo.freeze=2.75;hidden=null;
 if(hp<=0){
   if(isShadow)Object.assign(enemy,copy(N.echo));return capture()
 }
 if(!isShadow)freeEscape(2.5);
 sound.effect('body');alertText('Удар! Здоровье '+hp+' / 100 · Аптечка в инвентаре.',2.75)
}
function seek(a,goal,dt,speed){
 a.repath-=dt;
 if(a.repath<=0||!a.path?.length){
   a.repath=.47;a.path=nav.path(a,goal)
 }
 while(a.path.length>1&&(dist(a,a.path[0])<.17||clear(a,a.path[1],.28,false)))a.path.shift();
 const v=a.path[0];if(!v)return 0;
 a.angle=faceYaw(v.x-a.x,v.z-a.z);const d=min(dist(a,v),dt*speed),old=copy(a);
 move(a,sin(a.angle)*d,cos(a.angle)*d,.26);return dist(a,old)/max(dt,.001)
}
function nightEvents(dt,elapsed){
 for(const k of ['imm','fear','rage','scare','cloneTime','climb','crawl','anger','shout','spook','lure','cloneCD','memoryAt','dash','dashCD','shoutCD','tagCD'])N[k]=max(0,N[k]-elapsed);
 if(survival()&&playTime>=360){end(true);return}
 if(hunts())return;
 const e=enemy,d=dist(p,e),visible=clear(e,p)&&!hidden;
 if(e.stun<=0){
   if(!N.anger&&(e.chase||survival())){N.rage=6.7;N.anger=28+rnd(12);sound.effect('grow');alertText('Ярость · спрячься или используй огнетушитель')}
   if(!N.shout&&d<10&&visible&&e.chase){N.shout=21+rnd(9);N.fear=2.15;sound.effect('shriek');alertText('Крик смотрителя · держись подальше!',2)}
   if(!N.lure&&d>5&&!e.chase){N.lure=31+rnd(15);voice(11,.86);e.memory=copy(p);e.rethink=0;alertText('Из темноты доносится знакомый голос…',3)}
   if(!N.climb&&d>4.2&&floorId!==4){N.climb=34+rnd(19);N.crawl=7.6;e.memory=copy(p);e.check=0;e.rethink=0;sound.effect('scuff');alertText('Слышишь скрежет над головой?',2.4)}
   if(N.crawl>1.3&&d<3.1)N.crawl=1.3;
   if(!N.memoryAt){
     N.memoryAt=19+rnd(12);
     const fav=(level.lockers||[]).map((v,i)=>[v,N.visits[floorId+'_'+i]||0]).sort((a,b)=>b[1]-a[1])[0];
     if(fav?.[1]>=2&&!e.chase){
       const v=fav[0];e.memory=locate(storeys.get(floorId),v.x+v.dir*.85,v.z,.33);e.rethink=e.check=0;e.knows=hidden===v;
       if(e.knows)alertText('Он запомнил этот шкаф! Срочно выходи!',3.2)
     }
   }
 }else N.crawl=0;
 if(!N.spook&&$('scares6').checked&&!hidden&&watch<0&&!e.down&&d>4){
   N.spook=37+rnd(26);makeShade();N.scare=.61;sound.effect('shriek')
 }
 if(!nightmare()&&!N.cloneCD&&!enemy.down){
   makeShade();N.cloneTime=12;N.cloneCD=40+rnd(22);const a=N.echo;
   const dest=route.find(v=>dist(v,p)>8&&dist(v,p)<14)||route[0];Object.assign(a,copy(dest),{path:[],freeze:1,repath:0});
   alertText('Теневой двойник · вспышка рассеет его.',2.7);sound.effect('blackout')
 }
 if(echoActive()){
   const a=N.echo;a.freeze=max(0,a.freeze-elapsed);
   const v=hidden?route[round(playTime/8)%route.length]:p;
   a.speed=a.freeze?0:seek(a,v,dt,exam()?2.66:nightmare()?2.14:2.41);
   if(!hidden&&!a.freeze&&dist(a,p)<1.02&&clear(a,p)&&!obstacle(a,p,.26))hitPlayer(true)
 }
}
function ceiling(dt){
 const g=actor.root,amount=min(1,N.crawl/1.26,max(0,(7.6-N.crawl)/1.07));
 if(!amount||rescue.active||enemy.stun>0){g.rotation.x=g.rotation.z=0;return}
 // Pivot about the centre of mass and hook the arms and knees up to the ceiling.
 const rig=actor.rig;g.position.y=(floorId===1?6.55:6.42)*amount;
 rig.hip.position.y-=.50*amount;rig.chest.rotation.x+=1.17*amount;
 actor.head.rotation.x-=.40*amount;
 g.rotation.order='YXZ';g.rotation.z=Math.PI*amount;
 for(const {s,thigh,shin,arm,elbow} of rig.sides){
   const wave=s*Math.sin(time*8);
   thigh.rotation.x+=amount*(.42+.5*wave);shin.rotation.x+=amount*.73;
   arm.rotation.x+=amount*(-1.12-.46*wave);elbow.rotation.x+=amount*1.04
 }
}
function runnerAction(id){
 if(state!=='play'||!hunts())return;
 if(id==='shout'){
   if(N.shoutCD)return alertText('Крик восстанавливается.');
   N.shoutCD=12;burst=.17;sound.effect('shriek');
   let n=0;for(const v of student)if(!v.tag&&dist(v,p)<10&&clear(v,p)){v.stun=3;n++}
   alertText(n?'Оглушено · '+n:'Никого в поле зрения.')
 }else if(!N.dashCD){N.dashCD=7;N.dash=1.09;sound.effect('dash')}
}
function huntFrame(dt,elapsed){
 if(playTime>=180){end(false);return}
 let nearest=99;
 for(let i=0;i<student.length;i++){
  const a=student[i],model=people[i];
  if(a.tag){model.root.visible=false;continue}
  const d=dist(p,a);a.stun=max(0,a.stun-elapsed);a.wait-=dt;
  if(d<1.38&&clear(p,a)){
    claims++;a.tag=true;model.root.visible=false;sound.effect('caught');alertText('Поймано · '+claims+' / 3');
    if(claims===3){end(true);return}
    continue
  }
  nearest=min(nearest,d);
  if(a.wait<=0||!a.goal||dist(a,a.goal)<1){
    a.wait=.9;
    const pool=route.filter(v=>dist(v,a)>5&&dist(v,a)<18);
    const score=v=>dist(v,p)-.24*dist(v,a)+(!clear(v,p)?3:0);
    pool.sort((x,y)=>score(y)-score(x));a.goal=pool[0]||route[i];a.repath=0
  }
  a.speed=a.stun?0:seek(a,a.goal,dt,d<9?4.7:2.44);model.pose(a,time,a.speed>.4)
 }
 $('daze').textContent='Ближайший след · '+Math.ceil(nearest)+' м';
}

// Final exam. Keep the challenge completely separate from normal save slots.
const exam=()=>mission==='exam';
const modifiers=['Спешка','Без укрытий','Разряжено'];
let dean=null,surfaces7,room7,booth7,portal7,visit=null,hahaUI=null,lastGift='',roomScene=null;
const in404=()=>!!visit;
const deanActive=()=>exam()&&count===3&&!!N?.dean&&!in404();
const won404=new Set();
const prizeNames={feed:'Классный руководитель',exam:'Профессор абсурда',phone:'Телефонный хулиган',cat:'Котоугодник',photo:'Дизайнер тёти Зины'};
try{for(const id of JSON.parse(localStorage.getItem('k13.badges7')||'[]'))if(Object.hasOwn(prizeNames,id))won404.add(id)}catch{}
const flags=()=>['rush7','bare7','zero7','wave7'].map(id=>+$(id).checked);
function updateTicket(){
 const f=flags(),b=record['exam7_'+f.join('')],n=f.reduce((a,b)=>a+b,0);
 $('stars7').textContent=n===4?'АДСКИЙ БИЛЕТ':(1+n)+' / 5';
 $('pb7').textContent=(b?'Рекорд этого билета · '+fmt(b):'Рекорда на этом устройстве пока нет');
 $('sign7').textContent='Начать  ·  '+(f[0]?'03:03':'06:06');
 $('all7').textContent=n===4?'Снять все усложнения':'Включить всё'
}
function examFloor(){
 N.imm=1.65;
 N.climb=13+rnd(9);
 N.dean={...locate(storeys.get(floorId),-13.8,9.3),angle:1.75,freeze:2.5,repath:0,path:[],speed:0};
 for(const v of points)if(v.type==='pickup'&&v.kind==='med')v.got=true;
 N.echo.freeze=1.25;enemy.check=.65;
 if(deanActive())spawnDean()
}
function examBegin(){
 const [rush,bare,zero,wave]=flags();
 Object.assign(N,{rush,bare,zero,wave,limit:rush?183:366,bell:18,alarm:0,announced:false,reason:'Смотритель',hitAt:0,hideSec:0});
 hp=1;bag=false;charges=zero?0:1;clocks=1;hold={med:0,foam:0,shock:0,board:1};
 N.shout=11;N.anger=16;
 examFloor();examHUD()
}
function spawnDean(){
 if(!dean){
   dean=createStalker(T);dean.setLogo(false);
   const collection=new Map();
   dean.root.traverse(o=>{
     if(!o.isMesh||!o.material?.color)return;
     const m=o.material;
     if(!collection.has(m)){
       const c=m.clone();c.color.multiply(new T.Color(0xff4630));
       if(c.emissive){c.emissive.setHex(0x410605);c.emissiveMap=null}
       collection.set(m,c)
     }
     o.material=collection.get(m)
   });
   dean.root.scale.setScalar(1.13);scene.add(dean.root)
 }
 const a=N.dean;
 // Place him at a reachable corner with a grace interval. Never spawn on top of the player.
 if(dist(a,p)<8){
   const dest=route.find(v=>dist(v,p)>11&&!clear(v,p))||route.find(v=>dist(v,p)>9);
   if(dest)Object.assign(a,copy(dest))
 }
 a.freeze=2.5;dean.root.visible=true
}
function showDean(dt){
 if(!dean)return;
 dean.root.visible=deanActive()&&(state==='play'||state==='paused');
 if(!dean.root.visible)return;
 const a=N.dean;dean.root.position.set(a.x,0,a.z);dean.root.rotation.y=a.angle;
 dean.step(time,dt,a.speed||0,true,0,a.freeze>0?1:0)
}
function examGoal(){
 if(N.broadcast)return 'Эфир · '+Math.ceil(N.broadcast)+' с';
 if(count<3)return 'Питание · '+count+'/3';
 if(story.size<3)return 'Улики · '+story.size+'/3';
 return 'Крыша · Передатчик'
}
function examHUD(){
 const left=max(0,Math.ceil(N.limit-playTime));
 $('clock7').textContent=fmt(left);
 $('examHUD').classList.toggle('ending7',left<=45);
 const warning=N.bell<3.6;
 $('alarm7').textContent=warning?'ЗВОНОК · '+Math.ceil(N.bell)+' с':N.alarm>0?'ВАС СЛЫШНО':(count===3?'3 ОХОТНИКА':'2 ОХОТНИКА');
 $('alarm7').classList.toggle('warning',warning||N.alarm>0)
}
function examClock(dt,elapsed){
 if(playTime>=N.limit){
   if(watch>=0)cctv(-1);
   duct=null;$('duct6').hidden=true;document.body.classList.remove('venting6');
   N.reason='Последний звонок';return end(false)
 }
 N.bell-=elapsed;N.alarm=max(0,N.alarm-elapsed);
 if(N.broadcast>0){
   N.broadcast=max(0,N.broadcast-elapsed);
   if(!N.broadcast)return end(true,'roof');
   if(!hidden&&enemy.distract<=0){enemy.memory=copy(p);enemy.check=0;enemy.focus=1.8}
 }
 if(N.bell<3.6&&!N.announced){
   N.announced=true;
   alertText(touch?'Скоро звонок. Крадись или замри!':'Скоро звонок · замри или нажми C',2.35);sound.effect('torch')
 }
 if(N.bell<=0){
   N.bell=21;N.announced=false;sound.effect('ring');
   if(!hidden&&!duct&&!crouch&&speedNow>.3){
     N.alarm=5.5;enemy.memory=copy(p);enemy.check=enemy.rethink=enemy.distract=0;
     alertText('Звонок выдал тебя! Уходи с линии обзора.',2.2);sound.effect('chase')
   }else alertText('Звонок прошёл тихо.',1.4)
 }
 if(N.alarm>0&&!hidden&&enemy.stun<=0&&enemy.distract<=0){enemy.memory=copy(p);enemy.check=0;enemy.chase=true;enemy.focus=1.6}
 N.hideSec=hidden?N.hideSec+elapsed:0;
 if(N.hideSec>4&&hidden&&!enemy.knows){
   enemy.knows=true;enemy.memory=copy(p);enemy.rethink=enemy.check=0;
   alertText('Смотритель идёт к твоему шкафу!',2.4)
 }
 if(deanActive()&&!duct){
   const a=N.dean;
   a.freeze=max(0,a.freeze-elapsed);
   const track=hidden?route[floor(playTime/8)%route.length]:
      ring&&ring.age>ring.flight?ring:
      running&&dist(a,p)>4?locate(storeys.get(floorId),p.x+sin(p.yaw)*3,p.z-cos(p.yaw)*3,.34):p;
   a.speed=a.freeze?0:seek(a,track,dt,N.alarm?3.9:2.72);
   if(!a.freeze&&!hidden&&N.imm<=0&&dist(a,p)<1.07&&clear(a,p)){
     N.reason='Красный декан';Object.assign(enemy,copy(a));hitPlayer()
   }
 }
 examHUD()
}
function examResult(win){
 const id='exam7_'+[N.rush,N.bare,N.zero,N.wave].join(''),key=id+'_attempts',mark=count+story.size+Number(win);
 record[key]=(record[key]||0)+1;
 const best=win&&(!record[id]||playTime<record[id]);
 if(best)record[id]=playTime;
 const progress=id+'_progress',first=mark>(record[progress]||0);
 record[progress]=max(mark,record[progress]||0);persist();
 $('ending').textContent='БЕЗ ПЕРЕСДАЧИ   /   ПОПЫТКА '+String(record[key]).padStart(2,'0');
 $('headline').textContent=win?(N.rush&&N.bare&&N.zero&&N.wave?'Декан уволился':'Экзамен сдан'):'Отчислен';
 const why=N.reason;
 const hints={'Красный декан':'Он подрезает бегущих. Резко поверни в боковой проход или отвлеки его будильником.','Последний звонок':'Времени не хватило. Лифт заработает после трёх предохранителей.','Тень':'Тень идёт прямо на тебя. Держи в запасе шокер или огнетушитель.','Смотритель':'Скройся за углом и смени направление. Если вот-вот прозвенит звонок, замри.'};
 $('epilogue').textContent=win?'Передатчик ожил. Декан молча поставил пятёрку и вышел из чата.':why+' · '+(hints[why]||hints['Смотритель']);
 $('score').textContent='ПРОЙДЕНО  '+mark+'/7   ·   ВРЕМЯ  '+fmt(playTime)+'\n'+(best?'НОВЫЙ РЕКОРД!':first?'ТВОЯ ЛУЧШАЯ ПОПЫТКА':'ЛУЧШИЙ РЕЗУЛЬТАТ  '+record[progress]+'/7')+(record[id]?'  ·  '+fmt(record[id]):'');
 $('retry').textContent='Ещё попытка';
 if(attack)attack=0
}

const door404={type:'portal',x:-2.71,z:14.49};
const station7={
 feed:['Лента «Однопарники»','Поставь три «Класса» на компьютере'],
 cat:['Погладить декана','Погладь кота 6 раз за 15 секунд'],
 exam:['Сдать абсурдоведение','Ответь на три вопроса у доски'],
 phone:['Позвонить','Разыграй кого-нибудь по телефону'],
 photo:['Открытки тёти Зины','Создай открытку в фотобудке'],
 back:['Выйти из комнаты','']
};
let laugh7;
function laugh(){
 if(muted)return;
 if(!laugh7){laugh7=new Audio('voice/laugh.mp3?v=7');laugh7.volume=.71}
 laugh7.currentTime=0;laugh7.play().catch(()=>{})
}
function doorModel(){
 const group=portal7=new T.Group();campusGroup.add(group);group.position.set(door404.x,0,14.82);group.visible=false;
 const cube=new T.BoxGeometry(1,1,1);
 function part(x,y,z,w,h,d,c,lit=false){
   const el=new T.Mesh(cube,lit?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}));
   el.scale.set(w,h,d);el.position.set(x,y,z);group.add(el)
 }
 part(0,1.35,0,1.34,2.7,.17,0x211c19);
 part(0,1.28,-.105,1.17,2.56,.082,0xd86020);
 for(const s of [-1,1])part(s*.59,1.28,-.14,.026,2.56,.02,0xff9836,true);
 part(0,2.57,-.15,1.2,.027,.02,0xffb03e,true);
 part(-.47,1.1,-.198,.175,.038,.086,0xd6ac60);
 const card=document.createElement('canvas');card.width=512;card.height=768;
 const ctx=card.getContext('2d');ctx.fillStyle='#ffae44';ctx.fillRect(0,0,512,768);
 ctx.strokeStyle='#4b261d';ctx.lineWidth=7;ctx.strokeRect(12,12,488,744);
 ctx.fillStyle='#2e1612';ctx.textAlign='center';ctx.font='bold 59px Oswald';ctx.fillText('КАФЕДРА',256,92);
 ctx.font='bold 229px Oswald';ctx.fillText('404',245,330);
 ctx.font='bold 71px Oswald';ctx.fillText('ХАХАШЕК',256,429);
 ctx.lineWidth=16;ctx.beginPath();ctx.arc(256,584,115,0,2*PI);ctx.stroke();
 for(const x of [214,298]){ctx.beginPath();ctx.ellipse(x,554,10,26,0,0,2*PI);ctx.fill()}
 ctx.beginPath();ctx.arc(256,578,69,.15,PI-.15);ctx.stroke();
 const tex=new T.CanvasTexture(card);tex.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(.91,1.36),new T.MeshBasicMaterial({map:tex}));
 face.rotation.y=PI;face.position.set(0,1.69,-.157);group.add(face)
}
function update404(){
 $('list7').querySelector('b').textContent=won404.size+' / 5';
 $('fun7').querySelector('small').textContent=won404.size?'ЗАЧТЕНО · '+won404.size+' / 5':'ПЕРЕМЕНА';
 $('progress7').textContent='Зачтено '+won404.size+' из 5. Выбери занятие здесь или подойди к предмету.';
 $('prize7').textContent=won404.size===5?'Диплом получен! В начале каждого сюжета твой первый будильник издаёт хохот и отвлекает смотрителя на 7 секунд.':'Получи все пять отметок, чтобы открыть хохочущий будильник для сюжета.';
 const el=$('tasks7');el.replaceChildren();
 for(const [k,[name,description]] of Object.entries(station7)){
   if(k==='back')continue;
   const node=document.createElement('button');node.classList.toggle('earned',won404.has(k));
   node.innerHTML='<b>'+(won404.has(k)?'✓  '+prizeNames[k]:name)+'</b><br>'+description;
   node.onclick=()=>openStation(k);el.append(node)
 }
}
function enter404(direct){
 if(in404())return;
 quietVoice();resetInput();
 if(!room7){
   roomScene=new T.Scene();roomScene.background=new T.Color(0x371c19);roomScene.fog=new T.FogExp2(0x45201f,.024);
   room7=createRoom404(T,roomScene,cam,surfaces7);
   hahaUI=createHaha({sound,badges:[...won404],muted:()=>muted,flash:()=>$('flash').checked,close:closeStation,reward(k){
     laugh();if(won404.has(k))return;won404.add(k);lastGift=prizeNames[k];
     try{localStorage.setItem('k13.badges7',JSON.stringify([...won404]))}catch{}
     update404()
   }})
 }
 visit={direct,p,level,runTouch,walk,torch,origin:won404.size};
 state='play';ui='';runTouch=false;showSprint(false);p={...room7.spawn};level=room7;
 walk=0;room7.group.visible=true;torch=true;room7Time=0;
 hideGuide();document.body.classList.add('club7');
 $('hurt').style.opacity=0;$('menu').hidden=$('panel').hidden=true;
 $('hud').hidden=$('top').hidden=$('stop').hidden=$('clubHUD').hidden=false;
 $('zone').textContent='КОМНАТА 404';$('goal').textContent='Кафедра хахашек';$('hint').textContent='';
 $('reticle').classList.remove('ready');
 update404();sound.start();sound.pause(false);sound.effect('safe');
 alertText(touch?'Подойди к предмету и нажми на ладонь или открой зачётку.':'WASD — идти  ·  E — взаимодействие  ·  M — зачётка  ·  Esc — пауза',4.1);
 lastFrame=performance.now()
}
function restore404(){
 if(!visit)return;
 hahaUI?.hide();room7.group.visible=false;
 document.body.classList.remove('club7');$('clubHUD').hidden=true;
 ({p,level,walk,torch,runTouch}=visit);visit=null;resetInput();laugh7?.pause()
}
function exit404(){
 if(!visit)return;
 const {direct,origin}=visit;restore404();
 if(direct)return home();
 if(won404.size===5&&origin<5&&!N.bonus7){N.bonus7=true;clocks++}
 N.imm=max(N.imm,2.1);resume();gearUI();alertText('Снова в корпусе. Уходи от двери!',2.3)
}
function openStation(kind){
 if(kind==='back')return exit404();
 if(!visit)return;
 state='activity';ui='activity';resetInput();document.exitPointerLock?.();
 $('panel').hidden=$('hud').hidden=$('top').hidden=true;
 sound.pause(false);room7.react(kind);lastGift='';hahaUI.open(kind);
 if(kind==='phone')sound.effect('ring');if(kind==='cat')sound.effect('scuff')
}
function closeStation(){
 if(!visit)return;
 hahaUI.hide();$('hud').hidden=false;resume();alertText(lastGift?(won404.size===5?'Все пять зачётов! Хохочущий будильник открыт.':'Зачтено · '+lastGift):'Отметок в зачётке · '+won404.size+' / 5',3);
}
function list404(){
 if(!in404()||ui==='activity')return;
 if(ui==='checklist7')return back();
 if(state==='play'){update404();panel('checklist7')}
}
function roomFocus(){
 return room7.points.filter(v=>dist(v,p)<(v.kind==='back'?1.93:2.68)&&look(p,v)>.43).sort((a,b)=>look(p,b)-look(p,a)+.21*(dist(p,a)-dist(p,b)))[0]
}
function roomUse(){
 if(state!=='play')return;
 const item=roomFocus();if(item)return openStation(item.kind);
 alertText('Подойди ближе или выбери задание в зачётке.',1.8)
}
let room7Time=0;
function roomFrame(dt){
 if(state==='play'){
   room7Time+=dt;
   let dx=+keys.has('KeyD')-keys.has('KeyA')+stick.x,dz=+keys.has('KeyW')-keys.has('KeyS')-stick.z;
   p.yaw+=dt*1.95*(+keys.has('ArrowRight')-keys.has('ArrowLeft'));
   p.pitch=clamp(p.pitch+dt*1.25*(+keys.has('ArrowUp')-keys.has('ArrowDown')),-1.23,1.23);
   const fast=keys.has('ShiftLeft')||keys.has('ShiftRight')||runTouch;
   const m=dt*(fast?4.6:2.42)/max(1,hypot(dx,dz)),x=(cos(p.yaw)*dx+sin(p.yaw)*dz)*m,z=(sin(p.yaw)*dx-cos(p.yaw)*dz)*m;
   const old=copy(p);
   for(let i=0;i<4;i++){if(valid(p.x+x/4,p.z,.28))p.x+=x/4;if(valid(p.x,p.z+z/4,.28))p.z+=z/4}
   walk+=dist(old,p)*2.6;
   cam.position.set(p.x,1.57+($('sway').checked?.023*sin(walk*2):0),p.z);
   cam.rotation.set(p.pitch,-p.yaw,0,'YXZ');
   const item=roomFocus();actionReady(!!item);
   const hint=item?(touch?'':'[ E ]  ')+station7[item.kind][0]+(won404.has(item.kind)?'  ✓':''):'';
   if($('hint').textContent!==hint)$('hint').textContent=hint;
   if((noticeTime-=dt)<=0)$('notice').style.opacity=0;
 }
 if(state==='activity')return;
 room7.update(time,1,null,Number($('brightness').value),0,false,{});
 renderer.setRenderTarget(null);renderer.render(roomScene,cam)
}

function alertText(text,seconds=3){$('notice').textContent=text;$('notice').style.opacity=1;noticeTime=seconds}
function faceYaw(dx,dz){return atan2(dx,dz)}
function look(a,b){return (sin(p.yaw)*(b.x-a.x)-cos(p.yaw)*(b.z-a.z))/max(.001,dist(a,b))}
function pursue(dt,speed){
 let e=enemy,d=dist(e,p),visible=clear(e,p),toPlayer=faceYaw(p.x-e.x,p.z-e.z);
 if(e.stun>0){e.speed=0;return}
 const vision=(torch?13.8:(crouch?3.9:6.4))+count*.52;
 const sense=exam()?1.37:[.80,1,1.2][mode];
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
 if(N.imm<=0&&N.crawl<.22&&((!hidden&&d<1.035&&visible)||(hidden&&e.knows&&dist(e,hidden)<1.86))){
   e.angle=toPlayer;hitPlayer();return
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
 rate*=(exam()?1.32:[.80,1,1.16][mode])*(N.rage>0?1.66:1)*(survival()?1+.32*playTime/360:1);let old=copy(e);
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
 if(in404())return roomFocus();
 if(hidden)return {type:'out',message:'Выйти из шкафа'};
 let picks=[];
 if(mission==='story'&&floorId===1&&dist(p,door404)<2.33&&look(p,door404)>.3)picks.push({type:'404',target:door404,message:'Комната 404 · Кафедра хахашек'});
 for(const v of points){
   if(v.got||dist(v,p)>(v.type==='stairs'||v.type==='lift'?2.87:2.24)||look(p,v)<.05)continue;
   const msg=promptFor(v);if(msg&&(clear(p,v)))picks.push({type:'world',target:v,message:msg})
 }
 if(N.guide&&count<3){
    const fuse=level.items.find(v=>!v.got&&dist(p,v)<2.42&&look(p,v)>.24&&clear(p,v));
    if(fuse)return {type:'item',target:fuse,message:'Забрать предохранитель'};
    const step=guideStep;
    const target=step&&picks.find(a=>a.target===step.goal);
    if(target)return target
 }
 if(rescue.available()&&dist(p,rescue.root.position)<4.4&&look(p,rescue.root.position)>.55&&clear(p,rescue.root.position))return {type:'talk',message:'Поговорить с Латифовым'};
 for(const v of items)if(!v.got&&dist(v,p)<(v.type==='gate'?2.36:2.02)&&clear(p,v)&&look(p,v)>.27)
   picks.push({type:'spare',target:v,message:v.type==='gate'&&key?'Отпереть выход «Б»':v.message});
 for(const item of level.items)if(!item.got&&dist(p,item)<2.42&&look(p,item)>.24&&clear(p,item))picks.push({type:'item',target:item,message:'Забрать предохранитель'});
 if(floorId===1&&dist(p,exit)<2.57&&look(p,exit)>-.12)picks.push({type:'exit',target:exit,message:count===3?'Открыть аварийный выход':'Проверить выход'});
 for(let v of level.lockers){
  if(dist(v,p)<1.88&&(p.x-v.x)*v.dir>.46&&look(p,v)>.07)picks.push({type:'hide',target:v,message:'Спрятаться в шкафу'});
 }
 return picks.sort((a,b)=>dist(a.target,p)-dist(b.target,p))[0];
}
function actionReady(ready){
 $('use').classList.toggle('ready',ready);
 $('actionKey').classList.toggle('ready',ready);
 if($('hint').disabled===ready)$('hint').disabled=!ready
}
function use(){
 if(in404())return roomUse();
 if(state!=='play'||rescue.active)return;
 if(watch>=0)return cctv(-1);if(duct||hunts())return;
 const pick=focus();
 if(!pick){alertText('Подойди ближе и посмотри на предмет',1.7);return}
 const e=enemy;
 if(pick.type==='world')return interact(pick.target);
 if(pick.type==='404')return enter404(false);
 if(pick.type==='talk'){chat();return}
 if(pick.type==='spare'){spare(pick);gearUI();return}
 if(pick.type==='out'){
  hidden=null;e.knows=false;sound.effect('unhide');alertText('',0);
 }else if(pick.type==='hide'){
  if(exam()&&N.bare)return alertText('Шкафы закрыты по условиям билета.');
  e.knows=e.chase&&clear(e,p)&&dist(e,p)<10.2;
  hidden=pick.target;const lk=floorId+'_'+level.lockers.indexOf(hidden);N.visits[lk]=(N.visits[lk]||0)+1;if(e.knows){e.memory=copy(p);e.focus=6}
  sound.effect('hide');alertText(e.knows?'Он видел тебя! Выбирайся!':'Ты в укрытии. Прислушайся к шагам.',2.8);
  p.yaw=hidden.dir*PI/2;p.pitch=0;
 }else if(pick.type==='exit'){
  if(exam())return alertText('Единственный выход — через крышу.');
  if(survival())return alertText('Жди рассвета. Дверь откроется в 06:00.');
  if(count===3){end(true);return}
  sound.effect('locked');alertText('Выход обесточен. Предохранителей не хватает — '+(3-count)+'.',2.7)
 }else{
  pick.target.got=true;count++;guideStep=null;if(count===3)hideGuide();
  if(count<3){blackout=!exam()&&mode===0?1.25:3.15;sound.effect('blackout')}else blackout=0;
  sound.effect(count===3?'unlock':'pick');
  alertText(count===3?(survival()?'Питание восстановлено. Продержись до шести утра!':'Питание восстановлено. Беги к южному выходу!'):'Щелчок разнёсся по коридору. Уходи!',3.2);
  if(exam()&&count===3){spawnDean();sound.effect('grow');alertText('Декан вышел на охоту. Лифт работает! Теперь доберись до крыши.',4)}
  e.memory=copy(p);e.rethink=0;e.check=0;
 }
}
function flashlight(){
 if(state!=='play'||hidden||rescue.active)return;
 torch=!torch;$('lamp').classList.toggle('on',torch);sound.effect('torch');
}
function player(dt,elapsed=dt){
 N.frameTime=dt;if(exam()){examClock(dt,elapsed);if(state!=='play')return}tickTools(dt,elapsed);
 if(rescue.update(time,dt,enemy,p,elapsed)){
   sound.update(dt,{speed:0,dist:99,stunned:true,occluded:true});
   return;
 }
 if(N.guide==null&&allowsHero()&&enemy.down&&rescue.available()&&count<3){
   N.guide=true;alertText('Латифов отметил предохранители. Следуй за стрелкой.',3.2)
 }
 if(duct){
   duct.t-=elapsed;
   if(duct.t<=0){
     Object.assign(p,locate(storeys.get(floorId),duct.to.x,duct.to.z));
     p.yaw=p.x>0?-PI/2:PI/2;duct=null;document.body.classList.remove('venting6');$('duct6').hidden=true;N.imm=2
   }else return
 }
 nightEvents(dt,elapsed);if(state!=='play')return;
 if(watch>=0){pursue(dt,0);if(watch>=0)liveFeed();return}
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
 const old=copy(p),d=(N.dash?10:running?6.6:crouch?1.39:2.73)*dt*(N.fear?.59:1);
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
 if(N.fear&&$('sway').checked)cam.rotation.z+=.027*sin(time*15)*N.fear;
 speedNow=speed;if(hunts())huntFrame(dt,elapsed);else pursue(dt,speed);
 if(state!=='play')return;
 gearUI();
 const e=enemy,r=hunts()?99:dist(p,e);
 let panic=hunts()?0:clamp((8.5-r)/7.5,0,1)*(e.chase?1:.44);
 $('hurt').style.opacity=panic*(.64+.24*sin(10*time));
 if($('strips').hidden!==!hidden)$('strips').hidden=!hidden;
 if(!hidden&&e.chase&&r<4&&torch&&$('flash').checked&&sin(time*46)>.83)cam.rotation.z+=.013;
 label($('zone'),hidden?'Укрытие':floorId===1?zone(p.x,p.z):floors.zone(floorId,p.x,p.z));
 const task=exam()?examGoal():hunts()?'Поймано <b>'+claims+' / 3</b> · '+fmt(max(0,180-playTime)):
 survival()?'До рассвета · <b>'+fmt(playTime*60)+'</b> / 06:00':
 floorId!==1?'Дело 13 · <b>'+story.size+' / 3</b>'+(story.size===3?' · Крыша':''):
 key?'Выход «Б» · Запад':count===3?'Вернись к выходу':'Предохранители <b>'+count+' / 3</b>';
 if($('goal').innerHTML!==task)$('goal').innerHTML=task;
 showGuide();
 near=hunts()?null:focus();
 let text=near?(touch?'': '[ E ]  ')+near.message:'';
 if(!text&&e.chase&&!hidden&&r<11)text=inSights()&&charges>0&&delay<=0?(touch?'Жми на молнию!':'[ Q ]  Ослепить'):'Беги!';
 if($('hint').textContent!==text)$('hint').textContent=text;
 actionReady(!!near);
 if((noticeTime-=dt)<0)$('notice').style.opacity=0;
 const pan=((e.x-p.x)*cos(p.yaw)+(e.z-p.z)*sin(p.yaw))/max(.1,r);
 if(hidden)XIII.award("closet",dt);else if(speed>0)XIII.award("distance",speed*dt);sound.update(dt,{speed,running,hidden:!!hidden,dist:r,pan:clamp(pan,-1,1),pursuerSpeed:e.speed,chasing:e.chase,occluded:!clear(p,e),crouch,stunned:e.stun>0,flashReady:charges>0&&!delay,blackout:blackout>0});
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
 $('mapTitle').textContent=hunts()?'План охоты':fName(floorId);
 $('mapKey').textContent=hunts()?'Красным отмечены последние позиции беглецов.':'↑ ↓  Лестницы    ·    Л  Лифт    ·    К  Камеры    ·    В  Вентиляция    ·    Д  Доски    ·    ★  Улика';
 const g=$('map').getContext('2d');g.clearRect(0,0,960,824);g.save();g.scale(24,24);g.translate(20,17);
 function rect(x,z,w,d,col){g.fillStyle=col;g.fillRect(x-w/2,z-d/2,w,d)}
 function dot(x,z,r,col){g.beginPath();g.arc(x,z,r,0,PI*2);g.fillStyle=col;g.fill()}
 rect(0,0,36,30,'#29363a');
 for(let x of [-8,8])for(let z of [-6.5,6.5])rect(x,z,11.2,8.9,'#1c2728');
 for(let v of level.walls)rect(v.x,v.z,max(v.w,.22),max(v.d,.22),'#bcc4be');
 for(let v of level.lockers)rect(v.x,v.z,1.05,1.65,'#6bacbf');
 g.fillStyle='#eff1d3';g.textAlign='center';g.font='1.25px Oswald';
 if(floorId!==1){
   for(const v of level.labels)g.fillText(v.name,v.x,v.z-2.22,10)
 }else for(let [x,z] of [[-8,-6.5],[8,-6.5],[-8,6.5],[8,6.5]]){
  let [number,name]=zone(x,z).split(' · ');g.fillText(number,x,z-2.15);g.fillText(name,x,z+2.42,10);
 }
 if(!hunts()){
 for(let v of level.items)if(!v.got)dot(v.x,v.z,.53,'#ffb339');
 if(floorId===1){rect(0,14.98,4.4,.51,'#e95840');g.fillStyle='#ffa080';g.fillText('ВЫХОД',0,16.59)}
 for(const v of items)if(!v.got){
   if(v.type==='note')rect(v.x,v.z,.76,.92,'#a4d3ff');
   else if(v.type==='safe'||v.type==='gate'){
    dot(v.x,v.z,.89,v.type==='safe'?'#acd2ef':'#e95840');g.font='1.22px Oswald';g.fillStyle='#122626';g.fillText(v.type==='safe'?'С':'Б',v.x,v.z+.43)
   }else{
    rect(v.x,v.z,1,.34,'#86dbaf');rect(v.x,v.z,.34,1,'#86dbaf')
   }
  }
 if(mission==='story'&&floorId===1){
    dot(door404.x,14.4,1.05,'#ffb958');g.font='bold .88px sans-serif';g.fillStyle='#412400';g.fillText('404',door404.x,14.71);
    $('mapKey').textContent+='    ·    404  Кафедра хахашек'
 }
 if(ring)dot(ring.x,ring.z,.42,'#ffa17d');
 for(const v of points){
  if(v.got||v.type==='desk')continue;
  const label={stairs:v.to>floorId?'↑':'↓',lift:'Л',camera:'К',vent:'В',relic:'★',door:'Д',pickup:'+'}[v.type];
  if(!label)continue;
  const col=v.type==='door'?(v.sealed?'#f67645':'#bfa37a'):v.type==='relic'?'#ffcd57':v.type==='pickup'?'#86dbaf':'#a2cde1';
  dot(v.x,v.z,v.type==='door'?.59:.84,col);g.font='bold '+(v.type==='door'?.84:1.28)+'px sans-serif';g.fillStyle='#112020';g.fillText(label,v.x,v.z+.36)
 }
 traceGuide(g);
 mapNotes();
 $('memory').textContent+=' · Дело 13  '+story.size+'/3';
 if(exam())$('memory').textContent='Питание '+count+'/3 · Улики '+story.size+'/3 · Только выход на крыше';
 const goal=document.createElement('p');goal.textContent=story.size===3?'Передатчик ждёт на крыше.':'Ищи улики в подвале, спортзале и общежитии.';$('pageList').append(goal);
 for(const i of story){
   const el=document.createElement('details'),head=document.createElement('summary');head.textContent=relics[i][0];el.append(head,relics[i][1]);$('pageList').append(el)
 }
 }else{
   $('guideSwitch').hidden=true;
   $('memory').textContent='Поймано '+claims+' из 3';$('pageList').replaceChildren();
   for(const v of student)if(!v.tag)dot(v.x,v.z,.64,'#ff5539')
 }
 document.querySelector('#mapPanel .legend').hidden=hunts();
 g.translate(p.x,p.z);g.rotate(p.yaw);g.fillStyle='white';g.strokeStyle='#0c212b';g.lineWidth=.17;
 g.beginPath();g.moveTo(0,-1.1);g.lineTo(-.73,.81);g.lineTo(0,.51);g.lineTo(.73,.81);g.closePath();g.fill();g.stroke();g.restore();
}
function begin(){
 if(in404())return exit404();
 if(!level)return;
 goFloor(1,true);
 state='play';ui='';count=0;runTouch=false;rescue.reset();document.body.classList.remove('grabbed');
 notes.clear();digits=String(floor(100+rnd(900)));pin='';charges=clocks=[3,2,1][mode];
 bag=mode===0;key=false;ring=null;burst=delay=blackout=shots=usedAlarm=slips=speedNow=low=0;setCrouch(false);
 for(const v of items)v.got=false;
 torch=true;hidden=null;playTime=0;walk=0;attack=0;
 p={x:0,z:13,yaw:0,pitch:-.028};
 enemy={x:-15.55,z:-12.9,index:1,angle:PI*.36,chase:false,speed:0,knows:false,focus:0,rethink:0,track:[],memory:null,check:mode===2?.4:2.8,stun:0,distract:0};
 for(let f of level.items)f.got=false;
 newNight();resetInput();gearUI();sound.start();sound.pause(false);sound.effect('start');
 $('menu').hidden=$('panel').hidden=true;$('hud').hidden=$('top').hidden=$('plan').hidden=$('stop').hidden=false;
 $('lamp').classList.add('on');$('hurt').style.opacity=0;
 alertText(N.bonus7?'Твой первый будильник теперь хохочет! Брось его, чтобы отвлечь смотрителя на 7 секунд.':exam()?'Один удар — отчисление. Ищи предохранители на первом этаже.':hunts()?(touch?'Поймай троих. Беги сколько хочешь. Рывок даёт дополнительное ускорение.':'Поймай троих за три минуты. Q — оглушить криком, G — рывок.'):survival()?'Продержись до 06:00. За минуту пройдёт час.':nightmare()?'Два преследователя. Ты один. Ищи припасы и выход.':touch?'Для бега нажми «БЕГ». Щит зовёт Латифова. В рюкзаке есть аптечка.':'Нажимай кнопки на экране. Веди мышью для обзора. Alt — двигать только курсор. L — скрыть или вернуть курсор.',5.7);
 lastFrame=performance.now();
}
function end(won,secret=false){
 if(won){XIII.award('old');window.Link13?.record(saveModes[mission]||'Экзамен',playTime)}else XIII.death('Первый корпус · '+(exam()?N.reason:'Смотритель'));

 quietVoice();
 document.body.classList.remove('grabbed');state='end';sound.effect(won?'win':'locked');
 $('ending').textContent=won?'СНАРУЖИ   /   00:13':'КОРПУС 13   /   ЗАПИСЬ ПРЕРВАНА';
 $('headline').textContent=won?'Ты выбрался':'Он тебя нашёл';
 $('epilogue').textContent=won?'За спиной захлопнулась дверь. В тёмном окне на первом этаже кто-то всё ещё смотрит тебе вслед.':'Сверни за угол, выключи фонарь и спрячься, пока смотритель не видит тебя. Беги только в опасности.';
 $('score').textContent='ВРЕМЯ  '+fmt(playTime)+'    /    НАЙДЕНО  '+count+' ИЗ 3';
 if(secret===true){
    $('ending').textContent='ВЫХОД Б   /   АРХИВ 13';
    $('headline').textContent='Последний кадр';
    $('epilogue').textContent='Ты вышел через пожарную дверь. Утром в проявленной плёнке нашёлся снимок двора. Под окном стоял ты. Смотритель был по эту сторону камеры.';
  }
  if(secret==='roof'){
   $('ending').textContent='КРЫША   /   ЧАСТОТА 13';
   $('headline').textContent='Позывной брата';
   $('epilogue').textContent='Ты вставляешь плёнку и называешь позывной с вымпела. Сквозь треск прорывается голос. «Брат, я тебя слышу». Внизу открываются двери лифта. Две огромные тени выходят из корпуса вместе. Теперь можно уходить.'
  }
  if(hunts()){
    $('ending').textContent='ОБРАТНАЯ ОХОТА';$('headline').textContent=won?'Корпус опустел':'Время вышло';
    $('epilogue').textContent=won?'Последний беглец пойман. В коридоре остался только стук твоих шагов.':'Солнце взошло. Используй крик в коридоре и делай рывок, когда беглец замер.'
  }else if(survival()&&won){
    $('ending').textContent='РАССВЕТ   /   06:00';$('headline').textContent='Ты пережил ночь';$('epilogue').textContent='За окнами посветлело. Наконец щёлкнул замок. Смотритель замер на полуслове и рассыпался в пыль.'
  }
  let best='';
  if(won){
   const k=mission+'_'+mode+'_'+(secret==='roof'?'roof':secret?'west':'main');
   if(!record[k]||playTime<record[k]){record[k]=playTime;persist()}
   best='  ·  РЕКОРД '+fmt(record[k]);
  }
  $('score').textContent=rank[mode].toUpperCase()+'  ·  '+fmt(playTime)+best+'\nПРЕДОХРАНИТЕЛИ '+count+'/3   ·   ЗАПИСИ '+notes.size+'/3\nВСПЫШКИ '+shots+'   ·   ПРИМАНКИ '+usedAlarm+'\nВЫЗОВЫ ЛАТИФОВА  '+rescue.uses;
  if(hunts())$('score').textContent='ПОЙМАНО  '+claims+'/3   ·   '+fmt(playTime)+best;
  else $('score').textContent+='   ·   УЛИКИ '+story.size+'/3';
  $('top').hidden=$('hud').hidden=true;$('strips').hidden=true;$('hurt').style.opacity=won?0:.46;
 $('edit7').hidden=!exam();$('retry').textContent='Сыграть ещё';if(exam())examResult(won);
 panel('result');$('closePanel').hidden=true;
}
function home(){
 menuScene();$('hurt').hidden=false;
 state='menu';ui='';rescue.reset();runTouch=false;document.body.classList.remove('grabbed');ring=null;key=false;blackout=burst=0;resetInput();document.exitPointerLock?.();sound.pause(true);
 $('top').hidden=$('menu').hidden=false;$('hud').hidden=$('panel').hidden=$('plan').hidden=$('stop').hidden=$('strips').hidden=true;
 $('hurt').style.opacity=0;attack=0;menuPhase=0;
}
function panel(which){
 if(state==='attack')return;
 if(state==='play'){state='paused';laugh7?.pause();sound.pause(true);resetInput();document.exitPointerLock?.()}
 if(which==='settings'||which==='info')cameFrom=ui;
 ui=which;
 if(which==='mapPanel')drawMap();
 if(which==='paused'){
   $('save6').textContent='Сохранить игру';$('save6').disabled=!!(rescue.active||duct||watch>=0||hp<=0);
   nightVoice?.pause()
 }
 $('top').hidden=true;$('panel').hidden=false;$('closePanel').hidden=false;
 for(let n of document.querySelectorAll('article>div'))n.hidden=n.id!==which;
 document.querySelector('article').scrollTop=0;
}
function resume(){
 state='play';ui='';$('panel').hidden=true;$('top').hidden=false;
 resetInput();sound.pause(false);if(nightVoice?.paused&&!nightVoice.ended&&!muted)nightVoice.play().catch(()=>{});lastFrame=performance.now();
}
function back(){
 if(ui==='photo'){panel('settings');cameFrom=state==='menu'?'':'paused';return}
 if(state==='end')return home();
 if(state==='menu'){$('panel').hidden=true;$('top').hidden=false;ui='';return}
 if(ui==='info'||ui==='settings')return panel('paused');
 if(state==='paused')resume();
}
function plan(){if(in404())return list404();if(rescue.active||duct||watch>=0)return;if(ui==='mapPanel')return back();if(state==='play'){sound.effect('map');panel('mapPanel')}}
let mouseLook=false;
function toggleLook(){
 if(document.pointerLockElement===canvas){mouseLook=false;document.exitPointerLock();return}
 if(touch||document.pointerLockElement)return;
 const fallback=()=>alertText('Для обзора просто веди мышью по экрану.',2.5);
 if(!canvas.requestPointerLock)return fallback();
 drag=null;
 try{canvas.requestPointerLock()?.catch(fallback)}catch{fallback()}
}
$('choose6').onclick=()=>panel('choosePanel');
for(const b of document.querySelectorAll('[data-game]'))b.onclick=()=>launch(b.dataset.game);
$('continue6').onclick=()=>restore(loadSlot());
$('packBtn').onclick=bagMenu;
$('save6').onclick=()=>{$('save6').textContent=saveRun(true)?'Сохранено в этом браузере':'Нет места для сохранения'};
$('watch6').querySelector('button').onclick=defend;$('watch6').lastElementChild.onclick=use;
$('help6').onclick=defend;
$('play').onclick=()=>launch('story');$('again').onclick=$('retry').onclick=begin;
$('guide').onclick=$('how').onclick=()=>panel('info');
$('prefs').onclick=$('configure').onclick=()=>panel('settings');
$('portrait').onclick=()=>panel('photo');
$('resume').onclick=resume;$('stop').onclick=()=>panel('paused');$('plan').onclick=plan;
$('closePanel').onclick=back;
for(let n of document.querySelectorAll('.back'))n.onclick=back;
for(let n of document.querySelectorAll('.home'))n.onclick=home;
$('audio').onclick=()=>{muted=!muted;sound.mute(muted);if(muted){quietVoice();laugh7?.pause()}$('audio').querySelector('use').setAttribute('href',muted?'#muted':'#sound');$('audio').title=muted?'Включить звук':'Выключить звук'};
$('full').onclick=()=>{let a=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();a?.catch(()=>{})};
function qualityChanged(){
 autoScale=1;frames=frameAvg=0;perf.configure($('quality').value==='auto',size);size()
}
$('quality').onchange=qualityChanged;
$('brightness').oninput=perf.reset;
$('hud').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
$('hint').onclick=$('actionKey').onclick=$('use').onclick=use;$('lamp').onclick=flashlight;
$('talk').onclick=chat;$('sprint').onclick=$('runKey').onclick=sprint;$('assist').onclick=assist;
window.addEventListener('keydown',e=>{
 if(state==='external'||e.repeat||state==='arena'||state==='coop')return;
 let k=e.code;
 if(in404()){
  if(ui==='activity'){hahaUI.key(e);return}
  if((k==='KeyM'||k==='KeyI')&&(!ui||ui==='checklist7')){e.preventDefault();return list404()}
  if(['KeyH','KeyQ','KeyG','KeyC','KeyF','Digit1','Digit2','Digit3','Tab'].includes(k))return
 }
 if(state==='dialogue'){rescue.conversation.keyboard(e);return}
 if(k==='KeyH'&&(state==='play'||state==='attack')){e.preventDefault();assist();return}
 if(k==='Escape'){if(state==='play')panel('paused');else if(ui)back();return}
 if(ui==='lock'){
  if(k==='Backspace'||k==='Enter'||/^[0-9]$/.test(e.key)){e.preventDefault();padAction(k==='Backspace'?'⌫':k==='Enter'?'OK':e.key)}
  return
 }
 if(k==='KeyI'){e.preventDefault();bagMenu();return}
 if(k==='KeyM'||k==='Tab'&&state==='play'){e.preventDefault();plan();return}
 if(state!=='play')return;
 if(k==='AltLeft'||k==='AltRight')hover.reset();
 if(k==='KeyL'){toggleLook();return}
 if(k==='Space')e.preventDefault();
 if(/^Digit[1-3]$/.test(k))useTool(['med','foam','shock'][Number(k[5])-1]);
 keys.add(k);if(k==='KeyR')sprint();if(k==='KeyC')quiet();if(k==='KeyQ')defend();if(k==='KeyG')distract();if(k==='KeyE'||k==='Space')use();if(k==='KeyF')flashlight();if(k==='KeyP')panel('paused');
});
window.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('pointerlockchange',()=>{
 hover.reset();
 if(document.pointerLockElement===canvas)mouseLook=true;
 if(document.pointerLockElement===canvas&&state==='play')alertText('Свободный обзор · L — вернуть курсор',2.3);
 if(!document.pointerLockElement){
   if(mouseLook&&state==='play'&&!touch)panel('paused');
   mouseLook=false
 }
});
function left(){if(state==='external')return;if(state==='arena')return arena?.pause();if(state==='coop')return coop?.pause();if(state==='play')panel('paused');else resetInput()}
window.addEventListener('blur',left);document.addEventListener('visibilitychange',()=>{if(document.hidden)left()});
let drag=null,thumb=null;
const hover=createHoverLook(canvas,
 ()=>state==='play'&&!rescue.active&&(in404()||watch<0&&!duct),
 (dx,dy,gain)=>turn(dx,dy*.68,.004,gain));
function turn(dx,dy,rate,gain=Number($('sensitivity').value)){
 if(state!=='play'||rescue.active)return;
 const f=gain*rate;
 p.yaw+=dx*f;p.pitch=clamp(p.pitch-dy*f,-1.24,1.24);
}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)turn(e.movementX,e.movementY,.00242)});
canvas.onpointerdown=e=>{
 if(state!=='play'||drag)return;
 if(e.pointerType==='touch')switchInput(true);
 if(!touch&&document.pointerLockElement===canvas){if(e.button===0)defend();if(e.button===2)distract();if(e.button===1)assist();return}
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,mouse:e.pointerType==='mouse',button:e.button,moved:false};canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
 if(drag?.id!==e.pointerId||document.pointerLockElement)return;
 if(drag.mouse&&!drag.moved&&hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
 drag.moved=true;
 turn(e.clientX-drag.x,e.clientY-drag.y,drag.mouse ? .004 : 3.2/min(innerHeight,innerWidth));
 drag.x=e.clientX;drag.y=e.clientY;
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};
canvas.onpointerup=e=>{
 if(e.pointerId!==drag?.id)return;
 const d=drag;drag=null;
 if(state!=='play'||document.pointerLockElement||!d.mouse||d.moved||hypot(e.clientX-d.x,e.clientY-d.y)>=5)return;
 if(d.button===0)defend();else if(d.button===2)distract();else if(d.button===1)assist()
};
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
let screenWidth=0,screenHeight=0;
function size(){
 if(!renderer||!innerWidth||!innerHeight)return;
 const q=$('quality').value;
 const budget=perf.mobile?(q==='0.5'?135000:q==='0.68'?240000:q==='1'?520000:800000):2150000;
 const scale=q==='auto'?perf.ratio(innerWidth,innerHeight):min(1.6,Number(q)*autoScale,Math.sqrt(budget/(innerWidth*innerHeight)));
 if(screenWidth===innerWidth&&screenHeight===innerHeight&&deviceScale===scale)return;
 screenWidth=innerWidth;screenHeight=innerHeight;deviceScale=scale;
 renderer.setDrawingBufferSize(innerWidth,innerHeight,deviceScale);
 cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:68;cam.updateProjectionMatrix();optics?.resize()
}
window.addEventListener('resize',()=>{perf.reset();size()});
const fmt=s=>String(floor(s/60)).padStart(2,'0')+':'+String(floor(s)%60).padStart(2,'0');
function frame(now){
 requestAnimationFrame(frame);
 if(document.hidden||state==='loading'||state==='external')return;
 let frameDuration=now-lastFrame;
 if(perf.mobile){
   const idle=state==='arena'?arena.idle:state==='dialogue'?0:
     ui||state==='paused'||state==='end'?600:state==='menu'?100:0;
   if(!perf.tick(state+(ui||idle),now,idle))return
 }else if((state==='menu'||ui)&&frameDuration<49)return;
 lastFrame=now;const dt=clamp(frameDuration*.001,.0001,.1);
 time+=dt;
 if(state==='play')hover.step(dt);
 if(in404())return roomFrame(dt);
 if(state==='arena')return arena.frame(dt);
 if(state==='coop')return coop.frame(dt);
 if(state==='play'){
  const elapsed=max(0,frameDuration*.001);playTime+=elapsed;player(dt,elapsed);
  if(!perf.mobile&&++frames>6){frameAvg=frameAvg*.94+frameDuration*.06;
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
   label($('stamp'),'00:'+fmt(780+menuPhase));
 }else if(state==='dialogue'){
   rescue.conversation.draw(time,dt)
 }else if(!rescue.active&&(state==='play'||state==='attack')){
   actor.root.position.set(enemy.x,0,enemy.z);actor.root.rotation.y=enemy.angle;
   actor.step(time,dt,enemy.speed,enemy.chase,min(1,attack*2.67),enemy.down?0:min(1,enemy.stun*2.8));
   actor.knock(enemy.down?30-enemy.stun:-1,enemy.space,enemy.flight||0);
   ceiling(dt);if(state==='attack')catchView(dt);
 }
 portal7.visible=!menu&&mission==='story'&&floorId===1;
 if(!menu)renderShade(dt);showDean(dt);
 const talking=state==='dialogue';
 let intensity=talking?.32:rescue.active?.61:menu?.10:torch&&!hidden?1:0;
 if(state==='attack'||state==='end'&&attack)intensity=.44;
 const f=$('flash').checked?Math.pow(burst/.43,2):0;
 const high=!perf.mobile&&Number($('quality').value)>.69&&autoScale>.72;
 const dark=blackout&&!talking?min(1,blackout*2.3):0;
 const gain=Number($('brightness').value)*(1-dark*(torch?.38:.59));
 const danger=!menu&&enemy.chase?clamp(1-dist(p,enemy)/11,0,1):0;
 // Cull only for drawing. Keep simulation, aim checks and the cinematic cameras independent.
 const trim=perf.mobile&&!menu&&!talking&&!rescue.active&&state==='play'&&!duct&&watch<0;
 const showActor=actor.root.visible;
 if(trim&&showActor&&!enemy.down&&perf.behindWall(cam.position,actor.root.position,1.2,level.walls))actor.root.visible=false;
 level.update(time,intensity*(1+dark*.45),actor.root,gain,attack,menu,{flash:f,powered:!menu&&count===3,occluded:!menu&&!rescue.active&&!clear(p,enemy),high,talking,assist:rescue.active||talking,air:!menu&&enemy.down&&enemy.stun<29.96&&enemy.stun>29.22,down:!menu&&enemy.down&&enemy.stun<29.5});
 gear.update(time,ring,key,menu||hunts());
 props.update(time,dt,points,!menu&&!hunts());
 if(trim){
   for(const v of items)if(v.group.visible&&perf.behindWall(cam.position,v,.95,level.walls))v.group.visible=false;
   for(const v of level.items)if(v.group?.visible&&perf.behindWall(cam.position,v,.75,level.walls))v.group.visible=false;
   for(const v of points)if(v.mesh?.visible&&perf.behindWall(cam.position,v,1.55,level.walls))v.mesh.visible=false
 }
 optics.draw({t:time,dt,menu,walk,speed:speedNow,running,low,burst,charges,delay,panic:danger,attack,high,torch,touch,blackout:dark,showCamera:!hunts()&&watch<0&&!duct&&!menu&&!talking&&!rescue.active&&!attack&&!hidden&&$('equipment').checked,sway:$('sway').checked,flash:f});
 actor.root.visible=showActor
}
// Let the browser paint between CPU-intensive setup stages on phones.
function loadingStage(message){
 $('loadText').textContent=message;
 return new Promise(resolve=>requestAnimationFrame(resolve))
}
async function init(){
 try{
  if(!perf.mobile){
  const grain=document.createElement('canvas');grain.width=grain.height=170;let g=grain.getContext('2d'),px=g.createImageData(170,170);
  for(let i=0;i<px.data.length;i+=4){px.data[i]=px.data[i+1]=px.data[i+2]=rnd(255);px.data[i+3]=255}
  g.putImageData(px,0,0);$('film').style.backgroundImage='url('+grain.toDataURL()+')';
  }
  renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
  scene=new T.Scene();scene.background=new T.Color(0x111b20);scene.fog=new T.FogExp2(0x17232b,.047);
  cam=new T.PerspectiveCamera(68,1,.026,59);qualityChanged();
  if(perf.mobile)await loadingStage('Готовим материалы…');
  const surfaces=surfaces7=makeSurfaces(T);campusGroup=new T.Group();scene.add(campusGroup);
  if(perf.mobile)await loadingStage('Открываем этажи…');
  level=campus=buildCampus(T,campusGroup,cam,surfaces);
  if(perf.mobile)await loadingStage('Готовим персонажей…');
  actor=createStalker(T);scene.add(actor.root);
  gear=makeGear(T,campusGroup);items=mainItems=gear.all;scene.add(gear.clock);
  actor.setLogo?.($('logo').checked);
  optics=makeOptics(T,renderer,scene,cam);
  level.solids.push({x1:2.63,x2:4.06,z1:-15,z2:-14.25,high:false},{x1:-18,x2:-17.55,z1:2.3,z2:4.16,high:false});
  if(perf.mobile)await loadingStage('Проверяем выходы…');
  floors=createFloors(T,scene,cam,surfaces,campus);props=nightProps(T,scene);doorModel();update404();goFloor(1,true);rescue=createRescue(T,scene,cam,valid,clear,nav,sound,actor);home();lastFrame=performance.now()-100;
  frame(performance.now());$('load').hidden=true;if(/^#map[0-9]:/.test(location.hash))hub13('work');
 }catch(err){
  $('loadText').textContent='Для игры нужен WebGL. Открой страницу в браузере с аппаратным ускорением.';
  console.error(err);
 }
}
setupExtras();
Promise.race([document.fonts.load('18px Oswald'),new Promise(r=>setTimeout(r,1400))]).catch(()=>{}).then(()=>requestAnimationFrame(init));
})();
