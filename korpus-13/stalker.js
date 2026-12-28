/* The night watchman. Local +Z is forward, dimensions are in metres.
   Portrait: frontal 3:4 crop, hairline to chin. Eyes at (.29,.40) and (.71,.40). */
function createStalker(THREE) {
  'use strict';
  const T=THREE, pi=Math.PI, tau=2*pi, sin=Math.sin, cos=Math.cos;
  const sat=x=>Math.max(0,Math.min(x,1)), mix=(a,b,f)=>a+(b-a)*f;
  const smooth=x=>(x=sat(x),x*x*(3-2*x)), bell=x=>Math.exp(-x*x);
  let seed=31815;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function paint(w,h,fn){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const x=c.getContext('2d');fn(x,w,h);
    const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace;return t;
  }
  function stain(c,x,y,w,h,color,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  function mark(c,draw,color,width){
    const p=new Path2D(draw);
    if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke(p)}
    else {c.fillStyle=color;c.fill(p)}
  }
  function grain(c,w,h,power){
    const frame=c.getImageData(0,0,w,h),a=frame.data;
    for(let i=0;i<a.length;i+=4){
      const d=power*(rand()+rand()-1);
      a[i]+=d;a[i+1]+=d;a[i+2]+=d;
    }
    c.putImageData(frame,0,0)
  }
  const mask=paint(576,768,(c,w,h)=>{
    c.scale(1.5,1.5);
    c.fillStyle='#b4ac91';c.fillRect(0,0,384,512);
    stain(c,185,175,212,327,'#f3e9ce');stain(c,191,395,102,145,'#c6bda8');
    for(let side of [-1,1]){
      c.save();if(side<0){c.translate(384,0);c.scale(-1,1)}
      stain(c,15,255,83,385,'#332f2a');stain(c,40,396,90,170,'#302c24');
      stain(c,69,318,60,106,'#5c5648',-.8);
      stain(c,71,265,82,36,'#e5dec2',.35);
      stain(c,136,344,19,82,'#6c5141',.6);
      stain(c,151,270,20,65,'#5e564a',.23);
      stain(c,161,323,21,9,'#19130f',.14);
      stain(c,164,319,11,5,'#1f1911');
      stain(c,119,213,91,71,'#221d17');
      stain(c,110,213,77,62,'#372825');
      stain(c,111,208,70,42,'#090809');
      stain(c,99,189,90,54,'#191914');
      stain(c,108,163,68,17,'#fff1d3',.18);
      mark(c,'M 47 171 Q 78 129 156 177 Q 86 154 47 171','#392e27a0');
      for(let i=0;i<18;i++){
        const px=49+rand()*105;
        mark(c,'M '+px+' 197 q '+(rand()*28-12)+' '+(rand()*52+25)+' '+(rand()*16+3)+' '+(30+rand()*95),'rgba(36,28,22,'+(.1+rand()*.3)+')',rand()**2*5+.4)
      }
      mark(c,'M 56 209 C 74 180 104 166 146 196 L 157 214 Q 117 226 93 224 Z','#0b0908');
      mark(c,'M 58 215 Q 121 260 156 218','#4a39358c',2);
      mark(c,'M 35 187 C 74 157 97 166 167 184','#514436',1.4);
      stain(c,113,207,42,31,'#000');stain(c,113,207,24,23,'#000');
      stain(c,24,120,90,164,'#484132a6');
      c.restore()
    }
    for(let i=0;i<6;i++){
      const y=62+13*i;
      mark(c,'M 65 '+y+' q 34 -14 70 1 t 85 0 t 93 -7','#64564547',.5+rand()*2);
    }
    stain(c,194,280,21,98,'#f6efd5'); stain(c,194,319,21,10,'#5b3e32');
    stain(c,190,300,27,16,'#fff1d2');
    stain(c,192,351,11,22,'#645148');
    stain(c,196,445,60,13,'#5b4f46');
    stain(c,191,478,70,33,'#e4d9bd');
    stain(c,185,392,130,59,'#63453b');
    stain(c,75,356,34,39,'#643d32');stain(c,307,351,33,40,'#643d32');
    mark(c,'M 62 342 Q 121 382 188 371 Q 259 379 320 334 C 257 379 272 421 198 428 Q 126 417 62 342','#593f35');
    mark(c,'M 62 342 C 149 399 226 393 320 334 Q 197 490 62 342','#100d0b');
    for(let i=-8;i<=8;i++){
      const x=190+i*10.6, y=382-.0028*i*i*106;
      c.save();c.translate(x,y);c.rotate(-.065*i+(rand()-.5)*.2);
      c.fillStyle=['#8f8069','#aa9a83','#544639','#7a6a50'][Math.floor(rand()*4)];
      c.fillRect(-4.8,0,8.6+rand(),6+rand()*7);
      c.restore()
    }
    for(let i=0;i<140;i++){
      const x=rand()*384,y=rand()*512;
      stain(c,x,y,2+rand()*22,rand()*29+1,'rgba(52,40,25,'+rand()*.32+')');
    }
    for(let i=0;i<490;i++){
      let x=rand()*384,y=rand()*512;
      for(let j=0;j<8;j++){x+=rand()*8-4;y+=rand()*8-4;c.fillStyle='rgba(48,36,26,'+rand()*.25+')';c.fillRect(x,y,rand()*2.7,rand()*2.7)}
    }
    for(let i=0;i<25;i++){
      let x=rand()*384,y=rand()*420;
      c.beginPath();c.moveTo(x,y);for(let j=0;j<7;j++){x+=rand()*14-7;y+=rand()*10;c.lineTo(x,y)}
      c.lineWidth=rand()*1.2;c.strokeStyle='#45201c40';c.stroke()
    }
    grain(c,w,h,21)
  });
  const fabric=paint(256,256,(c,w,h)=>{
    c.fillStyle='#bebcb0';c.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=3){c.fillStyle='#241d1a17';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
    for(let i=0;i<420;i++)stain(c,rand()*w,rand()*h,rand()*18,rand()*25,'rgba(31,27,18,'+rand()*.32+')');
    for(let i=0;i<290;i++){
      c.fillStyle=rand()>.6?'#29271e73':'#e8d2a176';
      c.fillRect(rand()*w,rand()*h,rand()*2,rand()*6)
    }
    grain(c,w,h,55)
  });
  fabric.wrapS=fabric.wrapT=T.RepeatWrapping;
  const cloth=new T.MeshPhongMaterial({map:fabric,vertexColors:true,shininess:7,specular:0x090807,side:T.DoubleSide});
  const details=new T.MeshPhongMaterial({vertexColors:true,shininess:16,specular:0x16120e,side:T.DoubleSide});
  const skin=new T.MeshPhongMaterial({map:mask,shininess:8,specular:0x15120f,emissive:0x110f0e,emissiveMap:mask});
  function joint(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);if(parent)parent.add(g);return g
  }
  const root=joint(),hip=joint(root),spine=joint(hip),head=joint(spine,0,.986,.063);
  root.name='Смотритель'; head.name='Голова';
  // Batch rigid pieces by bone so each animated limb is a single draw.
  const parts=new Map();
  function piece(parent,g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0,material=cloth){
    if(!parts.has(parent))parts.set(parent,new Map());
    const batch=parts.get(parent);if(!batch.has(material))batch.set(material,{p:[],n:[],uv:[],c:[],i:[]});
    const b=batch.get(material),start=b.p.length/3, shade=new T.Color(color);
    const rot=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz));
    g.applyQuaternion(rot);g.translate(x,y,z);
    const a=g.attributes;
    for(let k=0;k<a.position.count;k++){
      b.p.push(a.position.getX(k),a.position.getY(k),a.position.getZ(k));
      b.n.push(a.normal.getX(k),a.normal.getY(k),a.normal.getZ(k));
      b.uv.push(a.uv.getX(k),a.uv.getY(k));
      const f=a.color?a.color.getX(k):1;
      b.c.push(shade.r*f,shade.g*f,shade.b*f)
    }
    if(g.index)for(let i of g.index.array)b.i.push(start+i);
    else for(let j=0;j<a.position.count;j++)b.i.push(start+j);
    g.dispose()
  }
  function mesh(parent,geometry,material){
    const m=new T.Mesh(geometry,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m
  }
  function geo(p,uv,i,normal,colors){
    const g=new T.BufferGeometry();
    function attr(key,v,size){g.setAttribute(key,new T.Float32BufferAttribute(v,size))}
    attr('position',p,3);attr('uv',uv,2);g.setIndex(i);
    if(normal)attr('normal',normal,3);else g.computeVertexNormals();
    if(colors)attr('color',colors,3);
    return g
  }
  function ellipse(parent,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat=cloth){
    piece(parent,new T.SphereGeometry(1,12,9).scale(w,h,d),col,x,y,z,rx,ry,rz,mat)
  }
  function box(parent,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat=cloth){
    piece(parent,new T.BoxGeometry(w,h,d),col,x,y,z,rx,ry,rz,mat)
  }
  function band(parent,col,pts){
    const p=pts.flat(),u=[],i=[];
    for(let j=0;j<pts.length;j++){
      u.push(pts[j][0]*3,pts[j][1]*3);if(j>=2)i.push(0,j-1,j)
    }
    piece(parent,geo(p,u,i),col)
  }
  function gridFaces(i,a,b){i.push(a,a+1,b,a+1,b+1,b)}
  // A tailored cross-section, from hem to collar. Optional folds follow the seam.
  function cut(rows,n=20,pleat=.03,torn=0){
    const p=[],uv=[],i=[],colors=[];
    rows.forEach(([y,rx,rz,cz=0,brightness=1],j)=>{
      for(let k=0;k<=n;k++){
        const t=tau*(k/n-.5), r=1+pleat*(sin(t*7+y*5)+.41*sin(t*12+y*12));
        const edge=!j?torn*(.011*sin(t*7)+.021*sin(t*12)+.032*Math.pow(cos(t*5),12)):0;
        p.push(rx*r*sin(t),y+edge,cz+rz*r*cos(t));
        uv.push(k/n*2,(y-rows[0][0])*1.7);
        const f=brightness*(1+(r-1)*3);colors.push(f,f,f);
        const a=j*(n+1)+k;if(j&&k<n)gridFaces(i,a-n-1,a)
      }
    });
    return geo(p,uv,i,null,colors)
  }
  // Build a sculpted head. Portrait projection is planar only in UV space.
  const skull=[
    [-.164,.006,.069,.054],[-.153,.045,.1,.019],[-.130,.078,.107,-.027],
    [-.101,.096,.109,-.061],[-.060,.107,.112,-.092],[-.023,.110,.117,-.117],
    [.013,.112,.115,-.13],[.055,.111,.118,-.135],[.102,.106,.112,-.122],
    [.135,.091,.091,-.100],[.163,.064,.059,-.076],[.179,.031,.028,-.043],[.183,.002,.001,-.010]
  ];
  function sculpt(y,a){
    let j=1;while(j<skull.length-1 && y>skull[j][0])j++;
    const from=skull[j-1],to=skull[j],t=sat((y-from[0])/(to[0]-from[0]));
    const read=k=>mix(from[k],to[k],t),x=sin(a)*read(1),f=cos(a),u=Math.abs(x);
    let z=(read(2)+read(3))*.5+(read(2)-read(3))*.5*f;
    if(f>0){
      let offset=.014*bell(x/.014)*bell((y+.012)/.061)+.016*bell(x/.015)*bell((y+.046)/.016);
      offset+=.009*bell((u-.017)/.009)*bell((y+.052)/.009);
      offset+=.006*bell((u-.040)/.036)*bell((y-.036-u*.13)/.014);
      offset-=.010*bell((u-.046)/.028)*bell((y-.014)/.016);
      offset+=.011*bell((u-.068)/.028)*bell((y+.020)/.019);
      offset-=.005*bell((u-.070)/.022)*bell((y+.064)/.028);
      offset+=.008*bell((u-.012)/.038)*bell((y+.082)/.006);
      offset+=.009*bell(x/.039)*bell((y+.102)/.008);
      offset+=.004*bell(x/.036)*bell((y+.137)/.014);
      z+=offset*smooth(f*2.5);
    }
    return [x,y,z]
  }
  function headMesh(){
    const p=[],uv=[],i=[],n=92,rings=76;
    for(let j=0;j<=rings;j++){
      const y=mix(-.164,.183,j/rings);
      for(let k=0;k<=n;k++){
        const a=(k/n-.5)*tau,v=sculpt(y,a);
        p.push(...v);uv.push(cos(a)>0?.5+v[0]/.224:.001,1-(.132-y)/.296);
        const idx=j*(n+1)+k;if(j&&k<n)gridFaces(i,idx-n-1,idx)
      }
    }
    return geo(p,uv,i)
  }
  const skullMesh=mesh(head,headMesh(),skin);
  // Separate softly blended portrait layer. Never mutate or dispose the caller's texture.
  const portraitGeo=skullMesh.geometry.clone(),cols=[];
  const pos=portraitGeo.attributes.position;
  for(let k=0;k<pos.count;k++){
    const x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k),a=(k%93/92-.5)*tau;
    const fade=smooth((.132-y)/.025)*smooth((y+.164)/.014)*smooth((1.54-Math.abs(a))/.41)*smooth((.112-Math.abs(x))/.014);
    cols.push(1,1,1,fade);pos.setXYZ(k,x,y,z+.00065)
  }
  portraitGeo.setAttribute('color',new T.Float32BufferAttribute(cols,4));
  const photoMat=new T.MeshPhongMaterial({vertexColors:true,transparent:true,depthWrite:false,shininess:7,specular:0x080706,emissive:0x181818});
  const portrait=mesh(head,portraitGeo,photoMat);portrait.castShadow=false;portrait.visible=false;
  const glints=joint(head);
  // Dedicated facial surface. Vertex colours are projected from the frontal reference.
  const defaultFace=(()=>{
    const p=[],uv=[],i=[],rgba=[],rgb=atob(keeperRGB);
    const col=new T.Color();
    for(let j=0;j<=156;j++){
      const y=.132-.296*j/156;
      for(let k=0;k<=132;k++){
        const angle=(k/132-.5)*3.04,v=sculpt(y,angle),idx=j*133+k;
        p.push(v[0],v[1],v[2]+.0024);uv.push(k/132,1-j/156);
        col.setRGB(rgb.charCodeAt(idx*3)/255,rgb.charCodeAt(idx*3+1)/255,rgb.charCodeAt(idx*3+2)/255,T.SRGBColorSpace);
        const f=smooth((1.52-Math.abs(angle))/.35)*smooth(j/9)*smooth((156-j)/6);
        const l=.35*col.r+.5*col.g+.15*col.b;
        const hollow=bell((Math.abs(v[0])-.046)/.036)*bell((y-.008)/.024);
        const seam=.20*bell((v[0]+.048+.005*sin(y*78))/.0021)*smooth((y+.098)/.072)*smooth((.01-y)/.021);
        const age=(1-.41*hollow-seam)*(1+.039*Math.sin(idx*435.2));
        rgba.push((.66*col.r+.34*l)*age*.82,(.72*col.g+.28*l)*age*.93,(.74*col.b+.26*l)*age,f);
        if(j&&k<132)gridFaces(i,idx,idx-133);
      }
    }
    const g=geo(p,uv,i);
    g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    return mesh(head,g,new T.MeshPhongMaterial({vertexColors:true,transparent:true,depthWrite:false,shininess:6,specular:0x050504}));
  })();
  function setFace(texture){
    portrait.visible=!!texture;glints.visible=!texture;defaultFace.visible=!texture;
    photoMat.map=photoMat.emissiveMap=texture||null;photoMat.needsUpdate=true
  }
  // Dense ash-brown undercut, hair swept from the viewer's left.
  // The grain follows the crown and fringe in the same parameter space.
  {
    const hairMap=paint(1024,256,(c,w,h)=>{
      c.fillStyle='#a6a39e';c.fillRect(0,0,w,h);
      for(let k=0;k<3500;k++){
        const x=rand()*w,bend=(rand()-.5)*6;
        c.strokeStyle=rand()>.62?'rgba(240,239,237,'+(.1+.42*rand())+')':'rgba(20,21,23,'+(.16+.48*rand())+')';
        c.lineWidth=.24+rand()*1.1;c.beginPath();c.moveTo(x,0);
        c.bezierCurveTo(x+bend,h*.54,x-bend,h*.83,x+rand()-.5,h);c.stroke()
      }
      grain(c,w,h,9)
    });
    hairMap.wrapS=T.RepeatWrapping;
    const hairMat=new T.MeshPhongMaterial({map:hairMap,vertexColors:true,shininess:18,specular:0x101112,side:T.DoubleSide});
    const points=[],tex=[],index=[],color=[];
    function hairPoint(a,t,out,shade){
      const front=smooth((cos(a)-.07)/.50),side=smooth((cos(a)+.67)/.80);
      const line=mix(-.075,.018,side)+front*(.063-.008*sin(a*3)+.004*cos(a*8))+.004*sin(a*15);
      const u=sat(t),h=sin(u*pi*.5),z=cos(u*pi*.5);
      const theta=a-(.16+.43*front)*sin(u*1.7)+.02*sin(t*6+a*4);
      const skullY=mix(line,.183,h);
      const v=sculpt(skullY,theta);
      const wave=sin(a*17+.55*sin(5*t))+sin(a*34+.31*cos(t*4))*.38;
      const boost=1+.054+.109*sin(u*pi)+.042*front+.015*wave;
      const rise=(.034+.012*front+.004*wave)*sin(u*pi)+.035*h;
      const puff=out+.0045*(.5+.5*wave)*z;
      const x=(v[0]*boost+sin(theta)*puff)*z**.04-.008*h;
      const y=skullY+rise+out*u+.17*Math.min(t,0);
      const depth=(v[2]*boost+cos(theta)*puff)*z**.04-.004*h+.009*front*z;
      const light=(.15+.72*smooth((y-.024)/.12)+.13*front)*shade*(1+.09*wave);
      points.push(x,y,depth);tex.push(.5+a/tau*2,.17+u*.83+Math.min(t,0));
      color.push(.94*light,.97*light,1.02*light)
    }
    const steps=100;
    for(let row=0;row<=18;row++)for(let k=0;k<=steps;k++){
      const a=(k/steps-.5)*tau,t=row/18;
      hairPoint(a,t,0,.90);
      const b=row*(steps+1)+k;if(k<steps&&row)gridFaces(index,b-steps-1,b)
    }
    // Staggered, curved locks overlap the base, with fine irregular tips over the temples.
    for(let k=0;k<162;k++){
      const a=((k+rand())/162-.5)*tau,fore=smooth((cos(a)-.22)/.63);
      const w=.021+rand()*.073,tip=-.024-rand()*.079-.026*fore;
      const top=.24+rand()*.42,drift=(rand()-.5)*.25+.22*fore;
      const tone=.46+rand()*.77;
      for(let row=0;row<=6;row++){
        const t=row/6,u=mix(tip,top,t),width=(.025+sin(t*pi*.84)**.70)*w;
        const center=a+drift*(1-t)**2;
        for(let j=-1;j<=1;j++){
          const b=points.length/3;
          const height=.003+.004*sin(pi*t)+.003*(1-Math.abs(j))-.009*t**5;
          hairPoint(center+j*width,u,height,tone*(.79+.18*(1-Math.abs(j))));
          if(j<1&&row)gridFaces(index,b-3,b)
        }
      }
    }
    mesh(head,geo(points,tex,index,null,color),hairMat)
  }
  const eyeShine=new T.MeshBasicMaterial({color:0xe1d5ac});
  for(const s of [-1,1]){
    ellipse(head,0xa1957d,s*.111,-.017,-.004,.021,.043,.026,-.1,.26*s,-.15*s,details);
    ellipse(head,0x604b40,s*.113,-.016,.012,.013,.03,.012,0,0,-.11*s,details);
    const light=mesh(glints,new T.SphereGeometry(.00185,8,6),eyeShine);
    light.position.set(s*.046-.002,.014,sculpt(.014,s*.42)[2]+.0047)
  }
  const coat=0x49362e,trim=0x674d3f,trouser=0x292827,shoe=0x292322,brass=0xb49b67;
  piece(spine,cut([[.656,.086,.083],[.795,.072,.078,.015],[.910,.062,.065,.042],[.975,.064,.063,.05]]),0x8d8775);
  piece(spine,cut([[-.07,.187,.151,0,.58],[.05,.204,.160],[.135,.193,.149],[.166,.201,.148],[.187,.194,.145],[.305,.197,.141],[.44,.223,.153],[.535,.247,.167],[.625,.268,.157],[.69,.264,.142],[.735,.192,.127],[.756,.078,.106]],30,.025),coat);
  ellipse(spine,0x34251f,0,.778,.01,.135,.024,.115);
  piece(spine,cut([[.705,.155,.117,.005],[.722,.147,.119,.005],[.800,.138,.116,.008],[.806,.141,.117,.008]],26,.024),trim);
  band(spine,0x161617,[[-.108,.739,.124],[.11,.739,.124],[0,.477,.179]]);
  band(spine,0x151515,[[-.032,.692,.14],[.032,.692,.14],[.016,.644,.154],[.030,.509,.175],[0,.476,.185],[-.03,.509,.175],[-.016,.644,.154]]);
  for(let s of [-1,1]){
    band(spine,0x695041,[[s*.110,.792,.081],[s*.215,.690,.094],[s*.135,.649,.136],[s*.060,.581,.171],[s*.038,.589,.174]]);
    band(spine,0x574033,[[s*.181,.645,.136],[s*.080,.670,.160],[s*.002,.456,.177],[s*.033,.426,.172]]);
    box(spine,0x523c30,s*.144,.298,.112,.117,.051,.013,.09,s*.57,s*.17);
    box(spine,0x281e18,s*.144,.277,.112,.117,.013,.014,.09,s*.57,s*.17);
    for(let i=0;i<4;i++){
      ellipse(spine,brass,s*.069,.221+i*.079,.148+.007*i,.012,.012,.005,0,0,0,details)
    }
    box(spine,0x402f28,s*.185,.724,.006,.14,.023,.079,.04,0,-s*.25)
  }
  piece(spine,cut([[.117,.202,.157],[.128,.209,.16],[.180,.208,.159],[.185,.202,.157]],30,.004),0x29231e);
  box(spine,brass,0,.152,.164,.087,.058,.015,0,0,0,details);
  box(spine,0x292521,0,.152,.174,.067,.037,.006,0,0,0,details);
  box(spine,brass,-.016,.152,.178,.045,.006,.004,0,0,0,details);
  box(spine,0x10120f,-.062,.34,.148,.017,.366,.008,-.029,-.12,.01);
  const tag=paint(256,136,(c,w,h)=>{
    c.fillStyle='#c4b594';c.fillRect(0,0,w,h);c.fillStyle='#544635';c.fillRect(8,7,w-16,h-14);
    c.fillStyle='#d0c3a2';c.fillRect(11,10,w-22,h-20);c.fillStyle='#70392b';c.fillRect(13,12,w-26,35);
    c.fillStyle='#efe7c1';c.font='bold 25px sans-serif';c.textAlign='center';c.fillText('УНИВЕРСИТЕТ',128,39);
    c.fillStyle='#2d2e27';c.font='bold 41px sans-serif';c.fillText('ВАХТА',129,88);
    c.font='bold 22px monospace';c.fillText('№ 013',128,115);grain(c,w,h,37)
  });
  const badge=mesh(spine,new T.PlaneGeometry(.129,.069),new T.MeshLambertMaterial({map:tag}));
  badge.position.set(.143,.538,.156);badge.rotation.set(-.075,.44,-.14);
  // Cloth deformation keeps a single continuous hem around the walking legs.
  const skirtGeo=cut([[-.57,.293,.213,0,.42],[-.539,.288,.211,0,.61],[-.48,.284,.211,0,.72],[-.41,.277,.205,0,.75],[-.325,.268,.200,0,.78],[-.26,.255,.193,0,.83],[-.174,.25,.185,0,.87],[-.086,.231,.173,0,.91],[.022,.216,.162],[.122,.199,.153]],52,.048,1);
  const skirt=mesh(hip,skirtGeo,new T.MeshPhongMaterial({map:fabric,vertexColors:true,color:coat,side:T.DoubleSide,specular:0x0a0906}));
  const skirtPos=skirtGeo.attributes.position,rest=skirtPos.array.slice();skirtPos.setUsage(T.DynamicDrawUsage);
  skirt.frustumCulled=false;
  const keys=joint(spine,-.18,.14,.131);
  piece(keys,new T.TorusGeometry(.037,.0035,6,18),brass,0,-.024,0,0,0,0,details);
  for(let k=-1;k<=1;k++){
    box(keys,brass,.028*k,-.11,.002*k,.008,.112,.007,0,0,k*.28,details);
    box(keys,brass,.048*k+.006,-.16,.002*k,.022,.015,.01,0,0,k*.28,details)
  }
  const limbs=[];
  for(const s of [-1,1]){
    const thigh=joint(hip,.113*s,-.007,0),shin=joint(thigh,0,-.458,0),foot=joint(shin,0,-.459,0);
    const arm=joint(spine,.257*s,.666,0),elbow=joint(arm,0,-.39,0),hand=joint(elbow,0,-.341,0);
    limbs.push({s,thigh,shin,foot,arm,elbow,hand});
    piece(thigh,cut([[-.516,.057,.064],[-.46,.084,.095],[-.396,.091,.096],[-.187,.102,.113],[.036,.102,.11]],15,.042),trouser);
    piece(shin,cut([[-.459,.06,.069],[-.321,.074,.08],[-.246,.076,.085],[-.225,.079,.103],[-.195,.074,.074],[-.168,.085,.087],[-.103,.091,.094],[-.076,.084,.089],[.006,.083,.089],[.048,.068,.065]],14,.055),trouser);
    piece(shin,cut([[-.486,.072,.086],[-.408,.078,.091],[-.364,.074,.074],[-.328,.077,.086],[-.255,.084,.094],[-.25,.087,.097],[-.239,.086,.095]],14,.022),shoe);
    piece(foot,cut([[-.103,.087,.167,.063],[-.078,.085,.165,.063],[-.068,.082,.161,.063],[-.02,.079,.150,.052],[.009,.074,.102,.008],[.072,.069,.073]],20,.012),shoe);
    piece(foot,cut([[-.107,.085,.166,.063],[-.101,.091,.171,.064],[-.08,.089,.173,.064],[-.077,.087,.17,.064]],20,.002),0x151413);
    for(let i=0;i<3;i++)box(foot,0x696158,0,.033*i-.017,.140-.021*i,.097,.008,.018,-.51,0,.15);
    piece(arm,cut([[-.459,.062,.068],[-.408,.081,.082],[-.39,.091,.087],[-.326,.080,.087],[-.274,.084,.091],[-.113,.102,.106],[-.041,.102,.118],[.025,.083,.098],[.067,.046,.054],[.077,.01,.01]],18,.041),coat);
    if(s===1)piece(arm,cut([[-.24,.094,.101],[-.231,.096,.105],[-.15,.106,.116],[-.144,.105,.114]],18,.031),0x7e3932);
    piece(elbow,cut([[-.327,.072,.078],[-.291,.072,.079],[-.241,.067,.078],[-.212,.075,.083],[-.186,.074,.077],[-.158,.084,.092],[-.123,.080,.085],[-.063,.092,.092],[-.036,.080,.082],[.009,.083,.086],[.036,.069,.069]],18,.046),coat);
    piece(elbow,cut([[-.353,.044,.041],[-.31,.047,.045],[-.28,.055,.053]],12,.013),0x8d8b74);
    piece(elbow,cut([[-.319,.075,.083],[-.311,.077,.085],[-.280,.077,.083],[-.274,.072,.08]],16,.024),trim);
    const flesh=0xa19a84;
    ellipse(hand,flesh,0,-.055,.006,.043,.088,.060,.01,0,0);
    for(let j=0;j<4;j++){
      const z=.046-j*.029,L=[.114,.127,.119,.096][j],slant=(1.6-j)*.095;
      const f=joint(hand,0,-.104,z);
      piece(f,cut([[-L,.008,.008],[-L*.87,.012,.013],[-L*.59,.012,.012],[-L*.46,.014,.014],[-L*.32,.012,.012],[.011,.014,.014]],7,.01),flesh);
      box(f,0x665c45,.01*s,-L*.89,0,.005,.028,.016,0,0,0,details);
      // Integrate these jointless digits into the hand batch.
      const groups=parts.get(f),q=new T.Quaternion().setFromEuler(new T.Euler(-slant,0,-s*(.18+j*.034)));
      for(const [mat,b] of groups){
        const digit=geo(b.p,b.uv,b.i,b.n,b.c);
        digit.applyQuaternion(q);digit.deleteAttribute('color');
        piece(hand,digit,mat===details?0x665c45:flesh,0,-.104,z,0,0,0,mat)
      }
      parts.delete(f);hand.remove(f)
    }
    ellipse(hand,flesh,-.027*s,-.065,.066,.019,.057,.020,-.68,0,-s*.35);
    ellipse(hand,0x9e927b,-.042*s,-.120,.097,.016,.040,.017,-.12,0,-s*.21)
  }
  for(const [bone,group] of parts)for(const [mat,b] of group)mesh(bone,geo(b.p,b.uv,b.i,b.n,b.c),mat);
  parts.clear();
  let phase=.1,walk=0,rush=0;
  function step(t,dt,speed,chasing,attack=0){
    const target=sat(speed/.93),v=sat((speed-1.55)/2.3);
    walk=mix(walk,target,1-Math.exp(-11*dt));rush=mix(rush,chasing?1:0,1-Math.exp(-7*dt));
    const stride=mix(1.37,2.11,v),stance=mix(.58,.381,v),a=smooth(attack*1.56),swing=walk*(1-.68*a);
    phase=(phase+Math.max(0,speed)*dt/stride)%1;
    const pulse=phase*tau,breath=sin(t*2.6),sway=sin(pulse+.45);
    hip.position.set(.029*sway*swing,.959-.016*walk-.025*v-.031*cos(pulse*2-.34)*walk-.079*a,.003);
    const lean=.093+.098*rush+.021*walk+.015*breath+.158*a;
    spine.rotation.set(lean+.021*walk*cos(pulse*2),-.143*cos(pulse)*swing+.055*sin(t*1.2)*(1-walk),.023*sway*swing-.031*(1-walk));
    head.position.set(.009*sin(3*t),.967+.005*breath,.063+.033*rush+.067*a);
    const tic=Math.pow(Math.max(0,sin(t*2.14+.4)),16)*sin(t*54);
    head.rotation.set(-lean+.044+.034*sin(5*t)+.079*rush-.06*a+.039*tic,
      -spine.rotation.y*.8+.103*sin(t*1.61)*(1-rush)+.062*tic,
      -.089-.190*(1-walk)*sin(t*1.45)-.13*tic-.02*walk*sway+.18*a);
    keys.rotation.set(-.32-.24*sin(pulse)*walk,cos(pulse)*.22,.39*sway*walk+.085*sin(t*3.1));
    for(const {s,thigh,shin,foot,arm,elbow,hand} of limbs){
      const p=(phase+(s<0?.5:0))%1,ph=p*tau,plant=p<stance;
      const k=plant?p/stance:(p-stance)/(1-stance),leg=swing;
      const reach=stride*stance*.5;
      const z=mix(.058*s,reach*(plant?1-2*k:2*smooth(k)-1),leg)+s*.123*a;
      const footAngle=(plant?-.136*(1-k)**5+.26*k**5:.34*cos(k*pi)+.21*sin(k*tau))*leg;
      const lift=plant?0:(.124+.124*v)*sin(k*pi)**1.43*leg;
      const dy=hip.position.y-.114-lift-Math.abs(footAngle)*.11;
      const bend=2*Math.acos(sat(Math.hypot(z,dy)/.917));
      thigh.rotation.set(-Math.atan2(z,dy)-bend/2,0,s*.038-hip.position.x);
      shin.rotation.x=bend;foot.rotation.set(footAngle-bend-thigh.rotation.x,s*.106,0);
      const pump=cos(ph+.22)*swing;
      const extend=smooth(attack*1.69-(s<0?.24:0));
      arm.rotation.order=elbow.rotation.order='YXZ';
      arm.rotation.set(mix(-.09+(.42+.42*rush)*pump-.28*rush+.031*breath,-1.78+s*.095,extend),s*mix(.046+.15*rush,.017,extend),s*mix(.114+.083*rush+.055*sin(ph)*swing+.024*breath,.265,extend));
      elbow.rotation.set(mix(-.213-.34*rush-.235*rush*(-pump)-.028*breath,-.42,extend),-s*.17*extend,-s*mix(.061+.091*rush,.394,extend));
      hand.rotation.set(-.065+.16*sin(ph)*walk-.56*extend,.14*s+.26*s*rush,s*(.125+.25*extend))
    }
    for(let j=0;j<rest.length;j+=3){
      const x=rest[j],y=rest[j+1],z=rest[j+2],q=sat((.104-y)/.68),side=sat(.5+2.8*x);
      const flex=mix(-limbs[0].thigh.rotation.x,-limbs[1].thigh.rotation.x,side);
      const drape=(.285*flex+.042*cos(pulse-1.1)*(2*side-1)*swing)*q;
      skirtPos.array[j]=x+.037*sway*swing*q;
      const bendHike=q*(drape>0?.24:.10)*Math.abs(drape);
      skirtPos.array[j+1]=y+bendHike;
      let tz=z+drape-(.041+.091*rush)*q+Math.sign(z)*.026*q*walk;
      if(y<0){
        const d=-y-bendHike;
        for(let l=0;l<2;l++){
          const leg=limbs[l],dx=x-leg.s*.123;
          if(Math.abs(dx)>.152)continue;
          const alpha=-leg.thigh.rotation.x,ky=.458*cos(alpha),kz=.458*sin(alpha);
          const taper=sat((.152-Math.abs(dx))/.044),r=.138*Math.sqrt(sat(1-(dx/.157)**2));
          if(z>0){
            const front=kz*sat((d+.046)/ky);
            tz=mix(tz,Math.max(tz,front+r),taper)
          }else{
            const back=Math.min(0,kz)*sat(d/ky)+Math.min(0,leg.foot.position.z)*q;
            tz=mix(tz,Math.min(tz,back-r-.08*q*walk),taper)
          }
        }
      }
      skirtPos.array[j+2]=tz
    }
    skirtPos.needsUpdate=true
  }
  step(0,0,0,false,0);
  head.scale.set(1.055,.95,1);
  setFace(null);
  return {root,head,step,setFace}
}
