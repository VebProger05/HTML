'use strict';
// The old student photo club. Everything, including the prints and textiles,
// is drawn locally; one set of geometry and lights for the whole room.
function createRoom404(T,scene,cam,surfaces={}){
 const group=new T.Group();group.name='404 · Кафедра хахашек';group.visible=false;scene.add(group);
 const {PI,cos,sin,abs,sqrt,hypot}=Math,H=PI/2;
 let seed=414404;
 const R=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const points=[],walls=[],solids=[],labels=[];
 function point(kind,x,z,name){
   points.push({type:'haha',kind,x,z,name});
   labels.push({name,x,z});
 }
 function solid(x,z,w,d,high=false){
   const b={x,z,w,d,x1:x-w/2,x2:x+w/2,z1:z-d/2,z2:z+d/2,high};
   solids.push(b);if(high)walls.push(b)
 }
 const spawn={x:0,z:3.72,yaw:0,pitch:-.025};
 const white=0xffebc6,iron=0x292a31,wood=0x925434,red=0xc83824,teal=0x205d61,cream=0xffdb94;
 const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,K13Perf.mobile?10:16,K13Perf.mobile?6:10),tube=new T.CylinderGeometry(1,1,1,K13Perf.mobile?9:16),sheet=new T.PlaneGeometry(1,1);
 const chunks=new Map(),vv=new T.Vector3(),nn=new T.Vector3(),eu=new T.Euler(),tint=new T.Color();
 function part(mesh,x,y,z,w,h,d,c,mat='',yaw=0,pitch=0,roll=0){
   if(!chunks.has(mat))chunks.set(mat,{verts:[],norm:[],rgb:[],uv:[],idx:[]});
   const b=chunks.get(mat),a=mesh.attributes,offset=b.verts.length/3;
   eu.set(pitch,yaw,roll,'YXZ');tint.setHex(c);
   for(let i=0;i<a.position.count;i++){
     vv.fromBufferAttribute(a.position,i);vv.x*=w;vv.y*=h;vv.z*=d;
     nn.fromBufferAttribute(a.normal,i);
     if(mesh===cube&&mat!=='lit'&&mat){
       const sw=mat==='wall'?4:mat==='wood'?2.8:3.4;
       b.uv.push((nn.x?z+vv.z:x+vv.x)/sw,(nn.y?z+vv.z:y+vv.y)/sw)
     }else b.uv.push(a.uv.getX(i),a.uv.getY(i));
     vv.applyEuler(eu);nn.set(nn.x/w,nn.y/h,nn.z/d).normalize().applyEuler(eu);
     b.verts.push(x+vv.x,y+vv.y,z+vv.z);b.norm.push(nn.x,nn.y,nn.z);
     b.rgb.push(tint.r,tint.g,tint.b);
   }
   for(const i of mesh.index.array)b.idx.push(i+offset)
 }
 const box=(...a)=>part(cube,...a),oval=(...a)=>part(sphere,...a);
 const rod=(x,y,z,r,h,c,mat='',pitch=0,roll=0)=>part(tube,x,y,z,r,h,r,c,mat,0,pitch,roll);
 function line(a,b,r,c,mat=''){
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=hypot(dx,dy,dz);
   if(d>.00001)part(tube,a[0]+dx/2,a[1]+dy/2,a[2]+dz/2,r,d,r,c,mat,Math.atan2(dx,dz),Math.acos(dy/d))
 }
 function image(w,h,draw){
   const cv=K13Perf.texture(w,h,g=>{
     g.textBaseline='middle';g.textAlign='center';g.fillStyle='white';draw(g,w,h)
   });
   const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=K13Perf.mobile?1:4;return tex
 }
 function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function txt(g,str,x,y,size,color,wide,font='Oswald, Arial'){
   g.font='bold '+size+'px '+font;g.fillStyle=color;g.fillText(str,x,y,wide)
 }
 function grain(g,w,h,n=6500){if(K13Perf.mobile)n=Math.ceil(n*.35);for(let i=0;i<n;i++)rect(g,R()<.5?'#28170329':'#ffffef37',R()*w,R()*h,R()*3,2)}
 function panel(tex,x,y,z,w,h,yaw=0,intensity=.87,pitch=0,roll=0,clear=false){
   const m=new T.Mesh(sheet,new T.MeshBasicMaterial({map:tex,color:new T.Color().setScalar(intensity),transparent:clear,depthWrite:!clear}));
   m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.set(pitch,yaw,roll,'YXZ');group.add(m);return m
 }
 function label(str,x,y,z,w,h,yaw=0,bg='#193d45',fg='#ffd38d',roll=0){
   const tex=image(512,128,(g,W,J)=>{
     rect(g,bg,0,0,W,J);g.lineWidth=4;g.strokeStyle=fg;g.strokeRect(7,7,498,114);
     txt(g,str,256,61,68,fg,460);grain(g,W,J,500)
   });
   return panel(tex,x,y,z,w,h,yaw,.89,0,roll)
 }
 const radial=image(96,96,g=>{
   const d=g.createRadialGradient(48,48,1,48,48,47);
   d.addColorStop(0,'#fff');d.addColorStop(.38,'#ffffff8e');d.addColorStop(1,'#ffffff00');
   rect(g,d,0,0,96,96)
 });
 function shadow(x,z,w,d,y=.012,opacity=.77){
   const m=panel(radial,x,y,z,w,d,0,1,-H,0,true);m.material.color.setHex(0x160d17);m.material.opacity=opacity;return m
 }
 function light(x,y,z,col,amount,range){
   const l=new T.PointLight(col,amount,range,1.58);l.position.set(x,y,z);group.add(l);return l
 }
 const amb=new T.HemisphereLight(0xffebce,0xe4c3a7,1.01);group.add(amb);
 const lamps=[light(-2,3.55,-1.23,0xffbb69,12,8),light(3.55,3.17,-2.9,0xffd299,8,7.3),
  light(-4,2.52,1.8,0x71cbff,7,6),light(4.44,2.36,1.36,0xfc5287,7.5,6.1),light(-1.32,1.39,-3.26,0x77edff,1.12,2.62)];
 const lampBase=lamps.map(l=>l.intensity);
 box(0,-.105,0,11.8,.21,10.6,0xc0ad9d,'wood');
 box(0,4.52,0,11.8,.24,10.6,0xe9c5a1,'ceiling');
 for(const s of [-1,1]){
   solid(0,s*5.31,11.93,.22,true);solid(s*5.91,0,.22,10.62,true);
   for(const side of [0,1]){
     const x=side?s*5.91:0,z=side?0:s*5.31,w=side?.22:11.86,d=side?10.6:.22;
     box(x,2.2,z,w,4.4,d,0xffe6c6,'wall');
     box(x,.61,z,w+.052,1.22,d+.052,0x387070);
     for(const y of [.067,1.24,4.24])box(x,y,z,w+.17,.115,d+.17,0x532c1d);
     for(let j=0;j<20;j++){
       const t=(j-9.5)*(side?.533:.585);
       box(x+(side?0:t),.61,z+(side?t:0),side?.31:.034,1.12,side?.034:.31,0x284746)
     }
     shadow(x,z,side?3.5:18,side?17:3.5)
   }
 }
 // Fringed tapestry, assembled from woven star and lozenge motifs.
 const rug=image(1024,640,(g,w,h)=>{
   function motif(x,y,r,colors){
     for(let k=0;k<colors.length;k++){
       const s=r*(1-k/colors.length);
       g.beginPath();
       for(let j=0;j<16;j++){
         const a=j*PI/8,l=j%2===0?s:s*.59;
         g.lineTo(x+l*cos(a),y+l*sin(a))
       }
       g.closePath();g.fillStyle=colors[k];g.fill()
     }
   }
   const a=['#f3d288','#502226','#b63e23','#ffac49','#213b43'],b=['#12353f','#d3b176','#6e261d','#c69b6b'];
   rect(g,'#271b24',0,0,w,h);
   for(const [k,c] of [[5,'#c3965e'],[12,'#722323'],[59,'#c58a51'],[66,'#19292d'],[73,'#862a1c']])rect(g,c,k,k,w-k*2,h-k*2);
   for(let i=0;i<21;i++)for(let y of [36,604])motif(42+47*i,y,22,i%2?a:b);
   for(let i=0;i<11;i++)for(let x of [36,988])motif(x,84+47*i,22,i%2?a:b);
   for(let i=0;i<15;i++)for(let k=0;k<8;k++)motif(111+i*57,110+k*60,21,(k+i)%2?a:b);
   for(let x of [226,512,798]){
     motif(x,320,x===512?228:142,[...b,...a,...b]);for(let y of [142,498])motif(x,y,48,a)
   }
   grain(g,w,h,33000);
   for(let j=0;j<h;j+=3)rect(g,'#24121540',0,j,w,1)
 });
 panel(rug,0,.009,1.07,5.7,3.56,0,.62,-H);
 for(const side of [-1,1])for(let i=0;i<64;i++)box(side*2.9,.012,-.67+i*.055,.09+R()*.1,.01,.038,cream);
 panel(rug,5.754,2.32,-2.96,3.63,2.27,-H,.64);
 // Bright garlands suspended on sagging electrical leads.
 const jewels=[0xff7350,0xffca53,0x7cdacc,0xff94c6,0xffed87];
 for(const row of [-3.23,.67,3.35]){
   let prev;
   for(let i=0;i<=26;i++){
     const x=(i/26-.5)*11.5,y=4.18-(row<0?.54:.69)*abs(sin(i*PI/13));
     const p=[x,y,row];
     if(prev)line(prev,p,.011,iron);prev=p;
     if(i%2!==0){
       rod(x,y-.07,row,.023,.14,iron);
       const color=jewels[(i*3+(row<0?2:0))%5];
       oval(x,y-.183,row,.074,.093,.074,color,'lit')
     }
   }
 }
 for(const x of [-2.84,2.84]){
   rod(x,4.11,-.96,.012,.59,iron);
   part(new T.CylinderGeometry(.156,.44,1,20),x,3.73,-.96,1,.29,1,0x2e574b);
   rod(x,3.58,-.96,.423,.04,0xffce81,'lit')
 }
 // Home-made illuminated marquee and a bureau from the 2000s.
 const sign=image(1024,218,(g,W,J)=>{
   rect(g,'#2e1726',0,0,W,J);
   g.lineWidth=7;g.strokeStyle='#ffae55';g.strokeRect(8,8,1008,202);
   g.shadowColor='#f06029';g.shadowBlur=15;
   txt(g,'КАФЕДРА',390,55,50,'#ffc471',413);
   txt(g,'ХАХАШЕК',390,139,112,'#ffe9b8',595);
   rect(g,'#f19540',744,37,4,144);
   txt(g,'404',874,106,119,'#ffb96a',194);grain(g,W,J,1300)
 });
 box(-1.07,2.89,-5.088,5.1,1.176,.175,iron);
 panel(sign,-1.07,2.89,-4.988,5,1.079,0,1.15);
 for(let i=0;i<7;i++)for(const s of [-1,1])oval(-1.68+s*(1.17+.114*i),3.16,-4.962,.033,.033,.031,0xffcb71,'lit');
 function table(x,z,w,d){
   solid(x,z,w,d);box(x,.842,z,w,.094,d,0xad6d3e,'wood');
   box(x,.755,z,w-.027,.088,d-.019,0x77412c);shadow(x,z,w*1.65,d*2.4);
   for(const s of [-1,1])box(x+s*(w/2-.117),.4,z,.096,.8,d-.12,0x7e452b,'wood')
 }
 table(-1.26,-4.18,3.48,1.29);
 box(-1.24,1.015,-4.16,.65,.25,.49,0x9b8666);
 box(-1.24,1.47,-4.225,1.12,.91,.98,0xe1dabd);box(-1.24,1.509,-3.73,.98,.708,.073,iron);
 const screen=image(512,360,(g,w,h)=>{
   rect(g,'#f9f2d9',0,0,w,h);rect(g,'#f58226',0,0,512,62);txt(g,'Однокурсники',162,32,39,'#fff',278);
   txt(g,'Мне нравится!   +5',259,306,39,'#a64715',432);
   txt(g,'ВЫЙТИ ИЗ СЕТИ?',256,113,42,'#263f47',441);
   txt(g,'А ИЗ КОРПУСА?',256,178,42,'#263f47',436);rect(g,'#508bb8',121,221,270,57);txt(g,'ДА',256,249,34,'#fff',190);
   for(let i=1;i<h;i+=4)rect(g,'#07365126',0,i,w,2)
 });
 panel(screen,-1.24,1.508,-3.688,.916,.65,0,1.08);
 for(let i=0;i<6;i++)box(-1.64+i*.054,1.085,-3.727,.031,.039,.025,iron);
 box(-.816,1.086,-3.729,.052,.034,.02,0x48ff96,'lit');
 box(-1.27,.922,-3.575,1.1,.07,.29,0xf3dbba);
 for(let i=0;i<14;i++)for(let k=0;k<4;k++)box(-1.76+i*.076,.97,-3.674+.062*k,.065,.044,.051,i>11?iron:white);
 oval(-.535,.942,-3.59,.094,.055,.132,0xe7d2b6);
 box(-.133,1.402,-4.184,.455,1.017,.79,0xc4baa6);
 for(let y of [1.672,1.801])box(-.133,y,-3.778,.385,.075,.039,0x81796a);
 rod(-.149,1.372,-3.766,.054,.06,0x55ead2,'lit',H);
 for(let i=0;i<8;i++)box(-.133,.976+.031*i,-3.777,.354,.007,.036,iron);
 point('feed',-1.24,-3.46,'Лента');
 // Old blackboard with a little chalk caricature.
 box(3.13,1.98,-5.063,4.132,2.127,.211,wood);box(3.13,.91,-4.909,4.12,.065,.37,0x956447);
 for(let i=0;i<5;i++)box(3.36+i*.125,.962,-4.86,.091,.022,.021,[white,white,cream,white,white][i],'',R()*.38);
 panel(image(896,443,(g,w,h)=>{
   rect(g,'#0f4037',0,0,w,h);
   for(let i=0;i<48;i++)rect(g,'#e1d3c507',R()*w,R()*h,R()*231,9+R()*28);
   txt(g,'Экзамен по мемологии',448,70,62,'#ffe5a0',792,'Georgia, serif');
   rect(g,'#ffc980',49,109,804,3);
   txt(g,'Дано:  1 студент, 0 знаний',333,176,39,'#edeedd',551,'Georgia, serif');
   txt(g,'Найти:  выход из аудитории',333,235,39,'#edeedd',551,'Georgia, serif');
   txt(g,'Ответ:  окно не считается!',335,347,39,'#fbba8d',568,'Georgia, serif');
   g.lineWidth=5;g.strokeStyle='#eee6c9';g.beginPath();g.arc(747,248,81,0,2*PI);g.stroke();
   for(const x of [716,784]){g.beginPath();g.arc(x,233,7,0,2*PI);g.stroke()}
   g.beginPath();g.arc(747,258,41,.16,PI-.16);g.stroke();
   g.beginPath();g.moveTo(642,184);g.lineTo(733,134);g.lineTo(850,165);g.lineTo(743,197);g.closePath();g.stroke();
   grain(g,w,h,13600)
 }),3.13,1.98,-4.948,3.98,1.955,0,.81);
 point('exam',3.13,-4.58,'Экзамен');
 // Phone on a lacquered desk. The handset is one independent pivot.
 table(-5.016,.86,1.11,2.34);
 box(-4.99,1.083,.83,.66,.383,.831,0xa31f12);
 box(-4.781,1.238,.83,.349,.23,.818,red,'',0,0,-.44);
 rod(-4.679,1.37,.83,.233,.044,0xf5c49b,'',0,-.435);
 for(let i=0;i<10;i++){
   const a=i*.525-.91;
   rod(-4.666+cos(a)*.151,1.396-.069*cos(a),.83+sin(a)*.165,.028,.029,iron,'',0,-.435)
 }
 const handset=new T.Group();group.add(handset);
 function piece(root,geometry,c,x,y,z,w,h,d){
   const b=new T.Mesh(geometry,new T.MeshLambertMaterial({color:c}));
   b.scale.set(w,h,d);b.position.set(x,y,z);root.add(b);return b
 }
 piece(handset,sphere,red,0,0,0,.117,.091,.537);
 for(const side of [-1,1]){
   piece(handset,sphere,red,0,-.06,side*.415,.159,.171,.143);
   piece(handset,tube,iron,0,-.161,side*.415,.137,.036,.137)
 }
 handset.position.set(-5.139,1.537,.83);
 let end=[-5.138,1.47,1.29];
 for(let i=0;i<76;i++){
   const a=i/76,p=[-5.13+.368*a+.059*sin(a*66),1.473-.461*a+.04*cos(a*66),1.29+.303*sin(a*PI)];
   line(end,p,.016,iron);end=p
 }
 label('ГОРЯЧАЯ ЛИНИЯ',-5.762,2.135,.895,2.01,.54,H,'#7c241e','#fee4a0',.045);
 point('phone',-4.381,.83,'Телефон');
 // Tiny shelves and a row of old books.
 const covers=[0x4c6b66,0xe29d41,0x974035,0x2a4355,white,0x83775b];
 function rack(x,z,w,h,rows,yaw){
   box(x,h/2,z,w,h,.413,wood,'wood',yaw);
   solid(x,z,yaw?.65:w,yaw?w:.65);
   shadow(x,z,yaw?1.69:w*1.54,yaw?w*1.5:1.69);
   function local(a,y,b,X,Y,Z,c){box(x+a*cos(yaw)+b*sin(yaw),y,z+b*cos(yaw)-a*sin(yaw),X,Y,Z,c,'',yaw)}
   for(let j=0;j<rows;j++){
     let y=.1+j*(h-.15)/rows;
     local(0,y,.193,w,.069,.48,0xb87449);
     for(let i=-w/2+.102;i<w/2-.117;){
       const g=.053+.077*R(),height=(h-.16)/rows*(.57+.31*R()),col=covers[Math.floor(R()*6)];
       local(i,y+.035+height*.5,.286,g,height,.265,col);local(i,y+.133,.422,g*.87,.02,.012,0xf5c587);
       i+=g+.012+R()*.024
     }
   }
 }
 rack(-5.34,-3.85,1.81,2.43,4,H);
 rack(3.52,4.867,2.84,2.12,4,PI);
 for(let j=0;j<8;j++)box(-2.409,.93+.079*j,-4.01,.612,.079,.511,covers[j%6],'',R()*.37);
 function cup(x,y,z){
   rod(x,y+.135,z,.139,.27,0xdedacc);rod(x,y+.271,z,.114,.008,0x453222);
   for(const d of [-1,1])box(x+.181,y+.14+.077*d,z,.106,.022,.048,white);
   box(x+.231,y+.141,z,.024,.169,.045,white)
 }
 cup(-2.094,.891,-3.67);cup(-4.957,.891,.012);
 for(let j=0;j<12;j++){
   const angle=R()*PI,x=-5+R()*.424,z=1.48+R()*.16;
   box(x,.894+.011*j,z,.37,.009,.29,white,'',angle)
 }
 // After-hours skyline through two misty blue panes.
 const city=image(768,512,(g,w,h)=>{
   const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#1b3453');sky.addColorStop(.8,'#5586a7');rect(g,sky,0,0,w,h);
   g.fillStyle='#aae7fb';g.beginPath();g.arc(521,104,45,0,PI*2);g.fill();
   for(const tone of ['#26435b','#1b3648','#0f2838']){
     for(let x=-15;x<w;){
       const y=120+R()*302,width=81+R()*134;rect(g,tone,x,y,width,h-y);
       for(let v=y+11;v<h;v+=26)for(let k=x+10;k<x+width-12;k+=24)if(R()>.5)rect(g,R()<.76?'#cc884d':'#ffeea1',k,v,11,14);
       x+=width+4
     }
   }
   for(let i=0;i<800;i++)rect(g,'#a8def62a',R()*w,R()*h,.9,4+R()*32);
   grain(g,w,h)
 });
 function windowFrame(x,z,yaw){
   const nx=sin(yaw),nz=cos(yaw);
   panel(city,x,yFrame(),z,2.953,2.037,yaw,1.24);
   function yFrame(){return 2.37}
   function strip(a,y,w,h,d){
      box(x+nz*a+nx*.063,y,z-nx*a+nz*.063,w,h,d,0xd6c197,'',yaw)
   }
   for(let a of [-1.46,0,1.46])strip(a,2.37,.089,2.08,.136);
   for(let y of [1.35,2.91,3.399])strip(0,y,3.042,.087,y===1.35?.399:.12);
   for(let k=-6;k<=6;k++)strip(k*.141,.65,.092,.777,.176);
   solid(x,z,yaw===H?.48:3.26,yaw===H?3.26:.48)
 }
 windowFrame(-5.75,-1.62,H);windowFrame(-3.74,5.151,PI);
 // Analog portrait booth. Accordion-fold velvet curtain and a sample strip.
 const bx=4.818,bz=1.13;
 box(5.572,1.413,bz,.331,2.826,2.578,0x462432);
 for(const d of [-1,1])box(bx,1.413,bz+d*1.226,1.815,2.826,.115,0x8e253f);
 box(bx,2.84,bz,1.817,.18,2.578,0x58162f);
 box(bx,.086,bz,1.817,.172,2.578,iron);
 box(4.05,2.591,bz,.331,.564,2.601,0x9b273b);
 solid(bx,bz,1.817,2.58);
 label('ФОТО НА ПАМЯТЬ',3.874,2.602,bz,2.48,.5,-H,'#ffd9a1','#9e194a');
 const flash=light(3.913,1.699,bz,0xd2faff,0,3.35);
 for(let i=0;i<15;i++){
   const z=bz-1.071+.098*i,offset=cos(i*PI)*.047;
   rod(4.149+offset,1.343,z,.081,1.95,i%2?0xb8224e:0x871437)
 }
 rod(4.776,.451,bz+.591,.137,.62,iron);rod(4.776,.816,bz+.591,.358,.144,0xdcb49c);
 for(let j=0;j<10;j++)oval(3.88,2.925,bz-1.134+j*.251,.057,.057,.057,jewels[j%5],'lit');
 point('photo',3.655,bz,'Фотобудка');
 function print(x,y,z,yaw,tilt,k){
   const tex=image(224,288,(g,w,h)=>{
     rect(g,'#ffeccb',0,0,w,h);rect(g,['#47888c','#b5775f','#7c8aa4'][k%3],13,13,198,205);
     g.fillStyle='#f6b579';g.beginPath();g.arc(114,122,75,0,2*PI);g.fill();
     for(const d of [-1,1]){
       g.beginPath();g.moveTo(114+d*72,108);g.lineTo(114+d*69,28);g.lineTo(114+d*14,71);g.fill();
       g.fillStyle='#3c2330';g.beginPath();g.arc(114+d*27,116,8,0,2*PI);g.fill();g.fillStyle='#f6b579';
     }
     rect(g,'#9b4e43',106,145,16,7);
     if(k%2){rect(g,'#14283d',46,99,136,18);for(let dx of [46,125])rect(g,'#14283d',dx,108,57,32)}
     txt(g,['ДО СЕССИИ','ПОСЛЕ','5+'][k%3],112,251,26,'#813f39',181);grain(g,w,h,500)
   });
   panel(tex,x,y,z,.454,.579,yaw,.88,0,tilt)
 }
 for(let j=0;j<3;j++){
   print(4.47+j*.397,1.91-.293*j,2.424,0,.09-.11*j,j);
   print(3.904,1.88-.602*j,.332,-H,.099-.09*j,j)
 }
 // Exit and office noticeboard behind the player.
 box(0,1.381,5.094,1.696,2.762,.181,0xc58245,'wood');
 for(let s of [-1,1])box(.879*s,1.421,4.992,.125,2.842,.143,iron);
 box(0,2.809,4.994,1.9,.108,.139,iron);oval(.571,1.071,4.90,.086,.084,.085,0xffd484);
 label('ВЫХОД',0,3.19,5.055,1.43,.388,PI,'#186249','#c1ffc3');
 label('К ПАРАМ',0,1.872,4.978,1.153,.304,PI);
 point('back',0,4.816,'Назад');
 // Faculty mascot, ginger tabby. Body, eyelids, head, paw and tail are
 // separate pivots to keep the feet planted while greeting the player.
 const cat=new T.Group(),head=new T.Group(),tail=new T.Group(),paw=new T.Group();
 cat.add(head,tail,paw);group.add(cat);cat.position.set(.785,.622,-.382);
 const fur=0xf38832,milk=0xffeed3,stripe=0x9b4726,pink=0xfa9193;
 const bell=0xffbc22,dark=0x29192a;
 const kitty=(o,c,x,y,z,w,h,d)=>piece(o,sphere,c,x,y,z,w,h,d);
 const cx=cat.position.x,cz=cat.position.z;
 solid(cx,cz,1.386,1.181);
 rod(cx,.303,cz,.779,.556,teal);rod(cx,.558,cz,.783,.042,cream);
 oval(cx,.578,cz,.782,.105,.782,0x29716d);
 shadow(cx,cz,2.52,2.52);shadow(cx,cz+.03,1.347,1.078,.679);
 kitty(cat,fur,0,.397,0,.363,.451,.325);
 kitty(cat,milk,0,.394,.174,.259,.412,.192);
 kitty(cat,teal,0,.627,.072,.301,.097,.285);
 kitty(cat,bell,0,.562,.385,.066,.059,.059);
 tail.position.set(.247,.138,-.17);
 for(let i=0;i<14;i++){
   const k=i/13,l=.21+1.661*k;
   kitty(tail,i===13?milk:i%4<2?stripe:fur,.452*sin(l)-.082,.054+(.35-.35*cos(l)),.087*k,.082,.084,.085)
 }
 const lids=[];
 for(const side of [-1,1]){
   const leg=side===1?cat:paw;
   kitty(cat,fur,.281*side,.235,-.043,.171,.196,.223);
   kitty(cat,milk,.312*side,.131,.079,.13,.079,.123);
   kitty(leg,fur,.146*side,.319,.251,.089,.242,.112);
   kitty(leg,milk,.146*side,.136,.309,.099,.085,.133);
   const ear=piece(head,new T.ConeGeometry(.192,.42,4),fur,side*.277,.245,-.027,1,1,.97);
   ear.rotation.z=-side*.342;
   const inner=piece(head,new T.ConeGeometry(.121,.237,4),pink,side*.299,.291,.037,1,1,.82);
   inner.rotation.z=ear.rotation.z;
   kitty(head,milk,side*.084,-.116,.255,.142,.103,.08);
   const eye=new T.Group();head.add(eye);eye.position.set(.18*side,.021,.267);eye.rotation.y=side*.291;
   kitty(eye,dark,0,0,0,.069,.089,.04);kitty(eye,0xffffff,-.017,.032,.036,.023,.025,.01);
   lids.push(eye);
   kitty(head,stripe,.378*side,.049,.051,.041,.039,.096).rotation.x=.31;
   kitty(head,stripe,.364*side,-.068,.081,.047,.034,.093).rotation.x=.35;
   for(let j=0;j<3;j++){
     const whisker=piece(head,tube,milk,side*.324,-.131+j*.038,.292,.004,.272,.004);whisker.rotation.z=H+side*(1-j)*.153
   }
 }
 kitty(head,fur,0,0,0,.411,.338,.303);
 for(let d=-1;d<=1;d++)kitty(head,stripe,.084*d,.242,.181,.031,.087,.033).rotation.x=-.76;
 kitty(head,pink,0,-.077,.335,.045,.031,.027);
 kitty(head,dark,0,-.163,.299,.043,.041,.021);
 kitty(head,pink,0,-.19,.309,.024,.022,.021);
 head.position.set(0,.834,.097);
 label('ЗАВ. КОТОДРОЙ',cx,.339,cz+.782,.967,.251,0,'#1c373b','#ffd899');
 point('cat',cx,cz+.353,'Кот');
 // Collect identical surfaces in static batches.
 for(const [key,b] of chunks){
   const geo=new T.BufferGeometry();
   for(const [name,values,n] of [['position',b.verts,3],['normal',b.norm,3],['uv',b.uv,2],['color',b.rgb,3]])
     geo.setAttribute(name,new T.Float32BufferAttribute(values,n));
   geo.setIndex(b.idx);geo.computeBoundingSphere();
   const material=key==='lit'?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshLambertMaterial({vertexColors:true,map:surfaces[key]||null});
   const mesh=new T.Mesh(geo,material);mesh.matrixAutoUpdate=false;group.add(mesh)
 }
 chunks.clear();
 const dust=new T.BufferGeometry(),grains=[];
 for(let i=0;i<612;i++)grains.push(R()*11-5.5,R()*4.25,R()*10-5);
 dust.setAttribute('position',new T.Float32BufferAttribute(grains,3));
 const motes=new T.Points(dust,new T.PointsMaterial({color:0xffe6a3,size:.013,transparent:true,opacity:.38,depthWrite:false}));group.add(motes);
 let clock=0;const reacted={};
 function react(kind){reacted[kind]=clock}
 function update(t,torch,enemy,brightness=1,attack,menu,fx={}){
   clock=t;const age=kind=>t-(reacted[kind]??-99);
   const greeting=age('cat'),wave=greeting<2?Math.max(0,sin(greeting*PI*.5)):0;
   const yaw=Math.atan2(cam.position.x-cx,cam.position.z-cz);
   cat.rotation.y=yaw*.81;
   head.rotation.set(-.087-.076*cos(t*1.72)-.202*wave,.19*yaw,.17*wave*sin(t*8)+.059*sin(t*1.181));
   head.position.y=.834+.012*sin(t*3.18)+.035*wave;
   for(const lid of lids)lid.scale.y=Math.max(.083,1-1.11*Math.pow(Math.max(0,cos(t*2.091+1.843)),174)-wave*.855);
   paw.rotation.x=.702*wave;paw.position.y=.697*wave;paw.position.z=-.064*wave;paw.rotation.z=wave*(.51+.271*sin(t*14));
   tail.rotation.y=sin(t*2.18)*.272;tail.rotation.z=.143*sin(t*3.11);
   const ring=age('phone');
   handset.rotation.z=ring<1.6?.101*sin(t*37):0;handset.position.y=1.537+(ring<1.6?.261*sin(ring*PI/1.6):0);
   flash.intensity=age('photo')<.59&&(document.getElementById('flash')?.checked??true)?Math.max(0,6*(1-age('photo')/.59)):0;
   motes.position.set(.117*cos(t*.27),.096*sin(t*.317),.21*sin(t*.204));
   const b=Math.max(.57,Math.min(1.54,Number(brightness)||1));
   amb.intensity=b*1.051;
   lamps.forEach((l,i)=>l.intensity=lampBase[i]*b*(i===4?1+.132*sin(t*12)+.108*cos(t*23):1));
 }
 update(0,0,null,1);
 return {id:404,name:'Кафедра хахашек',group,solids,walls,lockers:[],items:[],points,spawn,labels,update,react}
}
