'use strict';
// Loose objects are kept apart from static level meshes. Only the current
// floor and the effects actually in use are submitted to the renderer.
function nightProps(T,scene){
 const group=new T.Group();scene.add(group);
 const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(.5,.5,1,14);
 const paints=new Map();
 function part(host,col,x,y,z,w,h,d,rad=0,geo=cube){
   if(!paints.has(col))paints.set(col,new T.MeshPhongMaterial({color:col,shininess:16,specular:0x171b1c}));
   const a=new T.Mesh(geo,paints.get(col));a.position.set(x,y,z);a.scale.set(w,h,d);a.rotation.z=rad;host.add(a);return a
 }
 const metal=0x32383a,white=0xe6e1d1,wood=0x855640,red=0xc63223;
 function root(point){
   const g=new T.Group();g.position.set(point.x,0,point.z);point.mesh=g;return g
 }
 function pickup(v){
   const g=root(v);
   if(v.kind==='med'){
     part(g,0x296958,0,.26,0,.48,.35,.184);
     part(g,0x1b2b25,0,.46,0,.22,.076,.085);
     for(const z of [-.097,.097]){
       part(g,white,0,.25,z,.21,.062,.015);part(g,white,0,.25,z,.062,.21,.015)
     }
   }else if(v.kind==='foam'){
     part(g,red,0,.36,0,.25,.66,.25,0,cylinder);
     part(g,metal,0,.72,0,.18,.1,.19,0,cylinder);
     part(g,white,0,.46,0,.258,.225,.258,0,cylinder);
     part(g,metal,.1,.81,0,.32,.042,.058,.13);
     part(g,metal,-.18,.59,0,.035,.43,.042,.25);
     part(g,0xe29d33,0,.742,.101,.091,.085,.023)
   }else if(v.kind==='shock'){
     part(g,metal,0,.26,0,.218,.36,.15);
     part(g,0x2764a1,0,.29,0,.23,.09,.16);
     for(const s of [-1,1])part(g,white,s*.065,.481,0,.037,.119,.047);
   }else{
     for(let i=0;i<4;i++)part(g,wood,0,.1+i*.068,0,.83,.063,.21);
     for(const s of [-1,1])part(g,metal,s*.26,.20,0,.062,.28,.22);
   }
   const tint={med:0x70ffbd,foam:0xff8258,shock:0x7ccaff,board:0xffcf82}[v.kind];
   const mark=new T.Mesh(new T.OctahedronGeometry(.076),new T.MeshBasicMaterial({color:tint}));
   mark.position.y=v.kind==='foam'?1.11:.79;g.add(mark);
   v.mark=mark;
 }
 function barrier(v){
   const g=root(v);
   if(v.axis==='z')g.rotation.y=Math.PI/2;
   const w=v.w||2.35;
   for(const s of [-1,1]){
     part(g,wood,.0,1.14,.097*s,w*1.07,.19,.09,s*Math.atan(.89/w));
     part(g,metal,s*w*.42,1.53,.1*s,.053,.062,.15)
   }
   part(g,0x9a6d44,0,.51,0,w,.162,.09);
   part(g,0xcea54d,0,1.17,.16,.28,.234,.024)
 }
 function bench(v){
   const g=root(v);g.rotation.y=.31;
   part(g,0x725642,0,.74,0,1.23,.12,.66);
   for(const x of [-.48,.48])for(const z of [-.21,.21])part(g,metal,x,.36,z,.051,.74,.051);
   part(g,0x4e3b2b,0,.52,-.216,1.05,.32,.043);
   part(g,0x6d1b14,.25,.84,.05,.3,.06,.24)
 }
 const smoke=new T.BufferGeometry(),pts=new Float32Array(210*3),buf=new T.BufferAttribute(pts,3);smoke.setAttribute('position',buf);
 const mist=new T.Points(smoke,new T.PointsMaterial({color:0xeaefdf,transparent:true,size:.17,depthWrite:false,opacity:.73}));
 mist.frustumCulled=false;mist.visible=false;scene.add(mist);
 let spray=0,src;
 function fire(p){src={...p};spray=1.6}
 function update(t,dt,props,visible){
   group.visible=visible;
   if(visible)for(const v of props){
     const g=v.mesh;if(!g)continue;
     if(v.type==='pickup'){
       g.visible=!v.got;g.position.y=.075+.034*Math.sin(t*2.7+v.x);g.rotation.y=t*1.07;
       v.mark.scale.setScalar(1+.22*Math.sin(t*4.4))
     }else if(v.type==='door'){
       g.visible=!!v.sealed||v.fall<1;
       g.rotation.x=v.sealed?.013*Math.sin(t*37)*(v.push>0?1:0):Math.min(1,v.fall)*1.54;
       if(!v.sealed)v.fall+=dt*1.9;
       g.position.y=v.sealed?0:Math.min(.18,v.fall*.32)
     }else if(v.type==='desk'){
       v.fall=Math.min(1,v.fall+(v.tipped?dt*2.7:0));
       g.rotation.x=v.fall*1.51;g.position.y=v.fall*.34;
     }
   }
   spray-=dt;mist.visible=visible&&spray>0;
   if(mist.visible){
     const age=1.6-spray,s=Math.sin(src.yaw),c=Math.cos(src.yaw);
     mist.material.opacity=Math.min(.87,spray*.8);
     for(let i=0;i<210;i++){
       let d=.25+Math.min(i*.027,age*10)*(1+.1*Math.sin(i)),w=.13+d*.19;
       const side=w*Math.sin(16*i+t)*Math.cos(i*13.9);
       buf.setXYZ(i,src.x+s*d+c*side,1.34+.87*w*Math.cos(23*i+t)-age*.28,src.z-c*d+s*side)
     }
     buf.needsUpdate=true
   }
 }
 function show(points){
   group.clear();spray=0;mist.visible=false;
   for(const v of points){
     if(!v.mesh){
      if(v.type==='pickup')pickup(v);
      if(v.type==='door')barrier(v);
      if(v.type==='desk')bench(v);
      if(v.mesh)K13Perf.batch(T,v.mesh)
     }
     if(v.mesh)group.add(v.mesh)
   }
 }
 return {update,show,fire,group}
}
// Light-weight track-suited students. Each is built once, including a
// separate pose at the shoulders, knees, elbows and ankles.
function nightRunner(T,scene,index){
 const root=new T.Group();scene.add(root);root.visible=false;
 const color=[0x3e847e,0x9b472b,0x4863a2][index];
 const cloth=new T.MeshLambertMaterial({color}),boot=new T.MeshLambertMaterial({color:0x181b1e}),skin=new T.MeshLambertMaterial({color:[0xb27a60,0xe4b48b,0xc0866d][index]}),stripe=new T.MeshLambertMaterial({color:0xf5ebdf});
 const unit=new T.SphereGeometry(1,10,8);
 function part(o,m,x,y,z,w,h,d){
   const a=new T.Mesh(unit,m);a.scale.set(w,h,d);a.position.set(x,y,z);o.add(a);return a
 }
 function joint(o,x,y,z){const g=new T.Group();g.position.set(x,y,z);o.add(g);return g}
 const body=joint(root,0,.89,0);
 part(body,cloth,0,.31,0,.248,.42,.18);part(body,boot,0,.0,0,.178,.14,.133);
 part(body,skin,0,.81,.065,.139,.182,.148);part(body,boot,0,.914,.026,.153,.11,.159);
 part(body,skin,0,.79,.193,.032,.039,.037);
 part(body,boot,0,.382,-.117,.18,.286,.113);
 part(body,stripe,0,.42,-.223,.13,.024,.012);
 const legs=[];
 for(const s of [-1,1]){
   const leg=joint(body,.104*s,0,0),shin=joint(leg,0,-.416,0),arm=joint(body,.206*s,.521,0);
   part(leg,boot,0,-.197,0,.085,.264,.098);part(shin,boot,0,-.189,0,.072,.237,.081);
   part(shin,stripe,0,-.387,.036,.083,.061,.159);
   part(arm,cloth,.035*s,-.136,0,.086,.221,.092);
   part(arm,cloth,.036*s,-.35,.124,.067,.196,.074).rotation.x=-.96;
   part(arm,skin,.035*s,-.461,.271,.056,.076,.068);
   part(body,boot,.059*s,.838,.193,.018,.012,.014);
   legs.push({leg,shin,arm,s})
 }
 return {root,pose(v,t,moving){
   root.visible=!!v;if(!v)return;
   root.position.set(v.x,0,v.z);root.rotation.y=v.angle;
   body.rotation.x=moving?.24:.042;
   body.position.y=.914+(moving?.045*Math.cos(t*23):.01*Math.sin(t*3));
   for(const {leg,shin,arm,s} of legs){
     const a=t*11.5+s*1.57;
     leg.rotation.x=moving?.75*Math.sin(a)-.23:s*.08;
     shin.rotation.x=moving?.18+.95*Math.max(0,Math.sin(a+.92)):.1;
     arm.rotation.x=moving?-.84*Math.sin(a):.08
   }
 }}
}
