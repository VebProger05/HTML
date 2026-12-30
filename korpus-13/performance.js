// One scheduler for the active WebGL view. World timers use elapsed time,
// independent of the number of images we present on 60/90/120 Hz screens.
window.K13Perf=(()=>{
 'use strict';
 const mobile=matchMedia('(pointer:coarse)').matches||
   (navigator.maxTouchPoints>0&&(navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)));
 if(mobile)document.documentElement.classList.add('k13-mobile');
 const interval=1000/30,initial=navigator.deviceMemory<=3 ? .68 : .82;
 let ceiling=initial,view='',due=0,previous=0,warm=0,count=0,total=0,good=0;
 let onScale=null,automatic=false;
 function reset(){
   view='';previous=due=count=total=good=0;warm=4
 }
 function configure(auto,resize){
   automatic=auto;onScale=resize;ceiling=initial;reset()
 }
 function tick(name,now,idleMs=0){
   if(document.hidden)return false;
   if(!mobile)return true;
   if(view!==name||now<previous){
     reset();view=name
   }
   if(now+1.5<due)return false;
   const step=idleMs||interval;
   // Maintain phase across quantised callbacks without issuing catch-up frames.
   due=due&&now-due<step*.48?due+step:now+step;
   const ms=now-previous;previous=now;
   if(idleMs||!automatic||!onScale)return true;
   if(warm>0){warm--;return true}
   // Ignore isolated stalls (scene compilation, switching tabs). Lower promptly
   // under sustained load, then require several smooth seconds before raising.
   total+=Math.min(ms,140);count++;
   if(count>=18||count>=8&&total>680){
     const avg=total/count,old=ceiling;
     good=avg<35.5?good+count:0;
     if(avg>43)ceiling=Math.max(.48,ceiling*(avg>58?.78:.89));
     else if(good>=150){ceiling=Math.min(1,ceiling+.055);good=0}
     total=count=0;
     if(old!==ceiling){warm=3;onScale()}
   }
   return true
 }
 function ratio(w,h){
   return Math.min(ceiling,Math.sqrt(360000/(w*h))*ceiling)
 }
 function texture(w,h,draw){
   const el=document.createElement('canvas'),s=mobile&&Math.max(w,h)>600 ? .5 : 1;
   el.width=Math.ceil(w*s);el.height=Math.ceil(h*s);
   const ctx=el.getContext('2d');ctx.scale(s,s);draw(ctx,w,h);
   return el
 }
 // No per-part animation within these groups. Keep dynamic children separate.
 function batch(T,root){
   if(!mobile)return;
   const buckets=new Map();
   for(const mesh of root.children){
     if(!mesh.isMesh||mesh.isInstancedMesh||mesh.material.transparent||Array.isArray(mesh.material))continue;
     const key=mesh.geometry.id+'/'+mesh.material.id;
     if(!buckets.has(key))buckets.set(key,[]);
     buckets.get(key).push(mesh)
   }
   for(const batch of buckets.values()){
     if(batch.length<2)continue;
     const m=new T.InstancedMesh(batch[0].geometry,batch[0].material,batch.length);
     batch.forEach((part,i)=>{part.updateMatrix();m.setMatrixAt(i,part.matrix);root.remove(part)});
     m.computeBoundingSphere?.();root.add(m)
   }
 }
 // A single solid wall must cover the entire object's projected bounds.
 // A centre ray alone would hide actors partway through a doorway.
 function behindWall(a,b,r,walls){
   if(!mobile||!walls)return false;
   for(const w of walls){
     const x=w.w<w.d;
     const along=x?b.x-a.x:b.z-a.z,edge=x?w.x-a.x:w.z-a.z;
     if(edge*along<=0||Math.abs(along)<=Math.abs(edge)+r)continue;
     const u=edge/along,side=x?b.z-a.z:b.x-a.x;
     const pad=r*u*(1+Math.abs(side)/(Math.abs(along)-r));
     if(Math.abs((x?a.z-w.z:a.x-w.x)+u*side)+pad<(x?w.d:w.w)*.5)return true
   }
   return false
 }
 document.addEventListener('visibilitychange',reset);
 return {mobile,configure,reset,tick,ratio,texture,batch,behindWall}
})();
