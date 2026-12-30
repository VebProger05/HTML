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
   if(!clear(at(advance-1.92),at(advance+3.81),.84,false))continue;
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
 const near=nav.N.filter(v=>v&&delta(v)<144&&valid(v.x,v.z,.92)).sort((a,b)=>delta(a)-delta(b));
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
   if(q.flight>2.65&&q.widthView>2.6||++tries>=5)break
 }
 if(!q){
    const corridor={x:0,z:0,angle:e.angle};q=planRescue(corridor,valid,clear);
 }
 return q
}

function createRescue(T,scene,cam,valid,clear,nav,sound,actor){
 const {min,max,abs,sin,cos,PI,atan2,hypot}=Math;
 const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
 const mix=(a,b,t)=>a+(b-a)*t;
 const hero=createLatifov(T),root=hero.root;
 root.scale.setScalar(LATIFOV_SCALE);
 const duel=createDuel(T,scene,hero,actor,sound);
 const conversation=createConversation(T,cam,hero,LATIFOV_SCALE,follow=>{escort=follow;trail=[];repath=0});
 let escort=false,trail=[],repath=0,rest=0;
 const support=document.getElementById('help6');
 function arrive(p,join,n,e,cool=0){
   uses=n;escort=!!join;rest=cool;trail=[];repath=0;
   if(!join&&!e.down){display(e);return}
   const d=v=>Math.hypot(v.x-p.x,v.z-p.z);
   const spots=nav.N.filter(v=>v&&d(v)>2.6&&d(v)<5&&valid(v.x,v.z,.52)&&clear(p,v,.15));
   spots.sort((a,b)=>Math.abs(d(a)-3.4)-Math.abs(d(b)-3.4));
   const a=spots[0]||p;
   root.visible=waiting=true;waitTime=0;
   root.position.set(a.x,0,a.z);root.rotation.set(0,atan2(p.x-a.x,p.z-a.z),0);
   station={a:root.rotation.y-PI};hero.step(0,.01,0,-1);display(e)
 }
 function accompany(t,dt,p){
   const a=root.position,d=v=>hypot(a.x-v.x,a.z-v.z);
   if(d(p)<2.78&&clear(p,a))return lookAtPlayer(t,dt,p);
   repath-=dt;if(repath<=0||!trail.length){repath=.43;trail=nav.path(a,p)}
   while(trail.length>1&&(d(trail[0])<.17||clear(a,trail[1],.28,false)))trail.shift();
   if(!trail[0])return lookAtPlayer(t,dt,p);
   const v=trail[0],distance=d(v),s=min(distance,dt*(d(p)>7?7.2:4.3)),u=min(1,s/max(.001,distance));
   const turn=atan2(v.x-a.x,v.z-a.z)-root.rotation.y;
   root.rotation.y+=atan2(sin(turn),cos(turn))*min(1,dt*11);
   a.x+=u*(v.x-a.x);a.z+=u*(v.z-a.z);hero.step(t,dt,s/max(dt,.001)/LATIFOV_SCALE,-1)
 }
 const chatButton=document.getElementById('talk');
 let waiting=false,station,waitTime=0;
 function stopChat(){conversation.close();normalLens()}
 function available(){return waiting&&!shot&&!exitTrail&&root.visible}
 function startChat(onReturn,muted,guide){
   if(!available())return;
   let dir=escort?root.rotation.y:station.a+PI;
   const o=root.position;for(const offset of [0,.45,-.45,.9,-.9,1.35,-1.35,1.8,-1.8,2.4,-2.4,PI]){
     const a=dir+offset,c={x:o.x+sin(a)*2.7,z:o.z+cos(a)*2.7};
     if(clear(o,c,.18)&&valid(c.x,c.z,.16)){dir=a;break}
   }
   conversation.open(onReturn,muted,dir,guide);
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
 
 const usualNear=cam.near;
 function normalLens(){cam.near=usualNear;cam.fov=cam.aspect<1?78:68;cam.updateProjectionMatrix()}
 function reset(){
   escort=false;rest=0;trail=[];repath=0;support.hidden=true;
   root.rotation.set(0,0,0,'YXZ');
   duel.reset();shot=null;exitTrail=null;age=uses=leaving=impact=0;root.visible=specks.visible=false;
   document.body.classList.remove('cutaway');
   waiting=false;station=null;stopChat();
   stage.hidden=true;normalLens();display(null)
 }
 function display(e){
   const sec=e?.down?Math.ceil(e.stun):0;
   chatButton.hidden=!available();
   const hot=sec?'H':'E';chatButton.querySelector('kbd').textContent=hot;chatButton.setAttribute('aria-keyshortcuts',hot);
   const ready=!shot&&!sec&&rest<=0;
   button.disabled=!ready;
   button.classList.toggle('rest',sec>0);
   button.classList.toggle('soon',sec>0&&sec<=5);
   const next=rest>0?'ОТДЫХ · '+Math.ceil(rest)+' С':sec?'В НОКАУТЕ · '+sec+' С':'ЛАТИФОВ ПОМОГИ';
   if(title.textContent!==next)title.textContent=next;
   if(shot&&sec){label.removeAttribute('data-side');label.textContent='СМОТРИТЕЛЬ В НОКАУТЕ  /  '+sec+' С'}
 }
 function round(t){return t>=2.95&&t<6.45?1:t>=8.74&&t<12.50?2:t>=14.85&&t<18.12?3:0}
 function help(){
   const q=shot,n=round(age);if(!q||!n||q.saved===n)return;
   q.saved=n;q.aids++;q.power=q.aids>=2;q.flare=age;
   sound.effect('burst');if(q.aids===2){
     q.speak(8);
     const extra=min(1.05,max(0,q.clearance-1.82));
     q.clearance-=extra;q.flight+=extra;q.landing=q.at(q.advance-q.flight)
   }
   updateBadge(q)
 }
 function updateBadge(q){
   const n=round(age),enabled=n&&n!==q.saved;
   support.hidden=age>19.65;support.disabled=!enabled;
   support.classList.toggle('ready',!!enabled);
   support.textContent=enabled?(document.body.classList.contains('touch')?'':'[ Q ]  ')+'Помочь вспышкой  ·  '+q.aids+'/3':q.power?'Гнев горца  ·  '+q.aids+'/3':q.aids?'Вспышка помогла  ·  '+q.aids+'/3':age>=18.12?(q.lost?'Беги!':'Финальный удар'):q.risk?'Латифов в опасности  ·  Жди сигнала':'Помоги Латифову  ·  Жди сигнала'
 }
 function enter(e,speak=()=>{}){
   if(shot||e.down||rest>0)return false;
   const q=selectRescue(e,valid,clear,nav);
   if(!q)return false;
   Object.assign(q,{variant:Math.floor(Math.random()*3),risk:Math.random()<.32,speak,aids:0,saved:0,flare:-2,power:false});
   speak(6);root.rotation.set(0,0,0,'YXZ');trail=[];repath=0;
   uses++;shot=q;age=0;waiting=false;impact=0;footstep=.04;
   const path=nav.path(e,q.foe);
   q.march=[{x:e.x,z:e.z},...path];q.distance=0;
   for(let j=1;j<q.march.length;j++)q.distance+=hypot(q.march[j].x-q.march[j-1].x,q.march[j].z-q.march[j-1].z);
   arrival=max(.58,q.len/7.6,min(.98,q.distance/4.5));
   exitTrail=null;oldAngle=e.angle;q.start={x:e.x,z:e.z};
   Object.assign(e,{speed:0,chase:false,knows:false,stun:0,focus:0,distract:0,check:0,memory:null,track:[]});
   root.visible=true;document.body.classList.add('cutaway');stage.hidden=false;
   updateBadge(q);duel.begin(q);sound.effect('assist');display(e);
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

 function update(t,dt,e,player,elapsed=dt){
   if(!shot){
     rest=max(0,rest-elapsed);
     if(waiting&&!e.down&&!escort){waiting=false;if(station.at)retreat(station);else root.visible=false}
     if(waiting&&escort)accompany(t,dt,player);
     else if(waiting)lookAtPlayer(t,dt,player);
     else runOut(t,dt,player);
     display(e);return false
   }
   const q=shot,prev=age;
   age+=max(0,elapsed);
   if(abs(age-DUEL_END)<1e-8)age=DUEL_END;
   if(prev<2.96&&age>=2.96)q.speak(7);
   q.lost=age>=18.12&&q.risk&&!q.aids;
   if(prev<18.51&&age>=18.51)q.speak(q.lost?9:14);
   updateBadge(q);
   const kick=age-DUEL_END+.70,run=min(1,age/arrival),pivot=smooth(min(1,age/.46));
   if(run<1){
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
   e.speed=run<1?q.distance/arrival:0;
   const v=q.at(q.advance+KICK_DISTANCE+q.len*(1-run));
   root.position.set(v.x,0,v.z);
   root.rotation.y=q.a+PI;
   const footPan=-q.sign*.60;
   if(age>=footstep&&run<1){sound.effect('heroStep',footPan);footstep+=.235}
   const contact=!q.lost&&prev<DUEL_END&&age>=DUEL_END;
   if(contact){
      Object.assign(e,{stun:max(0,30-(age-DUEL_END)),down:true,flight:q.flight,space:q.clearance,knows:false,check:0,speed:0,
        chase:false,memory:null,focus:0,distract:0,track:[],rethink:0});

   }
   const prior=impact;
   impact=e.down?30-e.stun:0;
   if(e.down){
     const progress=min(1,impact/.78);
     e.x=mix(q.foe.x,q.landing.x,progress);e.z=mix(q.foe.z,q.landing.z,progress);
     if(prior<.78&&impact>=.78)sound.effect('floor',q.sign*.61)
   }
   const pose=contact?.70:kick;
   hero.step(age,dt,run<1?q.len/arrival/LATIFOV_SCALE:0,q.lost||kick<0?-1:min(pose,1.38));
   puff(q,impact);
   duel.update(q,age,prev,dt,e,run,impact,cam,swoop.checked);display(e);
   if(kick>=1.99){
     support.hidden=true;
     if(q.lost){
       duel.reset();escort=waiting=root.visible=false;rest=35;shot=null;impact=0;
       e.stun=2.7;e.down=false;e.check=0;e.rethink=0;e.speed=0;
       root.rotation.set(0,0,0);specks.visible=false;
       document.body.classList.remove('cutaway');stage.hidden=true;normalLens();display(e);return false
     }
     duel.reset();station=q;waiting=true;waitTime=0;
     shot=null;impact=0;specks.visible=false;
     document.body.classList.remove('cutaway');stage.hidden=true;normalLens();
     display(e);
     return false
   }
   return true
 }
 reset();
 return {reset,update,enter,help,arrive,setNav(n){nav=n},get following(){return escort},get cooldown(){return rest},root,startChat,stopChat,conversation,available,get active(){return !!shot},get uses(){return uses}};
}
