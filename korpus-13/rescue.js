'use strict';
// The measured idle heights of the two skeletons in metres.
const LATIFOV_SCALE=2.5*2.10004/1.90;
const KICK_DISTANCE=.975*LATIFOV_SCALE+.225;
function planRescue(e,valid,clear){
 const {sin,cos,PI,min,max,abs}=Math;
 let best=null;
 for(let n=0;n<24;n++){
   const a=n*PI/12,dx=sin(a),dz=cos(a);
   const at=(l,side=0)=>({x:e.x+dx*l+dz*side,z:e.z+dz*l-dx*side});
   function reach(dir,limit){
     let open=0;
     for(let x=.20;x<=limit;x+=.20){
       const v=at(x*dir);
       if(!valid(v.x,v.z,.284))break;
       open=x
     }
     return open;
   }
   const front=reach(1,11);
   if(front<KICK_DISTANCE+1.12)continue;
   const back=reach(-1,7.44);
   // He steps into the approaching kick. This also frees up the floor
   // behind him if he was standing with his back against a wall.
   const advance=min(2.84,max(0,5.15-back),max(0,front-KICK_DISTANCE-1.6));
   const foe=at(advance),plant=at(advance+KICK_DISTANCE);
   const runway=back+advance;
   if(runway<2.66||!clear(at(-back),at(front),.256,false))continue;
   const flight=min(5.2,runway-min(2.1,runway*.39));
   const clearance=runway-flight;
   const wide=valid(plant.x,plant.z,1.05);
   const length=min(6.7,front-advance-KICK_DISTANCE);
   const start=at(advance+KICK_DISTANCE+length);
   const landing=at(advance-flight);
   const midpoint=at(advance+.5*KICK_DISTANCE);
   const stepRoom=valid(plant.x,plant.z,.75)&&clear(start,plant,.60,false);
   const base=2*min(4.5,flight)+.64*min(5.15,length)+
      (wide?2.45:0)+(stepRoom?1.46:0)+.16*cos(a-e.angle)-advance*.39;
   for(const sign of [1,-1]){
     for(const along of [1.32,-.55,2.52]){
       let widthView=0,eye;
       for(const w of [6.8,5.7,4.76,4.1,3.54,2.85,2.18,1.70]){
         const loc=at(advance+along,w*sign);
         if(valid(loc.x,loc.z,.16)&&clear(loc,foe,.106)&&clear(loc,plant,.106)&&clear(loc,midpoint,.106)){
           widthView=w;eye=loc;break
         }
       }
       if(!eye)continue;
       const viewFlight=clear(eye,landing,.14);
       const score=base+.81*min(5.7,widthView)+
         (clear(eye,start,.09)?1.05:0)+(along===1.32?1.4:0)+
         (sign===1?1.29:0)+(viewFlight?2.48:0);
       if(!best||score>best.score)best={score,foe,eye,at,a,advance,sign,len:length,clearance,plant,widthView,flight,landing,along,viewFlight};
     }
   }
 }
 return best;
}
// If the starting position is in a narrow dead end, use the closest
// connected opening. Walk to it along the same collision grid as the chase.
function selectRescue(e,valid,clear,nav){
 let q=planRescue({...e},valid,clear);
 if(q&&q.flight>2.65&&q.widthView>2.6)return q;
 const delta=v=>(v.x-e.x)**2+(v.z-e.z)**2;
 const near=nav.N.filter(v=>v&&delta(v)<100&&valid(v.x,v.z,.46)).sort((a,b)=>delta(a)-delta(b));
 let tries=0,score=q?q.score-1.25*Math.sqrt(delta(q.foe)):-1e9;
 for(let i=0;i<near.length;i+=1+Math.floor(i/11)){
   const v=near[i];
   const candidate=planRescue({...v,angle:e.angle},valid,clear);
   if(!candidate)continue;
   const path=nav.path(e,candidate.foe);
   if(!path.length)continue;
   let d=0,u=e;for(const w of path){d+=Math.hypot(u.x-w.x,u.z-w.z);u=w}
   const rank=candidate.score-d*1.35;
   if(rank>score){q=candidate;score=rank}
   if(q.flight>2.65&&q.widthView>2.6||++tries>=9)break
 }
 if(!q){
    const corridor={x:0,z:0,angle:e.angle};q=planRescue(corridor,valid,clear);
 }
 return q
}

function createRescue(T,scene,cam,valid,clear,nav,sound){
 const {min,max,abs,sin,cos,PI,atan2,hypot}=Math;
 const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
 const mix=(a,b,t)=>a+(b-a)*t;
 const hero=createLatifov(T),root=hero.root;
 root.scale.setScalar(LATIFOV_SCALE);
 const conversation=createConversation(T,cam,hero,LATIFOV_SCALE);
 const chatButton=document.getElementById('talk');
 let waiting=false,station,waitTime=0;
 function stopChat(){conversation.close();normalLens()}
 function available(){return waiting&&!shot&&!exitTrail&&root.visible}
 function startChat(onReturn,muted){
   if(!available())return;
   conversation.open(onReturn,muted,station.a+PI);
 }
 function lookAtPlayer(t,dt,player){
   waitTime+=dt;
   const dir=atan2(player.x-root.position.x,player.z-root.position.z)-root.rotation.y;
   root.rotation.y+=atan2(sin(dir),cos(dir))*min(1,dt*6.8);
   hero.step(t,dt,0,-1);
   hero.social(t,0,min(1,waitTime/1.76))
 }
 // The two short puffs share one geometry and are invisible outside the shot.
 const drift=new Float32Array(48*3),dust=new T.BufferGeometry();
 const grains=new T.BufferAttribute(drift,3);dust.setAttribute('position',grains);
 const specks=new T.Points(dust,new T.PointsMaterial({color:0xf4dcc0,transparent:true,depthWrite:false,size:.011}));
 specks.visible=false;specks.frustumCulled=false;scene.add(specks);
 function puff(q,age){
   const ground=age>=.78,u=ground?age-.78:age;
   specks.visible=u>0&&u<.44;
   if(!specks.visible)return;
   const center=q.at(q.advance+(ground?-.16-q.flight:.252));
   specks.material.opacity=.61*(1-u/.44);
   for(let j=0;j<48;j++){
    const a=2.39996*j,r=(.27+.77*(j%7)/6)*(ground?.21+u*1.97:.04+u);
    const y=ground?.019+max(0,u*(1.78*(j%11)/10-4.55*u)):1.35+u*(2.2*(j%11)/10-.89-3.7*u);
    grains.setXYZ(j,center.x+r*cos(a),y,center.z+r*sin(a))
   }
   grains.needsUpdate=true
 }
 scene.add(root);root.visible=false;
 let shot,exitTrail,age=0,arrival,leaving=0,footstep=0;
 let oldAngle,impact=0,uses=0;
 const button=document.getElementById('assist'),title=button.querySelector('span');
 const label=document.getElementById('rescueTime');
 const stage=document.getElementById('cut');
 const swoop=document.getElementById('sway');
 function fov(value){if(cam.fov!==value){cam.fov=value;cam.updateProjectionMatrix()}}
 const usualNear=cam.near;
 function normalLens(){cam.near=usualNear;cam.fov=cam.aspect<1?78:68;cam.updateProjectionMatrix()}
 function reset(){
   shot=null;exitTrail=null;age=uses=leaving=impact=0;root.visible=specks.visible=false;
   document.body.classList.remove('cutaway');
   waiting=false;station=null;stopChat();
   stage.hidden=true;normalLens();display(null)
 }
 function display(e){
   const sec=e?.down?Math.ceil(e.stun):0;
   chatButton.hidden=!(sec&&available());
   const ready=!shot&&!sec;
   button.disabled=!ready;
   button.classList.toggle('rest',sec>0);
   button.classList.toggle('soon',sec>0&&sec<=5);
   const next=sec?'В НОКАУТЕ · '+sec+' С':'ЛАТИФОВ ПОМОГИ';
   if(title.textContent!==next)title.textContent=next;
   if(shot)label.textContent=sec?'СМОТРИТЕЛЬ В НОКАУТЕ  /  '+sec+' С':'ЛАТИФОВ ПОМОГИ';
 }
 function enter(e){
   if(shot||e.down)return false;
   const q=selectRescue(e,valid,clear,nav);
   if(!q)return false;
   uses++;shot=q;age=0;waiting=false;impact=0;footstep=.04;
   const path=nav.path(e,q.foe);
   q.march=[{x:e.x,z:e.z},...path];q.distance=0;
   for(let j=1;j<q.march.length;j++)q.distance+=hypot(q.march[j].x-q.march[j-1].x,q.march[j].z-q.march[j-1].z);
   arrival=max(.48,q.len/7.6,min(1.4,q.distance/3.6));
   exitTrail=null;oldAngle=e.angle;q.start={x:e.x,z:e.z};
   Object.assign(e,{speed:0,chase:false,knows:false,stun:0,focus:0,distract:0,check:0,memory:null,track:[]});
   root.visible=true;document.body.classList.add('cutaway');stage.hidden=false;
   sound.effect('assist');display(e);
   return true
 }
 function retreat(q){
   const start=q.plant,dir=q.at(q.advance+KICK_DISTANCE+q.len*.90);
   const far=nav.N.filter(v=>v&&hypot(v.x-start.x,v.z-start.z)>7)
    .sort((a,b)=>hypot(a.x-dir.x,a.z-dir.z)-hypot(b.x-dir.x,b.z-dir.z));
   let goal=far.find(v=>!clear(start,v))||far[0];
   exitTrail=goal?nav.path(dir,goal):[];exitTrail.unshift(dir);leaving=0;
 }
 function runOut(t,dt,player){
   if(!exitTrail)return;
   leaving+=dt;
   const v=root.position,goal=exitTrail[0];
   if(!goal||leaving>4.8){root.visible=false;exitTrail=null;return}
   const delta=atan2(goal.x-v.x,goal.z-v.z)-root.rotation.y;
   root.rotation.y+=atan2(sin(delta),cos(delta))*min(1,dt*18);
   const speed=5.5*smooth((leaving-.05)/.28);
   const d=hypot(goal.x-v.x,goal.z-v.z),k=min(1,speed*dt/max(.001,d));
   v.x+=k*(goal.x-v.x);v.z+=k*(goal.z-v.z);
   if(d<.08||k>=1)exitTrail.shift();
   if(leaving>.42&&!clear(v,player)&&hypot(v.x-player.x,v.z-player.z)>3.2){root.visible=false;exitTrail=null;return}
   hero.step(t,dt,speed/LATIFOV_SCALE,-1);
 }

 function direct(q,kick,run){
   const pan=smooth(run),land=smooth((kick-.71)/.83);
   const upper=smooth((kick-1.42)/.55);
   // Track the flying body and its landing, then let the player take over.
   const tracking=land*(1-.46*upper);
   const along=mix(2.35,KICK_DISTANCE*.49,pan)-tracking*(q.flight+.99);
   const height=2.44-.65*pan+1.14*land;
   const aim=q.at(q.advance+along);
   let pos=q.eye;
   // Truck the camera along the aisle when the entire move is clear.
   if(q.truck)pos=q.at(q.advance+q.along-tracking*q.truck,q.widthView*q.sign);
   const side=q.widthView;
   const gap=max(.42,side-.22);
   const spread=max(3.08+(1-pan)*.59-.78*tracking,(2.57+tracking*.34)/cam.aspect);
   if(side<3.54){
     // Slice away the foreground wall in tight corridors, like a film set.
     // The lens travels parallel to the action so the plane stays level.
     const distance=5.1;
     const focusY=2.61-.04*pan-1.31*tracking;
     const place=q.at(q.advance+along,distance*q.sign);
     cam.near=distance-min(side-.12,1.81);
     cam.fov=2*180/PI*Math.atan((spread+.38)/distance);
     cam.updateProjectionMatrix();
     cam.position.set(place.x,focusY,place.z);
     cam.lookAt(aim.x,focusY,aim.z);
   }else{
     fov(min(138,max(47,2*180/PI*Math.atan(spread/gap))));
     cam.position.set(pos.x,height,pos.z);
     cam.lookAt(aim.x,2.50-.04*pan-1.40*tracking,aim.z);
   }
   if(swoop.checked){
     const thump=impact>0?Math.exp(-impact*7):0;
     const bounce=impact>.78?Math.exp(-9*(impact-.78)):0;
     cam.rotation.z+=q.sign*(.024*sin(age*2.66)+thump*.057*cos(impact*69));
     cam.position.y+=(thump*.115+bounce*.061)*sin(impact*88)
   }
 }
 function update(t,dt,e,player){
   if(!shot){
     if(waiting&&!e.down){waiting=false;retreat(station)}
     if(waiting)lookAtPlayer(t,dt,player);
     else runOut(t,dt,player);
     display(e);return false
   }
   const q=shot,prev=age-arrival;age+=dt;
   const kick=age-arrival,run=min(1,age/arrival),pivot=smooth(min(1,age/.46));
   if(q.truck===undefined){
     q.truck=0;
     for(const delta of [q.flight+.92,q.flight*.77,q.flight*.4]){
       const next=q.at(q.advance+q.along-delta,q.widthView*q.sign);
       if(valid(next.x,next.z,.15)&&clear(q.eye,next,.12)&&clear(next,q.landing,.1)){
         q.truck=delta;break
       }
     }
   }
   if(kick<0){
     let left=q.distance*run;
     for(let j=1;j<q.march.length;j++){
       const a=q.march[j-1],b=q.march[j],d=hypot(a.x-b.x,a.z-b.z);
       if(left<=d||j===q.march.length-1){
         const f=d>0?min(1,left/d):1;
         e.x=mix(a.x,b.x,f);e.z=mix(a.z,b.z,f);break;
       }
       left-=d;
     }
   }else{e.x=q.foe.x;e.z=q.foe.z}
   e.angle=oldAngle+atan2(sin(q.a-oldAngle),cos(q.a-oldAngle))*pivot;
   e.speed=kick<0?q.distance/arrival:0;
   const v=q.at(q.advance+KICK_DISTANCE+q.len*(1-run));
   root.position.set(v.x,0,v.z);
   root.rotation.y=q.a+PI;
   const footPan=-q.sign*.60;
   if(age>=footstep&&kick<.04){sound.effect('heroStep',footPan);footstep+=.235}
   if(prev<.44&&kick>=.44)sound.effect('spin',footPan*.56);
   const contact=prev<.70&&kick>=.70;
   if(contact){
      Object.assign(e,{stun:30,down:true,flight:q.flight,space:q.clearance,knows:false,check:0,speed:0,
        chase:false,memory:null,focus:0,distract:0,track:[],rethink:0});
      sound.effect('impact',q.sign*.13)
   }
   const prior=impact;
   impact=e.down?30-e.stun:0;
   if(e.down){
     const progress=min(1,impact/.78);
     e.x=mix(q.foe.x,q.landing.x,progress);e.z=mix(q.foe.z,q.landing.z,progress);
     if(prior<.78&&impact>=.78)sound.effect('floor',q.sign*.61)
   }
   const pose=contact?.70:kick;
   hero.step(t,dt,kick<0?q.len/arrival/LATIFOV_SCALE:0,kick<0?-1:min(pose,1.38));
   puff(q,impact);
   direct(q,kick,run);display(e);
   if(kick>=1.99){
     station=q;waiting=true;waitTime=0;
     shot=null;impact=0;specks.visible=false;
     document.body.classList.remove('cutaway');stage.hidden=true;normalLens();
     display(e);
     return false
   }
   return true
 }
 reset();
 return {reset,update,enter,root,startChat,stopChat,conversation,available,get active(){return !!shot},get uses(){return uses}};
}
