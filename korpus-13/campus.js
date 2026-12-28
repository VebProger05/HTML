// Coordinates are metres. Positive Z points towards the south entrance.
function buildCampus(T,scene,camera,tex) {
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
 const fragmentShader=`
 uniform sampler2D image;
 uniform float beam,clock,gain,a,b,c;
 uniform vec3 forward;
 varying vec4 base; varying vec3 wp; varying vec3 n; varying vec2 tc;
 float atten(vec3 p,float k){
  return (.3+.7*max(dot(n,normalize(p)),0.))/(1.+dot(p,p)*k);
 }
 float hash(vec2 f){vec3 x=fract(vec3(f.xyx)*vec3(.1031,.1030,.0973));x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}
 void main(){
  vec4 sampleCol=texture2D(image,tc);
  if(sampleCol.a<.38) discard;
  vec3 paint=base.rgb*sqrt(sampleCol.rgb);
  vec3 v=wp-cameraPosition; float dist=length(v);vec3 ray=v/max(.001,dist);
  vec3 p=vec3(abs(wp.x),wp.y,abs(wp.z));
  vec3 glow=vec3(.0);
  float stutter=1.-.62*step(.946,sin(clock*4.))*step(.0,sin(clock*53.));
  vec3 cool=vec3(.61,.87,1.);
  vec3 warm=vec3(1.,.24,.095);
  vec3 moon=vec3(.38,.65,.88);
  vec3 lit=vec3(.062,.081,.103);
  // Cold light on the floor, alternating lit and dead fluorescent tubes.
  float strip=atten(vec3(0.,3.26,9.)-p,.31);
  float mid=atten(vec3(0.,3.26,0.)-p,.33);
  lit+=cool*(strip*1.72+mid*1.23*stutter);
  lit+=moon*atten(vec3(17.6,2.,6.5)-p,.225)*1.52;
  lit+=vec3(.81,.84,.68)*atten(vec3(8.,3.1,6.5)-p,.27)*1.4;
  lit+=cool*.98*atten(vec3(8.,3.2,13.)-p,.23);
  lit+=moon*1.6*atten(vec3(0.,2.2,-14.65)-wp,.17);
  float ex=atten(vec3(.0,2.91,14.15)-wp,.43);
  float red=atten(vec3(1.91,2.24,6.)-wp,.51);
  lit+=warm*(ex*2.7+red*2.18);
  lit+=warm*1.25*atten(vec3(15.5,2.8,0.)-p,.36);
  float pickups= a*atten(vec3(-8.,1.39,-6.5)-wp,1.45)+b*atten(vec3(8.,1.39,-6.5)-wp,1.45)+c*atten(vec3(8.,1.39,6.5)-wp,1.45);
  lit+=vec3(1.,.57,.2)*pickups*1.5;
  float cone=dot(ray,forward);float dotN=max(0.,dot(-ray,n));
  float ring=smoothstep(.822,.942,cone)*.25+smoothstep(.946,.987,cone)*.73;
  ring+=.085*exp(-abs(cone-.954)*370.)+.03*exp(-abs(cone-.87)*400.);
  lit+=vec3(1.,.96,.84)*beam*ring*(.31+.69*dotN)*2.6/(1.+dist*dist*.074);
  lit*=.76+.24*smoothstep(0.,.7,wp.y+max(n.y,0.));
  // The entrance lights stretch across the worn floor.
  if(n.y>.95 && wp.y<.024){
   float ripple=hash(floor(wp.xz*70.));
   vec2 ref=wp.xz+ray.xz*3.2/max(-ray.y,.05);
   float mirror=exp(-abs(ref.x)*1.7)*(.5+.5*ripple);
   glow+=mirror*(cool*.44/(1.+.35*abs(abs(ref.y)-9.))+warm*.42/(1.+.4*abs(ref.y-14.)));
   glow+=vec3(.82,.17,.05)*red*(.11+.18*ripple);
   glow+=moon*.27*pow(smoothstep(9.,15.,-wp.z),2.)*(1.-smoothstep(0.,1.8,abs(wp.x)))*(.4+ripple);
  }
  vec3 col=paint*lit+glow;
  col=mix(col,paint*base.w,step(.01,base.w));
  float haze=1.-exp(-dist*dist*.0018);
  vec3 fog=vec3(.079,.128,.153)+vec3(.15,.27,.32)*smoothstep(9.,15.,-wp.z)*exp(-p.x*.28);
  fog+=vec3(.22,.04,.01)*red;
  col=mix(col,fog,haze*.89);
  col+=vec3(.05,.075,.073)*beam*smoothstep(.89,1.,cone)*min(1.,dist*.09);
  col=max(col-.026,.0)*gain*vec3(.88,.92,.96);
  col+=(hash(gl_FragCoord.xy+floor(clock*10.))-.5)*.022;
  gl_FragColor=vec4(col,1.);
 }`;
 canvas.width=canvas.height=1;canvas.getContext('2d').fillStyle='#fff';canvas.getContext('2d').fillRect(0,0,1,1);tex.plain=new T.CanvasTexture(canvas);
 function batch(id){
  if(!batches.has(id)) batches.set(id,{pos:[],normal:[],uv:[],tone:[]});
  return batches.get(id);
 }
 const cube=new T.BoxGeometry(1,1,1).toNonIndexed().attributes;
 function box(x,y,z,w,h,d,color=0xffffff,id='plain',rot=0,em=0){
  const buf=batch(id),cos=Math.cos(rot),sin=Math.sin(rot);
  const r=(color>>16&255)/255,g=(color>>8&255)/255,b=(color&255)/255;
  let sw=1,sh=1,sd=1;
  if(id==='wall'){sw=5;sh=3.6;sd=5}
  else if(['wood','metal','brick','floor','ceiling'].includes(id))sw=sh=sd=(id==='wood'||id==='metal'?2:id==='brick'?3:4);
  const tile=sw!==1;
  for(let j=0;j<36;j++){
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
  let cv=document.createElement('canvas');cv.width=w;cv.height=h;let ctx=cv.getContext('2d');draw(ctx,w,h);
  let map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;tex[id]=map;
 }
 function stamp(id,title,bg='#172e38',ink='#eee6cc'){
  if(tex[id])return;
  paint(id,512,136,(ctx,w,h)=>{
   ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(8,8,w-16,h-16);
   ctx.fillStyle=ink;ctx.font='56px Oswald, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,w/2,h/2-2,w-46);
   for(let i=0;i<1200;i++){ctx.fillStyle='rgba(5,12,10,'+rand()*.55+')';ctx.fillRect(rand()*w,rand()*h,rand()*5,rand()*3)}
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
  for(let i=0;i<55000;i++){ctx.fillStyle=rand()<.8?'#25372f36':'#dadaca33';ctx.fillRect(rand()*w,rand()*h,rand()*4,1)}
 });
 paint('pane',384,540,(ctx,w,h)=>{
  const gr=ctx.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#243f4e');gr.addColorStop(.7,'#6997ad');gr.addColorStop(1,'#507487');ctx.fillStyle=gr;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#203737b0';
  function branch(x,y,r,ang){if(r<11)return;let b=x+Math.cos(ang)*r,e=y+Math.sin(ang)*r;ctx.lineWidth=r*.055;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(b,e);ctx.stroke();branch(b,e,r*.76,ang-.36-rand()*.3);branch(b,e,r*.76,ang+.14+rand()*.25)}
  branch(28,545,150,-1.22);branch(383,540,127,-1.51);
  for(let i=0;i<12000;i++){ctx.fillStyle='rgba(5,21,21,'+rand()*.42+')';ctx.fillRect(rand()*w,rand()*h,rand()*3,rand()*13)}
 });
 const cream=0xe2ddc8,dark=0x393a34,tan=0xa59781,iron=0x666458;
 box(0,-.08,0,36.3,.16,30.3,0xffffff,'floor');
 box(0,3.68,0,36.3,.16,30.3,0xe5e4da,'ceiling');
 function wall(x,z,w,d){
  walls.push(solid(x,z,w,d));
  box(x,1.8,z,w,3.6,d,0xffffff,'wall');
  box(x,.081,z,w+.061,.162,d+.061,0x59594d,'wood');
  box(x,3.47,z,w+.087,.24,d+.087,0xb0afa3);
 }
 wall(0,-15.1,36.4,.2);wall(0,15.1,36.4,.2);wall(-18.1,0,.2,30);wall(18.1,0,.2,30);
 for(let sx of [-1,1])for(let sz of [-1,1]){
  let X=8*sx,Z=6.5*sz;
  // Entrances on two perpendicular corridors leave more than one escape route.
  for(let z of [2,11]){
   const l=z===2?5.6:10.8;
   let x1=2.25,x2=13.5;
   wall(sx*(x1+l-1)/2,z*sz,l-1-x1,.22);wall(sx*(l+1+x2)/2,z*sz,x2-l-1,.22);
   box(sx*l,3.13,z*sz,2,.94,.22,cream,'wall');
   box(sx*l,2.62,z*sz,2.22,.145,.34,0x8b8175,'wood');
   for(let u of [-.975,.975])box(sx*(l+u),1.32,z*sz,.128,2.65,.34,0xb3b6a8,'wood');
   const id='room'+sx+sz;
   let title=sz<0?(sx<0?'101   БИБЛИОТЕКА':'102   ЛАБОРАТОРИЯ'):(sx<0?'103   ЛЕКТОРИЙ':'104   ДЕКАНАТ');
   stamp(id,title);
   box(sx*l,2.99,z*sz+(z===2?-sz:sz)*.139,1.6,.427,.044,0xffffff,id,0,.77);
  }
  wall(2.25*sx,Z,.22,9);wall(13.5*sx,Z,.22,9);
  box(13.5*sx,3.3,13*sz,.38,.58,4,cream,'wall');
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
 for(let j=0;j<3;j++)box(1.92,1.23+j*.23,14.69,.28,.12,.09,0xfd5422,'plain',0,.86);
 solid(.13,14.82,4.4,.54);
 stamp('guide','← 101     •     102 →','#17383a');stamp('south','← 103     •     104 →','#17383a');
 for(let s of [-1,1]){
  box(0,3.36,s*2.04,4.32,.48,.36,0xc9c3b5,'wall');
  box(0,3.37,s*2.04,1.7,.41,.424,0xffffff,s<0?'guide':'south',0,.86);
  for(let j=0;j<4;j++)box(s*(1.89-j*.108),3.38-(j%2)*.074,0,.08,.08,29.9,[0x684438,iron,0x827869,0x706350][j],'metal');
  for(let j=-4;j<=4;j++)box(s*1.803,3.218,3.34*j,.66,.058,.076,dark);
 }
 // Emergency beacons.
 for(let [x,z] of [[1.96,6.0],[15.5,0],[-15.5,0]]){
  box(x,2.43,z,.25,.08,.27,dark);box(x,2.304,z,.207,.23,.204,0xff401f,'plain',0,1.86);
 }
 function lamp(x,z,angle,lit=true){
  box(x,3.475,z,.42,.135,1.68,0x6d6c5e,'metal',angle);
  for(let u of [-1,1])box(x+.094*u*Math.cos(angle),3.373,z-.094*u*Math.sin(angle),.058,.064,1.53,lit?0xc1e7ee:0x514d49,'plain',angle,lit?1.56:0);
 }
 for(let z of [-13,-9,-4.5,0,4.5,9,13])lamp(0,z,0,z===0||abs(z)===9);
 for(let x of [-15.5,-8,8,15.5])for(let z of [-13,-6.5,0,6.5,13])lamp(x,z,pi/2,abs(x)<10&&z!==0);
 // Loose overhead wires.
 for(let j=0;j<10;j++){
  let x=rand()*1.6+.1,z=-10+j*2.03;
  let cable=new T.CatmullRomCurve3([new T.Vector3(-1.8,3.34,z),new T.Vector3(-x*.5,2.55+rand()*.58,z+.27),new T.Vector3(1.83,3.38,z+.81)]);
  scene.add(new T.Mesh(new T.TubeGeometry(cable,17,.015,5,false),new T.MeshBasicMaterial({color:0x0b0c0b})));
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
  for(let u=0;u<4;u++){
   let x=3.63+u*.47;box(x,1.05,-6.5+1.51*s,.23,.28,.22,0x709090,'metal');
   box(x,1.27,-6.5+1.51*s,.092,.16,.08,cream);
  }
  for(let z of [5.6,7.98])desk(-8+2.22*s,z,3.14,true);
  desk(8+s*3.2,9.7,2.99);
 }
 for(let x of [-8,8]){
  box(x,1.88,x<0?2.22:-10.78,3.91,1.97,.156,0xb29676,'wood');
  box(x,1.88,x<0?2.313:-10.68,3.67,1.76,.06,0xffffff,'chalk');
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
  for(let k of [-1,1]){
   let v=z+k*.326;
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
 const contact=new T.InstancedMesh(new T.PlaneGeometry(1,1),shmat,solids.length);
 const anchor=new T.Object3D();anchor.rotation.x=-pi/2;
 solids.forEach((s,i)=>{anchor.position.set(s.x,.006,s.z);anchor.scale.set(s.w*1.24+.72,s.d*1.24+.72,1);anchor.updateMatrix();contact.setMatrixAt(i,anchor.matrix)});
 scene.add(contact);
 for(let j=0;j<750;j++){
  let x=rand()*35.75-17.875,z=rand()*29.72-14.86;
  if(j%4===0) x=(rand()-.5)*4;
  if(j%4===1)box(x,.012+rand()*.009,z,.215,.005,.306,0xdad7c6,'paper'+j%3,rand()*pi);
  else box(x,.014,z,.034+rand()*.136,.021+rand()*.04,.028+rand()*.097,[0x85847c,0x504c42,0xb3aa9c,0x726859][j%4],'plain',rand()*pi);
 }
 for(let [id,b] of batches){
  const geo=new T.BufferGeometry();
  for(let [att,key,n] of [['position','pos',3],['normal','normal',3],['uv','uv',2],['tone','tone',4]])geo.setAttribute(att,new T.Float32BufferAttribute(b[key],n));
  const mat=new T.ShaderMaterial({uniforms:{...U,image:{value:tex[id]}},vertexShader,fragmentShader});
  const mesh=new T.Mesh(geo,mat);mesh.matrixAutoUpdate=false;scene.add(mesh);
 }
 batches.clear();
 const shadow=new T.Mesh(new T.PlaneGeometry(1.34,1.1),shmat);shadow.rotation.x=-pi/2;scene.add(shadow);
 const dustGeo=new T.BufferGeometry(),pts=[];
 for(let i=0;i<3300;i++)pts.push(rand()*36-18,rand()*3.9-.3,rand()*30-15);
 dustGeo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const dust=new T.Points(dustGeo,new T.PointsMaterial({color:0xefd19c,transparent:true,depthWrite:false,size:.012,opacity:.24,blending:T.AdditiveBlending}));
 scene.add(dust);
 const ambient=new T.HemisphereLight(0xa1c4d0,0xbca383,1.48);
 const front=new T.PointLight(0xffe2be,8,13,1.5),back=new T.DirectionalLight(0xa6d3f2,1.6);
 back.position.set(1,4,-6);scene.add(ambient,front,back);
 const headLamp=new T.PointLight(0xffc18b,2,3,1.6);scene.add(headLamp);
 function update(t,torch,enemy,brightness,attack,menu){
  U.clock.value=t;U.beam.value=torch;U.gain.value=brightness;
  camera.getWorldDirection(U.forward.value);
  for(let item of items){
   item.group.visible=!item.got;
   item.group.position.y=1.31+.053*Math.sin(t*2.8);
   item.group.rotation.set(0,t*1.19,.41);
   U['abc'[item.i]].value=+!item.got;
  }
  shadow.position.set(enemy.position.x,.01,enemy.position.z);shadow.visible=enemy.visible;
  front.position.copy(camera.position);front.color.setHex(attack>0?0xffaf87:0xffe2be);front.position.y+=attack>0?-.22:.25;front.position.x-=.19;
  front.intensity=menu?4:(attack>0?.38:torch*Math.min(5.7,.18+.43*camera.position.distanceTo(enemy.position)**2)+.08)*brightness;
  headLamp.position.copy(enemy.position);headLamp.position.z+=.96*Math.cos(enemy.rotation.y);headLamp.position.x+=.96*Math.sin(enemy.rotation.y);headLamp.position.y=1.90;
  headLamp.intensity=menu?.19:attack>.01?.25:.51;
  ambient.intensity=menu?.59:(attack>0?.81:1.11)*brightness;back.intensity=menu?2.1:1.7;
  dust.position.y=Math.sin(t*.25)*.34;dust.position.x=.37*Math.cos(t*.22);
 }
 return {solids,walls,lockers,items,update};
}
