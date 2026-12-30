/*
 * Rival rig in metres. +Z points along the actor's current heading.
 * Surfaces are baked by joint, so accessories add geometry, not draw calls.
 */
window.rival13=function rival13(T,scene,kind){
 'use strict';
 const mobile=!!window.K13Perf?.mobile;
 const {sin,cos,min,max,PI,hypot}=Math,clamp=(n,a,b)=>max(a,min(n,b));
 const coach=kind===1,blind=kind===2,mop=kind===3,eternal=kind===4,librarian=kind===5,
       twin=kind===6,faceless=kind===7,math=kind===8,dean=kind===9,ghost=kind===12,friend=kind===13;
 const female=mop||librarian,student=eternal||friend,hood=ghost||twin||eternal;
 const coat=[0,0x8c2635,0xbbad97,0x447f75,0x344c65,0x763853,0x304649,0x212933,0x715238,0x232239,0,0,0x22414c,0x298d85][kind]||0x343e45;
 const trim=[0,0xf5dfbe,0x7d3032,0xeecf8c,0xfcba51,0xc0ad92,0xb1c3ba,0xb7bcb8,0xddd2af,0xe7b758,0,0,0x579eaa,0xdedbc3][kind]||0xeee7d2;
 const flesh=friend?0xb78265:faceless?0xd4cfc5:dean?0xb68773:ghost?0x1b2b32:eternal?0xa9a48d:female?0xb89c87:0xb8a08b;
 const shadow=friend?0x825042:0x806458,shoe=0x17181c,voidc=0x090c13,white=0xe6dcc8,steel=0x838584,gold=0xd4ad5d;
 const pants=coach?0x2b3146:student?0x2b3a4b:female?0x28262c:0x232630;
 const hair=blind?0x92867a:math?0x87837c:mop?0x49332b:librarian?0x4a2d24:dean?0x50403a:0x211c1c;
 const root=new T.Group();root.rotation.order="YXZ";scene.add(root);root.visible=false;
 const batch=new Map(),swatches=new Map(),mat=new T.MeshPhongMaterial({vertexColors:true,shininess:13,specular:0x12171a});
 const luminous=new T.MeshBasicMaterial({vertexColors:true});
 if(ghost)for(const m of [mat,luminous]){m.transparent=true;m.opacity=.54;m.depthWrite=false}
 function joint(parent,x=0,y=0,z=0){const j=new T.Group();j.position.set(x,y,z);parent.add(j);return j}
 const tint=(c,k)=>new T.Color(c).multiplyScalar(k).getHex();
 const dark=tint(coat,.51),highlight=tint(coat,1.35);
 function color(c){if(!swatches.has(c))swatches.set(c,new T.Color(c));return swatches.get(c)}
 const vec=new T.Vector3(),euler=new T.Euler();
 function buffer(j){if(!batch.has(j))batch.set(j,{xyz:[],tri:[],rgb:[]});return batch.get(j)}
 // Rings ordered bottom-to-top. The fifth field is the front-back displacement.
 function shape(j,c,x,y,z,rows,n=12,rot=null,pleat=0){
   if(mobile&&n>5)n=max(5,Math.round(n*.67));
   const b=buffer(j),base=b.xyz.length/3,clr=color(c);
   for(let l=0;l<rows.length;l++){
    const [h,w,d=w,f=1,dz=0,dx=0]=rows[l];
    for(let i=0;i<n;i++){
     const a=2*PI*i/n,m=1+(i%2?.5:-.5)*pleat;
     vec.set(w*sin(a)*m+dx,h,d*cos(a)*m+dz);
     if(rot)vec.applyQuaternion(rot);
     const k=f*(1+.024*cos(a*3));
     b.xyz.push(vec.x+x,vec.y+y,vec.z+z);b.rgb.push(clr.r*k,clr.g*k,clr.b*k);
     if(l){const p=base+(l-1)*n+i,q=base+(l-1)*n+(i+1)%n;b.tri.push(p,q,p+n,q,q+n,p+n)}
    }
   }
   const end=base+(rows.length-1)*n;
   for(let i=1;i<n-1;i++)b.tri.push(base,base+i+1,base+i,end,end+i,end+i+1)
 }
 function rotation(rx,ry,rz){return new T.Quaternion().setFromEuler(euler.set(rx,ry,rz))}
 function ell(j,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,n=9){
    const points=[],steps=mobile?(n>=13?5:4):(n>=13?7:5);
    for(let i=0;i<=steps;i++){let a=PI*(i/steps-.5),f=cos(a);points.push([h*sin(a),max(.0001,w*f),max(.0001,d*f),.88+.12*sin(a)])}
    shape(j,c,x,y,z,points,n,(rx||ry||rz)?rotation(rx,ry,rz):null)
 }
 function bar(j,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   const b=buffer(j),base=b.xyz.length/3,clr=color(c),rot=(rx||ry||rz)?rotation(rx,ry,rz):null;
   for(let i=0;i<8;i++){
     vec.set(((i&1)-.5)*w,(((i>>1)&1)-.5)*h,((i>>2)-.5)*d);if(rot)vec.applyQuaternion(rot);
     b.xyz.push(x+vec.x,y+vec.y,z+vec.z);b.rgb.push(clr.r,clr.g,clr.b)
   }
   for(const i of [0,2,1,1,2,3,4,5,6,6,5,7,0,4,2,2,4,6,1,3,5,5,3,7,2,6,3,3,6,7,0,1,4,4,1,5])b.tri.push(i+base)
 }
 const up=new T.Vector3(0,1,0);
 function rod(j,c,x,y,z,u,v,w,r,t=r,n=6){
    const axis=new T.Vector3(u-x,v-y,w-z),length=axis.length(),rot=new T.Quaternion().setFromUnitVectors(up,axis.normalize());
    shape(j,c,x,y,z,[[0,r,r,.8],[length,t,t,1]],n,rot)
 }
 const hips=joint(root,0,.91),spine=joint(hips,0,.04),neck=joint(spine,0,.59,.024),
       glow=joint(neck),sides=[-1,1],limbs=[];
 const W=coach?1.19:dean?1.15:female?.88:faceless?.81:student?.97:1;
 const clothed=blind||math||librarian||faceless||dean;
 const belly=dean||math?1.16:faceless?.81:1;
 const body=joint(spine),kilt=joint(hips,0,.04);body.scale.set(W,1,belly);
 shape(hips,pants,0,0,0,[[-.061,.132,.089,.55],[-.025,.168,.13,.8],[.052,.171,.132],[.097,.154,.115]]);
 shape(body,coat,0,0,0,[[-.043,.171,.144,.45],[.003,.178,.149,.81],[.017,.175,.146,.66],[.043,.171,.143,.89],[.086,.164,.134,.76],[.118,.165,.135,.96],[.145,.166,.134,.91],[.208,.166,.13],[.314,.196,.146,1,.009],[.392,.211,.148,1.16,.009],[.448,.214,.137,1.04],[.472,.225,.124],[.497,.193,.111],[.526,.117,.094,1.1],[.537,.084,.085]],16);
 shape(spine,flesh,0,.46,.022,[[.012,.077,.079],[.077,.059,.067],[.146,.057,.063,.87,.008],[.194,.062,.066]]);
 // Scarf, layers and seams extend round the figure, including the back.
 if(blind||dean||mop||librarian||faceless){
  const skirt=mop||librarian||dean,hemlength=dean?.48:skirt?.41:.23;
  shape(kilt,mop?coat:librarian?0x322631:dark,0,0,0,[[-hemlength,.237,.201,.63,-.017],[-hemlength+.019,.233,.205,.86,-.017],[-.15,.218,.2,.93],[-.062,.204,.174],[-.016,.184,.146],[.054,.151,.117]],24,null,.063);
 }
 if(clothed){
  shape(body,white,0,.45,.135,[[-.19,.006,.008,1,.009],[-.057,.07,.017],[.038,.106,.017,1,-.027],[.08,.074,.014,1,-.062]]);
  if(!blind&&!librarian){
   const tie=dean?0x8c2638:faceless?0x25212a:0x19383b;
   bar(body,tie,0,.343,.162,.031,.199,.012,.06);
   bar(body,tie,0,.458,.152,.035,.037,.021,0,0,.72)
  }
  for(const s of sides){
    rod(body,highlight,s*.115,.501,.089,s*.011,.233,.149,.047,.012);
    rod(body,dark,s*.15,.468,.096,s*.028,.291,.155,.026,.008)
  }
  for(let i=0;i<3;i++)ell(body,dean?gold:0x383435,.004,.063+i*.071,.145,.009,.009,.006,0,0,0,6)
 }
 if(librarian)for(let i=-6;i<=6;i++){
   let f=i/6;ell(body,white,f*.114,.382+.106*f*f,.169-.063*f*f,.01,.01,.01,0,0,0,6)
 }
 if(coach||twin||student||ghost){
  shape(body,dark,0,.512,0,[[-.033,.131,.115],[.021,.116,.106],[.062,.089,.092,.85]],12);
  bar(body,dark,0,.303,.16,.012,.245,.01,.05);
  for(const s of sides){
   rod(body,trim,s*.203,.44,.052,s*.058,.389,.15,.011);
   rod(body,trim,s*.071,.534,.107,s*.065,.389,.163,.003)
  }
 }
 if(coach){
   for(const s of sides)rod(body,voidc,s*.079,.519,.096,0,.301,.169,.005);
   bar(body,steel,0,.283,.178,.034,.045,.032,-.21);
   rod(body,steel,0,.273,.184,0,.257,.213,.012,.009)
 }
 if(mop){
   shape(kilt,0xb3ada0,0,0,.078,[[-.354,.188,.161,.78],[-.342,.19,.159],[-.16,.172,.145],[-.064,.164,.132],[.008,.144,.116],[.033,.123,.119]],18);
   shape(body,0xb3ada0,0,0,.058,[[-.046,.164,.137],[.123,.163,.132],[.41,.138,.139]],18);
   for(const s of sides)rod(body,0xd0cdc2,s*.091,.38,.162,s*.12,.522,.023,.019);
   bar(body,0x888b7b,.012,.112,.166,.29,.035,.024);
   bar(body,0x87978c,0,.219,.193,.173,.088,.012);
   for(let i=0;i<12;i++)ell(body,0x77705a,sin(i*14)*.105,.18+.12*cos(i*67),.19,.01+.006*sin(i),.027,.007,0,0,.15*i,6)
 }
 if(student||twin){
   const pack=twin?0x1b2926:friend?0x8b5134:0x50342e;
   shape(body,pack,0,.242,-.173,[[-.214,.111,.064,.61],[-.19,.161,.103],[-.112,.169,.104],[.105,.157,.094],[.19,.121,.071],[.213,.072,.036]]);
   bar(body,tint(pack,1.27),0,.172,-.265,.232,.13,.05);
   bar(body,0x19191a,0,.231,-.298,.235,.011,.014);
   for(const s of sides){
    rod(body,pack,s*.146,.472,-.142,s*.143,.513,.046,.032);
    rod(body,pack,s*.143,.513,.046,s*.133,.338,.138,.027);
    rod(body,pack,s*.133,.338,.138,s*.147,.087,.075,.027);
    bar(body,steel,s*.134,.325,.159,.05,.024,.016)
   }
 }
 if(dean){
   for(const s of sides){
    bar(body,trim,s*.188,.493,.012,.113,.035,.171,.016,0,-s*.13);
    rod(body,0x7c2834,s*.092,.512,.113,s*.039,.033,.147,.058,.033);
    rod(body,gold,s*.125,.505,.127,s*.062,.036,.16,.007);
    for(let i=0;i<6;i++)rod(body,gold,s*.242,.494,.063-.024*i,s*.255,.422,.064-.024*i,.005,.006)
   }
   ell(body,gold,0,.321,.197,.038,.045,.013);
   ell(body,0x9b2e2e,0,.321,.21,.019,.025,.009);
   shape(body,0x572030,0,.12,-.137,[[-.725,.41,.145,.45,-.145],[-.708,.407,.144,1,-.144],[-.332,.351,.117,.8,-.091],[.19,.298,.086,1,-.083],[.36,.211,.079]],26,null,.12)
 }
 // Skull shape and planes of the face. The blank-faced visitor has none of the facial relief.
 const jaw=joint(neck,0,.025,.015);
 shape(jaw,flesh,0,0,0,[[-.019,.028,.045,.65,.049],[-.006,.052,.059,.71,.043],[.024,.075,.08,.82,.024],[.063,.089,.1,.91,.01],[.094,.093,.107,.99,.003],[.117,.094,.1,.81,-.003],[.14,.095,.105,1,.001],[.17,.094,.102,1,-.003],[.203,.082,.09,1,-.006],[.228,.054,.064,.94,-.008],[.237,.023,.023,.87,-.009]],18);
 if(hood){
   shape(jaw,dark,0,0,-.07,[[-.113,.126,.112,.56],[-.065,.143,.137,.79],[.02,.119,.124],[.11,.121,.116],[.208,.109,.114],[.252,.068,.071],[.26,.021,.022]],14);
   for(const s of sides){
    rod(jaw,coat,.087*s,-.056,.023,.099*s,.118,.053,.045,.025);
    rod(jaw,coat,.099*s,.118,.053,.073*s,.228,.045,.027,.049);
    rod(jaw,coat,.074*s,.226,.05,0,.24,.046,.046,.052)
   }
 }
 if(!faceless){
   for(const s of sides){
     ell(jaw,flesh,.094*s,.083,-.007,.019,.035,.02);
     ell(jaw,shadow,.097*s,.084,.009,.01,.02,.005);
     ell(jaw,tint(flesh,.82),.05*s,.08,.075,.038,.019,.021,.0,s*.44);
     if(!blind){
       const yaw=s*.26;
       ell(jaw,friend?shadow:0x3f3433,.039*s,.109,.092,.034,.018,.014,0,yaw,-s*.2);
       ell(jaw,0x1a1618,.039*s,.109,.101,.024,.011,.011,0,yaw);
       ell(glow,friend?0xbfb8a3:eternal?0xc6f5c2:ghost?0x83deff:dean?0xfc471a:0xd9a478,.039*s,.134,.126,friend?.004:.006,friend?.004:.005,.004,0,yaw);
       rod(jaw,hair,s*.013,.124,.106,s*.069,.142,.078,.008,.006)
     }
   }
   shape(jaw,flesh,0,.06,.105,[[0,.013,.012,.58],[.008,.021,.018,.88],[.017,.018,.027,1,.003],[.056,.009,.012,.81],[.078,.011,.009,.84]],9);
   if(ghost||eternal){
     ell(jaw,0x22181a,0,.026,.105,.034,.028,.009);
     for(let i=0;i<5;i++)bar(jaw,0x9a8f7e,(i-2)*.011,.041,.113,.009,.01,.004)
   }else{
     for(const s of sides)rod(jaw,voidc,0,.031,.108,s*.032,(coach||librarian)?.042:.027,.098,.004,.002);
     ell(jaw,tint(flesh,.79),0,.025,.102,.018,.006,.007)
   }
   if(!blind&&!math)ell(jaw,hair,0,.196,-.019,.104,.062,.119,.065,0,0,16);
   else ell(jaw,hair,0,.154,-.073,.099,.063,.068);
   for(const s of sides){
    ell(jaw,hair,s*.085,.15,-.028,.018,.052,.083,-.12);
    if(female)rod(jaw,hair,s*.074,.151,-.016,s*.092,-.069,-.083,.036,.014)
   }
   if(math||coach||dean){
     for(const s of sides)rod(jaw,hair,s*.005,.052,.109,s*.039,.041,.102,.009,.005)
   }
   if(blind||eternal||dean){
     shape(jaw,hair,0,0,.029,[[-.064,.017,.024,.7,.045],[-.03,.049,.055,.83,.025],[.004,.071,.064,1,.013],[.017,.075,.066,1,.011]],16,null,.09);
     for(const s of sides)rod(jaw,hair,s*.076,.067,.038,s*.039,.003,.085,.014,.026)
   }
 }
 if(blind){
   shape(jaw,0x542a2a,0,.108,0,[[-.036,.103,.124],[-.025,.108,.13,1.34],[.001,.109,.132,.91],[.01,.108,.131,1.14],[.032,.105,.124]],18,rotation(.024,0,-.09));
   rod(jaw,trim,0,.12,-.116,.107,-.028,-.163,.026,.014);
   rod(jaw,trim,0,.124,-.112,-.018,-.062,-.164,.021,.014)
 }
 if(librarian||math){
   const lens=librarian?0xbd9d6d:0x342622;
   for(const s of sides){
     for(let i=0;i<12;i++){const a=i*PI/6,b=a+PI/6;rod(jaw,lens,.042*s+.032*cos(a),.105+.029*sin(a),.119,.042*s+.032*cos(b),.105+.029*sin(b),.119,.0024,.0024,4)}
     rod(jaw,lens,.074*s,.114,.118,.098*s,.1,-.032,.0025)
   }
   rod(jaw,lens,-.011,.106,.121,.011,.106,.121,.003)
 }
 if(librarian)ell(jaw,hair,0,.224,-.115,.066,.059,.072);
 if(mop){
   ell(jaw,0x97644c,0,.206,-.022,.114,.074,.131);
   rod(jaw,trim,-.054,.182,-.132,.019,-.039,-.14,.057,.017)
 }
 if(coach){
   shape(jaw,trim,0,.157,0,[[-.012,.1,.109],[.015,.104,.111]],18,rotation(.04,0,.045));
   for(const s of sides)ell(jaw,0x53332d,s*.035,.086,.099,.02,.004,.004,0,s*.39,.18*s)
 }
 if(dean){
   shape(jaw,voidc,0,.217,0,[[-.033,.11,.128],[.052,.123,.12]],12);
   bar(jaw,0x272635,0,.269,0,.294,.022,.294,0,PI/4);
   rod(jaw,gold,0,.283,0,.201,.275,0,.004);rod(jaw,gold,.201,.275,0,.2,.102,.011,.004,.012)
 }
 if(twin){
   bar(jaw,voidc,0,.048,.101,.149,.098,.036);
   for(const s of sides)rod(jaw,voidc,s*.056,.056,.101,s*.091,.08,-.023,.022)
 }
 for(const s of sides){
   const leg=joint(hips,.091*s,0,0),shin=joint(leg,0,-.418,0),foot=joint(shin,0,-.418,0);
   const shoulder=joint(spine,.211*W*s,.448,0),elbow=joint(shoulder,0,-.314,0),hand=joint(elbow,0,-.263,0);
   const palm=mop?0xc6a561:twin||ghost||dean?shoe:flesh;
   limbs.push({s,leg,shin,foot,shoulder,elbow,hand});
   shape(leg,pants,0,0,0,[[-.447,.066,.065,.69],[-.388,.071,.074,.83,.008],[-.35,.067,.077,.79],[-.272,.082,.084],[-.148,.09,.099,.96],[-.057,.092,.116,1.1],[.013,.079,.102]],11);
   shape(shin,pants,0,0,0,[[-.412,.067,.073,.68],[-.391,.074,.075,.94],[-.368,.062,.069,.72],[-.333,.063,.071,.92],[-.297,.055,.064,.89],[-.147,.072,.089,1,-.013],[-.072,.068,.071,.93],[.001,.069,.071,1],[.037,.051,.056,.94]],11);
   shape(foot,shoe,0,0,.03,[[-.082,.071,.136,.6,.015],[-.057,.072,.138,.81,.015],[-.029,.066,.133,.97,.014],[.003,.061,.084,1,-.013],[.057,.058,.068,.9,-.028]],12);
   shape(foot,coach||friend?white:0x303036,0,0,.045,[[-.088,.074,.141,.56],[-.068,.075,.141,.91]],12);
   if(mop||twin)shape(shin,0x222729,0,-.411,0,[[0,.07,.075],[.144,.079,.077],[.149,.08,.08,.76],[.169,.08,.08]]);
   if(coach||student){
     for(let i=0;i<3;i++)bar(foot,white,0,-.002-i*.007,.086+i*.018,.082,.007,.013,.25);
     if(coach){rod(leg,trim,.089*s,-.067,0,.068*s,-.416,0,.009);rod(shin,trim,.068*s,0,0,.061*s,-.39,0,.009)}
   }
   const upper=coach?1.13:faceless?.81:1;
   shoulder.scale.x=upper;shoulder.scale.z=upper;
   shape(shoulder,coat,0,0,0,[[-.333,.065,.071,.69],[-.305,.069,.074,.82],[-.286,.066,.075,.75],[-.217,.069,.079,.96],[-.148,.079,.086,1],[-.066,.082,.09,1.04],[.008,.078,.091],[.048,.057,.062,.99,-.01,-.014*s],[.064,.023,.024,1,-.01,-.024*s]],11);
   shape(elbow,coat,0,0,0,[[-.252,.049,.054,.73],[-.227,.055,.053,.91],[-.198,.053,.056,.79],[-.179,.053,.058,.98],[-.093,.065,.071,1,-.005],[-.036,.068,.074,.85],[.001,.068,.072,.92],[.032,.049,.052]],10);
   shape(elbow,coach?trim:dark,0,-.242,0,[[-.025,.051,.052],[.01,.058,.056]],10);
   if(coach||dean){
     for(let l=0;l<2;l++)shape(shoulder,trim,0,-.128-l*.028,0,[[0,.081,.088],[.012,.084,.089]],10)
   }
   ell(hand,palm,0,-.05,0,.04,.074,.052);
   ell(hand,palm,-.022*s,-.046,.044,.022,.039,.019,.34);
   const reach=faceless||ghost||mop&&s<0;
   for(let i=0;i<4;i++){
     let z=.029-.021*i,x=s*.01;
     const len=reach?.21-.022*Math.abs(i-1):.123-.007*Math.abs(i-1);
     rod(hand,palm,x,-.079,z,-.012*s,-len,z,.014,.009,5);
     if(reach)rod(hand,tint(palm,.7),-.012*s,-len,z,-.021*s,-len-.019,z+.009,.009,.005,5)
   }
   if(s===1){
    if(blind){
      rod(hand,0xd7d5c8,0,.038,0,0,-.829,.283,.017,.011);
      rod(hand,0x962d2b,0,-.676,.234,0,-.818,.28,.013);
      rod(hand,shoe,0,.053,-.006,0,-.096,.034,.023);
      ell(hand,shoe,0,-.839,.289,.019,.022,.019)
    }
    if(mop){
      rod(hand,0x9c6f4a,0,.703,-.196,0,-.783,.273,.018);
      rod(hand,0x243b35,0,.716,-.201,0,.585,-.163,.022);
      bar(hand,0x543d2e,0,-.777,.273,.425,.048,.095);
      for(let i=0;i<24;i++)rod(hand,i%2?0xa29374:0x817965,(i%12-5.5)*.032,-.785,.244+.05*(i%2),(i%12-5.5)*.032+.026*sin(i),-.873+.008*cos(i),.29+.05*cos(i),.013,.022,5)
    }
    if(math){
      rod(hand,0xb88b4d,0,.162,0,0,-.453,0,.019);
      rod(hand,0xb88b4d,0,-.453,0,0,-.453,.315,.019);
      rod(hand,0xc9954f,0,-.453,.315,0,.16,0,.02);
      for(let i=0;i<13;i++)bar(hand,0x382a22,.018,-.133-i*.023,.007,.005,.006,i%3?.012:.02)
    }
    if(twin||friend){
      rod(hand,0x101419,0,-.071,-.116,0,-.071,.104,.033);
      rod(hand,0x343b3c,0,-.071,.093,0,-.071,.191,.035,.064);
      const flash=joint(hand);flash.userData.rivalGlow=true;
      rod(flash,friend?0xffdda1:0x98e7fb,0,-.071,.193,0,-.071,.2,.05,.05,12)
    }
   }else if(librarian||blind||eternal||math||dean){
      const cover=librarian?0x783326:math?0x32565a:0x532c25;
      const book=joint(hand,.034,-.078,.032);book.rotation.set(-.37,.28,-.35);
      bar(book,white,0,0,0,.141,.204,.039);
      for(const sign of sides)bar(book,cover,0,0,.024*sign,.151,.215,.012);
      bar(book,cover,-.074,0,0,.012,.215,.056);
      bar(book,gold,.004,.052,.031,.103,.015,.003);bar(book,gold,.004,.026,.031,.083,.005,.003)
   }
 }
 // Combine geometry for each articulated body part.
 for(const [joint,b] of batch){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(b.xyz,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3));
    geometry.setIndex(b.tri);geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const lit=joint===glow||joint.userData.rivalGlow;
    const mesh=new T.Mesh(geometry,lit?luminous:mat);mesh.castShadow=!lit&&!ghost;mesh.receiveShadow=!lit;
    joint.add(mesh)
 }
 batch.clear();swatches.clear();
 if(faceless||blind||ghost){if(!glow.children.length)luminous.dispose()}
 root.scale.setScalar(dean?1.34:faceless?1.115:ghost?1.065:female?.94:friend?.985:1);
 // Cloth follows each thigh independently. Near the belt the vertices barely move.
 const drape=kilt.children[0]?.geometry, cloth=drape?.attributes.position,save=cloth?.array.slice();
 if(drape)drape.boundingSphere.radius+=.54;
 let phase=kind*1.72,weight=0,previous=-1,stagger=0;
 function pose(v,t,moving){
   root.visible=!!(v&&!v.out);if(!root.visible){previous=-1;return}
   const dt=previous<0?.016:clamp(t-previous,0,.12);previous=t;
   const stunned=v.freeze>t||v.stun>0;
   const pace=moving&&!stunned?clamp(v.speed||2,.6,6):0;
   weight+=(Number(!!pace)-weight)*min(1,dt*11);
   stagger+=(Number(stunned)-stagger)*min(1,dt*8);
   const run=weight*clamp((pace-1.42)*.34,0,1),lean=faceless?.014:blind?.18:librarian?.075:mop?.116:friend?.086:.028;
   const angle=Number.isFinite(v.angle)?v.angle:0;
   phase+=dt*(coach?9:blind?5.3:dean?5.6:6.7)*(.68+pace*.206)*max(weight,.1);
   const sway=sin(phase),stride=(.176+run*.165)*weight;
   const levitate=ghost?.12+.05*sin(3*t):0;
   root.position.set(v.x,levitate,v.z);root.rotation.y=angle;
   const bounce=(.016+.011*run)*weight;
   hips.position.y=.902+bounce*(-cos(phase*2)-.76)-run*.056-.15*stagger;
   hips.position.x=.017*weight*sway;
   hips.rotation.y=.118*cos(phase)*weight;
   spine.rotation.x=lean+run*.19+.016*sin(t*2.7)+.36*stagger;
   spine.rotation.y=-.23*cos(phase)*weight;
   spine.rotation.z=.042*sway*weight+.08*stagger;
   neck.rotation.y=(blind?.46:.12)*sin(t*(blind?2.3:1.55)+kind)+.085*weight*cos(phase);
   neck.rotation.x=-lean*.5+.027*sin(t*4.3)+run*.052+.46*stagger;
   neck.rotation.z=(faceless?.31:eternal?.21:blind?-.175:0)+.033*sin(t*3.1)+.14*stagger;
   if(ghost)neck.rotation.z+=.093*sin(t*15);
   for(const {s,leg,shin,foot,shoulder,elbow,hand} of limbs){
     // Two-link sagittal IK. The planted foot stays level; the passing foot clears the floor.
     const swing=max(0,s*sway)*weight,lift=(.093+.147*run)*swing*swing;
     const reach=(.026+stride*cos(phase))*s,dy=hips.position.y-.087-lift;
     const knee=2*Math.acos(clamp(hypot(reach,dy)/.836,.08,.9998));
     leg.rotation.x=-Math.atan2(reach,dy)-knee*.5;leg.rotation.z=s*.029;
     shin.rotation.x=knee;foot.rotation.x=-(leg.rotation.x+knee)+lift*1.84;
     foot.rotation.y=s*.104;
     let a=.08+(.39+.46*run)*weight*s*cos(phase),u=-.2-.75*run,w=0;
     const stick=s===1&&(mop||blind),book=s===-1&&(librarian||blind||eternal||math||dean);
     if(stick){a=-.278+.058*sway*weight;u=-.67-.079*cos(phase)-.19*run;w=-a-u-spine.rotation.x-.08-.14*run-.17*stagger}
     if(book){a=.11+.06*sway;u=-1.24;w=.62}
     if(s===1&&(twin||friend)){a=-.17+.08*sway;u=-1.17+.04*cos(phase);w=-a-u-spine.rotation.x+.19}
     if(math&&s===1){a=-.12+.32*cos(phase)*weight;u=-.61}
     if(faceless||ghost){a=-.29+.44*s*sin(phase)*weight;u=-.08}
     if(v.chase&&s===-1&&!book&&!friend){a-=.75;u-=.3}
     shoulder.rotation.set(a+(stick?-.26:.34)*stagger,0,s*(stick?.123:.112+.04*weight));
     elbow.rotation.x=u;
     hand.rotation.set(w,0,-shoulder.rotation.z)
   }
   if(cloth){
     const left=-sin(limbs[0].leg.rotation.x),right=-sin(limbs[1].leg.rotation.x);
     for(let i=0;i<save.length;i+=3){
       const f=clamp(.5+save[i]*4.8,0,1),y=max(0,-save[i+1]-.02);
       const dz=y*(left*(1-f)+right*f),stretch=1+.38*weight+.25*stagger;
       cloth.array[i+2]=save[i+2]*stretch+dz;
       cloth.array[i+1]=save[i+1]+.48*dz*dz/max(.06,y)
     }
     cloth.needsUpdate=true
   }
 }
 return {root,pose}
};
