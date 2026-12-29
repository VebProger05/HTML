/* Латифов | original provisional character. +Z forward, metres.
   The root belongs to game navigation. All poses, including the planted
   turning foot, use local coordinates. No external models or textures. */
function createLatifov(T){
 'use strict';
 const {sin,cos,PI,abs,min,max,acos,atan2}=Math, tau=2*PI;
 const sat=x=>max(0,min(x,1)),ease=x=>(x=sat(x),x*x*(3-2*x)),mix=(x,y,f)=>x+(y-x)*f,bell=x=>Math.exp(-x*x);
 function joint(parent,name,x=0,y=0,z=0){
   const o=new T.Group();o.name=name;o.position.set(x,y,z);if(parent)parent.add(o);return o
 }
 const root=joint(null,'Латифов'),hip=joint(root,'Таз'),chest=joint(hip,'Корпус'),head=joint(chest,'Голова',0,.769,.026);
 const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x0f1317,shininess:19});
 let seed=51197;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const pixels=new Uint8Array(128*128*4);
 for(let j=0;j<128;j++) for(let i=0;i<128;i++){
   const k=4*(128*j+i),n=218+rand()*23+((i+j)%2)*13;
   pixels[k]=pixels[k+1]=pixels[k+2]=n;pixels[k+3]=255
 }
 const weave=new T.DataTexture(pixels,128,128);
 weave.wrapT=weave.wrapS=T.RepeatWrapping;weave.magFilter=T.LinearFilter;weave.minFilter=T.LinearMipmapLinearFilter;
 weave.generateMipmaps=true;weave.needsUpdate=true;material.map=weave;
 // Bake rigid parts into one draw per articulated joint.
 const batches=new Map();
 function add(o,g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0){
   if(!batches.has(o))batches.set(o,{v:[],n:[],u:[],c:[],idx:[]});
   const b=batches.get(o),offset=b.v.length/3,c=new T.Color(col);
   g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)));g.translate(x,y,z);
   const a=g.attributes;
   for(let i=0;i<a.position.count;i++){
     b.v.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));
     b.n.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
     b.u.push(a.uv.getX(i),a.uv.getY(i));
     if(a.color)b.c.push(c.r*a.color.getX(i),c.g*a.color.getY(i),c.b*a.color.getZ(i));else b.c.push(c.r,c.g,c.b)
   }
   for(const k of g.index.array)b.idx.push(k+offset);
   g.dispose()
 }
 function shape(o,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   add(o,new T.SphereGeometry(1,12,8).scale(w,h,d),color,x,y,z,rx,ry,rz)
 }
 function box(o,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   add(o,new T.BoxGeometry(w,h,d),color,x,y,z,rx,ry,rz)
 }
 function line(o,col,r,points){
   const curve=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)));
   add(o,new T.TubeGeometry(curve,max(4,points.length*2),r,5,false),col)
 }
 // Elliptical sections [height, half-width, half-depth, centre-Z, light].
 // Optional per-vertex sculpting handles face, lapels and knitted seams.
 function ring(o,col,rows,count=22,fold=.017,mod=null,from=-PI,to=PI){
   const v=[],c=[],u=[],idx=[],base=new T.Color(col);
   rows.forEach(([h,w,d,z=0,value=1],j)=>{
     for(let k=0;k<=count;k++){
       const a=mix(from,to,k/count),wave=fold*(sin(a*6+5*h)+.46*sin(a*11-.4+h*21)+.29*cos(19*a+3*h)),scale=1+wave;
       const p=new T.Vector3(w*sin(a)*scale,h,z+d*cos(a)*scale),ink=base.clone();
       if(mod)mod(p,ink,a,j);
       ink.multiplyScalar(value*(1+wave*3));
       v.push(p.x,p.y,p.z);c.push(ink.r,ink.g,ink.b);u.push(2*k/count,h*3);
       const q=j*(count+1)+k,l=q-count-1;
       if(j&&k<count)idx.push(l,l+1,q,l+1,q+1,q);
     }
   });
   const g=new T.BufferGeometry();g.setIndex(idx);
   for(const [key,data,n] of [['position',v,3],['uv',u,2],['color',c,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,n));
   g.computeVertexNormals();add(o,g,0xffffff)
 }
 const skin=0xc78f6d,under=0x966047,shade=0x603327,beard=0x392723,hair=0x211b1b;
 const steel=0x4e7796,marine=0x283f55,pants=0x252b37,ivory=0xeae8d9,trim=0xacc4cc,sole=0x889397;
 ring(chest,skin,[[.532,.118,.093,0,.36],[.61,.091,.072,.006,.73],[.667,.068,.067,.01,.65],[.735,.066,.067,.014,.44]],24,.005);
 // Sculpt the eyebrow ridge, eye sockets, cheekbones, jaw, lips and chin.
 const skull=[[-.133,.007,.033,.062],[-.125,.036,.044,.055],[-.104,.067,.077,.027],[-.077,.085,.099,.002],[-.035,.095,.108,-.002],[.004,.099,.116,-.008],[.056,.097,.113,-.006],[.103,.088,.098,-.006],[.128,.061,.062,-.008],[.14,.002,.004,-.01]];
 const faceRows=[];
 for(let j=0;j<=68;j++){
   const h=mix(-.133,.14,j/68);let i=1;
   while(i<skull.length-1&&skull[i][0]<h)i++;
   const a=skull[i-1],b=skull[i];
   faceRows.push(a.map((x,k)=>mix(x,b[k],(h-a[0])/(b[0]-a[0]))))
 }
 ring(head,skin,faceRows,92,0,(p,c,a)=>{
   const x=abs(p.x),y=p.y,f=cos(a),vis=ease(f*3.6);
   const brow=bell((x-.042)/.033)*bell((y-.029-.11*x)/.011);
   const socket=bell((x-.043)/.024)*bell((y-.008)/.014),cheek=bell((x-.06)/.023)*bell((y+.016)/.022);
   p.z+=vis*(.011*brow-.011*socket+.011*cheek+.016*bell(x/.015)*bell(y/.042)+.020*bell(x/.017)*bell((y+.034)/.013)+.010*bell(x/.036)*bell((y+.067)/.013)+.007*bell(x/.025)*bell((y+.103)/.013));
   const cutoff=-.086+.057*ease((x-.017)/.072)+.04*ease((x-.079)/.014)+(rand()-.5)*.007;
   const upperLip=ease((.043-x)*130)*bell((y+.056+.011*ease(x/.031))/.010);
   const contour=bell((x-.035)/.012)*bell((y+.078)/.02);
   const moustache=1-(1-upperLip)*(1-contour);
   const stubble=max(ease((cutoff-y+.01)*65),ease((.58-f)*4)*ease((.015-y)*50));
   c.lerp(new T.Color(beard),max(stubble*.96,moustache));
   if(y<-.068&&x<.035)c.lerp(new T.Color(beard),.88*ease((-y-.068)*64));
   c.multiplyScalar((1-.45*stubble*rand())*(1-.22*moustache*rand()));
   p.z+=vis*(.005*moustache+.004*stubble);
   const shadow=bell((x-.021)/.012)*bell((y+.028)/.028);
   c.multiplyScalar(1-.26*shadow-.35*bell((y-.017)/.015)*bell((x-.042)/.031));
   c.multiplyScalar((1+rand()*.09-.05+.09*brow-.51*socket-.18*bell((x-.086)/.016))*(.88+.12*vis));
 });
 ring(head,hair,[[-.018,.095,.114,-.014],[.026,.102,.118,-.009],[.068,.104,.12,-.006],[.099,.102,.119,-.002],[.126,.093,.103,0],[.143,.074,.089,-.002],[.153,.052,.069,.006],[.158,.025,.038,.022],[.159,.002,.004,.025]],44,.019,(p,c,a,j)=>{
   p.y+=ease((cos(a)-.31)*2.5)*(.094-.019*bell((abs(a)-.84)/.31))*max(0,1-j/3);
   p.y+=.007*sin(a+.2)*ease(j/2);
   c.multiplyScalar(.91+.31*rand()+.25*sin(a*19));
 });
 // Swept dark forelock and temple fade.
 for(let i=-9;i<=9;i++){
   const x=i*.0085;
   const y=.115-.022*abs(i/9),z=.062-.036*(i/9)**2;
   shape(head,i%3?hair:0x2a2121,x,y,z,.016,.037,.053,-.35,.15,-.43);
   for(let k=0;k<3;k++){
      const u=x+k*.002-.003,j=rand()*.005;
      line(head,k===0?0x30241f:0x201919,.00089,[[u-.011,y-.018-j,z+.04],[u-.007,y-.002,z+.053],[u+.005,y+.025+j,z+.034],[u+.012,y+.035,z-.006]])
   }
 }
 for(let s of [-1,1]){
   shape(head,skin,s*.098,-.016,-.009,.017,.035,.019,-.21,0,s*-.1);
   shape(head,under,s*.107,-.014,.002,.007,.023,.012);
   shape(head,skin,s*.012,-.037,.108,.011,.009,.010);
   shape(head,shade,s*.011,-.042,.116,.0044,.0024,.003);
   shape(head,under,s*.042,.007,.092,.023,.010,.007,0,.38*s,.04*s);
   shape(head,0xc1b5a1,s*.042,.008,.096,.019,.0059,.005,0,.38*s,.045*s);
   shape(head,0x382217,s*.04,.008,.101,.007,.006,.0035,0,.38*s);
   shape(head,0x141313,s*.04,.008,.103,.0038,.004,.002);
   shape(head,0xfff4cc,s*.04-.002,.01,.105,.0014,.0012,.0009);
   line(head,hair,.0018,[[s*.021,.009,.105],[s*.036,.014,.104],[s*.051,.014,.098],[s*.064,.01,.089]]);
   shape(head,hair,s*.037,.029,.109,.024,.0046,.0032,0,s*.22,s*.19);
   shape(head,hair,s*.058,.031,.097,.018,.0039,.0032,0,s*.615,-s*.15);
   for(let k=-3;k<=3;k++){
      line(head,k%2?hair:beard,.00095,[[s*(.016+.001*k),.026+k*.001,.113],[s*.04,.03+.001*k,.110],[s*.055,.033+.001*k,.101],[s*(.071+.0006*k),.028+.0008*k,.083]]);
   }


 }
 shape(head,0x9f6957,0,-.071,.112,.027,.0056,.003);
 line(head,shade,.0016,[[-.034,-.066,.102],[-.015,-.067,.113],[0,-.068,.116],[.015,-.067,.113],[.034,-.066,.102]]);
 // Zip-up jacket over the T-shirt. The opening follows the zipper edges.
 const cuts=[
   [-.048,.217,.155,.002,.66],[-.041,.219,.155,.001,1],[-.012,.219,.153,.003,1],[-.009,.215,.147,.003,.77],[-.002,.219,.145,.005,.98],
   [.034,.212,.143,.003,1],[.059,.207,.132,.003,.84],[.078,.211,.131,.001,.98],[.174,.197,.129,.001,1],[.244,.203,.132,.006,.93],[.302,.209,.135,.008,1],
   [.398,.232,.151,.005,1],[.459,.242,.154,.006,1],[.49,.245,.15,.005,.91],[.522,.254,.142,0,1],[.562,.247,.126,-.002,1],
   [.595,.199,.105,.003,.94],[.615,.13,.093,.006,1],[.625,.094,.082,.006,.9],[.659,.098,.088,.008,1],[.669,.097,.083,.01,.94]
 ];
 ring(chest,ivory,[[.302,.155,.111,.009,.56],[.41,.207,.141,.01,.98],[.493,.221,.138,.006,1],[.557,.21,.119,.006,.9],[.59,.13,.096,.006,.86],[.605,.087,.081,.007,.86]],28,.009,(p,c,a)=>{p.y-=.05*ease(cos(a))*ease((p.y-.5)/.1)});
 ring(chest,steel,cuts,42,.018,(p,c,a,j)=>{
   const h=p.y,w=cuts[j][1],gap=.009+.081*ease((h-.35)/.25);
   const b=(a/PI+.5),az=gap/w+(tau-2*gap/w)*b;
   p.x=w*sin(az)*(1+.017*sin(az*9+h*17));p.z=cuts[j][3]+cuts[j][2]*cos(az)+.004*sin(az*13+h*18);
   if(h<-.015||h>.62||abs(sin(az))>.915)c.setHex(marine);
   if(h>.542&&h<.574)c.setHex(0x7999ad);
 },-PI/2,PI/2);
 for(const s of [-1,1]){
   const zip=cuts.map(([h,w,d,z])=>{
     const a=(.009+.081*ease((h-.35)/.25))/w;
     return [s*w*sin(a),h,z+d*cos(a)+.004]
   });
   line(chest,marine,.008,zip);line(chest,0xa8acac,.0028,zip.map(([x,y,z])=>[x-s*.004,y,z+.004]));
   line(chest,marine,.006,[[s*.177,.213,.081],[s*.153,.14,.099],[s*.116,.037,.133]]);
 }
 box(chest,0xd1c6af,.008,.331,.157,.016,.048,.008,.06,0,-.19);
 // Embroidered mountain insignia.
 line(chest,ivory,.004,[[.097,.437,.153],[.116,.465,.141],[.13,.446,.136],[.14,.458,.132],[.158,.434,.123]]);
 ring(hip,pants,[[-.154,.132,.077],[-.124,.174,.096],[-.074,.197,.115],[.02,.193,.121],[.04,.182,.114]]);
 const sides=[];
 const L=.449,S=.441,H=.09;
 for(const s of [-1,1]){
   const arm=joint(chest,'Плечо',s*.218,.531,0),elbow=joint(arm,'Локоть',0,-.319,0),hand=joint(elbow,'Кисть',0,-.268,0);
   const leg=joint(hip,'Бедро',s*.092,0,0),shin=joint(leg,'Колено',0,-L,0),foot=joint(shin,s>0?'Удар':'Опора',0,-S,0);
   sides.push({s,arm,elbow,hand,leg,shin,foot});
   // Stitched sleeve stripes track each cross section, including folds.
   const sleeve=(part,rows)=>{
     ring(part,steel,rows,26,.018,(p,c,a,j)=>{
       if(cos(a)<-.18)c.multiplyScalar(.79);
       if(part===elbow&&p.y<-.202)c.setHex(marine)
     });
     for(const angle of [1.07,1.365]){
       const a=s*angle;
       const pts=rows.filter(row=>part===arm?row[0]<.051:row[0]>-.217).map(([h,w,d])=>{
         const f=1+.018*(sin(a*6+5*h)+.46*sin(a*11-.4+h*21)+.29*cos(19*a+3*h));
         return [w*f*sin(a),h,d*f*cos(a)]
       });
       line(part,ivory,.0068,pts)
     }
   };
   sleeve(arm,[[-.363,.031,.032],[-.345,.062,.067],[-.309,.073,.081],[-.284,.074,.073,0,.77],[-.261,.078,.079],[-.243,.069,.077,0,.69],[-.223,.077,.081],[-.168,.08,.083],[-.085,.087,.096],[-.058,.093,.098],[-.009,.093,.104],[.028,.087,.097],[.049,.074,.085],[.065,.053,.062],[.073,.023,.028],[.074,.002,.002]]);
   sleeve(elbow,[[-.25,.038,.044],[-.245,.044,.049],[-.209,.048,.051],[-.198,.055,.056],[-.184,.061,.063],[-.166,.055,.056,0,.81],[-.149,.066,.065],[-.131,.061,.066,0,.78],[-.085,.07,.074],[-.06,.074,.079],[-.039,.071,.075,0,.81],[-.017,.075,.081],[.017,.073,.078],[.043,.047,.052],[.05,.002,.002]]);
   ring(hand,skin,[[-.081,.028,.044],[-.073,.032,.044],[-.04,.035,.047],[-.013,.031,.038],[.027,.032,.041],[.045,.031,.035]],16,.004);
   for(let j=0;j<4;j++){
     const z=.03-j*.021,len=[.031,.034,.031,.026][j];
     shape(hand,skin,-s*.007,-.082,z,.024,len,.012,0,0,-s*.46);
     shape(hand,under,-s*.028,-.083,z,.013,.021,.011,0,0,s*.52)
   }
   shape(hand,skin,-s*.027,-.049,.041,.015,.039,.019,-.31,0,-s*.47);
   shape(hand,skin,-s*.041,-.064,.022,.013,.014,.031,-.33,0,0);
   // Tapered track pants and articulated sneakers.
   const track=(part,rows)=>{
     ring(part,pants,rows,22,.02,(p,c,a)=>{if(s*sin(a)>.89)c.setHex(0x36404e)});
     line(part,0x53697c,.0044,rows.slice(1,-1).map(([y,w])=>[s*w,y,.008]));
   };
   track(leg,[[-.504,.025,.026],[-.496,.056,.061],[-.468,.075,.081],[-.434,.079,.087],[-.414,.076,.083,0,.78],[-.392,.081,.094],[-.368,.077,.085,0,.75],[-.345,.083,.089],[-.269,.089,.099],[-.137,.102,.111],[-.081,.102,.113],[-.018,.098,.109],[.035,.087,.098],[.067,.069,.071]]);
   track(shin,[[-.443,.06,.064],[-.397,.062,.068],[-.382,.073,.078],[-.368,.071,.069,0,.72],[-.35,.077,.077],[-.318,.071,.074,0,.83],[-.277,.067,.075],[-.212,.073,.083],[-.145,.08,.094],[-.107,.079,.085],[-.084,.083,.09],[-.069,.075,.08,0,.82],[-.051,.083,.09],[-.012,.078,.086],[.035,.074,.075],[.06,.039,.041]]);
   ring(foot,ivory,[[-.071,.071,.151,.069],[-.047,.071,.146,.067],[-.033,.069,.144,.065],[-.009,.067,.131,.055],[.004,.065,.103,.035],[.036,.065,.085,.013],[.062,.059,.067,0]],24,.004);
   ring(foot,sole,[[-.09,.001,.001,.068,.31],[-.09,.067,.146,.067,.58],[-.081,.074,.155,.069],[-.071,.074,.155,.069],[-.058,.071,.15,.069]],24,.005,(p,c,a)=>{p.y+=.011*ease((cos(a)-.68)/.32)});
   for(let k=0;k<4;k++)box(foot,trim,0,.032-.011*k,.107+.019*k,.088,.007,.013,.47,0,(k%2-.5)*.26);
   for(const i of [-1,1]){
     line(foot,marine,.009,[[i*.05,.007,-.045],[i*.069,-.022,.059],[i*.056,-.033,.151]]);
     line(foot,steel,.005,[[i*.055,-.041,.143],[i*.073,-.031,.04],[i*.059,-.019,-.013]])
   }
 }
 for(const [parent,{v,n,u,c,idx}] of batches){
   const g=new T.BufferGeometry();
   for(const [key,data,size] of [['position',v,3],['normal',n,3],['color',c,3],['uv',u,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
   g.setIndex(idx);
   const m=new T.Mesh(g,material);m.castShadow=m.receiveShadow=true;parent.add(m)
 }
 batches.clear();
 // Soft contact shadow following the pelvis (the campus bakes ambient shadows).
 const shadowSize=48,alpha=new Uint8Array(shadowSize*shadowSize*4);
 for(let y=0;y<shadowSize;y++)for(let x=0;x<shadowSize;x++){
   const d=((y-23.5)**2+(x-23.5)**2)/576;
   alpha[4*(y*48+x)+3]=Math.round(172*sat(1-d)**2)
 }
 const map=new T.DataTexture(alpha,shadowSize,shadowSize);map.needsUpdate=true;map.magFilter=T.LinearFilter;
 const shadow=new T.Mesh(new T.PlaneGeometry(1.27,1.06),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 shadow.rotation.x=-PI/2;shadow.position.y=.009;root.add(shadow);
 const yAxis=new T.Vector3(0,1,0),shoeYaw=new T.Quaternion();
 // Position each ankle with a two-bone solve, then orient the shoe on
 // the ground independently. The pivot ankle stays planted through the turn.
 function place(side,x,y,z,yaw,tilt){
   const {leg,shin,foot}=side;
   const dy=hip.position.y-y,flat=Math.hypot(x,dy),d=min(L+S-.000001,Math.hypot(flat,z));
   const bend=acos(max(-1,min(1,(d*d-L*L-S*S)/(2*L*S))));
   const a=atan2(S*sin(bend),L+S*cos(bend));
   leg.rotation.set(-atan2(z,flat)-a,0,atan2(x,dy),'ZXY');shin.rotation.x=bend;
   shoeYaw.setFromAxisAngle(yAxis,yaw);
   foot.quaternion.copy(leg.quaternion).multiply(shin.quaternion).invert().multiply(shoeYaw);
   foot.rotateX(tilt)
 }
 let cycle=.2,run=0;
 function step(t,dt,speed=0,kick=-1){
   const active=kick>=0,k=active?kick:0;
   const stride=1.44+1.22*sat((speed-1.3)/3.5);
   cycle=(cycle+max(0,speed)*dt/stride)%1;
   run=mix(run,active?0:sat(speed/.9),1-Math.exp(-dt*15));
   const pulse=cycle*tau,air=sin(t*3.12),gait=run*(1-ease(k/.14));
   const pivot=ease((k-.14)/.83132),turn=tau*pivot;
   const load=bell((k-.181)/.103)*ease(k/.16),land=bell((k-1.041)/.112);
   const kickUp=ease((k-.247)/.361)*(1-ease((k-.801)/.252));
   const whip=ease((k-.41)/.289)*(1-ease((k-.742)/.185));
   const brace=ease(k/.176)*(1-ease((k-1.058)/.265)),twist=sin(PI*pivot);
   const drift=-.068*(1-cos(turn))+.067*whip;
   const h=.966-.105*load-.111*land-.036*kickUp-.075*gait-.045*cos(2*pulse-1.06)*gait;
   hip.position.set(drift+.021*sin(pulse)*gait,h,.062*whip+.048*sin(turn));
   hip.rotation.y=turn;
   chest.rotation.set(.021+air*.006+.20*gait+.196*(land+load)+.12*kickUp,-.218*cos(pulse)*gait-.37*load+.96*twist-.39*land,.05*sin(pulse)*gait+.67*kickUp,'YZX');
   head.rotation.set(-.07*gait+.068*brace+.18*kickUp,-.72*chest.rotation.y+.057*sin(2.3*t)*(1-brace)+1.29*twist,-.34*kickUp-.024*sin(pulse)*gait,'YXZ');
   for(const side of sides){
     const {s,leg,shin,foot,arm,elbow,hand}=side;
     const ph=(cycle+(s<0?.5:0))%1,floorTime=.38,planted=ph<floorTime;
     const sweep=planted?ph/floorTime:(ph-floorTime)/(1-floorTime);
     const travel=(planted?1-2*sweep:2*ease(sweep)-1)*.41*gait;
     const toe=(planted?-.066*(1-sweep)**3+.25*sweep**2:.25*cos(PI*sweep)+.302*sin(tau*sweep))*gait;
     const lift=planted?0:.331*sin(PI*sweep)**1.45*gait;
     const dx=s*.111-hip.position.x,dz=-hip.position.z;
     const lx=dx*cos(turn)-dz*sin(turn)-s*.092,lz=dx*sin(turn)+dz*cos(turn);
     place(side,lx,H+lift+.154*max(0,toe)+.07*max(0,-toe),lz+travel,s*.102-.12*twist,toe);
     if(s>0&&k>.16&&k<1.113){
       // Fold, pivot, extend sideways at 270 degrees, drive the sole through
       // the target at t=.70, then re-chamber before setting the foot down.
       const blend=ease((k-.16)/.215)*(1-ease((k-.875)/.238));
       const draw=ease((k-.18)/.265)*(1-ease((k-.787)/.273));
       const knee=1.21+.62*draw-1.67*whip;
       const pitch=-.69-.92*draw-.443*whip;
       rot.set(pitch,PI*.5*kickUp,.20*(1-kickUp),'YXZ');
       leg.quaternion.slerp(q.setFromEuler(rot),blend);
       shin.rotation.x=mix(shin.rotation.x,knee,blend);
       foot.quaternion.slerp(q.setFromEuler(rot.set(.326*whip-.46*(1-whip),0,-.33*whip)),blend)
     }
     const counter=cos(ph*tau+.35)*gait;
     // The arms oppose the leg sweep. During the turn the near arm guards
     // the chin while the other extends and balances the lateral lean.
     const guard=s>0?1:0;
     arm.rotation.set(-.115+counter*.96-.46*brace-.38*guard*twist+.91*(1-guard)*twist,
       -s*(.052+.24*gait+.67*brace-.48*twist),
       s*(.142+.11*gait+.17*brace+.77*(1-guard)*twist),'YXZ');
     elbow.rotation.set(-.17-1.005*gait-.31*counter-1.73*brace+.97*(1-guard)*twist,0,-s*(.155+.12*gait+.3*brace));
     hand.rotation.set(-.076-.26*brace,-.28*s,s*.055)
   }
   shadow.position.x=hip.position.x;shadow.position.z=hip.position.z
 }
 const rot=new T.Euler(),q=new T.Quaternion();
 step(0,0,0,-1);
 return {root,step}
}
