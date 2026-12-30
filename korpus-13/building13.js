'use strict';
window.build13=function({T,renderer:R,tex,s,data,g,pts,enemies,steps,traps,gates,p,open,I,V,U,hero,units,tests}){
 const n=s.level,{cos,sin,PI,min,max,hypot}=Math;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(71,innerWidth/innerHeight,.026,64),small=matchMedia('(pointer:coarse)').matches;
 const shared=new Set(Object.values(tex)),ambient=new T.HemisphereLight(0xc8eeff,0x765957,1.02),sky=new T.DirectionalLight(0x9fcee0,.58);
 const ink=[0x234f47,0x234055,0x462b29,0x5d2528,0x486769,0x4c3a2c,0x35312b,0x253645,0x25535e,0x451f21][n];
 scene.background=new T.Color(0x11232a);scene.fog=new T.FogExp2(0x10232a,.044);scene.add(ambient,sky,cam);sky.position.set(1,6,-3);
 const lamp=new T.SpotLight(({ice:0xa0e6ff,gold:0xffb352,rose:0xff5151})[data.lamp]||0xffefd6,27,25,.68,.78,1.4);
 const fill=new T.PointLight(0xe4f0e2,1.5,6,1.6);cam.add(lamp,lamp.target,fill);fill.position.set(-.35,.2,.05);lamp.position.set(.19,-.12,-.38);lamp.target.position.set(0,0,-9);
 const mobile=window.K13Perf?.mobile??small;
 const oldShadow=R.shadowMap?.enabled,shadow=!mobile&&!!R.shadowMap&&Number(document.getElementById('quality').value)>.69;
 if(mobile&&R.shadowMap)R.shadowMap.enabled=false;
 if(shadow){R.shadowMap.enabled=true;lamp.castShadow=true;lamp.shadow.mapSize.set(small?512:1024,small?512:1024);lamp.shadow.bias=-.00015;lamp.shadow.normalBias=.035;lamp.shadow.camera.near=.23;lamp.shadow.camera.far=25}
 const box=new T.BoxGeometry(1,1,1),orb=new T.SphereGeometry(1,mobile?10:14,mobile?7:10),barrel=new T.CylinderGeometry(.5,.5,1,16),quad=new T.PlaneGeometry(1,1);
 const mats=new Map(),basic=(c,extra={})=>new T.MeshBasicMaterial({color:c,...extra});
 function mat(key){
  if(typeof key==='object')return key;
  if(!mats.has(key))mats.set(key,new T.MeshPhongMaterial(typeof key==='string'?{map:tex[key],shininess:key==='floor'?50:8,specular:key==='floor'?0x39464c:0x111111}:{color:key,shininess:12}));
  return mats.get(key)
 }
 function mesh(o,c,x,y,z,w,h,d,geo=box){
   let m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);o.add(m);m.castShadow=!m.material.isMeshBasicMaterial;m.receiveShadow=true;return m
 }
 function group(o,x=0,y=0,z=0){let a=new T.Group();a.position.set(x,y,z);o.add(a);return a}
 // Batch only the rigid, flat-colour boxes under this joint. Signs and animated
 // parts (including the rescued student) retain their original meshes.
 function packBoxes(o){
   if(!mobile)return;
   const parts=o.children.filter(m=>m.geometry===box&&m.material.isMeshPhongMaterial&&!m.material.map);
   if(parts.length<2)return;
   const batch=new T.InstancedMesh(box,mat(0xffffff),parts.length);
   parts.forEach((v,i)=>{v.updateMatrix();batch.setMatrixAt(i,v.matrix);batch.setColorAt(i,v.material.color);o.remove(v)});
   o.add(batch)
 }
 // The map's # walls are opaque from floor to ceiling. A prop is hidden
 // only if a slice of solid wall spans its *whole* projected footprint.
 const frustum=new T.Frustum(),rear=new T.Frustum(),view=new T.Matrix4(),bounds=new T.Sphere();
 const columns=17,rows=g.length/columns;
 let camera=cam,refreshMirror=false,lastMirror=-Infinity;
 function prepare(camera,frustum){
   camera.updateMatrixWorld();
   frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 }
 function visible(x,z,r){
   if(!mobile)return true;
   bounds.center.set(x,1.825,z);bounds.radius=Math.sqrt(r*r+3.35);
   return frustum.intersectsSphere(bounds)&&clearView(camera.position,x,z,r)||
     refreshMirror&&rear.intersectsSphere(bounds)&&clearView(glassCam.position,x,z,r)
 }
 function clearView(p,x,z,r){
   const dx=x-p.x,dz=z-p.z,byX=Math.abs(dx)>Math.abs(dz);
   const along=byX?dx:dz,across=byX?dz:dx,d=Math.abs(along);
   if(d<r+U*.5)return true;
   const span=r*Math.sqrt(d*d+across*across)/(d-r);
   const start=(byX?p.x:p.z)/U+(byX?8:6),step=along>0?1:-1;
   const side=(byX?p.z:p.x)/U+(byX?6:8);
   for(let j=Math.round(start)+step;j>0&&j<(byX?columns:rows)-1;j+=step){
     const t=(j-start)*U/along;
     if(t*d>=d-r)break;
     const center=side+t*across/U,half=t*span/U+.01;
     const lo=Math.round(center-half),hi=Math.round(center+half);
     if(lo<=0||hi>=(byX?rows:columns)-1)continue;
     let k=lo;
     while(k<=hi&&g[byX?k*columns+j:j*columns+k]==='#')k++;
     if(k>hi)return false
   }
   return true
 }
 const bins=new Map(),tmp=new T.Object3D();
 function fixed(c,x,y,z,w,h,d,yaw=0){
  let m=mat(c);if(!bins.has(m))bins.set(m,[]);tmp.position.set(x,y,z);tmp.rotation.set(0,yaw,0);tmp.scale.set(w,h,d);tmp.updateMatrix();bins.get(m).push(tmp.matrix.clone())
 }
 function texture(w,h,fn){
   let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
 }
 const labels=new Map();
 function plate(o,label,x,y,z,w,h,bg='#111a1b',fg='#f9ebce',turn=0){
  const key=label+'|'+bg+'|'+fg;
  const map=labels.get(key)||texture(512,128,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h);c.lineWidth=4;c.strokeStyle=fg;c.strokeRect(7,7,w-14,h-14);
   c.font='bold 65px Oswald, Arial';c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(label,w/2,h/2-4,478)
  });
  labels.set(key,map);
  const a=mesh(o,basic(0xffffff,{map,side:T.DoubleSide}),x,y,z,w,h,1,quad);a.rotation.y=turn;return a
 }
 const aura=texture(128,128,c=>{let v=c.createRadialGradient(64,64,0,64,64,64);v.addColorStop(0,'#ffffff');v.addColorStop(.24,'#ffffff78');v.addColorStop(1,'#ffffff00');c.fillStyle=v;c.fillRect(0,0,128,128)});
 function glow(o,x,y,z,c,size,power=.46){let a=new T.Sprite(new T.SpriteMaterial({map:aura,color:c,depthWrite:false,transparent:true,opacity:power,blending:T.AdditiveBlending}));a.scale.set(size,size,1);a.position.set(x,y,z);o.add(a);return a}
 const fluores=basic(0xa6c9c6),warm=basic(0xff8754),art=[],special=[],windows=[],uvs=[],white=basic(0xe9ffeb),glass=basic(0x39798b,{transparent:true,opacity:.26,depthWrite:false});
 const nightWin=texture(256,320,(c,w,h)=>{
   let grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#0c253f');grad.addColorStop(.64,'#568698');grad.addColorStop(1,'#365663');c.fillStyle=grad;c.fillRect(0,0,w,h);
   for(let x=0;x<w;x+=62){let top=76+Math.random()*106;c.fillStyle='#192e3d';c.fillRect(x,top,70,260);for(let z=top+8;z<h;z+=21)for(let k=4;k<61;k+=14){c.fillStyle=Math.random()>.8?'#dca765':'#101e28';c.fillRect(x+k,z,8,13)}}
   for(let i=0;i<1350;i++){c.fillStyle='rgba(195,232,239,'+Math.random()*.32+')';c.fillRect(Math.random()*w,Math.random()*h,1,1+Math.random()*12)}
 });
 const skyMat=basic(0xffffff,{map:nightWin}),decor=[],flares=[];
 for(let i=0;i<g.length;i++){
   const {x,z}=V(i),inside=g[i]!=='#',edge=i<17||i>203||i%17===0||i%17===16;
   if(inside){
    fixed('floor',x,-.06,z,U+.004,.12,U+.004);
    fixed('ceiling',x,3.71,z,U+.004,.12,U+.004);
    if(i%17===8||i%17===4||i%17===12){
     fixed('metal',x,3.57,z,.066,.087,U);
     if((Math.floor(i/17)+i%17)%3===2){
       fixed(0x182122,x,3.49,z,.48,.12,1.64);
       for(let d of [-1,1])fixed(i%7?fluores:warm,x+d*.13,3.414,z,.074,.04,1.51);
       const flare=glow(scene,x,3.37,z,i%7?0xc1f6fc:0xff8760,2,.25);
       const a=mesh(scene,basic(i%7?0x87ceeb:0xff8c5c,{map:aura,transparent:true,opacity:.1,depthWrite:false,blending:T.AdditiveBlending}),x,.013,z,5,6,1,quad);a.rotation.x=-PI/2
       flares.push({x,z,flare,pool:a})
     }
    }
    if(g[i]==='+')decor.push({x,z});
    if(i%3===0)for(let j=0;j<2;j++)fixed(j?0x938469:0xbbbaa1,x+(Math.random()-.5)*2,.009,z+(Math.random()-.5)*2,.22,.006,.31,Math.random()*4);
    if(i%17===8)for(let dir of [-1,1])fixed(0x967649,x+dir*.94,.008,z,.035,.01,U);
    continue
   }
   if(!edge){fixed(n===2||n===7?'brick':'wall',x,1.84,z,U,3.68,U);fixed(ink,x,.728,z,U+.028,1.456,U+.028);fixed('wood',x,1.485,z,U+.065,.068,U+.065);fixed('metal',x,.105,z,U+.049,.21,U+.049);continue}
   let yaw=i%17===0?PI/2:i%17===16?-PI/2:i<17?0:PI;
   const at=(c,sx,y,d,w,h,b)=>fixed(c,x+sx*cos(yaw)+sin(yaw)*d,y,z-sx*sin(yaw)+cos(yaw)*d,w,h,b,yaw);
   const vista=n===8||i%3===0&&n!==2&&n!==7;
   at(vista?skyMat:'wall',0,1.83,1.16,U,3.66,.25);
   at(ink,0,.49,1.28,U,.98,.18);at('wood',0,1.01,1.39,U,.09,.19);
   if(vista){
    for(let d of [-1.23,0,1.23])at('metal',d,2.24,1.354,.08,2.52,.11);
    at(0x233434,0,2.76,1.38,U,.09,.115);at(0x303934,0,3.44,1.38,U,.27,.15);
    windows.push([x+sin(yaw)*1.32,z+cos(yaw)*1.32,yaw]);
   }else if(i%7===0){
    plate(scene,units[n].toUpperCase(),x+sin(yaw)*1.32,2,z+cos(yaw)*1.32,1.8,.52,'#172528','#dbceaa',yaw)
   }
 }
 const walkSpawn=V(g.indexOf('P'));decor.sort((a,b)=>hypot(a.x-walkSpawn.x,a.z-walkSpawn.z)-hypot(b.x-walkSpawn.x,b.z-walkSpawn.z));
 const furniture=window.furnish13?.(T,scene,n,decor,tex);
 if(!furniture&&!window.furnish13)for(let a of decor)fixed('wood',a.x,.7,a.z,2.22,1.4,2.22);
 const handle=0xbe9d61,iron=0x304244;
 for(let a of gates){
   let m=a.mesh=group(scene,a.x,0,a.z);m.rotation.y=a.axis==='x'?PI/2:0;
   for(let j=-1.2;j<1.3;j+=.22)mesh(m,iron,j,1.64,0,.046,3.28,.07);
   for(let y of [.22,1.3,2.65])mesh(m,0x90622a,0,y,0,2.6,.15,.13)
   packBoxes(m)
 }
 const ptsMesh=new Map();
 function station(v){
   let {x,z,type:k}=v,m=group(scene,x,0,z),color=({E:0x6cf8ad,O:0xff6a30,R:0x4edbe5,J:0xfcc453,B:0xb8c6e5,A:0xffecd4,K:0xcefab9,L:0xe37afc,H:0xc2b386})[k];
   let label=({E:'ЛИФТ',A:'АРХИВ',J:'?',O:tests[n],H:'УКРЫТИЕ',B:'ЗАПАС',L:'ТАЙНЫЙ ХОД',R:'ПОМОГИ',K:'ПОДОБРАТЬ'})[k];
   if(k==='H'||k==='E'){
     let w=k==='H'?.8:1.75,h=k==='H'?2.04:2.72,tint=k==='H'?iron:0x1b2b2e;
     mesh(m,'metal',0,h/2,0,w,h,.58);
     for(let j of [-1,1]){
       for(let dir of [-1,1])mesh(m,tint,dir*w/4,h/2,j*.303,w/2-.022,h-.09,.02);
       if(k==='H')for(let a=0;a<5;a++)mesh(m,0x111619,0,1.58+a*.055,j*.323,w*.66,.02,.025);
       mesh(m,handle,.17,.97,j*.347,.043,.245,.048);
       if(k==='E')mesh(m,basic(color),0,2.52,j*.33,w*.82,.045,.02)
     }
   }else if(k==='O'){
      mesh(m,'metal',0,.52,0,.84,1.04,.61);
      mesh(m,0x343b37,0,1.38,0,1.06,.76,.78);
      for(let j of [-1,1]){mesh(m,basic(0x37302a),0,1.38,j*.4,.92,.6,.046);plate(m,'▸ '+tests[n],0,1.38,j*.44,.87,.23,'#423326','#ffb676',j===1?0:PI)}
      for(let j=-2;j<3;j++)mesh(m,j===0?warm:iron,j*.14,1.02,.52,.11,.08,.2)
   }else if(k==='R'){
      let model=window.rival13?window.rival13(T,m,13):nightRunner(T,m,1);model.pose({x:0,z:0,angle:0},0,false);
   }else if(k==='L'){
     mesh(m,'wood',0,1,0,1.2,2,.25);mesh(m,handle,.38,.9,.16,.09,.09,.1)
   }else if(k==='J'&&n===1){
     for(let dir of [-1,0,1])mesh(m,0xf5bd29,dir*.15,.06,0,.22,.042,.08).rotation.y=dir*.7
   }else{
    mesh(m,'wood',0,.39,0,.97,.78,.72);mesh(m,'metal',0,.82,0,1,.05,.79);
    if(k==='J'&&n===6){
       mesh(m,0x223538,0,1.04,0,.83,.4,.51);
       mesh(m,0xd1d7d2,0,1.27,0,.79,.07,.5);
       mesh(m,0xe7e6d3,0,1,.438,.46,.014,.38).rotation.x=.24;
       plate(m,'ОТЧИСЛЕН',0,1.15,.269,.53,.116,'#e1daba','#93291e');
    }else if(k==='J'&&n===3){
       mesh(m,0x526672,0,.884,0,.23,.05,.43);
       mesh(m,basic(0x84e7bf),0,.918,0,.204,.01,.38);
       plate(m,'МАМА',0,1.21,.04,.57,.17);
    }else if(k==='A'){mesh(m,0x15191b,0,.94,0,.6,.18,.38);mesh(m,0xe3dbc6,0,1.04,0,.42,.02,.26)}
    else{mesh(m,k==='J'?0x886429:iron,0,1.08,0,.71,.46,.56);mesh(m,basic(color),0,1.14,0,.73,.07,.58)}
   }
   packBoxes(m);
   const y=k==='E'?3.02:k==='H'?2.34:k==='R'?2.18:k==='O'?2.13:1.72;
   const tag=plate(m,label,0,y,0,k==='O'?1.66:1.08,.325,'#101c20','#'+new T.Color(color).getHexString());
   glow(m,0,y-.31,0,color,1.66,.55);ptsMesh.set(v,{m,tag})
 }
 for(let a of pts)station(a);
 for(let [m,list] of bins){
   const b=new T.InstancedMesh(box,m,list.length);list.forEach((v,i)=>b.setMatrixAt(i,v));
   b.receiveShadow=true;b.castShadow=!m.isMeshBasicMaterial;scene.add(b)
 }
 const uv=group(scene);
 for(const a of pts.filter(v=>v.type==='O'||v.type==='J'||v.type==='A'||v.type==='L')){
   let sign=plate(uv,vText(a),a.x,.028,a.z+1.24,1.9,.56,'#321a47','#9bf5fa');sign.rotation.x=-PI/2;
   function vText(v){return v.type==='J'?'СЕКРЕТ':v.type==='L'?'ВЫХОД':v.type==='O'?'↑ ПЕЧАТЬ':'↑ МИША БЫЛ ТУТ'}
 }
 const cat=group(scene),elev=pts.find(v=>v.type==='E'&&!v.illusion);
 if(n===5){
   cat.position.set(elev.x+.50,0,elev.z+.56);
   mesh(cat,0xcd6b29,0,.26,0,.19,.28,.18,orb);
   mesh(cat,0xe68c46,0,.55,0,.225,.21,.188,orb);
   for(let d of [-1,1]){
     mesh(cat,0xe78037,.135*d,.71,0,.13,.18,.12,new T.ConeGeometry(.5,1,6));
     mesh(cat,0x151515,.083*d,.575,.168,.029,.036,.023,orb);
     mesh(cat,0xf6d8bc,.09*d,.045,.086,.084,.06,.133,orb);
   }
   mesh(cat,0xf2beb3,0,.508,.192,.032,.024,.021,orb);
   mesh(cat,0xf3dbbc,.149,.38,-.1,.053,.29,.06,orb).rotation.x=.67;
 }
 const water=mesh(scene,basic(0x428da6,{transparent:true,opacity:.53,depthWrite:false}),0,-.8,0,43,.018,32);
 const rainCount=mobile?360:900,fall=new Float32Array(rainCount*3);
 for(let j=0;j<rainCount;j++){const v=windows[j%windows.length];if(!v)break;const l=(Math.random()-.5)*2.34;fall[j*3]=v[0]+l*cos(v[2])+.055*sin(v[2]);fall[j*3+1]=Math.random()*3.5;fall[j*3+2]=v[1]-l*sin(v[2])+.055*cos(v[2])}
 const dropGeo=new T.BufferGeometry();dropGeo.setAttribute('position',new T.BufferAttribute(fall,3));
 const rain=new T.Points(dropGeo,new T.PointsMaterial({color:0xb7d8f6,size:.032,transparent:true,opacity:.68}));scene.add(rain);rain.visible=!!windows.length;
 const silhouette=group(scene);mesh(silhouette,0x080d0e,0,2.05,0,.25,.49,.11,orb);mesh(silhouette,0x080d0e,0,2.67,0,.14,.18,.125,orb);
 const shoe=basic(0x121314,{transparent:true,opacity:.65,depthWrite:false});
 const prints=mobile?[]:Array.from({length:34},()=>mesh(scene,shoe,0,0,0,.07,.005,.146,orb));
 const footprints=mobile?new T.InstancedMesh(new T.SphereGeometry(1,7,4),shoe,34):null;
 if(footprints){footprints.frustumCulled=false;footprints.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(footprints)}
 const ghost=group(scene);mesh(ghost,0x674036,0,1.1,0,.35,.47,.21,orb);mesh(ghost,0xcdab98,0,1.73,0,.17,.21,.17,orb);mesh(ghost,0x212324,0,.48,0,.35,.9,.16);
 const actors=new Map(),itemMeshes=new Map(),clothes=group(cam),handLamp=group(clothes,.238,-.232,-.47);
 function glove(o,x){
   let sleeve=mesh(o,0x2a343b,x,-.15,.185,.092,.091,.226,orb);sleeve.rotation.x=.58;
   mesh(o,0xc1896a,x,-.021,.03,.067,.067,.097,orb);
   for(let j=0;j<4;j++)mesh(o,0xd39872,x-.036,-.02,-.029+j*.027,.06,.021,.017,orb).rotation.z=.28;
   mesh(o,0xd19072,x-.054,.055,.046,.023,.025,.065,orb).rotation.x=.26
 }
 glove(handLamp,0);
 for(let [r,d,len] of [[.094,0,.235],[.126,-.13,.089],[.136,-.17,.029]])mesh(handLamp,0x293034,0,.02,d,r,len,r,barrel).rotation.x=PI/2;
 const head=mesh(handLamp,white,0,.02,-.19,.12,.02,.12,barrel);head.rotation.x=PI/2;
 clothes.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.renderOrder=5}});
 const mist=Array.from({length:5},()=>{let m=new T.Sprite(new T.SpriteMaterial({map:aura,color:0xbbd8e6,transparent:true,depthWrite:false}));cam.add(m);return m});
 const shadowMat=basic(0x000000,{map:aura,transparent:true,opacity:.79,depthWrite:false});
 function create(e){
    let a=e.kind===10?createStalker(T):[0,11].includes(e.kind)?createLatifov(T):(window.rival13?window.rival13(T,scene,e.kind):nightRunner(T,scene,e.kind%3));
    if(!a.root.parent)scene.add(a.root);a.root.scale.multiplyScalar(e.kind===11||e.kind===0?1.32:1);
    a.root.traverse(m=>{if(m.isMesh){m.castShadow=!m.material?.transparent;m.receiveShadow=true}});
    const blob=mesh(scene,shadowMat,0,.032,0,1.7,1.65,1,quad);blob.rotation.x=-PI/2;
    actors.set(e,{a,blob});return {a,blob}
 }
 const tv=new T.PerspectiveCamera(60,1,.08,60),glassCam=new T.PerspectiveCamera(70,1.4,.05,47);
 const mirrorRT=new T.WebGLRenderTarget(280,200),lip=group(cam,-.224,-.095,-.5);
 const glassBack=mesh(lip,0x41332c,0,0,0,.247,.189,.019);mesh(lip,0x613f29,0,-.14,0,.025,.147,.024);
 mesh(lip,basic(0xffffff,{map:mirrorRT.texture,side:T.DoubleSide}),0,0,.012,-.225,.158,1,quad);glove(lip,0);lip.children.slice(3).forEach(o=>o.position.y-=.196);
 lip.traverse(o=>o.castShadow=false);lip.visible=false;
 const reflection=nightRunner(T,scene,2);reflection.root.visible=false;
 const paper=plate(scene,'ТЫ ТАМ НАДОЛГО?',0,0,0,1.05,.47,'#dcd7ad','#212024');
 function draw({t,dt,walking,hidden,sneak,watch,mirror,uv:on,mCam,decoy,torch,stamp,lightOff,flash,smoke,panic,flood,confront,frameWanted}){
   const a=innerWidth/innerHeight,bob=document.getElementById('sway').checked?min(1,walking/4):0;
   const height=hidden?1.4:sneak?1.09:1.64;
   cam.aspect=a;cam.fov=(a<1?79:68)+(watch?12:0);cam.updateProjectionMatrix();
   cam.position.set(p.x,height+sin(t*12)*.032*bob,p.z);
   cam.rotation.set(p.pitch,-p.yaw,watch?sin(t*7)*.026*bob:0,'YXZ');
   const enemy=enemies[1];paper.visible=mCam&&confront>4;
   if(mCam){
     tv.aspect=a;tv.updateProjectionMatrix();tv.position.set(enemy.x+sin(enemy.angle)*1.65,1.94,enemy.z+cos(enemy.angle)*1.65);tv.lookAt(enemy.x,1.42,enemy.z);
     paper.position.set(enemy.x+sin(enemy.angle)*.52,1.29,enemy.z+cos(enemy.angle)*.52);paper.rotation.y=enemy.angle
   }
   camera=mCam?tv:cam;
   if(mobile)prepare(camera,frustum);
   // The small hand mirror needs a second scene pass. Cache that texture
   // between refreshes on touch, always updating when opened or captured.
   if(!mirror||mCam)lastMirror=-Infinity;
   refreshMirror=!!(mirror&&!mCam&&(!mobile||frameWanted||t-lastMirror>=.063));
   if(refreshMirror){
     lastMirror=t;
     glassCam.position.copy(cam.position);glassCam.translateX(-.38);glassCam.rotation.set(0,-p.yaw+PI+.33,0,'YXZ');
     glassCam.position.x+=sin(p.yaw)*1.08;glassCam.position.z-=cos(p.yaw)*1.08;
     if(mobile)prepare(glassCam,rear)
   }
   if(mobile)for(const {x,z,flare,pool} of flares){
     flare.visible=visible(x,z,1.45);pool.visible=visible(x,z,3.94)
   }
   handLamp.position.set(min(.244,a*.262)+sin(t*6)*.022*bob,-.248+sin(t*12)*.015*bob,-.469);
   handLamp.rotation.x=.04+cos(t*3)*.023;clothes.visible=!hidden&&!mCam;
   for(let [j,m] of mist.entries()){const f=(t*.42+j*.066)%1;m.visible=!mCam&&f<.45&&[1,2,4,7,8].includes(n);m.scale.setScalar(.05+f*.42);m.material.opacity=.24*max(0,sin(f*6.92));m.position.set(-.07+f*.2,-.18+f*.38,-.16-f*.8)}
   const storm=t%18,bolt=document.getElementById('flash').checked&&((storm>12&&storm<12.15)||(storm>12.26&&storm<12.39));
   const darkness=lightOff||s.flags[1],gain=Number(document.getElementById('brightness').value)||1;
   ambient.intensity=(darkness?(s.flags[1]?.055:.14):.92)*gain;sky.intensity=bolt?.95:darkness?.035:.32;
   lamp.intensity=torch&&!hidden?22*gain:0;lamp.color.set(on?0xab5bff:({ice:0xa0e6ff,gold:0xffb352,rose:0xff5151})[data.lamp]||0xffefd6);
   fill.intensity=flash?10:torch?1.52:darkness?.12:.42;
   fluores.color.set(darkness?0x293130:bolt?0xffffff:0xb6dfde);
   scene.fog.density=smoke?.22:panic?.12:darkness?.073:.043;
   for(let a of gates){
     a.mesh.position.y+=(a.closed?0-a.mesh.position.y:3.72-a.mesh.position.y)*min(1,dt*9);
     if(mobile)a.mesh.visible=a.mesh.position.y<3.66&&visible(a.x,a.z,1.35)
   }
   for(let v of pts){
    if(!ptsMesh.has(v))station(v);const {m,tag}=ptsMesh.get(v);m.visible=!v.got&&(!v.secret||on)&&v!==hidden;
    if(v.i===I(p)&&!hidden&&hypot(v.x-p.x,v.z-p.z)<.92)m.visible=false;
    if(m.visible&&mobile)m.visible=visible(v.x,v.z,1.25);
    if(m.visible)tag.rotation.y=Math.atan2(p.x-v.x,p.z-v.z)
   }
   for(let e of enemies){
     const {a,blob}=actors.get(e)||create(e);
     const fallen=e.freeze>t||e.fake>t;
     a.root.visible=blob.visible=!e.out&&!(e.kind===11&&hypot(e.x-p.x,e.z-p.z)<.88)&&visible(e.x,e.z,fallen?3.5:2.1);
     if(!a.root.visible)continue;
     blob.position.set(e.x,.03,e.z);if(a.pose)a.pose(e,t,e.speed>.1&&!fallen);
     else{a.root.position.set(e.x,0,e.z);a.root.rotation.y=e.angle;
       if(e.kind===10){a.step(t,dt,e.speed,e.chase,0,fallen?1:0);a.knock(-1)}
       else a.step(t,dt,e.speed,e.kick&&t-e.kick<1?t-e.kick:-1)
     }
     a.root.rotation.x=fallen?(e.fall>t||e.fake>t?1.45:.34):0;
     if(a.root.rotation.x>1)a.root.position.y=.26
   }
   const h=hero();
   if(footprints)footprints.count=0;
   for(let i=0;i<34;i++){
    let m=footprints?tmp:prints[i],step=steps[i];
    if(i>=27&&h)step={x:h.x-sin(h.angle)*.27*(i-26),z:h.z-cos(h.angle)*.27*(i-26),yaw:h.angle,until:t+.1};
    m.visible=!!step&&step.until>t;
    if(m.visible){
      m.position.set(step.x+(i%2?.1:-.1),.027,step.z);m.rotation.y=-step.yaw;
      if(footprints){m.scale.set(.07,.005,.146);m.updateMatrix();footprints.setMatrixAt(footprints.count++,m.matrix)}
    }
   }
   if(footprints){
     footprints.visible=footprints.count>0;
     if(footprints.visible)footprints.instanceMatrix.needsUpdate=true
   }
   for(let a of traps){
     if(!a.mesh){let h=a.mesh=group(scene,a.x,0,a.z);if(a.type===6){mesh(h,'wood',0,.84,0,1.43,1.7,.09);mesh(h,handle,.54,1,.05,.12,.07,.12)}else{mesh(h,a.type===8?0xb5c6c5:warm,0,.073,0,1.7,.05,.04);for(let j=-1;j<2;j++)mesh(h,'metal',j*.18,.12,0,.119,.23,.119,barrel)}}
     a.mesh.visible=a.until>t&&hypot(a.x-p.x,a.z-p.z)>.58
   }
   ghost.visible=!!decoy&&decoy.until>t&&hypot(decoy.x-p.x,decoy.z-p.z)>.58;if(ghost.visible)ghost.position.set(decoy.x,0,decoy.z);
   uv.visible=on;water.visible=flood>0;water.position.y=flood*1.72+sin(t*1.6)*.025;
   if(n===5)cat.children[1].rotation.y=.34*sin(t*2);if(typeof furniture==='function')furniture(t,mobile?visible:null);
   if(rain.visible){for(let j=1;j<fall.length;j+=3){fall[j]-=dt*3.1;if(fall[j]<1)fall[j]+=2.45}dropGeo.attributes.position.needsUpdate=true}
   silhouette.visible=windows.length>0&&t%11>7;
   if(silhouette.visible){let [x,z,r]=windows[Math.floor(t/11+1)%windows.length];silhouette.position.set(x,0,z);silhouette.rotation.y=r}
   lip.visible=false;
   if(refreshMirror){
      reflection.pose({...p,angle:PI-p.yaw},t,walking>0);
      clothes.visible=false;R.setRenderTarget(mirrorRT);R.render(scene,glassCam);reflection.root.visible=false;
      clothes.visible=true
   }
   if(mirror&&!mCam){lip.visible=true;lip.position.x=-min(a*.22,.224)}
   R.setRenderTarget(null);R.render(scene,camera)
 }
 function dispose(){
   R.setRenderTarget(null);if(R.shadowMap)R.shadowMap.enabled=oldShadow;
   let all=new Set([box,quad,orb,barrel,mirrorRT,aura,skyMat,nightWin,glass,...mats.values()]);
   scene.traverse(m=>{if(m.isInstancedMesh||m.isLight)all.add(m);if(m.geometry)all.add(m.geometry);if(m.material){for(let v of [m.material].flat()){all.add(v);for(let a of Object.values(v))if(a?.isTexture&&!shared.has(a))all.add(a)}}});
   for(let v of all)v?.dispose?.();
   R.renderLists?.dispose()
 }
 return {draw,dispose}
}
