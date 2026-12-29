'use strict';
// World-space dust, embers and eye reflections share one depth-tested batch.
// The particle clock only advances when the duel simulation advances.
function createDuelFX(T,scene){
 const {sin,cos,min,max,sqrt,PI}=Math,tau=PI*2;
 let seed=8146;
 function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const limit=176,geo=new T.BufferGeometry();
 function stream(name,size){
   const a=new T.BufferAttribute(new Float32Array(limit*4*size),size).setUsage(T.DynamicDrawUsage);
   geo.setAttribute(name,a);return a;
 }
 const position=stream('position',3),extent=stream('extent',2),tone=stream('tone',4),light=stream('lightMix',1);
 const index=[],uv=[];
 for(let i=0;i<limit*4;i+=4){
   index.push(i,i+1,i+2,i,i+2,i+3);
   uv.push(0,0,1,0,1,1,0,1)
 }
 geo.setIndex(index);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 // Bake an irregular edge for the dust plumes once. A second channel gives
 // a softer diffraction halo for the cornea and incandescent fragments.
 const N=64,cloud=new Float32Array(N*N),texels=new Uint8Array(N*N*4);
 for(let m=4;m<=32;m*=2){
   const noise=Float32Array.from({length:(m+1)**2},random);
   for(let j=0;j<N*N;j++){
     const x=(j%N)*m/N,y=(j>>6)*m/N,k=(x|0)+(y|0)*(m+1);
     const u=x%1,v=y%1;
     const a=noise[k]*(1-u)+noise[k+1]*u,b=noise[k+m+1]*(1-u)+noise[k+m+2]*u;
     cloud[j]+=(a*(1-v)+b*v-.5)*2/sqrt(m)
   }
 }
 for(let j=0;j<N*N;j++){
   const x=(j%N+.5)*2/N-1,y=((j>>6)+.5)*2/N-1,d=x*x+y*y,h=max(0,1-d);
   texels[4*j]=255*h*h*max(0,min(1,.62+cloud[j]));
   texels[4*j+1]=255*h*h/(1+8*d);
   texels[4*j+3]=255
 }
 const atlas=new T.DataTexture(texels,N,N);atlas.generateMipmaps=true;
 atlas.minFilter=T.LinearMipMapLinearFilter;atlas.magFilter=T.LinearFilter;atlas.needsUpdate=true;
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:true,premultipliedAlpha:true,
   uniforms:{atlas:{value:atlas}},
   vertexShader:`
    attribute vec2 extent;
    attribute vec4 tone;
    attribute float lightMix;
    varying vec4 tint;varying float glow;varying vec2 coord;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      v.xy+=extent;
      gl_Position=projectionMatrix*v;
      tint=tone;glow=lightMix;coord=uv;
    }`,
   fragmentShader:`
    uniform sampler2D atlas;
    varying vec4 tint;varying float glow;varying vec2 coord;
    void main(){
      vec2 shape=texture2D(atlas,coord).rg;
      float alpha=tint.a*mix(shape.r,shape.g,glow);
      gl_FragColor=vec4(tint.rgb*alpha,alpha*(1.-glow));
    }`
 });
 const mesh=new T.Mesh(geo,mat);mesh.name='Пепел';mesh.visible=false;
 mesh.frustumCulled=false;mesh.renderOrder=4;scene.add(mesh);
 let count=0,time=0;
 function puff(x,y,z,w,h,angle,r,g,b,alpha,glow=0){
   if(alpha<.002||count>=limit)return;
   const c=cos(angle),s=sin(angle);
   for(let j=0;j<4;j++){
     const dx=(j===0||j===3)?-w:w,dy=j<2?-h:h,k=count*4+j;
     position.setXYZ(k,x,y,z);extent.setXY(k,c*dx-s*dy,s*dx+c*dy);
     tone.setXYZW(k,r,g,b,alpha);light.setX(k,glow)
   }
   count++
 }
 const head=new T.Vector3(),base=new T.Vector3(),eyePoint=new T.Vector3();
 let lastHead=null,glints=null;
 function aura(actor,boost,rage){
   if(!actor||!actor.root.visible||boost<=0)return;
   if(lastHead!==actor.head){
     lastHead=actor.head;
     glints=lastHead.children.find(g=>g.isGroup&&g.children.length===2&&g.children.every(o=>o.renderOrder===2))
   }
   actor.head.getWorldPosition(head);
   const torso=actor.head.parent;
   if(torso&&torso!==actor.root)base.setFromMatrixPosition(torso.matrixWorld);
   else base.setFromMatrixPosition(actor.root.matrixWorld).lerp(head,.48);
   const size=.49+.51*boost;
   // Loose coils drift around the ribs. Keeping the crown clear preserves
   // the portrait even when the spine is on the floor during a throw.
   for(let j=0;j<42;j++){
     const ash=j>=13,phase=(j*.618034+time*(.54+.06*(j%5)+.12*rage))%1;
     const theta=j*2.39996+time*(.98+rage)+phase*1.3,dy=phase*(ash?1.32:.93)-.18;
     const radius=(.57+.063*(j%5)+.09*sin(theta*2.6))*size;
     const x=base.x+(head.x-base.x)*dy+cos(theta)*radius;
     const z=base.z+(head.z-base.z)*dy+sin(theta)*radius;
     const y=base.y+(head.y-base.y)*dy+.14*phase;
     const opacity=sin(PI*phase)*boost;
     if(ash){
       const w=.013+.006*(j%4);
       puff(x,y,z,w,w*(1.9+rage),sin(theta)*.32,.93,.125,.047,opacity*(.73+.26*rage),1)
     }else{
       puff(x,y,z,.32*size,.67*size,.34*sin(theta),.087+.105*rage,.012,.024,opacity*(.5+.23*rage));
       puff(x,y,z,.31*size,.44*size,.24*sin(theta),.62,.043,.012,opacity*(.24+.16*rage),1)
     }
   }
   if(!glints?.visible)return;
   const shine=boost*(.83+.08*sin(time*6.2)+.18*rage);
   for(const eye of glints.children){
     if(!eye.visible||eye.scale.y<.12)continue;
     // Follow the centre vertex of the moving, blinking corneal surface.
     const p=eye.geometry.attributes.position;
     eyePoint.fromBufferAttribute(p,p.count>>1);eyePoint.z+=.001;
     eye.localToWorld(eyePoint);
     const {x,y,z}=eyePoint,k=shine*eye.scale.y;
     puff(x,y,z,.087*size,.072*size,0,1,.031,.009,k*.78,1);
     puff(x,y,z,.031*size,.02*size,0,1,.32,.115,k,1)
   }
 }
 // Recycle a small ring of bursts, even if several events fall on one frame.
 const hits=Array.from({length:4},()=>({age:1,life:0}));
 let next=0;
 function hit(kind,point){
   const h=hits[next];next=(next+1)%hits.length;
   h.kind=kind;h.age=0;h.fresh=true;h.angle=random()*tau;
   h.life=kind==='slam'?.85:kind==='guard'?.32:kind==='grow'||kind==='shrink'?.79:.45;
   h.x=point.x;h.y=point.y;h.z=point.z
 }
 function burst(h){
   const {kind,x,y,z,age}=h,u=age/h.life;
   const floor=kind==='slam',guard=kind==='guard',change=kind==='grow'||kind==='shrink';
   const power=kind==='impact'?1.28:floor?1.58:guard?.74:1;
   const fade=(1-u)**1.62,flash=max(0,1-age/.135);
   if(change||guard||kind==='impact'){
     const a=(change?.34:guard?.43:.5)*flash;
     puff(x,y,z,1.08*power,.68*power,0,1,change?.1:.64,change?.045:.38,a,1)
   }
   for(let j=0;j<26;j++){
     const theta=h.angle+2.39996*j,dist=(.36+1.01*(j%7)/6)*power;
     const speed=1-(1-u)**1.7;
     const r=dist*(kind==='shrink'?1-u:.05+.95*speed);
     const dx=cos(theta)*r,dz=sin(theta)*r;
     if(j<9){
       const width=(.19+.57*speed)*power;
       const height=max(.075,y+(floor?.06:.33*sin(theta*3.7))*speed+u*.16);
       if(change)puff(x+dx,height,z+dz,width,width*1.36,theta,.19,.014,.026,fade*.56);
       else puff(x+dx,height,z+dz,width,width*(floor?.53:.84),floor?.14*sin(theta):theta,.66,.57,.45,fade*(floor?.47:.21));
     }else{
       const fragment=.017+(j%4)*.009;
       const lift=floor?(.6+2.15*(j%9)/8)*age:sin(theta*2.7)*speed;
       const height=y+lift-(change?-.6:4.905)*age*age;
       if(height<.013)continue;
       if(change)puff(x+dx,height,z+dz,fragment,fragment*2,theta,.92,.16,.04,fade,1);
       else puff(x+dx,height,z+dz,fragment,fragment*.76,theta,.95,.8,.58,fade*.85,.65)
     }
   }
 }
 function update(dt,actor,boost=0,rage=0){
   time+=dt;count=0;
   aura(actor,boost,rage);
   for(const h of hits)if(h.age<h.life){
     if(!h.fresh)h.age+=dt;
     h.fresh=false;
     if(h.age<h.life)burst(h)
   }
   mesh.visible=count>0;
   if(!mesh.visible)return;
   geo.setDrawRange(0,count*6);
   position.needsUpdate=extent.needsUpdate=tone.needsUpdate=light.needsUpdate=true
 }
 function reset(){
   mesh.visible=false;time=count=next=0;
   for(const h of hits)h.life=h.age=0;
   geo.setDrawRange(0,0)
 }
 return {update,hit,reset}
}
