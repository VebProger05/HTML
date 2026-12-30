'use strict';
// Each storey owns its geometry, collision map and interaction anchors. All
// are in floor-local metres so the chase and the duel share one coordinate system.
function createFloors(T,scene,cam,surfaces,baseLevel){
 const mobile=globalThis.K13Perf?.mobile ?? (typeof matchMedia==='function' && matchMedia('(pointer: coarse)').matches);
 const {abs,sin,cos,PI,max,min,hypot}=Math,H=PI/2;
 const ids=[-1,1,2,3,4],cache=new Map();
 const names=['Подвал','Учебный корпус','Спортивный этаж','Общежитие','Крыша'];
 const rooms={
  '-1':['Секретная лаборатория','Серверная','Котельная','Архив'],
  1:['Библиотека','Лаборатория','Лекторий','Деканат'],
  2:['Спортзал','Актовый зал','Спортзал','Столовая'],
  3:['Комната 301','Комната 302','Прачечная','Комната 313'],
  4:['Антенное поле','Радиорубка','Вентиляция','Водонапорный узел']
 };
 function zone(id,x,z){
  const n=ids.indexOf(id);
  if(z>11.1)return id===4?'Выход на крышу':'Лестничный холл';
  if(z< -11.1)return id===4?'Северный парапет':'Северный переход';
  if(abs(x)>13.75)return x<0?'Западная галерея':'Восточная галерея';
  if(abs(x)<2.1||abs(z)<2&&!(id===2&&x<0))return names[n];
  return rooms[id][(x>0?1:0)+(z>0?2:0)];
 }
 const iron=0x8c968e,navy=0x32444c,black=0x15191a,cream=0xe6dcc0,ash=0xb9b59f,red=0xb33e25,
 gold=0xf1ba6a,brown=0x845331,white=0xffffff,teal=0x568d84,green=0x98f6c7;
 const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,mobile?7:10);
 const plane=new T.PlaneGeometry(1,1),sphere=new T.SphereGeometry(1,mobile?9:12,mobile?6:8),ring=new T.TorusGeometry(1,.08,mobile?4:5,mobile?10:16);
 const vv=new T.Vector3(),nn=new T.Vector3(),qq=new T.Quaternion(),ee=new T.Euler();
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const texture=cv=>{const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=mobile?1:2;return t};
 const pixel=canvas(1,1);pixel.getContext('2d').fillStyle='white';pixel.getContext('2d').fillRect(0,0,1,1);
 const tex=Object.assign({plain:texture(pixel)},surfaces);
 const vertex=`
 attribute vec4 tone;
 varying vec3 pos,N; varying vec2 tc; varying vec4 paint;
 void main(){
   pos=position;N=normal;tc=uv;paint=tone;
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`;
 const fragment=`
 varying vec3 pos,N;varying vec2 tc; varying vec4 paint;
 uniform sampler2D surface,contact;
 uniform vec3 forward,accent,walker;
 uniform float beam,clock,gain,level,burst,fine;
 float sq(float x){return x*x;}
 float light(vec3 p,float k){return 1./(1.+k*dot(p,p));}
 float bar(vec2 p){return 1./(1.+sq(p.x*.9)+sq(p.y*6.));}
 void main(){
   vec4 texel=texture2D(surface,tc);
   #ifndef OPAQUE_BATCH
     if(texel.a<.32)discard;
   #endif
   vec3 tint=sqrt(max(vec3(0.),texel.rgb))*paint.rgb;
   vec3 delta=pos-cameraPosition;
   float d=max(.001,length(delta));
   vec3 ray=delta/d;
   vec2 world=vec2(.5+pos.x/36.,.5-pos.z/30.);
   float occl=mix(.32,1.,texture2D(contact,world).r);
   float ground=1.-smoothstep(.0,.8,pos.y);
   float roof=step(3.9,level);
   vec3 p=vec3(abs(pos.x),pos.y,abs(pos.z));
   vec2 box=floor(vec2(pos.x/8.,pos.z/6.4)+.5);
   vec3 source=vec3(box.x*8.,4.7,box.y*6.4)-pos;
   #ifdef MOBILE
   vec3 normal=normalize(N);
   #else
   float grey=dot(tint,vec3(.23,.66,.11));
   vec3 dx=dFdx(pos),dy=dFdy(pos),sx=cross(dy,N),sy=cross(N,dx);
   float area=dot(dx,sx);
   vec3 normal=normalize(N-(sx*dFdx(grey)+sy*dFdy(grey))*sign(area)*min(205.,(.003+.007*fine)/max(.000001,abs(area))));
   #endif
   float focus=max(0.,dot(-ray,normal));
   float cone=dot(ray,forward);
   float flashlight=beam*(.17*smoothstep(.806,.958,cone)+.98*smoothstep(.932,.995,cone))*(.2+.8*focus);
   float mains=1.-.49*step(.978,sin(clock*4.77))*step(0.,sin(clock*61.))*step(.5,abs(box.x));
   vec3 moonlight=vec3(.32,.54,.79);
   vec3 tube=mix(vec3(.64,.82,.87),accent,.42);
   vec3 amber=vec3(1.,.34,.105);
   float overhead=light(source,.28)*(.38+.62*max(0.,dot(normal,normalize(source))));
   float sky=light(vec3(17.91,2.95,6.4)-p,.21)+light(vec3(8.,3.,14.98)-p,.24);
   float led=light(vec3(8.55,2.41,13.)-vec3(p.x,p.y,pos.z),.49);
   float hall=1.-smoothstep(1.7,2.85,p.x);
   float spot=light(vec3(0.,3.45,0.)-vec3(pos.x,pos.y,source.z),.41);
   vec3 illum=vec3(.061,.083,.101)+accent*.038;
   illum+=tube*(overhead*mains*1.41+.36*spot*hall)*(1.-roof*.87);
   illum+=mix(accent,moonlight,step(0.,level))*sky*(1.27-.8*roof);
   illum+=amber*led*1.24;
   illum+=roof*(moonlight*.32+vec3(.14,.11,.08)*max(0.,dot(normal,normalize(vec3(.2,.48,-.9)))));
   illum+=vec3(1.,.947,.829)*flashlight*light(delta,.082)*2.65;
   illum+=vec3(.84,.9,1.)*burst*1.45*light(delta,.024);
   vec3 gloss=vec3(0.);
   if(pos.y<.066&&normal.y>.45){
     vec2 jitter=normal.xz*.19;
     vec2 reflected=ray.xz/max(-ray.y,.04);
     vec2 a=pos.xz+reflected*5.82+jitter;
     vec2 b=abs(a-vec2(8.,6.4)*floor(a/vec2(8.,6.4)+.5));
     float edge=1.-smoothstep(12.,17.,max(abs(a.x),abs(a.y)));
     float sheen=.46+.27*sin(pos.x*3.+sin(pos.z*4.))+.13*cos(pos.z*2.7+pos.x*3.);
     vec2 alarm=pos.xz+reflected*2.46+jitter;
     gloss+=(tube*bar(b)*edge*(1.-roof*.88)+amber*bar(vec2(abs(alarm.x)-8.55,alarm.y-13.)))*(.23+.56*sq(1.+ray.y))*sheen;
     gloss+=moonlight*sky*sheen*.12;
     float contactShadow=light(vec3(pos.x-walker.x,0.,pos.z-walker.z),4.6);
     illum*=1.-.79*contactShadow;gloss*=1.-contactShadow;
   }
   vec3 col=(tint*illum+gloss)*mix(.74,1.,smoothstep(.0,.38,pos.y+normal.y))*mix(1.,occl,ground);
   if(paint.a>0.)col=tint*paint.a;
   float haze=1.-exp(-d*d*(.00237-roof*.001));
   vec3 fog=mix(vec3(.055,.078,.107),accent,.083)+moonlight*sky*.075+amber*led*.18;
   col=mix(col,fog,min(.92,haze));
   col+=vec3(.032,.068,.071)*beam*smoothstep(.878,1.,cone)*min(1.,d*.1);
   gl_FragColor=vec4(max(col-.009,vec3(0.))*gain,1.);
 }`;
 function build(id){
   const ordinal=ids.indexOf(id),base=id===1,roof=id===4,under=id===-1;
   let seed=76241+id*173;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const group=new T.Group();group.name='Этаж '+id;group.visible=false;scene.add(group);
   const L=base?baseLevel:{solids:[],walls:[],lockers:[],items:[]};
   const points=L.points=[],labels=L.labels=[];
   L.name=names[ordinal];L.spawn={x:0,z:13,yaw:0};L.id=id;
   L.patrol=[[-15.55,-12.9],[-15.67,-4],[-15.8,12.41],[0,12.52],[15.51,12.51],[15.64,1.3],[15.61,-12.8],[0,-12.92],[0,-5],[0,5],[0,0]].map(([x,z])=>({x,z}));
   const batches=new Map(),add=(type,x,z,extra={})=>{const v={type,x,z,...extra};points.push(v);return v};
   const side=mobile?640:1024,atlas=canvas(side,side),g=atlas.getContext('2d'),tagList=new Map();
   g.scale(side/1024,side/1024);
   const localTex={atlas:texture(atlas)};
   const U={contact:{value:null},clock:{value:0},beam:{value:1},gain:{value:1},level:{value:id},fine:{value:1},
    accent:{value:new T.Vector3(...[[.11,.78,.62],[.26,.66,.74],[.99,.60,.25],[.64,.42,.76],[.18,.49,.95]][ordinal])},
    forward:{value:new T.Vector3()},walker:{value:new T.Vector3(100,0,100)},burst:{value:0}};
   function solid(x,z,w,d,high=true,wall=false){
    const v={x,z,w,d,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2,high};
    L.solids.push(v);if(wall)L.walls.push(v);return v
   }
   // One draw call per surface instead of one per prop. Planar texture
   // coordinates preserve the scale of the broken plaster and floor tiles.
   function part(geo,x,y,z,w,h,d,color,mat='plain',angle=0,emit=0,pitch=0,bank=0,card){
     if(!batches.has(mat))batches.set(mat,{p:[],n:[],uv:[],col:[],i:[]});
     const out=batches.get(mat),idx=out.p.length/3,att=geo.attributes;
     const r=(color>>16&255)/255,gr=(color>>8&255)/255,b=(color&255)/255;
     const tile=geo===cube&&['wall','wood','metal','floor','brick','ceiling'].includes(mat);
     const sw=mat==='wall'?5:mat==='metal'||mat==='wood'?2:mat==='brick'?3:4,sh=mat==='wall'?3.6:sw;
     qq.setFromEuler(ee.set(pitch,angle,bank,'YXZ'));
     for(let k=0;k<att.position.count;k++){
       vv.fromBufferAttribute(att.position,k).multiply(temp.set(w,h,d));
       nn.fromBufferAttribute(att.normal,k);
       let u=att.uv.getX(k),v=att.uv.getY(k);
       if(tile){
          u=nn.x?(z-vv.z*nn.x)/sw:(x+vv.x*(nn.z||1))/sw;
          v=nn.y?(z-vv.z*nn.y)/sw:(y+vv.y)/sh;
       }else if(card!=null){
          u=((card%3)*340+3+u*333)/1024;v=1-(Math.floor(card/3)*85+3+(1-v)*78)/1024
       }
       vv.applyQuaternion(qq);nn.applyQuaternion(qq);
       out.p.push(x+vv.x,y+vv.y,z+vv.z);out.n.push(nn.x,nn.y,nn.z);out.uv.push(u,v);out.col.push(r,gr,b,emit)
     }
     for(const a of geo.index.array)out.i.push(idx+a)
   }
   const temp=new T.Vector3();
   const box=(...a)=>part(cube,...a);
   function rod(x,y,z,r,h,c=iron,rx=0,rz=0,m='plain',light=0){part(cylinder,x,y,z,r,h,r,c,m,0,light,rx,rz)}
   function pipe(a,b,r,c=iron,mat='plain'){
     const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
     const len=hypot(x,y,z);
     if(!len)return;
     // A local +Y cylinder tilted about X then turned around the vertical axis.
     part(cylinder,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,c,mat,Math.atan2(x,z),0,Math.acos(y/len))
   }
   function tag(text,x,y,z,w,h,angle=0,bg='#173438',fg='#d8ead8',emit=.87){
     const key=text+bg;
     if(!tagList.has(key)){
       const index=tagList.size;if(index>=36)throw Error('Floor signage capacity');
       tagList.set(key,index);g.save();g.translate(index%3*340,Math.floor(index/3)*85);
       g.fillStyle=bg;g.fillRect(0,0,340,85);g.strokeStyle=fg;g.lineWidth=2;g.strokeRect(7,7,325,70);
       g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold 34px Oswald, Arial';g.fillText(text,170,41,306);
       for(let j=0;j<320;j++){g.fillStyle=rand()<.88?'#11090050':'#eedabf36';g.fillRect(rand()*340,rand()*85,rand()*3,2)}
       g.restore()
     }
     part(plane,x,y,z,w,h,1,white,'atlas',angle,emit,0,0,tagList.get(key))
   }
   function lamp(x,z,y=5.91,c=0xa7cec9){
    for(const s of [-1,1])rod(x+s*.71,(6.9+y)/2,z,.012,6.9-y,navy);
    box(x,y,z,1.73,.107,.394,iron,'metal');
    for(let s of [-1,1])box(x,y-.07,z+s*.082,1.58,.054,.043,c,'plain',0,c===black?0:1.55)
   }
   function wall(x,z,w,d,mat='wall',c=white){
    solid(x,z,w,d,true,true);
    box(x,1.8,z,w,3.6,d,c,mat);
    box(x,5.25,z,w,3.30,d,under?0x979e99:0xc2bbb3,under?'brick':'ceiling');
    box(x,.087,z,w+.055,.17,d+.056,0x453e31,'wood');
    box(x,3.51,z,w+.085,.17,d+.084,under?0x785034:0x9d8c6c,'metal');
    box(x,6.72,z,w+.09,.29,d+.09,0xb1b5b0,'ceiling')
   }
   function locker(x,z,dir){
     L.lockers.push({x,z,dir});solid(x,z,.805,1.4);
     box(x,1.1,z,.79,2.19,1.39,0x99acaa,'metal');
     for(let s of [-1,1]){
       let p=z+s*.336;
       box(x+dir*.409,1.103,p,.052,2.087,.65,0xaab9a5,'metal');
       for(let i=0;i<6;i++)box(x+dir*.446,1.622+i*.051,p,.023,.022,.39,black);
       for(let i=0;i<4;i++)box(x+dir*.446,.188+i*.045,p,.026,.018,.39,black);
       box(x+dir*.469,1.065,p-dir*.211,.109,.197,.038,0x4c4940);
       tag('УКРЫТИЕ',x+.446*dir,1.419,p,.525,.16,H*dir,'#655934','#fff3bd')
     }
   }
   function desk(x,z,w,d,h=.84,c=cream){
     solid(x,z,w,d,false);box(x,h-.046,z,w,.092,d,c,'wood');
     for(let i of [-1,1])for(let s of [-1,1])box(x+i*(w*.5-.093),h/2-.035,z+s*(d*.5-.088),.071,h-.066,.071,iron,'metal');
     box(x,h-.175,z+d*.42,w-.21,.189,.04,0xc3b194,'wood');
   }
   function chair(x,z,angle,c){
     const s=sin(angle),a=cos(angle);
     box(x,.458,z,.51,.084,.48,c,'plain',angle);
     box(x+s*.236,.78,z+a*.236,.498,.31,.079,c,'plain',angle);
     for(const k of [-1,1])for(const v of [-1,1]){
       const h=v<0?.44:.92;
       rod(x+a*k*.202+s*v*.193,h*.5,z-s*k*.202+a*v*.193,.019,h,iron)
     }
   }
   function papers(x,y,z,n){
     for(let i=0;i<n;i++)box(x+(rand()-.5)*.24,y+.005+.013*i,z+(rand()-.5)*.15,.22,.01,.306,cream,tex.paper0?'paper'+(i%3):'plain',rand()*.83)
   }
   function stairs(s,to){
     const x=8.55*s,front=13.08,up=s>0;
     solid(x,14.04,2.95,1.92);
     add('stairs',x,12.76,{to});
     // The first flight turns at the half landing. The lower flight on
     // descending landings is behind the railing, below the loading threshold.
     const rail=0xb48f53;
     box(x,2.64,14.927,3.04,5.28,.116,0x151d1d,'brick');
     for(let k of [-1,1]){
       box(x+1.423*k,2.637,14.015,.145,5.28,1.87,0x96978c,'wall');
       box(x+1.394*k,.084,front,.175,.136,.17,iron,'metal');
       box(x+1.41*k,2.257,13.021,.096,.686,.043,0xc0ad89,'metal');
       for(let j=0;j<4;j++)box(x+1.41*k,2.01+.161*j,12.989,.081,.084,.013,j%2?black:gold)
     }
     box(x,4.935,14.023,3.02,.68,1.907,0xaeaaa0,'wall');
     box(x,2.983,13.106,2.833,.584,.172,0x282f2f,'metal');
     const label=to===-1?'ПОДВАЛ':to===4?'КРЫША':to+' ЭТАЖ';
     tag((up?'↑   ':'↓   ')+label,x,2.984,13.008,2.48,.5,PI,up?'#16433f':'#59332d',up?'#bff8e9':'#ffce99',1.06);
     box(x,2.684,13.12,2.64,.04,.16,0xffddb4,'plain',0,.93);
     const stepHeight=j=>up?(j+1)*1.32/8:j<3?(j+1)*.142:.426-(j-2)*.08;
     for(let j=0;j<8;j++){
       const z=front+(j+.5)*.198,y=stepHeight(j);
       box(x,y/2,z,2.68,y,.201,up?0x9ca49a:0x565e5a,'ceiling');
       box(x,y-.014,z-.098,2.697,.036,.038,j===0||!up&&j===2?gold:0x9a8f74,'metal');
       if(j%2===0)for(let k of [-1,1])rod(x+k*1.17,y+.407,z,.028,.865,rail)
     }
     for(const k of [-1,1]){
       const a=x+k*1.17;
       pipe([a,.93,front],[a,.85+stepHeight(2),front+.495],.048,rail);
       pipe([a,.85+stepHeight(2),front+.495],[a,.85+stepHeight(7),14.663],.048,rail);
       box(a,.918,front,.11,.056,.076,cream)
     }
     box(x,stepHeight(7)-.043,14.771,2.665,.089,.29,up?iron:black,'metal');
     box(x,2.04,14.79,1.69,1.425,.063,black);
     tag(up?'ПРОХОД  →':'←  СПУСК',x,2.128,14.741,1.415,.33,PI,'#242b27','#c4ccb5',.63);
     for(const k of [-1,1])box(x+k*1.173,2.415,12.996,.149,.124,.135,up?green:0xff7443,'plain',0,1.28);
     // A paired hanging blade sign can also be read from either direction.
     if(!roof){
       box(x,5.876,11.551,.104,.52,1.56,navy,'metal');
       for(let k of [-1,1]){
         tag(up?'ВВЕРХ':'ВНИЗ',x+k*.059,5.876,11.551,1.51,.445,H*k);
         rod(x,6.52,11.551+.49*k,.015,.81,iron)
       }
     }
   }
   function lift(){
     const x=4.65;
     add('lift',x,14.24);solid(x,14.75,2.492,.502);
     box(x,1.767,14.8,2.488,3.53,.39,0x242f2f,'metal');
     box(x,1.389,14.575,1.828,2.713,.131,black);
     for(let s of [-1,1]){
       box(x+s*.531,1.389,14.546,.773,2.664,.082,iron,'metal');
       box(x+s*.196,1.389,14.497,.029,2.627,.028,0x35312b);
       box(x+s*1.094,1.662,14.49,.195,3.24,.12,0xb7af94,'metal');
       for(let j=0;j<8;j++)box(x+s*1.094,.157+j*.081,14.425,.18,.057,.024,j%2?gold:black);
     }
     box(x,1.415,14.512,.058,2.661,.012,0x9a1f12,'plain',0,.44);
     box(x,1.079,14.44,2.03,.185,.049,0xcb9b5b,'wood',0,0,0,.14);
     tag('ЛИФТ  •  СБОЙ',x,3.1,14.527,1.85,.426,PI,'#4e1f19','#ffb074',1.13);
     box(x-.96,1.27,14.399,.17,.43,.115,black);
     for(let k of [-1,1])rod(x-.96,1.27+.099*k,14.334,.053,.041,k>0?0xff532e:0xf6be74,H,0,'plain',.89);
     for(let k=0;k<8;k++)box(x+(k-4)*.16,.037,14.402,.102,.049,.218,iron)
   }
   function surveillance(){
     const x=-4.65;
     add('camera',x,13.83);desk(x,14.501,2.42,.84,.83,ash);
     tag('ВИДЕОНАБЛЮДЕНИЕ',x,2.485,14.776,2.293,.462,PI,'#14353b','#b0e2d9',1.08);
     for(let i=0;i<4;i++){
       const a=x+(i%2-.5)*.694,y=1.154+(i>>1)*.541;
       box(a,y,14.518,.679,.533,.567,0x5b594d);box(a,y,14.214,.604,.467,.078,black);
       box(a,y+.024,14.17,.497,.35,.026,0x2d7468,'plain',0,.61);
       // Individual cathode-ray scan strips, signal traces and a status lamp.
       for(let k=0;k<13;k++)box(a,y-.126+.025*k,14.149,.49,.005,.009,0x03121a);
       for(let k=0;k<6;k++)box(a-.205+k*.073,y+.03,14.139,.049,.014+rand()*.176,.01,0x8fc0a1,'plain',0,.79);
       box(a+.22,y-.186,14.121,.046,.017,.024,i===1?red:green,'plain',0,1.46)
     }
     for(let s of [-1,1]){
       box(x+s*.931,1.069,14.471,.321,.461,.46,iron,'metal');
       for(let j=0;j<5;j++)box(x+s*.931,.961+j*.055,14.234,.252,.024,.027,black)
     }
     box(x,.869,14.111,.756,.06,.142,black);
     for(let i=0;i<11;i++)box(x-.318+i*.063,.907,14.106,.054,.021,.086,iron)
   }
   function vent(s,z,other){
     const x=s*13.727;
     add('vent',x+s*.186,z,{to:other});
     box(x,.654,z,.28,1.308,1.49,iron,'metal');
     box(x+.151*s,.599,z,.039,1.065,1.274,black);
     for(let j=0;j<11;j++)box(x+.181*s,.134+j*.091,z,.066,.029,1.239,iron,'metal',0,0,0,.38*s);
     for(let k of [-1,1])box(x+.24*s,.428,z+.549*k,.071,.729,.044,0xc48949);
     tag('ВЕНТКАНАЛ',x+.173*s,1.208,z,1.25,.211,H*s,'#193d3b','#99efd7',1.16);
     for(let k of [-1,1])box(x+.196*s,.13,z+k*.666,.052,.082,.057,green,'plain',0,1.05);
     solid(x,z,.51,1.53,false)
   }
   function landings(){
     if(ids[ordinal+1])stairs(1,ids[ordinal+1]);
     if(ids[ordinal-1])stairs(-1,ids[ordinal-1]);
     lift();surveillance();
     vent(-1,-8.56,{x:15.05,z:8.56});vent(1,8.56,{x:-15.05,z:-8.56});
     if(!roof){
      const zz=11.46;
      box(0,3.23,zz,3.56,.488,.128,0x373f39,'metal');
      for(const s of [-1,1])rod(s*1.4,5.055,zz,.017,3.261,iron);
      for(const s of [-1,1]){
       const down=ordinal>0?(ordinal===1?'ПОДВАЛ':ids[ordinal-1]+' ЭТ.'):'КАМЕРЫ';
       const up=ordinal===3?'КРЫША':ids[ordinal+1]+' ЭТ.';
       tag(s>0?'← '+down+'     •     '+up+' →':'← '+up+'     •     '+down,0,3.23,zz+s*.074,3.48,.439,s>0?0:PI,'#172d33','#d5edd7',1.04)
      }
      if(!base)tag(L.name.toUpperCase(),0,1.98,14.906,3.7,.64,PI,'#173037','#f0c489');
     }
   }
   function passage(x,z,w,title,sign){
     add('door',x,z,{axis:'x',w});
     for(let s of [-1,1]){
       box(x+s*(w*.5-.045),2.809,z,.099,5.62,.293,0x726252,'wood');
       for(let j=0;j<3;j++)box(x+s*(w*.5-.045),.23+j*.183,z,.104,.091,.298,0xdbbc80,'metal');
     }
     box(x,6.26,z,w,1.28,.224,0xabad99,'wall');
     box(x,5.573,z,w+.14,.119,.292,brown,'wood');
     for(let s of [-1,1])tag(title,x,6.05,z+s*.131,w*.936,.438,s>0?0:PI);
     tag(title,x+1.965*sign,1.923,z+(z>0?-1:1)*.145,1.53,.332,z>0?PI:0)
   }
   function room(sx,sz,title){
     const gym=id===2&&sx<0;
     const low=2.24,high=13.54;
     const ends=gym?[10.96]:[2,10.96];
     const center=6.48*sz;
     for(const end of ends){
       const gap=end===2?5.62:10.73;
       wall(sx*(low+gap-1.11)/2,sz*end,gap-low-1.11,.22);
       wall(sx*(high+gap+1.11)/2,sz*end,high-gap-1.11,.22);
       passage(sx*gap,sz*end,2.22,title,end===2?sx:-sx)
     }
     for(let edge of [low,high]){
      if(gym&&edge===low){
       wall(-edge,sz*6.01,.22,9.91);
       for(let k of [-1,1])box(-edge,2.825,k*1.038,.311,5.65,.094,brown,'wood');
       if(sz===1){
        box(-edge,6.255,0,.22,1.29,2.11,cream,'wall');
        tag('201   СПОРТЗАЛ',-edge+.135,6.04,0,1.97,.407,H);
        add('door',-edge,0,{axis:'z',w:2.1})
       }
      }else if(gym)wall(-edge,5.48*sz,.22,10.96);
      else wall(edge*sx,center,.22,8.96)
     }
     if(!gym||sz===-1)labels.push({x:8*sx,z:gym?0:center,name:title});
     if(!gym){
       tag(title,2.113*sx,2.12,center,2.44,.50,-sx*H,'#1c3739','#d9d4b8',.82);
       box(2.093*sx,1.643,center,.061,.084,1.891,0x788f86,'metal')
     }
   }
   function roomsAndCorridors(){
     const title=rooms[id];let j=0;
     for(let sz of [-1,1])for(let sx of [-1,1]){
       const num=under?'Б-'+(j+1):id===2?['201','202','201','203'][j]:['301','302','303','313'][j];
       room(sx,sz,num+'   '+title[j++].toUpperCase());
       locker(sx*14.071,sz*4.86,sx);
       if(abs(sx+sz)>1)locker(sx*1.69,sz*8.34,-sx);
     }
     for(let z of [-12.85,-6.4,0,6.4,12.85]){
       for(let x of [-15.65,-8,0,8,15.65]){
         let c=x===0?0xb5e1e3:under?0x94f8c6:id===2?0xffc492:0xb8c4de;
         lamp(x,z,6.13,rand()<.21?black:c)
       }
     }
     // Exposed conduits and expansion joints.
     for(const s of [-1,1]){
       for(let k=0;k<3;k++){
        const x=s*(1.46+k*.179);
        rod(x,6.25,0,.042+.017*k,29.89,[0xa77758,0x7d8f8e,0x525454][k],H);
        for(let i=-6;i<=6;i++)rod(x,6.25,i*2.18,.081+.017*k,.079,iron,H)
       }
       for(let i=-6;i<=6;i++)box(s*1.662,6.112,2.18*i,.67,.072,.077,0x575955,'metal');
       for(let k=-2;k<=2;k++){
        const z=5.8*k;
        pipe([1.62*s,6.173,z],[.76*s,5.83,z+.261],.015,black);
        pipe([.76*s,5.83,z+.261],[.21*s,5.75,z+.342],.015,black);
        pipe([.21*s,5.75,z+.342],[-1.62*s,6.17,z+.641],.015,black);
       }
     }
     for(const z of [-12.8,-6.4,0,6.4,12.8])for(let s of [-1,1]){
       if(under){
        box(17.94*s,2.15,z,.14,2.16,2.82,0x8c8173,'metal');
        for(let j=0;j<23;j++)box(17.82*s,1.182+.087*j,z,.107,.041,2.69,black);
        rod(17.696*s,2.97,z+.97,.051,.056,0xff6a52,0,H,'plain',1.54)
       }else{
        box(17.94*s,2.855,z,.106,4.01,2.92,0xa29075,'wood');
        box(17.855*s,2.855,z,2.702,3.829,.06,0x85acc7,tex.pane?'pane':'plain',-s*H,.77);
        for(let x of [-1.34,-.67,0,.67,1.34])box(17.794*s,2.855,z+x,.091,3.922,.054,0x8d7f63,'wood');
        for(let y of [.933,3.44,4.764])box(17.776*s,y,z,.073,.079,2.728,0x8d7f63,'wood');
        box(17.789*s,.806,z,.364,.103,3.047,ash,'wood');
        for(let k=0;k<14;k++)box(17.845*s,.397,z+k*.124-.806,.171,.621,.079,iron,'metal');
        solid(17.81*s,z,.376,3.051,false);
       }
     }
     for(const x of [-15.62,0,15.62]){
       const y=2.66;
       box(x,y,-14.92,.309,.397,.126,navy,'metal');
       box(x,y,-14.82,.246,.226,.098,0xff4c28,'plain',0,1.73);
       tag(x===0?'ЛЕСТНИЦА  ↓':'СЕВЕР',x,y-.62,-14.92,1.64,.38)
     }
   }
   // The story objects are separate rigid meshes. Removing one does not
   // invalidate the static scenery or change navigation for a second player.
   let relic,artifact;
   function clue(idx,x,z){
     const y=.904;
     desk(x,z,1.97,.884,y,brown);
     const title=['ПЛЁНКА 13','ВЫМПЕЛ','ЗАЧЁТКА','ПЕРЕДАТЧИК'][idx];
     tag(title,x,.665,z+.452,1.214,.274,0,'#4e3426','#ffce83');
     tag(title,x,.665,z-.452,1.214,.274,PI,'#4e3426','#ffce83');
     relic=add('relic',x,z,{idx,got:false});
     artifact=new T.Group();artifact.position.set(x,1.42,z);group.add(artifact);
     const marks=[];
     function piece(geo,c,X,Y,Z,w,h,d,rx=0,rz=0){
       const g=geo.clone().scale(w,h,d).rotateX(rx).rotateZ(rz).translate(X,Y,Z);
       const color=new T.Color(c),b=g.attributes.position;const col=[];
       for(let i=0;i<b.count;i++)col.push(color.r,color.g,color.b);
       g.setAttribute('color',new T.Float32BufferAttribute(col,3));marks.push(g)
     }
     if(idx===0){
       piece(cylinder,0x292321,0,0,0,.187,.113,.187,H);
       for(const s of [-1,1]){
         piece(cylinder,0xd3c19f,0,0,s*.059,.216,.018,.216,H);
         piece(cylinder,0x553832,0,0,s*.076,.039,.023,.039,H);
         for(let j=0;j<6;j++){
           const a=j*PI/3;
           piece(cylinder,0x261f20,.137*cos(a),.137*sin(a),s*.072,.046,.017,.046,H)
         }
       }
     }
     if(idx===1){
       piece(cube,0x962c27,0,.044,0,.39,.383,.035);
       for(let i=0;i<13;i++)piece(cube,0x962c27,0,-.146-i*.011,0,.39-i*.026,.014,.036);
       piece(cube,gold,0,.251,0,.493,.033,.036);
       piece(cylinder,gold,0,.059,0,.113,.054,.113,H);
       piece(cylinder,0x13444a,0,.059,0,.085,.064,.085,H);
       piece(cube,gold,0,.059,0,.069,.069,.079,0,.785)
     }
     if(idx===2){
       piece(cube,0x352320,0,0,0,.359,.47,.073);
       piece(cube,0xe6cc99,.003,0,0,.361,.448,.05);
       for(let s of [-1,1]){
         piece(cube,0x395b4d,0,0,.042*s,.366,.47,.023);
         piece(cube,gold,0,.043,.058*s,.261,.027,.014);
         piece(cube,gold,0,-.009,.058*s,.173,.013,.014);
         piece(cylinder,gold,0,.138,.058*s,.056,.017,.056,H)
       }
     }
     if(idx===3){
       piece(cube,0x526158,0,0,0,.312,.411,.182);
       piece(cylinder,0x22221a,-.101,.343,0,.014,.33,.014);
       for(let s of [-1,1]){
         piece(cube,0x8be4c2,0,.105,.093*s,.242,.085,.012);
         for(let j=0;j<6;j++)piece(cube,black,0,-.104+.019*j,.095*s,.212,.009,.014);
         piece(cylinder,0xe1b979,.072*s,.229,0,.031,.045,.03)
       }
     }
     const v=[],colors=[],index=[];
     for(let m of marks){
       const start=v.length/3;
       v.push(...m.attributes.position.array);colors.push(...m.attributes.color.array);
       for(let j of m.index.array)index.push(j+start);
       m.dispose()
     }
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
     geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(index);
     const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}));
     artifact.add(m);
     const mark=new T.Mesh(new T.OctahedronGeometry(.078),new T.MeshBasicMaterial({color:0xffc15f,wireframe:true}));
     mark.position.y=idx===3?.696:.472;artifact.add(mark)
   }
   function pipesAndTanks(){
    // Projector room: film reels, a metal cart and a bank of cool instruments.
    clue(0,-8,-6.4);
    for(let i=0;i<3;i++){
     const x=-11.76+i*2.33;
     solid(x,-9.736,1.26,1.258);
     for(const y of [.182,2.911]){
       rod(x,y,-9.736,.65,.325,iron,0,0,'metal');
       rod(x,y-.009,-9.736,.662,.046,black)
     }
     rod(x,1.54,-9.736,.479,2.50,0x195653,0,0,'plain',.54);
     for(let j=0;j<8;j++){
       const a=j*PI/4;
       rod(x+.514*cos(a),1.531,-9.736+.514*sin(a),.022,2.51,0x72aa99);
       if(j%2===0)rod(x+.503*cos(a),1.537,-9.736+.503*sin(a),.011,2.36,green,0,0,'plain',1.22)
     }
     for(const y of [.401,1.73,2.67])rod(x,y,-9.736,.529,.063,navy);
     rod(x,4.95,-9.736,.098,3.98,0x84613d);
     tag('КОНТУР 0'+(i+1),x,1.67,-9.162,.818,.207)
    }
    desk(-10.7,-3.56,3.29,.89);
    for(let j=0;j<3;j++){
      const x=-11.72+j*1.058;
      box(x,1.133,-3.579,.644,.578,.562,0xab9e82,'metal');
      box(x,1.146,-3.889,.536,.387,.05,black);
      for(let k=0;k<8;k++)box(x-.186+k*.053,1.132+.062*sin(k*1.1+j),-3.924,.044,.037,.023,green,'plain',0,.86);
      for(let s of [-1,1])rod(x+s*.157,.914,-3.897,.038,.049,iron,H)
    }
    box(-9.62,2.172,-2.16,3.327,1.487,.043,cream,tex.chalk?'chalk':'wall',PI);
    tag('ПОСТОРОННИМ ВХОД ЗАПРЕЩЁН',-8,3.2,-2.15,3.247,.532,PI,'#5e2320','#f6d5aa');
    // Server aisle. Keep the centre clear for a pursuit and for the finisher.
    for(const x of [3.49,7.23,11.02]){
     for(let j=0;j<2;j++){
      const z=-5.79-1.42*j;
      solid(x,z,1.024,1.43);
      box(x,1.296,z,1.009,2.588,1.399,0x616d72,'metal');
      for(const s of [-1,1]){
       box(x+.512*s,1.308,z,.059,2.31,1.274,0x172221);
       for(let k=0;k<11;k++){
        box(x+.546*s,.288+k*.2,z,.046,.118,1.16,0x47535a,'metal');
        for(let l=0;l<3;l++)box(x+.578*s,.288+k*.2,z-.456+l*.095,.018,.028,.047,rand()<.36?0xf78a37:green,'plain',0,rand()<.41?.25:1.04)
       }
      }
      box(x,2.612,z,.421,.058,1.404,black);
      pipe([x,2.639,z],[x+.26,3.69,z-.33],.064,navy);
      pipe([x+.26,3.69,z-.33],[x+.26,6.65,z-.33],.074,navy)
     }
    }
    // Boiler gallery: feed pipes bend over the ceiling with handwheel valves.
    for(let j=0;j<3;j++){
      const x=-11.27+j*3.23;
      solid(x,6.06,1.892,2.006);
      rod(x,1.67,6.06,.857,3.338,0xd5a274,0,0,'metal');
      part(sphere,x,3.312,6.06,.869,.378,.869,0xb98a63,'metal');
      for(let y of [.338,.543,2.675,3.258])rod(x,y,6.06,.882,.086,0x57524b);
      for(const k of [-1,1]){
        rod(x+.311*k,5.117,6.06,.087,3.218,0x826550);
        rod(x,1.295,6.06+.943*k,.09,.379,iron,H);
        part(ring,x,1.295,6.06+1.141*k,.248,.248,.248,red);
        for(let a of [0,PI/3,2*PI/3])box(x,1.295,6.06+1.142*k,.488,.032,.043,red,'plain',0,0,0,a);
        rod(x,2.196,6.06+.852*k,.19,.076,navy,H);
        rod(x,2.196,6.06+.899*k,.163,.022,0xdab98c,H,0,'plain',.64);
        box(x,2.196,6.06+.921*k,.019,.263,.022,red,'plain',0,.7,0,rand());
      }
    }
    for(let k of [-1,1]){
      rod(15.556*k,5.93,0,.187,29.936,0x976045,H);
      for(let j=-6;j<=6;j++)rod(k*15.556,5.93,j*2.24,.206,.144,0x77523c,H)
    }
    shelf(4.29,6.98,4);shelf(8.12,6.22,4);shelf(11.98,6.4,4);
    tag('АРХИВ   /   1986',8,2.714,10.804,2.822,.453,PI,'#502f23','#e4c59c')
   }
   function shelf(x,z,len){
     solid(x,z,.756,len);
     box(x,1.18,z,.14,2.36,len,brown,'wood');
     for(let k of [-1,1])box(x,1.211,z+k*(len/2-.045),.754,2.419,.085,cream,'wood');
     for(let j=0;j<6;j++){
       const h=.058+j*.456;
       box(x,h,z,.745,.077,len,iron,'metal');
       if(j===5)continue;
       for(let k=-len*.5+.092;k<len*.5-.3;){
         const w=.125+rand()*.275;
         if(rand()<.85){
          const c=[0xb39168,0x617668,0x69402f,0xae764c,0x444e51][rand()*5|0];
          box(x,h+.214,z+k+w/2,.67,.324,w-.013,c);
          for(let side of [-1,1])box(x+side*.338,h+.227,z+k+w/2,.023,.074,w*.67,cream);
         }
         k+=w
       }
     }
   }
   function matchHall(){
     // Vinyl competition mat with a centre circle, passivity band, rolled seams
     // and faded sponsor-free corner markings.
     const size=mobile?512:768,mat=canvas(size,size),c=mat.getContext('2d');
     c.scale(size/768,size/768);
     c.fillStyle='#135584';c.fillRect(0,0,768,768);
     for(const [r,color] of [[341,'#b5271a'],[285,'#d7ad49'],[46,'#ab3a26'],[40,'#d5a94b']]){
       c.fillStyle=color;c.beginPath();c.arc(384,384,r,0,2*PI);c.fill()
     }
     for(let k=0;k<8;k++){
       c.fillStyle='#0f111360';c.fillRect(0,96*k,768,1);c.fillStyle='#fff9ce22';c.fillRect(0,96*k+1,768,2)
     }
     for(let j=0;j<6000;j++){
       c.fillStyle=rand()<.5?'#0000001f':'#eec99420';
       c.fillRect(rand()*768,rand()*768,.7+rand()*1.8,rand()*1.8)
     }
     c.textAlign='center';c.font='bold 27px Oswald, Arial';c.fillStyle='#d5d6c6';
     c.fillText('ВОЛЬНАЯ БОРЬБА',384,36);c.fillText('1986',384,747);
     localTex.mat=texture(mat);
     box(-8,.018,-4.47,9.42,.045,9.42,white,'mat');
     tag('ЗАЛ БОРЬБЫ',-8,3.029,-10.841,3.391,.662,0,'#143454','#d3c59a');
     box(-7.396,4.567,-10.837,3.72,1.854,.098,black);
     tag('03     00:13     07',-7.396,4.542,-10.769,3.4,.874,0,'#181917','#edab5c',1.12);
     // Wall bars, parallel bars, hanging bags and padded horse.
     for(let j=0;j<8;j++){
       const z=-8.886+j*1.124;
       box(-13.163,1.891,z,.199,3.81,.086,cream,'wood');
       if(j<7)for(let k=0;k<13;k++)rod(-13.043,.283+k*.27,z+.56,.031,1.129,0xa9734c,H)
     }
     for(let k=0;k<3;k++){
       const x=-11.34+k*1.447,z=2.491;
       solid(x,z,.766,.765,false);
       rod(x,1.819,z,.314,1.778,k===0?navy:0x80332b);
       for(let h of [1.01,2.631])rod(x,h,z,.321,.111,black);
       for(let s of [-1,1]){
        pipe([x+s*.248,2.69,z],[x,3.402,z],.019,iron);
        pipe([x,2.69,z+s*.248],[x,3.402,z],.019,iron)
       }
       rod(x,5.103,z,.017,3.44,iron)
     }
     for(let s of [-1,1]){
       const z=4.616+s*.837;
       for(let k of [-1,1])rod(-4.451+k*.825,.678,z,.047,1.356,iron);
       rod(-4.451,1.38,z,.053,2.382,cream,0,H);
       solid(-4.451,z,2.32,.19,false)
     }
     clue(1,-8,6.2);
     box(-7.473,2.173,10.781,2.741,1.799,.083,0x353931);
     tag('ЧЕМПИОНЫ КОРПУСА',-7.473,2.834,10.731,2.412,.327,PI,'#3b2420','#ecd9a8');
     for(let k=0;k<5;k++)for(let s of [-1,1]){
       const x=-8.445+k*.48,y=2.039+s*.298;
       box(x,y,10.722,.361,.49,.032,0xd6c6a9);
       part(sphere,x,y+.015,10.691,.096,.112,.02,0x33474c);
       part(sphere,x,y-.133,10.685,.151,.078,.024,0x33474c)
     }
     for(let k=0;k<3;k++)tag('СПОРТ',-13.336,3.044,4.39+k*2.04,1.564,.352,H,'#713029','#dbc4a1')
   }
   function assembly(){
     // Low stage, velvet pleats, microphone and rows with a centre aisle.
     box(6.44,.321,-9.663,6.09,.642,2.306,0xc0ad8e,'wood');
     solid(6.44,-9.663,6.09,2.307,false);
     for(let j=0;j<3;j++){
       box(6.44,.093+j*.109,-7.96-.179*j,2.885,.184+j*.218,.224,ash,'wood')
     }
     solid(6.44,-8.213,2.888,.628,false);
     for(let k=-26;k<=26;k++){
       const x=6.44+k*.115;
       box(x,2.826,-10.68+.053*cos(k*2),.132,4.384,.119,k%2===0?0x681b26:0x411121,'plain',.245*sin(k));
       box(x,4.872,-9.814,.126,.39+.073*cos(k*.41),.147,0x631c27,'plain',.277*sin(k))
     }
     tag('ВЫПУСК   1986',6.44,3.198,-10.495,3.771,.797,0,'#691f25','#f7cf8e',.86);
     rod(6.44,.671,-8.933,.167,.05,black);
     rod(6.44,1.425,-8.933,.021,1.53,iron);rod(6.44,2.15,-8.888,.042,.213,black,H);
     for(const s of [-1,1]){
      const x=6.44+s*2.675;
      box(x,1.347,-9.625,.565,1.398,.612,0x282625);
      for(const y of [1.12,1.686])rod(x,y,-9.306,.204,.043,black,H);
      rod(x,5.546,-9.161,.044,2.709,iron);
      rod(x,4.21,-9.157,.159,.372,navy,H);
      rod(x,4.21,-8.963,.128,.052,0xf7dd98,H,0,'plain',1.36)
     }
     for(let r=0;r<3;r++)for(let s of [-1,1]){
       const z=-6.93+r*1.261,x=6.44+s*2.239;
       solid(x,z,2.055,.697,false);
       for(let k=0;k<3;k++){
         const a=x+(k-1)*.696;
         chair(a,z,.1*(rand()-.5),0x6a2b29);
         box(a,.804,z+.292,.325,.062,.015,0x996c42)
       }
     }
     for(let x of [3.464,9.414]){
       box(x,4.01,-9.72,.326,6.634,.33,0x51141b);
       box(x,1.722,-9.72,.339,.33,.333,0xe3aa68)
     }
   }
   function canteen(){
     desk(9.444,3.307,6.989,1.045,1.03,ash);
     for(let j=0;j<6;j++){
       const x=6.602+j*1.142;
       box(x,1.123,3.362,.896,.177,.603,0xb7b5a9,'metal');
       box(x,1.217,3.361,.821,.04,.554,0x352e27);
       if(j<5)box(x,1.23,3.369,.746,.019,.475,[0x815930,0x877239,0x65382e][j%3]);
       rod(x-.501,1.428,3.52,.021,.807,iron)
     }
     box(9.366,1.861,3.503,6.671,.081,.56,iron,'metal');
     tag('СТОЛОВАЯ   /   РАЗДАЧА',9.366,1.818,3.797,3.081,.304);
     for(const x of [7.132,8.936,10.751]){
       for(let j=0;j<11;j++)rod(x,1.932+.032*j,3.457,.166,.024,cream)
     }
     for(const x of [5.15,10.629]){
       for(const z of [5.93,8.449]){
         desk(x,z,2.331,.925,.792,0xd7d8c6);
         for(const s of [-1,1]){
          const a=x+.722*s,b=z+.692*s;
          chair(a,b,(s===1?0:PI)+rand()*.34,0x658474);
          solid(a,b,.554,.528,false);
          rod(a,.813,z,.145,.041,cream);
          rod(a,.832,z,.118,.014,0x8f8862);
          rod(a-.232,.855,z+.116,.046,.136,0x748b8d)
         }
       }
     }
     tag('ТАЛОНЫ',13.395,1.941,6.46,1.727,.418,-H,'#5d3121','#ffe4aa');
   }
   function dorm(){
     function cot(x,z,double,c){
       solid(x,z,1.116,2.284,double);
       const y=double?2.104:.96;
       for(let s of [-1,1]){
         for(let k of [-1,1])rod(x+.529*k,y/2,z+s*1.092,.033,y,iron);
         rod(x,y-.025,z+s*1.092,.039,1.087,iron,0,H);
         for(let j=0;j<7;j++)rod(x+.122*(j-3),y-.192,z+s*1.092,.016,.376,iron)
       }
       for(let i=0;i<=(double?1:0);i++){
         const a=.418+i*1.166;
         box(x,a,z,1.08,.105,2.182,iron,'metal');
         box(x,a+.139,z,1.024,.173,2.118,cream,'ceiling');
         box(x,a+.244,z+.288,1.036,.084,1.545,c);
         box(x,a+.297,z-.392,1.052,.058,.227,cream);
         part(sphere,x,a+.293,z-.803,.386,.107,.196,0xbfb8a1);
         for(let j=0;j<3;j++)box(x,a+.291,z+.667+.064*j,1.039,.016,.028,cream);
         box(x+.519,a+.111,z+.288,.028,.329,1.55,c)
       }
       if(double)for(let k=0;k<6;k++)rod(x-.533,.196+k*.25,z+.735,.021,.704,iron,H)
     }
     function belongings(x,z,n){
       for(let j=0;j<n;j++){
         const a=x+(j-(n-1)/2)*.566;
         box(a,.196,z,.512,.39,.244,[brown,navy,teal][j%3],'wood');
         for(let s of [-1,1])box(a+.156*s,.2,z,.046,.404,.252,iron);
         box(a,.433,z,.139,.04,.031,black);
         for(let s of [-1,1])box(a+.067*s,.412,z,.023,.052,.026,black)
       }
       solid(x,z,n*.566,.259,false)
     }
     function study(x,z){
       desk(x,z,2.346,.854,.816,brown);
       box(x-.673,.857,z,.219,.061,.137,navy);
       rod(x-.685,1.094,z,.019,.423,iron);
       part(sphere,x-.534,1.312,z,.229,.157,.213,teal);
       rod(x-.534,1.236,z,.214,.027,0xffcb71,0,0,'plain',1.33);
       papers(x+.073,.823,z,4);
       for(let i=0;i<7;i++)box(x+.679, .851+.067*i,z,.3,.062,.371,[0x355d56,0x964d44,0x68567c,0x654730][i%4],'plain',rand()*.41)
     }
     for(const x of [-12.44,-8.508,3.456,12.41]){
       cot(x,-6.14,x<0,x<0?0x4c606c:0x944439)
     }
     cot(12.405,6.574,false,0x4a745e);
     cot(3.616,6.574,false,0x654832);
     for(const s of [-1,1]){
       study(s*5.16,-10.249);
       belongings(s*9.728,-2.548,3)
     }
     study(6.649,10.204);
     belongings(11.562,2.581,4);
     clue(2,8,6.4);
     tag('313   •   НЕ БУДИТЬ',7.338,2.307,10.803,2.294,.529,PI,'#593823','#ffe3b6');
     for(let i=0;i<5;i++){
       let x=5.56+i*.688;
       box(x,1.594,-10.802,.452,.617,.041,brown,'wood',0,0,0,rand()*.18-.09);
       box(x,1.603,-10.775,.376,.561,.025,cream,tex.paper0?'paper'+(i%3):'plain')
     }
     // Threadbare rug and a CRT television in the common room.
     box(8,.009,-6.57,5.057,.012,3.82,0x80362a);
     for(let i of [-1,1]){
       box(8,.017,-6.57+i*1.685,4.84,.01,.095,0xbe9874);
       box(8+2.331*i,.017,-6.57,.097,.011,3.673,0xbe9874)
     }
     for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
       box(8+i*.87,.017,-6.57+j*.88,.475,.008,.475,0xae855e,'plain',.785);
       box(8+i*.87,.021,-6.57+j*.88,.362,.008,.362,0x703525,'plain',.785)
     }
     desk(8.336,-2.702,1.86,.824,.618);
     box(8.336,1.011,-2.702,1.144,.794,.594,0x612f23,'wood');box(8.288,1.01,-3.009,.963,.668,.047,black);
     box(8.242,1.01,-3.041,.787,.574,.039,0x88afbe,'plain',0,.453);
     for(let s of [-1,1])pipe([8.336,1.403,-2.694],[8.336+s*.41,1.982,-2.694],.009,iron);
     for(let i=0;i<16;i++)box(8.241,.743+.035*i,-3.063,.78,.014,.006,0x4e7582);
     // A pair of rows of industrial washers and some abandoned linen.
     for(let i=0;i<6;i++){
       const x=-8.673+i*1.028;
       solid(x,10.232,1.023,1.137,false);
       box(x,.642,10.232,.975,1.286,1.071,0xc0c4bf);
       box(x,1.132,9.688,.901,.181,.045,0x47535c);
       rod(x,.596,9.648,.383,.119,iron,H);
       rod(x,.596,9.583,.329,.128,black,H);
       rod(x,.596,9.507,.27,.023,0x344c51,H);
       rod(x-.309,1.143,9.627,.058,.074,cream,H);
       for(let k=0;k<3;k++)rod(x+.077+k*.097,1.138,9.659,.021,.019,k===0?red:ash,H,0,'plain',k===0?1:0)
     }
     for(let j=0;j<2;j++){
       const z=4.83+j*2.159;
       rod(-7.846,4.578,z,.016,11.114,iron,0,H);
       for(let i=0;i<6;i++){
         const x=-11.863+1.437*i;
         if(i===2&&j===0||i===4&&j===1)continue;
         const h=rand()*1.161+.834;
         for(let k=0;k<5;k++)box(x+k*.214,4.581-h/2,z+.034*(k%2),.222,h,.013,i%3===0?0x80776a:0xb8b3a5,'plain',k%2?.162:-.162);
         for(let s of [0,.82])box(x+s,4.569,z,.04,.094,.068,brown)
       }
     }
     desk(-11.841,4.337,2.231,.821,.933,ash);
     for(let i=0;i<7;i++)box(-11.611,.968+i*.07,4.337,.551,.068,.452,i%3===0?0x80776a:0xb8b3a5,'plain',rand()*.245);
   }
   let sky,rain;
   function rooftop(){
     // Far city lights and low clouds are procedural, in one sky pass.
     const skyMat=new T.ShaderMaterial({
       side:T.BackSide,depthWrite:false,uniforms:{clock:U.clock,gain:U.gain},
       vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
       fragmentShader:`
       varying vec3 dir; uniform float clock,gain;
       float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
       float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
       void main(){
         vec3 d=normalize(dir);float h=max(d.y,0.);
         vec2 p=d.xz*1.67/(h+.18)+vec2(clock*.013,0.);
         float cloud=noise(p)*.59+.26*noise(p*2.62)+.15*noise(p*5.77);
         float r=distance(d,normalize(vec3(-.57,.48,-1.)));
         vec3 moon=vec3(.62,.85,.98)*(.083/(.077+r)+.96*(1.-smoothstep(.056,.057,r)));
         vec3 c=mix(vec3(.32,.43,.52),vec3(.014,.029,.065),smoothstep(.033,.69,h))+moon;
         c*=1.08-.837*cloud;
         float a=atan(d.x,d.z)*.15915494+.5;
         for(int k=0;k<3;k++){
           float l=float(k);
           vec2 u=vec2(a*(104.-l*24.),d.y*12.);
           float y=(hash(vec2(floor(u.x),l))-.31)*3.25-l*.71;
           if(u.y<y){
             c=vec3(.041,.062,.091)*(2.06-.60*l);
             vec2 win=vec2(u.x*8.,u.y*7.);
             float v=hash(floor(win)+l);
             if(v>.82&&fract(win.x)>.52&&fract(win.y)>.48)c+=mix(vec3(.15,.24,.31),vec3(.61,.39,.16),smoothstep(.8,1.,v));
           }
         }
         gl_FragColor=vec4(c*gain,1.);
       }`});
     sky=new T.Mesh(new T.SphereGeometry(49,32,14),skyMat);
     sky.renderOrder=10;group.add(sky);
     const rainGeo=new T.BufferGeometry(),pts=[],tips=[];
     for(let i=0;i<(mobile?650:1850);i++){
       const x=rand()*38-19,y=rand()*12,z=rand()*32-16;
       pts.push(x,y,z,x,y,z+.011);tips.push(0,.221)
     }
     rainGeo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
     rainGeo.setAttribute('tip',new T.Float32BufferAttribute(tips,1));
     rain=new T.LineSegments(rainGeo,new T.ShaderMaterial({
       transparent:true,depthWrite:false,uniforms:{clock:U.clock},
       vertexShader:`
       attribute float tip;
       uniform float clock; varying float alpha;
       void main(){
         vec3 p=position;
         p.y=mod(p.y-8.5*clock,12.)+tip;
         p.x+=.23*p.y;
         alpha=(1.-smoothstep(10.,12.,p.y))*smoothstep(0.,.31,p.y)*.21;
         if(p.y<7.1&&abs(p.x-7.86)<5.91&&abs(p.z+6.48)<4.71)alpha=0.;
         gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       }`,
       fragmentShader:'varying float alpha; void main(){gl_FragColor=vec4(.48,.71,.83,alpha);}'
     }));group.add(rain);
     for(const s of [-1,1]){
       for(const [x,z,w,d] of [[18.11*s,0,.24,30.22],[0,15.11*s,36.47,.24]]){
         solid(x,z,w,d,false,true);box(x,.422,z,w,.846,d,0x92908a,'brick');box(x,.883,z,w+.096,.097,d+.094,ash,'metal');
       }
       for(let j=-5;j<=5;j++){
         const x=j*3.481;
         box(x,1.098,s*15.11,.056,.466,.056,iron,'metal');
         box(18.11*s,1.098,j*2.994,.056,.466,.056,iron,'metal')
       }
       box(0,1.343,15.11*s,36.42,.066,.059,iron,'metal');
       box(18.11*s,1.343,0,.058,.066,30.22,iron,'metal');
       for(let z of [-14.951,14.951])rod(17.879*s,1.411,z,.085,.199,0xff3a20,0,0,'plain',1.52);
       solid(s*13.15,s*8.548,.87,2.819,true,true);
       box(s*13.15,1.117,s*8.548,.87,2.236,2.819,0x939fa1,'brick');
       box(s*13.15,2.281,s*8.548,1.028,.105,2.962,iron,'metal');
       for(let k of [-1,1]){
         rod(s*13.15,2.639,s*8.548+k*.642,.328,.63,iron,0,0,'metal');
         rod(s*13.15,2.993,s*8.548+k*.642,.395,.092,iron);
       }
       locker(s*14.053,s*5.76,s);
       box(s*14.053,2.235,s*5.76,.883,.094,1.542,iron,'metal')
     }
     box(-1.964,1.98,15.28,16.72,3.94,.459,0xba9d76,'brick');box(-1.964,3.988,15.28,16.86,.188,.663,iron,'metal');
     tag('КРЫША',0,1.832,14.957,2.42,.471,PI);
     // Braced lattice tower, lightning arrester and marker beacons.
     solid(-8,-6.4,2.729,2.729);
     for(let sx of [-1,1])for(let sz of [-1,1]){
       const a=m=>[-8+sx*m[0],m[1],-6.4+sz*m[0]];
       box(-8+sx*1.063,.238,-6.4+sz*1.063,.647,.474,.647,0x777779,'ceiling');
       pipe(a([1.063,.4]),a([.214,11.4]),.063,iron);
       for(let i=0;i<8;i++){
         const y=.4+1.375*i,r=1.063-.106*i,p=a([r,y]),b=a([r-.106,y+1.375]);
         if(sx<0){p[0]+=2*r}else p[2]-=2*sz*r;
         pipe(p,b,.038,i%2?red:ash)
       }
     }
     for(let i=0;i<9;i++){
       const w=2.126-.212*i;
       for(let k of [-1,1]){
         box(-8,.4+1.375*i,-6.4+k*w/2,w,.064,.061,iron);
         box(-8+k*w/2,.4+1.375*i,-6.4,.061,.064,w,iron)
       }
     }
     rod(-8,12.829,-6.4,.089,3.021,iron);rod(-8,14.322,-6.4,.135,.192,0xff3211,0,0,'plain',1.52);
     tag('АНТЕННА  13',-8,1.45,-5.368,1.796,.413,0,'#5e2119','#ffb892');
     // Radio shack with two traversable entrances.
     room(1,-1,'РАДИОРУБКА');
     box(7.86,6.935,-6.48,11.683,.169,9.397,iron,'metal');lamp(8,-6.4,5.979,0x91ead2);
     clue(3,8,-6.4);
     for(let j=0;j<4;j++){
       const x=3.652+j*1.072;
       box(x,1.099,-10.313,1.043,2.216,.827,navy,'metal');
       solid(x,-10.313,1.044,.829);
       for(let k=0;k<10;k++){
         box(x,.291+.174*k,-9.873,.918,.143,.059,iron,'metal');
         for(let s of [-1,1])rod(x+s*.371,.291+.174*k,-9.828,.032,.025,k%3===0?green:gold,H,0,'plain',.9);
         box(x,.291+.174*k,-9.833,.37,.056,.022,black)
       }
     }
     // Heat exchangers and vent outlet towers.
     for(const z of [4.17,8.24])for(let x of [-10.694,-6.772]){
       box(x,.752,z,2.185,1.501,2.197,iron,'metal');solid(x,z,2.185,2.197,true);
       for(let i=0;i<13;i++)box(x,.219+.093*i,z-1.11,1.938,.039,.037,black);
       rod(x,1.549,z,.905,.124,black);rod(x,1.641,z,.249,.073,iron);
       for(let i=0;i<4;i++)box(x,1.647,z,1.696,.046,.117,iron,'metal',i*PI/4);
       for(let i=0;i<5;i++){
         const r=.279+i*.141;part(ring,x,1.671,z,r,r,.126,iron,'plain',0,0,H)
       }
     }
     for(let x of [6.11,10.571]){
       solid(x,6.423,2.912,2.912);
       rod(x,1.869,6.423,1.456,3.741,0x7d8f9a,0,0,'metal');
       for(let i=0;i<6;i++)rod(x,.217+i*.668,6.423,1.508,.087,iron);
       rod(x,3.814,6.423,.676,.175,navy);rod(x,4.081,6.423,.161,.51,ash);
       for(let s of [-1,1])rod(x+s*.339,2.01,4.92,.025,4.031,brown);
       for(let i=0;i<12;i++)rod(x,.257+i*.326,4.922,.024,.668,iron,0,H)
     }
     rod(8.341,4.281,6.423,.141,4.491,iron,0,H);
     labels.push({x:-8,z:-6.4,name:'Антенна'},{x:-8,z:6.4,name:'Вентиляция'},{x:8,z:6.4,name:'Баки'})
   }
   landings();
   if(base){
     for(const sx of [-1,1])for(const sz of [-1,1]){
       add('door',5.6*sx,2*sz,{axis:'x',w:2});add('door',10.8*sx,11*sz,{axis:'x',w:2});
       labels.push({x:8*sx,z:6.5*sz,name:rooms[id][(sx>0?1:0)+(sz>0?2:0)]})
     }
   }else{
     box(0,-.077,0,36.4,.154,30.4,roof?0x646e79:under?0x98a39c:0xd9d3c5,roof?'ceiling':'floor');
     if(!roof){
       box(0,6.977,0,36.4,.154,30.4,0xaaa79c,'ceiling');
       for(let s of [-1,1]){
         wall(s*18.11,0,.22,30,under?'brick':'wall');
         wall(0,s*15.11,36.4,.22,under?'brick':'wall')
       }
       roomsAndCorridors()
     }
     if(under)pipesAndTanks();
     if(id===2){matchHall();assembly();canteen()}
     if(id===3)dorm();
     if(roof)rooftop();
     for(let i=0;i<137;i++){
       const x=rand()*35-17.5,z=rand()*29-14.5;
       if(id===2&&x<0&&abs(z)<8)continue;
       if(!roof&&i%7===0)papers(x,.003,z,1);
       else{
         const r=rand()*.107+.034;
         box(x,r*.105,z,r,r*.224,r*.62,[0x57534c,0x907954,0x72655a][i%3],'ceiling',rand()*PI)
       }
     }
   }
   const unit=mobile?10:16,shadows=canvas(unit*36,unit*30),ctx=shadows.getContext('2d');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,shadows.width,shadows.height);
   ctx.translate(shadows.width/2,shadows.height/2);ctx.scale(unit,unit);
   ctx.fillStyle='#000';
   for(const v of L.solids){
     if(!Number.isFinite(v.x1+v.x2+v.z1+v.z2))continue;
     for(let i=6;i>=0;i--){
       const r=.025+i*(v.high?.084:.053);
       ctx.globalAlpha=.23/(1+i*.674);ctx.fillRect(v.x1-r,v.z1-r,v.x2-v.x1+2*r,v.z2-v.z1+2*r)
     }
   }
   U.contact.value=new T.CanvasTexture(shadows);
   localTex.atlas.needsUpdate=true;
   for(const [key,o] of batches){
     const geometry=new T.BufferGeometry();
     for(const [name,data,size] of [['position',o.p,3],['normal',o.n,3],['uv',o.uv,2],['tone',o.col,4]]){
       geometry.setAttribute(name,new T.Float32BufferAttribute(data,size))
     }
     geometry.setIndex(o.i);geometry.computeBoundingSphere();
     const surface={value:localTex[key]||tex[key]||tex.plain};
     const defines=mobile?{MOBILE:1}:{};
     if(mobile&&['floor','wall','plain','wood','metal','brick','ceiling','mat'].includes(key))defines.OPAQUE_BATCH=1;
     const material=new T.ShaderMaterial({defines,uniforms:{...U,surface},vertexShader:vertex,fragmentShader:fragment});
     const mesh=new T.Mesh(geometry,material);mesh.name='Этаж '+id+' / '+key;
     mesh.matrixAutoUpdate=false;group.add(mesh)
   }
   batches.clear();
   const oldUpdate=base&&L.update;
   let ambient,front,back,face;
   if(!base){
     ambient=new T.HemisphereLight(roof?0x9ab8e0:0xa1c4d0,0xbca383,1.14);
     front=new T.PointLight(0xffe2be,8,13,1.5);
     back=new T.DirectionalLight(0xa6d3f2,1.7);back.position.set(1,4,-6);
     face=new T.PointLight(0xffc18b,.44,3,1.6);group.add(ambient,front,back,face)
   }
   L.update=(t,torch,enemy,brightness=1,attack=0,menu=false,fx={})=>{
     if(oldUpdate)oldUpdate(t,torch,enemy,brightness,attack,menu,fx);
     U.clock.value=t;U.beam.value=+torch;U.gain.value=brightness;
     U.burst.value=min(1,max(0,fx.flash||0));U.fine.value=+(fx.high!==false);
     cam.getWorldDirection(U.forward.value);
     if(enemy?.visible&&!fx.down&&!fx.air)U.walker.value.copy(enemy.position);
     else U.walker.value.set(100,0,100);
     if(artifact){
       artifact.visible=!relic.got;
       artifact.rotation.y=t*1.014;
       artifact.position.y=1.42+.069*sin(t*2.35)
     }
     if(roof){
       sky.position.copy(cam.position);
       rain.geometry.setDrawRange(0,mobile?(fx.high===false?740:1300):(fx.high===false?1576:3700))
     }
     if(!base){
       const d2=enemy?cam.position.distanceToSquared(enemy.position):0;
       ambient.intensity=(fx.assist?1.37:attack>0?.81:1.11)*brightness;
       front.position.copy(cam.position);front.position.y+=attack>0?-.22:.25;front.position.x-=.19;
       front.color.setHex(fx.assist?0xffead7:attack>0?0xffaf87:0xffe2be);
       front.intensity=fx.occluded?0:((attack>0?.38:torch*min(5.7,.18+.43*d2)+.08)*.88*brightness+U.burst.value*min(10,d2*.35));
       if(fx.assist)front.intensity=(fx.talking?1.64:9.5)*brightness;
       if(enemy){
         face.position.copy(enemy.position);
         face.position.z+=.96*cos(enemy.rotation.y);face.position.x+=.96*sin(enemy.rotation.y);face.position.y=1.9
       }
       face.intensity=!enemy?.visible||fx.talking?0:fx.down?.06:fx.occluded?.12:fx.assist?.32:.51
     }
   };
   cache.set(id,{L,group});
   return L
 }
 function get(id){
   id=Number(id);if(!ids.includes(id))id=1;
   return cache.get(id)?.L||build(id)
 }
 function show(id){
   const current=get(id);
   for(const {L,group} of cache.values())group.visible=L===current;
   return current
 }
 show(1);return {get,show,zone}
}
