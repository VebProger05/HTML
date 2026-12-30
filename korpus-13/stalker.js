/* The night watchman. Local +Z is forward, dimensions are in metres.
   Portrait: frontal 3:4 crop, hairline to chin. Eyes at (.29,.40) and (.71,.40). */
function createStalker(THREE) {
  'use strict';
  const mobile=!!window.K13Perf?.mobile;
  const T=THREE, pi=Math.PI, tau=2*pi, sin=Math.sin, cos=Math.cos;
  const sat=x=>Math.max(0,Math.min(x,1)), mix=(a,b,f)=>a+(b-a)*f;
  const smooth=x=>(x=sat(x),x*x*(3-2*x)), bell=x=>Math.exp(-x*x);
  let seed=31815;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  // All procedural maps are deterministic. Reuse just the canvas and
  // random state, giving each instance its own disposable texture object.
  const surfaces=mobile?(createStalker.surfaces??=[]):null;
  let surfaceIndex=0;
  function paint(w,h,fn){
    const id=surfaceIndex++,cached=surfaces?.[id];
    if(cached){
      seed=cached.seed;
      const t=new T.CanvasTexture(cached.canvas);t.colorSpace=T.SRGBColorSpace;return t
    }
    const scale=mobile?Math.min(1,320/Math.max(w,h)):1;
    const c=document.createElement('canvas');c.width=Math.round(w*scale);c.height=Math.round(h*scale);
    const x=c.getContext('2d',{willReadFrequently:true});x.scale(c.width/w,c.height/h);fn(x,w,h);
    if(surfaces)surfaces[id]={canvas:c,seed};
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
    const frame=c.getImageData(0,0,c.canvas.width,c.canvas.height),a=frame.data;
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
  const fabric=mobile?null:paint(256,256,(c,w,h)=>{
    c.fillStyle='#bebcb0';c.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=3){c.fillStyle='#241d1a17';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)}
    for(let i=0;i<420;i++)stain(c,rand()*w,rand()*h,rand()*18,rand()*25,'rgba(31,27,18,'+rand()*.32+')');
    for(let i=0;i<290;i++){
      c.fillStyle=rand()>.6?'#29271e73':'#e8d2a176';
      c.fillRect(rand()*w,rand()*h,rand()*2,rand()*6)
    }
    grain(c,w,h,55)
  });
  if(fabric)fabric.wrapS=fabric.wrapT=T.RepeatWrapping;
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
    piece(parent,new T.SphereGeometry(1,mobile?8:12,mobile?6:9).scale(w,h,d),col,x,y,z,rx,ry,rz,mat)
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
    if(mobile)n=Math.max(8,Math.round(n*.6));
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
  const headColumns=mobile?56:92;
  function headMesh(){
    const p=[],uv=[],i=[],n=headColumns,rings=mobile?46:76;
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
    const x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k),a=(k%(headColumns+1)/headColumns-.5)*tau;
    const fade=smooth((.132-y)/.025)*smooth((y+.164)/.014)*smooth((1.54-Math.abs(a))/.41)*smooth((.112-Math.abs(x))/.014);
    cols.push(1,1,1,fade);pos.setXYZ(k,x,y,z+.00065)
  }
  portraitGeo.setAttribute('color',new T.Float32BufferAttribute(cols,4));
  const photoMat=new T.MeshPhongMaterial({vertexColors:true,transparent:true,depthWrite:false,shininess:7,specular:0x080706,emissive:0x181818});
  const portrait=mesh(head,portraitGeo,photoMat);portrait.castShadow=false;portrait.visible=false;
  const glints=joint(head);
  // Dedicated facial surface. Vertex colours are projected from the frontal reference.
  // Pores and fine specular relief ride over the portrait; the reference colours
  // and proportions are never replaced by a generated face.
  const skinGrain=paint(512,512,(c,w,h)=>{
    c.fillStyle='#f9f9f9';c.fillRect(0,0,w,h);
    for(let i=0;i<13900;i++){
      const x=rand()*w,y=rand()*h,r=.3+rand()*.83;
      c.fillStyle='rgba(85,75,63,'+(.04+.09*rand())+')';
      c.fillRect(x,y,r*1.3,r)
    }
    for(let i=0;i<135;i++){
      const x=rand()*w,y=rand()*h;
      stain(c,x,y,rand()*17+1,rand()*16+1,'rgba(65,48,42,'+rand()*.074+')')
    }
    grain(c,w,h,13)
  });
  const defaultFace=(()=>{
    const p=[],uv=[],i=[],rgba=[],rgb=atob(keeperRGB);
    const col=new T.Color(),expression=[],blink=[];
    const sample=(n,off)=>{
      // Local contrast restores the fine definition of lips, nose and brows.
      const ix=n*3+off,c=rgb.charCodeAt(ix);
      if(n<267||n>=20613)return c/255;
      const avg=(rgb.charCodeAt(ix-6)+rgb.charCodeAt(ix+6)+rgb.charCodeAt(ix-798)+rgb.charCodeAt(ix+798))/4;
      return sat((c+.39*(c-avg))/255)
    };
    // Sample all portrait pixels into a texture, so the expression and
    // blink morphs can run on a much smaller surface without pixel loss.
    const stride=mobile?3:1,width=132/stride+1;
    let faceMap=skinGrain;
    if(mobile){
      if(!createStalker.portraitPixels){
        const pixels=new Uint8ClampedArray(133*157*4);
        for(let i=0;i<133*157;i++){
          col.setRGB(sample(i,0),sample(i,1),sample(i,2),T.SRGBColorSpace);
          const l=.35*col.r+.5*col.g+.15*col.b;
          col.setRGB((.62*col.r+.38*l)*.94,(.67*col.g+.33*l)*1.07,(.68*col.b+.32*l)*1.17).convertLinearToSRGB();
          pixels[i*4]=col.r*255;pixels[i*4+1]=col.g*255;pixels[i*4+2]=col.b*255;pixels[i*4+3]=255
        }
        createStalker.portraitPixels=new Uint8Array(pixels.buffer)
      }
      faceMap=new T.DataTexture(createStalker.portraitPixels,133,157);
      faceMap.colorSpace=T.SRGBColorSpace;faceMap.magFilter=T.LinearFilter;faceMap.minFilter=T.LinearMipmapLinearFilter;
      faceMap.generateMipmaps=true;faceMap.needsUpdate=true
    }
    for(let j=0;j<=156;j+=stride){
      const y=.132-.296*j/156;
      for(let k=0;k<=132;k+=stride){
        const angle=(k/132-.5)*3.04,v=sculpt(y,angle),idx=j*133+k;
        const x=v[0],u=Math.abs(x),side=Math.sign(x)||1;
        p.push(x,y,v[2]+.0024);
        if(mobile)uv.push((k+.5)/133,(j+.5)/157);
        else{
          uv.push(k/132,1-j/156);
          col.setRGB(sample(idx,0),sample(idx,1),sample(idx,2),T.SRGBColorSpace)
        }
        const f=smooth((1.52-Math.abs(angle))/.35)*smooth(j/9)*smooth((156-j)/6);
        const l=.35*col.r+.5*col.g+.15*col.b;
        const orbital=bell((u-.048)/.036),hollow=orbital*bell((y-.010)/.024);
        const trough=bell((u-.051)/.029)*bell((y+.005+(u-.05)**2*10)/.005);
        const cheek=bell((u-.063)/.024)*bell((y+.052)/.031);
        const nostril=bell((u-.016)/.014)*bell((y+.051)/.0058);
        const bow=bell((y+.092-.003*sin((x+.01)*55))/.0046)*bell(x/.036);
        const underLip=bell(x/.026)*bell((y+.11)/.0052);
        const fold=bell((u-.028+.55*(y+.052))/.0043)*bell((y+.073)/.021);
        const scalp=smooth((y-.039+.006*sin(108*x))/.04),temple=smooth((Math.abs(angle)-.77)/.69);
        const chin=smooth((-y-.124)/.044);
        const welt=.14*bell((x+.056+.003*sin(y*118))/.0014)*bell((y+.034)/.026);
        const occ=(1-.54*hollow-.18*trough-.22*cheek-.48*nostril-.39*bow-.20*underLip-.10*fold-welt)
          *(1-.49*scalp)*(1-.47*temple)*(1-.62*chin)*(1+.032*sin(idx*435.2));
        if(mobile)rgba.push(occ,occ,occ,f);
        else rgba.push((.62*col.r+.38*l)*occ*.94,(.67*col.g+.33*l)*occ*1.07,(.68*col.b+.32*l)*occ*1.17,f);
        // Two small relative blend shapes. Facial animation stays attached to
        // the sampled colours, including the eyelids and corners of the mouth.
        const corner=bell((u-.036)/.021)*bell((y+.091)/.017);
        const brow=bell((u-.034)/.026)*bell((y-.043)/.014);
        const lip=bell((y+.106)/.011)*bell(x/.035);
        const eye=bell(((u-.048)/.026)**2)*bell(((y-.015)/.012)**2);
        expression.push(.0038*side*corner,-.0053*brow+.0087*corner*(1+.19*side)-.0021*lip,.0006*(corner+brow));
        blink.push(0,(.013-y)*eye*.97,.00035*eye)
        if(j&&k<132){const vertex=j/stride*width+k/stride;gridFaces(i,vertex,vertex-width)}
      }
    }
    const g=geo(p,uv,i);
    g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
    g.morphTargetsRelative=true;
    g.morphAttributes.position=[new T.Float32BufferAttribute(expression,3),new T.Float32BufferAttribute(blink,3)];
    const m=mesh(head,g,new T.MeshPhongMaterial({map:faceMap,bumpMap:mobile?null:skinGrain,bumpScale:.00018,vertexColors:true,transparent:true,depthWrite:false,shininess:26,specular:0x100f0d}));
    m.renderOrder=1;
    return m
  })();
  const baseColors=[];
  for(let j=0;j<skullMesh.geometry.attributes.position.count;j++){
    const p=skullMesh.geometry.attributes.position,shade=.37+.53*smooth((p.getY(j)+.169)/.118);
    baseColors.push(shade*.29,shade*.165,shade*.113)
  }
  skullMesh.geometry.setAttribute('color',new T.Float32BufferAttribute(baseColors,3));
  const blendSkin=new T.MeshPhongMaterial({map:skinGrain,vertexColors:true,shininess:8,specular:0x090806});
  function setFace(texture){
    skullMesh.material=texture?skin:blendSkin;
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
      const theta=a-(.13+.52*front)*sin(u*1.68)+.02*sin(t*6+a*4);
      const skullY=mix(line,.183,h);
      const v=sculpt(skullY,theta);
      const wave=sin(a*17+.55*sin(5*t))+sin(a*34+.31*cos(t*4))*.38;
      const boost=1+.068+.129*sin(u*pi)+.049*front+.015*wave;
      const rise=(.034+.012*front+.004*wave)*sin(u*pi)+.035*h;
      const puff=out+.0045*(.5+.5*wave)*z;
      const x=(v[0]*boost+sin(theta)*puff)*z**.04-.008*h;
      const y=skullY+rise+out*u+.17*Math.min(t,0);
      const depth=(v[2]*boost+cos(theta)*puff)*z**.04-.004*h+.009*front*z;
      const light=(.114+.63*smooth((y-.037)/.114)+.09*front)*shade*(1+.09*wave);
      points.push(x,y,depth);tex.push(.5+a/tau*2,.17+u*.83+Math.min(t,0));
      color.push(.75*light,.89*light,1.10*light)
    }
    const steps=mobile?60:100,locks=mobile?88:162,segments=mobile?4:6;
    for(let row=0;row<=18;row++)for(let k=0;k<=steps;k++){
      const a=(k/steps-.5)*tau,t=row/18;
      hairPoint(a,t,0,.90);
      const b=row*(steps+1)+k;if(k<steps&&row)gridFaces(index,b-steps-1,b)
    }
    // Staggered, curved locks overlap the base, with fine irregular tips over the temples.
    for(let k=0;k<locks;k++){
      const a=((k+rand())/locks-.5)*tau,fore=smooth((cos(a)-.22)/.63);
      const w=.021+rand()*.073,tip=-.024-rand()*.079-.026*fore;
      const top=.24+rand()*.42,drift=(rand()-.5)*.25+.22*fore;
      const tone=.46+rand()*.77;
      for(let row=0;row<=segments;row++){
        const t=row/segments,u=mix(tip,top,t),width=(.025+sin(t*pi*.84)**.70)*w;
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
  // Curved corneal reflections aligned with the photographed pupils. They are
  // hidden when a custom portrait is supplied, just like the reference mesh.
  const eyeMap=paint(128,128,(c,w,h)=>{
    c.save();c.translate(64,64);c.scale(1,1.12);
    const g=c.createRadialGradient(0,0,3,0,0,60);
    for(const [n,col] of [[0,'#09090c'],[.42,'#050608'],[.49,'#564e44'],[.65,'#3f3429'],[.8,'#211e1a'],[.94,'#0a0907d0'],[1,'#08070700']])g.addColorStop(n,col);
    c.fillStyle=g;c.fillRect(-64,-64,w,h);
    for(let i=0;i<104;i++){
      const a=rand()*tau,d=26+rand()*6;
      c.beginPath();c.moveTo(d*cos(a),d*sin(a));c.lineTo(48*cos(a+.06),48*sin(a+.06));
      c.strokeStyle=rand()<.5?'#ccd2be65':'#1d1c1c6b';c.lineWidth=rand()*1.8;c.stroke()
    }
    stain(c,-10,-9,33,28,'#f0e6caaf');
    stain(c,12,15,13,10,'#c1d1cd82');
    c.fillStyle='#fff9e4';c.beginPath();c.arc(-9,-9,8.5,0,tau);c.fill();
    c.fillStyle='#e3d9bee4';c.beginPath();c.arc(11,11,3,0,tau);c.fill();
    c.restore();
    // Upper lid casts a soft shadow across the cornea.
    const lid=c.createLinearGradient(0,0,0,h);
    for(let [at,alpha] of [[0,0],[.13,.15],[.31,.94],[.65,1],[.89,.25],[1,0]])lid.addColorStop(at,'rgba(0,0,0,'+alpha+')');
    c.globalCompositeOperation='destination-in';c.fillStyle=lid;c.fillRect(0,0,w,h)
  });
  const eyes=[],cornea=new T.MeshBasicMaterial({map:eyeMap,transparent:true,depthWrite:false});
  for(const s of [-1,1]){
    ellipse(head,0x594035,s*.111,-.017,-.004,.021,.043,.026,-.1,.26*s,-.15*s,details);
    ellipse(head,0x38271f,s*.113,-.016,.012,.013,.03,.012,0,0,-.11*s,details);
    ellipse(head,0x4d3022,s*.110,-.028,.021,.007,.012,.007,.18,0,.14*s,details);
    const ex=.047*s-.0016,ey=.0155;
    const p=[],uv=[],idx=[];
    for(let j=0;j<=8;j++)for(let k=0;k<=12;k++){
      const u=k/12,w=j/8,dx=(u-.5)*.0217,dy=(w-.5)*.0172,x=ex+dx,y=ey+dy;
      const depth=sculpt(y,Math.asin(x/.112))[2]+.0046+.0014*bell(dx/.009)*bell(dy/.007);
      p.push(dx,dy,depth);uv.push(u,w);const n=13*j+k;if(j&&k<12)gridFaces(idx,n-13,n)
    }
    const eye=mesh(glints,geo(p,uv,idx),cornea);eye.renderOrder=2;
    eye.position.set(ex,ey,0);eye.castShadow=false;eyes.push({eye,ex,ey})
  }
  // Street clothes from the full-length reference. All layers share one
  // measured torso profile, so the shirt, stitches and strap move as a unit.
  const coat=0x493332,trim=0x372525,trouser=0x1a1b20,shoe=0x17191b;
  const knit=paint(256,256,(c,w,h)=>{
    c.fillStyle='#cec9c5';c.fillRect(0,0,w,h);
    for(let j=0;j<h;j+=2){
      c.fillStyle='#302d2f28';c.fillRect(0,j,w,1);
      for(let k=0;k<55;k++){
        c.fillStyle=rand()<.5?'#f5eadb92':'#22101252';
        c.fillRect(rand()*w,j,rand()*3,1)
      }
    }
    for(let k=0;k<60;k++)stain(c,w*rand(),h*rand(),rand()*34,rand()*27,'#49403817');
    grain(c,w,h,29)
  });
  knit.wrapS=knit.wrapT=T.RepeatWrapping;
  // Share one cloth material on small screens so the rigid pieces of
  // each leg, shoe and coat can be submitted together.
  if(mobile)cloth.map=knit;
  const jacket=mobile?cloth:new T.MeshPhongMaterial({map:knit,vertexColors:true,side:T.DoubleSide,specular:0x090706,shininess:5});
  const denim=mobile?cloth:new T.MeshPhongMaterial({map:knit,vertexColors:true,side:T.DoubleSide,specular:0x050506,shininess:9});
  const flesh=0x976f5c;
  // A short, broad neck with a gently sloping trapezius and jaw shadow.
  const neckline=cut([[.645,.15,.095,.002,.26],[.683,.146,.102,.008,.50],[.701,.134,.104,.013,.74],[.733,.109,.095,.017,.77],[.778,.093,.090,.023,.63],[.806,.087,.088,.032,.54],[.854,.080,.083,.047,.43],[.912,.077,.079,.052,.30]],36,.003);
  for(let j=0;j<neckline.attributes.position.count;j++){
    const p=neckline.attributes.position,c=neckline.attributes.color,x=p.getX(j),y=p.getY(j);
    const cord=bell((Math.abs(x)-(.035+(y-.718)*.43))/.017);
    const shade=(.65+.32*cord+.017*sin(141*y))*(.87-.19*bell(x/.022));
    c.setXYZ(j,c.getX(j)*shade,c.getY(j)*shade,c.getZ(j)*shade)
  }
  const neck=joint(spine,0,.67,0);
  piece(neck,neckline,flesh,0,-.67,0,0,0,0,details);
  // The print is partially obscured by the diagonal strap on the reference.
  const print=paint(512,768,(c,w,h)=>{
    c.fillStyle='#12151c';c.fillRect(0,0,w,h);
    const dye=c.createLinearGradient(142,0,370,0);
    dye.addColorStop(0,'#424965');dye.addColorStop(.52,'#606881');
    dye.addColorStop(.6,'#885950');dye.addColorStop(1,'#76373d');
    c.save();c.translate(253,200);c.rotate(-.049);c.transform(1,0,-.095,1,0,0);
    c.translate(-253,-200);c.fillStyle=dye;c.font='900 75px sans-serif';c.textAlign='center';
    c.fillText('14',197,220);c.fillText('07',329,219);
    c.strokeStyle=dye;c.lineWidth=14;
    c.beginPath();c.arc(253,189,19,3.88,7.81);c.stroke();
    c.fillRect(253,204,9,17);c.restore();
    for(let k=0;k<1300;k++){c.fillStyle='#080d1639';c.fillRect(123+rand()*268,158+rand()*82,rand()*2,rand()*2)}
    grain(c,w,h,7)
  });
  // Cross sections for the T-shirt, from the bottom hem to the neckline.
  const teeRows=[
    [-.077,.222,.157,.010,.62],[-.061,.229,.161,.013,.77],[-.045,.231,.165,.013,.90],
    [-.006,.228,.159,.013,.97],[.031,.227,.157,.014,1],[.049,.228,.158,.014,.91],
    [.084,.226,.155,.014,1],[.152,.228,.154,.012,1],[.223,.229,.153,.012,1],
    [.289,.23,.154,.011,.96],[.364,.231,.155,.012,1],[.441,.235,.153,.013,.96],
    [.522,.247,.155,.012,1],[.571,.255,.151,.011,.99],[.62,.262,.146,.008,.94],
    [.676,.248,.131,.005,.96],[.715,.194,.118,.006,.85],[.731,.116,.107,.010,.83]
  ];
  function folds(a,y){
    return .0032*sin(13*a+7*y+.53*sin(11*y))+.0023*sin(19*a-10*y)+
      .0038*sin(48*y+5*sin(a))*(bell((y-.044)/.107)+.36*bell((y-.595)/.13))
  }
  {
    const p=[],tex=[],idx=[],color=[],n=mobile?38:68;
    teeRows.forEach(([y,w,d,z,brightness],j)=>{
      for(let k=0;k<=n;k++){
        const a=(k/n-.5)*tau,x=w*sin(a),v=cos(a),wrinkle=folds(a,y);
        const h=y-.057*smooth((v-.31)/.69)*smooth((y-.65)/.077);
        const shade=brightness*(1+wrinkle*14)*(.72+.28*bell(x/.193));
        p.push(x,h,z+(d+wrinkle)*v);
        tex.push(.5+x/.56,(h+.08)/.851);
        color.push(shade,shade,shade);
        const l=j*(n+1)+k;if(j&&k<n)gridFaces(idx,l-n-1,l)
      }
    });
    const mat=new T.MeshPhongMaterial({map:print,vertexColors:true,shininess:7,specular:0x050506});
    mesh(spine,geo(p,tex,idx,null,color),mat)
  }
  // Ring at the round neck, lowered in front.
  {
    const p=[],uv=[],i=[],n=mobile?26:44;
    for(let j=0;j<3;j++)for(let k=0;k<=n;k++){
      const a=(k/n-.5)*tau,v=cos(a),scale=1.09-j*.045;
      p.push(.118*scale*sin(a),.715+j*.012-.057*smooth((v-.31)/.69),.016+.113*scale*v);
      uv.push(k/n,2*j/24);
      if(j&&k<n)gridFaces(i,(j-1)*(n+1)+k,j*(n+1)+k)
    }
    piece(spine,geo(p,uv,i),0x1e2026,0,0,0,0,0,0,denim)
  }
  // y, outer width and depth, open edge left/right, shade and forward offset.
  const shell=[
    [-.059,.252,.181,.208,.208,.54,.014],[-.046,.256,.184,.202,.203,.70,.014],
    [.002,.262,.187,.186,.180,.80,.016],[.019,.261,.189,.181,.176,.76,.015],
    [.035,.261,.188,.175,.174,1.01,.015],[.108,.251,.185,.153,.153,.89,.012],
    [.188,.248,.181,.141,.144,.94,.012],[.283,.249,.182,.132,.144,1,.011],
    [.371,.255,.184,.126,.149,.95,.012],[.459,.266,.185,.128,.161,.98,.010],
    [.534,.278,.180,.128,.150,1,.010],[.598,.289,.174,.119,.103,1,.009],
    [.645,.299,.162,.100,.087,1,.006],[.688,.283,.146,.078,.097,1,.004],
    [.717,.254,.133,.082,.11,1,.003],[.744,.179,.129,.092,.114,.93,0],
    [.765,.141,.127,.105,.113,.76,-.007],[.795,.132,.128,.119,.124,.64,-.012]
  ];
  for(const s of [-1,1]){
    const n=mobile?20:33;
    function point(j,k){
      const [y,w,d,left,right,shade,off]=shell[j],u=k/n;
      const a=mix(Math.asin((s<0?left:right)/w),pi,u);
      const f=folds(a*s,y),rib=(j<3?.0016*cos(a*92):0);
      const puff=.006*cos(a*9+.9*sin(7*y))+.003*sin(a*17-3*y)+rib+f;
      const edge=smooth((.30-u)/.30);
      const x=s*(w+puff)*sin(a);
      const z=off+(d+puff)*cos(a)+(.021+.012*bell((y-.49)/.24))*edge;
      const h=y+.004*cos(7*a+y*4)-.039*edge*smooth((y-.675)/.114);
      return [x,h,z,shade*(.95+puff*14)*(.81+.19*(1-Math.abs(cos(a*3+.62))))*(1-.29*bell((a-1.49)/.47))]
    }
    const p=[],tex=[],idx=[],color=[],edge=[];
    for(let j=0;j<shell.length;j++){
      for(let k=0;k<=n;k++){
        const [x,h,z,v]=point(j,k);if(k===0)edge.push([x,h,z]);
        p.push(x,h,z);tex.push(k/n*1.8,(h+.12)*3);
        color.push(v,v,v);
        const b=j*(n+1)+k;
        if(j&&k<n){if(s>0)gridFaces(idx,b-n-1,b);else gridFaces(idx,b,b-n-1)}
      }
    }
    piece(spine,geo(p,tex,idx,null,color),coat,0,0,0,0,0,0,jacket);
    // Dark inner facing, tape and individual zipper coils on both free edges.
    const zip=(shift,width,depth,tone,mat)=>{
      const p=[],uv=[],i=[];
      for(let j=0;j<edge.length;j++){
        const [x,y,z]=edge[j];
        for(const f of [0,1]){
          p.push(x+s*(shift+f*width),y,z+depth-.33*f*width);
          uv.push(f*.059,(y+.08)*3)
        }
        if(j)gridFaces(i,j*2-2,j*2)
      }
      piece(spine,geo(p,uv,i),tone,0,0,0,0,0,0,mat)
    };
    zip(-.006,.018,.003,0x271915,jacket);
    zip(-.006,.0038,.0047,0x765746,details);
    zip(.005,.0015,.0048,0x956c59,jacket);
    for(let j=1;j<edge.length;j++){
      const [x0,y0,z0]=edge[j-1],[x1,y1,z1]=edge[j];
      const m=Math.max(1,Math.round((y1-y0)/.008));
      for(let k=0;k<m;k++){
        const u=(k+.5)/m;
        box(spine,0x96745f,mix(x0,x1,u)-s*.006,mix(y0,y1,u),mix(z0,z1,u)+.006,.0048,.0033,.002,0,0,0,details)
      }
    }
    if(s<0){
      const [x,y,z]=edge[1];
      box(spine,0x705746,x+.008,y+.013,z+.011,.017,.026,.007,.12,.25,-.3,details);
      box(spine,0x9f8672,x+.011,y-.008,z+.017,.009,.033,.006,.29,.19,.18,details)
    }
  }
  // The wide woven shoulder strap passes over the left (viewer-side)
  // shoulder, crosses the printed T-shirt and disappears at the opposite hip.
  const strapRows=[
    [-.182,.715,-.092,.031],[-.166,.739,-.057,.034],[-.160,.753,-.018,.033],
    [-.156,.757,.042,.033],[-.153,.747,.102,.034],[-.142,.713,.149,.033],
    [-.111,.663,.183,.032],[-.075,.599,.203,.032],[-.039,.543,.193,.031],
    [-.008,.490,.188,.031],[.021,.44,.183,.031],[.055,.384,.181,.032],
    [.082,.315,.185,.034],[.112,.269,.189,.035],[.146,.221,.187,.034],
    [.188,.169,.171,.034],[.22,.119,.136,.03],[.247,.087,.094,.025],
    [.260,.064,.029,.022],[.260,.055,-.065,.018],[.210,.074,-.132,.025],
    [.113,.212,-.183,.032],[.011,.418,-.186,.033],[-.085,.598,-.164,.033],
    [-.148,.7,-.13,.031],[-.182,.715,-.092,.031]
  ];
  {
    const p=[],uv=[],i=[],color=[],n=6;
    for(let j=0;j<strapRows.length;j++){
      const [x,y,z,w]=strapRows[j];
      for(let k=0;k<=n;k++){
        const u=(2*k/n-1);
        const facing=smooth((.732-y)/.17),depth=smooth((Math.abs(z)-.064)/.088);
        p.push(x+u*w*depth,y+u*w*.5*facing,z+u*w*(1-depth)*.63-.003*u*u);
        const light=k===1||k===5?1.32:k===0||k===6?.63:.99;
        color.push(light,light,light);uv.push(k/n*.32,j*.15);
        const b=j*(n+1)+k;if(j&&k<n)gridFaces(i,b,b-n-1)
      }
    }
    piece(spine,geo(p,uv,i,null,color),0x202126,0,0,0,0,0,0,denim)
  }
  // The reference includes a white overlay. Keep it independently switchable
  // without baking it into the garment or portrait.
  const emblem=paint(180,256,(c,w,h)=>{
    c.strokeStyle='white';c.fillStyle='white';c.lineWidth=30;
    c.beginPath();c.arc(90,63,44,0,tau);c.stroke();
    mark(c,'M 25 121 L 9 151 Q 49 177 68 177 L 29 251 L 64 251 L 90 194 L 117 251 L 152 251 L 112 177 Q 135 176 171 151 L 155 121 Q 91 164 25 121','white')
  });
  const logo=mesh(spine,new T.PlaneGeometry(.119,.171),new T.MeshLambertMaterial({map:emblem,alphaTest:.44,emissive:0x666666}));
  logo.position.set(-.019,.317,.198);
  const setLogo=on=>{logo.visible=!!on};
  setLogo(true);
  piece(hip,cut([[-.165,.174,.102,0,.67],[-.134,.208,.132,0,.68],[-.071,.231,.151,0,.78],[.022,.227,.154],[.08,.221,.147]],32,.025),trouser,0,0,0,0,0,0,denim);
  const limbs=[];
  for(const s of [-1,1]){
    const thigh=joint(hip,.106*s,-.007,0),shin=joint(thigh,0,-.458,0),foot=joint(shin,0,-.459,0);
    const arm=joint(spine,.259*s,.647,0),elbow=joint(arm,0,-.345,0),hand=joint(elbow,0,-.304,0);
    hand.scale.set(1.14,1.02,1.08);
    const openDigits=joint(hand),closedDigits=joint(hand);
    closedDigits.visible=false;
    limbs.push({s,thigh,shin,foot,arm,elbow,hand,openDigits,closedDigits});
    piece(thigh,cut([[-.503,.07,.078],[-.478,.085,.087],[-.454,.094,.100],[-.426,.090,.098],[-.395,.095,.108],[-.359,.093,.099],[-.321,.095,.108],[-.27,.098,.113],[-.17,.106,.119],[-.102,.112,.126],[-.069,.118,.13],[.012,.113,.122],[.043,.095,.093]],21,.038),trouser,0,0,0,0,0,0,denim);
    piece(shin,cut([[-.446,.083,.086],[-.427,.088,.095],[-.413,.087,.099],[-.397,.079,.087],[-.38,.081,.086],[-.361,.084,.097],[-.341,.080,.088],[-.306,.078,.083],[-.239,.079,.088],[-.185,.086,.097],[-.128,.091,.104],[-.077,.086,.091],[-.054,.087,.100],[-.021,.088,.094],[.002,.088,.094],[.049,.076,.081]],19,.04),trouser,0,0,0,0,0,0,denim);
    piece(shin,cut([[-.471,.070,.075],[-.432,.070,.083],[-.366,.065,.071]],16,.011),shoe);
    piece(foot,cut([[-.103,.085,.163,.063],[-.078,.083,.163,.063],[-.068,.081,.159,.063],[-.02,.078,.147,.052],[.009,.073,.108,.008],[.072,.068,.076]],21,.014),shoe,0,0,0,0,0,0,denim);
    piece(foot,cut([[-.107,.084,.163,.063],[-.101,.089,.166,.064],[-.08,.088,.169,.064],[-.077,.086,.165,.064]],21,.002),0x101113);
    for(let i=0;i<4;i++)box(foot,0x484643,0,.019*i-.022,.143-.013*i,.088,.005,.011,-.51,0,i%2?.17:-.17);
    // Loose sleeves ruched around the elbows. Rolled cuffs leave half of
    // the forearm and all of the wrist bare, as in the source photograph.
    piece(arm,cut([[-.407,.055,.068],[-.37,.082,.090],[-.348,.089,.093],[-.329,.088,.098],[-.314,.078,.089,0,.72],[-.298,.089,.102],[-.286,.082,.095,0,.73],[-.275,.089,.10],[-.257,.086,.091,0,.89],[-.249,.084,.093],[-.194,.088,.096],[-.113,.098,.108],[-.065,.1,.115],[-.012,.097,.111],[.025,.090,.099],[.05,.077,.087],[.067,.06,.065],[.078,.029,.02],[.079,.001,.002]],23,.034),coat,0,0,0,0,0,0,jacket);
    piece(elbow,cut([[-.149,.060,.062],[-.13,.064,.069],[-.111,.069,.073,0,.71],[-.092,.071,.077],[-.083,.077,.084],[-.071,.071,.076,0,.70],[-.052,.082,.091],[-.037,.076,.085,0,.63],[-.021,.086,.095],[.003,.088,.095],[.019,.082,.087],[.032,.08,.084]],22,.043),coat,0,0,0,0,0,0,jacket);
    piece(elbow,cut([[-.18,.062,.064],[-.177,.067,.066],[-.166,.066,.068],[-.151,.069,.073],[-.124,.075,.078],[-.121,.076,.079]],22,.016),trim,0,0,0,0,0,0,jacket);
    piece(elbow,cut([[-.316,.033,.039,0,.84],[-.302,.035,.043,0,.92],[-.278,.034,.042],[-.249,.041,.044],[-.212,.046,.050],[-.184,.053,.057,0,.73],[-.153,.056,.062,0,.72],[-.101,.058,.063,0,.57]],20,.012),flesh,0,0,0,0,0,0,details);
    // Palms, knuckles and articulated-looking curved fingers are one batch per hand.
    piece(hand,cut([[-.092,.022,.039,.001,.80],[-.077,.029,.046,.002,.97],[-.052,.033,.047,.003],[-.034,.035,.045],[-.013,.034,.039],[.017,.034,.038]],16,.015),flesh,0,0,0,0,0,0,details);
    for(let j=0;j<4;j++){
      const z=.033-j*.021,L=[.090,.098,.093,.077][j],slant=(1.6-j)*.029;
      const digit=cut([[-L,.002,.004],[-L*.934,.008,.009],[-L*.84,.009,.010],[-L*.63,.009,.009,0,.88],[-L*.53,.010,.01],[-L*.45,.010,.011],[-L*.31,.009,.010,0,.86],[.009,.011,.011]],9,.006);
      const dp=digit.attributes.position;
      for(let i=0;i<dp.count;i++)dp.setX(i,dp.getX(i)-s*.021*sat(-dp.getY(i)/L)**2);
      digit.computeVertexNormals();
      piece(openDigits,digit,flesh,0,-.078,z,-slant,0,-s*(.06+j*.023),details);
      ellipse(openDigits,0xa67c69,-.011*s,-.078-L*.815,z,.004,.010,.006,0,0,-s*.36,details)
    }
    // Folded fingers and thumb during the striking combinations.
    for(let k=0;k<4;k++){
      const dz=.033-k*.022;
      ellipse(closedDigits,flesh,-.013*s,-.089+.003*k,dz,.035,.021,.015,0,0,-.31*s,details);
      ellipse(closedDigits,0x966652,-.038*s,-.066+.003*k,dz,.014,.026,.014,0,0,.26*s,details)
    }
    ellipse(closedDigits,flesh,-.037*s,-.043,.026,.017,.041,.018,-.63,0,-s*.44,details);
    ellipse(closedDigits,flesh,-.054*s,-.066,.003,.016,.016,.026,-.46,0,.04,details);
    ellipse(openDigits,flesh,-.017*s,-.039,.045,.020,.042,.018,-.53,0,-s*.32,details);
    ellipse(openDigits,flesh,-.032*s,-.081,.063,.014,.034,.014,-.115,0,-s*.24,details)
  }
  for(const [bone,group] of parts)for(const [mat,b] of group)mesh(bone,geo(b.p,b.uv,b.i,b.n,b.c),mat);
  parts.clear();
  // The usual foot shadow stays at the gameplay anchor. Track the sliding
  // torso separately so it still contacts the ground when it lands.
  const shadowMap=paint(96,128,(c,w,h)=>{
    c.scale(w*.5,h*.5);c.translate(1,1);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'#000');g.addColorStop(.49,'#000c');g.addColorStop(.75,'#0006');g.addColorStop(1,'#0000');
    c.fillStyle=g;c.fillRect(-1,-1,2,2)
  });
  const proneShadow=new T.Mesh(new T.PlaneGeometry(1.36,1),
    new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,fog:false}));
  proneShadow.name='Контактная тень';proneShadow.rotation.x=-pi*.5;
  root.add(proneShadow);
  let phase=.1,walk=0,rush=0,fallenPose=false,poseTime=0;
  const down=new T.Vector3(0,-1,0),toElbow=new T.Vector3(),toWrist=new T.Vector3();
  const upperQ=new T.Quaternion(),lowerQ=new T.Quaternion(),inverseQ=new T.Quaternion();
  function step(t,dt,speed,chasing,attack=0,stun=0){
    hip.rotation.set(0,0,0);proneShadow.visible=false;fallenPose=false;poseTime=t;
    neck.rotation.x=0;neck.scale.y=neck.scale.z=1;
    const shield=smooth(stun)*(1-sat(attack*3));
    const target=sat(speed/.93),v=sat((speed-1.55)/2.3);
    walk=mix(walk,target,1-Math.exp(-11*dt));rush=mix(rush,chasing?1:0,1-Math.exp(-7*dt));
    const stride=mix(1.37,2.11,v),stance=mix(.58,.381,v),a=smooth(attack*1.56),swing=walk*(1-.68*a);
    phase=(phase+Math.max(0,speed)*dt/stride)%1;
    const pulse=phase*tau,breath=.81*sin(t*2.6)+.19*sin(t*4.17),sway=sin(pulse+.45);
    const shock=shield*(.008*sin(t*19)+.012*cos(7*t));
    const jerk=bell((sin(t*1.41-.31)-.14)/.14);
    const tic=jerk*sin(t*25)*(1-shield);
    hip.position.set(.032*sway*swing+.044*shield,.962-.017*walk-.029*v-.029*cos(pulse*2-.34)*walk-.075*a-.179*shield,.003-.08*shield);
    const lean=.126+.131*rush+.018*walk+.012*breath+.105*a+.255*shield+shock;
    spine.rotation.set(lean+.021*walk*cos(pulse*2),-.178*cos(pulse)*swing+.065*sin(t*1.2)*(1-walk)-.21*shield,.034*sway*swing-.026*(1-walk)-.13*shield);
    head.position.set(.009*sin(3*t)+.008*tic,.917+.004*breath-.009*rush+.008*a-.017*shield,.074+.028*rush+.041*a);
    head.rotation.set(-lean+.119+.022*sin(5*t)+.05*rush-.114*a+.057*tic+.42*shield,
      -spine.rotation.y*.82+.137*sin(t*1.61)*(1-rush)*(1-a)+.056*tic-.6*shield+shock,
      -.114-.143*(1-walk)*sin(t*1.45)-.15*tic-.04*walk*sway+.21*a+.16*shield);
    // A near motionless gaze under the brow, interrupted by involuntary saccades.
    const shut=Math.max(shield,Math.pow(Math.max(0,cos(t*1.12+1.74)),170)*(1-rush)*(1-a));
    defaultFace.morphTargetInfluences[0]=sat((.11+.06*breath+.36*rush+.64*a+.075*tic)*(1-shield));
    defaultFace.morphTargetInfluences[1]=shut;
    const fixation=.00062*Math.tanh(8*sin(t*3.12))*(1-.65*rush)+.00049*sin(t*1.65);
    for(const {eye,ex,ey} of eyes){
      eye.position.x=ex+fixation;eye.position.y=ey+.00041*sin(t*1.93);
      eye.scale.y=1-.975*shut
    }
    cornea.opacity=(.75+.13*rush+.12*a)*(1-shut);
    cornea.color.setScalar(1.03+.18*rush+.36*a+.06*breath);
    for(const {s,thigh,shin,foot,arm,elbow,hand} of limbs){
      const digits=limbs[s<0?0:1];
      digits.closedDigits.visible=false;digits.openDigits.visible=true;
      const p=(phase+(s<0?.5:0))%1,ph=p*tau,plant=p<stance;
      const k=plant?p/stance:(p-stance)/(1-stance),leg=swing;
      const reach=stride*stance*.5;
      const z=mix(.058*s,reach*(plant?1-2*k:2*smooth(k)-1),leg)+s*(.123*a+.18*shield);
      const footAngle=(plant?-.136*(1-k)**5+.26*k**5:.34*cos(k*pi)+.21*sin(k*tau))*leg;
      const lift=plant?0:(.124+.124*v)*sin(k*pi)**1.43*leg;
      const dy=hip.position.y-.117-lift-Math.abs(footAngle)*.11;
      const bend=2*Math.acos(sat(Math.hypot(z,dy)/.917));
      thigh.rotation.set(-Math.atan2(z,dy)-bend/2,0,s*.038-hip.position.x);
      shin.rotation.set(bend,0,0);foot.rotation.set(footAngle-bend-thigh.rotation.x,s*.106,0);
      const pump=cos(ph+.22)*swing;
      const extend=smooth(attack*1.69-(s<0?.24:0));
      arm.position.y=.645+.007*breath+.013*rush+.011*walk*cos(ph)+s*.006*(1-walk);
      arm.position.z=.017-.03*pump+.033*rush;
      arm.rotation.order=elbow.rotation.order='YXZ';
      arm.rotation.set(mix(-.09+(.42+.42*rush)*pump-.28*rush+.031*breath,-1.78+s*.095,extend),s*mix(.046+.15*rush,.017,extend),s*mix(.112+.047*rush+.045*sin(ph)*swing+.021*breath,.30,extend));
      elbow.rotation.set(mix(-.213-.34*rush-.235*rush*(-pump)-.028*breath,-.42,extend),-s*.17*extend,-s*mix(.228+.048*rush,.416,extend));
      hand.rotation.set(-.051+.16*sin(ph)*walk-.49*extend,-.59*s+.38*s*rush,s*(-.012+.25*extend+.045*sin(t*4+s)));
      if(shield>0){
        // A flash raises the right forearm across the eyes. The free arm
        // reaches out to steady the body while knees and hips absorb the recoil.
        if(s>0){
          toElbow.set(-.014,.192+shock,.307);
          toWrist.set(-.294,.066+shock,-.028);
        }else{
          toElbow.set(-.236,-.206,.233+shock);
          toWrist.set(.126,.056+shock,.308)
        }
        upperQ.setFromUnitVectors(down,toElbow.normalize());
        lowerQ.setFromUnitVectors(down,toWrist.normalize()).premultiply(inverseQ.copy(upperQ).invert());
        arm.quaternion.slerp(upperQ,shield);
        elbow.quaternion.slerp(lowerQ,shield);
        hand.rotation.x=mix(hand.rotation.x,s>0?-.28:.29,shield);
        hand.rotation.y=mix(hand.rotation.y,s>0?1.31:-.5,shield);
        hand.rotation.z=mix(hand.rotation.z,s>0?.08:-.13,shield)
      }
    }
  }
  // Local -Z is away from the kicker. The root stays under the control of
  // navigation. The pose is sampled by elapsed time and can be paused anywhere.
  function knock(t,space=1,flight=0){
    if(!(t>=0&&t<30)){
      if(fallenPose)step(poseTime,0,0,false);
      return
    }
    fallenPose=true;
    const ramp=(start,len)=>smooth((t-start)/len);
    const hit=ramp(0,.044),blend=hit*(1-ramp(29.76,.24));
    const shock=hit*(1-ramp(.085,.29));
    const brace=ramp(28.67,.63),stand=ramp(29.18,.73);
    // The game moves the anchor along a collision-tested lane. Solve the
    // vertical flight here, from the standing pelvis to the tiled floor.
    const land=.78,air=Math.min(t,land),power=smooth(flight/1.1);
    const arc=.5*9.81*air*(land-air);
    const launch=mix(.962,.190,air/land)+arc*mix(.68,1,power);
    const rebound=(start,duration)=>{
      const elapsed=Math.min(duration,Math.max(0,t-start));
      return 4.905*elapsed*(duration-elapsed)
    };
    const bounce=(rebound(land,.213)+rebound(land+.213,.096))*(.76+.24*power);
    // Slide after impact, leaving room for the shoulders and head.
    // In a narrow aisle, fold the spine into a slouch against the wall.
    const slide=Math.min(.84,Math.max(0,space-1.16));
    const back=Math.asin(sat((space-.177)/.98));
    const supine=smooth((back-.51)/1.05);
    const travel=slide*(1-(1-sat((t-land)/.41))**2);
    const slump=mix(-.24,-pi/2,supine);
    const recline=Math.max(-back,slump);
    const settle=.72*ramp(0,.58)+.28*ramp(.36,.42),flat=settle*(1-brace);
    const roll=bell((t-.355)/.198)-.28*bell((t-.79)/.069);
    const pull=brace*(1-stand);
    const relax=ramp(.58,.55)*(1-ramp(28.74,.73));
    const h=mix(launch,.962,stand)+bounce+.105*pull;
    const retreat=travel*(1-stand);
    hip.position.set(mix(hip.position.x,-.019*roll,blend),mix(hip.position.y,h,blend),mix(hip.position.z,-retreat,blend));
    const length=flat*supine;
    const altitude=sat((h-.19)/1.13);
    proneShadow.visible=blend>0;
    proneShadow.material.opacity=blend*(.35+.47*length)*(1-.745*altitude);
    proneShadow.position.set(hip.position.x,.013,-retreat-.35*length);
    proneShadow.scale.set(1+.36*altitude,1.23+1.03*length+.46*altitude,1);
    const pitch=.116*(1-settle)+recline*flat-.28*shock*supine+.71*pull+.118*stand+.072*bell((t-.892)/.065);
    const turn=.157*shock+.21*roll-.019*flat-.26*pull;
    const tilt=.072*shock+.095*roll+.021*flat+.102*pull;
    function pose(bone,x,y,z){
      const r=bone.rotation;
      r.set(mix(r.x,x,blend),mix(r.y,y,blend),mix(r.z,z,blend));
    }
    pose(spine,pitch,turn,tilt);
    // Retract the neck with the head so the chin stays free when supine.
    neck.rotation.x=-.433*length;
    neck.scale.y=neck.scale.z=1-.115*length;
    head.position.set(mix(head.position.x,0,blend),mix(head.position.y,.917,blend),mix(head.position.z,.074-.083*length+.036*(flat-length),blend));
    pose(head,-.27*shock+.14*roll-.128*supine*flat+.54*(1-supine)*flat+.294*pull,
      .51*shock-.554*flat-.12*pull,.19*shock-.096*flat+.146*pull);
    const shut=hit*(1-ramp(28.58,.27));
    defaultFace.morphTargetInfluences[0]*=1-shut;
    defaultFace.morphTargetInfluences[1]=mix(defaultFace.morphTargetInfluences[1],1,shut);
    cornea.opacity*=1-shut;
    for(const {eye} of eyes)eye.scale.y*=1-.978*shut;
    for(const {s,thigh,shin,foot,arm,elbow,hand} of limbs){
      // The trailing feet swing up as the torso tips back. The two heels
      // land at different times; keep both constrained above the floor.
      const straight=s>0?1:0;
      const slip=ramp(.032-.024*s,.47+.048*s)*(1-ramp(28.89+.07*s,.52));
      const reach=mix(.56,.894,straight);
      const crest=bell((t-.561-.053*s)/.195)*slip;
      const dz=mix(retreat+.051*s,reach,slip)-.46*pull*slide-.09*crest;
      const toe=-slip*(.41+straight*.93);
      const floor=.119+.041*sin(-toe*2.15)+.011*pull;
      const hang=h+mix(-.843,.045+.12*straight,slip)+crest*(.21+.116*power);
      const heel=mix(Math.max(hang,floor),floor,ramp(.678+.053*s,.202));
      const dy=h-heel;
      const flex=2*Math.acos(sat(Math.hypot(dy,dz)/.917));
      const a=-Math.atan2(dz,dy)-flex*.5;
      const flare=s*(.032+.114*slip+.08*pull);
      pose(thigh,a,0,flare);
      pose(shin,flex,0,0);
      pose(foot,toe-a-flex,s*(.095+.19*slip),-flare);
      const delayed=bell((t-.483-.083*s)/.242);
      arm.position.set(.259*s,mix(arm.position.y,.645,blend),mix(arm.position.z,.017,blend));
      const laid=relax*supine;
      const rest=mix(-.155,.208+.01*s,laid);
      pose(arm,rest-(.98+.15*s)*delayed-.27*shock-.19*pull,
        -.086*s*laid,s*(.118+.196*laid+.365*delayed+.11*pull));
      pose(elbow,-.33-.71*shock-(.54-.19*s)*delayed+.209*laid-.32*pull,
        -.075*s,-s*(.194+.061*laid+.17*pull));
      pose(hand,.096*laid-.252*shock,-s*(.41+.41*laid),-.076*s);
    }
  }
  step(0,0,0,false,0);
  head.scale.set(1.055,.95,1);
  setFace(null);
  return {root,head,step,setFace,setLogo,knock,rig:{hip,chest:spine,sides:limbs}}
}
