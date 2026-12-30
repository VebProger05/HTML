/* Брат, отойди · педагогическая практика. Shares the campus renderer and
   the two photo-mapped, articulated rigs. The scene owns no global input
   handlers once the chapter is closed. */
(function(){
'use strict';
let active=null;
const {sin,cos,PI,atan2,abs,min,max,hypot,sqrt,random}=Math;
const sat=(u,a=0,b=1)=>max(a,min(b,u)),smooth=t=>(t=sat(t),t*t*(3-2*t)),lerp=(a,b,t)=>a+(b-a)*t;
const ramp=(t,a,b)=>smooth((t-a)/(b-a)),peak=(t,a,b,c,d=b)=>ramp(t,a,b)*(1-ramp(t,d,c));
const distance=(f,g)=>hypot(f.x-g.x,f.z-g.z),face=(f,g)=>atan2(g.x-f.x,g.z-f.z);
const story=[
 ['Приёмная','За час до закрытия','Я пришёл за справкой. В приёмной остался один первокурсник. Смотритель запер дверь и спрятал его студенческий. Пришлось задержаться.','Сбей защиту Смотрителя. Когда он пошатнётся, закончи бой вертушкой.'],
 ['Зал борьбы','За 20 минут до закрытия','Старые кубки ещё на месте. Я семь лет тренировался в этом зале. Здесь нас учили поднимать того, кто упал. Теперь этот урок пригодится.','Смотритель охотится на студента. Держись рядом, чтобы успеть его поднять.'],
 ['Архив','Без пяти полночь','В старой ведомости напротив моей фамилии стоит отметка «пропал». Завтра в списке будет ещё одна запись. Если я это допущу.','В бою Смотритель ставит блок. Бросок и проход в ноги пробивают защиту.']
];
const perks=[
 ['Опора','Восстановление сил быстрее на 40%.',-1],['Захват','Дополнительные 12 очков урона за бросок и проход.',0],
 ['Тайминг','Окно контратаки растёт до 0,48 с.',-1],['Ураган','Вертушка сбивает блок и бьёт сильнее.',2],
 ['Плечо','Увеличенная дальность спасения. Второй подъём.',-1],['Характер','Усиление доступно с начала боя и длится дольше.',4]
];
const lines=['Брат, я тебя на пять минут оставил. Что опять случилось?','Ты пока беги, я ему объясню, как надо себя вести.','Я вообще-то за справкой пришёл.','Сейчас мы ему проведём открытый урок физкультуры.','Брат, ты мне скажи, ты специально его каждый раз находишь?','А куда мы так торопимся? Пара ещё не закончилась.','Латифова своего позови, я с ним ещё не договорил.','Я тебя по запаху энергетика найду.','Ты думал, я забыл про твою задолженность?','Вылезай из шкафа. Я сам здесь когда-то учился.'];
const actions=[
 ['jab','J','Удар'],['spin','K','Вертушка'],['block','L','Блок'],['throw','U','Бедро'],['tackle','I','Проход'],['sweep','O','Подсечка'],['power','Q','Брат, отойди'],
 ['help','J','Помочь'],['follow','1','За мной'],['halt','2','Стой'],['door','3','К двери'],['wave','E','Привет'],['flex','R','Сальто']
];
const params={
 jab:[.46,.18,12,10,1.15],cross:[.64,.30,14,15,1.32],spin:[1.04,.581,29,25,1.61],
 sweep:[.84,.395,17,13,1.44],throw:[1.24,.36,31,29,1.18],tackle:[1.13,.37,26,23,1.35],smash:[1.12,.66,26,22,1.5]
};
const labels={jab:'Прямой',cross:'Встречный удар',spin:'Вертушка',sweep:'Подсечка',throw:'Через бедро',tackle:'Проход в ноги',smash:'Тяжёлый удар'};
const commands={follow:'За мной',halt:'Стой',door:'Охраняй дверь'};
const binds={KeyJ:'jab',KeyK:'spin',KeyL:'block',Space:'block',KeyU:'throw',KeyI:'tackle',KeyO:'sweep',KeyQ:'power',KeyE:'wave',KeyR:'flex',Digit1:'follow',Digit2:'halt',Digit3:'door',KeyV:'swap',KeyP:'pause',Escape:'pause'};
function open({T,renderer,exit,sound,muted=()=>false,speak,award,skin,owned,silence}){
 if(active)return;
 const dispose=new AbortController(),listen=(el,n,fn)=>el.addEventListener(n,fn,{signal:dispose.signal});
 const ui=document.createElement('section');ui.id='h13';
 const btn=(id,label,style='')=>'<button type="button" class="'+style+'" data-h="'+id+'">'+label+'</button>';
 function gauge(id,name){
  return '<div class="h13g"><div><strong>'+name+'</strong><span id="h13'+id+'HP"></span></div><b><i id="h13'+id+'L"></i></b><b><i id="h13'+id+'S"></i></b></div>'
 }
 ui.innerHTML='<div id="h13play" hidden><div id="h13stats">'+gauge('you','ЛАТИФОВ')+'<div>'+btn('pause','<span aria-label="Пауза"></span>','h13pause')+'</div>'+gauge('foe','СМОТРИТЕЛЬ')+'</div>'+
 '<div id="h13go"><span id="h13phase"></span><span id="h13buddy"></span></div><div id="h13tip"></div><div id="h13say"></div>'+
 '<div id="h13walk"><i></i></div><div id="h13keys">'+actions.map(([key,k,s])=>btn(key,'<kbd>'+k+'</kbd>'+s)).join('')+'</div>'+
 '<div id="h13persp">'+btn('swap','')+'</div><div id="h13next" hidden>'+btn('next','Дальше →','h13hot')+'</div></div>'+
 '<div id="h13cover"><div id="h13sheet"></div></div>';
 document.body.appendChild(ui);
 const $=n=>ui.querySelector('#h13'+n),keyEl=id=>ui.querySelector('[data-h="'+id+'"]');
 const txt=(el,n)=>{if(el.textContent!==String(n))el.textContent=n};
 const fx=(id,pos=0)=>{if(!muted())sound?.effect(id,pos)},earn=k=>award?.(k,1);
 let profile={points:2,skills:[],outfit:skin==='blue'?1:skin==='red'?2:0,wins:0,record:0,cleared:[]};
 try{const x=JSON.parse(localStorage.getItem('k13.hero.1'));if(x&&Array.isArray(x.skills)&&Array.isArray(x.cleared)&&Number.isInteger(x.points)&&[0,1,2].includes(x.outfit))Object.assign(profile,x)}catch{}
 const outfitIds=['black','blue','red'];
 if(outfitIds.includes(skin))profile.outfit=outfitIds.indexOf(skin);
 if(!owned&&skin){try{owned=JSON.parse(localStorage.getItem('k13.campus13'))?.owned}catch{}}
 const unlocked=i=>!i||!Array.isArray(owned)||owned.includes(outfitIds[i])||skin===outfitIds[i];
 const own=i=>profile.skills.includes(i);
 function save(){try{localStorage.setItem('k13.hero.1',JSON.stringify(profile))}catch{}}
 const previous=renderer.getRenderTarget?.()||null,oldScissor=renderer.getScissorTest?.()||false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.045,48);
 scene.background=new T.Color(0x162529);scene.fog=new T.FogExp2(0x16323a,.040);
 const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion();
 const cube=new T.BoxGeometry(1,1,1),basic=new Map(),paint=new Map();
 function material(c,lit){
   const bank=lit?basic:paint;
   if(!bank.has(c))bank.set(c,lit?new T.MeshBasicMaterial({color:c}):new T.MeshLambertMaterial({color:c}));
   return bank.get(c)
 }
 function box(o,c,x,y,z,w,h,d,lit=false){
   const m=new T.Mesh(cube,c?.isMaterial?c:material(c,lit));m.position.set(x,y,z);m.scale.set(w,h,d);o.add(m);return m
 }
 function group(x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);scene.add(g);return g}
 function canvas(w,h,draw){
   const a=K13Perf.texture(w,h,draw);
   const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=K13Perf.mobile?1:4;return tex
 }
 function surface(x,y,z,w,h,map,ry=0,rx=0,lit=false){
   const M=lit?T.MeshBasicMaterial:T.MeshLambertMaterial,m=new T.Mesh(new T.PlaneGeometry(w,h),new M({map}));m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');scene.add(m);return m
 }
 function scratch(g,w,h,n){
   if(K13Perf.mobile)n=Math.ceil(n*.3);
   for(let i=0;i<n;i++){g.fillStyle=random()<.5?'#120f0a29':'#c3d6c61d';g.fillRect(random()*w,random()*h,random()*2+1,random()*2+1)}
 }
 const parquet=canvas(1024,1536,(g,w,h)=>{
   g.fillStyle='#25272a';g.fillRect(0,0,w,h);
   for(let j=0;j<w;j+=24)for(let y=-Math.floor(random()*224);y<h;y+=224){
     let l=22+random()*11;g.fillStyle='hsl(32,18%,'+l+'%)';g.fillRect(j,y,23,223);
     for(let k=0;k<36;k++){g.fillStyle=k%2?'#15120c0d':'#fff9d60d';g.fillRect(j+random()*23,y+random()*192,.7,random()*70)}
   }
   g.strokeStyle='#c9bea3';g.lineWidth=7;g.strokeRect(135,300,754,895);
   g.beginPath();g.arc(512,726,221,0,PI*2);g.stroke();
   g.strokeStyle='#b84826';g.lineWidth=3;g.strokeRect(151,316,722,863);g.beginPath();g.arc(512,726,210,0,PI*2);g.stroke();
   const v=g.createRadialGradient(512,726,120,512,726,818);v.addColorStop(0,'#00000000');v.addColorStop(1,'#0e2424b0');g.fillStyle=v;g.fillRect(0,0,w,h);scratch(g,w,h,52000)
 });
 surface(0,0,1.5,12,18,parquet,0,-PI/2);box(scene,0x394546,0,4.98,1.6,12,.1,18);
 const wall=canvas(768,320,(g,w,h)=>{
   g.fillStyle='#9f9e8d';g.fillRect(0,0,w,h*.64);g.fillStyle='#29605d';g.fillRect(0,h*.64,w,h);
   for(let i=0;i<136;i++){g.fillStyle='rgba(20,25,18,'+random()*.18+')';g.fillRect(random()*w,0,random()*12+2,random()*h*.9)}
   g.fillStyle='#232b2e';g.fillRect(0,h*.634,w,3);g.fillRect(0,h*.963,w,12);scratch(g,w,h,23000)
 });
 const planeWall=(x,z,w,ry=0)=>surface(x,2.5,z,w,5,wall,ry);
 planeWall(0,10.48,12,PI);
 for(let s of [-1,1]){
   planeWall(s*6,1.5,18,-s*PI/2);planeWall(s*3.78,-6,4.45);
   box(scene,0x354342,s*1.6,1.55,-6,.2,3.2,.36);box(scene,0xb88541,s*1.46,1.4,-5.80,.045,2.8,.05,true)
 }
 box(scene,0x687372,0,3.91,-6,3.24,2.21,.26);box(scene,0x3c3932,0,2.92,-5.9,3.4,.2,.4);
 box(scene,0x333b40,0,-.08,-10,5,.15,9);box(scene,0x304544,0,2,-14,5,4,.3);
 for(let s of [-1,1])box(scene,0x434844,2*s,2,-10,.2,4.2,8);
 for(let z of [-10.2,-4,0,4.5,8]){
   box(scene,0x333c3b,0,4.76,z,11.98,.32,.18);
   for(let x of [-2.7,2.7]){
     box(scene,0x191f20,x,4.5,z,2.1,.24,.34);box(scene,z===4.5?0xffd079:0xe9ffff,x,4.36,z,2,.07,.29,true)
   }
 }
 const glass=canvas(180,300,(g,w,h)=>{
   const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#142d42');a.addColorStop(1,'#88c3c6');g.fillStyle=a;g.fillRect(0,0,w,h);
   for(let i=0;i<100;i++){g.fillStyle='#afcacc22';g.fillRect(random()*w,random()*h,1,random()*67)}
   for(let i=0;i<25;i++){let x=i*8,t=random()*70+185;g.fillStyle='#13344199';g.fillRect(x,t,10,130);if(i%3===0){g.fillStyle='#ebc58c77';g.fillRect(x+2,t+4,3,7)}}
 });
 for(let z of [-4,-.6,2.8,6.2]){
   surface(-5.91,2.76,z,2.63,3.03,glass,PI/2,0,true);
   for(let j of [-1,0,1])box(scene,0x2d3e40,-5.84,2.76,z+j*1.32,.16,3.13,.105);
   for(let j of [1.22,3.22,4.28])box(scene,0x2d3e40,-5.84,j,z,.16,.12,2.75);
   for(let i=0;i<9;i++)box(scene,0x303536,-5.77,.57,z+i*.212-.9,.24,.86,.132);
   box(scene,0x4f3932,5.63,1.28,z,.72,2.6,2.96);
   for(let i=0;i<6;i++)box(scene,0x262727,5.22,.21+i*.425,z,.81,.062,3.02);
   for(let i=0;i<31;i++)box(scene,[0x393e3d,0x93724d,0x484832,0x78442f,0x798074][i%5],5.17,.423+(i%5)*.425,z-1.29+(i%8)*.349,.55,.31+random()*.065,.29);
 }
 function lettering(line,title,ink='#fbebca'){
  return canvas(768,200,(g,w,h)=>{
    g.fillStyle='#143738';g.fillRect(0,0,w,h);g.strokeStyle='#c7b98b';g.lineWidth=4;g.strokeRect(7,7,w-14,h-14);
    g.fillStyle='#9ed6c8';g.textAlign='center';g.font='600 35px monospace';g.fillText(line,384,60,705);
    g.fillStyle=ink;g.font='bold 80px Oswald,Arial';g.fillText(title,384,153,717);scratch(g,w,h,4000)
  })
 }
 const signs=story.map(([title],i)=>surface(0,3.57,-5.79,4.6,1.19,lettering('КОРПУС 13    /    0'+(i+1),title.toUpperCase()),0,0,true));
 surface(0,1.94,-13.75,3.7,1,lettering('ЗАПАСНАЯ ЛЕСТНИЦА','ВЫХОД  ↑'),0,0,true);
 surface(0,2.27,10.38,4,1.12,lettering('ВЫДАЧА СПРАВОК','ОБЕД ДО 15.00'),PI);
 for(let s of [-1,1]){
   box(scene,0x443832,s*3.74,2.17,-5.8,3.28,1.74,.22);box(scene,0x243b36,s*3.74,2.17,-5.67,3.12,1.58,.05);
   const chalk=canvas(512,256,(g,w,h)=>{
     g.fillStyle='#243b36';g.fillRect(0,0,w,h);g.fillStyle='#d2d3b9';g.font='italic 22px serif';
     (s===1?['Техника безопасности','1.  Беречь инвентарь','2.  Снять пиджак','3.  Не трогать Латифова']:['Кафедра борьбы','Пн   Ср   Пт     19.00','Петли двери  —  6 шт.','Заявка на ремонт № 13']).forEach((a,i)=>g.fillText(a,46,54+i*46));
     scratch(g,w,h,9000)
   });surface(s*3.74,2.17,-5.63,3.1,1.55,chalk);
 }
 const hemi=new T.HemisphereLight(0xe4f8ff,0x967456,1.66);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffedcf,1.28);sun.position.set(-5,7,5);scene.add(sun);
 const rim=new T.DirectionalLight(0x80e8ff,1.36);rim.position.set(-6,2,-5);scene.add(rim);
 const glow=new T.PointLight(0xff8a31,0,5),rear=new T.PointLight(0xff7332,7,7);
 rear.position.set(0,2,-6.7);scene.add(glow,rear);
 // Batch every static box of identical material in one instanced draw.
 const batches=new Map();
 for(const a of [...scene.children])if(a.geometry===cube){
   a.updateMatrix();if(!batches.has(a.material))batches.set(a.material,[]);batches.get(a.material).push(a.matrix);scene.remove(a)
 }
 for(const [m,all] of batches){const slab=new T.InstancedMesh(cube,m,all.length);all.forEach((v,i)=>slab.setMatrixAt(i,v));scene.add(slab)}
 const props=[],shards=[];
 function furniture(type,x,z){
   const mesh=group(x,0,z),door=type==='door',board=type==='board',desk=type==='desk';
   const w=door||board?2.96:desk?1.54:.55,d=door||board?.18:desk?.73:.51,h=desk?.8:.47;
   props.push({type,x,z,w,d,mesh,door,board,broken:false});
   if(door){
     for(let s of [-1,1]){
        box(mesh,0x694331,.75*s,1.4,0,1.48,2.8,.12);
        for(let y of [.72,2.08])box(mesh,0x89553a,.75*s,y,.08,1.17,1.07,.08);
        box(mesh,0xe6b55f,.15*s,1.26,.19,.075,.32,.085)
     }
   }else if(board){
     for(let i=0;i<3;i++){const m=box(mesh,0xb37a40,0,.62+i*.72,.23,3.41,.20,.09);m.rotation.z=(i-1)*.23}
   }else{
     box(mesh,desk?0x9e6d44:0x705238,0,h,0,w,.09,d);
     for(let s of [-1,1])for(let t of [-1,1])box(mesh,0x313533,s*(w/2-.06),h/2,t*(d/2-.06),.068,h,.068);
     if(!desk)box(mesh,0x806044,0,.733,-.22,w,.59,.085);
     else for(let j=0;j<4;j++)box(mesh,j%2?0xa9d2b6:0xede7d7,.23+j*.025,h+j*.045+.06,.03,.45,.04,.32).rotation.y=j*.16
   }
 }
 furniture('door',0,-5.97);furniture('board',0,-5.87);
 for(let s of [-1,1]){furniture('desk',s*3.45,-3.24);furniture('chair',s*2.7,-2.52);furniture('desk',s*3.24,3.23);furniture('chair',s*2.91,2.38)}
 for(let i=0;i<52;i++){const m=box(scene,0x704126,0,0,0,.1,.1,.1);m.visible=false;shards.push({m,ttl:0})}
 function breakProp(o,vx,vz){
   if(o.broken)return;
   o.mesh.visible=false;o.broken=true;fx('smash');earn('heroBreak');
   const n=o.door?25:o.board?14:10;
   for(let i=0;i<n;i++){
     let a=shards.find(k=>!k.m.visible);if(!a)return;
     a.m.visible=true;a.m.position.set(o.x+(random()-.5)*o.w,.36+random()*(o.door?2.2:.67),o.z+(random()-.5)*o.d);
     a.m.scale.set(.12+random()*.44,.03+random()*.065,.053+random()*.1);
     a.m.material=material([0xb88153,0x6a442c,0x9a6b45,0x453731,0xb99769][i%5]);
     Object.assign(a,{ttl:4+random()*2,vx:vx+random()*5-2.5,vz:vz+random()*4-2,vy:1+random()*4,omega:random()*11-5.5})
   }
 }
 const mat=group();box(mat,0x293d54,0,.009,0,6,.01,7.36);
 const mark=new T.Mesh(new T.RingGeometry(2.46,2.52,90),material(0xd59f49));mark.rotation.x=-PI/2;mark.position.y=.019;mat.add(mark);
 const stacks=group();
 for(let side of [-1,1])for(let i=0;i<5;i++){
   let x=side*4.52,z=-4+i*1.95;
   for(let j=0;j<3+(i%2);j++){
     box(stacks,0xaa8753,x,.26+j*.53,z,.75,.50,1.34);box(stacks,0x806742,x,.47+j*.53,z,.79,.087,1.38);
     box(stacks,0xd4c5a5,x-side*.38,.24+j*.53,z,.019,.19,.61)
   }
 }
 K13Perf.batch(T,stacks);
 for(const prop of props)K13Perf.batch(T,prop.mesh);
 const hModel=createLatifov(T),vModel=createStalker(T),pModel=nightRunner(T,scene,0);
 scene.add(hModel.root,vModel.root);
 // Separate clothing vertices from the portrait. Preserve the shirt, tie,
 // hands and shoes. Sleeves end at the elbow once the coat comes off.
 const layers=[];
 const uniform=(node,part)=>{
   const m=node.children.find(a=>a.isMesh);if(!m)return;
   const {position,color}=m.geometry.attributes,base=color.array.slice();
   const indices=[];
   for(let i=0;i<color.count;i++){
     const [r,g,b]=[color.getX(i),color.getY(i),color.getZ(i)];
     if(b>r*1.1&&b>g*1.1&&b<.119){
       indices.push({i,y:position.getY(i),l:sat(b/.031,.2,1.46)})
     }
   }
   layers.push({color,base,indices,part})
 };
 const rig=hModel.rig;
 uniform(rig.hip,2);uniform(rig.chest,0);
 const rolls=[],stripes=[];
 for(const a of rig.sides){
   uniform(a.arm,0);uniform(a.elbow,1);uniform(a.leg,2);uniform(a.shin,2);
   const roll=new T.Mesh(new T.CylinderGeometry(.076,.073,.083,18),material(0xe4ded6));a.elbow.add(roll);roll.position.y=-.065;rolls.push(roll);
   stripes.push(box(a.arm,0xe4dbc7,.083*a.s,-.142,0,.015,.282,.045));
   stripes.push(box(a.leg,0xe4dbc7,.09*a.s,-.22,0,.015,.387,.044));
 }
 const coat=group();for(let i=0;i<5;i++)box(coat,i===2?0x353544:0x181920,0,.042*i,.007*i,.49,.055,.33).rotation.y=-.07+i*.04;
 const jacketColors=[0x33303c,0x234986,0x9c302a],trousers=[0x1d1d24,0x1e3268,0x5c2020];
 let rolled=false;
 function costume(strip=false){
   rolled=strip;for(const m of rolls)m.visible=strip;
   for(const m of stripes)m.visible=profile.outfit!==0&&!strip;
   for(const {color,base,indices,part} of layers){
     color.array.set(base);
     if(profile.outfit||strip){
       const kit=new T.Color(part===2?trousers[profile.outfit]:strip?0xece9df:jacketColors[profile.outfit]);
       const skin=new T.Color(0xbf876d);
       for(const {i,y,l} of indices){
         const raw=strip&&part===1&&y<-.09,c=raw?skin:kit,k=strip&&part!==2?.76+l*.19:l;
         color.setXYZ(i,c.r*k,c.g*k,c.b*k)
       }
     }
     color.needsUpdate=true
   }
   coat.visible=strip
 }
 const shadowTex=canvas(128,128,g=>{const fill=g.createRadialGradient(64,64,0,64,64,64);fill.addColorStop(0,'#000000af');fill.addColorStop(1,'#00000000');g.fillStyle=fill;g.fillRect(0,0,128,128)});
 const shadows=[0,1,2].map(()=>{
   const a=new T.Mesh(new T.PlaneGeometry(1.7,1.44),new T.MeshBasicMaterial({transparent:true,opacity:.85,map:shadowTex,depthWrite:false}));a.rotation.x=-PI/2;scene.add(a);return a
 });
 const halo=new T.Mesh(new T.RingGeometry(.53,.565,64),material(0xffc15d,true));halo.rotation.x=-PI/2;scene.add(halo);
 const keys=new Set(),holds=new Map();let stick={x:0,z:0,p:-1},drag=null;
 let h,v,p,index=0,fps=false,t=0,real=0,mode='intro',aura=0,charge=0,ready=true,command='follow',lag=0,brace=0,shake=0,sprint=0,slow=0;
 let grapple=null,sos=0,saves=0,boost=0,flash=0,fin=null,quote=0,msg=0,sinceHelp=0,brawl=false,last=performance.now(),raf,stopped=false,freeYaw=PI,pitch=0,manual=0;
 let studentElapsed=0,switchLag=0,handshake=0,flip=0,holdCoat=0,passedTime=0,revived=0,damageTaken=0,parry=0,parryWindow=0,combo=0,comboclock=0;
 const heroAim=V(),camAim=V(),camPos=V(),camGoal=V();
 let camReset=true,stableAim=PI,frameAge=0,acted=false;
 function human(x,z,ang,hp,model){return {x,z,angle:ang,hp,max:hp,st:100,vel:0,model,stun:0,floor:0,rock:0,move:null,block:false,brain:0,guard:0,lunge:0,vx:0,vz:0,canAct:0}}
 function reset(i){
   index=i;t=0;charge=own(5)?100:42;ready=true;aura=flash=lag=shake=slow=brace=sprint=boost=sos=parry=parryWindow=studentElapsed=sinceHelp=0;
   saves=own(4)?2:1;
   quote=msg=handshake=flip=holdCoat=switchLag=combo=comboclock=revived=damageTaken=0;command='follow';freeYaw=stableAim=PI;pitch=manual=0;
   fin=null;grapple=null;brawl=false;camReset=true;acted=false;
   h=human(-.27,1.68,PI,124,hModel);v=human(.08,-2.36,0,[93,125,159][i],vModel);
   p=human(1.13,3.58,PI,50,pModel);pModel.root.rotation.x=0;v.brain=2.3;v.engage=0;v.turn=0;
   for(let j=0;j<signs.length;j++)signs[j].visible=i===j;
   mat.visible=i===1;stacks.visible=i===2;
   for(const o of props){o.broken=false;o.mesh.visible=true}
   for(const a of shards)a.m.visible=false;
   costume(false);$('next').hidden=true;$('tip').hidden=$('say').hidden=true;
   $('keys').className='';mat.position.y=0;
   hemi.color.set([0xdaeffa,0xffe6c1,0xc0e7f2][i]);rim.color.set([0x7abddd,0xef643d,0x64ded1][i])
 }
 function toast(s,n=2){$('tip').textContent=s;msg=n;$('tip').hidden=false}
 function say(i){
   quote=3.28;$('say').hidden=false;$('say').textContent=(i<5?'Латифов   /   ':'Смотритель   /   ')+lines[i];
   if(!muted()){speak?.(i);const duplicate=document.getElementById('speech13');if(duplicate)duplicate.hidden=true}
 }
 function clearKeys(){
   hover.reset();
   keys.clear();holds.clear();stick={x:0,z:0,p:-1};drag=null;$('walk').firstElementChild.style.transform='';for(const el of ui.querySelectorAll('.h13pressed'))el.classList.remove('h13pressed')
 }
 function sheet(stage,title,desc,options,meta='КОРПУС 13   /   ЛИЧНОЕ ДЕЛО'){
   silence?.();clearKeys();mode=stage;camReset=true;$('play').hidden=true;$('cover').hidden=false;ui.dataset.state=stage;
   $('sheet').innerHTML='<div class="h13kicker">'+meta+'</div><h2>'+title+'</h2>'+desc+'<div class="h13menu">'+options+'</div>';$('sheet').scrollTop=0
 }
 const lookNames=['Костюм','Синяя форма','Бордовая'];
 function intro(){
   reset(0);fps=false;passedTime=0;sound?.pause(true);
   const clothes='<div class="h13fashion">'+lookNames.map((s,i)=>btn('kit'+i,s+(unlocked(i)?'':' · '+(i===1?35:70)),profile.outfit===i?'h13chosen':unlocked(i)?'':'h13locked')).join('')+'</div>';
   sheet('intro','Брат, <em>отойди</em>','<p>Как Латифов пришёл в университет за справкой и остался спасать первокурсника. Три схватки. Два взгляда на одну ночь.</p>'+clothes,
     btn('hero','Играть за Латифова  →','h13hot')+btn('student','Глазами студента  →','h13light')+
     btn('skills','Навыки  ·  '+profile.points+' очк.')+btn('guide','Приёмы')+btn('quit','Выйти'),'ПРЕДЫСТОРИЯ   /   01 — 03')
 }
 let previousSheet='',backTo='intro';
 function skills(){
   if(mode!=='skills')backTo=mode;
   const rows=perks.map(([name,desc,req],id)=>{
     const present=own(id),locked=req>=0&&!own(req);
     return btn('skill'+id,'<strong>'+(present?'✓ ':locked?'↳ ':'+ ')+name+'</strong><span>'+desc+(locked?' Сначала «'+perks[req][0]+'».':'')+'</span>',present?'h13owned':locked?'h13locked':'')
   }).join('');
   sheet('skills','Навыки · '+profile.points,'<p>Цена каждого навыка — 1 очко. За первую победу в каждом зале получаешь ещё 2. Прогресс хранится на этом устройстве.</p><div class="h13tree">'+rows+'</div>',
   btn('back','Назад','h13hot')+btn('reset','Перераспределить'),'ЛАТИФОВ   /   ТРЕНИРОВКА')
 }
 function guide(){
   previousSheet=mode;
   sheet('guide','Приёмы','<p><b>WASD или джойстик</b> — движение. Для обзора веди мышью или проведи пальцем по свободной части экрана. Удары сами доводят до цели с небольшой дистанции.</p><p><b>J</b> — прямой. <b>K</b> — вертушка. <b>L или пробел</b> — держи блок. Нажми блок перед самым попаданием для контрудара. <b>U / I / O</b> — через бедро, проход в ноги, подсечка. Тонкая полоска под здоровьем — силы.</p><p><b>Q</b> — усиление при 100%. <b>E</b> — рукопожатие рядом со студентом, иначе приветствие. <b>R</b> — сальто. <b>V</b> меняет роль. <b>P</b> — пауза.</p><p><b>Студент</b> даёт команды клавишами 1–3. Клавиша J отвлекает Смотрителя вспышкой. Нажми Q, чтобы взять пиджак Латифова. Если упал, подведи героя поближе для спасения.</p><p>Когда Смотритель потеряет силы, добей его вертушкой. В роли студента позови героя кнопкой помощи.</p>',btn('back','Понятно','h13hot'),'ШКОЛА ЛАТИФОВА   /   КЛАВИШИ И КНОПКИ')
 }
 function briefing(){
   const [where,when,why,hint]=story[index];
   sheet('brief',where,'<p>'+why+'</p><p class="h13hint">'+hint+'</p><p>'+(fps?'Ты студент. Помогай вспышкой и командуй Латифовым.':'Иди вперёд и нажимай на приёмы. Латифов сам нацелится на врага.')+'</p>',
    btn('start','Начать бой  →','h13hot')+btn('skills','Навыки · '+profile.points)+btn('guide','Приёмы')+btn('intro','К выбору'),'0'+(index+1)+'   /   '+when.toUpperCase())
 }
 function play(retry=false){
   const paused=mode==='paused';if(retry||!paused)reset(index);mode='play';ui.dataset.state='play';
   $('play').hidden=false;$('cover').hidden=true;camReset=true;updateKeys();last=performance.now();
   sound?.start();sound?.pause(false);
   if(!paused||retry){fx('start');say([2,1,3][index]);toast(fps?'Отвлеки Смотрителя вспышкой!':'Вперёд! Подойди и ударь.',2.6)}
 }
 function pause(){
   if(mode!=='play')return;silence?.();
   sound?.pause(true);sheet('paused','Пауза','<p>Зал '+(index+1)+' из 3  ·  '+story[index][0]+'</p>',
    btn('resume','Продолжить','h13hot')+btn('guide','Приёмы')+btn('retry','Сначала в этом зале')+btn('quit','В меню игры'),'ЛИЧНОЕ ДЕЛО   /   ЛАТИФОВ')
 }
 function back(){
   const to=mode==='guide'?previousSheet:backTo;
   if(to==='lost')return fail(p.hp<=0);if(to==='paused'){mode='play';return pause()}
   if(to==='brief')return briefing();
   intro()
 }
 function fail(student){
   fx('caught');sound?.pause(true);
   sheet('lost',student?'Опоздал':'На лопатках','<p>'+(student?'Студент остался без помощи. Держись ближе к нему или дай Латифову команду «За мной».':'Дождись замаха и нажми блок. Своевременный контрудар оглушит Смотрителя. Если он прикрывается, используй бросок.')+'</p>',btn('retry','Ещё попытка','h13hot')+btn('guide','Приёмы')+btn('intro','К выбору')+btn('quit','Выйти'),'ЗАЛ 0'+(index+1)+'  /  '+story[index][0].toUpperCase())
 }
 function advance(){
   if(!fin||!fin.won)return;
   if(index<2){reset(index+1);briefing();return}
   profile.wins++;profile.record=profile.record?min(passedTime,profile.record):passedTime;save();
   sheet('win','Справка выдана','<p>Вахтёр узнал нас обоих. «Латифов, где ты был тринадцать лет?» Студент успел наружу. Я вернулся за своей ведомостью. И тут из южного холла донёсся знакомый крик…</p><p class="h13hint">ЛАТИФОВ, ПОМОГИ!</p><p>Три победы  ·  '+Math.ceil(passedTime)+' с в бою<br>Лучший результат  ·  '+Math.ceil(profile.record)+' с</p>',btn('intro','Сыграть заново','h13hot')+btn('quit','Главное меню'),'ЛИЧНОЕ ДЕЛО   /   ЭПИЛОГ')
 }
 function updateKeys(){
   $('play').classList.toggle('h13fps',fps);$('play').classList.toggle('h13finish',!!fin);
   keyEl('swap').innerHTML='<kbd>V</kbd>'+(fps?'За Латифова':'За студента');
   for(const [id] of actions){
     const visible=fps?['help','follow','halt','door','wave','power'].includes(id):!['help','follow','halt','door'].includes(id);
     keyEl(id).hidden=!visible
   }
 }
 function close(){
   if(stopped)return;stopped=true;active=null;cancelAnimationFrame(raf);dispose.abort();clearKeys();ui.remove();sound?.pause(true);silence?.();
   renderer.setScissorTest?.(oldScissor);renderer.setRenderTarget(previous);
   const bin=new Set();scene.traverse(o=>{
     if(o.isInstancedMesh)bin.add(o);
     if(o.geometry)bin.add(o.geometry);
     for(const m of Array.isArray(o.material)?o.material:[o.material]){
       if(!m)continue;bin.add(m);
       for(const u of Object.values(m))if(u?.isTexture)bin.add(u)
     }
   });for(const a of bin)a.dispose?.();
   renderer.renderLists?.dispose();exit()
 }
 function stepTo(actor,x,z,breaking=false){
   let X=sat(x,index===2?-3.88:-4.68,index===2?3.88:4.68),Z=sat(z,-5.17,5.67);
   for(const prop of props){
     if(prop.broken||prop.door||prop.board)continue;
     const dx=X-prop.x,dz=Z-prop.z,rx=prop.w*.5+.26,rz=prop.d*.5+.26;
     if(abs(dx)>=rx||abs(dz)>=rz)continue;
     if(breaking){breakProp(prop,actor.vx*.6,actor.vz*.6);continue}
     if(rx-abs(dx)<rz-abs(dz))X=prop.x+(dx<0?-rx:rx);
     else Z=prop.z+(dz<0?-rz:rz)
   }
   actor.x=X;actor.z=Z
 }
 function runTo(actor,point,rate,dt,within=.88){
    const a=face(actor,point),d=distance(actor,point);
    actor.angle=a;
    if(d>within){
      const offset=min(rate*dt,d-within),px=actor.x,pz=actor.z;
      stepTo(actor,px+sin(a)*offset,pz+cos(a)*offset);
      if(distance(actor,{x:px,z:pz})<offset*.33)stepTo(actor,actor.x-Math.sign(actor.x)*offset,actor.z+(actor.z>0?-1:1)*offset);
      actor.vel=rate
    }
 }
 function hitGlow(point,scale=.48){shake=max(shake,scale*.33);glow.position.set(point.x,1.2,point.z);flash=max(flash,scale)}
 function moveStart(f,key,target){
   if(f.move||f.stun>0||f.floor>0||grapple||fin||f.hp<=0||f===h&&(flip>0||handshake>0||holdCoat>0))return false;
   const [duration,hit,cost,damage,reach]=params[key];
   const price=cost*(f===h&&aura>0?.48:1);
   if(f.st<price){if(f===h&&!fps)toast('Переведи дыхание',.65);return false}
   if(f===h&&key==='spin'&&distance(h,props[1])<2.2&&!props[1].broken&&distance(h,v)>2)target=props[1];
   const d=distance(f,target);
   if(f===h&&d>3.18&&target===v){
      let tip=fps?'Латифов идёт на перехват':'Подойди ближе или удерживай атаку';
      if(!fps){toast(tip,.66);sprint=.45}return false
   }
   f.st-=price;f.angle=face(f,target);f.move={key,t:0,duration,hit,damage,reach,target,struck:false};
   f.block=false;
   fx(key==='spin'?'spin':'dash');
   if(f===h){brawl=true;acted=true}
   return true
 }
 function hit(f,m){
   let o=m.target;
   if(f===h&&m.key==='spin'){
     for(const a of props)if(!a.broken&&!a.door&&distance(h,a)<(a.board?2.36:1.75)){
        breakProp(a,sin(h.angle)*2,cos(h.angle)*2);if(a.board)toast('Проход открыт!',1.15)
     }
   }
   if(o.board)return;
   if(distance(f,o)>m.reach+.26){if(f===h&&!fps)toast('Мимо',.44);return}
   const grappleMove=m.key==='tackle'||m.key==='throw';
   if(o===h&&h.block&&!grappleMove&&h.st>2){
      if(parryWindow>0){
        parryWindow=0;parry=.54;h.angle=face(h,v);v.stun=.82;v.rock=1;v.hp=max(0,v.hp-17);v.move=null;v.vx=sin(h.angle)*3;v.vz=cos(h.angle)*3;
        charge=min(100,charge+29);earn('heroCounter');toast('Идеальный блок · контрудар',1.22);fx('body');slow=.19;hitGlow(v,.86)
      }else{
        h.st=max(0,h.st-14);charge=min(100,charge+.12*100);fx('guard');hitGlow(h,.26);toast('Блок',.65)
      }
      return
   }
   if(o===v&&v.block&&!grappleMove&&!(m.key==='spin'&&(own(3)||aura>0))){
     v.st=max(0,v.st-18);fx('guard');toast('Он закрылся! Брось через бедро',1.1);v.guard=0;v.brain=.24;return
   }
   if(f===h){
     combo=comboclock>0?combo+1:1;comboclock=1.65;
     charge=min(100,charge+(grappleMove?20:14));
     if(grappleMove){
       v.move=null;v.guard=0;v.block=false;v.angle=h.angle+PI;
       const tackle=m.key==='tackle',dir=tackle?1:-1;
       const x=sat(h.x+sin(h.angle)*dir*1.12,-4,4),z=sat(h.z+cos(h.angle)*dir*1.12,-4.8,5.24);
       grapple={key:m.key,t:0,duration:tackle?.73:.89,from:{x:v.x,z:v.z},x,z,a:h.angle,damage:m.damage+(own(1)?12:0)+(aura>0?11:0)};
       earn('heroThrow');fx('clinch');toast(labels[m.key],.9);return
     }
     if(m.key==='sweep'){v.floor=1.07;earn('heroSweep')}
     if(m.key==='spin'){slow=.25;v.floor=1.14}
     if(combo>1||m.key!=='jab')toast(labels[m.key]+(combo>1?'   × '+combo:''),.83);
     if(m.key==='spin'&&own(3))m.damage+=9
   }
   const power=m.key==='spin'?9:m.key==='smash'?7:m.key==='sweep'?4:2.6;
   o.vx=sin(f.angle)*power;o.vz=cos(f.angle)*power;o.rock=1;
   let damage=m.damage;
   if(f===h&&aura>0)damage=Math.round(damage*1.58);
   if(o!==v){damage=Math.round(damage*(.81+index*.17));damageTaken+=damage}
   o.hp=max(0,o.hp-damage);
   o.stun=o===v?.33:o===p?.48:.29;
   if(o.move&&!o.move.struck&&(o.move.key!=='smash'||m.key!=='jab'))o.move=null;
   if(o===p&&p.hp<=0){sos=6.6;h.brain=0;toast('Студент упал! Подойди к нему.',2.4);say(0)}
   if(o===h)charge=min(100,charge+12);
   fx(power>=7?'impact':'body');hitGlow(o,power*.12)
 }
 function advanceMove(f,dt){
   const m=f.move;if(!m)return;
   const old=m.t;m.t+=dt*(f===h&&aura>0?1.18:1);
   if(!m.struck){
      const d=distance(f,m.target);
      const near=m.key==='throw'||m.key==='tackle'?.76:m.key==='spin'?1.22:.97;
      if(d>near){
        const dist=min(d-near,dt*(f===h?6.1:1.45));
        f.angle=face(f,m.target);
        stepTo(f,f.x+sin(f.angle)*dist,f.z+cos(f.angle)*dist)
      }
      if(old<=m.hit&&m.t>=m.hit){m.struck=true;hit(f,m)}
   }
   if(m.t>=m.duration){f.move=null;if(f===v)f.brain=.38+random()*.48}
 }
 function advanceGrapple(dt){
   const a=grapple;a.t+=dt;const s=sat(a.t/a.duration),leg=a.key==='tackle';
   const q=ramp(s,.07,.87),roll=sin(PI*q);
   v.x=lerp(a.from.x,a.x,q)+cos(a.a)*roll*(leg?.12:.29);
   v.z=lerp(a.from.z,a.z,q)-sin(a.a)*roll*(leg?.12:.29);
   v.angle=a.a+PI+(leg?0:PI*q);h.angle=a.a+(leg?0:PI*ramp(s,.02,.56));
   if(!a.slammed&&s>=.77){
      a.slammed=true;fx('slam');hitGlow(v,1);slow=.31;v.hp=max(0,v.hp-a.damage);
      for(const o of props)if(!o.broken&&!o.door&&!o.board&&distance(v,o)<1.28)breakProp(o,0,-1)
   }
   if(s>=1){grapple=null;h.move=null;v.floor=.96;v.stun=1.06;v.angle=face(v,h)}
 }
 function revive(dt){
   if(p.hp>0)return;
   sos-=dt;
   if(saves>0&&distance(h,p)<(own(4)?2.4:1.49)&&!h.move&&h.floor<=0&&!grapple){
     h.angle=face(h,p);revived+=dt;
     if(revived>=1.12){revived=0;p.hp=p.max;sos=0;saves--;v.stun=max(v.stun,1.4);earn('heroRevive');fx('safe');toast('На ноги, брат!',1.4)}
   }else revived=max(0,revived-dt*1.2);
   if(sos<=0&&p.hp===0)fail(true)
 }
 function powerUp(){
    if(!ready||aura>0||holdCoat>0)return;
    if(charge<100){toast('Усиление · '+Math.floor(charge)+'%. Бей и блокируй!',1.35);return}
    if(h.floor>0||h.move||grapple){boost=1;toast('Усиление после приёма',.85);return}
    boost=0;ready=false;holdCoat=1.18;h.st=100;charge=0;fx('grow');toast('Брат, подержи мой пиджак.',1.8);
    if(fps)earn('heroCoat');earn('heroUltimate');v.stun=max(v.stun,1.48)
 }
 function help(){
   if(fin)return;if(v.hp<=0&&!grapple)return beginFinish();
   if(p.hp===0){command='follow';toast('Латифов идёт на помощь!',1.43);return}
   if(sinceHelp>0)return;
   v.guard=0;v.stun=1.88;v.move=null;v.rock=1;sinceHelp=6;charge=min(100,charge+18);fx('burst');hitGlow(v,1);toast('Смотритель ослепл на 2 секунды',1.45);earn('heroAssist')
 }
 function emote(){
   if(handshake>0||h.move||grapple||h.floor>0||fin||holdCoat>0||flip>0||p.hp<=0)return;
   handshake=1.45;h.greet=distance(h,p)<2.57;
   if(h.greet){
     p.angle=face(p,h);h.angle=face(h,p);earn('heroHandshake');toast('Салам, брат!',1.36);say(1)
   }else{toast('Латифов машет рукой',1.2);say(2)}
 }
 const held=id=>[...holds.values()].includes(id)||[...keys].some(k=>binds[k]===id);
 function press(id){
   if(!id)return;
   if(id==='quit')return close();
   if(id==='pause'){
     if(mode==='play')return pause();
     if(mode==='paused')return play();
     if(mode==='guide'||mode==='skills')return back();
     if(mode==='intro')return close();
     return intro()
   }
   if(id==='intro')return intro();
   if(id==='guide')return guide();if(id==='skills')return skills();if(id==='back')return back();
   if(id==='reset'){profile.points+=profile.skills.length;profile.skills=[];save();skills();return}
   if(id.startsWith('skill')){
     const i=+id.slice(5);
     if(profile.points>0&&!own(i)&&(perks[i][2]<0||own(perks[i][2]))){profile.skills.push(i);profile.points--;save();fx('supply');skills()}
     else fx('locked');
     return
   }
   if(id.startsWith('kit')){
      const i=+id.slice(3);
      if(!unlocked(i)){
        fx('locked');
        const b=keyEl(id),old=b.textContent;
        b.textContent='В магазине';
        setTimeout(()=>{if(b.isConnected)b.textContent=old},1350);return
      }
      profile.outfit=i;save();costume();for(let i=0;i<3;i++)keyEl('kit'+i).classList.toggle('h13chosen',i===profile.outfit);return}
   if(id==='hero'||id==='student'){fps=id==='student';passedTime=0;reset(0);briefing();return}
   if(['resume','retry','start'].includes(id))return play(id==='retry');
   if(mode!=='play')return;
   if(id==='next')return advance();
   if(fin)return;
   if(id==='swap'){
     if(grapple||holdCoat>0||handshake>0)return;
     fps=!fps;const a=fps?p:h;freeYaw=face(a,v);manual=0;pitch=0;switchLag=.3;camReset=true;
     clearKeys();updateKeys();toast(fps?'Ты студент. Помоги ему!':'Теперь ты Латифов',1.3);return
   }
   if(id==='power')return powerUp();
   if(id==='wave')return emote();
   if(fps){
     if(id==='jab'||id==='help')return help();
     if(commands[id]){
       command=id;h.brain=0;toast(commands[id]+'!',1.4);if(id==='follow'){earn('heroCall');say(1)}return
     }
     return
   }
   if(id==='flex'&&!grapple&&!flip&&!h.move&&h.st>25&&h.floor<=0){flip=1.17;h.st-=21;fx('dash');earn('heroFlip');return}
   if(id==='block'&&!h.move&&h.stun<=0&&h.floor===0&&!grapple){parryWindow=own(2)?.48:.27;return}
   if(v.hp<=0&&id==='spin'&&!grapple)return beginFinish();
   if(params[id])moveStart(h,id,v)
 }
 function heroAuto(dt){
    if(h.move||h.floor||h.stun||revived>0||holdCoat>0||handshake>0||flip>0)return;
    if(p.hp<=0&&saves>0){runTo(h,p,5.52,dt,1);return}
    if(v.hp<=0){if(v.floor<=0&&t-h.tired>1.8)beginFinish();return}
    const anchor=command==='follow'?p:command==='door'?{x:0,z:-4.7}:h;
    let d=distance(h,v),protect=distance(v,anchor)<(command==='follow'?5.66:3.66);
    if(command==='halt'&&d>1.55){h.angle=face(h,v);return}
    if(d<2.15||protect||command==='follow'&&distance(h,p)<2.5&&distance(p,v)<8){
       if(d>1.08)runTo(h,v,4.35,dt,1.07);else h.angle=face(h,v);
       if(d<1.6&&h.brain<=0){
          const key=v.block?'throw':h.st>28?['spin','throw','spin','tackle','sweep'][Math.floor(random()*5)]:'jab';
          if(moveStart(h,key,v))h.brain=.84+random()*.81
       }
    }else if(distance(h,anchor)>1.24)runTo(h,anchor,4.7,dt,1.24);else h.angle=face(h,v)
 }
 function foeAI(dt){
    if(v.move||v.floor||v.stun||v.hp<=0){v.block=false;return;}
    v.block=v.guard>0&&v.st>18;
    if(v.block)return;
    const target=((index===1&&t<11)||(index!==0&&v.turn%4===2)||fps&&distance(v,p)<1.93)&&p.hp>0?p:h;
    v.angle=face(v,target);
    if(t<1.82&&!brawl)return;
    const d=distance(v,target);if(d>1.25)runTo(v,target,[1.78,2.13,2.39][index],dt,1.02);
    if(d<1.53&&v.brain<=0&&v.st>14){
       if(v.turn%3===2&&index===2&&v.guard<=0&&v.st>25){v.guard=.85;v.turn++;v.brain=1;return}
       const pre=v.turn%3===1?'smash':'cross';
       if(moveStart(v,pre,target)){v.turn++;v.brain=1.42;v.engage=1}
    }
 }
 function beginFinish(){
   if(fin||grapple||v.hp>0)return;
   h.move=v.move=null;h.vel=v.vel=0;h.floor=0;v.floor=0;h.stun=0;grapple=null;
   fin={age:0,h:{x:h.x,z:h.z},v:{x:v.x,z:v.z},impact:false,busted:false,pose:0};flip=handshake=holdCoat=0;
   updateKeys();clearKeys();toast('Последний звонок',1.12);say(3);camReset=true
 }
 function finale(dt){
   const f=fin;f.age+=dt;const a=f.age;
   // At impact, the strike and body each keep their own trajectory. The
   // victim crosses the doorway at 2.26s and lands in the next room.
   const run=ramp(a,0,1.29),k=sat((a-1.10)/1.01,0,1.38);
   const fly=ramp(a,1.86,3.04),j=ramp(a,1.86,2.33);
   h.x=lerp(f.h.x,0,run);h.z=lerp(f.h.z,-3.39,run);h.angle=PI*(1-ramp(a,2.68,3.34));
   h.vel=a<1.13?4.3:0;
   v.x=lerp(f.v.x,.12,run)+.23*fly;v.z=lerp(f.v.z,-4.65,run)-5.13*fly;v.angle=.04;
   f.pose=k>0&&k<1.38?k:-1;f.flight=fly;f.arc=sin(PI*fly)*.89;
   if(!f.whoosh&&a>=1.29){f.whoosh=true;fx('spin')}
   if(!f.impact&&a>=1.86){
      f.impact=true;hitGlow(v,1.4);fx('impact');slow=.34;earn('heroFinisher');toast('Вертушка · выход через стену',1.35)
   }
   if(!f.busted&&v.z<=-5.58){f.busted=true;breakProp(props[1],0,-3);breakProp(props[0],0,-4)}
   if(!f.landed&&a>=2.91){f.landed=true;fx('floor');costume(false)}
   if(!f.tie&&a>=3.28){f.tie=true;toast('Галстук в порядке.',1)}
   if(!f.won&&a>=4.03){
     f.won=true;flip=1.17;earn('heroFlip');fx('dash');earn('heroStage');
     const first=!profile.cleared.includes(index);
     if(first){profile.cleared.push(index);profile.points+=2}
     if(index===2)earn('heroWin');
     save();$('next').hidden=false;keyEl('next').textContent=index===2?'Эпилог   →':'Следующий зал   →';
     toast(first?'Победа  ·  +2 очка навыков':'Зал пройден',3.3)
   }
 }
 function simulate(dt){
   t+=dt;
   for(const name of ['tip','say'])if(name==='tip'?msg>0:quote>0){
     if(name==='tip'?((msg-=dt)<=0):((quote-=dt)<=0))$(name).hidden=true
   }
   for(const a of shards){
     if(!a.m.visible)continue;
     const m=a.m;m.position.x+=a.vx*dt;m.position.z+=a.vz*dt;m.position.y+=a.vy*dt;a.vy-=12*dt;
     m.rotation.z+=a.omega*dt;m.rotation.x+=a.omega*.59*dt;
     if(m.position.y<.09){a.vy*=-.29;m.position.y=.09;a.omega*=.65;a.vx*=.8;a.vz*=.8}
     a.ttl-=dt;if(a.ttl<=0)m.visible=false
   }
   const sub=n=>max(0,n-dt);
   shake=sub(shake);flash=max(0,flash-6*dt);flip=sub(flip);manual=sub(manual);parryWindow=sub(parryWindow);parry=sub(parry);sinceHelp=sub(sinceHelp);
   handshake=sub(handshake);aura=sub(aura);comboclock=sub(comboclock);
   if(fin){finale(dt);return}
   passedTime+=dt;
   if(boost&&!h.move&&!h.floor&&!grapple&&v.hp>0)powerUp();
   if(holdCoat>0){
      const old=holdCoat;holdCoat=sub(holdCoat);
      if(holdCoat<=.42&&old>.42)costume(true);
      if(!holdCoat){aura=own(5)?13:8;fx('assist');toast('Брат, отойди · силы ×1,6',1.64)}
   }
   for(const f of [v,h,p]){
     f.vel=0;f.brain=sub(f.brain);f.floor=sub(f.floor);f.stun=sub(f.stun);f.rock=max(0,f.rock-2.95*dt);f.guard=sub(f.guard);
     if(!f.move&&!grapple&&!f.block)f.st=min(100,f.st+dt*(f===h&&own(0)?31:22));
     if(abs(f.vx)+abs(f.vz)>.01){
       stepTo(f,f.x+f.vx*dt,f.z+f.vz*dt,hypot(f.vx,f.vz)>2);
       f.vx*=Math.exp(-5.41*dt);f.vz*=Math.exp(-5.41*dt)
     }
   }
   if(grapple){advanceGrapple(dt);return}
   if(v.hp<=0){
     if(!h.tired){h.tired=t;v.move=null;v.floor=0;h.move=null;v.stun=1;toast('К! Вертушка — через дверь!',2.6);fx('dazed')}
     if((fps&&t-h.tired>.94)||held('spin')||t-h.tired>5)beginFinish();
     return
   }
   if(h.hp<=0){fail(false);return}
   if(p.hp<=0){revive(dt);if(mode!=='play')return}
   if(t>3.74&&!v.taunt){v.taunt=true;say(index===0?5:index===1?6+Math.floor(random()*2):8+Math.floor(random()*2))}
   const a=fps?p:h;
   const side=+keys.has('KeyD')-keys.has('KeyA')+stick.x;
   const push=+keys.has('KeyW')-keys.has('KeyS')+stick.z;
   const len=hypot(side,push),rate=(fps?4:4.7)/max(1,len);
   const viewing=+keys.has('ArrowRight')-keys.has('ArrowLeft');
   if(viewing){freeYaw-=viewing*dt*2.7;manual=2.1}
   if(!fps&&!manual)freeYaw=PI;
   h.block=!fps&&held('block')&&!h.move&&h.st>2&&h.stun<=0&&h.floor<=0&&!holdCoat&&!flip&&!handshake;
   if(h.block)h.st=max(0,h.st-6*dt);
   if(!a.move&&a.hp>0&&a.stun<=0&&!a.floor&&!handshake&&!revived&&!holdCoat){
      if(len>.1){
        const velX=(sin(freeYaw)*push-cos(freeYaw)*side)*rate*(a.block?.5:1);
        const velZ=(cos(freeYaw)*push+sin(freeYaw)*side)*rate*(a.block?.5:1);
        stepTo(a,a.x+velX*dt,a.z+velZ*dt);a.vel=hypot(velX,velZ);a.angle=atan2(velX,velZ)
      }else if(!fps&&sprint>0){runTo(h,v,4.6,dt,.97);sprint=sub(sprint)}
      if(!fps&&distance(h,v)<2.33)a.angle=face(h,v);
      if(fps)a.angle=freeYaw;
      if(!len&&!fps)a.angle=face(h,v)
   }
   if(handshake>0&&h.greet){
      const dx=sin(h.angle),dz=cos(h.angle),f=sat(dt*13);
      p.x=lerp(p.x,h.x+dx*.92,f);p.z=lerp(p.z,h.z+dz*.92,f)
   }else if(fps)heroAuto(dt);
   else{
     if(p.hp>0){
       const aim={x:sat(h.x+1.26,-3.3,3.3),z:sat(h.z+1.63,-3,5.2)};
       if(distance(p,aim)>.49)runTo(p,aim,3.22,dt,.5);else p.angle=face(p,v)
     }
     if(!h.block&&!h.move&&!h.stun&&!revived){
       for(const key of ['spin','throw','tackle','sweep','jab'])if(held(key)&&h.st>=params[key][2]){moveStart(h,key,v);break}
     }
   }
   if(index===1&&t>1.92&&t<9.5&&!v.special&&p.hp>0&&!v.stun&&!v.move&&distance(v,p)<1.9){v.special=true;v.turn=1;v.brain=0}
   foeAI(dt);
   for(const [f,g] of [[h,v],[v,p],[h,p]]){
     const d=distance(f,g);if(d>=.76||!f.hp||!g.hp)continue;
     const offset=(.76-d)*.5,ang=face(f,g);
     stepTo(g,g.x+sin(ang)*offset,g.z+cos(ang)*offset);
     stepTo(f,f.x-sin(ang)*offset,f.z-cos(ang)*offset)
   }
   advanceMove(h,dt);if(!grapple)advanceMove(v,dt);
 }
 // Two-bone solve in the local pelvis frame. The guide vector controls knee
 // or elbow roll. Feet orient independently of the corresponding tibiae.
 const down=V(0,-1,0),joint=V(),axis=V(),pole=V(),lower=V(),tip=V(),upperQ=Q(),lowerQ=Q(),parentQ=Q(),shoeQ=Q(),orient=new T.Euler();
 function solve(parent,a,b,c,x,y,z,gx,gy,gz,hand,rx,ry,s){
   const A=-b.position.y,B=-c.position.y;
   joint.copy(a.position).applyQuaternion(parent.quaternion);joint.y+=hand?parent.parent.position.y:parent.position.y;
   axis.set(x,y,z).sub(joint);const d=sat(axis.length(),abs(A-B)+.0001,A+B-.0001);axis.normalize();
   const base=(A*A-B*B+d*d)/(2*d);
   pole.set(gx,gy,gz);pole.addScaledVector(axis,-pole.dot(axis)).normalize();
   tip.copy(axis).multiplyScalar(base).addScaledVector(pole,sqrt(max(0,A*A-base*base)));
   lower.copy(axis).multiplyScalar(d).sub(tip).normalize();
   upperQ.setFromUnitVectors(down,tip.normalize());lowerQ.setFromUnitVectors(down,lower);
   parentQ.copy(parent.quaternion).invert().multiply(upperQ);a.quaternion.slerp(parentQ,s);
   parentQ.copy(upperQ).invert().multiply(lowerQ);b.quaternion.slerp(parentQ,s);
   shoeQ.setFromEuler(orient.set(rx,ry,0,'YXZ'));if(!hand)shoeQ.premultiply(lowerQ.invert());c.quaternion.slerp(shoeQ,s)
 }
 function pose(f,dt,preview){
   const hero=f===h,model=f.model,{root,head}=model,{hip,chest,sides}=model.rig;
   const scale=hero?1.17:.96;
   let y=0,a=f.angle,roll=0,tilt=0,turn=0,lift=0,hit=f.rock,fold=0,balance=0;
   let punch=0,foot=0,grab=0,low=0,crane=0,barrier=+f.block,m=f.move,kick=-1,arg=m?m.t/m.duration:0;
   const key=m?.key||'',spin=hero&&key==='spin';
   if(spin)kick=min(1.38,arg*1.4);
   if(fin&&hero)kick=fin.pose;
   if(hero)model.step(real,dt,preview?0:f.vel/scale,kick);
   else model.step(real,dt,preview?0:f.vel/scale,false,0,0);
   root.scale.setScalar(scale);if(hero)model.rig.shadow.visible=false;
   root.visible=hero||!preview;
   const wave=hero&&handshake>0?(1-handshake/1.45):0;
   const speaking=hero&&quote>0&&$('say').textContent.startsWith('Латифов');
   if(hero)model.social(real,speaking?.25+.33*(1+sin(real*31)):0,h.greet?0:wave);
   if(preview){
     root.position.set(.03,0,0);root.rotation.set(0,.33+.13*sin(real*.67),0);return
   }
   if(key==='jab'||key==='cross'||key==='smash'){
     const at=m.hit/m.duration;punch=peak(arg,at-.25,at,at+.31,at+.038);
     if(key==='smash')crane=peak(arg,.05,.41,.76,.50)
   }
   if(hero&&parry>0)punch=max(punch,peak(.54-parry,0,.19,.54,.24));
   if(key==='sweep'){low=peak(arg,0,.25,.93,.71);foot=peak(arg,.19,.46,.88,.55);a+=-.58*low+.98*foot}
   if(key==='throw'||key==='tackle'){grab=peak(arg,.025,.27,.87,.54);fold=grab*(key==='tackle'?.89:.28)}
   const caught=!hero&&grapple,throwing=hero&&grapple;
   if(grapple){
      const q=grapple.t/grapple.duration,leg=grapple.key==='tackle',bump=sin(PI*sat((q-.06)/.76));
      if(caught){
         roll=-(PI/2)*ramp(q,.12,.79)*(leg?1:1)+(!leg?PI*2*ramp(q,.06,.805):0);
         lift=(leg?.47:.99)*bump;balance=.34*bump;
         y=-.69*ramp(q,.38,.8)+lift
      }else{
         grab=peak(q,-.22,.05,.84,.67);fold=grab*(leg?.92:.74)+.33*bump;
         y+=.05*bump
      }
   }
   if(!hero&&fin){
      roll=-PI*.5*ramp(fin.flight,0,.78);y=fin.arc-.71*ramp(fin.flight,.58,1)
   }
   const fallen=(!hero&&v.hp<=0&&!fin&&!grapple)?0:f.floor>0?peak(f.floor,0,.36,1.14,.91):0;
   if(fallen){roll=-1.52*fallen;y=-.676*fallen}
   if(hero&&flip>0){
     const u=sat(1-flip/1.17);roll=2*PI*ramp(u,.11,.86);y+=1.14*peak(u,.06,.49,.93,.50);crane=peak(u,.02,.39,.91,.61)
   }
   if(hero&&revived){fold=1.04;grab=1;low=.76}
   const dress=hero&&holdCoat?peak(1.18-holdCoat,0,.39,1.16,.83):0;
   const tie=hero&&fin?peak(fin.age,3.12,3.42,3.97,3.78):0;
   const greet=hero&&h.greet?peak(wave,0,.26,.99,.73):0;
   if(hero&&fin&&fin.age>5.3)model.social(real,0,sat((fin.age-5.3)/1.4));
   if(hero&&fin&&fin.age>2.58&&fin.age<3.12)barrier=0;
   const animated=kick<0&&(!wave||h.greet)&&!flip&&!fin;
   const rest=animated&&f.vel<.15&&!handshake?.69:0;
   const weight=kick<0?max(rest,punch,foot,grab,barrier,low,crane,fallen,dress,tie,greet,caught?1:0,hit):0;
   if(weight>0){
     const H=hero?.943:.938;
     hip.position.y=lerp(hip.position.y,H-.172*low-.044*barrier-.10*grab+.009*sin(real*3),weight);
     tilt=.13+.137*punch+.91*fold+.21*low-.47*hit+.12*crane;
     turn=(hero?-1:1)*(.106+.55*punch+.08*barrier-.38*grab);
     if(caught||fallen)tilt=turn=0;
     chest.rotation.set(lerp(chest.rotation.x,tilt,weight),lerp(chest.rotation.y,turn,weight),lerp(chest.rotation.z,.17*foot-.13*hit,weight));
     head.rotation.set(-tilt*.69+.041*sin(real*3),-turn*.74,-.08*hit);
     for(const limb of sides){
       const {s,shin,foot:shoe,arm,elbow,hand}=limb,leg=limb.leg||limb.thigh;
       const lead=s>0,ext=lead?foot:0;
       const knee=s*(.38+.48*low),heel=.099+.139*ext+.103*balance;
       solve(hip,leg,shin,shoe,.092*s+.29*ext,heel,s*.165+.61*ext-.11*grab,knee,0,1,false,-.52*ext,.22*s,weight);
       let X=.172*s,Y=hip.position.y+.55+(lead?.06:-.04),Z=.38;
       function handAt(x,y,z,amt){X=lerp(X,x,amt);Y=lerp(Y,y,amt);Z=lerp(Z,z,amt)}
       handAt(.118*s,hip.position.y+.73,.305,barrier);
       handAt(.295*s,hip.position.y+.838,.04,crane);
       handAt(.048*s,hip.position.y+.583,.81,lead?punch:0);
       handAt(.157*s,hip.position.y+.23-.23*fold,.58,grab);
       handAt(.41*s,hip.position.y+.16,.094,fallen);
       handAt(.34*s,hip.position.y+.03,-.235,dress);
       handAt(.283*s,hip.position.y+.119,.19,hit);
       handAt(.423*s,hip.position.y+.048,.19,caught?1:0);
       if(lead){handAt(.015,hip.position.y+.517-.045*sin(t*24),.186,tie);handAt(.077,hip.position.y+.095+.042*sin(wave*23),.51,greet)}
       solve(chest,arm,elbow,hand,X,Y,Z,s*.5,-1,.1,true,-.1,-s*.2,weight)
     }
   }
   if(!hero&&v.hp===0&&!fin&&!grapple){chest.rotation.x+=.66;head.rotation.x=.37;hip.position.y=.72}
   // Rotate about the pelvis and keep its centre on the ballistic path.
   const py=hip.position.y*scale;
   root.rotation.set(roll,a,balance,'YXZ');root.position.set(f.x-sin(a)*sin(roll)*py,y+(1-cos(roll))*py,f.z-cos(a)*sin(roll)*py);
   if(!hero&&fin&&fin.flight>0){root.rotation.set(0,a,0);root.position.set(f.x,0,f.z);model.knock(min(3,(fin.age-1.855)*.78),2.52,1.1)}
 }
 function render(dt){
   const preview=['intro','skills','brief','guide','lost','win'].includes(mode);
   const ratio=innerWidth/max(1,innerHeight),portrait=ratio<.87;
   camera.aspect=ratio;camera.clearViewOffset();
   pose(h,dt,preview);pose(v,dt,preview);
   const studentVisible=!preview&&(!fps||fin||p.hp===0);
   pModel.pose(studentVisible?p:null,real,p.vel>.2);
   pModel.root.rotation.x=p.hp===0?-1.42:0;
   if(p.hp===0)pModel.root.position.y=.17;
   if(studentVisible&&handshake&&h.greet){
     const body=pModel.root.children[0],limb=body.children.filter(q=>q.isGroup)[1];if(limb)limb.rotation.x=-1.05
   }
   for(const [j,f] of [h,v,p].entries()){
      const sh=shadows[j];sh.visible=j===0||(!preview&&(j===1||!!studentVisible));
      sh.position.set(preview?0:f.x,.025,preview?0:f.z);
      sh.material.opacity=j===0&&flip?.39:.89
   }
   if(coat.visible){
     coat.position.set(p.x+.17,.86,p.z+.05);coat.rotation.y=p.angle;
     if(!studentVisible){coat.position.set(p.x+sin(freeYaw+.32)*.61,1.22,p.z+cos(freeYaw+.32)*.61)}
   }
   halo.visible=!preview&&!fin&&p.hp<=0;
   halo.position.set(p.x,.033,p.z);
   glow.position.y=flash?1.38:1.04;glow.intensity=flash*9+(aura?3.2+1.4*sin(real*6):0);
   if(aura&&!flash)glow.position.set(h.x,1.16,h.z+.84);
   const d=distance(h,v);
   if(preview){
     camera.fov=portrait?41:38;
     const shift=portrait?0:ratio>1.3?.24:.207;
     camera.setViewOffset(innerWidth,innerHeight,-shift*innerWidth,portrait?.17*innerHeight:0,innerWidth,innerHeight);
     camGoal.set(.65,1.58,portrait?4.3:3.71);camAim.set(0,portrait?1.33:1.1,0);
   }else if(fin){
     const approach=ramp(fin.age,.10,1.42),zoom=ramp(fin.age,2.51,3.8);
     camera.fov=portrait?69:47;
     const wx=lerp((h.x+v.x)*.5,h.x,approach),wz=lerp((h.z+v.z)*.5,-4.75,approach);
     camGoal.set(sat(wx+lerp(portrait?3.05:2.86,.3,zoom),-4.2,4.2),lerp(1.65,1.34,zoom),sat(wz+lerp(portrait?4.6:3.37,portrait?4.94:4.84,zoom),-4.2,9.1));
     camAim.set(wx,1.12+zoom*.14,wz+zoom*1.35);
   }else if(fps&&p.hp>0){
     if(!manual){
       const goal=face(p,distance(p,h)<.75?v:{x:lerp(h.x,v.x,.63),z:lerp(h.z,v.z,.63)});
       freeYaw+=atan2(sin(goal-freeYaw),cos(goal-freeYaw))*min(1,dt*3.2)
     }
     camera.fov=portrait?90:73;
     camGoal.set(p.x,1.62+.038*sin(real*13)*sat(p.vel),p.z);
     camAim.set(p.x+sin(freeYaw)*3,1.39+pitch*3,p.z+cos(freeYaw)*3);
   }else{
     const engaged=manual?0:1-ramp(d,1.86,3.14);
     const yaw=freeYaw+engaged*(h.x<.18?.88:-.87);
     const focus=fps?p:h,mid=fps?0:.46*engaged;
     const x=lerp(focus.x,v.x,mid),z=lerp(focus.z,v.z,mid);
     let offset=portrait?3.61:3.33;
     const across=lerp(.63,0,engaged);
     let X=x-sin(yaw)*offset-cos(yaw)*across,Z=z-cos(yaw)*offset+sin(yaw)*across;
     if(X>4.65||X< -5.24||Z< -5.34){X=x-sin(freeYaw)*offset;Z=z-cos(freeYaw)*offset}
     X=sat(X,-5.24,4.65);Z=sat(Z,-5.43,9.6);
     camera.fov=portrait?69:54;
     camGoal.set(X,(fps?2.36:2.29)-pitch*1.24,Z);
     camAim.set(x+sin(freeYaw)*(1-engaged)*1.48,1.15+pitch,z+cos(freeYaw)*(1-engaged)*1.48)
   }
   const k=camReset||preview||fps&&!fin?1:1-Math.exp(-13*dt);camReset=false;
   camPos.lerp(camGoal,k);heroAim.lerp(camAim,k);camera.position.copy(camPos);
   camera.position.y+=shake*.17*sin(real*78);camera.lookAt(heroAim);camera.rotation.z+=shake*.063*sin(real*55);
   camera.updateProjectionMatrix();renderer.setRenderTarget(null);renderer.setScissorTest?.(false);renderer.render(scene,camera)
 }
 function update(){
    for(const [prefix,f] of [['you',h],['foe',v]]){
      txt($(prefix+'HP'),Math.ceil(f.hp));$(prefix+'L').style.transform='scaleX('+sat(f.hp/f.max)+')';$(prefix+'S').style.transform='scaleX('+sat(f.st/100)+')'
    }
    const warn=v.move&&!v.move.struck&&v.move.target===h;
    let header=fin?'ПОБЕДА':v.hp===0?'ВЕРТУШКА!':sos>0?'ПОМОЩЬ · '+Math.ceil(sos)+' с':warn?'БЛОК!':v.block?'НУЖЕН БРОСОК':index+1+' / 3 · '+story[index][0];
    txt($('phase'),header);$('phase').classList.toggle('h13alarm',!!warn||sos>0);txt($('buddy'),revived?'Встаём · '+Math.floor(revived/1.12*100)+'%':(fps?commands[command]:'Студент')+'  ·  '+p.hp+' / '+p.max);
    const power=keyEl('power'),text=aura?'Сила  ·  '+Math.ceil(aura)+' с':ready?(fps?'Пиджак':'Брат, отойди')+'  '+Math.round(charge)+'%':'Усиление потрачено';
    power.classList.toggle('h13ready',ready&&charge>=100);if(power.dataset.val!==text){power.dataset.val=text;power.innerHTML='<kbd>Q</kbd>'+text}
    const assist=keyEl('help'),label=v.hp<=0?'Финиш!':p.hp===0?'Спаси!':sinceHelp>0?Math.ceil(sinceHelp)+' с':'Помочь';
    if(assist.dataset.val!==label){assist.dataset.val=label;assist.innerHTML='<kbd>J</kbd>'+label}
    for(const key of ['spin','throw','sweep','tackle','jab']){keyEl(key).classList.toggle('h13tired',h.st<params[key][2]*(aura?.48:1))}
    keyEl('spin').classList.toggle('h13ready',!fin&&v.hp<=0)
 }
 function frame(now){
   if(stopped)return;
   raf=requestAnimationFrame(frame);
   if(!K13Perf.tick('hero'+mode,now,mode==='play'?0:180))return;
   const elapsed=sat((now-last)/1000,0,.104);
   if(mode!=='play'&&elapsed<.05)return;
   last=now;real+=elapsed;
   if(mode==='play'){
     hover.step(elapsed);
     slow=max(0,slow-elapsed);lag+=elapsed*(slow>0?.37:1);
     while(lag>=1/60&&mode==='play'){simulate(1/60);lag-=1/60}
     update()
   }
   if(mode!=='paused')render(mode==='play'?elapsed:.029)
 }
 listen(ui,'click',e=>{
    const a=e.target.closest('button[data-h]');if(!a)return;
    const id=a.dataset.h;if(mode==='play'&&!['next','swap','pause'].includes(id)&&e.detail!==0)return;
    press(id)
 });
 const hover=createHoverLook(ui,()=>mode==='play'&&!fin&&!stopped,(dx,dy,gain)=>{
   freeYaw-=dx*.005*gain;pitch=sat(pitch-dy*.00272*gain,-.52,.47);manual=3.12
 });
 listen(ui,'pointerdown',e=>{
    if(mode!=='play'||fin)return;
    const a=e.target.closest('button[data-h]');
    if(a){
       if(['swap','pause'].includes(a.dataset.h))return;
       a.setPointerCapture?.(e.pointerId);a.classList.add('h13pressed');
       holds.set(e.pointerId,a.dataset.h);press(a.dataset.h);return
    }
    const pad=e.target.closest('#h13walk');
    if(pad&&stick.p===-1){
       pad.setPointerCapture?.(e.pointerId);stick.p=e.pointerId;movePad(e)
    }else if(!drag){drag={id:e.pointerId,x:e.clientX,y:e.clientY};ui.setPointerCapture?.(e.pointerId)}
 });
 function movePad(e){
   const b=$('walk').getBoundingClientRect(),rx=(e.clientX-b.left-b.width*.5)/(b.width*.36),ry=(e.clientY-b.top-b.height*.5)/(b.width*.36),lim=max(1,hypot(rx,ry));
   stick.x=rx/lim;stick.z=-ry/lim;$('walk').firstElementChild.style.transform='translate('+stick.x*b.width*.255+'px,'+(-stick.z)*b.height*.255+'px)'
 }
 listen(ui,'pointermove',e=>{
   if(mode!=='play')return;
   if(e.pointerId===stick.p)return movePad(e);
   if(drag&&drag.id===e.pointerId){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
      freeYaw-=dx*.0068;pitch=sat(pitch-dy*.0037,-.52,.47);manual=3.12
   }
 });
 function up(e){
   if(stick.p===e.pointerId){stick={x:0,z:0,p:-1};$('walk').firstElementChild.style.transform=''}
   if(drag?.id===e.pointerId)drag=null;
   const val=holds.get(e.pointerId);if(val){keyEl(val)?.classList.remove('h13pressed');holds.delete(e.pointerId)}
 }
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])listen(ui,evt,up);
 listen(window,'keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.code==='Escape'){e.preventDefault();if(!e.repeat)press('pause');return}
   if(mode!=='play')return;
   if(binds[e.code]||/^(Key[WASD]|Arrow)/.test(e.code))e.preventDefault();
   if(e.repeat)return;keys.add(e.code);const id=binds[e.code];if(id){keyEl(id)?.classList.add('h13pressed');press(id)}
 });
 listen(window,'keyup',e=>{keys.delete(e.code);const id=binds[e.code];if(id)keyEl(id)?.classList.remove('h13pressed')});
 listen(window,'blur',pause);listen(document,'visibilitychange',()=>{if(document.hidden)pause()});
 active={close};intro();raf=requestAnimationFrame(frame)
}
window.Hero13=Object.freeze({open,close(){active?.close()}})
})();
