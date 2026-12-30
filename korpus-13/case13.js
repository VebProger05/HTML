'use strict';
window.Case13=(()=>{
const {min,max,sin,cos,abs,hypot,PI,floor,round}=Math,U=2.6,W=17,D=13;
const V=i=>({x:(i%W-8)*U,z:(floor(i/W)-6)*U}),I=p=>(round(p.z/U)+6)*W+round(p.x/U)+8;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),cp=a=>({x:a.x,z:a.z}),clamp=(n,a,b)=>min(b,max(a,n)),open=c=>!!c&&c!=='#'&&c!=='+';
const dice=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function grid(n,seed){
 const rng=dice(seed+n*619),a=Array.from({length:221},(_,i)=>i<W||i>=204||i%W===0||i%W===16?'#':'.');
 const place=(x,z,c)=>a[z*W+x]=c;
 const rand=(x,y)=>x+floor(rng()*(1+y-x));
 const free=(x1,z1,x2,z2,c)=>{
   const cells=a.map((ch,i)=>ch==='.'&&i%W>=x1&&i%W<=x2&&floor(i/W)>=z1&&floor(i/W)<=z2?i:-1).filter(i=>i>0);
   if(cells.length)a[cells[rand(0,cells.length-1)]]=c
 };
 // Parallel spines and cross aisles keep two escape routes in every section.
 for(let z=2;z<=10;z+=2)for(let x=2;x<=14;x+=2)place(x,z,rng()<.24?'+':'#');
 for(let z=2;z<=10;z+=2)for(let x=3;x<=13;x+=2)if(rng()<(n===8?.28:.56))place(x,z,'#');
 if(n%2)for(let z=3;z<=9;z+=2)for(let x=2;x<=14;x+=2)if(a[(z+1)*W+x+1]==='.'&&a[(z+1)*W+x-1]==='.'&&rng()<.66)place(x,z,'#');
 for(let z=1;z<=11;z+=2){place(7,z,'.');place(9,z,'.')}
 for(let z=1;z<=11;z++)place(8,z,'.');
 // Open up the working area differently on every floor.
 const bay=(x,z,w,d)=>{for(let k=z;k<z+d;k++)for(let j=x;j<x+w;j++)place(j,k,'.')};
 if(n===0||n===4||n===6)bay(4,8,9,3);
 if(n===1){bay(4,4,9,6);for(let z of [4,6,8])for(let x of [6,10])place(x,z,'+')}
 if(n===2)for(let z of [2,6,10])for(let x of [2,6,10,14])place(x,z,'+');
 if(n===3){bay(2,2,13,6);for(let x of [3,5,7,9,11,13])place(x,4,'+')}
 if(n===5){for(let z of [2,4,6,8])for(let x of [4,6,10,12])place(x,z,'+')}
 if(n===7){bay(2,4,13,6);for(let x of [2,5,11,14])for(let z of [4,7])place(x,z,'+')}
 if(n===8){bay(5,2,7,10);for(let z=2;z<11;z+=2)for(let x of [6,10])place(x,z,'+')}
 if(n===9)bay(3,3,11,7);
 place(6,10,'+');place(10,8,'+');place(8,11,'P');place(7,11,'E');place(9,11,'B');
 place(8,2,'X');
 let left=rng()<.5;
 free(left?1:11,1,left?5:15,3,'O');free(left?12:1,2,left?15:4,5,'R');
 free(2,5,14,7,'A');free(1,8,4,10,'H');free(11,3,15,7,'H');free(2,2,6,6,'H');
 free(10,8,15,10,'J');free(1,4,4,8,'B');
 const seen=new Set([195]);for(let i of seen)for(let j of [1,-1,W,-W])if(open(a[i+j]))seen.add(i+j);
 if(a.some((c,i)=>open(c)&&!seen.has(i))){for(let z=3;z<=9;z+=2)for(let x=2;x<=14;x+=2)if(a[z*W+x]==='#')place(x,z,'.')}
 return a.join('')
}
const clues=[
'Плёнка из столовой. В 23:47 повар раздал четырнадцать порций. Нас было тринадцать. Смотритель положил приборы напротив пустого стула.',
'На снимке из бассейна видно мокрое пальто. В кармане торчит ключ от котельной. На обороте подпись — «Мише от всей группы».',
'Из дневника Миши. «Заперли снаружи. Я слышу сигнал из актового зала. Если третий звонок застанет нас здесь, мы останемся до следующей переклички».',
'Архив VHS. На сцену выходит двойник ректора. Настоящий сидит в первом ряду и беззвучно кричит.',
'Запись из морга. Все тринадцать бирок подписаны одной рукой. На каждой вместо даты указано время следующей пары.',
'Дневник библиотекаря. «Миша решил остаться у двери. Пока он сторожит её, остальные могут уйти».',
'Фото за фальшпанелью. Лицо Миши исчезло с группового снимка, а на вахте появилась новая фамилия.',
'Парковочная камера. Автобус отъехал без водителя. На последнем сиденье кто-то держит табличку «Охрана».',
'Запись из второго корпуса. Под мостом в стекле виден лишний этаж. На нём стоит Смотритель с нашим студенческим.',
'Последняя запись. «Я не охраняю здание. Я каждый год пытаюсь вывести вас. Если услышите своё имя, не отвечайте».'
];
const tips=['Настоящий Латифов оставляет следы. Двойник зазывает тебя за дверь.','Он очень быстр на прямой. Активно меняй направление.','Он не видит тебя. Крадись и не греми.','Она ищет твои следы на мокром полу. Меняй маршрут.','Он учится 47 лет. Не дай ему вручить тебе заявление.','В тишине она спит. Бег, звон и сирена её разбудят.','Он воспроизводит твой путь с задержкой. Не ходи по кругу.','Пока смотришь на него, он не движется.','Не дай застать себя врасплох. На пример есть пять секунд.','Ректор проламывает двери. Трижды оглуши его или запри ловушками.'];
const gags=['Последний пельмень','Банановая кожура','Шкаф с преподавателем','Телефон смотрителя','Туалетная мудрость','Кот в лифте','Принтер ректора','Легендарная тапочка','Камера наблюдения','Записка охраны'];
const names={O:'Терминал',E:'Лифт',R:'Спасти студента',H:'Спрятаться',A:'Изучить улику',B:'Пополнить запас',J:'Осмотреть',K:'Забрать предмет',L:'Тайный ход'};
const filterControls=['беги','крадись','укройся'];
function play(args){
 const {s,sound,tip,award,speak,silence,data,save,tools,tests,monsters,units,finish,playback}=args;
 const n=s.level,f=s.flags,g=s.g||grid(n,s.seed),rng=dice(s.seed),hard=f.some(Boolean);
 const pick=a=>a[floor(rng()*a.length)],base=t=>V(g.indexOf(t)),world=document.createElement('section');
 world.id='xplay';world.classList.toggle('xTouch',matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0);
 document.body.append(world);
 const empty=[...g].map((c,i)=>c==='.'?i:-1).filter(i=>i>0),p={...base('P'),yaw:0,pitch:0},pos=key=>g.indexOf(key)>=0?base(key):p;
 const pts=[],enemies=[],marks=[],steps=[],traces=[],traps=[],gates=[],stunts=[],block=new Set(),keys=new Set();
 const item=(type,i,more={})=>{let v={...V(i),type,i,...more};pts.push(v);return v};
 [...g].forEach((v,i)=>{if(names[v])item(v,i)});
 const terminal=pts.find(a=>a.type==='O'),lift=pts.find(a=>a.type==='E');
 const path=(a,b,ignore=false)=>{
   const start=I(a),end=I(b),list=[start],l=new Map([[start,-1]]);
   for(let i of list){if(i===end)break;for(let delta of [W,-W,1,-1]){
     let j=i+delta;if(l.has(j)||!open(g[j])||!ignore&&block.has(j))continue;l.set(j,i);list.push(j)
   }}
   if(!l.has(end))return [];
   let seq=[];for(let i=end;i!==start&&i>=0;i=l.get(i))seq.unshift(V(i));return seq
 };
 // Every shutter layout leaves all terminals, exits and collectibles reachable.
 if(!s.editor){
   let spots=empty.filter(i=>i>36&&i<168&&i%W!==8&&[1,W].some(d=>!open(g[i+d])&&!open(g[i-d])));
   for(let i of spots.sort((a,b)=>((a*97+s.seed)%251)-((b*97+s.seed)%251))){
     block.add(i);
     if(pts.every(v=>path(p,v).length)&&path(p,base('X')).length)gates.push({...V(i),i,axis:open(g[i-1])?'x':'z'});
     else block.delete(i);
     if(gates.length===6)break
   }
   block.clear()
 }
 const placeFree=(minD=4)=>{let candidates=empty.filter(i=>dist(V(i),p)>minD&&!pts.some(v=>v.i===i)&&!gates.some(v=>v.i===i));return pick(candidates.length?candidates:empty)};
 if(n===6&&empty.length)item('L',placeFree(13),{secret:true});
 if(f[8]&&empty.length)for(let i=0;i<3;i++)item('E',placeFree(8),{illusion:true});
 const spawn=(kind,x=base('X'))=>{let e={...cp(x),kind,angle:0,freeze:0,speed:0,cool:0,repath:0,route:[],focus:0,chase:false,seen:false,breakTime:0};enemies.push(e);return e};
 function safePartner(){let i=I(p);return V([1,-1,W,-W].map(d=>i+d).find(j=>open(g[j])&&!block.has(j))||i)}
 const boss=spawn(n),keeper=spawn(10,empty.length?V(pick(empty.filter(i=>dist(V(i),p)>16))||g.indexOf('X')):base('X'));
 if(f[6]&&n!==0)spawn(0,base('X'));
 if(f[6]||n===0)spawn(11,safePartner());
 if(f[8])spawn(12,base('X'));
 let t=0,ended=false,af,last=0,ui='intro',sprint=false,sneak=false,torch=true,held=false,watch=false,breath=7,battery=45,energy=3,imm=5,att=0,walking=0,noise=0,lightOff=0,flash=0,red=0,stun=0,stamp=false,hidden=null,hideTime=0,shade=0,scanner=0,decoy=null,smoke=0,guide=false,guided=!!s.guided,helper=!!s.helper,heroCD=0,tool=0,uv=false,mirror=false,mCam=false,lost=null,delay=0,done=false,passed=false,evt=16,clock=0,oldYaw=0,alarm=0,swapped=0,snapshot=0,attackCount=0,nextMath=0,examAt=0,panic=0,trapWait=9,bossDown=0,lastPosition=cp(p),lastSeen=0,mutated=0,confront=0,navTarget=null,night=0,flood=0;
 const friends=[...(s.friends||[])],notes=[...(s.notes||[])],route=data.routes[n]??={},visits=data.lockers[n]??={};
 const stock=[3,2,2,Infinity,2,2,3,Infinity,3,Infinity];
 let style=0,alarmLine='',drink=0,edition='',floating='',floattime=0,wantUse=null,callback=null;
 const ctrl=new AbortController(),bind=(target,k,fn,opt={})=>target.addEventListener(k,fn,{...opt,signal:ctrl.signal});
 const joystick={x:0,z:0};
 const visible=(a,b)=>{let d=dist(a,b);for(let i=.28;i<d;i+=.3)if(!ok(a.x+(b.x-a.x)*i/d,a.z+(b.z-a.z)*i/d))return false;return true};
 const ok=(x,z)=>{let i=I({x,z});return open(g[i])&&!block.has(i)};
 function walk(a,x,z,r=.3){
  let valid=(x,z)=>ok(x-r,z-r)&&ok(x+r,z-r)&&ok(x-r,z+r)&&ok(x+r,z+r);
  if(valid(a.x+x,a.z))a.x+=x;if(valid(a.x,a.z+z))a.z+=z
 }
 function move(e,goal,speed,dt){
   const d=dist(e,goal);
   if(d<.15){e.speed=0;return}
   let end=goal;
   if(!visible(e,goal)||d>3.1){
     if(e.repath<=t||!e.route.length){e.repath=t+.44;e.route=path(e,goal)}
     while(e.route.length&&dist(e,e.route[0])<.28)e.route.shift();
     if(e.route.length)end=e.route[0]
   }
   let a=Math.atan2(end.x-e.x,end.z-e.z),delta=Math.atan2(sin(a-e.angle),cos(a-e.angle));
   e.angle+=clamp(delta,-dt*(e.kind===1?1.95:11),dt*(e.kind===1?1.95:11));
   if(e.kind===1)speed*=max(.15,cos(delta));
   else e.angle=a;
   let rate=min(speed*dt,dist(e,end));walk(e,sin(e.angle)*rate,cos(e.angle)*rate,.28);e.speed=speed
 }
 function look(v){return ((v.x-p.x)*sin(p.yaw)-(v.z-p.z)*cos(p.yaw))/max(.05,dist(v,p))}
 function closest(){return enemies.filter(e=>e.kind<11&&!e.out).sort((a,b)=>dist(p,a)-dist(p,b))[0]||keeper}
 function setGates(){
   block.clear();for(let [i,v] of gates.entries()){
     v.closed=(i+swapped)%3===1&&dist(v,p)>2.25&&!enemies.some(e=>dist(v,e)<2.1);
     if(v.closed)block.add(v.i)
   }
   for(let e of enemies)e.repath=0
 }
 const info=(txt,sec=3.3)=>{floating=txt;floattime=sec};
 const menu=(a,l,sub='')=>'<button class="x13btn" data-o="'+a+'"><b>'+l+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</button>';
 const hero=()=>enemies.find(e=>e.kind===11);
 function help(){
   if(heroCD>0||hidden)return info('Латифов на пути · '+Math.ceil(heroCD)+' с');
   heroCD=46;helper=true;award('heroCall');speak(floor(rng()*5));sound.effect('assist');
   if(!hero())spawn(11,safePartner());
   hero().active=t+14;hero().freeze=0;hero().lastHit=t-.1;
 }
 function strike(e,duration){
   if(e.out||e.kind>=11||e.cool>t&&e.kind===9)return;
   e.freeze=t+duration;e.focus=0;e.speed=0;
   if(e.kind===9){bossDown++;e.cool=e.freeze+.25;if(bossDown>=3){e.out=true;info('Ректор повержен. Теперь к лифту.');sound.effect('win')}else info('Ректор · оглушения '+bossDown+'/3')}
 }
 function useTool(){
   if(hidden||stock[tool]<=0||delay>0)return info(hidden?'Выйди из шкафа':'Выбери другой предмет');
   let hits=enemies.filter(e=>e.kind<11&&!e.out&&dist(e,p)<(tool===0?5:8)&&visible(e,p));
   if(tool===0)hits=hits.filter(e=>look(e)>.53);
   if(tool<2&&!hits.length)return info(tool?'Никого в радиусе 8 метров':'Направь баллончик на врага ближе 5 м');
   if(Number.isFinite(stock[tool]))stock[tool]--;
   delay=.36;award('tool'+tool);sound.effect(tool===1?'ring':'supply');
   if(tool===0||tool===1){hits.forEach(e=>strike(e,tool?4:6));if(tool)makeNoise();else flash=.18;if(!hits.some(e=>e.kind===9))info('Оглушено · '+hits.length)}
   if(tool===2){smoke=8;info('В дыму тебя не видно · 8 с')}
   if(tool===3){mirror=!mirror;info(mirror?'Зеркало · вид из-за плеча':'Зеркало убрано')}
   if(tool===4){scanner=30;info('Враги отмечены на карте · 30 с')}
   if(tool===5){decoy={...cp(p),until:t+12};info('Приманка установлена')}
   if(tool===6||tool===8){traps.push({...cp(p),type:tool,until:t+42});info(tool===6?'Барьер установлен':'Банки на месте')}
   if(tool===7){uv=!uv;torch=true;info(uv?'Ультрафиолет включён':'Ультрафиолет выключен')}
   if(tool===9){lightOff=lightOff>0?0:15;swapped++;setGates();info('Свет и решётки переключены')}
 }
 function makeNoise(){
   noise=2;
   if(f[5]){enemies.forEach(e=>{e.focus=t+9;e.memory=cp(p)});if(enemies.length<6&&t>3){let e=spawn(1,base('X'));e.focus=t+10;e.memory=cp(p);info('Шум вызвал подкрепление!')}}
 }
 function wound(e,why=''){
   if(imm>0||ended)return;
   const source=why||monsters[e?.kind]||'Смотритель';
   if(!why&&e&&e.kind!==9&&hero()?.active>t&&dist(hero(),p)<3.5){strike(e,5);hero().active=0;imm=2;return}
   hidden=null;energy--;imm=4;red=.86;sound.effect('shriek');data.log.calm=0;
   if(energy<=0)return die(source);
   if(e){e.freeze=t+2.6;if(stock[tool]>0&&isFinite(stock[tool])&&empty.length){stock[tool]--;item('K',I(p),{tool});info('Предмет выбит! Подбери его или отступай.')}else info('Удар! Осталось здоровья · '+energy)}
 }
 function die(why){end({won:false,reason:why})}
 function end(o){
   if(ended)return;
   ended=true;cancelAnimationFrame(af);ctrl.abort();document.exitPointerLock?.();silence();
   if(ui==='riddle')window.Riddles13.close();world.remove();visual.dispose();args.resize();sound.pause(true);
   if(!o.home)sound.effect(o.won?'win':'locked');
   finish({...o,time:t,friends,notes,guided,helper})
 }

 function enemyStep(e,dt){
  if(e.out)return;
  const k=e.kind,d=dist(p,e),los=visible(e,p),facing=los&&look(e)>.61,seen=los&&!hidden&&!smoke&&d<(torch?14:7.3);
  if(k===11){
    const target=closest();
    if(e.active>t){
      move(e,target,6.1,dt);
      if(dist(e,target)<1.9&&t>e.lastHit&&target.freeze<t&&visible(e,target)){strike(target,4);e.kick=t;e.lastHit=t+4.4;sound.effect('guard')}
    }else if(d>3.1)move(e,p,4,dt);else e.speed=0;
    return
  }
  if(k===12){move(e,p,3.8,dt);if(d<2){e.out=true;panic=1.1;sound.effect('shriek');award('calm')}return}
  if(k!==10&&k<10&&facing&&!e.seen&&d<14){e.seen=true;award('encounter'+k)}
  if(e.freeze>t){e.speed=0;return}
  if(t<3.6)return;if(e.bluff==null)e.bluff=8;
  if(k===7&&facing){e.angle=Math.atan2(p.x-e.x,p.z-e.z);e.speed=0;return}
  if(k===5&&!e.awake){if(noise<=0)return;e.awake=true;info('Библиотекарша услышала тебя!')}
  const hears=noise>0||walking>.1&&!sneak&&!hidden&&d<(k===2?18:6);
  if(seen&&k!==2&&k!==3||hears){e.focus=t+4.8;e.memory=cp(p)}
  if(k===3&&steps.length&&!hidden){
   const trace=[...steps].reverse().find(a=>a.until>t&&dist(a,e)<18);
   if(trace){e.memory=trace;e.focus=t+6}
  }
  if(k===6&&t<9){e.speed=0;return}
  const distracted=decoy?.until>t&&k!==9&&k!==6;
  if(distracted){e.focus=t+1;e.memory=decoy}
  if(hidden&&hideTime>2.5&&!distracted&&(visits[hidden.i]>1||hideTime>9||f[3]&&(!held||breath<=0))&&k===10){e.focus=t+3;e.memory=cp(hidden)}
  if(!e.roam||dist(e.roam,e)<1||t>e.turnAt){
    let target=empty.length?pick(empty):g.indexOf('P');
    if(k===10&&rng()<.66){let a=Object.keys(route).map(Number).filter(i=>open(g[i])).sort((a,b)=>route[b]-route[a]).slice(0,5);if(a.length)target=pick(a)}
    e.roam=V(target);e.turnAt=t+8
  }
  e.chase=e.focus>t;let goal=e.chase?e.memory:e.roam;
  if(!goal)goal=p;
  if(k===6&&traces.length)goal=traces[0];
  if(k===0&&!seen&&t<15)goal=terminal;
  if(k===0&&!e.warn&&t>3.7&&d<17&&d>3.4)goal=p;
  if(k===0&&d<11&&!e.call&&!hidden){e.call=t;speak(11);info('Он зовёт за дверь. Проверь следы.')}
  if(k===0&&e.call&&t-e.call>3.9&&!e.warn){e.warn=true;speak(10)}
  if(k===10&&!e.chase&&rng()<.003){e.ambush=t+7;const door=pick(pts.filter(a=>a.type==='H'||a.type==='E'));e.waitAt=cp(door||terminal)}
  if(k===10&&e.ambush>t&&!seen)goal=e.waitAt;
  if(k===10&&e.fake>t){e.speed=0;return}
  let speed=(e.chase?[3.5,6.5,3.65,3.12,3,4,3.2,5.3,3.45,3.1,3.25][k]:k===6?3.7:1.55)*(alarm>t?1.38:1)*(stamp?1.06:1)*min(1.13,1+.012*(data.log.death||0));
  for(let trap of traps)if(trap.until>t&&dist(e,trap)<1.55){
   trap.until=0;
   if(trap.type===8){sound.effect('ring');scanner=8;info('Зазвенели банки! Проверь карту.');if(f[5])makeNoise()}
   else{sound.effect('locked');strike(e,k===9?1.4:7);info(k===9?'Ректор выбил дверь!':'Клин задержал преследователя');return}
  }
  if(block.size&&k===9){const v=gates.find(v=>v.closed&&dist(v,e)<2.9);if(v){v.closed=false;block.delete(v.i);e.repath=0;sound.effect('guard');info('Ректор сорвал решётку!')}}
  if(e.chase&&k===10&&!distracted&&d<9&&e.bluff<t){e.bluff=t+24;e.lost=t+2;e.bluffAt=cp(e.roam)}
  if(e.lost>t){goal=e.bluffAt;speed=1.3}
  move(e,goal,speed,dt);
  if(k===8&&d<7&&los&&t>nextMath&&!ui&&!hidden&&!smoke){nextMath=t+23;return startMath()}
  if(k===10&&t>evt){evt=t+22+rng()*12;const which=floor(rng()*5);
   if(which===0){e.freeze=t+6;award('gag74');sound.effect('ring');info('Мама звонит! Смотритель остановился поговорить.',5.5)}
   else if(which===1){e.fake=t+4.1;info('Он упал. Слишком легко…')}
   else if(which===2){lightOff=12;sound.effect('torch');info('Смотритель обесточил этаж')}
   else if(which===3){for(let j=0;j<3;j++)sound.effect('heroStep',-.95+j*.2);info('Знакомые шаги за стеной…')}
   else speak(5+floor(rng()*5))
  }
  if(hidden&&d<1.38&&e.chase&&hideTime>1.4&&!distracted){speak(9);hidden=null;wound(e,'Нашли в шкафу');return}
  if(!hidden&&d<(k===9?1.56:1.08)&&los&&!smoke&&!distracted){
    if(k===4&&e.notice!==true&&!ui){e.notice=true;e.freeze=t+2.2;return dialog('Сорок седьмой курс','«Подпиши, брат. Вдвоём ещё лет сорок продержимся». Если останешься, он заберёт твою зачётку.',menu('stay','Подписать заявление')+menu('resume','Убежать'))}
    wound(e)
  }
 }
 function update(dt,elapsed){
  t+=elapsed;imm-=elapsed;delay-=dt;heroCD-=elapsed;smoke=max(0,smoke-elapsed);scanner=max(0,scanner-elapsed);lightOff=max(0,lightOff-elapsed);panic=max(0,panic-dt);red=max(0,red-dt);flash=max(0,flash-dt);floattime-=elapsed;noise=max(0,noise-elapsed);
  if(f[7]){flood=t/150;if(flood>=1)return die('Второй корпус ушёл под воду')}
  if(held&&f[3]&&hidden&&breath<=0)held=false;
  if(f[1]&&torch){battery=max(0,battery-elapsed);if(!battery){torch=false;uv=false}}
  if(f[4]&&floor(t/60)>mutated){mutated=floor(t/60);swapped++;setGates();sound.effect('locked');info('Смена маршрута. Проверь решётки на карте.')}
  if(hidden){
   hideTime+=elapsed;award('closet',elapsed);
   if(f[3]&&held)breath=max(0,breath-dt);
  }else breath=min(7,breath+dt*1.35);
  p.yaw+=dt*2.15*(+keys.has('ArrowRight')-keys.has('ArrowLeft'));p.pitch=clamp(p.pitch+dt*(+keys.has('ArrowUp')-keys.has('ArrowDown')),-1.15,1.15);
  clock-=dt;
  if(clock<=0){if(f[2]&&cos(p.yaw-oldYaw)<-.16){alarm=t+5;info('Оглянулся. Они ускорились!')}clock=.85;oldYaw=p.yaw}
  let dx=+keys.has('KeyD')-keys.has('KeyA')+joystick.x,dz=+keys.has('KeyW')-keys.has('KeyS')-joystick.z;
  const running=!sneak&&!hidden&&!!(dx||dz)&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||sprint);
  if(!hidden&&!ui){
   const speed=(sneak?1.5:running?6.6:3.85)*(1-.32*flood)*dt/max(1,hypot(dx,dz));
   walk(p,(cos(p.yaw)*dx+sin(p.yaw)*dz)*speed,(sin(p.yaw)*dx-cos(p.yaw)*dz)*speed)
  }
  let d=dist(lastPosition,p);walking=d/max(.001,dt);lastPosition=cp(p);
  if(d>0){
    award('distance',d);snapshot+=d;
    if(snapshot>.84){snapshot=0;steps.push({...cp(p),yaw:p.yaw,until:t+16});if(steps.length>27)steps.shift();
      let i=I(p);route[i]=min(999,(route[i]||0)+1);
    }
    if(running)makeNoise()
  }
  if(!traces.length||t-traces.at(-1).time>.12)traces.push({...cp(p),time:t});
  while(traces.length&&t-traces[0].time>6)traces.shift();
  if(t>trapWait&&!s.editor){
   trapWait=t+23;
   let a=Object.keys(route).map(Number).filter(i=>g[i]==='.'&&dist(V(i),p)>5).sort((a,b)=>route[b]-route[a]);
   if(a.length){traps.push({...V(a[0]),type:-1,until:t+22});info('Смотритель поставил ловушку на знакомом маршруте')}
  }
  for(const a of traps)if(a.type<0&&a.until>t&&dist(p,a)<.69){a.until=0;noise=3;sound.effect('ring');info('Ловушка звенит! Тебя слышно.')}
  while(traps.length&&traps[0].until<t)traps.shift();
  if(pts.find(a=>a.type==='J'&&n===1&&!a.got&&dist(keeper,a)<1.38)){award('gag72');keeper.freeze=t+5;keeper.fall=t+5;pts.find(v=>v.type==='J').got=true;info('Смотритель поехал на банановой кожуре');sound.effect('guard')}
  if(ui!=='riddle'||t-examAt>16)for(let e of enemies){enemyStep(e,dt);if(ended||ui==='panel')return}
  if(ui==='riddle'&&t-examAt<=16){move(keeper,p,min(.85,max(0,dist(keeper,p)-2.4)),dt)}
  if(ui==='riddle'&&t-examAt>24)return die('Время экзамена истекло');
  let nearest=closest(),range=dist(nearest,p),pan=((nearest.x-p.x)*cos(p.yaw)+(nearest.z-p.z)*sin(p.yaw))/max(.05,range);
  sound.update(dt,{speed:walking,running,hidden:!!hidden,dist:range,pan,pursuerSpeed:nearest.speed,chasing:nearest.chase,occluded:!visible(p,nearest),crouch:sneak,stunned:nearest.freeze>t,blackout:lightOff>0});
  if(mCam){confront+=dt;if(confront>4){award('gag80');info('Смотритель показывает записку «Ты там надолго?»')}}
  if(nextMath-t>18&&ui==='math')$('#mathTime').textContent=Math.ceil(nextMath-18-t);
  if(ui==='math'&&t>=nextMath-18)answer(false)
 }
 function focus(){
   if(hidden)return hidden;
   return pts.filter(a=>!a.got&&(!a.secret||uv)&&dist(p,a)<2.7&&visible(p,a)&&(dist(p,a)<1.2||look(a)>.28)).sort((a,b)=>dist(p,a)-dist(p,b)+.6*(look(b)-look(a)))[0]
 }
 function interact(){
   if(hidden){hidden=null;held=false;imm=max(imm,1);sound.effect('unhide');return}
   let a=focus();if(!a)return info('Подойди ближе. На карте отмечены цели.');
   if(a.type==='O'){
     if(stamp)return info('Печать у тебя. Возвращайся к лифту.');
     return riddle()
   }
   if(a.type==='E'){
     if(a.illusion){a.got=true;panic=1;award('calm');sound.effect('shriek');return info('Мираж. Настоящий лифт отмечен на плане.')}
     if(!stamp)return info('Нет печати. Найди терминал «'+tests[n]+'».');
     if(n===9&&!boss.out)return info('Ректор не пускает в лифт. Оглуши его трижды.');
     if(n===9)return ending();
     if(n===5){award('gag76');return dialog('Кот уже в лифте','Он нажал «13». Убрать лапу и продолжить маршрут?',menu('win','Дальше')+menu('resume','Осмотреть этаж'))}
     if(n===8)return dialog('Лишняя кнопка','Между 9 и 10 загорелась новая кнопка. На ней число 13.',menu('win','Нажать «13»')+menu('resume','Остаться'));
     return win()
   }
   if(a.type==='H'){
     if(n===2&&!a.scared){a.scared=true;award('gag73');return dialog('Занято!','В шкафу сидит преподаватель. «Если спросят, я на дистанционке». Он уступает тебе место.',menu('resume','Спасибо, профессор'))}
     hidden=a;hideTime=0;visits[a.i]=(visits[a.i]||0)+1;held=false;sound.effect('hide');if(visits[a.i]>=2)speak(9);return
   }
   if(a.type==='J'){
    if(n===1){decoy={...cp(a),until:t+16};keeper.memory=cp(a);keeper.focus=t+16;keeper.freeze=0;info('Банан подложен. Смотри, кто идёт!');return}
    if(n===8||n===9){mCam=!mCam;confront=0;return info('Камера наблюдения. Понаблюдай за ним. E — вернуться')}
    a.got=true;sound.effect('supply');
    if(n===0){award('gag78');award('fridge');energy=min(3,energy+1)}
    if(n===2)award('gag73');
    if(n===3){award('phone');award('gag74');sound.effect('ring');speak(5);keeper.memory=cp(p);keeper.focus=t+12;keeper.freeze=t+6}
    if(n===4)award('gag75');
    if(n===5)award('gag76');
    if(n===6)award('gag77');
    if(n===7){award('shoe');stock[0]+=2}
    return dialog(gags[n],['На полке одинокий пельмень. Сторожевой огурец отвлёкся. +1 здоровье.','','«Кто там? У меня вообще-то окно между парами!»','Ты звонишь на вахту с его же телефона. На второй линии его мама. Он останавливается на шесть секунд. Потом беги.','На двери туалета написано «Кто прочитал, тот отчислен».','Кот вошёл в лифт и нажал лапой на 13.','Принтер выплюнул приказ. «Отчислить за систематическое присутствие после смерти».','Мамина тапочка. Теперь даже баллончик работает ещё два раза.'][n],menu('resume','Назад'))
   }
   if(a.type==='L'){p.x=lift.x;p.z=lift.z;lastPosition=cp(p);sound.effect('unlock');return info('Фальшпанель ведёт прямо к лифту')}
   if(a.type==='R'){
     callback=()=>{if(!friends.includes(n)){friends.push(n);award('friend')}a.got=true;stock[0]++;resume();info('Студент спасён. Ты получил баллончик.')};
     return dialog('Чужая зачётка','За дверью шепчут твоё имя. Если откроешь, он услышит.',menu('rescue','Открыть дверь','Спасти студента и поднять шум')+menu('resume','Уйти тихо'))
   }
   if(a.type==='A'){
     if(!notes.includes(n))notes.push(n);
     if(!data.collection[n]){data.collection[n]=clues[n];award('vault');save()}
     a.got=true;
     dialog('Плёнка '+(n+1),clues[n],'<canvas class="tape13" width="720" height="320"></canvas>'+menu('resume','Забрать в архив'));
     playback($('.tape13'),n);return
   }
   if(a.type==='B'){stock[0]++;stock[2]++;battery=min(45,battery+15);info('Баллончик, дым, батарейки');a.got=true}
   if(a.type==='K'){stock[a.tool]++;a.got=true;info('Предмет возвращён')}
   sound.effect('supply')
 }
 function win(ending=-1){
  const messages=['Автобус заводится. Впервые в нём ни одного пустого места. Миша улыбается с последнего сиденья.','Ты берёшь ключи. Следующие тринадцать лет тебе открывать дверь и пересчитывать студентов.','За маской Миша. Всё это время он возвращал вас к единственной двери, через которую можно выйти.','Свет включают. Вся группа хлопает. Преподаватель ставит зачёт. «Увидимся завтра на пересдаче».','Латифов занимает кабинет ректора. Первый приказ — отменить первую пару. Смотритель получает официальную ставку охранника.'];
  end({won:true,ending,reason:messages[ending]||('В лифте светло. Спасённых студентов в этой вылазке — '+friends.length+'. Найдено улик — '+notes.length+'.')})
 }
 function ending(){
  let b=menu('end1','Принять ключи')+menu('end3','Потребовать зачёт');
  if(friends.length>=10)b+=menu('end0','Вывести всю группу');
  if(notes.length>=7)b+=menu('end2','Снять маску');
  if(helper&&notes.length>=4)b+=menu('end4','Передать приказ Латифову');
  dialog('Последняя подпись','Решай. Для особых финалов спаси 10 студентов, собери 7 улик или вызови Латифова и принеси 4 улики.',b+menu('resume','Ещё осмотреться'))
 }

 const $=q=>world.querySelector(q);
 const keyBtn=(key,str,cls='')=>'<button data-c="'+key+'" class="'+cls+'">'+str+'</button>';
 world.innerHTML='<div class="lens13"></div><div class="damage13"></div><div class="display13"><div class="stat13"><div class="cap13">'+units[n]+'</div><b id="task13"></b><div id="pulse13"></div></div><div class="right13">'+keyBtn('video','REC')+keyBtn('frame','▣')+keyBtn('pause','II')+'</div><div id="feed13"></div><div id="radar13"></div><div id="use13"></div><div class="aim13">·</div><div class="kit13">'+keyBtn('map','Карта')+keyBtn('bag','Сумка')+keyBtn('light','Свет')+keyBtn('help','Латифов')+'</div><div class="joy13"><i></i></div><div class="hand13">'+keyBtn('duck','Тихо')+keyBtn('run','Бег')+keyBtn('item','Q')+keyBtn('use','E','take13')+'</div><div id="cam13"></div></div><div class="dim13"><div class="x13panel"></div></div>';
 const panel=$('.x13panel'),dim=$('.dim13'),joy=$('.joy13'),hud=$('.display13');
 const el={};for(const e of world.querySelectorAll('[id]'))el[e.id]=e;
 const btns={};for(const e of world.querySelectorAll('[data-c]'))btns[e.dataset.c]=e;
 for(const [id,key] of Object.entries({help:'H',duck:'C',item:'Q',use:'E',run:'R'})){
   btns[id].dataset.key=key;btns[id].setAttribute('aria-keyshortcuts',key)
 }
 btns.run.setAttribute('aria-pressed','false');
 const hover=createHoverLook(hud,()=>!ui&&!ended&&!mCam,(dx,dy,gain)=>{
   p.yaw+=dx*.004*gain;p.pitch=clamp(p.pitch-dy*.00272*gain,-1.15,1.15)
 });
 let inputId=null,joyId=null,prevDrag;
 function stopMove(){
   hover.reset();
   joystick.x=joystick.z=0;keys.clear();held=false;joy.firstChild.style.transform='';inputId=joyId=null
 }
 let mouseLook=false,clickButton=null;
 function toggleLook(){
   if(document.pointerLockElement===hud){mouseLook=false;document.exitPointerLock();return}
   if(world.classList.contains('xTouch')||document.pointerLockElement)return;
   const fallback=()=>info('Для обзора просто веди мышью по экрану.');
   if(!hud.requestPointerLock)return fallback();
   inputId=clickButton=null;
   try{hud.requestPointerLock()?.catch(fallback)}catch{fallback()}
 }
 function resume(){
   if(ui==='intro')info('Найди терминал. В меню карты можно включить навигатор.',4);
   ui='';panel.replaceChildren();dim.hidden=true;hud.hidden=false;stopMove();sound.pause(false);last=performance.now()
 }
 function dialog(title,desc,buttons,type='panel'){
   ui=type;stopMove();document.exitPointerLock?.();hud.hidden=true;dim.hidden=false;
   panel.innerHTML='<div class="cap13">КОРПУС 13　·　'+units[n]+'</div><h2>'+title+'</h2><p>'+desc+'</p>'+buttons;panel.scrollTop=0;
   if(type!=='math')sound.pause(true)
 }
 function pause(){
   if(ui)return;
   dialog('Пауза','Печать '+(stamp?'получена':'не получена')+'　·　студенты '+friends.length+'　·　улики '+notes.length+'<br>'+tips[n]+'<br>Веди мышью для обзора. Alt — двигать только курсор. L — скрыть или вернуть курсор.<br>WASD — движение · Shift — бег · R — постоянный бег · C — красться · E — действие · Q — защита · цифры — выбор · M — карта · I — сумка · H — Латифов.',menu('resume','Продолжить')+menu('snap','Сохранить кадр')+menu('navigator',guide?'Убрать навигатор':'Включить навигатор','Подсказывает путь. Отменяет достижение «Диплом не куплен».')+menu('home','Выйти из главы',s.campaign?'Продолжишь с начала этой главы':'Прогресс вылазки будет потерян'),'pause')
 }
 function bag(){
   dialog('Снаряжение','Выбери предмет. Для применения нажми Q или кнопку с его названием.','<div class="x13cols">'+tools.map((txt,i)=>{const [label,hint]=txt.split('|');return menu('equip'+i,(tool===i?'✓ ':'')+(i+1)%10+' · '+label+'　'+(isFinite(stock[i])?stock[i]:'∞'),hint)}).join('')+'</div>'+menu('resume','Назад'),'bag')
 }
 function showMap(){
   dialog('План этажа','Оранжевый — задание, зелёный — лифт, голубой — студент, белый — улика, жёлтый — секрет. Включи датчик, чтобы найти врагов.','<canvas id="mp13" width="612" height="468"></canvas>'+menu('resume','Вернуться')+menu('navigator',guide?'Выключить навигатор':'Включить навигатор'),'map');
   let m=$('#mp13').getContext('2d');const u=36;
   const xy=a=>[a.x/U*36+306,a.z/U*36+234];
   m.fillStyle='#0f1b1e';m.fillRect(0,0,612,468);
   [...g].forEach((v,i)=>{m.fillStyle=block.has(i)?'#a33438':open(v)?'#334548':v==='+'?'#5e493a':'#0a1115';m.fillRect(i%W*u,floor(i/W)*u,u-1,u-1)});
   const dot=(a,c,l)=>{let [x,y]=xy(a);m.fillStyle=c;m.beginPath();m.arc(x,y,15,0,PI*2);m.fill();m.fillStyle='#091113';m.font='bold 20px Arial';m.textAlign='center';m.fillText(l,x,y+7)};
   let labels={E:'Л',O:'!',R:'С',H:'Ш',A:'А',J:'?',B:'+',L:'↑',K:'+'};
   for(let v of pts)if(!v.got&&!v.illusion&&(!v.secret||uv))dot(v,({O:'#ff7950',E:'#72dcb0',A:'#fff2dd',R:'#69d4ec',J:'#ffc552'})[v.type]||'#98a5a1',labels[v.type]);
   if(scanner)for(let e of enemies)if(e.kind<11&&!e.out)dot(e,'#f65e58','×');
   m.translate(...xy(p));m.rotate(p.yaw);m.beginPath();m.moveTo(0,-18);m.lineTo(13,13);m.lineTo(0,7);m.lineTo(-13,13);m.closePath();m.strokeStyle='#05090e';m.lineWidth=4;m.stroke();m.fillStyle='white';m.fill()
 }
 function startMath(){
   let a=3+floor(rng()*12),b=2+floor(rng()*6),c=1+floor(rng()*9),v=a*b+c;
   callback=x=>answer(x===v);
   dialog('Математик',a+' × '+b+' + '+c+' = ?　Осталось <b id="mathTime">5</b> с',[v,v+2,v-b].sort(()=>rng()-.5).map(x=>menu('ans'+x,x)).join(''),'math')
 }
 function answer(good){resume();if(good){strike(boss,6);info('Верно! Он отстал.')}else{boss.focus=t+13;boss.memory=cp(p);alarm=t+5;info('Ошибка. Он ускорился!')}}
 function riddle(){
   stopMove();ui='riddle';examAt=t;hud.hidden=true;document.exitPointerLock?.();
   if(n!==5)sound.pause(true);
   Riddles13.open({id:n+131,remaining:()=>24-(t-examAt),sound,muted:args.muted,seed:s.seed,hard,exit:ok=>{
    if(ended)return;
    resume();imm=2.8;
    if(ok){
      stamp=true;award('test'+n);if(!guided){data.noHelp=data.noHelp||{};data.noHelp[n]=1;if(Object.keys(data.noHelp).length===10)award('perfect')}
      sound.effect('unlock');info(n===9?'Печать есть. Оглуши ректора трижды.':'Печать получена. Возвращайся к лифту.')
    }else info('Решить задание можно ещё раз.')
   }})
 }
 function nav(){
  const target=stamp?lift:terminal;
  const route=path(p,target),a=route[0]||target;
  const angle=Math.atan2(a.x-p.x,p.z-a.z)-p.yaw;
  return ['↑','↗','→','↘','↓','↙','←','↖'][(round(angle/PI*4)%8+8)%8]+'  '+Math.ceil(dist(p,target))+' м'
 }
 let frameWanted=false;
 function tap(c){
  if(ui||ended)return;
  switch(c){
    case 'run':sprint=!sprint;if(sprint)sneak=false;btns.run.setAttribute('aria-pressed',String(sprint));break;
    case 'duck':sneak=!sneak;if(sneak){sprint=false;btns.run.setAttribute('aria-pressed','false')}break;
    case 'help':help();break;
    case 'bag':bag();break;
    case 'map':showMap();break;
    case 'light':torch=!torch;if(!torch)uv=false;sound.effect('torch');break;
    case 'pause':pause();break;
    case 'frame':frameWanted=true;break;
    case 'video':watch=!watch;world.classList.toggle('watch13',watch);break;
    case 'item':if(hidden)held=!held;else useTool();break;
    case 'use':if(mCam){mCam=false;break}interact();break;
  }
 }
 bind(world,'click',e=>{
   const cmd=e.target.closest('[data-o]')?.dataset.o;
   if(!cmd)return;
   if(cmd==='stay')return die('Остался на 47-й курс');if(cmd==='rescue'){makeNoise();callback()}
   else if(cmd==='win')win();
   else if(cmd==='navigator'){guide=!guide;if(guide)guided=true;resume()}
   else if(cmd==='snap'){resume();frameWanted=true}
   else if(cmd==='home')end({home:true});
   else if(cmd.startsWith('ans'))callback(+cmd.slice(3));
   else if(cmd.startsWith('end'))win(+cmd.slice(3));
   else if(cmd.startsWith('equip')){tool=+cmd.slice(5);resume();info(tools[tool].split('|')[1])}
   else if(cmd==='resume')resume()
 });
 bind(window,'keydown',e=>{
   if(ended||ui==='riddle'||e.repeat)return;
   let k=e.code;
   if(ui){
    if(ui==='math')return;
    if(k==='Escape'||ui==='bag'&&k==='KeyI'||ui==='map'&&k==='KeyM'||ui==='pause'&&k==='KeyP'||ui==='intro'&&k==='Enter'){e.preventDefault();resume()}
    return
   }
   if(k==='AltLeft'||k==='AltRight')hover.reset();
   if(k==='KeyL'){e.preventDefault();toggleLook();return}
   keys.add(k);
   if(k==='Space'){e.preventDefault();held=true;return}
   if(/^Digit\d$/.test(k)){tool=(+k[5]+9)%10;info(tools[tool].split('|')[0]);return}
   const cmd={KeyR:'run',KeyE:'use',KeyQ:'item',KeyI:'bag',KeyC:'duck',KeyM:'map',KeyP:'pause',Escape:'pause',KeyF:'light',KeyH:'help',KeyV:'video',KeyK:'frame'}[k];
   if(cmd){e.preventDefault();tap(cmd)}
 });
 bind(window,'keyup',e=>{keys.delete(e.code);if(e.code==='Space')held=false});
 bind(document,'pointerlockchange',()=>{
   hover.reset();
   if(document.pointerLockElement===hud)mouseLook=true;
   if(document.pointerLockElement===hud&&!ui)info('Свободный обзор · L — вернуть курсор',2.3);
   if(!document.pointerLockElement){
     if(mouseLook&&!ui&&!world.classList.contains('xTouch'))pause();
     mouseLook=false
   }
 });
 bind(document,'mousemove',e=>{if(document.pointerLockElement===hud&&!ui){p.yaw+=e.movementX*.00235;p.pitch=clamp(p.pitch-e.movementY*.00235,-1.15,1.15)}});
 function moveStick(ev){
   let r=joy.getBoundingClientRect(),x=ev.clientX-r.left-r.width/2,z=ev.clientY-r.top-r.height/2,f=max(r.width*.34,hypot(x,z));
   joystick.x=x/f;joystick.z=z/f;joy.firstChild.style.transform='translate('+joystick.x*r.width*.34+'px,'+joystick.z*r.width*.34+'px)'
 }
 bind(hud,'contextmenu',e=>e.preventDefault());
 bind(hud,'pointerdown',e=>{
   if(ui)return;
   if(e.pointerType==='touch')world.classList.add('xTouch');
   let c=e.target.closest('[data-c]')?.dataset.c;
   if(c){e.preventDefault();if(e.button===0)tap(c);return}
   if(document.pointerLockElement===hud)return tap(e.button===2?'item':'use');
   hud.setPointerCapture(e.pointerId);
   if(joy.contains(e.target)){joyId=e.pointerId;moveStick(e)}
   else{inputId=e.pointerId;prevDrag=e;clickButton=e.pointerType==='mouse'?e.button:null}
 });
 bind(hud,'pointermove',e=>{
   if(e.pointerId===joyId)return moveStick(e);
   if(e.pointerId===inputId&&!document.pointerLockElement&&!ui){
     if(clickButton!==null&&hypot(e.clientX-prevDrag.clientX,e.clientY-prevDrag.clientY)<5)return;
     clickButton=null;
     let f=3/min(innerWidth,innerHeight);
     p.yaw+=(e.clientX-prevDrag.clientX)*f;p.pitch=clamp(p.pitch-(e.clientY-prevDrag.clientY)*f,-1.15,1.15);prevDrag=e
   }
 });
 for(let type of ['pointerup','pointercancel','lostpointercapture'])bind(hud,type,e=>{
  if(e.pointerId===joyId){joyId=null;joystick.x=joystick.z=0;joy.firstChild.style.transform=''}
  if(e.pointerId===inputId){
    inputId=null;
    if(type==='pointerup'&&clickButton!==null&&!ui&&hypot(e.clientX-prevDrag.clientX,e.clientY-prevDrag.clientY)<5){
      if(clickButton===0)tap('use');else if(clickButton===2)tap('item')
    }
    clickButton=null
  }
 });
 bind(window,'blur',pause);bind(document,'visibilitychange',()=>{if(document.hidden)pause()});
 const visual=window.build13({...args,g,pts,enemies,steps,traps,gates,p,open,I,V,U,hero});
 let hudWait=0,painted=false;
 bind(window,'resize',()=>{painted=false});
 const set=(e,txt)=>{if(e.textContent!==txt)e.textContent=txt};
 function render(dt){
   const f0=focus();
   hudWait-=dt;
   if(hudWait<=0){
    hudWait=.09;
    set(el.task13,(stamp?n===9&&!boss.out?'Ректор · '+bossDown+'/3':'К лифту':tests[n])+(guide?'　'+nav():''));
    set(el.pulse13,'♥'.repeat(max(0,energy))+'　'+(f[7]?Math.ceil(150-t)+' с　':'')+(f[1]?Math.ceil(battery)+' с　':'')+(hidden?'Шкаф '+(f[3]?Math.ceil(breath)+' с':''):sneak?'Тихо':uv?'УФ':''));
    set(el.feed13,floattime>0?floating:'');
    set(el.radar13,scanner?'Датчик '+dist(closest(),p).toFixed(1)+' м':smoke?'Дым '+Math.ceil(smoke)+' с':'');
    set(el.use13,mCam?'E · Закрыть камеру':hidden?'Вылезти':f0?(f0.type==='J'?gags[n]:names[f0.type]):'');
    el.cam13.textContent=watch?'● REC  '+new Date().toLocaleDateString('ru')+'   '+new Date(t*1000).toISOString().slice(11,19):'';
    set(btns.item,hidden?(held?'Вдох':'Затаиться'):tools[tool].split('|')[0]+(isFinite(stock[tool])?'  '+stock[tool]:''));
    set(btns.use,mCam?'Закрыть':hidden?'Выйти':f0?.type==='E'?'Лифт':f0?.type==='H'?'В шкаф':f0?.type==='R'?'Помочь':'Действие');
    set(btns.help,heroCD>0?'Жди '+Math.ceil(heroCD):'Латифов');
    btns.use.classList.toggle('on',!!f0||mCam);btns.run.classList.toggle('on',!!sprint);btns.duck.classList.toggle('on',!!sneak);btns.light.classList.toggle('on',!!torch);
   }
   $('.damage13').style.opacity=red;$('.lens13').style.opacity=hidden?.94:panic>.1?.88:smoke?.72:.3;
   visual.draw({t,dt,walking,hidden,sneak,watch,mirror,uv,mCam,decoy,torch:torch&&battery>0,scanner,stamp,lightOff,flash,smoke,panic,flood,confront,bossDown,frameWanted});
   if(frameWanted){frameWanted=false;const c=args.renderer.domElement;try{c.toBlob(blob=>{if(!blob)return;let u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='Korpus13-'+Date.now()+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000);award('saved')})}catch{info('Не удалось сохранить кадр')}}
   painted=true
 }
 function frame(now){
   if(ended)return;
   af=requestAnimationFrame(frame);
   const live=!ui||ui==='math'||ui==='riddle'&&n===5;
   if(!live&&painted){last=now;return}
   if(!K13Perf.tick('case'+ui,now))return;
   const elapsed=last?min(.2,(now-last)/1000):.016,dt=clamp(elapsed,.001,.085);last=now;
   if(!ui)hover.step(dt);
   if(live)update(dt,elapsed);
   if(!ended&&(!painted||!ui||!K13Perf.mobile&&live))render(dt)
 }
 dialog((s.editor?'Свой план':n===9?'13':(n+1).toString().padStart(2,'0'))+'　'+units[n],'<b>'+monsters[n]+'</b> · '+tips[n]+'<br><br>Найди оранжевый терминал «'+tests[n]+'», получи печать и вернись к лифту. Спасай студентов и собирай плёнки, чтобы открыть другие финалы.'+(n===5?'<br>Не задерживайся на экзамене дольше 24 секунд.':'')+'<br><br>'+(world.classList.contains('xTouch')?'Левый стик — движение. Проведи по правой части экрана для обзора. Нажми «Бег» один раз для постоянного бега. Выбери защиту в сумке.':'Веди мышью для обзора. Alt — двигать только курсор. L — скрыть или вернуть курсор.<br>WASD — идти · Shift — бег · R — постоянный бег · E — действие · Q — защита · M — карта · I — сумка · H — Латифов · P — пауза.'),menu('resume','Войти')+menu('home','К досье'),'intro');
 af=requestAnimationFrame(frame);return{close:()=>end({home:true})}
}
return{grid,play}
})();
