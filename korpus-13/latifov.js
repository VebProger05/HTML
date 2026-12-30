/* Латифов | portrait-mapped character. +Z forward, metres.
   The root belongs to game navigation. All poses, including the planted
   turning foot, use local coordinates. No external models or textures. */
function createLatifov(T){
 'use strict';
 const mobile=!!window.K13Perf?.mobile;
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
   add(o,new T.SphereGeometry(1,mobile?8:12,mobile?5:8).scale(w,h,d),color,x,y,z,rx,ry,rz)
 }
 function box(o,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   add(o,new T.BoxGeometry(w,h,d),color,x,y,z,rx,ry,rz)
 }
 function line(o,col,r,points){
   const curve=new T.CatmullRomCurve3(points.map(pt=>new T.Vector3(...pt)));
   add(o,new T.TubeGeometry(curve,mobile?max(3,points.length-1):max(4,points.length*2),r,mobile?3:5,false),col)
 }
 // Elliptical sections [height, half-width, half-depth, centre-Z, light].
 // Optional per-vertex sculpting handles face, lapels and knitted seams.
 function ring(o,col,rows,count=22,fold=.017,mod=null,from=-PI,to=PI,portrait=false){
   if(mobile&&!portrait)count=max(10,Math.round(count*.58));
   const v=[],c=[],u=[],idx=[],base=new T.Color(col);
   rows.forEach(([h,w,d,z=0,value=1],j)=>{
     for(let k=0;k<=count;k++){
       const a=mix(from,to,k/count),wave=fold*(sin(a*6+5*h)+.46*sin(a*11-.4+h*21)+.29*cos(19*a+3*h)),scale=1+wave;
       const p=new T.Vector3(w*sin(a)*scale,h,z+d*cos(a)*scale),ink=base.clone();
       if(mod)mod(p,ink,a,j,k);
       ink.multiplyScalar(value*(1+wave*3));
       v.push(p.x,p.y,p.z);c.push(ink.r,ink.g,ink.b);
       if(mobile&&portrait)u.push((k*192/count+.5)/193,(j*168/(rows.length-1)+.5)/169);
       else u.push(2*k/count,h*3);
       const q=j*(count+1)+k,l=q-count-1;
       if(j&&k<count)idx.push(l,l+1,q,l+1,q+1,q);
     }
   });
   const g=new T.BufferGeometry();g.setIndex(idx);
   for(const [key,data,n] of [['position',v,3],['uv',u,2],['color',c,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,n));
   g.computeVertexNormals();add(o,g,0xffffff)
 }
 const skin=0xc99278,under=0x9a6250,shade=0x714338,beard=0x241d1c,hair=0x211c1b;
 const steel=0x272731,marine=0x15151b,pants=0x1e1e26,ivory=0xf2eee8,trim=0x45434b,sole=0x101014;
 ring(chest,skin,[[.531,.119,.093,0,.36],[.61,.083,.073,.006,.73],[.667,.068,.07,.009,.68],[.74,.067,.067,.014,.39]],24,.005);
 // Heights on the sculpt are measured from the portrait's eye line.
 const skull=[[-.141,.003,.009,.077],[-.137,.029,.028,.067],[-.125,.047,.045,.059],[-.109,.064,.071,.036],[-.081,.072,.089,.012],[-.058,.078,.099,.003],[-.029,.083,.106,-.002],[.004,.088,.111,-.009],[.034,.092,.113,-.009],[.069,.093,.11,-.007],[.102,.088,.098,-.007],[.128,.061,.062,-.008],[.14,.002,.004,-.01]];
 const faceRows=[],cols=mobile?64:192,rows=mobile?56:168;
 for(let j=0;j<=rows;j++){
   const h=mix(-.141,.14,j/rows);let i=1;
   while(i<skull.length-1&&skull[i][0]<h)i++;
   const a=skull[i-1],b=skull[i];
   faceRows.push(a.map((x,k)=>mix(x,b[k],(h-a[0])/(b[0]-a[0]))))
 }
 // Per-vertex colour projected onto an articulated sculpt. The rear of
 // the skull and ears are built separately, with a matching temple fade.
 const levels=typeof latifovLuma==='string'?atob(latifovLuma):'';
 // Keep the entire source portrait and its fade into the temples even on
 // the lighter mobile sculpt. Only jaw motion and shading need vertices.
 function faceTexture(){
   const data=new Uint8Array(193*169*4).fill(255);
   for(let x=0;x<149;x++){
     const v=cos(Math.asin(.983*(x-74)/74)),blend=ease((v-.155)/.30);
     for(let y=0;y<142;y++){
       const src=3*(149*y+x),dst=4*(193*y+22+x);
       for(let channel=0;channel<3;channel++)data[dst+channel]=mix(255,levels.charCodeAt(src+channel),blend)
     }
   }
   const tex=new T.DataTexture(data,193,169);
   tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
   tex.generateMipmaps=true;tex.needsUpdate=true;return tex
 }
 const faceMap=mobile&&levels?faceTexture():null,white=new T.Color(0xffffff);
 const jaw=[];
 ring(head,skin,faceRows,cols,0,(p,c,a,j,k)=>{
   const px=k*192/cols,py=j*168/rows;
   const u=(px-96)/74,w=faceRows[j][1],d=faceRows[j][2],z0=faceRows[j][3];
   const angle=abs(u)<=1?Math.asin(.983*u):Math.sign(u)*mix(1.38614,PI,(abs(px-96)-74)/22);
   const v=cos(angle),vis=ease(v*3.1),y=p.y,x=abs(p.x=w*sin(angle));
   p.z=z0+d*v;
   const brow=bell((x-.035)/.032)*bell((y-.026-.06*x)/.01);
   const socket=bell((x-.035)/.021)*bell((y-.009)/.012),cheek=bell((x-.055)/.023)*bell((y+.015)/.022);
   const nose=.018*bell(x/.012)*bell((y+.013)/.034)+.022*bell(x/.013)*bell((y+.029)/.011)+.012*bell((x-.014)/.008)*bell((y+.033)/.007);
   const lip=bell(x/.031)*bell((y+.063)/.010);
   p.z+=vis*(.008*brow-.009*socket+.011*cheek+nose+.008*lip+.004*bell(x/.025)*bell((y+.094)/.013)+.01*bell((x-.042)/.021)*bell((y+.048)/.042));
   const stubble=ease((-.099+.079*ease((x-.016)/.07)-y+.012)*62);
   const whiskers=max(stubble*vis,ease((.58-v)*4)*ease((.015-y)*50));
   c.lerp(new T.Color(beard),whiskers*.96);
   c.multiplyScalar(.83+.1*rand());
   if(abs(u)<=1&&levels&&py<142){
     const key=py*149+px-22;
     const skinTone=faceMap?white:new T.Color().setRGB(levels.charCodeAt(3*key)/255,levels.charCodeAt(3*key+1)/255,levels.charCodeAt(3*key+2)/255,T.SRGBColorSpace);
     const blend=ease((v-.155)/.30);
     c.lerp(skinTone,blend);
     c.multiplyScalar(1+rand()*.04-.02);
     const mouth=-.063-.0025*bell(x/.007)+.0009*bell((x-.01)/.008);
     const amount=ease((.037-x)/.023)*ease((mouth+.003-y)/.004)*ease((y+.14)/.055);
     if(amount>.001)jaw.push([j*(cols+1)+k,y,amount,bell((mouth-y)/.0019)*ease((.031-x)/.014)]);
   }
 },-PI,PI,true);
 // Fine short hair on the sides, temples and occipital area.
 const cut=[[-.062,.085,.098,-.018],[.006,.095,.113,-.012],[.051,.095,.118,-.01],[.084,.097,.117,-.004],[.105,.094,.111,-.002],[.121,.089,.102,0],[.134,.08,.094,-.002],[.145,.066,.081,-.001],[.152,.046,.069,.004],[.158,.024,.036,.009],[.165,.002,.003,.013]];
 ring(head,hair,cut,78,.007,(p,c,a,j)=>{
   const f=cos(a),cover=ease((f-.28)*2.8);
   const hairline=-.059+.075*ease((f+.71)/1.01)+.071*cover-.008*bell((abs(a)-.74)/.27);
   if(j<4)p.y=mix(hairline,.093,j/4)+.003*rand();
   if(j===cut.length-1)p.y=.16586;
   p.z+=.0024*rand();c.multiplyScalar(.76+.57*rand())
 });
 for(let i=0;i<(mobile?65:220);i++){
   const x=(rand()-.5)*.156,u=x/.089,v=Math.sqrt(1-u*u),f=rand();
   const h=.075+.01*Math.abs(u)+.016*f+.004*sin(12*u);
   const z=.111*v-.006+.005*rand(),l=.005*rand()+.005;
   line(head,i%3===0?0x372e28:0x211c1a,.0006+.0007*rand(),
    [[x-.003,h,z-.003],[x-.003,h+.007,z+.003],[x+.001,h+.017,z+.004],[x+l,h+.024+.004*rand(),z-.009]]);
 }
 for(const s of [-1,1]){
   shape(head,skin,s*.089,-.022,-.005,.017,.031,.018,-.22,0,-s*.2);
   shape(head,under,s*.094,-.02,.005,.009,.021,.009,-.15,0,-s*.23);
   shape(head,shade,s*.092,-.021,.012,.005,.012,.004,-.13,0,-s*.21);
   line(head,skin,.0024,[[s*.092,-.039,.016],[s*.101,-.017,.015],[s*.10,-.005,.013],[s*.097,.001,.012],[s*.092,.001,.011]]);
 }
 // A fitted notched two-button suit. Sections follow the hips, chest
 // and shoulder slope. The lapels have their own rolled edge and gorge.
 const cuts=[
   [-.132,.212,.152,.003,.8],[-.129,.216,.155,.003,1],[-.055,.217,.151,0,1],[.019,.216,.147,.002,.96],[.069,.214,.143,.001,.95],
   [.12,.205,.135,.002,.91],[.154,.203,.134,.003,.95],[.198,.205,.135,.004,1],[.275,.211,.14,.006,.96],[.349,.221,.144,.006,1],
   [.42,.238,.154,.006,.98],[.477,.245,.152,.005,1],[.522,.259,.142,0,1],[.562,.251,.129,0,.98],[.575,.221,.121,0,.94],
   [.595,.186,.111,.003,.94],[.619,.137,.10,.006,1],[.635,.095,.086,.005,.96],[.645,.084,.08,.008,.94]
 ];
 const gap=h=>.005+.087*ease((h-.195)/.411)+.055*ease((.04-h)/.19);
 function surface(x,y){
   let i=1;while(i<cuts.length-1&&cuts[i][0]<y)i++;
   const a=cuts[i-1],b=cuts[i],u=sat((y-a[0])/(b[0]-a[0]));
   return mix(a[3],b[3],u)+mix(a[2],b[2],u)*Math.sqrt(max(0,1-(x/mix(a[1],b[1],u))**2))
 }
 function panel(col,rows,s=1){
   const v=[],idx=[],u=[];
   const N=7;
   rows.forEach(([h,x,r,Z=0,fall=0],j)=>{
     for(let k=0;k<=N;k++){
       const w=k/N,X=s*mix(x,r,w),y=h+w*fall,depth=surface(X,y)+Z+.002*sin(w*PI);
       v.push(X,y,depth);u.push(w*.4,y*4);
       const q=j*(N+1)+k,l=q-N-1;
       if(j&&k<N){if(s>0)idx.push(l,l+1,q,l+1,q+1,q);else idx.push(l,q,l+1,l+1,q,q+1)}
     }
   });
   const g=new T.BufferGeometry();g.setIndex(idx);
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
   g.computeVertexNormals();add(chest,g,col);
 }
 ring(chest,ivory,[[.549,.087,.082,.009],[.588,.089,.085,.009],[.634,.079,.084,.013],[.651,.073,.082,.013]],36,.002,(p,c,a,j)=>{
    p.y-=.039*ease(cos(a))*ease(j/3)
 });
 // Shirt front, charcoal silk tie and Windsor knot.
 panel(ivory,[[.201,-.034,.034,-.01],[.248,-.044,.044,-.005],[.339,-.061,.061,-.004],[.425,-.095,.095,-.004],[.48,-.114,.114,-.004],[.538,-.112,.112,-.004],[.585,-.105,.105,-.003],[.612,-.079,.079,-.004]]);
 panel(0x171518,[[.21,-.012,.012,.002],[.285,-.029,.029,.003],[.362,-.028,.028,.004],[.429,-.024,.024,.004],[.503,-.017,.017,.007],[.563,-.011,.011,.008],[.572,-.012,.012,.007]]);
 panel(0x27232a,[[.552,-.011,.011,.011],[.569,-.018,.018,.013],[.584,-.026,.026,.014],[.594,-.021,.021,.011],[.598,-.004,.004,.01]]);
 ring(chest,steel,cuts,64,.009,(p,c,a,j)=>{
   const h=p.y,w=cuts[j][1],opening=Math.asin(sat(gap(h)/w));
   const b=(a/PI+.5),az=opening+(tau-2*opening)*b;
   p.x=w*sin(az)*(1+.007*sin(az*9+h*17));p.z=cuts[j][3]+cuts[j][2]*cos(az)+.0018*sin(az*13+h*17);
   if(abs(sin(az))>.86)c.multiplyScalar(.81)
 },-PI/2,PI/2);
 for(const s of [-1,1]){
  const lapel=[[.215,.005,.01,.004],[.282,.015,.045,.009],[.343,.03,.072,.012],[.429,.055,.113,.013],[.498,.075,.149,.013],[.559,.086,.155,.012,-.035],[.57,.087,.123,.012,-.03]];
  panel(0x30303a,lapel,s);
  panel(0x292831,[[.557,.082,.14,.011,-.014],[.58,.086,.151,.013,-.024],[.608,.086,.126,.012,-.015],[.64,.082,.09,.006,-.003]],s);
  panel(0xf6f3ef,[[.552,.05,.052,.016],[.572,.036,.063,.017],[.598,.009,.079,.014],[.618,.031,.081,.013],[.638,.062,.077,.009]],s);
  line(chest,0xcbc8c0,.0013,[[.01,.598],[.032,.578],[.051,.552],[.063,.573],[.079,.598]].map(([x,y])=>[s*x,y,surface(x,y)+.017]));
  line(chest,marine,.0027,lapel.map(([h,x])=>[s*x,h,surface(x,h)+.013]));
  panel(0x2d2e35,[[.037,.088,.177,.006,.021],[.068,.086,.177,.006,.016],[.074,.089,.177,.006,.017]],s)
 }
 panel(0x353641,[[.379,.118,.185,.008,.011],[.391,.12,.185,.008,.011]]);
 for(const h of [.111,.202]){
   const z=surface(0,h);shape(chest,0x101013,.004,h,z+.008,.012,.012,.006);
   shape(chest,trim,.004,h,z+.012,.007,.007,.003);
   line(chest,marine,.0013,[[-.001,h,z+.016],[.009,h,z+.016]])
 }
 ring(hip,pants,[[-.154,.132,.077],[-.124,.174,.096],[-.074,.197,.115],[.02,.193,.121],[.04,.182,.114]]);
 const sides=[];let palmOpen,closedFist;
 const L=.449,S=.441,H=.09;
 for(const s of [-1,1]){
   const arm=joint(chest,'Плечо',s*.218,.531,0),elbow=joint(arm,'Локоть',0,-.319,0),hand=joint(elbow,'Кисть',0,-.268,0);
   const leg=joint(hip,'Бедро',s*.092,0,0),shin=joint(leg,'Колено',0,-L,0),foot=joint(shin,s>0?'Удар':'Опора',0,-S,0);
   sides.push({s,arm,elbow,hand,leg,shin,foot});
   const sleeve=(part,rows)=>{
     ring(part,steel,rows,26,.016,(p,c,a,j)=>{if(cos(a)<-.18)c.multiplyScalar(.8)});
     if(part===elbow){
      ring(part,ivory,[[-.269,.043,.045],[-.251,.044,.046],[-.245,.043,.045]],22,.01);
      for(let j=0;j<3;j++)shape(part,0x16161b,.045*s,-.228+.015*j,.018,.005,.005,.005)
     }
   };
   sleeve(arm,[[-.363,.031,.032],[-.345,.062,.067],[-.309,.073,.081],[-.284,.074,.073,0,.77],[-.261,.078,.079],[-.243,.069,.077,0,.69],[-.223,.077,.081],[-.168,.08,.083],[-.085,.087,.096],[-.058,.093,.098],[-.009,.093,.104],[.028,.087,.097],[.049,.074,.085],[.065,.053,.062],[.073,.023,.028],[.074,.002,.002]]);
   sleeve(elbow,[[-.25,.038,.044],[-.245,.044,.049],[-.209,.048,.051],[-.198,.055,.056],[-.184,.061,.063],[-.166,.055,.056,0,.81],[-.149,.066,.065],[-.131,.061,.066,0,.78],[-.085,.07,.074],[-.06,.074,.079],[-.039,.071,.075,0,.81],[-.017,.075,.081],[.017,.073,.078],[.043,.047,.052],[.05,.002,.002]]);
   ring(hand,skin,[[-.081,.028,.044],[-.073,.032,.044],[-.04,.035,.047],[-.013,.031,.038],[.027,.032,.041],[.045,.031,.035]],16,.004);
   const fist=s>0?hand:closedFist=joint(hand,'Кулак');
   if(s<0){
     palmOpen=joint(hand,'Ладонь');
     palmOpen.visible=false;
     for(let j=0;j<4;j++){
       const z=.03-j*.021,f=(1.5-j)*-.113,L=[.081,.089,.084,.063][j];
       shape(palmOpen,skin,0,-.071-L*.46,z-L*.5*f,.011,L*.56,.010,f,0,0);
     }
     shape(palmOpen,skin,-.018,-.042,.044,.017,.041,.015,-.81,0,.11);
     shape(palmOpen,skin,-.003,-.068,.002,.033,.026,.045);
   }
   for(let j=0;j<4;j++){
     const z=.03-j*.021,len=[.031,.034,.031,.026][j];
     shape(fist,skin,-s*.007,-.082,z,.024,len,.012,0,0,-s*.46);
     shape(fist,under,-s*.028,-.083,z,.013,.021,.011,0,0,s*.52)
   }
   shape(fist,skin,-s*.027,-.049,.041,.015,.039,.019,-.31,0,-s*.47);
   shape(fist,skin,-s*.041,-.064,.022,.013,.014,.031,-.33,0,0);
   // Pressed wool trousers and leather oxfords.
   const track=(part,rows)=>{
     ring(part,pants,rows,25,.016);
     line(part,0x26262e,.0016,rows.slice(2,-2).map(([y,w,d])=>[0,y,d]));
   };
   track(leg,[[-.504,.025,.026],[-.496,.056,.061],[-.468,.075,.081],[-.434,.079,.087],[-.414,.076,.083,0,.78],[-.392,.081,.094],[-.368,.077,.085,0,.75],[-.345,.083,.089],[-.269,.089,.099],[-.137,.102,.111],[-.081,.102,.113],[-.018,.098,.109],[.035,.087,.098],[.067,.069,.071]]);
   track(shin,[[-.443,.06,.064],[-.397,.062,.068],[-.382,.073,.078],[-.368,.071,.069,0,.72],[-.35,.077,.077],[-.318,.071,.074,0,.83],[-.277,.067,.075],[-.212,.073,.083],[-.145,.08,.094],[-.107,.079,.085],[-.084,.083,.09],[-.069,.075,.08,0,.82],[-.051,.083,.09],[-.012,.078,.086],[.035,.074,.075],[.06,.039,.041]]);
   ring(foot,0x1b1716,[[-.071,.071,.151,.069],[-.047,.071,.146,.067],[-.033,.069,.144,.065],[-.009,.067,.131,.055],[.004,.065,.103,.035],[.036,.065,.085,.013],[.062,.059,.067,0]],24,.004);
   ring(foot,sole,[[-.09,.001,.001,.068,.31],[-.09,.067,.146,.067,.58],[-.081,.074,.155,.069],[-.071,.074,.155,.069],[-.058,.071,.15,.069]],24,.005,(p,c,a)=>{p.y+=.011*ease((cos(a)-.68)/.32)});
   for(let k=0;k<4;k++)box(foot,0x282426,0,.032-.011*k,.107+.019*k,.079,.004,.007,.47,0,(k%2-.5)*.26);
   line(foot,0x342f2d,.0018,[[-.059,-.041,.146],[-.044,-.023,.146],[0,-.015,.15],[.044,-.023,.146],[.059,-.041,.146]]);
 }
 for(const [parent,{v,n,u,c,idx}] of batches){
   const g=new T.BufferGeometry();
   let surface=material;
   if(parent===head&&faceMap){
     // Ears and hair use the white border of the same map to
     // preserve their vertex colours without a second draw for the head.
     for(let i=2*(rows+1)*(cols+1);i<u.length;i+=2){u[i]=.04;u[i+1]=.96}
     surface=material.clone();surface.map=faceMap
   }
   for(const [key,data,size] of [['position',v,3],['normal',n,3],['color',c,3],['uv',u,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
   g.setIndex(idx);
   const m=new T.Mesh(g,surface);m.castShadow=m.receiveShadow=true;parent.add(m)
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
   leg.rotation.set(-atan2(z,flat)-a,0,atan2(x,dy),'ZXY');shin.rotation.set(bend,0,0);
   shoeYaw.setFromAxisAngle(yAxis,yaw);
   foot.quaternion.copy(leg.quaternion).multiply(shin.quaternion).invert().multiply(shoeYaw);
   foot.rotateX(tilt)
 }
 const rest=new T.Vector3(0,-1,0),point=new T.Vector3(),pose=new T.Quaternion(),lower=new T.Quaternion(),handGoal=new T.Quaternion(),inv=new T.Quaternion();
 let cycle=.2,run=0;
 function step(t,dt,speed=0,kick=-1){
   if(kick>=0||speed>.001)mouth(0);
   palmOpen.visible=false;closedFist.visible=true;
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
   chest.rotation.set(.021+air*.006+.20*gait+.196*(land+load)+.12*kickUp,-.218*cos(pulse)*gait-.37*load+.96*twist-.39*land,.05*sin(pulse)*gait+.45*kickUp,'YZX');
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
       const pitch=-.69-.92*draw+.508*whip;
       rot.set(pitch,PI*.5*kickUp,.20*(1-kickUp),'YXZ');
       leg.quaternion.slerp(q.setFromEuler(rot),blend);
       shin.rotation.x=mix(shin.rotation.x,knee,blend);
       foot.quaternion.slerp(q.setFromEuler(rot.set(-.571*whip-.46*(1-whip),0,-.33*whip)),blend)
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
 const attributes=head.children.find(o=>o.isMesh).geometry.attributes;
 const baseColor=attributes.color.array.slice();
 // Jaw vertices are emitted in scanline order. During dialogue only the
 // rows around the mouth need to be sent back to the GPU.
 const jawStart=jaw.length?jaw[0][0]*3:0;
 const jawCount=jaw.length?(jaw[jaw.length-1][0]+1)*3-jawStart:0;
 function refreshJaw(buffer){
   if(mobile&&jawCount&&buffer.updateRanges?.length===0)buffer.addUpdateRange(jawStart,jawCount);
   buffer.needsUpdate=true
 }
 let previous=0;
 function mouth(value){
   if(value===previous)return;
   for(const [i,y,weight,shade] of jaw){
     attributes.position.setY(i,y-.009*value*weight);
     const depth=1-sat(1.76*value*shade)*.92;
     attributes.color.setXYZ(i,depth*baseColor[i*3],depth*baseColor[i*3+1],depth*baseColor[i*3+2])
   }
   refreshJaw(attributes.color);refreshJaw(attributes.position);
   previous=value
 }
 function social(t,talkAmplitude=0,wave=0){
   const speech=sat(talkAmplitude),greet=ease(wave/.25)*(1-ease((wave-.73)/.27));
   head.rotation.set(.022+.021*sin(t*3.1)+.022*speech-.102*sin(tau*wave),.029*sin(t*1.6),-.018*cos(t*2.7));
   chest.rotation.x+=.025*sin(t*1.69)+.025*greet;
   const {arm,elbow,hand}=sides[0];
   if(greet>0){
     const beat=sin(wave*5*PI);
     pose.setFromUnitVectors(rest,point.set(-.217,-.058,.222).normalize());
     lower.setFromUnitVectors(rest,point.set(.194+.02*beat,.178,-.065).normalize());
     handGoal.setFromUnitVectors(rest,point.set(.27+.27*beat,1,.029).normalize());
     handGoal.multiply(q.setFromAxisAngle(yAxis,-PI/2));
     arm.quaternion.slerp(pose,greet);
     elbow.quaternion.slerp(inv.copy(pose).invert().multiply(lower),greet);
     hand.quaternion.slerp(inv.copy(lower).invert().multiply(handGoal),greet);
     palmOpen.visible=greet>.23;closedFist.visible=!palmOpen.visible;
   }
   mouth(speech)
 }
 return {root,head,step,social,rig:{hip,chest,sides,shadow}}

}
