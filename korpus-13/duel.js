'use strict';
// Fight in the same corridor as the chase. All cues use a single foreground
// clock, independent of animation frame rate. Positive z points at Latifov.
const DUEL_END=20;
function createDuel(T,scene,hero,guard,sound){
 const {abs,sin,cos,min,max,sqrt,PI}=Math;
 const fx=createDuelFX(T,scene);
 const mix=(a,b,u)=>a+(b-a)*u;
 function ramp(x,a,b){const u=max(0,min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
 const pulse=(t,a,b,c,d=b)=>ramp(t,a,b)*(1-ramp(t,d,c));
 const header=document.getElementById('versus'),clock=document.getElementById('fightClock');
 const label=document.getElementById('rescueTime');
 const hbar=document.getElementById('hbar'),vbar=document.getElementById('vbar');
 // Times, line of action, metre positions of both pelvis anchors. The
 // grappling exchanges use the very same anchors as the striking phases.
 const path=[
  [0,2.92,0],[1.68,2.92,0],[2.08,2.81,.06],[2.42,2.96,.14],[2.63,3.10,-.13],
  [2.91,2.93,-.1],[3.32,2.93,.48],[3.55,3.09,.61],[3.90,3.22,.84],
  [4.23,3.44,.78],[4.51,3.13,.77],[4.78,2.99,.53],[5.06,2.89,.32],
  [5.47,3.01,.14],[5.87,3.12,-.50],[6.26,2.91,-.32],[6.63,2.68,.17],
  [7.03,2.69,.67],[7.38,2.60,.79],[7.72,2.70,1.07],[8.17,3.20,1.40],
  [8.44,3.39,1.70],[8.83,3.13,1.42],[9.27,2.58,.11],[9.61,2.58,-.06],
  [10,2.78,-.31],[10.49,2.77,.16],[10.94,2.89,.28],[11.27,3.49,.28],
  [11.52,3.29,.49],[11.96,2.87,.42],[12.32,2.59,-.08],[12.62,2.63,.19],
  [13.03,2.20,.22],[13.31,1.99,.19],[13.80,1.58,.04],[14.25,2.22,.39],
  [14.58,2.66,.25],[15.18,3.02,-.05],[15.79,3.07,-.19],[16.29,3.19,-.37],
  [16.73,3.01,.57],[16.98,3.15,.88],[17.31,3.38,.96],[17.58,3.41,1.15],
  [17.91,3.12,.81],[18.24,2.79,.29],[18.66,2.99,-.12],[19.25,KICK_DISTANCE,0],[21,KICK_DISTANCE,0]
 ];
 // Captions name the fighter who has the initiative, not the eventual winner.
 const titles=[
  [0,0,'Сверхрост'],[1.69,1,'Прямой удар ногой'],[2.34,0,'Стальной блок'],
  [2.99,0,'Рывок  /  Двойка'],[4.41,1,'Гяку-цуки'],[5.09,1,'Маваси-гэри'],
  [6.22,0,'Проход в одну ногу'],[7.62,0,'Сбивание на колено'],[8.63,1,'Защита  /  Отброс ног'],
  [10.27,0,'Ёко-гэри'],[11.53,1,'Встречный удар'],[12.42,1,'Проход в две ноги'],
  [13.55,1,'Перевод в партер'],[15.33,0,'Второе дыхание'],[16.35,0,'Шквал ударов'],
  [17.64,1,'Блок и контрудар'],[18.48,0,'Сверхрост иссяк'],[19.22,1,'Удар с разворота']
 ];
 // [second, sound, contact on the line, height, damage to hero, damage to guard]
 const cues=[
  [.32,'grow',0,1.4],[1.61,'scuff',2.9,.05],[2.21,'dash',1.9,2.72],
  [2.42,'guard',1.16,2.96,0,4],[2.73,'scuff',.14,.08],[3.11,'dash',.54,2.74],
  [3.32,'body',2.11,3.20,13],[3.73,'dash',1.4,3.70],[3.90,'body',2.48,3.87,16],
  [4.18,'scuff',3.31,.1],[4.59,'dash',1.91,3.2],[4.78,'body',1.22,3.33,0,11],
  [5.24,'dash',1.75,3.23],[5.47,'body',.64,3.23,0,18],[5.99,'scuff',-.34,.11],
  [6.60,'dash',.43,1.38],[7.03,'clinch',1.78,1.33],[7.82,'scuff',2.87,.08],
  [8.17,'slam',3.18,.1,17],[8.87,'clinch',2.03,1.7],[9.27,'slam',1.1,.12,0,14],
  [10.08,'scuff',-.18,.1],[10.76,'dash',1.65,3.16],[10.94,'body',2.28,3.29,19],
  [11.30,'scuff',3.22,.13],[11.81,'dash',1.76,3.38],[11.96,'body',.93,3.63,0,10],
  [12.69,'dash',2.30,1.67],[13.03,'clinch',.97,1.21],[13.90,'dash',.27,1.96],
  [14.25,'slam',-.56,.1,0,20],[14.59,'scuff',.09,.12],[15.65,'scuff',-.17,.13],
  [16.50,'dash',.27,3.26],[16.73,'body',2.38,3.42,14],[16.99,'dash',1.48,3.52],
  [17.31,'guard',2.56,3.78,7],[17.91,'guard',2.09,3.60,3],[18.24,'body',1.07,3.58,0,16],
  [18.43,'shrink',.18,2.25],[19.74,'spin',2,1.4],[20,'impact',.23,1.53,0,7]
 ];
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
 const down=new T.Vector3(0,-1,0),target=V(),bend=V(),axis=V(),a=V(),b=V(),u=V();
 const qa=Q(),qb=Q(),qc=Q(),qd=Q();
 // Analytic two-link chains. Ankles and wrists are given in the unscaled
 // actor's space, so targets stay put during torso rolls and shoulder turns.
 function solve(base,first,second,tip,goal,pole,blend,pitch,yaw,roll,glove){
   const upper=-second.position.y,lower=-tip.position.y;
   a.copy(first.position).applyQuaternion(base.quaternion);
   if(base.parent===hero.rig.hip||base.parent===guard.rig.hip)a.add(base.parent.position);
   else a.add(base.position);
   axis.subVectors(goal,a);
   const length=max(.00001,axis.length());axis.multiplyScalar(1/length);
   const d=max(abs(upper-lower)+.0001,min(upper+lower-.00001,length));
   const along=(upper*upper-lower*lower+d*d)/(2*d);
   const offset=sqrt(max(0,upper*upper-along*along));
   pole.addScaledVector(axis,-pole.dot(axis)).normalize();
   b.copy(axis).multiplyScalar(along).addScaledVector(pole,offset);
   u.copy(axis).multiplyScalar(d).sub(b).normalize();b.normalize();
   qa.setFromUnitVectors(down,b);qb.setFromUnitVectors(down,u);
   qc.copy(base.quaternion).invert().multiply(qa);
   first.quaternion.slerp(qc,blend);
   qc.copy(qa).invert().multiply(qb);second.quaternion.slerp(qc,blend);
   qd.setFromEuler(orient.set(pitch,yaw,roll,'YXZ'));
   if(!glove)qd.premultiply(qb.invert());
   tip.quaternion.slerp(qd,blend)
 }
 const orient=new T.Euler();
 function at(t){
   let i=1;while(i<path.length-1&&path[i][0]<t)i++;
   const a=path[i-1],b=path[i],k=ramp(t,a[0],b[0]);
   return [mix(a[1],b[1],k),mix(a[2],b[2],k)]
 }
 const glow=new T.PointLight(0xffbf60,0,9,1.8);glow.visible=false;scene.add(glow);
 function hud(t,sign,q){
   const remaining=max(0,Math.ceil(DUEL_END-t));
   const reading='00:'+String(remaining).padStart(2,'0');
   if(clock.textContent!==reading)clock.textContent=reading;
   if(header.classList.contains('swap')!==(sign<0))header.classList.toggle('swap',sign<0);
   let action=titles[0];for(const event of titles){if(t<event[0])break;action=event}
   if(t>=12.42&&t<15.33&&q.variant)action=[0,1,q.variant===1?'Бросок через бедро':'Бросок прогибом'];
   if(t>=2.99&&t<4.4&&q.variant===1)action=[0,0,'Удар ногой в сторону'];
   if(t>5.09&&t<6.2&&q.variant===2)action=[0,1,'Повторный прямой'];
   if(q.power&&t>17.61)action=[0,1,'Гнев горца'];
   if(q.lost)action=[0,0,t>=20?'Латифов повержен':'Контратака'];
   const title=(action[1]?'Латифов':'Смотритель')+'  /  '+action[2];
   if((t<DUEL_END||q.lost)&&label.textContent!==title){label.textContent=title;label.dataset.side=action[1]?'ally':'foe'}
   let h=100,v=100;for(const [sec,,,,heroHit,foeHit] of cues){
     if(t<sec)break;h-=heroHit||0;v-=foeHit||0
   }
   if(q.lost){h=t>=20?0:11;v=23}
   else h=min(100,h+q.aids*9);
   hbar.style.transform='scaleX('+max(0,h/100)+')';
   vbar.style.transform='scaleX('+max(0,v/100)+')'
 }
 let shake=0;
 function effects(prev,t,q,dt){
   const boost=ramp(t,.33,1.61)*(1-ramp(t,q.lost?20.09:18.43,q.lost?21.19:19.29));
   const rage=max(pulse(t,2.84,3.2,4.4,3.84),pulse(t,6.17,6.8,8.48,8.1),pulse(t,15.46,16.3,18.39,17.92));
   guard.root.scale.setScalar(1+boost*1.15);
   shake*=Math.exp(-dt*12);
   for(const [second,kind,pos,y] of cues){
     if(prev>=second||t<second||t-second>.27&&kind!=='impact')continue;
     if(q.lost&&second>=18.43){
       if(second===20){sound.effect('slam');shake=1;fx.hit('slam',{...q.at(q.advance+3),y:.18})}
       continue
     }
     sound.effect(kind,q.sign*max(-.66,min(.66,(1.48-pos)*.32)));
     if(kind==='scuff'||kind==='spin'||kind==='clinch')continue;
     fx.hit(kind,{...q.at(q.advance+pos),y});
     shake=kind==='slam'?1:kind==='impact'?.95:kind==='body'?.67:kind==='guard'?.4:.13
   }
   const lit=document.getElementById('flash').checked;
   const flare=lit?max(0,1-(t-q.flare)/.48):0;
   glow.visible=!!(q.power||flare);
   if(glow.visible){
     const u=q.at(q.advance+(flare?.9:2.08));glow.position.set(u.x,3.3,u.z);glow.color.setHex(flare?0xabebff:0xffad48);
     glow.intensity=flare*29+(q.power?7+1.6*sin(t*7):0);
     if(q.power&&prev<20&&t>=20)fx.hit('impact',{...q.at(q.advance+.47),y:1.9})
   }
   fx.update(min(.09,dt),guard,boost,rage);
   hud(t,q.sign,q)
 }
 // The poses are in fractions of each fighter's own stature. Work in a
 // common reference frame at contact and blend back to the running rigs.
 function pose(model,ally,t,gap,sign,weight,q){
   if(q.variant===1&&t>=2.98&&t<=4.32)t=10.27+(t-2.98)*.914;
   if(q.variant===2&&t>=5.1&&t<=5.94)t=11.58+(t-5.1)*.94;
   const {hip,chest,sides,shadow}=model.rig;
   const height=ally?1.90:2.10004,metres=height*model.root.scale.x;
   const near=sign*(ally?-1:1);
   const p=(a,b,c,d)=>pulse(t,a,b,c,d);
   const jab=(x,wind=.19,follow=.29)=>p(x-wind,x,x+follow,x+.042);
   const step=(x,d=.23)=>p(x-d,x,x+d);
   const crouch=p(6.32,6.99,9.87,9.31),grip=p(6.61,7.05,9.20,8.48);
   const heave=p(7.10,7.72,8.32,7.88),onKnee=p(7.79,8.17,8.89,8.38);
   const sprawl=p(8.27,8.92,9.78,9.22),faceDown=p(8.89,9.27,9.98,9.51);
   const shoot=p(12.37,13.04,14.95,14.43),lock=p(12.60,13.08,14.64,14.13);
   const lift=p(13.23,13.84,14.25,13.90),thrown=p(13.39,14.18,15.87,14.91);
   const flat=p(13.90,14.25,15.63,14.88),situp=p(14.86,15.31,15.91,15.42);
   const drive=p(15.7,16.54,17.92,17.38);
   const foeKick=p(10.27,10.64,11.50,11.16),footOut=p(10.68,10.94,11.29,11.02);
   const front=p(1.75,2.1,2.93,2.66),thrust=p(2.15,2.42,2.74,2.48);
   const round=p(5.03,5.28,6.08,5.75),whip=p(5.26,5.47,5.88,5.53);
   const block=ally?max(p(10.54,10.95,11.5,11.14),p(17.02,17.26,18.19,17.94)):
    max(p(1.83,2.26,2.95,2.6),.61*p(5.17,5.54,6.04,5.62));
   const cross=ally?max(jab(4.78,.27),jab(11.96,.29),jab(18.24,.21)):
     max(jab(3.90),jab(17.31,.2));
   const lead=ally?0:max(jab(3.32),jab(16.73,.26),jab(17.91));
   const hit=x=>p(x-.03,x+.11,x+.48,x+.16);
   const recoil=ally?max(hit(3.32),hit(3.90),hit(10.94),hit(16.73),.52*hit(17.31),.35*hit(17.91)):
       max(.45*hit(2.42),hit(4.78),hit(5.47),hit(11.96),hit(18.24));
   const sideStep=ally?max(step(3.08),step(4.4),step(6.23),step(8.6),step(11.12),step(11.67),step(15.12,.51),step(16.79)):
       max(step(2.63),step(3.13),step(3.61),step(4.86),step(5.74),step(6.65),step(10.16),step(12.07),step(15.67),step(16.55),step(17.21),step(18.52));
   const kick=ally?max(front,round):foeKick;
   const pressure=ally?max(cross,shoot,sprawl):max(lead,cross,drive);
   const bob=.008*sin(12*t)+.004*sin(7*t);
   let h=(ally?.451:.412)+bob-.019*pressure-.044*block-.024*sideStep+.019*kick;
   let tilt=.11+.134*max(lead,cross)+.06*pressure-.46*recoil-.33*kick;
   let turn=near*(.16+.12*sin(5*t)+.56*cross-.77*lead);
   let bank=near*(.038*sin(t*4.82)+.12*recoil+.24*kick);
   let neck=.035-.15*recoil,side=near*.021*sin(t*4.47);
   if(ally){
     turn+=near*(whip*.42-.13*grip-.02*lock);
     h=mix(h,.377+.047*heave,crouch);h=mix(h,.247,onKnee);
     h=mix(h,.331,sprawl);h=mix(h,.284+.145*lift,shoot);
     tilt=mix(tilt,.33-.23*heave,grip);
     tilt=mix(tilt,.75,sprawl);
     tilt=mix(tilt,.965-.44*lift,shoot);
     side-=near*(.093*grip-.106*lock);
     bank+=near*(.20*onKnee-.17*sprawl);
   }else{
     const agony=p(18.21,18.48,19.46,18.79);
     h=mix(h,.229+.117*heave,crouch);h=mix(h,.16,faceDown);
     tilt=mix(tilt,.812-.395*heave,crouch);tilt=mix(tilt,1.22,faceDown);
     bank+=near*(.13*heave-.14*faceDown-.17*lift);
     tilt=mix(tilt,.36-.60*lift,lock);
     h=mix(h,.37,lock);
     if(t>=13.25&&t<14.25){
       const f=max(0,(t-13.78)/.47);
       h=mix(h,.628,ramp(t,13.25,13.78))-.531*f*f
     }
     if(t>=14.25&&t<15.87){
       const f=max(0,min(1,(t-14.25)/.23));
       h=mix(.097+.026*sin(PI*f),.176,ramp(t,14.88,15.38));
       h=mix(h,.409,ramp(t,15.36,15.87))
     }
     tilt=mix(tilt,-1.668,thrown);tilt=mix(tilt,-.49,situp);
     turn=mix(turn,near*.08,thrown);bank=mix(bank,.03,flat);
     neck+=.24*flat+.18*situp;
     h-=.084*agony;tilt+=.51*agony;turn+=.29*near*agony;
     side-=near*(-.091*grip+.085*lock)
   }
   // Enter from the waist, then turn the lead hip or lift into an arch.
   const load=p(12.71,13.43,14.53,13.90);
   if(q.variant===1){
     turn+=load*near*(ally?1.38:-.75);tilt+=load*(ally?.14:.12);
     bank+=load*near*(ally?.37:-.99);side+=load*near*(ally?.076:-.028)
   }else if(q.variant===2){
     const bridge=p(13.13,13.74,14.42,13.89);
     tilt-=bridge*(ally?1.22:.38);h+=bridge*(ally?.032:.144);
     bank+=bridge*near*(ally?.4:-.49);turn+=bridge*near*(ally?.69:-.55)
   }
   const legs=[];
   for(const limb of sides){
     const isFront=limb.s===near;
     const leadFoot=isFront?1:-1;
     let x=limb.s*.095,z=.143*leadFoot+.017*sin(6.7*t+limb.s);
     const floor=ally?.0475:.0515;
     let y=floor+sideStep*(isFront?.069:.022),toe=0,yaw=limb.s*.21;
     let kneeSide=limb.s*.19;
     if(ally){
       if(isFront){
         x=mix(x,near*(.074+.15*round*(1-whip)),kick);
         z=mix(z,.104+.344*max(thrust,whip),kick);
         y=mix(y,.352+.203*thrust+.247*whip,kick);toe=-.82*thrust-.42*whip;
         kneeSide+=near*.9*round;
         y=mix(y,.098+.231*heave,grip);
         z=mix(z,.182+.069*heave,grip);
         x=mix(x,near*.03,grip);
         z=mix(z,.136,shoot)
       }else{
         z=mix(z,-.034,kick);
         x=mix(x,-near*.061,kick);
         yaw+=near*1.12*round;
         z=mix(z,-.33,onKnee);y=mix(y,.104,onKnee);toe+=.95*onKnee;
         z=mix(z,-.367,sprawl);y=mix(y,.097,sprawl);toe+=.85*sprawl;
         z=mix(z,-.336+.17*lift,shoot);y=mix(y,.101,shoot);toe+=.73*shoot
       }
     }else{
       if(isFront){
         z=mix(z,.16+.256*footOut,foeKick);
         y=mix(y,.33+.287*footOut,foeKick);toe=-.96*footOut;
         kneeSide+=near*.83*foeKick;z=mix(z,.205,crouch)
       }else{
         z=mix(z,-.026,foeKick);yaw+=near*foeKick;
         z=mix(z,-.337,crouch);y=mix(y,.105,crouch);toe+=.79*crouch
       }
       z=mix(z,-.334+leadFoot*.016,faceDown);y=mix(y,.116,faceDown);toe=mix(toe,1.22,faceDown);
       const floating=p(13.17,13.83,15.29,14.68),drop=ramp(t,14.15,14.82);
       y=mix(y,.28+leadFoot*.052+.118*thrown-(.295+leadFoot*.043)*drop,floating);
       z=mix(z,.155+.131*thrown+.103*drop,floating);
       toe=mix(toe,-.47-.58*drop,floating);x=mix(x,.114*limb.s,thrown);
       z=mix(z,.24+.074*leadFoot,situp);y=mix(y,floor+.015,situp)
     }
     const thigh=limb.leg||limb.thigh;
     if(y<.127&&(ally||lift<.2)){
       const span=(-limb.shin.position.y-limb.foot.position.y)/height;
       const reach=sqrt(max(0,span*span-z*z-(x-side-thigh.position.x/height)**2));
       h=min(h,y+reach-thigh.position.y/height-.001);
     }
     legs.push({limb,thigh,x,y,z,toe,yaw,kneeSide})
   }
   hip.position.lerp(target.set(side*height,h*height,0),weight);
   hip.quaternion.slerp(qa.identity(),weight);
   chest.quaternion.slerp(qa.setFromEuler(orient.set(tilt,turn,bank,'XYZ')),weight);
   const look=(ally?.16:-.16)+neck-.77*tilt*(1-(ally?0:flat));
   model.head.quaternion.slerp(qa.setFromEuler(orient.set(look,-turn*.86+.23*recoil*near,-bank*.68,'YXZ')),weight);
   for(const {limb,thigh,x,y,z,toe,yaw,kneeSide} of legs){
     solve(hip,thigh,limb.shin,limb.foot,target.set(x,y,z).multiplyScalar(height),
      bend.set(kneeSide,ally?0:thrown*1.66,ally?1:1-1.42*thrown),weight,toe,yaw,0,false)
   }
   // Parent-space contact constraint on both soles and shins. This also
   // accounts for the interpolation into Latifov's spinning finish.
   let raise=0;
   for(const {limb,thigh} of legs){
     qa.copy(hip.quaternion).multiply(thigh.quaternion);
     a.copy(thigh.position).applyQuaternion(hip.quaternion).add(hip.position);
     b.copy(limb.shin.position).applyQuaternion(qa).add(a);
     raise=max(raise,(ally?.077:.088)-b.y);
     qb.copy(qa).multiply(limb.shin.quaternion);
     a.copy(limb.foot.position).applyQuaternion(qb).add(b);
     qc.copy(qb).multiply(limb.foot.quaternion);
     for(const z of [-.067,.193])for(const x of [-.054,.054]){
       u.set(x,ally?-.089:-.104,z).applyQuaternion(qc);raise=max(raise,-a.y-u.y)
     }
     if(!ally){
       const fist=t>1.17&&t<19.03&&!(t>6.36&&t<10.22||t>12.73&&t<15.68);
       limb.openDigits.visible=!fist;limb.closedDigits.visible=fist
     }
   }
   hip.position.y+=raise;
   if(shadow)shadow.position.x=hip.position.x;
   for(const {s,arm,elbow,hand} of sides){
     const front=s===near;
     const extend=front?lead:cross;
     // Wrists in guard just in front of the cheekbones. Under load both
     // forearms meet and intercept the opponent before the torso retreats.
     let x=side+s*.097, y=h+.332+.014*sin(7*t+s),z=front?.218:.167;
     let poleX=s*.38,poleZ=-.16;
     function wrist(X,Y,Z,f){x=mix(x,X,f);y=mix(y,Y,f);z=mix(z,Z,f)}
     wrist(side+s*.038,h+.334+.052*s*near,.219,block);
     wrist(side+s*.115,h+.213,.10,kick*.72);
     const targetHeight=ally?3.46:(front?3.36:3.84);
     if(front)wrist(s*.077,h+.229,.151,cross);
     wrist(-s*.012,targetHeight/metres,(gap-.46)/metres,extend);
     poleX+=s*(.65*block+.53*extend);
     wrist(side+s*.183,h+.207,.124,recoil*.76);
     if(ally){
       wrist(near*.052+s*.12,.537-.028*heave,gap/metres-.176,grip);
       wrist(.011*near+s*.104,.24,gap/metres-.11,sprawl);
       wrist(-.036*near+s*.107,.218+.224*lift,gap/metres-.027-.071*lift,lock);
       wrist(s*.13,.13,.38,flat*(1-lock));
     }else{
       wrist(-near*.031+s*.083,.25+.205*heave,gap/metres-.228,grip);
       wrist(s*.154,.074,.41,faceDown);
       wrist(.039*near+s*.11,.514+.242*lift,gap/metres-.121,lock);
       wrist(s*.305,.21-.108*flat,-.186,thrown);
       wrist(s*.171,.239,.21,situp);
       poleZ+=.36*thrown
     }
     solve(chest,arm,elbow,hand,target.set(x,y,z).multiplyScalar(height),
       bend.set(poleX,ally?-1:-1+1.68*thrown,poleZ),weight,-.07,-s*.28,0,true)
   }
 }
 function film(cam,t,q,run,sway,fall){
   const [hz,vz]=at(t);
   const land=q.lost?0:ramp(t,20.05,20.85);
   const low=pulse(t,6.37,7.23,10.38,9.37);
   const ground=pulse(t,13.86,14.28,15.05,14.34);
   const close=pulse(t,2.77,3.19,4.76,4.12)+pulse(t,16.1,16.66,18.79,18.29);
   const height=2.52-.31*low-.86*ground+.38*close-1.23*land;
   const shift=1-ramp(run,0,1);
   const center=(hz+vz)*.5+(q.len*.40)*shift-(q.flight+1.09)*land;
   const depth=5.5+.32*cos(t*1.41);
   const pan=.072*sin(t*.92)+.047*cos(t*1.77);
   const target=q.at(q.advance+center);
   const eye=q.at(q.advance+center+depth*sin(pan),depth*cos(pan)*q.sign);
   const range=max(3.37-.28*low-1.04*ground-.60*close+.39*shift-.71*land,
     (2.81+shift*q.len*.41+.48*ground)/cam.aspect);
   // Remove only the foreground wall in tight spaces. The near plane stays
   // outside the players' silhouettes as the camera tracks along the aisle.
   cam.near=max(.026,depth-min(1.63,q.widthView-.10));
   cam.fov=360/PI*Math.atan(range/depth);
   cam.updateProjectionMatrix();cam.position.set(eye.x,height+.11*sin(t*1.81)+.41*ground,eye.z);
   cam.lookAt(target.x,height,target.z);
   if(sway){
     const groundHit=fall>.78?Math.exp(-(fall-.78)*12):0;
     cam.position.y+=(shake*.071+groundHit*.114)*sin(t*82);
     cam.rotation.z+=q.sign*(.016*sin(t*1.4)+shake*.033*cos(t*72))
   }
 }
 function update(q,t,prev,dt,e,run,fall,cam,sway){
   const [h,v]=at(t);
   const wt=ramp(t,.85,1.47)*(1-ramp(t,19.04,19.50));
   if(run>=1&&t<DUEL_END){
     const place=q.at(q.advance+v);
     e.x=place.x;e.z=place.z;
     const pivot=q.at(q.advance+h);
     hero.root.position.set(pivot.x,0,pivot.z)
   }
   guard.root.position.set(e.x,0,e.z);guard.root.rotation.y=e.angle;
   guard.step(t,dt,e.speed,false,0,0);
   guard.knock(e.down?fall:-1,e.space,e.flight||0);
   if(wt>0){
     pose(hero,true,t,h-v,q.sign,wt,q);pose(guard,false,t,h-v,q.sign,wt,q)
   }
   if(q.lost){
     const k=ramp(t,18.22,19.62),f=ramp(t,19.36,20.05);
     const area=q.at(q.advance+.48*k);
     guard.root.position.set(area.x,0,area.z);
     pose(guard,false,10.26+min(1.25,max(0,t-18.60))*.98,h-v-.48*k,q.sign,k,q);
     const rig=hero.rig;
     rig.hip.position.y=mix(rig.hip.position.y,.202+.032*sin(9*t),f);
     rig.chest.rotation.x=mix(rig.chest.rotation.x,-1.34,f);
     for(const m of rig.sides){
       m.leg.rotation.x=mix(m.leg.rotation.x,-1.76,f);m.shin.rotation.x=mix(m.shin.rotation.x,.52,f);
       m.arm.rotation.z=mix(m.arm.rotation.z,.72*m.s,f);m.elbow.rotation.x=mix(m.elbow.rotation.x,-.4,f);
     }
   }
   effects(prev,t,q,dt);
   film(cam,t,q,run,sway,fall);
 }
 function reset(){
   glow.visible=false;fx.reset();guard.root.scale.setScalar(1);shake=0;
   label.removeAttribute('data-side')
 }
 function begin(q){
   reset();hud(0,q.sign,q)
 }
 return {update,reset,begin}
}
