// Two optical passes. Preserve the original colour space of the lit world and the
// character materials, and isolate the close camera model from world clipping.
function makeOptics(T,r,scene,cam){
 const {sin,cos,min,max,abs,PI}=Math;
 const perf=window.K13Perf;
 const overlay=new T.Scene(),view=new T.PerspectiveCamera(48,1,.018,2),rig=new T.Group();
 overlay.add(rig);
 const fill=new T.HemisphereLight(0xd8edff,0x494441,1.08),rim=new T.DirectionalLight(0xbfe5ff,1.45),key=new T.DirectionalLight(0xffc199,1.82);
 rim.position.set(-3,2,-1.5);key.position.set(2,4,1);overlay.add(fill,rim,key);
 const rough=new T.MeshPhongMaterial({color:0x292827,specular:0x464648,shininess:38}),silver=new T.MeshPhongMaterial({color:0x969991,specular:0xa0b7c0,shininess:22});
 const rubber=new T.MeshPhongMaterial({color:0x131514,specular:0x202121,shininess:16}),brass=new T.MeshPhongMaterial({color:0x846448,specular:0x73604a,shininess:31});
 const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,perf.mobile?14:36);
 function part(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.set(rx,ry,rz);rig.add(mesh);return mesh
 }
 const box=(...a)=>part(cube,...a),wheel=(...a)=>part(cylinder,...a);
 function badge(w,h,plot){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;plot(cv.getContext('2d'),w,h);
  const m=new T.CanvasTexture(cv);m.colorSpace=T.SRGBColorSpace;m.anisotropy=perf.mobile?1:4;return m
 }
 const grain=badge(512,256,(c,w,h)=>{
   c.fillStyle='#131415';c.fillRect(0,0,w,h);
   for(let i=0;i<22000;i++){
    const x=Math.random()*w,y=Math.random()*h;
    c.fillStyle=i%2?'#3a3834':'#050506';c.fillRect(x,y,1+Math.random()*5,1+Math.random()*3);
   }
 });
 const leather=new T.MeshPhongMaterial({map:grain,bumpMap:perf.mobile?null:grain,bumpScale:.0007,shininess:9,specular:0x211e1b});
 const dial=badge(384,384,c=>{
  c.fillStyle='#242521';c.fillRect(0,0,384,384);c.translate(192,192);
  c.strokeStyle='#8c886f';c.lineWidth=3;c.beginPath();c.arc(0,0,182,0,2*PI);c.stroke();
  c.font='bold 28px Arial';c.textAlign='center';
  for(let s of ['B','30','60','125','250','500','1000','X']){
   c.rotate(PI/4);c.fillStyle=s==='X'?'#f55538':'#e2dcc5';c.fillText(s,0,-127);c.fillRect(-2,-176,4,25)
  }
  c.fillStyle='#101312';c.beginPath();c.arc(0,0,65,0,2*PI);c.fill();
 });
 const plate=badge(640,142,(c,w,h)=>{
  c.fillStyle='#272a2b';c.fillRect(0,0,w,h);c.strokeStyle='#b9baa1';c.strokeRect(10,10,w-20,h-20);
  c.fillStyle='#ebe1c6';c.font='61px Oswald,sans-serif';c.fillText('ИМПУЛЬС',33,89);c.fillStyle='#e8b174';c.font='italic bold 48px monospace';c.fillText('СФ-13',443,86);
  for(let i=0;i<5500;i++){c.fillStyle=i%2?'#2a292750':'#ebdda42b';c.fillRect(Math.random()*w,Math.random()*h,Math.random()*7,1.7)}
 });
 const lens=badge(280,190,(c,w,h)=>{
   let g=c.createLinearGradient(0,0,w*.48,h);g.addColorStop(0,'#01070a');g.addColorStop(.42,'#316077');g.addColorStop(.52,'#314451');g.addColorStop(1,'#090a0d');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   c.strokeStyle='#daefee66';c.lineWidth=7;c.beginPath();c.moveTo(0,91);c.lineTo(w,57);c.stroke()
 });
 box(leather,0,0,0,.143,.063,.048);
 box(rough,0,.034,0,.145,.016,.05);box(silver,0,.041,0,.145,.0016,.05);
 box(silver,0,.026,0,.144,.001,.051);box(rough,0,-.034,0,.143,.009,.05);
 for(let x of [-.069,.069])wheel(rubber,x,0,0,.007,.075,.023);
 wheel(rough,0,.005,-.049,.031,.065,.031,PI/2);
 for(let i=0;i<5;i++)wheel(i===4?brass:rubber,0,.005,-.038-i*.009,.034,.007,.034,PI/2);
 for(const x of [-.05,.044]){
  wheel(rubber,x,.044,0,.015,.006,.015);
  wheel(silver,x,.048,0,.014,.006,.014);
  wheel(new T.MeshPhongMaterial({map:dial}),x,.051,0,.0138,.001,.0138);
 }
 wheel(rough,.063,.046,.006,.006,.008,.006);wheel(brass,.063,.05,.006,.005,.004,.005);
 box(rubber,-.006,.054,0,.049,.026,.038);
 box(rough,-.006,.066,-.004,.060,.027,.042);
 box(silver,-.006,.0805,-.004,.06,.002,.042);
 box(leather,-.006,.066,.0178,.059,.026,.002);
 box(new T.MeshPhongMaterial({map:plate}),-.006,.066,.019,.055,.014,.001);
 box(rubber,-.014,.033,.028,.032,.022,.014);
 box(rough,-.014,.033,.036,.027,.017,.003);
 box(new T.MeshBasicMaterial({map:lens}),-.014,.033,.038,.021,.012,.003);
 box(rough,.036,.006,.024,.036,.019,.004);
 perf.batch(T,rig);
 const lamps=[];
 for(let j=0;j<5;j++){
  const m=new T.MeshBasicMaterial({color:0xacf4d0});lamps.push(m);
  box(m,.024+j*.006,.007,.0265,.003,.007,.001)
 }
 const cap=box(rough,-.04,.008,.024,.024,.027,.003);
 const sticker=badge(256,256,c=>{c.fillStyle='#cabc96';c.fillRect(0,0,256,256);c.fillStyle='#604936';c.fillRect(0,21,256,55);c.fillStyle='#e3dcb0';c.font='36px Arial';c.fillText('ФОТО',24,63);c.fillStyle='#352a20';c.font='bold 110px Arial';c.fillText('36',36,196)});
 box(new T.MeshLambertMaterial({map:sticker}),-.04,.008,.026,.022,.024,.001);
 const aim=new T.Vector2(),origin=new T.Vector2(),size=new T.Vector2(),lensScene=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
 let rgb=null;
 const small=new T.WebGLRenderTarget(32,32,{depthBuffer:false,stencilBuffer:false});
 const V='varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const uniforms={rgb:{value:null},texel:{value:new T.Vector2()},halo:{value:small.texture},stress:{value:0}};
 function pass(fragmentShader){return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:V,fragmentShader})}
 const lights=pass(`varying vec2 uv0;uniform sampler2D rgb;uniform vec2 texel;
 vec3 tap(vec2 p){vec3 x=texture2D(rgb,p).rgb;return x*smoothstep(.44,.91,max(max(x.r,x.g),x.b));}
 void main(){
 vec2 d=texel*2.2;
 vec3 br=tap(uv0)*.24+.19*(tap(uv0+d)+tap(uv0-d)+tap(uv0+vec2(d.x,-d.y))+tap(uv0+vec2(-d.x,d.y)));
 gl_FragColor=vec4(br,1.);}`);
 const final=pass(`varying vec2 uv0;uniform sampler2D rgb,halo;uniform vec2 texel;uniform float stress;
 void main(){
 vec2 uv=uv0;vec2 q=(uv-.5)*2.;float r2=dot(q,q);
 vec3 col=texture2D(rgb,uv).rgb;
 vec2 ch=(.24+stress*1.6)*r2*q*texel;
 col.r=texture2D(rgb,uv+ch).r;col.b=texture2D(rgb,uv-ch).b;
 vec2 d=texel*5.0;
 vec3 blur=texture2D(halo,uv).rgb*.15;
 for(int i=0;i<8;i++){
 float a=float(i)*2.39996;
 vec2 off=vec2(cos(a),sin(a))*d*(.63+float(i)*.51);
 blur+=texture2D(halo,uv+off).rgb*.105;
 }
 col+=blur*(vec3(.52,.61,.65)-col*.49);
 vec3 luma=vec3(dot(col,vec3(.26,.62,.12)));
 col=mix(col,luma,.035+stress*.115);
 col+=vec3(-.009,.001,.007)*(1.-smoothstep(.05,.5,luma.r));
 col+=col*(1.-col)*(col-.35)*.18;
 gl_FragColor=vec4(max(col,0.),1.);}`);
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),lights);quad.frustumCulled=false;lensScene.add(quad);
 function resize(){
   view.aspect=cam.aspect;view.updateProjectionMatrix();
   if(perf.mobile)return;
   r.getDrawingBufferSize(size);
   if(size.x<2||size.y<2)return;
   if(rgb)rgb.dispose();
   rgb=new T.FramebufferTexture(size.x,size.y);rgb.minFilter=rgb.magFilter=T.LinearFilter;
   uniforms.rgb.value=rgb;uniforms.texel.value.set(1/size.x,1/size.y);
   small.setSize(Math.ceil(size.x/5),Math.ceil(size.y/5));

 }
 resize();
 function draw(f){
   r.setRenderTarget(null);r.render(scene,cam);
   if(f.showCamera){
    const sway=f.sway?min(1,f.speed*.37):0;
    const kick=Math.pow(f.burst/.43,2),smallScreen=cam.aspect<1;
    const s=smallScreen?.65:f.touch?.77:1;
    rig.scale.setScalar(s);
    const yy=-.153+(1-s)*.01-(f.running?.021:0);
    const xx=.143*view.aspect*(f.touch?.32:.55);
    rig.position.set(xx+.005*sin(f.walk)*sway-.024*kick,yy+.004*sin(f.walk*2)*sway+.015*kick,-.325);
    rig.rotation.set(.22+.035*sway*sin(f.walk*2)+.22*kick,-.21,-.073+sin(f.walk)*sway*.046);
    key.intensity=.87+f.flash*8+(f.torch?.3:0);
    rim.intensity=1.8-f.blackout;
    for(let i=0;i<5;i++)lamps[i].color.setHex(f.charges>i?(f.delay>0?0xff6825:0x9affcf):0x33332b);
    r.autoClear=false;r.clearDepth();r.render(overlay,view);r.autoClear=true
   }
   if(f.high&&rgb){
     r.copyFramebufferToTexture(origin,rgb);
     quad.material=lights;r.setRenderTarget(small);r.render(lensScene,screen);
     uniforms.stress.value=Math.max(f.panic,f.attack>0?1:0);
     quad.material=final;r.setRenderTarget(null);r.render(lensScene,screen);
   }
 }
 return {draw,resize}
}
