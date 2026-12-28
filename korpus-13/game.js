'use strict';
(()=>{
const $=id=>document.getElementById(id),T=window.THREE, canvas=$('world'), sound=createCampusSound();
const {sin,cos,atan2,hypot,abs,min,max,floor,round,PI}=Math;
const clamp=(x,a,b)=>min(b,max(a,x)),dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),copy=({x,z})=>({x,z});
let time=0,playTime=0,state='loading',ui='',cameFrom='',cam,scene,level,actor,renderer,nav;
let p,enemy,stamina,breathing,deviceScale=1,count,torch=true,running=false,runTouch=false,hidden=null,muted=false;
let attack=0,walk=0,noticeTime=0,near=null,lastFrame=0,menuPhase=0,autoScale=1,frameAvg=0,frames=0;
const keys=new Set(),stick={x:0,z:0},exit={x:0,z:14.51},lookVec=new T.Vector3(),headPos=new T.Vector3();
let touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const rnd=x=>Math.random()*x;
function switchInput(value){touch=value;document.body.classList.toggle('touch',touch);$('full').hidden=!document.documentElement.requestFullscreen;}
switchInput(touch);
function resetInput(){
 keys.clear();runTouch=false;running=false;stick.x=stick.z=0;
 $('stick').firstElementChild.style.transform='';$('sprint').classList.remove('on');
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
 let seen=!hidden&&visible&&d<((torch?13.8:6.4)+count*.52)&&(cos(toPlayer-e.angle)>-.05||d<3.45||running&&d<7);
 let heard=!hidden&&speed>.5&&d<(running?(visible?15.5:9.6):(visible?3.4:1.85));
 e.rethink-=dt;e.focus-=dt;e.check-=dt;e.signal-=dt;
 if(e.check>0&&!seen){e.speed=0;return}
 if(seen||heard){
  e.memory=copy(p);e.focus=seen?3.1:1.94;
  if(seen&&!e.chase){e.chase=true;sound.effect('chase');e.rethink=0}
  if(!seen&&heard&&!e.chase)e.rethink=min(e.rethink,.45);
 }
 if(e.focus<=0&&e.chase)e.chase=false;
 if(d<1.035&&visible&&(!hidden||e.knows)&&abs(p.x-e.x)+abs(p.z-e.z)<1.55){
   e.angle=toPlayer;capture();return;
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
 let old=copy(e);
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
 for(const item of level.items)if(!item.got&&dist(p,item)<2.42&&look(p,item)>.24&&clear(p,item))picks.push({type:'item',target:item,message:'Забрать предохранитель'});
 if(dist(p,exit)<2.57&&look(p,exit)>-.12)picks.push({type:'exit',target:exit,message:count===3?'Открыть аварийный выход':'Проверить выход'});
 for(let v of level.lockers){
  if(dist(v,p)<1.88&&(p.x-v.x)*v.dir>.46&&look(p,v)>.07)picks.push({type:'hide',target:v,message:'Спрятаться в шкафу'});
 }
 return picks.sort((a,b)=>dist(a.target,p)-dist(b.target,p))[0];
}
function use(){
 if(state!=='play')return;
 const pick=focus();
 if(!pick){if(touch)alertText('Подойди ближе и посмотри на предмет',1.7);return}
 const e=enemy;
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
  pick.target.got=true;count++;sound.effect(count===3?'unlock':'pick');
  alertText(count===3?'Питание восстановлено. Беги к южному выходу!':'Щелчок разнёсся по коридору. Уходи!',3.2);
  e.memory=copy(p);e.rethink=0;e.check=0;
 }
}
function flashlight(){
 if(state!=='play'||hidden)return;
 torch=!torch;$('lamp').classList.toggle('on',torch);sound.effect('torch');
}
function player(dt){
 let x=+keys.has('KeyD')-keys.has('KeyA')+stick.x,z=+keys.has('KeyW')-keys.has('KeyS')-stick.z;
 let f=hypot(x,z);if(f>1){x/=f;z/=f}
 if(keys.has('ArrowRight'))p.yaw+=dt*1.84;if(keys.has('ArrowLeft'))p.yaw-=dt*1.84;
 if(keys.has('ArrowUp'))p.pitch+=dt*1.21;if(keys.has('ArrowDown'))p.pitch-=dt*1.21;
 p.pitch=clamp(p.pitch,-1.24,1.24);
 running=!hidden&&f>.09&&(runTouch||keys.has('ShiftLeft')||keys.has('ShiftRight'))&&!breathing;
 let d=(running?4.86:2.46)*dt,old=copy(p);
 if(!hidden)move(p,d*(cos(p.yaw)*x+sin(p.yaw)*z),d*(sin(p.yaw)*x-cos(p.yaw)*z));
 let speed=dist(p,old)/max(.0001,dt);
 stamina=clamp(stamina+(running&&speed>.5?-.185:.114)*dt,0,1);
 if(stamina<=0)breathing=true;
 if(stamina>.3)breathing=false;
 walk+=speed*dt*2.82;
 let sway=$('sway').checked?min(speed*.31,1):0;
 cam.position.set(p.x,1.615+sin(walk*2)*.029*sway+sin(time*2)*.005,p.z);
 if(hidden){
  const h=hidden;
  p.yaw=h.dir*PI/2+clamp(atan2(sin(p.yaw-h.dir*PI/2),cos(p.yaw-h.dir*PI/2)),-1.1,1.1);
  cam.position.set(h.x+h.dir*.56,1.687,h.z);
 }
 cam.rotation.set(p.pitch,-p.yaw,sin(walk)*sway*.008,'YXZ');
 pursue(dt,speed);
 const e=enemy,r=dist(p,e);
 let panic=clamp((8.5-r)/7.5,0,1)*(e.chase?1:.44);
 $('hurt').style.opacity=panic*(.64+.24*sin(10*time));
 $('strips').hidden=!hidden;
 if(!hidden&&e.chase&&r<4&&torch&&$('flash').checked&&sin(time*46)>.83)cam.rotation.z+=.013;
 $('zone').textContent=hidden?'Укрытие':zone(p.x,p.z);
 const task=count===3?'Вернись к выходу':'Предохранители <b>'+count+' / 3</b>';
 if($('goal').innerHTML!==task)$('goal').innerHTML=task;
 near=focus();
 let text=near?(touch?'': '[ E ]  ')+near.message:'';
 if(!text&&e.chase&&!hidden&&r<11)text='Беги!';
 if($('hint').textContent!==text)$('hint').textContent=text;
 $('use').classList.toggle('ready',!!near);
 $('lungs').style.opacity=stamina>.996?0:1;
 $('lungs').firstElementChild.style.transform='scaleX('+stamina+')';
 $('lungs').firstElementChild.style.background=breathing?'#ef6a4c':'';
 if((noticeTime-=dt)<0)$('notice').style.opacity=0;
 const pan=((e.x-p.x)*cos(p.yaw)+(e.z-p.z)*sin(p.yaw))/max(.1,r);
 sound.update(dt,{speed,running,hidden:!!hidden,dist:r,pan:clamp(pan,-1,1),pursuerSpeed:e.speed,chasing:e.chase,occluded:!clear(p,e)});
}
function capture(){
 state='attack';attack=.001;hidden=null;$('strips').hidden=true;$('top').hidden=$('hud').hidden=true;
 sound.effect('caught');resetInput();enemy.speed=0;enemy.angle=faceYaw(p.x-enemy.x,p.z-enemy.z);
}
function catchView(dt){
 attack+=dt;
 let a=min(attack/.44,1),e=enemy;
 actor.head.getWorldPosition(headPos);
 const d=(cam.aspect<.82?.57:.512)+max(0,.32*(1-a)*(1-a));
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
 g.translate(p.x,p.z);g.rotate(p.yaw);g.fillStyle='white';g.strokeStyle='#0c212b';g.lineWidth=.17;
 g.beginPath();g.moveTo(0,-1.1);g.lineTo(-.73,.81);g.lineTo(0,.51);g.lineTo(.73,.81);g.closePath();g.fill();g.stroke();g.restore();
}
function begin(){
 if(!level)return;
 state='play';ui='';count=0;torch=true;hidden=null;playTime=0;walk=0;stamina=1;breathing=false;attack=0;
 p={x:0,z:13,yaw:0,pitch:-.028};
 enemy={x:-15.55,z:-12.9,index:1,angle:PI*.36,chase:false,speed:0,knows:false,focus:0,rethink:0,track:[],memory:null,check:2.8};
 for(let f of level.items)f.got=false;
 resetInput();sound.start();sound.pause(false);sound.effect('start');
 $('menu').hidden=$('panel').hidden=true;$('hud').hidden=$('top').hidden=$('plan').hidden=$('stop').hidden=false;
 $('lamp').classList.add('on');$('hurt').style.opacity=0;
 alertText(touch?'Слева — движение, справа — обзор. План этажа вверху.':'WASD — ходьба    ·    E — действие    ·    M — план этажа',6);
 requestLook();lastFrame=performance.now();
}
function end(won){
 state='end';sound.effect(won?'win':'locked');
 $('ending').textContent=won?'СНАРУЖИ   /   00:13':'КОРПУС 13   /   ЗАПИСЬ ПРЕРВАНА';
 $('headline').textContent=won?'Ты выбрался':'Он тебя нашёл';
 $('epilogue').textContent=won?'За спиной захлопнулась дверь. В тёмном окне на первом этаже кто-то всё ещё смотрит тебе вслед.':'Сверни за угол, выключи фонарь и спрячься, пока смотритель не видит тебя. Беги только в опасности.';
 $('score').textContent='ВРЕМЯ  '+fmt(playTime)+'    /    НАЙДЕНО  '+count+' ИЗ 3';
 $('top').hidden=$('hud').hidden=true;$('strips').hidden=true;$('hurt').style.opacity=won?0:.46;
 panel('result');$('closePanel').hidden=true;
}
function home(){
 state='menu';ui='';resetInput();document.exitPointerLock?.();sound.pause(true);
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
function plan(){if(ui==='mapPanel')return back();if(state==='play'){sound.effect('map');panel('mapPanel')}}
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
$('sprint').onclick=()=>{runTouch=!runTouch;$('sprint').classList.toggle('on',runTouch)};
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 let k=e.code;
 if(k==='Escape'){if(state==='play')panel('paused');else if(ui)back();return}
 if(k==='KeyM'||k==='Tab'&&state==='play'){e.preventDefault();plan();return}
 if(state!=='play')return;
 keys.add(k);if(k==='KeyE'||k==='Space')use();if(k==='KeyF')flashlight();if(k==='KeyP')panel('paused');
});
window.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('pointerlockchange',()=>{if(state==='play'&&!document.pointerLockElement&&!touch)panel('paused')});
function left(){if(state==='play')panel('paused');else resetInput()}
window.addEventListener('blur',left);document.addEventListener('visibilitychange',()=>{if(document.hidden)left()});
let drag=null,thumb=null;
function turn(dx,dy,rate){
 if(state!=='play')return;
 const f=Number($('sensitivity').value)*rate;
 p.yaw+=dx*f;p.pitch=clamp(p.pitch-dy*f,-1.24,1.24);
}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)turn(e.movementX,e.movementY,.00242)});
canvas.onpointerdown=e=>{
 if(state!=='play'||drag)return;
 if(e.pointerType==='touch')switchInput(true);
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
 deviceScale=min(1.6,Number($('quality').value)*autoScale,Math.sqrt((touch?1160000:2150000)/(innerWidth*innerHeight)));
 renderer.setPixelRatio(deviceScale);renderer.setSize(innerWidth,innerHeight,false);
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
  playTime+=dt;player(dt);
  if(++frames>6){frameAvg=frameAvg*.94+frameDuration*.06;
   if(frames>25&&frameAvg>38&&autoScale>.63){autoScale*=.82;size();frames=frameAvg=0}
  }
 }
 const menu=state==='menu';
 if(menu){
   menuPhase+=dt;let v=cam.aspect;
   const u=sin(menuPhase*.26);
   cam.position.set((v<1?-.25:-.58)+u*.063,1.54+sin(menuPhase*.55)*.018,11.72);
   cam.rotation.set(-.067,Math.atan(min(.61,v*.252)),.014,'YXZ');
   actor.root.position.set(v<1?-.08:.10,0,6.55);
   actor.root.rotation.y=v<1?-.038:-.142;
   actor.step(time,dt,0,false,0);
   $('stamp').textContent='00:'+fmt(780+menuPhase);
 }else if(state==='play'||state==='attack'){
   actor.root.position.set(enemy.x,0,enemy.z);actor.root.rotation.y=enemy.angle;
   actor.step(time,dt,enemy.speed,enemy.chase,min(1,attack*2.67));
   if(state==='attack')catchView(dt);
 }
 let intensity=menu?.10:torch&&!hidden?1:0;
 if(state==='attack'||state==='end'&&attack)intensity=.44;
 level.update(time,intensity,actor.root,Number($('brightness').value),attack,menu);
 renderer.render(scene,cam);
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
  nav=paths();home();lastFrame=performance.now()-100;
  frame(performance.now());$('load').hidden=true;
 }catch(err){
  $('loadText').textContent='Для игры нужен WebGL. Открой страницу в браузере с аппаратным ускорением.';
  console.error(err);
 }
}
Promise.race([document.fonts.load('18px Oswald'),new Promise(r=>setTimeout(r,1400))]).catch(()=>{}).then(()=>requestAnimationFrame(init));
})();
