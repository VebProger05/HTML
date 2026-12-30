// Coordinates are metres. Positive Z points towards the south entrance.
function buildCampus(T,scene,camera,tex) {
 const mobile=globalThis.K13Perf?.mobile ?? (typeof matchMedia==='function' && matchMedia('(pointer: coarse)').matches);
 const walls=[],solids=[],lockers=[],items=[],batches=new Map(),canvas=document.createElement('canvas');
 let seed=1422; const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const pi=Math.PI,abs=Math.abs;
 const U={beam:{value:1},forward:{value:new T.Vector3()},clock:{value:0},gain:{value:1},a:{value:0},b:{value:0},c:{value:0}};
 const vertexShader=`
 attribute vec4 tone;
 varying vec4 base; varying vec3 wp; varying vec3 n; varying vec2 tc;
 void main(){
  base=tone;wp=position;n=normal;tc=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
 }`;
 Object.assign(U,{flash:{value:0},powered:{value:0},fine:{value:1},walker:{value:new T.Vector3()},mask:{value:null}});
 const fragmentShader=`
 uniform sampler2D image,mask;
 uniform float beam,clock,gain,a,b,c,flash,powered,fine,bump,kind;
 uniform vec3 forward,walker;
 varying vec4 base; varying vec3 wp; varying vec3 n; varying vec2 tc;
 vec3 N;
 float atten(vec3 p,float k){
   float d=max(dot(p,p),.001);
   return (.18+.82*max(dot(N,p)*inversesqrt(d),0.))/(1.+d*k);
 }
 float hash(vec2 f){vec3 x=fract(vec3(f.xyx)*vec3(.1031,.1030,.0973));x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}
 float sq(float t){return t*t;}
 float hot(vec2 a,vec2 w){vec2 q=a/w;return 1./(1.+dot(q,q));}
 // A differential height map from the pigment and chipped surface.
 vec3 relief(float h){
   vec3 dx=dFdx(wp),dy=dFdy(wp);
   vec3 sx=cross(dy,n),sy=cross(n,dx);
   float area=dot(dx,sx);
   float slope=sign(area)*min(2760.,.006/max(abs(area),.0000001));
   return normalize(n-(sx*dFdx(h)+sy*dFdy(h))*slope);
 }
 void main(){
   vec4 sampleCol=texture2D(image,tc);
   vec3 paint=base.rgb*sqrt(max(sampleCol.rgb,vec3(0.)));
   vec3 v=wp-cameraPosition;
   float dist=max(length(v),.001);vec3 ray=v/dist;
   vec3 p=vec3(abs(wp.x),wp.y,abs(wp.z));
   float gray=dot(paint,vec3(.26,.58,.16));
   #ifdef MOBILE
     N=normalize(n);
   #else
     N=normalize(mix(n,relief(gray*1.94),bump*mix(.5,1.,fine)));
   #endif
   #ifndef OPAQUE_BATCH
     if(sampleCol.a<.32)discard;
   #endif
   vec3 glow=vec3(0.);
   float stutter=1.-.75*step(.955,sin(clock*3.8))*step(.0,sin(clock*53.));
   vec3 cool=vec3(.56,.89,1.);
   vec3 warm=mix(vec3(1.,.19,.054),vec3(.08,1.,.47),powered);
   vec3 moon=vec3(.31,.65,.95);
   vec3 lit=vec3(.039,.066,.093);
   float central=1.-smoothstep(2.1,2.65,p.x);
   float hall=1.-smoothstep(1.66,2.33,p.z);
   float room=smoothstep(2.,2.4,p.x)*(1.-smoothstep(13.3,13.8,p.x))*smoothstep(1.9,2.4,p.z)*(1.-smoothstep(10.8,11.4,p.z));
   vec3 source=vec3(0.,3.28,9.)-p;
   float strip=atten(source,.38);
   float mid=atten(vec3(0.,3.26,0.)-p,.47)*stutter;
   vec3 side=vec3(17.7,2.48,6.5)-p;
   float roomL=atten(vec3(8.,3.17,6.5)-p,.34);
   vec3 window=vec3(0.,2.04,-14.79)-wp;
   float north=atten(window,.24)+atten(vec3(7.9,2.16,-14.8)-vec3(p.x,p.y,wp.z),.28);
   float end=atten(vec3(.0,2.91,14.17)-wp,.54);
   float red=atten(vec3(1.91,2.35,6.)-wp,.61);
   float pickup= a*atten(vec3(-8.,1.39,-6.5)-wp,1.63)+b*atten(vec3(8.,1.39,-6.5)-wp,1.63)+c*atten(vec3(8.,1.39,6.5)-wp,1.63);
   lit+=cool*(strip*1.75*(.23+.77*central)+mid*1.71*(.44+.56*max(central,hall)));
   lit+=moon*atten(side,.22)*2.1*smoothstep(13.25,13.85,p.x);
   lit+=moon*atten(vec3(17.54,2.34,12.8)-p,.33)*1.8;
   lit+=mix(vec3(.98,.72,.42),vec3(.54,.94,1.),step(wp.x*wp.z,0.))*roomL*1.6*room;
   lit+=cool*1.18*atten(vec3(8.,3.2,13.)-p,.35)*(1.-room);
   lit+=moon*2.14*north*(1.-room);
   lit+=warm*(end*2.95+red*2.9*(1.-room));
   lit+=warm*1.6*atten(vec3(15.5,2.8,0.)-p,.45);
   lit+=vec3(1.,.49,.14)*pickup*1.86;
   float cone=dot(ray,forward);float dotN=max(0.,dot(-ray,N));
   float ring=smoothstep(.812,.942,cone)*.20+smoothstep(.94,.993,cone)*.82;
   #ifndef MOBILE
     ring+=.06*exp(-abs(cone-.95)*354.)+.027*exp(-abs(cone-.883)*395.);
   #endif
   float light=beam*ring*(.21+.79*dotN)*2.35/(1.+dist*dist*.087);
   lit+=vec3(1.,.97,.84)*light;
   lit+=flash*vec3(1.36,1.58,1.74)*(.25+.75*dotN)/(1.+dist*dist*.038);
   lit+=cool*.21*exp(-abs(p.y-5.3))*(.43+.64*exp(-abs(p.x-1.6)));
   lit*=.61+.39*smoothstep(.03,.6,wp.y+max(n.y,0.));
   if(kind==1.){
     vec2 pos=wp.xz;
     vec3 field=texture2D(mask,vec2(.5+pos.x/36.,.5-pos.y/30.)).rgb;
     float wet=smoothstep(.4,.58,field.g);
     float shiny=mix(.33,1.21,wet)*smoothstep(.13,.48,gray);
     float grain=hash(floor(pos*70.));
     vec2 wobble=N.xz*.2+(field.b-.5)*vec2(.24,.42)+vec2(.055,.1)*(grain-.5);
     vec2 reflected=ray.xz/max(-ray.y,.025);
     vec2 tubes=pos+reflected*6.64+wobble*min(6.,1.+dist*.34);
     vec2 alt=abs(tubes);
     float lightbars=hot(vec2(abs(alt.x-.094),alt.y-9.),vec2(.113,1.1))+hot(vec2(abs(alt.x-.094),alt.y),vec2(.118,1.16))*stutter;
     lightbars+=hot(alt-vec2(8.,6.5),vec2(1.,.22))+hot(alt-vec2(8.,13.),vec2(1.,.16));
     vec2 beacon=pos+reflected*2.33+wobble*2.1;
     float warning=hot(beacon-vec2(1.91,6.),vec2(.16,.41))+hot(pos+reflected*3.08+wobble-vec2(0.,14.7),vec2(.94,.29));
     warning+=hot(abs(beacon)-vec2(15.5,0.),vec2(.26,.18));
     float win=hot(beacon-vec2(0.,-14.74),vec2(1.29,1.51))+hot(abs(beacon)-vec2(17.7,6.5),vec2(1.38,1.6));
     // The flecks of light break up at grout lines and under dry dust.
     vec3 reflection=cool*(lightbars*.87)+warm*(warning*1.14)+moon*(win*.57);
     reflection+=(cool*(strip+mid)*.25+moon*north*.31+warm*(red+end)*.41)*(.48+grain);
     vec2 toBody=pos-walker.xz;
     vec2 projected=toBody+reflected*clamp(-dot(toBody,reflected)/max(.001,dot(reflected,reflected)),0.,1.97)+wobble*.6;
     float silhouette=1.-smoothstep(.08,.36,length(projected));
     float shade=1.-.63*hot(toBody+vec2(.17,-.22),vec2(.42,.68));
     float ao=mix(.14,1.,field.r);
     glow+=reflection*shiny*(.45+.75*sq(1.+ray.y))*(1.-silhouette*.81)*ao;
     lit*=ao*shade*(1.-.24*wet)*(1.-.27*wet*silhouette);
     paint*=.82+.32*field.b;
     // Strips of filtered moonlight on the floor.
     vec2 shaft=vec2(wp.x+.32*(wp.z+15.),wp.z+15.);
     float bars=smoothstep(.017,.041,abs(fract(shaft.x*1.97)-.5));
     float shadeWindow=(1.-smoothstep(1.22,1.49,abs(shaft.x)))*smoothstep(.76,1.09,shaft.y)*(1.-smoothstep(3.7,4.95,shaft.y));
     lit+=moon*(.18+.6*bars)*shadeWindow*ao;
   }else if(bump>0.){
     // Broad specular response from enamel and painted iron.
     vec3 mirror=reflect(ray,N);
     float glint=max(0.,dot(mirror,normalize(vec3(-wp.x,3.28-wp.y,sign(wp.z)*9.-wp.z))));
     glow+=bump*(cool*pow(glint,20.)*.16+pow(min(1.,dotN),42.)*light*.056);
   }
   vec3 col=paint*lit+glow;
   float emitScale=base.w;
   if(emitScale>0.){
     if(kind==2.)paint=mix(paint,vec3(paint.g*.4,paint.r,paint.r*.54),powered*(1.-smoothstep(.43,.68,paint.g)));
     if(kind==3.)paint=warm;
     if(kind==4.)emitScale*=stutter;
     col=paint*emitScale;
   }
   float haze=1.-exp(-dist*dist*.00245);
   vec3 fog=vec3(.051,.103,.134)+vec3(.14,.30,.39)*smoothstep(9.,15.,-wp.z)*exp(-p.x*.28);
   fog+=warm*.31*red+moon*.19*max(0.,p.x-15.)*side.y*side.y*.04;
   col=mix(col,fog,haze*.86);
   col+=vec3(.062,.085,.085)*beam*smoothstep(.882,1.,cone)*min(1.,dist*.09);
   col=max(col-.012,.0)*gain*vec3(.89,.96,.99);
   #ifndef MOBILE
     col+=(hash(gl_FragCoord.xy+floor(clock*10.))-.5)*.014;
   #endif
   gl_FragColor=vec4(col,1.);
 }`;
 canvas.width=canvas.height=1;canvas.getContext('2d').fillStyle='#fff';canvas.getContext('2d').fillRect(0,0,1,1);tex.plain=new T.CanvasTexture(canvas);
 function batch(id){
  if(!batches.has(id)) batches.set(id,{pos:[],normal:[],uv:[],tone:[],indices:[]});
  return batches.get(id);
 }
 // Share the two triangles on each face without joining normals across edges.
 const unit=new T.BoxGeometry(1,1,1);
 const cube=(mobile?unit:unit.toNonIndexed()).attributes;
 function indexShape(buf,geometry){
   const start=buf.pos.length/3;
   for(const i of geometry.index.array)buf.indices.push(start+i);
 }
 let lift=0;
 function box(x,y,z,w,h,d,color=0xffffff,id='plain',rot=0,em=0){
  y+=lift;
  const buf=batch(id),cos=Math.cos(rot),sin=Math.sin(rot);
  const r=(color>>16&255)/255,g=(color>>8&255)/255,b=(color&255)/255;
  let sw=1,sh=1,sd=1;
  if(id==='wall'){sw=5;sh=3.6;sd=5}
  else if(['wood','metal','brick','floor','ceiling'].includes(id))sw=sh=sd=(id==='wood'||id==='metal'?2:id==='brick'?3:4);
  const tile=sw!==1;
  if(mobile)indexShape(buf,unit);
  for(let j=0;j<cube.position.count;j++){
   let a=w*cube.position.getX(j),e=h*cube.position.getY(j),f=d*cube.position.getZ(j);
   const nx=cube.normal.getX(j),ny=cube.normal.getY(j),nz=cube.normal.getZ(j);
   buf.pos.push(x+cos*a+sin*f,y+e,z-sin*a+cos*f);buf.normal.push(cos*nx+sin*nz,ny,cos*nz-sin*nx);
   if(tile)buf.uv.push((nx?(-f*nx+z)/sd:(a*(nz||1)+x)/sw),ny?(-f*ny+z)/sd:(y+e)/sh);
   else buf.uv.push(cube.uv.getX(j),cube.uv.getY(j));
   buf.tone.push(r,g,b,em);
  }
 }
 function solid(x,z,w,d,high=true){
  let rect={x,z,w,d,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2,high};solids.push(rect);return rect;
 }
 function paint(id,w,h,draw){
  const scale=mobile?.625:1,cv=document.createElement('canvas');
  cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);
  const ctx=cv.getContext('2d');ctx.scale(cv.width/w,cv.height/h);draw(ctx,w,h);
  let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=mobile?1:4;tex[id]=map;
 }
 function stamp(id,title,bg='#172e38',ink='#eee6cc'){
  if(tex[id])return;
  paint(id,512,136,(ctx,w,h)=>{
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(8,8,w-16,h-16);
   ctx.fillStyle=ink;ctx.font='56px Oswald, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,w/2,h/2-2,w-46);
   for(let i=0;i<(mobile?430:1200);i++){ctx.fillStyle='rgba(5,12,10,'+rand()*.55+')';ctx.fillRect(rand()*w,rand()*h,rand()*5,rand()*3)}
  });
 }
 for(let k=0;k<3;k++)paint('paper'+k,156,218,(ctx,w,h)=>{
  ctx.fillStyle=['#ccbea3','#ddd7be','#d5cbb4'][k];ctx.fillRect(0,0,w,h);ctx.fillStyle='#473b31';ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.fillText(['РАСПИСАНИЕ','ПРИКАЗ № 13','ОБЪЯВЛЕНИЕ'][k],w/2,26);
  for(let i=0;i<17;i++){ctx.globalAlpha=.42+rand()*.45;ctx.fillRect(14,42+i*8,75+rand()*52,2)}
  ctx.strokeStyle='#445870';ctx.lineWidth=2;ctx.beginPath();ctx.arc(112,173,20,0,2*pi);ctx.stroke();
 });
 paint('chalk',768,384,(ctx,w,h)=>{
  ctx.fillStyle='#344a42';ctx.fillRect(0,0,w,h);ctx.fillStyle='#e6e1c4';ctx.font='italic 35px Georgia';
  ['Лекция № 13','∫  f(x) dx = F(b) − F(a)','y = sin (ωt + φ)','03.11.1986'].forEach((s,i)=>ctx.fillText(s,41,58+85*i));
  ctx.strokeStyle='#ddd8b0';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(444,190);ctx.lineTo(743,190);ctx.moveTo(590,48);ctx.lineTo(590,333);ctx.stroke();
  ctx.beginPath();for(let i=0;i<290;i++)ctx.lineTo(445+i,187-83*Math.sin((i-145)*.037));ctx.stroke();
  for(let i=0;i<(mobile?13000:55000);i++){ctx.fillStyle=rand()<.8?'#25372f36':'#dadaca33';ctx.fillRect(rand()*w,rand()*h,rand()*4,1)}
 });
 paint('pane',384,540,(ctx,w,h)=>{
  const gr=ctx.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#243f4e');gr.addColorStop(.7,'#6997ad');gr.addColorStop(1,'#507487');ctx.fillStyle=gr;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#203737b0';
  function branch(x,y,r,ang){if(r<11)return;let b=x+Math.cos(ang)*r,e=y+Math.sin(ang)*r;ctx.lineWidth=r*.055;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(b,e);ctx.stroke();branch(b,e,r*.76,ang-.36-rand()*.3);branch(b,e,r*.76,ang+.14+rand()*.25)}
  branch(28,545,150,-1.22);branch(383,540,127,-1.51);
  for(let b=0;b<9;b++){
    const x=rand()*(w+72)-67,y=151+rand()*111;
    ctx.fillStyle='#1b364863';ctx.fillRect(x,y,77,h-y);
    for(let i=0;i<4;i++)for(let j=0;j<6;j++)if(rand()<.25){
      ctx.fillStyle=rand()<.34?'#ffbc6237':'#9fd3e513';ctx.fillRect(x+6+i*18,y+13+j*26,10,15);
    }
  }
  ctx.strokeStyle='#0e171f97';
  for(let j=0;j<5;j++){
    let x=55+j*64,y=22+rand()*310;
    for(let k=0;k<6;k++){
      let a=rand()*pi*2,b=x,c=y;
      ctx.beginPath();ctx.moveTo(b,c);
      for(let i=0;i<2+rand()*6;i++){
        b+=Math.cos(a)*(6+rand()*12);c+=Math.sin(a)*(6+rand()*12);
        a+=rand()*.84-.42;ctx.lineTo(b,c);
      }
      ctx.strokeStyle='#1023349c';ctx.lineWidth=1.43;ctx.stroke();
      ctx.save();ctx.translate(.83,.91);ctx.strokeStyle='#e9faff70';ctx.lineWidth=.78;ctx.stroke();ctx.restore();
    }
  }
  for(let j=0;j<92;j++){
    const x=rand()*w,y=rand()*h,len=rand()*rand()*179;
    const fill=ctx.createLinearGradient(x,y,x,y+len+.1);
    fill.addColorStop(0,'#17282a57');fill.addColorStop(1,'#43545300');
    ctx.fillStyle=fill;ctx.fillRect(x,y,rand()*3+.4,len);
  }
  for(let i=0;i<(mobile?3100:12000);i++){ctx.fillStyle='rgba(5,21,21,'+rand()*.42+')';ctx.fillRect(rand()*w,rand()*h,rand()*3,rand()*13)}
 });
 // Worn lithographs and institutional notices, drawn once into their materials.
 function distressed(g,w,h,amount=mobile?1300:3700){
   for(let k=0;k<amount;k++){
     g.fillStyle=rand()>.43?'#493a2742':'#f6e6c82f';
     g.fillRect(rand()*w,rand()*h,rand()*4+.4,rand()*4+.4);
   }
   for(let j=0;j<6;j++){
     const x=rand()*w,f=g.createLinearGradient(x,0,x+8,0);
     f.addColorStop(0,'#00000000');f.addColorStop(.48,'#130a0336');f.addColorStop(.51,'#fcf2dd52');f.addColorStop(1,'#ffffff00');
     g.fillStyle=f;g.fillRect(x,0,8,h);
   }
   g.globalCompositeOperation='destination-out';
   for(let i=0;i<38;i++){
     g.beginPath();g.arc(rand()*w,rand()>.5?0:h,1+rand()**3*9,0,pi*2);g.fill();
   }
   g.globalCompositeOperation='source-over';
 }
 paint('chart',394,574,(g,w,h)=>{
   g.fillStyle='#d1bd91';g.fillRect(0,0,w,h);
   g.fillStyle='#832719';g.fillRect(12,12,w-24,71);
   g.font='bold 28px Arial';g.textAlign='center';g.fillStyle='#f4dba9';g.fillText('ТЕХНИКА БЕЗОПАСНОСТИ',w/2,58,w-42);
   for(let k=0;k<6;k++){
     const x=19+k%2*182,y=110+Math.floor(k/2)*147;
     g.fillStyle='#9e4229';g.fillRect(x,y,154,4);
     g.strokeStyle='#353933';g.lineWidth=4;g.beginPath();g.moveTo(x+22,y+93);g.lineTo(x+77,y+14);g.lineTo(x+132,y+93);g.closePath();g.stroke();
     g.font='bold 48px Arial';g.fillStyle='#2a302d';g.fillText(['!','ϟ','!','×','!','ϟ'][k],x+77,y+81);
     for(let j=0;j<5;j++)g.fillRect(x+5,y+102+6*j,88+rand()*59,2);
   }
   distressed(g,w,h);
 });
 paint('poster',386,552,(g,w,h)=>{
   g.fillStyle='#dcc599';g.fillRect(0,0,w,h);g.fillStyle='#203b41';g.fillRect(14,13,w-28,h-28);
   g.textAlign='center';g.font='bold 59px Oswald,Arial';g.fillStyle='#eedaaa';g.fillText('ФИЗИКА',w/2,85,w-50);
   g.font='24px Arial';g.fillText('СТРОЕНИЕ АТОМА',w/2,128,w-50);
   for(let j=0;j<3;j++){
     g.beginPath();g.ellipse(192,286,140,48,j*pi/3,0,pi*2);g.lineWidth=3;g.strokeStyle='#dcc896';g.stroke();
     g.fillStyle='#eda754';g.beginPath();g.arc(192+140*Math.cos(j*pi/3),286+140*Math.sin(j*pi/3),11,0,7);g.fill();
   }
   g.fillStyle='#cd4423';g.beginPath();g.arc(192,286,27,0,7);g.fill();
   g.fillStyle='#e1c596';for(let j=0;j<10;j++)g.fillRect(48,438+j*8,190+rand()*94,3);
   distressed(g,w,h);
 });
 paint('clock',384,384,(g,w,h)=>{
   g.translate(w/2,h/2);
   function disc(r,col){g.fillStyle=col;g.beginPath();g.arc(0,0,r,0,pi*2);g.fill()}
   disc(190,'#282a25');disc(181,'#645848');disc(170,'#bfae88');disc(157,'#e5d8ae');
   g.fillStyle='#18191a';g.font='bold 38px Arial';g.textAlign='center';g.textBaseline='middle';
   for(let i=0;i<60;i++){
     if(i%5===0)g.fillText(i/5||12,122*Math.sin(i*pi/30),-122*Math.cos(i*pi/30));
     g.save();g.rotate(i*pi/30);g.fillRect(-2,-161,4,i%5===0?16:7);g.restore();
   }
   g.fillRect(-5,-87,10,106);g.rotate(1.36);g.fillRect(-4,-146,8,172);disc(12,'#723124');
   for(let i=0;i<(mobile?850:2400);i++){g.fillStyle='#58431b30';g.fillRect(rand()*350-175,rand()*350-175,rand()*3,rand()*5)}
 });
 paint('brickHole',440,362,(g,w,h)=>{
   let ang=0;g.translate(w*.5,h*.5);g.beginPath();
   for(let i=0;i<200;i++){
      let r=.67+.11*Math.sin(ang*3.8)+.07*Math.cos(ang*9)+.112*rand()+.08*Math.sin(ang*14);
      g.lineTo(Math.cos(ang)*w*r*.495,Math.sin(ang)*h*r*.49);ang+=pi/100;
   }
   g.closePath();g.lineWidth=16;g.strokeStyle='#867256';g.stroke();g.lineWidth=9;g.strokeStyle='#3a3122';g.stroke();g.clip();
   g.drawImage(tex.brick.image,-w*.51,-h*.51,w*1.25,h*1.4);
   g.fillStyle='#40271945';g.fillRect(-w*.5,-h*.5,w,h);
 });
 function pipe(points,r=.015,col=0x171918,steps=14,edges=5){
   const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p[0],p[1]+lift,p[2])));
   if(mobile){steps=Math.min(8,steps);edges=Math.min(6,edges)}
   const geo=new T.TubeGeometry(c,steps,r,edges,false);
   const src=geo.attributes,buf=batch('plain');
   if(mobile)indexShape(buf,geo);
   const count=mobile?src.position.count:geo.index.count;
   for(let j=0;j<count;j++){
     const i=mobile?j:geo.index.array[j];
     let a=src.position,e=src.normal;
     buf.pos.push(a.getX(i),a.getY(i),a.getZ(i));buf.normal.push(e.getX(i),e.getY(i),e.getZ(i));
     buf.uv.push(0,0);buf.tone.push((col>>16&255)/255,(col>>8&255)/255,(col&255)/255,0);
   }
   geo.dispose();
 }
 function rod(x,z,y,h,r,col,edges=9){
   pipe([[x,y,z],[x,y+h,z]],r,col,1,edges);
 }
 const cream=0xe2ddc8,dark=0x393a34,tan=0xa59781,iron=0x666458;
 box(0,-.08,0,36.3,.16,30.3,0xffffff,'floor');
 box(0,6.98,0,36.3,.16,30.3,0xe5e4da,'ceiling');
 function wall(x,z,w,d){
  walls.push(solid(x,z,w,d));
  box(x,1.8,z,w,3.6,d,0xffffff,'wall');
  box(x,.081,z,w+.061,.162,d+.061,0x59594d,'wood');
  box(x,3.52,z,w+.075,.145,d+.075,0x92867a);
  box(x,5.25,z,w,3.3,d,0xc0beb2,'wall');
  box(x,6.74,z,w+.087,.24,d+.087,0xb0afa3);
  box(x,6.57,z,w+.038,.044,d+.038,0x928e84);
 }
 wall(0,-15.1,36.4,.2);wall(0,15.1,36.4,.2);wall(-18.1,0,.2,30);wall(18.1,0,.2,30);
 for(let sx of [-1,1])for(let sz of [-1,1]){
  let X=8*sx,Z=6.5*sz;
  // Entrances on two perpendicular corridors leave more than one escape route.
  for(let z of [2,11]){
   const l=z===2?5.6:10.8;
   let x1=2.25,x2=13.5;
   wall(sx*(x1+l-1)/2,z*sz,l-1-x1,.22);wall(sx*(l+1+x2)/2,z*sz,x2-l-1,.22);
   box(sx*l,6.22,z*sz,2,1.36,.22,cream,'wall');
   box(sx*l,5.54,z*sz,2.22,.145,.34,0x8b8175,'wood');
   for(let u of [-.975,.975])box(sx*(l+u),2.77,z*sz,.128,5.54,.34,0xb3b6a8,'wood');
   const id='room'+sx+sz;
   let title=sz<0?(sx<0?'101   БИБЛИОТЕКА':'102   ЛАБОРАТОРИЯ'):(sx<0?'103   ЛЕКТОРИЙ':'104   ДЕКАНАТ');
   stamp(id,title);
   box(sx*l,5.99,z*sz+(z===2?-sz:sz)*.139,1.91,.54,.044,0xffffff,id,0,.77);
   box(sx*(l+1.83),2.02,z*sz+(z===2?-sz:sz)*.143,1.52,.40,.05,0xffffff,id,0,.62);
  }
  wall(2.25*sx,Z,.22,9);wall(13.5*sx,Z,.22,9);
  box(13.5*sx,6.6,13*sz,.38,.58,4,cream,'wall');
  // Sealed service doors on the main hall.
  let x=2.126*sx,z=sz*4.24;
  box(x,1.27,z,.11,2.54,1.47,0xa39887,'wood');
  for(let k of [-1,1])box(x-.08*sx,1.29,z+k*.702,.16,2.58,.12,dark,'wood');
  box(x-.08*sx,2.536,z,.16,.12,1.6,dark,'wood');
  for(let y of [.61,1.79])box(x-.063*sx,y,z,.07,.91,1.07,0xbab6ad,'wood');
  box(x-.13*sx,1.12,z+.48,.21,.05,.276,0xaf9661);
  let n=''+(200+(sx+1)+(sz+1)*2+1);stamp(n,n,'#40342a');
  box(x-.109*sx,1.84,z,.032,.164,.52,0xffffff,n);
  for(let j=0;j<2;j++)box(x-.17*sx,.95+j*.51,z,.085,.16,1.82,0xd5be9b,'wood'); 
  // Notice boards and timetables.
  if(sx*sz>0){
   let bz=sz*8.69;
   box(sx*2.09,1.746,bz,.13,1.35,2.85,0xaf997b,'wood');
   box(sx*2.01,1.746,bz,.044,1.21,2.72,0x59534a);
   for(let j=0;j<14;j++) if(rand()>.17)box(sx*(1.975+rand()*.006),1.97-.49*(j%2)+rand()*.05,bz-1.14+.37*Math.floor(j/2),.018,.41,.29,0xffffff,'paper'+j%3);
  }
 }
 // Night windows, wood mullions, painted iron radiators.
 function windowAt(x,z,angle){
  function part(u,y,v,w,h,d,col,mat,em){box(x+u*Math.cos(angle)+v*Math.sin(angle),y,z-u*Math.sin(angle)+v*Math.cos(angle),w,h,d,col,mat,angle,em)}
  part(0,2,.055,2.92,2.59,.11,dark,'wood');part(0,2,.126,2.7,2.4,.03,0xffffff,'pane',1.16);
  for(let u of [-1.32,-.48,0,.48,1.32])part(u,2,.155,.056,2.45,.097,0x837e6b,'wood');
  for(let y of [.83,2.61,3.18])part(0,y,.17,2.71,.06,.111,0x837e6b,'wood');
  const blinds=3+Math.floor(rand()*9);
  for(let j=0;j<blinds;j++){
    if(rand()>.14)part(0,3.133-j*.066,.235,2.73,.036,.092,0x807761,'metal');
  }
  for(let u of [-1.08,1.08]){
    const len=.061*blinds+.12;
    part(u,3.16-len*.5,.293,.011,len,.013,0x494640);
    part(u,3.16-len,.293,.025,.06,.023,0x5a574d);
  }
  part(-1.19,1.77,.214,.213,.034,.081,0x786245);
  part(1.16,.465,.227,.112,.126,.155,0x92653d);
  part(1.16,.56,.226,.089,.023,.126,0xa57549);
  part(0,.76,.21,3.06,.115,.46,0xbfb398,'wood');
  for(let i=0;i<18;i++)part(-.965+.114*i,.4,.16,.09,.48,.24,0xb1aca0,'metal');
  part(0,.53,.09,2.5,.06,.06,iron);
  solid(x+.19*Math.sin(angle),z+.19*Math.cos(angle),angle===0?3:.46,angle===0?.46:3,false);
 }
 windowAt(0,-15,0);
 for(let s of [-1,1])for(let z of [-12.8,-6.5,0,6.5,12.8])windowAt(18*s,z,-s*pi/2);
 for(let x of [-7.9,7.9])windowAt(x,-15,0);
 // Exit and alarm.
 box(0,1.39,14.89,3.42,2.78,.23,dark,'metal');
 for(let x of [-.764,.764]){
  box(x,1.322,14.74,1.474,2.64,.13,0xa4a292,'metal');
  box(x,1.82,14.66,.91,1.02,.07,0x221f1a);
  for(let j=-2;j<=2;j++)box(x+j*.215,1.83,14.61,.026,1.02,.05,iron);
  box(x,1.03,14.575,1.28,.09,.14,0xbb764a);
 }
 stamp('exit','В Ы Х О Д','#c92c16','#fff1d3');box(0,3.07,14.72,1.3,.35,.16,0xffffff,'exit',0,1.45);
 box(1.92,1.49,14.84,.51,.85,.27,iron,'metal');
 for(let j=0;j<3;j++)box(1.92,1.23+j*.23,14.69,.28,.12,.09,0xfd5422,'redLamp',0,.86);
 solid(.13,14.82,4.4,.54);
 lift=3.30;
 stamp('guide','← 101     •     102 →','#17383a');stamp('south','← 103     •     104 →','#17383a');
 for(let s of [-1,1]){
  box(0,3.36,s*2.04,4.32,.48,.36,0xc9c3b5,'wall');
  box(0,3.37,s*2.04,1.7,.41,.424,0xffffff,s<0?'guide':'south',0,.86);
  for(let j=0;j<4;j++)box(s*(1.89-j*.108),3.38-(j%2)*.074,0,.08,.08,29.9,[0x684438,iron,0x827869,0x706350][j],'metal');
  for(let j=-4;j<=4;j++)box(s*1.803,3.218,3.34*j,.66,.058,.076,dark);
 }
 lift=0;
 // Emergency beacons.
 for(let [x,z] of [[1.96,6.0],[15.5,0],[-15.5,0]]){
  box(x,2.43,z,.25,.08,.27,dark);box(x,2.304,z,.207,.23,.204,0xff401f,'redLamp',0,1.86);
 }
 lift=3.30;
 function lamp(x,z,angle,lit=true){
  box(x,3.475,z,.42,.135,1.68,0x6d6c5e,'metal',angle);
  for(let u of [-1,1])box(x+.094*u*Math.cos(angle),3.373,z-.094*u*Math.sin(angle),.058,.064,1.53,lit?0xc1e7ee:0x514d49,lit&&z===0?'flickering':'plain',angle,lit?1.56:0);
 }
 for(let z of [-13,-9,-4.5,0,4.5,9,13])lamp(0,z,0,z===0||abs(z)===9);
 for(let x of [-15.5,-8,8,15.5])for(let z of [-13,-6.5,0,6.5,13])lamp(x,z,pi/2,abs(x)<10&&z!==0);
 // Loose overhead wires.
 for(let j=0;j<7;j++){
   const z=-11+j*3.19;
   const y=2.83+rand()*.38;
   pipe([[-1.8,3.34,z],[-.24,y,z+.27],[1.83,3.38,z+.81]],.015,0x171817);
   if(j%2===1)pipe([[-1.84,3.32,z+.28],[-.64,y-.38,z+.38],[.31,2.72,z+.55],[1.84,3.33,z+.77]],.01,0x35231e);
 }
 for(let [x,z] of [[-1.33,6.14],[1.09,1.57],[-.47,-10.44],[3.72,-7.07],[9.81,6.85],[-10.43,7.67]]){
   const y=2.44+rand()*.27;
   box(x,3.53,z,.154,.13,.158,0x3c423f,'metal');
   pipe([[x,3.5,z],[x+.066,3.167,z+.037],[x-.078,2.92,z+.156],[x+.112,y,z+.167]],.021,0x171815,11);
   rod(x+.112,z+.167,y-.097,.097,.052,0x463e34);
   pipe([[x+.111,y-.1,z+.166],[x+.114,y-.179,z+.167],[x+.16,y-.213,z+.159]],.007,0x90452f,6);
 }
 lift=0;
 // Clerestory windows and a second tier of rails in the high entrance hall.
 for(let sx of [-1,1]){
   for(let z of [-12.7,-6.5,0,6.5,12.7]){
     const x=17.974*sx;
     box(x,4.95,z,.075,2.18,2.89,0x716c5c,'wood');
     box(x-.04*sx,4.95,z,.06,2.04,2.77,0x88afba,'pane',pi/2,.67);
     for(let dz of [-1.34,-.67,0,.67,1.34])box(x-.10*sx,4.95,z+dz,.09,2.04,.061,0x8e836d,'wood');
     box(x-.09*sx,5.36,z,.09,.07,2.79,0x736b5b,'wood');
     box(x-.11*sx,3.84,z,.32,.115,3.02,0xc3b5a4,'wood');
   }
   for(let z of [-9.7,-3.45,3.45,9.7]){
     box(2.071*sx,5.11,z,.13,3.02,.37,0x918b73,'wall');
     box(2.046*sx,3.77,z,.205,.28,.46,0xaca295,'wood');
     box(2.046*sx,6.43,z,.205,.28,.46,0xaca295,'wood');
   }
   for(let y of [4.23,4.33,4.43])
     box(2.055*sx,y,0,.064,.054,29.9,y===4.33?0x795141:0x55575a,'metal');
 }
 const bookColors=[0x783f2d,0x806447,0x51453c,0x62513a,0x625739,0x343535,0x31524d,0x625842,0x64332d];
 function shelf(x,z,full){
  solid(x,z,.62,2.66);box(x,1.2,z,.46,2.4,2.62,0xa3896e,'wood');
  for(let u of [-1.29,1.29])box(x,1.22,z+u,.62,2.44,.092,0xa89e85,'wood');
  for(let j=0;j<=5;j++){
   box(x,.12+j*.45,z,.62,.073,2.53,0xbaa381,'wood');
   if(j<5)for(let k=-1.13;k<1.18;){
    let w=.045+rand()*.12,h=.26+rand()*.134;
    if(rand()<(full?.94:.66))box(x,.163+j*.45+h/2,z+k,.535+rand()*.06,h,w,bookColors[(rand()*bookColors.length)|0]);
    k+=w+.017;
   }
  }
 }
 function desk(x,z,w,chair=false){
  solid(x,z,w,.86,false);
  for(let edge of [-1,1])box(x,.855,z+edge*.431,w,.044,.012,0x705639,'wood');
  box(x,.791,z,w-.06,.051,.81,0x756044,'wood');
  box(x,.857,z,w,.103,.86,0xdbbd8d,'wood');
  for(let s of [-1,1]){
   box(x+s*(w*.5-.09),.43,z,.088,.853,.734,0x9a8978,'wood');
   box(x+s*(w*.5-.09),.05,z,.115,.1,.814,dark);
  }
  box(x,.61,z-.33,w-.06,.405,.07,0x99887c,'wood');
  if(chair){
   solid(x,z+.65,.58,.48,false);
   box(x,.48,z+.65,.54,.081,.49,0xb29471,'wood');box(x,.9,z+.86,.54,.35,.073,0xb29471,'wood');
   for(let s of [-1,1]){box(x+.207*s,.493,z+.843,.038,.986,.045,dark);box(x+.207*s,.22,z+.48,.04,.44,.04,dark)}
  }
  box(x-w*.33,.92,z,.21,.015,.29,0xe8ddc9,'paper1',rand());
 }
 // Furniture and placements. Everything that can block a chase is also in the navigation mesh.
 for(let s of [-1,1]){
  shelf(-11.8,-6.5+s*1.53,true);shelf(-4.22,-6.5+s*1.53,true);
  shelf(12.91,6.5+1.57*s,false);
  desk(4.37,-6.5+1.51*s,2.25);
  for(let z of [5.6,7.98])desk(-8+2.22*s,z,3.14,true);
  desk(8+s*3.2,9.7,2.99);
 }
 for(let x of [-8,8]){
  box(x,1.88,x<0?2.22:-10.78,3.91,1.97,.156,0xb29676,'wood');
  box(x,1.88,x<0?2.313:-10.68,3.67,1.76,.06,0xffffff,'chalk');
 }
 // Small details stay within the existing collision footprints.
 for(const s of [-1,1]){
   box(2.114*s,2.13,s>0?-6.2:6.18,.018,1.28,.88,0xfff6da,'poster');
   box(2.117*s,1.62,s>0?10.64:-10.61,.013,1.12,.78,0xfff6da,'chart');
   box(s*2.112,2.65,s*6.99,.012,.68,.68,0xd5ccb5,'clock');
   for(let z of [-9.9,9.9]){
     box(s*2.076,1.74,z,.026,2.12,.042,0x827d67,'metal');
     box(s*2.064,2.63,z,.119,.168,.175,0x938872,'metal');
     box(s*2.074,.88,z,.116,.18,.165,0xa69b84);
     for(let k of [-1,1])box(s*2.012,.88,z+k*.043,.025,.123,.057,0x4a4b40);
   }
   for(let z of [-6.4,6.4]){
     box(s*13.371,2.82,z,.072,.52,2.42,0x606152,'metal');
     for(let k=0;k<9;k++)box(s*13.332,2.636+k*.047,z,.036,.023,2.29,0x1f211e);
     box(s*13.37,1.64,z+.85,.012,1.23,.89,0xffecc0,'chart');
     box(s*2.389,1.99,z-.8,.028,1.36,.96,0xf4f4ea,'poster');
     box(s*13.648,1.72,z+1.68,.02,1.04,.72,0xe6e0c3,'chart');
     box(s*13.641,.88,z-1,.028,1.07,1.91,0xe0cdac,'brickHole');
   }
   box(4.59*s,2.34,-14.981,2.42,1.69,.012,0xfffbd7,'brickHole');
   box(3.63*s,1.75,14.975,.86,1.18,.028,0xf6ead4,'chart');
   box(8*s,2.12,14.982,2.19,1.75,.015,0xbab1a0,'brickHole');
   for(let z of [-2,2]){
     const dir=Math.sign(z);
     box(10.18*s,1.47,z-dir*.122,2.65,1.98,.012,0xffefc9,'brickHole');
     box(8.07*s,1.76,z-dir*.133,.86,1.21,.026,0xf8f2d3,'poster');
   }
 }
 // The southern passage: sprung electrical cabinet and suspended conduit.
 box(-2.11,2.61,7.65,.036,1.22,1.84,0xd6c4a7,'brickHole');
 box(-2.111,1.69,10.67,.029,1.18,.82,0xd6ccb4,'poster');
 box(2.112,2.64,4.47,.028,1.14,1.81,0xd2c6b0,'brickHole');
 box(-2.084,1.64,5.84,.14,.75,.5,0x777669,'metal');
 box(-1.994,1.64,5.84,.051,.65,.405,0x181b1a);
 for(let j=0;j<3;j++){
   box(-1.948,1.44+j*.205,5.84,.063,.099,.345,0xa58e69,'metal');
   pipe([[-1.91,1.43+j*.19,5.96],[-1.72,1.4+j*.2,6.08],[-1.77,1.04+j*.21,6.17],[-1.87,.77+j*.15,6.11]],.009,j===2?0xaf4429:0x272b24);
 }
 for(let x of [-1.97,1.97]){
   pipe([[x,3.31,-14.94],[x,3.31,-.2],[x,3.31,14.94]],.05,0x574235,3,8);
   for(let k=-4;k<=4;k++)box(x,3.31,k*3.18,.118,.119,.068,0x82786d,'metal');
 }
 // Stacks of journals with detached bindings and exposed page blocks.
 function journals(x,z,h,num){
   for(let j=0;j<num;j++){
     let thick=.033+rand()*.052,ang=(rand()-.5)*.39,col=bookColors[rand()*bookColors.length|0];
     box(x,h+thick*.5,z,.252,thick,.337,col,'plain',ang);
     box(x+.004,h+thick*.5,z,.252,thick-.013,.341,0xc0b69c,'plain',ang);
     h+=thick;
   }
 }
 for(let [x,z,num] of [[-8.77,-6.58,5],[-7.29,-6.32,3],[8.73,6.46,4],[10.78,9.73,3],[-6.69,7.88,2],[-10.82,5.61,3]])journals(x,z,.912,num);
 for(let x of [4.78,11.1]){
   const z=9.79;
   box(x,.957,z,.46,.097,.41,0xa89d77);box(x,1.155,z,.48,.371,.408,0xcbbe99);
   box(x,1.173,z-.208,.402,.288,.029,0x474036);box(x,1.172,z-.229,.37,.243,.022,0x1a2426);
   for(let j=-3;j<4;j++)box(x+j*.042,1.12,z+.208,.014,.193,.011,0x746f59);
   box(x,1.012,z-.25,.098,.017,.013,0x908062);
   box(x,.94,z-.334,.479,.053,.149,0xb9b396);
   for(let j=0;j<4;j++)box(x,.968,z-.386+.036*j,.446,.007,.029,0x726752);
   pipe([[x+.194,.93,z-.353],[x+.41,.955,z-.28],[x+.47,.921,z-.04],[x+.315,.921,z+.22],[x,.955,z+.23]],.009,0x2a2621);
 }
 for(let s of [-1,1]){
   const z=-6.5+1.51*s;
   box(4.36,.943,z,.67,.073,.38,0x776e5b,'metal');
   box(4.36,1.23,z,.6,.042,.29,0x574b3b);
   for(let u=0;u<6;u++){
     let x=4.121+u*.096;
     rod(x,z,.976,.318+rand()*.075,.03,[0x9f6735,0xb4b9a1,0x477a66][u%3]);
     rod(x,z,1.29,.033,.04,0xbfb49e);
   }
   for(let u of [-1,1]){
     const x=4.36+.761*u;
     rod(x,z,.911,.192,.119,u>0?0x80583e:0x588681);
     rod(x,z,1.103,.037,.106,0x72968c);
     rod(x,z,1.14,.09,.062,0x897657);
     rod(x,z,1.231,.041,.067,0xd1bd91);
     box(x,1.016,z+.119,.118,.102,.01,0xe7d2a5,'paper1');
   }
 }
 // A fuse is a bright ceramic cartridge floating just above the desk.
 for(let [i,x,z] of [[0,-8,-6.5],[1,8,-6.5],[2,8,6.5]]){
  desk(x,z,2.12);
  const group=new T.Group();group.position.set(x,1.31,z);scene.add(group);
  for(let s of [0,1,-1]){
   let mesh=new T.Mesh(new T.CylinderGeometry(s?.096:.068,s?.096:.068,s?.087:.297,14),new T.MeshBasicMaterial({color:s?0xffa32b:0xfff5be}));
   mesh.position.y=s*.164;group.add(mesh);
  }
  const mark=new T.Mesh(new T.OctahedronGeometry(.075),new T.MeshBasicMaterial({color:0xffce65,wireframe:true}));
  mark.position.y=.438;group.add(mark);
  items.push({x,z,i,group,got:false});
 }
 function locker(x,z,dir){
  const gray=0xacafa5;
  solid(x,z,.81,1.39);
  box(x,1.07,z,.78,2.14,1.36,gray,'metal');
  for(let y of [.08,2.089])box(x,y,z,.823,.073,1.405,0x758484,'metal');
  box(x+.406*dir,1.09,z,.07,1.98,.019,0x192423);
  box(x,1.58,z+.691,.243,.341,.009,0xffebbe,'paper2');
  for(let k of [-1,1]){
   let v=z+k*.326;
   for(let y of [.22,1.019,1.875])box(x+.433*dir,y,v+.292*k,.049,.104,.031,0x836345);
   for(let j=0;j<4;j++)box(x+.438*dir,.22+j*.041,v,.025,.018,.391,0x1b2425);
   box(x+.403*dir,1.086,v,.057,2.02,.621,0xaabaaf,'metal');
   for(let j=0;j<6;j++)box(x+.44*dir,1.661+j*.045,v,.028,.022,.405,0x161d1f);
   box(x+.481*dir,1.03,v-.224,.12,.222,.035,dark);
   box(x+.446*dir,1.453,v,.035,.127,.205,0xb59f71);
  }
  lockers.push({x,z,dir});
 }
 for(let s of [-1,1]){locker(1.71*s,-s*8.74,-s);locker(14.05*s,5.02*s,s);locker(14.05*s,-6.05*s,s)}
 // Wood benches against the walls.
 for(let z of [-12.45,12.45])for(let x of [-5.16,5.16]){
   const v=z<0?z+.694:z-.694;
   solid(x,v,3.1,.76,false);
   for(let j=0;j<4;j++)box(x,.507,v+(j-1.5)*.161,3.1,.065,.15,0xc1ab86,'wood');
   for(let j=0;j<3;j++)box(x,.727+j*.149,v-.30*Math.sign(z),3.1,.132,.075,0xbda47f,'wood');
   for(let j of [-1,1])box(x+j*1.26,.25,v,.093,.5,.64,0x544d41,'metal');
 }
 // Litter and fragments. Contact shadows keep props anchored in the room.
 paint('shadow',128,128,(ctx,w,h)=>{
  ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
  let g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#090909');g.addColorStop(.45,'#202020');g.addColorStop(1,'#ffffff');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 });
 const shmat=new T.MeshBasicMaterial({map:tex.shadow,blending:T.MultiplyBlending,transparent:true,depthWrite:false,fog:false});
 // Bake soft contacts and long cast shadows from the nearest fixture.
 // The red channel holds occlusion, green the dampness, blue low-frequency dirt.
 function lightMask(){
   const unit=mobile?14:24, W=unit*36,H=unit*30;
   const map=document.createElement('canvas');map.width=W;map.height=H;
   const g=map.getContext('2d',{willReadFrequently:true});
   g.fillStyle='#fff';g.fillRect(0,0,W,H);
   g.translate(W/2,H/2);g.scale(unit,unit);
   const lamps=[[0,-9],[0,9],[0,0],[0,14.65]];
   for(let sx of [-1,1])for(let sz of [-1,1])lamps.push([8*sx,6.5*sz],[8*sx,13*sz],[17.6*sx,6.5*sz]);
   for(const o of solids){
     let lx=0,lz=0,dMin=Infinity;
     for(const [x,z] of lamps){
       const dist=(o.x-x)**2+(o.z-z)**2;
       if(dist<dMin){dMin=dist;lx=x;lz=z;}
     }
     if(!walls.includes(o)){
       const stretch=o.high?.58:.24;
       const dx=(o.x-lx)*stretch,dz=(o.z-lz)*stretch;
       const n=12;
       for(let i=0;i<n;i++){
         const t=i/n;
         g.fillStyle='rgba(0,0,0,'+(.13*(1-t))+')';
         g.fillRect(o.x1+dx*t-.05*t,o.z1+dz*t-.05*t,o.w+.1*t,o.d+.1*t);
       }
     }
     for(const [r,alpha] of [[.47,.075],[.27,.12],[.145,.19],[.057,.34],[.022,.43]]){
       g.fillStyle='rgba(0,0,0,'+alpha+')';
       g.beginPath();if(g.roundRect)g.roundRect(o.x1-r,o.z1-r,o.w+2*r,o.d+2*r,r);else g.rect(o.x1-r,o.z1-r,o.w+2*r,o.d+2*r);g.fill();
     }
   }
   const pix=g.getImageData(0,0,W,H),data=pix.data;
   const dirt=new Float32Array(W*H),wet=new Float32Array(W*H);
   function cloud(buf,s,weight){
     const m=Math.ceil(W/s)+1,u=new Float32Array(m*(Math.ceil(H/s)+1));
     for(let i=0;i<u.length;i++)u[i]=weight*(rand()-.5);
     for(let y=0,i=0;y<H;y++){
       let v=(y/s)%1,row=(y/s|0)*m;v*=v*(3-2*v);
       for(let x=0;x<W;x++,i++){
         let a=(x/s)%1,k=row+(x/s|0);a*=a*(3-2*a);
         buf[i]+=((1-a)*u[k]+a*u[k+1])*(1-v)+((1-a)*u[k+m]+a*u[k+m+1])*v;
       }
     }
   }
   for(let k=0;k<(mobile?5:6);k++){
     cloud(dirt,(mobile?38:64)>>k,.69**k);cloud(wet,(mobile?26:44)>>k,.62**k);
   }
   for(let i=0;i<W*H;i++){
     const j=i*4;data[j+1]=103+wet[i]*197;
     data[j+2]=129+dirt[i]*168;
   }
   const temp=document.createElement('canvas');temp.width=W;temp.height=H;
   temp.getContext('2d').putImageData(pix,0,0);
   const t=new T.CanvasTexture(temp);t.anisotropy=mobile?1:2;return t;
 }
 U.mask.value=lightMask();
 // Broken plaster, torn sheets and splinters collect beneath leaking walls.
 function shard(x,z,r){
   const b=batch('plain'),count=3+(rand()*4|0),a=rand()*pi,h=.009+rand()*.026;
   let ring=[];
   for(let j=0;j<count;j++){
     const phi=2*pi*j/count+a,l=(.38+rand()*.72)*r;
     ring.push([x+Math.cos(phi)*l,.003,z+Math.sin(phi)*l*.76]);
   }
   const v=.28+rand()*.37;
   for(let j=0;j<count;j++){
     const p=ring[j],q=ring[(j+1)%count],l=.78+rand()*.28;
     for(let pt of [p,[x,h,z],q]){
       if(mobile)b.indices.push(b.pos.length/3);
       b.pos.push(...pt);b.tone.push(v*l,v*l*.94,v*l*.86,0);b.uv.push(0,0);
       b.normal.push((p[0]-x)/r*.42,.87,(p[2]-z)/r*.42);
     }
   }
 }
 for(let j=0;j<(mobile?48:84);j++){
   let x=rand()*34-17,z=rand()*28-14;
   if(j%4===0)x=(j%8===0?1:-1)*(1+rand()*.95);
   if(j%6===0)z=rand()*2.5-1.25;
   if(j%3===1||j===0)for(let k=0;k<1+rand()*3;k++)box(x+rand()*.7,.009+rand()*.005,z+rand()*.45,.213,.004,.299,0xd5ccb7,'paper'+k%3,rand()*pi);
   for(let i=0;i<(mobile?5+rand()*6:10+rand()*12);i++){
     let spread=rand()**2*1.17;
     shard(x+spread*(rand()-.5)*1.8,z+spread*(rand()-.5)*2.4,.017+rand()**3*.092);
   }
 }
 for(let i=0;i<9;i++)shard((rand()-.5)*2.84,7.6+rand()*4,.025+rand()*.045);
 tex.redLamp=tex.flickering=tex.plain;
 for(let [id,b] of batches){
  const geo=new T.BufferGeometry();
  for(let [att,key,n] of [['position','pos',3],['normal','normal',3],['uv','uv',2],['tone','tone',4]])geo.setAttribute(att,new T.Float32BufferAttribute(b[key],n));
  if(mobile)geo.setIndex(b.indices);
  const bump={wall:1,ceiling:.68,floor:1,wood:.72,metal:1,brick:1}[id]||0;
  const kind={floor:1,exit:2,redLamp:3,flickering:4}[id]||0;
  // Keep alpha testing only on cutouts so mobile GPUs can reject occluded fragments early.
  const defines=mobile?{MOBILE:1}:{};
  if(mobile&&(bump||id==='plain'))defines.OPAQUE_BATCH=1;
  const mat=new T.ShaderMaterial({defines,uniforms:{...U,kind:{value:kind},bump:{value:bump},image:{value:tex[id]}},vertexShader,fragmentShader});
  const mesh=new T.Mesh(geo,mat);mesh.matrixAutoUpdate=false;scene.add(mesh);
 }
 batches.clear();
 // Soft, depth-tested additive scatter. One pass for every fluorescent strip,
 // emergency light and shaft of moonlight rather than a screen-space filter.
 const mist={pos:[],col:[],uv:[]};
 function halo(x,y,z,w,h,angle,color,mode=0,lean=0){
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
     const u=(w*.5*a)*(mode===2?1-b*.41:1),v=(1-b)*.5*lean;
     mist.pos.push(x+u*Math.cos(angle)+v*Math.sin(angle),y+h*b*.5,z-u*Math.sin(angle)+v*Math.cos(angle));
     mist.col.push(...color,mode);mist.uv.push(a,b);
   }
 }
 for(let z of [-9,0,9]){
   halo(0,6.62,z,2.25,1.42,0,[.112,.228,.285],z===0?3:0);
   halo(0,3.77,z,2.35,5.96,0,[.069,.155,.2],2);
   halo(0,6.62,z,3.35,1.3,pi/2,[.075,.16,.19],z===0?3:0);
 }
 for(let [x,z,y] of [[1.93,6,2.31],[15.5,0,2.3],[-15.5,0,2.3],[0,14.57,3.04]]){
   halo(x,y,z,2.77,2.26,0,[.37,.25,.17],1);
   halo(x,y,z,2.78,2.26,pi/2,[.32,.22,.13],1);
 }
 for(let s of [-1,1]){
   for(let z of [-13,-6.5,6.5,13]){
     halo(8*s,6.61,z,3.65,1.64,0,[.15,.19,.2]);
     halo(8*s,3.88,z,3.18,5.9,0,[.092,.13,.145],2);
   }
   for(let z of [-12.8,-6.5,0,6.5,12.8])halo(17.65*s,1.67,z,3.15,3.1,-s*pi*.5,[.069,.17,.30],2,3.94);
 }
 for(let x of [-7.9,0,7.9]){
   halo(x,1.74,-14.54,3.66,3.29,0,[.105,.26,.40],2,4.33);
   halo(x,1.96,-14.58,4.46,4.12,0,[.091,.16,.25]);
 }
 const scatterGeo=new T.BufferGeometry();
 for(let [name,key,l] of [['position','pos',3],['tone','col',4],['uv','uv',2]])scatterGeo.setAttribute(name,new T.Float32BufferAttribute(mist[key],l));
 const scatter=new T.Mesh(scatterGeo,new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:U,vertexShader,forceSinglePass:true,
   fragmentShader:`
     uniform float clock,powered,gain,fine;
     varying vec4 base;varying vec2 tc;varying vec3 wp;
     void main(){
       vec3 col=base.rgb;
       float d=dot(tc,tc);
       float f=pow(max(0.,1.-d),3.)/(1.+d*9.);
       if(abs(base.w-1.)<.1){col=mix(vec3(.83,.10,.024),vec3(.024,.79,.31),powered);f*=.6+.093*sin(clock*3.);}
       if(abs(base.w-2.)<.1){
         f=.31*smoothstep(-1.,.98,tc.y)*(1.-smoothstep(.59,1.,abs(tc.x)));
         f*=.69+fine*(.16*sin(tc.x*17.+.41*clock)+.09*sin(tc.x*35.));
       }
       if(abs(base.w-3.)<.1)f*=1.-.75*step(.955,sin(clock*3.8))*step(.0,sin(clock*53.));
       f*=smoothstep(.55,2.9,distance(cameraPosition,wp));
       gl_FragColor=vec4(col*gain,f);
     }`
 }));
 scatter.renderOrder=2;scene.add(scatter);
 const shadow=new T.Mesh(new T.PlaneGeometry(1.34,1.1),shmat);shadow.rotation.x=-pi/2;scene.add(shadow);
 const dustGeo=new T.BufferGeometry(),pts=[],dustCount=mobile?930:3300;
 for(let i=0;i<dustCount;i++)pts.push(rand()*36-18,rand()*3.9-.3,rand()*30-15);
 dustGeo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xefd19c,transparent:true,depthWrite:false,size:.012,opacity:.24,blending:T.AdditiveBlending}));
 scene.add(dust);
 const ambient=new T.HemisphereLight(0xa1c4d0,0xbca383,1.48);
 const front=new T.PointLight(0xffe2be,8,13,1.5),back=new T.DirectionalLight(0xa6d3f2,1.6);
 back.position.set(1,4,-6);scene.add(ambient,front,back);
 const headLamp=new T.PointLight(0xffc18b,2,3,1.6);scene.add(headLamp);
 function update(t,torch,enemy,brightness,attack,menu,fx={}){
  U.flash.value=Math.min(1,Math.max(0,fx.flash||0));
  U.powered.value=+!!fx.powered;
  U.fine.value=+(fx.high!==false);
  U.walker.value.copy(enemy.position);
  if(!enemy.visible||fx.down)U.walker.value.set(100,0,100);
  U.clock.value=t;U.beam.value=torch;U.gain.value=brightness;
  camera.getWorldDirection(U.forward.value);
  for(let item of items){
   item.group.visible=!item.got;
   item.group.position.y=1.31+.053*Math.sin(t*2.8);
   item.group.rotation.set(0,t*1.19,.41);
   U['abc'[item.i]].value=+!item.got;
  }
  shadow.position.set(enemy.position.x,.01,enemy.position.z);shadow.visible=enemy.visible&&!fx.air;
  front.position.copy(camera.position);front.color.setHex(attack>0?0xffaf87:0xffe2be);front.position.y+=attack>0?-.22:.25;front.position.x-=.19;
  front.intensity=menu?5.25:(attack>0?.38:torch*Math.min(5.7,.18+.43*camera.position.distanceTo(enemy.position)**2)+.08)*brightness;
  headLamp.position.copy(enemy.position);headLamp.position.z+=.96*Math.cos(enemy.rotation.y);headLamp.position.x+=.96*Math.sin(enemy.rotation.y);headLamp.position.y=1.90;
  headLamp.intensity=menu?.33:attack>.01?.25:.51;
  ambient.intensity=menu?.77:(attack>0?.81:1.11)*brightness;back.intensity=menu?2.1:1.7;
  front.intensity*=fx.occluded?0:.88;
  front.intensity+=fx.occluded?0:U.flash.value*Math.min(10,camera.position.distanceToSquared(enemy.position)*.35);
  headLamp.intensity*=fx.occluded?.24:1;
  if(fx.down)headLamp.intensity*=.16;
  if(fx.assist){
    front.intensity=(fx.talking?1.64:9.5)*brightness;
    front.color.setHex(0xffead7);
    back.intensity=2.0;ambient.intensity=1.37*brightness;
    headLamp.intensity=.32
  }
  if(fx.talking){
    front.position.x-=.33;front.position.y+=.23;
    ambient.intensity=1.01*brightness;headLamp.intensity=0;
    front.color.setHex(0xffe6d3)
  }
  dust.geometry.setDrawRange(0,fx.high===false?(mobile?500:1700):dustCount);
  dust.position.y=Math.sin(t*.25)*.34;dust.position.x=.37*Math.cos(t*.22);
 }
 return {solids,walls,lockers,items,update};
}
