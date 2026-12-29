'use strict';
// Pick a real stretch of floor and a camera on one side of it. Measure both
// directions so a pursuer right against a wall has room to turn and fall.
function planRescue(e,valid,clear){
 const {sin,cos,PI,min,max}=Math;
 let best=null;
 for(let n=0;n<24;n++){
   const a=n*PI/12,dx=sin(a),dz=cos(a);
   const at=(l,side=0)=>({x:e.x+dx*l+dz*side,z:e.z+dz*l-dx*side});
   function margin(dir,limit){
     let open=0;
     for(let x=.18;x<=limit;x+=.18){
       const v=at(x*dir);
       if(!valid(v.x,v.z,.28))break;
       open=x
     }
     return open;
   }
   const front=margin(1,6.4);
   if(front<1.86)continue;
   const back=margin(-1,2.35);
   const advance=min(.81,max(0,2.13-back),max(0,front-2.4));
   const foe=at(advance),plant=at(advance+1.26);
   const clearance=back+advance;
   if(!clear(foe,at(front),.245,false))continue;
   const width=valid(plant.x,plant.z,.52)&&valid(foe.x,foe.z,.434);
   for(const sign of [1,-1]){
     for(const along of [.16,-.55,1.36]){
       let widthView=0,eye;
       for(const w of [3.54,3.11,2.65,2.21,1.83,1.46,1.13]){
         const loc=at(advance+along,w*sign);
         if(valid(loc.x,loc.z,.15)&&clear(loc,foe,.097)&&clear(loc,plant,.097)){
           widthView=w;eye=loc;break
         }
       }
       if(!eye)continue;
       const start=at(front);
       const len=front-advance-1.26;
       const score=3*min(2.15,clearance)+1.2*min(3.8,len)+widthView*1.72+
           (width?1.45:0)+(clear(eye,start,.09)?1.15:0)+(along===.16?.46:0)+
           (sign===1?1.15:0)+.23*cos(a-e.angle)-advance*.42;
       if(!best||score>best.score)best={score,foe,eye,at,a,advance,sign,len,clearance,plant,widthView};
     }
   }
 }
 return best;
}
function createRescue(T,scene,cam,valid,clear,nav,sound){
 const {min,max,abs,sin,cos,PI,atan2,hypot}=Math;
 const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
 const mix=(a,b,t)=>a+(b-a)*t;
 const hero=createLatifov(T),root=hero.root;
 // The two short puffs share one geometry and are invisible outside the shot.
 const drift=new Float32Array(48*3),dust=new T.BufferGeometry();
 const grains=new T.BufferAttribute(drift,3);dust.setAttribute('position',grains);
 const specks=new T.Points(dust,new T.PointsMaterial({color:0xf4dcc0,transparent:true,depthWrite:false,size:.011}));
 specks.visible=false;specks.frustumCulled=false;scene.add(specks);
 function puff(q,age){
   const ground=age>=.535,u=ground?age-.535:age;
   specks.visible=u>0&&u<.44;
   if(!specks.visible)return;
   const center=q.at(q.advance+(ground?-min(.76,q.clearance*.36):.252));
   specks.material.opacity=.61*(1-u/.44);
   for(let j=0;j<48;j++){
    const a=2.39996*j,r=(.27+.77*(j%7)/6)*(ground?.12+u*1.35:.04+u);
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
 function normalLens(){fov(cam.aspect<1?78:68)}
 function reset(){
   shot=null;exitTrail=null;age=uses=leaving=impact=0;root.visible=specks.visible=false;
   document.body.classList.remove('cutaway');
   stage.hidden=true;normalLens();display(null)
 }
 function display(e){
   const sec=e?.down?Math.ceil(e.stun):0;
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
   uses++;shot=q;age=0;arrival=max(.33,q.len/5.5);impact=0;footstep=.04;
   exitTrail=null;oldAngle=e.angle;q.start={x:e.x,z:e.z};
   Object.assign(e,{speed:0,chase:false,knows:false,stun:0,focus:0,distract:0,check:0,memory:null,track:[]});
   root.visible=true;document.body.classList.add('cutaway');stage.hidden=false;
   sound.effect('assist');display(e);
   return true
 }
 function retreat(q){
   const start=q.plant,dir=q.at(q.advance+1.26+q.len*.90);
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
   hero.step(t,dt,speed,-1);
 }
 function direct(q,kick,run,dt){
   // A lateral view keeps the two silhouettes apart. Pull the lens back
   // for portrait screens and tight corridors, then follow the landing.
   const pass=smooth((kick-.70)/.71),pan=smooth(run);
   const height=1.21-.22*pan+.21*pass;
   const aiming=q.at(q.advance+mix(1.24,.63,pan)-.56*pass);
   const radius=q.widthView;
   const spread=max(1.34,1.33/cam.aspect);
   const extra=1+(1-pan)*.23+.15*pass;
   fov(min(128,max(47,2*180/PI*Math.atan(spread*extra/radius))));
   cam.position.set(q.eye.x,height,q.eye.z);
   cam.lookAt(aiming.x,1.025-.24*pass,aiming.z);
   if(swoop.checked){
     const thump=impact>0?Math.exp(-impact*8):0;
     cam.rotation.z+=q.sign*(.027*sin(age*2.66)+thump*.044*cos(impact*69));
     cam.position.y+=thump*.048*sin(impact*88)
   }
 }
 function update(t,dt,e,player){
   if(!shot){runOut(t,dt,player);display(e);return false}
   const q=shot;
   const prev=age-arrival;
   // Always render the contact pose, even when a slower screen skips it.
   age+=dt;
   const kick=age-arrival,run=min(1,age/arrival),pivot=smooth(min(1,age/.47));
   e.x=mix(q.start.x,q.foe.x,pivot);e.z=mix(q.start.z,q.foe.z,pivot);
   e.angle=oldAngle+atan2(sin(q.a-oldAngle),cos(q.a-oldAngle))*pivot;
   e.speed=0;
   const v=q.at(q.advance+1.26+q.len*(1-run));
   root.position.set(v.x,0,v.z);
   root.rotation.y=q.a+PI;
   const footPan=-q.sign*.6;
   if(age>=footstep&&kick<.04){sound.effect('heroStep',footPan);footstep+=.196}
   if(prev<.44&&kick>=.44)sound.effect('spin',footPan*.56);
   const contact=prev<.70&&kick>=.70;
   if(contact){
      Object.assign(e,{stun:30,down:true,space:q.clearance,knows:false,check:0,speed:0,
        chase:false,memory:null,focus:0,distract:0,track:[],rethink:0});
      sound.effect('impact',q.sign*.13)
   }
   if(prev<1.22&&kick>=1.22)sound.effect('floor',q.sign*.42);
   impact=e.down?30-e.stun+.001:0;
   const pose=contact?.70:kick;
   hero.step(t,dt,kick<0?q.len/arrival:0,kick<0?-1:min(pose,1.38));
   puff(q,impact);
   direct(q,kick,run,dt);display(e);
   if(kick>=1.56){
     retreat(q);shot=null;impact=0;specks.visible=false;
     document.body.classList.remove('cutaway');stage.hidden=true;normalLens();
     return false
   }
   return true
 }
 reset();
 return {reset,update,enter,root,get active(){return !!shot},get uses(){return uses}};
}
// A narrow bookshelf aisle may have no side view. Let the pursuer turn
// towards the nearest opening before the kick, without crossing a wall.
function selectRescue(e,valid,clear,nav){
 let q=planRescue({...e},valid,clear);
 if(q&&q.clearance>1.2&&q.widthView>=1.8)return q;
 const near=nav.N.filter(v=>v&&Math.abs(v.x-e.x)<4.8&&Math.abs(v.z-e.z)<4.8);
 const delta=v=>(v.x-e.x)**2+(v.z-e.z)**2;
 near.sort((a,b)=>delta(a)-delta(b));
 let tries=0;
 for(let v of near){
   if(!clear(e,v,.23,false))continue;
   const candidate=planRescue({...v,angle:e.angle},valid,clear);
   if(!candidate||!clear(e,candidate.foe,.235,false))continue;
   if(!q||candidate.score-delta(candidate.foe)*.66>q.score-delta(q.foe)*.66)q=candidate;
   if((q.clearance>=1.6&&q.widthView>=2.1)||++tries>=15)break
 }
 if(q)return q;
 for(const v of near){
   q=planRescue({...v,angle:e.angle},valid,clear);if(q)return q
 }
 return null
}
