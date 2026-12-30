'use strict';
// An isolated scene shares the main WebGL context. Only one screen owns
// the keyboard at a time; the match uses fixed 60 Hz simulation steps.
function createArena({T,renderer,sound,home,muted,flash}){
 const {abs,sin,cos,min,max,sqrt,PI,random}=Math;
 const mix=(a,b,k)=>a+(b-a)*k;
 const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n));
 function ease(x){x=clamp(x);return x*x*(3-2*x)}
 const up=(x,a,b)=>ease((x-a)/(b-a)),pulse=(x,a,b,c,d=b)=>up(x,a,b)*(1-up(x,d,c));
 const roster=[
  ['Латифов','Горец','Гнев горца','Дальняя вертушка пробивает защиту.','Я с тобой. Веди!','#9de1d6',1.04,1.05,1,1.00,.87],
  ['Смотритель','Ночной страж','Сверхрост','На пять секунд растут сила и дальность удара.','Здесь мои правила.','#ff785b',1.08,.93,1.03,1.04,.68],
  ['Руслан','Боксёр','Четыре счёта','Четыре быстрых удара без паузы.','Какой раунд? Мы только начали.','#e84d42',1.10,1.08,.9,1.02,1.04],
  ['Тимур','Спринтер','Молния','Удар с разбега достанет через ползала.','Попробуй догони.','#f1cb45',.89,1.37,.93,.91,1.23],
  ['Мурад','Борец','Кавказский мост','Мощный бросок прогибом с проходом за спину.','На ногах устоишь?','#629ffe',1.11,.90,1.2,1.16,.85],
  ['Арсен','Мистик','Эхо корпуса','Ударная волна сшибает с ног даже на расстоянии.','Слышишь? Это эхо.','#c198ff',.92,1.01,1,.96,.78],
  ['Казбек','Каратист','Камнелом','Боковой удар в прыжке разбивает любой блок.','Я готов. Начнём.','#f1e2bb',1.06,1.04,.97,.99,.97],
  ['Эмир','Кикбоксёр','Двойной вихрь','Две вертушки подряд с шагом вперёд.','Покажи свой лучший приём.','#64d8a5',1.03,1.1,.98,1.00,1.16]
 ].map(([name,style,skill,about,line,tint,power,speed,grip,build,pitch],id)=>({name,style,skill,about,line,tint,power,speed,grip,build,pitch,id}));
 const ui=document.createElement('section');
 ui.id='fightClub';ui.hidden=true;
 const bindMap={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'jump',ArrowUp:'jump',Space:'dash',KeyJ:'jab',KeyK:'kick',KeyL:'block',KeyU:'throw',KeyI:'super'};
 const pairs=[['left','A','←'],['right','D','→'],['jump','W','Прыжок'],['dash','Пробел','Рывок'],['jab','J','Рука'],['kick','K','Нога'],['block','L','Блок'],['throw','U','Бросок'],['super','I','Супер']];
 function pad(from,to){return pairs.slice(from,to).map(([id,k,text])=>'<button data-cmd="'+id+'" class="fc-'+id+'"><kbd>'+k+'</kbd><span>'+text+'</span></button>').join('')}
 function meter(i){return '<div class="fc-meter"><div><strong id="fcName'+i+'"></strong><small id="fcLife'+i+'">100</small></div><i><b id="fcHP'+i+'"></b></i><i class="fc-energy"><b id="fcEN'+i+'"></b></i><em id="fcSkill'+i+'"></em></div>'}
 ui.innerHTML=`
 <div id="fcSelect">
   <div id="fcChooser">
    <div class="fc-sub" id="fcKind"></div>
    <h2 id="fcTitle">Битва легенд</h2>
    <div class="fc-row"><span id="fcWhom">Выбери бойца</span><button id="fcHow">Управление</button></div>
    <div id="fcList"></div>
    <div id="fcProfile"><div class="fc-row"><strong id="fcHero"></strong><button id="fcQuote" aria-label="Слушать реплику">▷ Реплика</button></div>
      <div id="fcMove"></div><p id="fcDesc"></p>
      <div class="fc-row" id="fcCustom"><button id="fcPick">Загрузить лицо</button><button id="fcResetPic">Сбросить фото</button></div>
    </div>
    <div class="fc-actions"><button class="fc-primary" id="fcNext">Выбрать</button><button class="fc-soft" id="fcBack">Назад</button></div>
   </div>
   <div id="fcStand"><span id="fcIndex"></span><span id="fcStyle"></span></div>
 </div>
 <div id="fcLive" hidden>
   <div id="fcStats">${meter(0)}<div id="fcTime"><b>60</b><span>АРЕНА</span></div>${meter(1)}</div>
   <div id="fcBoard" hidden></div>
   <button id="fcPause" aria-label="Пауза"></button>
   <div id="fcPad"><div>${pad(0,4)}</div><div>${pad(4)}</div></div>
 </div>
 <div id="fcSpeech" hidden></div>
 <div id="fcSheet" hidden><div id="fcPanel"></div></div>
 <input id="fcImage" type="file" accept="image/*" hidden>
 `;
 document.body.appendChild(ui);
 const $=key=>ui.querySelector('#fc'+key);
 const panel=$('Panel');
 const set=(key,v)=>{const a=$(key);if(a.textContent!==String(v))a.textContent=v};
 let active=false,phase='closed',kind='arena',selection=0,rival=1,highlight=0,side=0;
 let roundLeft=60,roundIndex=0,bracket=[],previous=[],fighters=[],winner=-1;
 let held=new Map(),seq=0,acc=0,viewT=0,matchT=0,freeze=0,shake=0,cinema=0,boardTTL=0,voiceTTL=0;
 let lastState='',stateAge=0,clinch=null,portraitClosing=null;
 let scene,cam,glow,haze,marker,cast=[],thumbs=[],shots=[];
 let wins={},meterText='';
 try{wins=JSON.parse(localStorage.getItem('k13.arena.v1'))||{}}catch{}
 const fx=(name,x=0)=>{if(!muted())sound.effect(name,clamp(x*.31,-.85,.85))};
 const isNarrow=()=>innerWidth/innerHeight<.96;
 const inArena=()=>phase==='fight'||phase==='intro'||phase==='finish';
 const heroName=id=>roster[id].name;
 let speechClip=null;
 function silence(){
   if(speechClip){speechClip.pause();speechClip=null}
   if(speaking){try{window.speechSynthesis?.cancel()}catch{}speaking=false}
   voiceTTL=0;$('Speech').hidden=true
 }
 let speaking=false;
 function say(id,line,seconds=2.3){
   silence();const f=roster[id];voiceTTL=seconds;
   $('Speech').hidden=false;$('Speech').style.setProperty('--ac',f.tint);
   set('Speech',f.name+'  /  '+line);
   if(muted())return;
   if(id===0){
     const clip=line===roster[0].line?10:line===roster[0].skill+'!'?8:14;
     speechClip=new Audio('voice/'+clip+'.mp3?v=6');speechClip.volume=.72;
     speechClip.play().catch(()=>{});return
   }
   if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
   try{
    const voice=new SpeechSynthesisUtterance(line);
    const russian=window.speechSynthesis.getVoices().filter(v=>/^ru\b/i.test(v.lang)&&v.localService);
    if(!russian.length)return;
    const men=russian.filter(v=>/pavel|павел|dmit|alex|max|yur|milena_male|\bmale\b/i.test(v.name));
    const pool=men.length?men:russian;
    voice.lang='ru-RU';voice.voice=pool[id%pool.length];
    voice.pitch=f.pitch;voice.rate=.91+(id%4)*.058;voice.volume=.76;
    speaking=true;window.speechSynthesis.speak(voice)
   }catch{}
 }
 function sheet(html,handler){
   $('Sheet').hidden=false;panel.innerHTML=html;panel.scrollTop=0;
   panel.onclick=e=>{
     const action=e.target.closest('button[data-fc]');
     if(action&&!action.disabled){handler(action.dataset.fc);e.stopPropagation()}
   }
 }
 const btn=(key,text,primary=false)=>'<button data-fc="'+key+'" class="'+(primary?'fc-primary':'fc-soft')+'">'+text+'</button>';
 function clearSheet(){$('Sheet').hidden=true;panel.onclick=null;panel.replaceChildren()}
 function release(){held.clear();for(const b of ui.querySelectorAll('.fc-pressed'))b.classList.remove('fc-pressed')}
 function screen(name){release();phase=name;stateAge=0;clearSheet();$('Select').hidden=name!=='choose';$('Live').hidden=!inArena()}
 function how(){
   const before=phase;if(before==='choose')lastState=before;phase='help';silence();
   sheet(`<div class="fc-sub">Спортзал  /  13</div><h2>Правила боя</h2>
   <div class="fc-rules"><b>A D / ← →</b>Движение влево и вправо<b>W / ↑</b>Прыжок через удар<b>Пробел</b>Рывок по направлению шага
   <b>J</b>Удары рукой. Жми несколько раз для серии<b>K</b>Удар ногой. Бьёт дальше руки<b>L</b>Держи для блока. Удар в спину и бросок обходят блок
   <b>U</b>Бросок вплотную. Отступай при захвате для прогиба<b>I</b>Суперприём на полной нижней шкале<b>P / Esc</b>Пауза</div>
   <p>На телефоне используй экранные кнопки. Рывок без направления ведёт к сопернику. Бей в момент, когда он раскрывается. Шкала приёма растёт от ударов и удачных блоков.</p>
   <p>Бой длится минуту. Победи нокаутом или сохрани больше здоровья. При равном счёте победу решит следующий удар.</p>
   <div class="fc-actions">${btn('back','Понятно',true)}</div>`,()=>{clearSheet();phase=before;if(before==='paused')pausePanel()})
 }
 // Reusable low draw-call geometry. Each rigid limb is batched once.
 const batches=new Map();
 function joint(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 function add(parent,geo,col,x,y,z,rx=0,ry=0,rz=0){
   if(!batches.has(parent))batches.set(parent,{p:[],n:[],i:[],c:[]});
   const b=batches.get(parent),offset=b.p.length/3,ink=new T.Color(col);
   geo.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));
   geo.translate(x,y,z);const a=geo.attributes;
   b.p.push(...a.position.array);b.n.push(...a.normal.array);
   for(let j=0;j<a.position.count;j++)b.c.push(ink.r,ink.g,ink.b);
   if(geo.index)for(const id of geo.index.array)b.i.push(id+offset);
   else for(let j=0;j<a.position.count;j++)b.i.push(j+offset);
   geo.dispose()
 }
 function box(o,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){add(o,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz)}
 function ball(o,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){add(o,new T.SphereGeometry(1,16,12).scale(w,h,d),c,x,y,z,rx,ry,rz)}
 function taper(o,c,x,y,z,w1,w2,h,d=1,rx=0,rz=0){
   add(o,new T.CylinderGeometry(w1,w2,h,20).scale(1,1,d),c,x,y,z,rx,0,rz)
 }
 function flush(){
   const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:14,specular:0x151719});
   for(const [parent,b] of batches){
     const g=new T.BufferGeometry();g.setIndex(b.i);
     for(const [k,v] of [['position',b.p],['color',b.c],['normal',b.n]])g.setAttribute(k,new T.Float32BufferAttribute(v,3));
     parent.add(new T.Mesh(g,mat))
   }
   batches.clear()
 }
 function canvasTexture(w,h,paint){
   const el=K13Perf.texture(w,h,paint);
   const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;return tex
 }
 function plane(o,w,h,x,y,z,map,basic=false,alpha=false){
   const parms={map,transparent:alpha,depthWrite:!alpha};
   const m=basic?new T.MeshBasicMaterial(parms):new T.MeshLambertMaterial(parms);
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);o.add(mesh);mesh.position.set(x,y,z);return mesh
 }
 function makeGym(){
   scene=new T.Scene();scene.background=new T.Color(0x0a141b);scene.fog=new T.FogExp2(0x0d1822,.095);
   cam=new T.PerspectiveCamera(42,1,.035,56);
   const hall=joint(scene),pipe=0x323d40,rail=0x856445;
   const floor=canvasTexture(1536,768,(c,w,h)=>{
     c.fillStyle='#15364b';c.fillRect(0,0,w,h);
     c.translate(w/2,h/2);c.fillStyle='#1b4355';c.beginPath();c.arc(0,0,330,0,2*PI);c.fill();
     for(const [rad,stroke,col] of [[343,48,'#bb4027'],[363,4,'#e1ba91'],[309,3,'#e1ba91'],[77,7,'#cc512d'],[73,2,'#e1ba91']]){
       c.strokeStyle=col;c.lineWidth=stroke;c.beginPath();c.arc(0,0,rad,0,2*PI);c.stroke()
     }
     c.font='bold 80px Oswald';c.textAlign='center';c.fillStyle='#d5bc8a';c.fillText('13',0,30);
     for(const x of [-220,220]){c.fillStyle=x<0?'#99ccb9':'#cb7449';c.fillRect(x-4,-28,8,56)}
     for(let i=0;i<10000;i++){c.fillStyle=random()<.5?'#0000001c':'#ffffff09';c.fillRect(random()*w-w/2,random()*h-h/2,random()*5,1.3)}
     for(let x=-w/2;x<w/2;x+=96){c.fillStyle='#06131b52';c.fillRect(x,-h/2,1.5,h)}
     for(let y=-h/2;y<h/2;y+=96){c.fillStyle='#06131b52';c.fillRect(-w/2,y,w,1.5)}
   });
   const mat=plane(hall,16,8,0,0,0,floor);mat.rotation.x=-PI/2;
   box(hall,0x151c23,0,-.105,-1,22,.20,18);
   const wall=canvasTexture(1280,512,(c,w,h)=>{
     c.fillStyle='#6b7370';c.fillRect(0,0,w,h);c.fillStyle='#254349';c.fillRect(0,315,w,210);
     c.fillStyle='#1b3037';c.fillRect(0,308,w,8);
     for(let j=0;j<620;j++){
       c.fillStyle=j%3?'#1e2b3211':'#c3ba9730';const x=w*random(),y=h*random();
       c.fillRect(x,y,random()*11,random()*62)
     }
     c.fillStyle='#14191b';c.fillRect(0,h-11,w,12)
   });
   plane(hall,22,8,0,4,-5.7,wall);
   const win=canvasTexture(256,364,(c,w,h)=>{
     let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#527d95');g.addColorStop(1,'#0e2736');
     c.fillStyle=g;c.fillRect(0,0,w,h);
     for(let j=0;j<380;j++){c.fillStyle='#10172329';c.fillRect(random()*w,random()*h,random()*4,random()*22)}
     c.strokeStyle='#1a2c39';c.lineWidth=3;c.beginPath();c.moveTo(132,103);c.lineTo(99,158);c.lineTo(125,170);c.lineTo(53,260);c.moveTo(99,158);c.lineTo(56,148);c.stroke()
   });
   for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=s*(2.67+2.03*i);
      plane(hall,1.72,2.77,x,3.54,-5.59,win,true);
      for(const dx of [-.86,0,.86])box(hall,pipe,x+dx,3.54,-5.52,.066,2.79,.084);
      for(const h of [2.15,3.71,4.92])box(hall,pipe,x,h,-5.51,1.8,.064,.088);
      box(hall,0x474e49,x,2.08,-5.45,1.93,.082,.39);
      box(hall,pipe,x-1,2.76,-5.38,.118,5.5,.21);
      for(let j=0;j<3;j++){
       box(hall,0x332c28,x,.14+j*.27,-3.19-.53*j,2.02,.29+j*.54,.5);
       box(hall,rail,x,.296+j*.54,-3.19-.53*j,2.03,.026,.55)
      }
    }
    for(let j=0;j<5;j++)box(hall,pipe,s*6.86,2.3,-4+j*1.6,.24,4.6,.22);
    const banner=canvasTexture(180,420,(c,w,h)=>{
      c.fillStyle=s<0?'#24424d':'#6e201f';c.fillRect(0,0,w,h);
      c.fillStyle='#baa878';c.textAlign='center';c.font='bold 96px Oswald';c.fillText('13',w/2,212);
      c.font='bold 16px monospace';c.fillText('СЕКЦИЯ',w/2,88);c.fillRect(20,107,w-40,3);c.fillRect(20,260,w-40,3)
    });
    plane(hall,1.05,2.55,s*3.47,2.94,-4.95,banner)
   }
   box(hall,0x1b2428,0,1.56,-5.41,2.98,3.18,.27);
   for(let i=-1;i<=1;i++){
     for(const s of [-1,1])box(hall,rail,i*.95+s*.43,1.46,-5.19,.08,2.93,.098);
     for(let y=.21;y<=2.89;y+=.245)box(hall,rail,i*.95,y,-5.12,.84,.042,.062)
   }
   const crest=canvasTexture(512,198,(c,w,h)=>{
     c.fillStyle='#10191d';c.fillRect(0,0,w,h);
     c.lineWidth=4;c.strokeStyle='#5e716b';c.strokeRect(4,4,w-8,h-8);
     c.textAlign='center';c.fillStyle='#c2d0b8';c.font='bold 25px monospace';c.fillText('СПОРТИВНЫЙ ЗАЛ',w/2,40);
     c.fillStyle='#f9ac63';c.font='bold 97px Oswald';c.fillText('КОРПУС 13',w/2,155)
   });plane(hall,3.2,1.29,0,3.96,-5.3,crest,true);
   const bulb=canvasTexture(128,128,(c,w)=>{
     const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'white');g.addColorStop(.15,'#cdf4ff66');g.addColorStop(1,'#9ccfff00');c.fillStyle=g;c.fillRect(0,0,w,w)
   });
   for(const x of [-4.47,-1.59,1.59,4.47]){
    box(hall,pipe,x,4.38,-3.24,.15,1.39,.12);
    box(hall,pipe,x,3.68,-3.24,1.12,.19,.27);
    const tube=new T.Mesh(new T.PlaneGeometry(1.02,.069),new T.MeshBasicMaterial({color:0xd9fbff}));tube.position.set(x,3.64,-3.077);scene.add(tube);
    const cone=plane(hall,2.99,1.34,x,3.65,-3.13,bulb,true,true);cone.material.blending=T.AdditiveBlending;cone.material.opacity=.53
   }
   const pts=[];
   for(let j=0;j<590;j++)pts.push((random()-.5)*14,random()*5,random()*6-4);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
   haze=new T.Points(g,new T.PointsMaterial({color:0xffe6be,transparent:true,size:.013,opacity:.58,depthWrite:false}));scene.add(haze);
   flush();
   scene.add(new T.HemisphereLight(0xd0e7f2,0xa27d6b,1.35));
   for(const [x,y,z,tint,gain] of [[-2,4,4,0xffe3c2,1.53],[1,3,-4,0x79cfff,2.61]]){
     const l=new T.DirectionalLight(tint,gain);l.position.set(x,y,z);scene.add(l)
   }
   glow=new T.PointLight(0xff9a62,0,3,1.6);scene.add(glow);
   marker=canvasTexture(128,96,c=>{
     c.scale(1,.75);const g=c.createRadialGradient(64,64,0,64,64,63);g.addColorStop(0,'#000d');g.addColorStop(.4,'#0009');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(0,0,128,128)
   });
   for(let i=0;i<2;i++){
    const s=plane(scene,1.73,.79,0,.007,0,marker,true,true);s.rotation.x=-PI/2;shots.push(s)
   }
   makeParticles()
 }
 // Six original fighters. The same lengths are used by the leg and arm
 // solvers as by the joint hierarchy; no scale distortion in the strikes.
 function athlete(info){
   const {build,id}=info,main=new T.Color(info.tint).multiplyScalar(id===6?.82:.61);
   const bone=0xeee7d7,dark=0x181e26,grey=0x333944;
   const skin=[,,0xb27659,0xda9a72,0xac6c4a,0xac806a,0xcd8d68,0xb37559][id];
   const lip=new T.Color(skin).multiplyScalar(.42),hair=id===3?0x503626:id===5?0x17171e:0x1b1512;
   const shirt=id===3?0x353942:id===7?0x174238:id===5?0x282133:main;
   const root=joint(scene),hip=joint(root),chest=joint(hip),head=joint(chest,0,.771,.026);
   const sides=[],sc=build,bulk=sc*.222,casual=id===2||id===4||id===7;
   taper(hip,dark,0,-.045,0,.172*sc,.197*sc,.195,.698);
   taper(chest,shirt,0,.171,0,.164*sc,.176*sc,.344,.774);
   taper(chest,shirt,0,.414,0,bulk,.161*sc,.275,.712);
   ball(chest,shirt,0,.531,.017,bulk,.098,.14);
   ball(chest,shirt,0,.432,.055,bulk*.967,.116,.108);
   taper(chest,skin,0,.625,0,.076,.094,.2,1.08);
   if(id===6){
     for(const s of [-1,1])box(chest,0xcac1ab,s*.059,.409,.15,.043,.423,.023,0,0,-s*.20);
     taper(chest,dark,0,.078,0,.191,.19,.05,.79);box(chest,dark,.04,.027,.169,.049,.218,.019,0,0,.24)
   }else{
     taper(chest,main,0,.583,.005,.112,.127,.056,.95);
     taper(chest,dark,0,.053,0,.194*sc,.192*sc,.059,.762);
     for(const s of [-1,1])box(chest,main,s*.057,.472,.163,.025,.159,.010,0,0,-s*.47);
     box(chest,bone,.095,.493,.152,.058,.022,.019)
   }
   for(const s of [-1,1]){
     const arm=joint(chest,s*bulk,.534),elbow=joint(arm,0,-.319),hand=joint(elbow,0,-.268);
     const leg=joint(hip,.092*s),shin=joint(leg,0,-.449),foot=joint(shin,0,-.441);
     sides.push({s,arm,elbow,hand,leg,shin,foot});
     const radius=sc*.081,top=casual?skin:shirt;
     ball(arm,top,0,-.039,0,radius,.105,radius*1.12);
     taper(arm,top,0,-.177,0,radius*.98,radius*.75,.293);
     ball(arm,top,0,-.167,.012,radius,.132,radius);
     ball(elbow,top,0,0,0,radius*.775,radius*.773,radius*.775);
     taper(elbow,top,0,-.135,0,radius*.843,.039,.266);
     const cuff=id===6?dark:main;
     taper(elbow,cuff,0,-.215,0,.054,.055,.086);taper(elbow,bone,0,-.19,0,.056,.056,.009);
     const glove=id===2||id===7;
     ball(hand,glove?main:skin,0,-.046,0,glove?.085:.049,glove?.097:.069,glove?.094:.061);
     ball(hand,glove?main:skin,-s*.043,-.044,.034,glove?.046:.02,glove?.061:.049,glove?.061:.022,.74,0,0);
     if(!glove)for(let k=0;k<4;k++)ball(hand,skin,-s*.023,-.081,.031-k*.02,.032,.029,.012);
     const pants=id===6?0xd4cab5:dark;
     taper(leg,pants,0,-.183,0,.109*sc,.086*sc,.424,1.16);
     box(leg,main,.10*s*sc,-.186,0,.016,.385,.036,0,0,-.068*s);
     taper(leg,cuff,0,-.362,0,.09*sc,.09*sc,.03,1.18);
     taper(leg,casual?skin:pants,0,-.417,0,.082,.072,.089);
     ball(shin,casual?skin:pants,0,.008,0,.081,.082,.082);
     taper(shin,casual?skin:pants,0,-.215,0,.082,.047,.438,1.13);
     if(casual)taper(shin,dark,0,-.347,0,.072,.058,.209,1.11);
     taper(shin,cuff,0,-.334,0,.072,.073,.019,1.15);
     const shoe=id===3||id===4?main:grey;
     ball(foot,shoe,0,-.025,.058,.071,.061,.145);
     box(foot,dark,0,-.079,.062,.121,.023,.24);
     for(let j=0;j<3;j++)box(foot,bone,0,.027-.007*j,.087+.022*j,.088,.009,.009)
   }
   const visage=joint(head);const width=.098*(id===4?1.10:id===3?.96:1);
   ball(visage,skin,0,.009,0,width,.137,.109);
   ball(visage,skin,0,-.047,.013,width*.896,.091,.092);
   ball(visage,skin,0,-.091,.055,.052,.04,.043);
   for(const s of [-1,1]){
     ball(head,skin,s*width,-.008,0,.018,.032,.022);
     ball(visage,lip,s*.037,.011,.101,.026,.009,.005,0,s*.27,s*.081);
     ball(visage,bone,s*.037,.010,.105,.018,.006,.003,0,s*.27);
     ball(visage,0x211c18,s*.037,.010,.108,.006,.006,.003);
     ball(visage,hair,s*.039,.029,.102,.029,.006,.005,0,s*.25,s*.18);
   }
   ball(visage,skin,0,-.017,.104,.014,.031,.018);
   ball(visage,lip,0,-.057,.106,.029,.004,.004);
   ball(head,hair,0,.079,-.027,width*1.045,.084,.093);
   if(id===4||id===6||id===7){
     ball(visage,hair,0,-.101,.033,.077,.046,.071);
     for(const s of [-1,1])ball(visage,hair,s*.018,-.044,.104,.019,.005,.004,0,s*.21,-s*.2);
     for(const s of [-1,1])ball(visage,hair,.071*s,-.067,.039,.017,.056,.051,.23,-s*.33,-.21*s)
   }
   if(id===5){
     ball(head,0x1a1524,0,.026,-.036,.143,.178,.147);
     for(const s of [-1,1]){
       ball(head,0x271f2f,.103*s,-.026,.018,.041,.148,.115);
       ball(visage,0xc283ff,s*.037,.011,.111,.017,.004,.004)
     }
     ball(visage,0x14141b,0,-.065,.070,.087,.078,.06)
   }else if(id===3||id===6||id===4){
     taper(head,id===6?0x8e2013:main,0,.061,0,.111,.111,.026,1.12);
     for(let j=0;j<18;j++){
       const f=j/18*PI*2;ball(head,hair,.074*sin(f),.113+.014*cos(3*f),.072*cos(f),.032,.044,.032)
     }
   }else{
     ball(head,hair,.003,.121,-.007,.086,.036,.089)
   }
   const mapped=joint(head);mapped.visible=false;
   const geom=new T.SphereGeometry(1,38,33);geom.scale(width*1.027,.149,.115);
   const xyz=geom.attributes.position,uv=geom.attributes.uv;
   for(let i=0;i<xyz.count;i++){
      const y=xyz.getY(i),x=xyz.getX(i),z=xyz.getZ(i);
      if(z>0){
        const relief=.021*Math.exp(-((x/.013)**2)-((y+.015)/.026)**2)-.009*Math.exp(-(((abs(x)-.038)/.031)**2)-((y-.015)/.012)**2);
        xyz.setZ(i,z+relief)
      }
      uv.setXY(i,clamp(.5+x/(2*width)),clamp(.527+y/.287))
   }
   geom.computeVertexNormals();
   const face=new T.Mesh(geom,new T.MeshPhongMaterial({shininess:8,specular:0x101010}));
   mapped.add(face);flush();
   return {root,head,rig:{hip,chest,sides},portrait(tex){face.material.map=tex;face.material.needsUpdate=true;mapped.visible=!!tex;visage.visible=!tex}}
 }
 function modelFor(id){
   if(cast[id])return cast[id];
   const model=id===0?createLatifov(T):id===1?createStalker(T):athlete(roster[id]);
   if(id<2)scene.add(model.root);
   if(id===0)model.rig.shadow.visible=false;
   model.root.visible=false;cast[id]=model;
   return model
 }
 function hideModels(){for(const v of cast)if(v)v.root.visible=false;for(const m of shots)m.visible=false}
 function makeFighter(id,player,x){
   const model=modelFor(id),f=roster[id],scale=[1,.94,1,.985,.99,1.025,1.02,1.011][id];
   model.root.visible=true;model.root.scale.setScalar(scale);
   return {model,f,id,player,scale,x,dir:player?1:-1,z:0,lift:0,vy:0,run:0,step:0,speed:0,
    hp:100,energy:26,act:null,block:false,stun:0,rock:0,knock:0,superTime:0,aiDelay:.34,aiDefend:0,dashCD:0,
    voice:0,combo:0,window:0,queued:'',queueTTL:0,stable:0,defense:0,bump:0}
 }
 function choose(next,slot){
   silence();screen('choose');resetEffects();side=slot;highlight=next;hideModels();
   set('Kind',kind==='arena'?'Спортзал  /  Свободный бой':'Спортзал  /  Турнир');
   set('Whom',side?'Выбери соперника':'Выбери бойца');
   set('Next',side?'Начать бой':kind==='arena'?'К сопернику':'Турнирная сетка');
   set('Back',side?'К бойцам':'В меню');
   $('List').replaceChildren();
   roster.forEach((v,i)=>{
      const button=document.createElement('button');button.style.setProperty('--ac',v.tint);
      button.id='fcSelect'+i;button.disabled=!!side&&i===selection;
      button.innerHTML='<i>'+String(i+1).padStart(2,'0')+'</i><span>'+v.name+'</span>';
      button.onclick=()=>{fx('scuff');preview(i,true)};
      $('List').appendChild(button)
   });
   preview(next,false)
 }
 function preview(i,voice){
   silence();hideModels();highlight=i;const f=roster[i];
   fighters=[makeFighter(i,true,0)];
   for(let j=0;j<8;j++){
    const b=$('Select'+j);
    b.classList.toggle('picked',i===j);b.setAttribute('aria-pressed',String(i===j))
   }
   $('Select').style.setProperty('--ac',f.tint);
   set('Hero',f.name);set('Index','0'+(i+1));set('Style',f.style);
   set('Move',f.skill);set('Desc',f.about);
   $('Custom').hidden=i<2;$('ResetPic').hidden=!thumbs[i];
   if(voice)say(i,f.line,2.4)
 }
 function chooseDone(){
   if(side===0){selection=highlight;
     if(kind==='arena')return choose(rival===selection?(selection+1)%8:rival,1);
     return tournament()
   }
   rival=highlight;roundIndex=0;launch(selection,rival)
 }
 function leaveSelect(){if(side)choose(selection,0);else home()}
 function editPortrait(img,id){
   phase='portrait';silence();
   sheet(`<div class="fc-sub">Личный портрет  /  ${heroName(id)}</div><h2>Подстрой лицо</h2>
   <div id="fcPortrait"><canvas id="fcCrop" width="300" height="420"></canvas><i></i></div>
   <input type="range" min="1" max="4" value="1" step=".02" aria-label="Масштаб" id="fcZoom">
   <p id="fcPhotoHint">Сдвигай фото пальцем или мышью. Совмести глаза с метками. Фото хранится в этой вкладке.</p>
   <div class="fc-actions">${btn('use','Применить',true)}${btn('no','Отмена')}</div>`,key=>{
    if(key==='use'){
      const tex=new T.CanvasTexture(crop);tex.colorSpace=T.SRGBColorSpace;
      thumbs[id]?.dispose();thumbs[id]=tex;cast[id].portrait(tex)
    }
    portraitClosing=null;choose(id,side)
   });
   portraitClosing=()=>{portraitClosing=null;choose(id,side)};
   const crop=$('Crop'),g=crop.getContext('2d');let dx=0,dy=0,drag=null;
   function draw(){
     const s=Number($('Zoom').value)*max(300/img.width,420/img.height);
     const w=img.width*s,h=img.height*s;
     dx=clamp(dx,150-w*.5,w*.5-150);dy=clamp(dy,210-h*.5,h*.5-210);
     g.fillStyle='#372821';g.fillRect(0,0,300,420);g.drawImage(img,150+dx-w*.5,210+dy-h*.5,w,h)
   }
   $('Zoom').oninput=draw;
   crop.onpointerdown=e=>{drag=[e.clientX,e.clientY];crop.setPointerCapture(e.pointerId)};
   crop.onpointermove=e=>{if(!drag)return;
     const s=300/crop.clientWidth;dx+=s*(e.clientX-drag[0]);dy+=s*(e.clientY-drag[1]);drag=[e.clientX,e.clientY];draw()
   };
   crop.onpointerup=crop.onpointercancel=()=>drag=null;draw()
 }
 $('Pick').onclick=()=>$('Image').click();
 $('Image').onchange=()=>{
   const file=$('Image').files?.[0];if(!file)return;
   $('Image').value='';const id=highlight;const img=new Image(),url=URL.createObjectURL(file);
   const token=++seq;
   img.onload=()=>{URL.revokeObjectURL(url);if(token===seq&&active&&phase==='choose'&&id===highlight)editPortrait(img,id)};
   img.onerror=()=>{URL.revokeObjectURL(url);if(token===seq&&phase==='choose')set('Desc','Фото не открылось. Попробуй JPG или PNG.')};
   img.src=url
 };
 $('ResetPic').onclick=()=>{
   const i=highlight;if(!thumbs[i])return;thumbs[i].dispose();thumbs[i]=null;cast[i].portrait(null);preview(i,false)
 };
 $('Quote').onclick=()=>say(highlight,roster[highlight].line,3);
 $('Next').onclick=chooseDone;$('Back').onclick=leaveSelect;$('How').onclick=how;
 // Each attack has a wind-up, contact window and recovery. The input buffer
 // accepts the next strike in the last part of recovery. The AI uses the
 // same attacks, range checks, interruptions and damage rules as the player.
 const moves={
  jab:{secs:.39,hits:[.15],dmg:8,range:1.04,push:.09,title:'Джеб'},
  cross:{secs:.46,hits:[.21],dmg:10,range:1.101,push:.115,title:'Прямой'},
  hook:{secs:.61,hits:[.27],dmg:15,range:1.065,push:.34,title:'Хук'},
  kick:{secs:.76,hits:[.355],dmg:16,range:1.37,push:.41,title:'Маваси-гэри'},
  grab:{secs:.64,hits:[.239],dmg:23,range:.85,push:0,title:'Через бедро'},
  bridge:{secs:.67,hits:[.249],dmg:24,range:.812,push:0,title:'Прогиб'},
  dash:{secs:.245,hits:[],title:'Рывок'},
  spin:{secs:1.08,hits:[.575],dmg:34,range:1.60,push:.9,breaks:true,title:'Гнев горца'},
  surge:{secs:.75,hits:[.42],dmg:15,range:1.42,push:.57,breaks:true,title:'Сверхрост'},
  volley:{secs:1.24,hits:[.20,.435,.684,.96],dmg:9,range:1.235,push:.095,title:'Четыре счёта'},
  rush:{secs:.87,hits:[.465],dmg:28,range:1.49,push:.92,title:'Молния'},
  wrestle:{secs:.93,hits:[.414],dmg:37,range:1.04,push:0,title:'Кавказский мост'},
  arc:{secs:1.06,hits:[.57],dmg:26,range:3.85,push:1.02,title:'Эхо корпуса'},
  crane:{secs:.99,hits:[.53],dmg:32,range:1.61,push:.92,breaks:true,title:'Камнелом'},
  cyclone:{secs:1.39,hits:[.473,1.077],dmg:18,range:1.49,push:.32,title:'Двойной вихрь'}
 };
 const special=['spin','surge','volley','rush','wrestle','arc','crane','cyclone'];
 const pct=x=>Math.ceil(max(0,x));
 function board(text,color,ttl=.83){
   $('Board').hidden=false;set('Board',text);$('Board').style.color=color||'#efe9dc';boardTTL=ttl
 }
 function announce(text,ttl=.58){board(text,'#f8e9d8',ttl);$('Board').classList.add('fc-roar')}
 function banner(text,color,ttl){$('Board').classList.remove('fc-roar');board(text,color,ttl)}
 function stamina(f,delta){f.energy=clamp(f.energy+delta,0,100)}
 function ready(f){return !f.act&&f.stun<=0&&f.stable<=0&&!clinch}
 function command(f,key,d=0){
   if(!ready(f))return;
   const boosted=key==='super';
   if(boosted){
     if(f.energy<99.99){if(f.player)banner('Заряди шкалу приёма','#ffd38b',.64);return}
     key=special[f.id];f.energy=0
   }
   if((key==='jump'||key==='dash'||key==='throw')&&f.lift>.03)return;
   if(key==='jump'){
     f.vy=4.05;f.lift=.01;f.block=false;fx('scuff',f.x);return
   }
   if(key==='dash'){
     if(f.dashCD>0)return;
     f.dashCD=.93;fx('dash',f.x)
   }
   if(key==='throw')key=d===-f.dir?'bridge':'grab';
   if(key==='jab'){
    f.combo=f.window>0?(f.combo+1)%3:0;
    f.window=.80;key=['jab','cross','hook'][f.combo]
   }else f.window=0;
   const data=moves[key];if(!data)return;
   f.act={key,data,t:0,hit:0,dir:f.dir,sign:key==='dash'?(d||f.dir):f.dir,boosted,swish:false};
   f.block=false;
   if(boosted){
     if(key==='surge'){f.superTime=5.45;fx('grow',f.x)}
     else fx(key==='arc'?'shrink':'spin',f.x);
     banner(f.f.skill,f.f.tint,.82);sparks(f.x,1.03,f.f.tint,26,.6);
     if(voiceTTL<=0)say(f.id,f.f.skill+'!',1.5)
   }
 }
 function tie(f,b,a){
   const suplex=a.key!=='grab',dir=f.dir;
   const start=f.x,end=clamp(start-dir*1.52,-3.11,3.11);
   const from=b.x,to=clamp(end+dir*1.31,-3.1,3.1);
   clinch={f,b,t:0,secs:suplex?1.31:1.16,dir,start,end,from,to,suplex,damage:a.data.dmg*f.f.grip,title:a.data.title};
   f.act=b.act=null;
   for(const v of fighters){v.speed=v.bump=v.stun=v.vy=v.lift=0;v.block=false;v.queued=''}
   banner(a.data.title,f.f.tint,.95);fx('clinch',f.x)
 }
 function throwStep(dt){
   const c=clinch,{f,b}=c;
   const prev=c.t/c.secs;c.t+=dt;
   const k=c.t/c.secs,pick=up(k,.055,.35),move=up(k,.18,.78),catchPos=c.start+c.dir*.397;
   f.x=mix(c.start,c.to,up(k,.07,.63));
   b.x=mix(mix(c.from,catchPos,pick),c.end,move);
   f.z=-.194*pulse(k,0,.24,.98,.79);
   b.z=.185*pulse(k,0,.24,.93,.78);
   if(prev<.40&&k>=.40)fx('spin',b.x);
   if(prev<.76&&k>=.76){
     b.hp=max(0,b.hp-c.damage);
     stamina(f,19);stamina(b,23);
     shake=.92;cinema=1;fx('slam',b.x);sparks(b.x,.09,'#f4cb92',37,.53);freeze=.056
   }
   if(k>=1){
     b.stable=.76;f.stable=.138;f.z=b.z=0;f.dir=-c.dir;b.dir=c.dir;clinch=null
   }
 }
 function connect(f,b,a){
   const gap=(b.x-f.x)*a.dir,o=a.data,reach=o.range*(f.superTime>0?1.17:1);
   if(gap>reach||gap<-.12||b.stable>.14)return;
   if(['bridge','grab','wrestle'].includes(a.key)){
     if(b.lift<.18&&f.lift<.075)return tie(f,b,a);
     return
   }
   if(b.lift-f.lift>.62&&a.key!=='arc'&&a.key!=='crane')return;
   const blocked=b.block&&b.dir===-a.dir&&b.defense<2.8&&!o.breaks&&b.lift<=0;
   const hurt=o.dmg*f.f.power*(f.superTime>0?1.15:1)*(blocked?.13:1);
   b.hp=max(0,b.hp-hurt);
   b.bump=a.dir*o.push*(blocked?1.4:5.63);
   if(!blocked){
     b.stun=a.key==='volley'?.28:a.key==='cyclone'?.26:o.push>.3?.32:.21;
     b.rock=1;b.block=false;
     if(!b.act?.boosted||b.hp<=0)b.act=null;
     if(f.player&&!a.boosted&&f.window>0&&f.combo>0)banner((f.combo+1)+' × '+o.title,f.f.tint,.57)
   }else{
     b.defense+=1.05;banner('Блок',b.f.tint,.42)
   }
   stamina(f,blocked?6:14);
   stamina(b,blocked?12:10);
   freeze=blocked?.032:o.push>.35?.065:.04;shake=blocked?.18:o.push>.35?.58:.31;
   fx(blocked?'guard':a.boosted?'impact':'body',b.x);
   sparks(b.x-.25*a.dir,1.24+b.lift,blocked?'#79cdea':a.boosted?f.f.tint:'#ffb36a',a.boosted?25:10,.34);
   if(a.key==='arc')sparks((f.x+b.x)*.5,1.11,f.f.tint,19,.52);
   if(o.push>.65&&!blocked&&a.key!=='surge'){b.vy=1.97;b.lift=.013;cinema=.78}
 }
 function stepAction(f,b,dt){
   const a=f.act;
   if(!a)return;
   a.t+=dt;const k=a.t/a.data.secs;
   const d=abs(f.x-b.x);
   let speed=0;
   if(a.key==='dash')speed=4.74;
   else if(a.key==='rush')speed=k<.51&&d>.79?6.75:0;
   else if(a.key==='wrestle')speed=k<.44&&d>.56?4.7:0;
   else if(a.key==='cyclone')speed=k<.82&&d>.83?1.03:0;
   else if(a.key==='volley')speed=k<.73&&d>.74?1.31:0;
   else if(k<.415&&d>.745)speed=a.boosted?1.38:.79;
   f.x+=speed*dt*a.sign;
   if(!a.swish&&a.data.hits.length&&a.t>=a.data.hits[0]-.135){a.swish=true;fx('dash',f.x)}
   while(a.hit<a.data.hits.length&&a.t>=a.data.hits[a.hit]){
     a.hit++;connect(f,b,a);
     if(clinch)return
   }
   if(k>=1)f.act=null
 }
 function controlAI(f,b,dt){
   f.aiDelay-=dt;f.aiDefend-=dt;
   const gap=abs(f.x-b.x),threat=b.act&&b.act.data.hits.length&&gap<1.6&&!b.act.boosted;
   const level=kind==='arena'?.46:.26+roundIndex*.245;
   if(ready(f)&&f.aiDelay<=0){
     f.aiDelay=.218+random()*(.61-.36*level);
     if(threat&&random()<.22+level*.46&&!['grab','bridge'].includes(b.act.key))f.aiDefend=.24+random()*.38;
     else if(f.energy>=99.99&&gap<([3,4,5].includes(f.id)?2.72:1.45))command(f,'super');
     else if(gap<.83&&(random()<(f.id===4?.66:.29)||b.block))command(f,'throw',random()<.54?0:-f.dir);
     else if(gap<1.33){
       const kickOdds=[.4,.28,.07,.29,.12,.32,.61,.7][f.id];
       command(f,gap>1.085||random()<kickOdds?'kick':'jab');
       if(f.id===2)f.aiDelay*=.68
     }
     else if(gap>2.44&&random()<.31)command(f,'dash')
   }
   f.block=ready(f)&&f.aiDefend>0&&f.lift<=0;
   return gap>.973?f.dir:gap<.74&&f.aiDelay>.36?-f.dir:0
 }
 const heldKey=action=>{for(const t of held.values())if(t===action)return true;return false};
 const arrow=()=>Number(heldKey('right'))-Number(heldKey('left'));
 function simulate(dt){
   if(freeze>0){freeze=max(0,freeze-dt);return}
   if(clinch){
     throwStep(dt);
     if(!clinch&&fighters.some(f=>f.hp<=0))finish();
     return
   }
   roundLeft=max(0,roundLeft-dt);
   if(roundLeft===0&&abs(fighters[0].hp-fighters[1].hp)>.01)return finish();
   const [human,cpu]=fighters;
   for(const f of fighters){
     const b=f===human?cpu:human;
     for(const key of ['stun','stable','window','queueTTL','dashCD','superTime','voice'])f[key]=max(0,f[key]-dt);
     if(f.stable>0||f.stun>0)f.block=false;
     f.rock=max(0,f.rock-3.5*dt);f.defense=max(0,f.defense-dt*.72);
     f.lift+=f.vy*dt;f.vy-=10.1*dt;
     if(f.lift<=0){f.lift=0;f.vy=0}
     if(!f.act&&f.lift<.22)f.dir=f.x<b.x?1:-1;
     const d=f.player?arrow():controlAI(f,b,dt);
     if(f.player){
       if(f.queued&&f.queueTTL>0&&ready(f)){command(f,f.queued,d);f.queued=''}
       f.block=ready(f)&&f.lift===0&&heldKey('block')
     }
     const speed=ready(f)?d*(f.block?.57:f.player?2.54:1.83)*f.f.speed:0;
     f.speed=mix(f.speed,speed,dt*17);
     f.x+=(f.speed+f.bump)*dt;f.bump*=.87;
     f.run=mix(f.run,clamp(abs(f.speed)/1.8),dt*16);f.step+=f.speed*dt*6.4*f.dir;
     stamina(f,dt*1.27)
   }
   for(const f of fighters){
     stepAction(f,f===human?cpu:human,dt);
     if(clinch)return;
     if(human.hp<=0||cpu.hp<=0)return finish();
   }
   if(max(human.lift,cpu.lift)<.48){
     const delta=cpu.x-human.x,amount=.53-abs(delta);
     if(amount>0){const push=(delta<0?-1:1)*amount*.5;human.x-=push;cpu.x+=push}
   }
   for(const f of fighters)f.x=clamp(f.x,-3.35,3.35)
 }
 function vitals(){
   const n=pct(roundLeft);const label=n?String(n).padStart(2,'0'):'ДО';
   if(label!==meterText){$('Time').querySelector('b').textContent=label;meterText=label}
   for(let i=0;i<2;i++){
    const f=fighters[i];set('Life'+i,pct(f.hp));$('HP'+i).style.transform='scaleX('+f.hp/100+')';
    $('EN'+i).style.transform='scaleX('+f.energy/100+')';
    const ready=f.energy>=99.99;
    set('Skill'+i,ready?f.f.skill+'  •  готово':f.superTime>0?'Сверхрост  '+pct(f.superTime)+' с':f.f.skill);
    if(!i)ui.querySelector('.fc-super').classList.toggle('fc-ready',ready)
   }
 }
 function makeParticles(){
    const pos=new T.BufferAttribute(new Float32Array(180*3),3),cols=new T.BufferAttribute(new Float32Array(180*3),3);
    const geo=new T.BufferGeometry();geo.setAttribute('position',pos);geo.setAttribute('color',cols);
    const plume=new T.Points(geo,new T.PointsMaterial({vertexColors:true,size:.027,transparent:true,opacity:.94,depthWrite:false,blending:T.AdditiveBlending}));
    plume.frustumCulled=false;scene.add(plume);
    particles={pos,cols,geo,plume,list:[]};plume.visible=false
 }
 let particles=null;
 function resetEffects(){if(!particles)return;particles.list=[];particles.plume.visible=false;glow.intensity=shake=freeze=cinema=0}
 function sparks(x,y,col,num,life){
   if(flash()){
    glow.color.set(col);glow.position.set(x,y,.49);glow.intensity=.93
   }
   const ink=new T.Color(col);
   for(let i=0;i<num;i++)particles.list.push({x,y,z:.23,vx:(random()-.5)*5,vy:1+3*(random()-.5),vz:random()-.5,ink,t:0,life:life*(.56+.56*random())})
 }
 function animateFX(dt){
   glow.intensity*=Math.exp(-dt*13);shake*=Math.exp(-dt*10);cinema*=Math.exp(-dt*3);
   const {pos,cols,geo,plume,list}=particles;
   let n=0;
   for(const p of list){
     p.t+=dt;if(p.t>=p.life||n>=180)continue;
     const k=1-p.t/p.life;
     pos.setXYZ(n,p.x+p.vx*p.t,max(.01,p.y+p.vy*p.t-3*p.t*p.t),p.z+p.vz*p.t);
     cols.setXYZ(n,p.ink.r*k,p.ink.g*k,p.ink.b*k);
     list[n++]=p
   }
   list.length=n;plume.visible=n>0;geo.setDrawRange(0,n);pos.needsUpdate=cols.needsUpdate=true
 }
 // Two-bone solver in pelvis space. The knee/elbow pole determines the
 // plane of motion; the foot orientation is solved independently.
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion(),axis=V(),el=V(),down=new T.Vector3(0,-1,0),end=V(),pole=V(),goal=V(),upper=Q(),lower=Q(),inv=Q(),orient=new T.Euler();
 function chain(parent,first,second,tip,target,guide,hand,pitch,yaw,roll){
    const l1=-second.position.y,l2=-tip.position.y;
    el.copy(first.position).applyQuaternion(parent.quaternion);
    if(hand)el.add(parent.parent.position);else el.add(parent.position);
    axis.subVectors(target,el);
    const dist=clamp(axis.length(),abs(l1-l2)+.0001,l1+l2-.0001);axis.normalize();
    const along=(l1*l1-l2*l2+dist*dist)/(2*dist);
    guide.addScaledVector(axis,-guide.dot(axis)).normalize();
    el.copy(axis).multiplyScalar(along).addScaledVector(guide,sqrt(max(0,l1*l1-along*along)));
    end.copy(axis).multiplyScalar(dist).sub(el).normalize();
    upper.setFromUnitVectors(down,el.normalize());lower.setFromUnitVectors(down,end);
    first.quaternion.copy(parent.quaternion).invert().multiply(upper);
    second.quaternion.copy(upper).invert().multiply(lower);
    inv.setFromEuler(orient.set(pitch,yaw,roll,'YXZ'));
    if(!hand)inv.premultiply(lower.invert());
    tip.quaternion.copy(inv)
 }
 function motion(f,idx,select){
   const {model,id}=f,{hip,chest,sides}=model.rig;
   const near=-f.dir,H=id===1?2.10004:1.9;
   const growth=pulse(5.45-f.superTime,0,.47,5.45,5.13);
   const ratio=f.scale*(1+.194*growth);model.root.scale.setScalar(ratio);
   const height=ratio*H;
   const act=f.act,key=act?.key||'',k=act?act.t/act.data.secs:0;
   
   const inGrab=clinch&&(clinch.f===f||clinch.b===f),caught=clinch&&clinch.b===f;
   const arc=inGrab?clinch.t/clinch.secs:0;
   const previousFall=f.stable>.14?up(f.stable,.14,.7):0;
   const loser=winner>=0&&idx!==winner&&phase==='finish';
   const victory=phase==='finish'&&idx===winner&&winner>=0;
   const floor=loser?max(previousFall,up(stateAge,.08,.56)):previousFall;
   const heroRise=victory?up(stateAge,.27,.68):0;
   const low=key==='grab'||key==='bridge'||key==='wrestle';
   const bridge=inGrab?clinch.suplex:key==='bridge'||key==='wrestle';
   const grab=inGrab&&!caught?pulse(arc,0,.18,.99,.69):low?pulse(k,0,.33,.92,.54):0;
   const reach=key==='rush'||key==='dash'?pulse(k,0,.22,.93,.6):0;
   const hit=clamp(f.rock),stride=f.run*(act||inGrab||select?0:1)*(1-floor);
   const shift=sin(f.step),breath=sin(viewT*3.1+idx),spring=sin(viewT*8+idx)*.5;
   let dir=f.dir*PI*.5,y=f.lift,z=f.z,roll=0,spin=0;
   let jab=0,cross=0,hook=0,kick=0,wind=0,jump=0,brace=f.block?1:0;
   const a=t=>pulse(k,t-.22,t,t+.37,t+.055);
   switch(key){
    case 'jab':jab=a(.385);break;
    case 'cross':cross=a(.454);break;
    case 'hook':hook=a(.45);break;
    case 'volley':{
      const punches=act.data.hits.map(t=>pulse(act.t,t-.13,t,t+.155,t+.025));jab=max(punches[0],punches[2]);cross=max(punches[1],punches[3]);break
    }
    case 'kick':kick=pulse(k,.267,.469,.793,.57);wind=pulse(k,.02,.28,.97,.74);break;
    case 'spin':
    case 'cyclone':{
      const sub=key==='spin'?k:k<.557?k/.557:(k-.557)/.443;
      const target=key==='spin'?.53:key==='cyclone'&&k<.557?.61:.494;
      spin=2*PI*near*up(sub,.017,target+.026);
      kick=pulse(sub,target-.171,target,.88,target+.064);
      wind=pulse(sub,.05,.29,.97,.73);
      jump=.183*pulse(sub,.11,.44,.88,.48);break
    }
    case 'crane':kick=pulse(k,.38,.53,.78,.62);wind=pulse(k,.04,.32,.88,.65);jump=.39*sin(PI*k)**2;break;
    case 'rush':cross=a(.53);break;
    case 'arc':jab=cross=pulse(k,.205,.52,.936,.637);break;
    case 'surge':hook=a(.56);break
   }
   if(select){dir=.39+.27*sin(viewT*.74);brace=id===2?.32:0}
   const thrower=inGrab&&!caught;
   if(thrower)dir=clinch.dir*(PI/2-PI*up(arc,bridge?.41:.028,bridge?.93:.38));
   if(caught){
     const u=clamp((arc-.155)/.605);
     const lift=.254+1.6*sin(PI*clamp(u*.92+.08));
     const start=.84;
     y+=mix(start,lift,up(u,0,.23))-.88;
     if(arc>.76)y+=.07*pulse(arc,.76,.818,.882);
     dir=clinch.dir*(-PI/2+PI*up(arc,.11,.6));
     // The back arch rotates the captured body as a single rigid rig.
     roll=bridge?-PI*.5*up(u,.15,.96):PI*1.5*up(u,.07,1);
   }else if(floor>0){
     roll=-PI*.5*floor;y-=.641*floor
   }
   const power=max(jab,cross,hook);
   let h=(id===1?.423:.466)-.019*stride*abs(shift)-.043*brace-.051*reach-.09*grab+.008*breath+.011*spring;
   const fold=thrower?pulse(arc,.228,.61,.971,.737):0;
   if(caught||floor)h=mix(h,.455,caught?1:floor);
   let tilt=.078+power*.22+.23*reach-.312*kick-.48*hit+.40*grab;
   if(thrower)tilt=mix(tilt,bridge?-.98:1.16,fold);
   let turn=near*(.11+.53*cross-.759*jab-.92*hook+.4*kick-.13*brace);
   let bank=near*(.025*breath+.14*kick+.18*hit+.18*grab);
   if(select){tilt=.027;turn=-.099;h+=.003}
   tilt*=1-floor;turn*=1-floor;bank*=1-floor;
   if(caught){tilt=.15*sin(arc*6);turn=0;bank=.028}
   // Counter-rotate the root on contact so the striking ankle points at
   // the target while the planted leg pivots through the full turn.
   if(spin)dir+=spin;
   const bodyY=h*height;model.root.rotation.set(roll,dir,0,'YXZ');
   // Correct the root for arbitrary yaw, including a mid-throw facing swap.
   model.root.position.set(f.x-sin(dir)*sin(roll)*bodyY,y+jump+(1-cos(roll))*bodyY,z-cos(dir)*sin(roll)*bodyY);
   hip.position.set(0,h*H,0);hip.rotation.set(0,0,0);
   chest.rotation.set(tilt,turn,bank,'XYZ');
   model.head.rotation.set(-tilt*.81+.022*breath+.097*brace-.21*hit,-turn*.83+.042*breath,-bank*.63,'YXZ');
   if(id===1)model.head.position.set(0,.914,.056);
   for(const limb of sides){
     const {s,shin,foot,arm,elbow,hand}=limb,leg=limb.leg||limb.thigh;
     const lead=s===near;
     if(limb.closedDigits){limb.closedDigits.visible=!inGrab;limb.openDigits.visible=!!inGrab}
     const step=shift*(lead?1:-1),sole=id===1?.053:.048;
     let x=s*.091,ankle=sole+.091*stride*max(0,cos(f.step)*(lead?1:-1));
     let footZ=mix(lead?.129:-.143,.197*step,stride);
     let toe=0,knee=s*.19;
     if(lead){x=mix(x,s*.093,wind);ankle=mix(ankle,.31+.296*kick,wind);footZ=mix(footZ,.103+.389*kick,wind);
       toe=-1.38*kick;knee+=s*.72*wind
     }else{
       footZ=mix(footZ,-.051,wind);
       ankle+=.11*clamp(f.lift)
     }
     if(thrower)footZ=mix(footZ,lead?.14:-.24,fold);
     if(caught){ankle+=.115*max(0,sin(arc*PI));footZ=lead?.19:-.068}
     if(floor){footZ=mix(footZ,lead?.07:-.043,floor);ankle=mix(ankle,.028,floor)}
     chain(hip,leg,shin,foot,goal.set(x,ankle,footZ).multiplyScalar(H),pole.set(knee,0,1),false,toe,s*.206,0);
     const strike=lead?max(jab,hook):cross;
     const sway=lead?.063:-.053;
     let X=s*.103,Y=h+.325+.018*sin(viewT*3.7+s),Z=.209+sway*.5;
     const dest=(x,y,z,t)=>{X=mix(X,x,t);Y=mix(Y,y,t);Z=mix(Z,z,t)};
     dest(s*.05,h+.364+(lead?.049:-.039),.19,brace);
     dest(s*.105,h+.189,.125,wind);
     dest(s*.074,h+.206,.12,lead?cross:jab);
     dest(s*.007,h+.317+.053*hook,.433-.048*hook,strike);
     dest(s*.14,h+.216,.104,hit);
     dest(s*.131,h+.125,.316,grab);
     if(select)dest(s*.14,h+.016,.04,id===2?.05:.9);
     if(caught)dest(s*.248,h+.163,.039,.96);
     dest(s*.269,h-.103,.047,floor);
     if(lead)dest(s*.117,1.065,.024,heroRise);
     chain(chest,arm,elbow,hand,goal.set(X,Y,Z).multiplyScalar(H),pole.set(s*(.29+hook*1.5),-1,.04),true,-.07,-s*.2,0)
   }
   const shadow=shots[idx];
   shadow.visible=true;shadow.position.set(f.x,.009,z);shadow.material.opacity=clamp(1.09-y*.45,.09,1);
   shadow.scale.x=1+.64*floor
 }
 function camera(dt){
   const aspect=innerWidth/max(1,innerHeight),portrait=isNarrow();
   cam.aspect=aspect;
   const showroom=phase==='choose'||phase==='portrait'||phase==='help'&&lastState==='choose';
   const center=showroom?0:fighters.length>1?(fighters[0].x+fighters[1].x)*.5:0;
   const span=fighters.length>1?abs(fighters[0].x-fighters[1].x):1.24;
   const wide=aspect>1.16;
   const half=showroom?wide?1.21:max(2.40,.74/aspect):max((portrait?1.77:1.55)+.18*(clinch?1:0),(.89+.57*span)/aspect);
   const distance=showroom?3.14:4.59+.47*span;
   const aimY=showroom?.96:1.05;
   const angle=showroom?.1:.082*sin(matchT*.68);
   cam.position.set(center+distance*sin(angle),showroom?1.26:1.24+.17*cameraFloat(),distance*cos(angle));
   cam.fov=360/PI*Math.atan((half-.11*cinema)/distance);
   if(showroom)cam.setViewOffset(innerWidth,innerHeight,wide?innerWidth*.239:0,wide?0:innerHeight*.248,innerWidth,innerHeight);
   else cam.clearViewOffset();
   cam.lookAt(center,aimY,0);
   if(flash()&&!showroom&&inArena()){cam.rotation.z+=shake*.021*sin(viewT*82);cam.position.y+=shake*.046*cos(viewT*117)}
 }
 function cameraFloat(){return sin(matchT*.76)}
 function tournament(){
   roundIndex=0;const opponents=roster.map(v=>v.id).filter(i=>i!==selection);
   for(let i=opponents.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[opponents[i],opponents[j]]=[opponents[j],opponents[i]]}
   previous=[];bracket=[selection,...opponents];
   showBracket()
 }
 function advance(){
   const games=[],next=[];
   for(let i=0;i<bracket.length;i+=2){
    const l=bracket[i],r=bracket[i+1];
    const champion=i===0?fighters[winner].id:random()<.5?l:r;
    games.push([l,r,champion]);next.push(champion)
   }
   previous.push(games);bracket=next;roundIndex++;
 }
 const stages=['Четвертьфинал','Полуфинал','Финал'];
 function ladder(){
   let h='<div class="fc-bracket">';
   for(let i=0;i<3;i++){
    const pairCount=4>>i;h+='<div><div class="fc-caption">'+stages[i]+'</div>';
    for(let j=0;j<pairCount;j++){
      const pair=previous[i]?.[j]||(i===roundIndex?[bracket[j*2],bracket[j*2+1]]:[]);
      h+='<div class="fc-pair'+(j===0&&i===roundIndex?' now':'')+'">';
      for(let k=0;k<2;k++){
        const player=pair[k];
        const state=(player===selection?' me':'')+(pair.length===3&&player!==pair[2]?' lost':'');
        h+='<div class="'+state+'">'+(player===undefined?'—':heroName(player))+(pair.length===3&&player===pair[2]?' ✓':'')+'</div>'
      }
      h+='</div>'
    }
    h+='</div>'
   }
   return h+'</div>'
 }
 function showBracket(){
   silence();screen('bracket');
   sheet('<div class="fc-sub">Битва легенд  /  Турнир</div><h2>'+stages[roundIndex]+'</h2>'+ladder()+
    '<p>Твой соперник — '+heroName(bracket[1])+'. Победитель проходит дальше.</p>'+
    '<div class="fc-actions">'+btn('play','Начать бой',true)+btn('back','К бойцам')+'</div>',key=>key==='play'?launch(bracket[0],bracket[1]):choose(selection,0))
 }
 function launch(a,b){
   silence();screen('intro');hideModels();resetEffects();sound.start();sound.pause(false);
   rival=b;winner=-1;matchT=acc=0;meterText='';roundLeft=60;
   fighters=[makeFighter(a,true,-1.15),makeFighter(b,false,1.15)];clinch=null;
   for(let i=0;i<2;i++)set('Name'+i,fighters[i].f.name);
   $('Time').querySelector('span').textContent=kind==='arena'?'АРЕНА':stages[roundIndex];
   $('Pause').disabled=false;
   announce('На ковёр',.94);fx('assist');vitals();say(a,roster[a].line,2.4)
 }
 function finish(){
   if(phase!=='fight')return;
   const [a,b]=fighters;
   winner=a.hp>=b.hp?0:1;
   if(roundLeft===0&&min(a.hp,b.hp)>0)announce('Время',1.22);else announce('Нокаут',1.22);
   screen('finish');$('Pause').disabled=true;
   fx(winner===0?'win':'impact');for(const f of fighters){f.act=null;f.lift=f.vy=0;f.block=false}
   if(kind==='tournament')advance()
 }
 function result(){
   screen('summary');silence();
   const won=winner===0,more=won&&kind==='tournament'&&roundIndex<3;
   const champion=won&&kind==='tournament'&&!more;
   const title=champion?'Чемпион турнира':won?'Победа':'Поражение';
   const [a,b]=fighters;
   if(won){
     wins[selection]=(wins[selection]||0)+1;
     if(champion)wins.cups=(wins.cups||0)+1;
     try{localStorage.setItem('k13.arena.v1',JSON.stringify(wins))}catch{}
   }
   let details=(won?a.f.name:b.f.name)+' выигрывает '+(min(a.hp,b.hp)<=0?'нокаутом':'по очкам')+'.';
   if(fighters[winner].id===0&&fighters[1-winner].id===1){
     say(0,'Вот теперь мы с ним квиты.',2.6);
     details+=' Латифов говорит «Вот теперь мы с ним квиты».'
   }
   if(more)details+=' Следующий соперник — '+heroName(bracket[1])+'.';
   if(kind==='tournament'&&!more&&!won)details+=' Ты выбыл из турнира.';
   sheet('<div class="fc-sub">'+(kind==='tournament'?stages[roundIndex-1]:'Битва легенд  /  Арена')+'</div><h2>'+title+'</h2>'+
    '<div class="fc-final"><span>'+a.f.name+'</span><b>'+pct(a.hp)+' — '+pct(b.hp)+'</b><span>'+b.f.name+'</span></div><p>'+details+'</p>'+
    (kind==='tournament'?ladder():'')+
    '<div class="fc-caption">Победы бойца · '+(wins[selection]||0)+' &nbsp; / &nbsp; Кубки · '+(wins.cups||0)+'</div>'+
    '<div class="fc-actions">'+btn('play',more?'Следующий бой':kind==='arena'?'Реванш':'Новый турнир',true)+btn('select','К бойцам')+btn('home','В меню')+'</div>',k=>{
      if(k==='home')home();
      else if(k==='select')choose(selection,0);
      else if(more)launch(bracket[0],bracket[1]);
      else if(kind==='arena')launch(selection,rival);
      else tournament()
    })
 }
 function pausePanel(){
   phase='paused';
   sheet('<div class="fc-sub">Битва легенд  /  Пауза</div><h2>Бой остановлен</h2><p>'+
     heroName(selection)+' против '+heroName(rival)+'</p><div class="fc-actions">'+btn('resume','Продолжить',true)+btn('how','Управление')+btn('back','К бойцам')+btn('home','В меню')+'</div>',k=>{
     if(k==='resume')resume();
     else if(k==='how')how();
     else if(k==='back'){sound.pause(false);choose(selection,0)}
     else home()
   })
 }
 function pause(){
   if(!active||!['intro','fight'].includes(phase))return;
   lastState=phase;release();silence();pausePanel();sound.pause(true)
 }
 function resume(){
   phase=lastState;clearSheet();sound.pause(false);release();acc=0
 }
 function escape(){
   if(phase==='choose')leaveSelect();
   else if(phase==='paused')resume();
   else if(phase==='portrait')portraitClosing?.();
   else if(phase==='bracket'||phase==='summary')choose(selection,0);
   else if(phase==='help')panel.querySelector('[data-fc="back"]').click();
   else pause()
 }
 function press(token,action){
   if(phase!=='fight'||held.has(token))return;
   held.set(token,action);ui.querySelector('.fc-'+action)?.classList.add('fc-pressed');
   if(['left','right','block'].includes(action))return;
   const f=fighters[0];
   if(ready(f))command(f,action,arrow());
   else if(!clinch){f.queued=action;f.queueTTL=.27}
 }
 function releaseToken(token){
   const action=held.get(token);if(!action)return;
   held.delete(token);if(!heldKey(action))ui.querySelector('.fc-'+action)?.classList.remove('fc-pressed')
 }
 $('Pause').onclick=pause;
 for(const b of ui.querySelectorAll('button[data-cmd]')){
   b.onpointerdown=e=>{
    e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,b.dataset.cmd);
   };
   b.onpointercancel=b.onpointerup=b.onlostpointercapture=e=>releaseToken(e.pointerId);
   b.oncontextmenu=e=>e.preventDefault()
 }
 window.addEventListener('keydown',e=>{
    if(!active||e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.code;
    if(k==='Escape'||k==='KeyP'&&(inArena()||phase==='paused')){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)escape();return
    }
    if(phase==='choose'&&/^(Digit|Numpad)[1-8]$/.test(k)){
      const n=Number(k.at(-1))-1;e.preventDefault();if(!e.repeat&&(!side||n!==selection))preview(n,true);return
    }
    if(bindMap[k]&&inArena()){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)press(k,bindMap[k]);return
    }
    if(k==='Enter'&&(phase==='choose'||phase==='bracket'||phase==='summary')&&!e.repeat){
      if(document.activeElement?.tagName==='BUTTON'&&document.activeElement?.closest('#fightClub'))return;
      e.preventDefault();if(phase==='choose')chooseDone();else panel.querySelector('.fc-primary')?.click()
    }
 },true);
 window.addEventListener('keyup',e=>{if(active)releaseToken(e.code)},true);
 document.addEventListener('visibilitychange',()=>{if(active&&document.hidden)pause()});
 function frame(dt){
   if(!active)return;
   dt=clamp(dt,0,.12);
   if(phase!=='paused'&&phase!=='help'){
     viewT+=dt;stateAge+=dt;
     if(voiceTTL>0&&(voiceTTL-=dt)<=0)$('Speech').hidden=true;
     if(boardTTL>0&&(boardTTL-=dt)<=0)$('Board').hidden=true;
     if(phase==='intro'){
       if(stateAge>1.45){screen('fight');announce('Бой!',.48);fx('guard')}
       else if(stateAge>.91)announce('Готов?',.54)
     }else if(phase==='fight'){
       acc+=dt;matchT+=dt;
       while(acc>=1/60&&phase==='fight'){simulate(1/60);acc-=1/60}
       vitals()
     }else if(phase==='finish'&&stateAge>1.50)result();
     animateFX(dt)
   }
   const showroom=phase==='choose'||phase==='portrait'||phase==='help'&&lastState==='choose';
   for(let i=0;i<fighters.length;i++)motion(fighters[i],i,showroom);
   haze.position.y=.1*sin(viewT);camera(dt);
   renderer.setRenderTarget(null);renderer.render(scene,cam)
 }
 function open(name){
   kind=name==='tournament'?'tournament':'arena';
   if(!scene)makeGym();
   active=true;ui.hidden=false;winner=-1;clinch=null;
   sound.start();sound.pause(false);choose(selection,0)
 }
 function close(){
   if(!active)return;
   seq++;silence();release();active=false;phase='closed';portraitClosing=null;
   ui.hidden=true;clearSheet();hideModels();fighters=[];clinch=null;resetEffects()
 }
 return {open,frame,pause,close,get idle(){
   return phase==='paused'||phase==='help'?600:phase==='choose'||phase==='portrait'?100:0
 }}
}
