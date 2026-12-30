// Equipment and interactive clues. World units are metres, item centres are shared with the map.
function makeGear(T,scene){
 'use strict';
 const mobile=globalThis.K13Perf?.mobile ?? (typeof matchMedia==='function' && matchMedia('(pointer: coarse)').matches);
 const pi=Math.PI,{sin,cos,abs}=Math;
 const groups=[],all=[],flat=new Map(),round=new T.SphereGeometry(1,mobile?10:20,mobile?7:12),unit=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,mobile?12:24);
 function group(par,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);par.add(g);return g
 }
 function surface(col,emit=false){
  if(typeof col==='object')return col;
  let key=col+'_'+emit;
  if(!flat.has(key))flat.set(key,emit?new T.MeshBasicMaterial({color:col}):new T.MeshPhongMaterial({color:col,shininess:26,specular:0x24231f}));
  return flat.get(key)
 }
 function mesh(parent,geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const obj=new T.Mesh(geo,surface(color));obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);parent.add(obj);return obj
 }
 const box=(g,...a)=>mesh(g,unit,...a),wheel=(g,...a)=>mesh(g,cyl,...a),sphere=(g,...a)=>mesh(g,round,...a);
 function texture(w,h,draw,emission=0){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');draw(c,w,h);
  const image=new T.CanvasTexture(cv);image.colorSpace=T.SRGBColorSpace;image.anisotropy=mobile?1:4;
  return new T.MeshPhongMaterial({map:image,emissiveMap:image,emissive:emission,shininess:12,specular:0x151513})
 }
 function plate(s,bg='#261f17',fg='#d8c4a3',em=0x534735){
  return texture(512,144,(c,w,h)=>{
    c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=fg;c.lineWidth=4;c.strokeRect(8,8,w-16,h-16);
    c.fillStyle=fg;c.font='65px Oswald,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,256,70,464);
    for(let i=0;i<1200;i++){c.fillStyle='rgba(0,0,0,.21)';c.fillRect(w*Math.random(),h*Math.random(),1+Math.random()*3,Math.random()*4)}
  },em)
 }
 const glowTex=texture(64,64,(c,w,h)=>{
  let g=c.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.18,'#ffffff68');g.addColorStop(.47,'#ffffff1d');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,w,h)
 });
 const tags={supply:'Забрать батарейки и будильник',bag:'Надеть рюкзак',note:'Прочесть запись',safe:'Осмотреть сейф',gate:'Проверить запасной выход'};
 const gold=0xc29650,black=0x141516,steel=0x73787b,moss=0x37433d,red=0xb43426,ivory=0xc2baa6;
 function mark(type,x,y,z,rot,idx=0){
  const g=group(scene,x,y,z);g.rotation.y=rot;
  const color={bag:0x80edc1,note:0xadeaff,supply:0x80edc1,gate:0x70edcc,safe:0x92c4fa}[type];
  const light=new T.Sprite(new T.SpriteMaterial({map:glowTex.map,transparent:true,color,depthWrite:false,blending:T.AdditiveBlending}));
  light.position.set(0,type==='safe'?.54:type==='gate'?2.55:.45,type==='gate'||type==='safe'?.27:0);
  light.scale.setScalar(.37);g.add(light);
  const v={type,x,z,y,idx,group:g,light,got:false,message:tags[type]};all.push(v);return g
 }
 // Battered green metal cases on the benches.
 const label=plate('РЕЗЕРВ • 13','#253932','#ece3c9');
 for(let [x,z] of [[5.16,11.756],[-5.16,-11.756]]){
  let g=mark('supply',x,.554,z,z<0?pi:0);
  box(g,moss,0,.144,0,.54,.286,.337);
  box(g,0x697665,0,.28,0,.565,.061,.36);
  box(g,label,0,.145,.174,.323,.095,.01);
  for(const s of [-1,1]){
   box(g,gold,s*.214,.213,.188,.043,.108,.028);
   box(g,steel,s*.083,.334,0,.017,.056,.02);
  }
  box(g,black,0,.358,0,.18,.028,.04);
 }
 {
  const g=mark('bag',-5.72,.959,5.56,.36);
  const bagMat=texture(256,256,(c,w,h)=>{
   c.fillStyle='#674832';c.fillRect(0,0,w,h);
   for(let y=0;y<256;y+=4)for(let x=0;x<256;x+=4){c.fillStyle=Math.random()<.5?'#d0b08c2b':'#00000033';c.fillRect(x,y,3,3)}
  },0x201810);
  sphere(g,bagMat,0,.217,0,.232,.268,.157);
  sphere(g,bagMat,0,.148,.105,.195,.151,.099);
  for(let s of [-1,1]){
   box(g,black,s*.116,.229,.14,.043,.33,.028,-.197);
   box(g,gold,s*.116,.241,.165,.054,.044,.023);
   box(g,black,s*.074,.467,0,.029,.085,.04);
  }
  box(g,black,0,.511,0,.173,.037,.04);
  box(g,plate('ВЕЩМЕШОК'),0,.132,.206,.183,.052,.007);
  all.at(-1).light.position.y=.6;
 }
 const paper=texture(256,326,(c,w,h)=>{
  c.fillStyle='#e0d1ad';c.fillRect(0,0,w,h);c.fillStyle='#7d3428';c.font='bold 23px serif';c.fillText('ДЕЖУРСТВО',29,43);
  c.lineWidth=1;c.strokeStyle='#726d5a';
  for(let i=0;i<13;i++){c.beginPath();c.moveTo(16,69+i*16);c.lineTo(239,69+i*16);c.stroke()}
  c.font='italic 15px serif';c.fillStyle='#1a2237';['В главном корпусе','после полуночи','слышны шаги. Я опять','проверял коридор.','На этот раз я видел его.'].forEach((line,i)=>c.fillText(line,25,98+i*32));
  c.strokeStyle='#802a26';c.lineWidth=5;c.beginPath();c.arc(188,259,36,0,2*pi);c.stroke();
  c.fillStyle='#802a26';c.font='bold 34px serif';c.fillText('13',170,270)
 },0x4d4943);
 let idx=0;
 for(let [x,y,z,angle] of [[-10.2,.922,7.94,pi+.14],[8.723,.922,-6.32,.1],[-5.16,.561,11.756,pi-.23]]){
  const g=mark('note',x,y,z,angle,idx++);
  box(g,0x52371f,0,.028,0,.44,.041,.34);
  box(g,paper,.026,.066,-.017,.33,.412,.016,-pi/2+.16);
  box(g,gold,.027,.107,-.184,.173,.042,.02,-pi/2+.16);
  all.at(-1).light.position.y=.28;
 }
 // Recessed steel safe next to the north window.
 const safe=mark('safe',3.35,1.45,-14.81,0);
 box(safe,0x353c3f,0,0,0,1.32,1.31,.325);
 box(safe,0x121415,0,0,.161,1.2,1.19,.046);
 const door=group(safe,-.57,0,.206);
 box(door,0x576462,.57,0,0,1.143,1.13,.089);
 box(door,plate('АРХИВ   № 13','#101619','#e0ddbb'),.57,.349,.053,.76,.195,.017);
 box(door,black,.83,-.088,.067,.282,.5,.064);
 for(let i=0;i<12;i++)box(door,i<10?ivory:red,.75+(i%3)*.078,.035-Math.floor(i/3)*.087,.112,.059,.063,.031);
 wheel(door,steel,.324,0,.117,.11,.156,.11,pi/2);
 for(let i=0;i<3;i++){
  const u=i*2*pi/3;
  box(door,steel,.324+sin(u)*.112,cos(u)*.112,.192,.039,.27,.066,0,0,-u);
 }
 box(door,surface(0xec411b,true),.83,.114,.102,.194,.038,.01);
 const gate=mark('gate',-17.87,0,3.21,pi/2);
 box(gate,0x333431,0,1.242,0,1.78,2.49,.234);
 box(gate,0x203e34,0,1.173,.14,1.58,2.346,.08);
 for(let i=0;i<3;i++)box(gate,0x27483e,0,.45+.71*i,.19,1.35,.532,.036);
 box(gate,plate('ВЫХОД  Б','#103e34','#d6ffd1',0xd4f7ed),0,2.764,0,1.12,.302,.198);
 box(gate,black,.61,1.12,.22,.118,.338,.042);box(gate,gold,.512,1.156,.277,.307,.04,.036);
 for(let i=0;i<3;i++)box(gate,steel,-.786,.272+i*.913,.227,.07,.16,.07);
 const clock=group(scene),clockFace=texture(256,256,(c,w,h)=>{
  c.fillStyle='#e5dacc';c.fillRect(0,0,w,h);c.translate(128,128);
  c.font='bold 26px serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='black';
  for(let i=1;i<=12;i++)c.fillText(i,92*Math.sin(pi*i/6),-92*Math.cos(pi*i/6));
  c.fillRect(-3,-70,6,76);c.rotate(1.4);c.fillRect(-3,-44,7,48)
 },0x33251d);
 wheel(clock,red,0,0,0,.147,.096,.147,pi/2);
 wheel(clock,clockFace,0,0,.053,.127,.012,.127,pi/2);
 for(let s of [-1,1]){
  sphere(clock,gold,s*.109,.125,0,.066,.048,.058,0,0,-s*.66);
  box(clock,gold,s*.069,-.146,0,.02,.068,.028,0,0,s*.3)
 }
 const flashLight=new T.Sprite(new T.SpriteMaterial({map:glowTex.map,transparent:true,color:0xff7740,depthWrite:false,blending:T.AdditiveBlending}));
 flashLight.position.set(0,.194,0);clock.add(flashLight);clock.visible=false;
 // Small props often have several solid colours. Bake those into vertex colours
 // to render each item with one Phong call, keeping signs and lights independent.
 const solid=mobile?new T.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x24231f}):null;
 for(const g of [...all.map(a=>a.group),door,clock]){
  const buckets=new Map();
  for(const q of g.children)if(q.isMesh){
   const key=mobile&&q.material.isMeshPhongMaterial&&!q.material.map?solid:q.material;
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(q)
  }
  for(const [mat,list] of buckets)if(list.length>=2){
    const pos=[],uv=[],n=[],colors=[],indices=[];
    for(const q of list){
     q.updateMatrix();
     const s=(mobile?q.geometry.clone():q.geometry.toNonIndexed()).applyMatrix4(q.matrix);
     if(mobile){
       const offset=pos.length/3;
       for(const i of s.index.array)indices.push(offset+i);
       if(mat===solid){
         const {r,g,b}=q.material.color;
         for(let j=0;j<s.attributes.position.count;j++)colors.push(r,g,b);
       }
     }
     pos.push(...s.attributes.position.array);uv.push(...s.attributes.uv.array);n.push(...s.attributes.normal.array);
     s.dispose();g.remove(q)
    }
    const geo=new T.BufferGeometry();
    for(const [k,data,len] of [['position',pos,3],['uv',uv,2],['normal',n,3]])geo.setAttribute(k,new T.Float32BufferAttribute(data,len));
    if(mobile)geo.setIndex(indices);
    if(mat===solid)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.add(new T.Mesh(geo,mat))
  }
 }
 function update(time,ring,key,menu){
  for(const a of all){
   a.group.visible=!menu&&(!a.got||a.type==='safe');
   a.light.visible=!a.got&&(a.type!=='gate'||key);
   a.light.material.opacity=.65+.28*sin(time*3.6+a.z);
  }
  door.rotation.y=key?-1.3:0;
  clock.visible=!!ring&&!menu;
  if(ring){
   const f=Math.min(1,ring.age/ring.flight);
   clock.position.set(ring.from.x+(ring.x-ring.from.x)*f,Math.max(.18,ring.from.y*(1-f)+.18*f+4*f*(1-f)*.89),ring.from.z+(ring.z-ring.from.z)*f);
   clock.rotation.set(2*pi*f,ring.yaw,.13*sin(time*46)*f);
   flashLight.material.opacity=f===1?.6+.4*cos(time*22):0;flashLight.scale.setScalar(.65)
  }
 }
 return {all,update,clock}
}
