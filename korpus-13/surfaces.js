// Procedural materials for the old campus. All distances below are in texture space.
function makeSurfaces(THREE) {
  'use strict';
  const small=globalThis.K13Perf?.mobile ?? (typeof matchMedia==='function' && matchMedia('(pointer: coarse)').matches);
  const size=small ? .5 : 1;
  let seed=739716;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const clamp=t=>Math.min(1,Math.max(0,t));
  let w,h,canvas,ctx,im,bytes;
  function begin(width,height=width) {
    w=width*size; h=height*size; canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
    ctx=canvas.getContext('2d',{alpha:false});
    im=ctx.createImageData(w,h); bytes=im.data;
  }
  function bake() {
    ctx.putImageData(im,0,0);
    im=bytes=null;
  }
  function texture() {
    const tex=new THREE.CanvasTexture(canvas);
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.colorSpace=THREE.SRGBColorSpace;
    tex.anisotropy=small?1:4;
    return tex;
  }
  // Periodic value noise. Precompute the horizontal samples as the same grid
  // is reused by every row. Fractional amplitudes retain detail at chip edges.
  function field(nx,ny,octaves=1,gain=.58) {
    const out=new Float32Array(w*h);
    const xi=new Uint16Array(w), xn=new Uint16Array(w), mix=new Float32Array(w);
    for(let octave=0,weight=1;octave<octaves;octave++,nx*=2,ny*=2,weight*=gain) {
      const knots=new Float32Array(nx*ny);
      for(let n=0;n<knots.length;n++) knots[n]=(2*random()-1)*weight;
      for(let x=0;x<w;x++) {
        const u=x*nx/w, a=u|0, f=u-a;
        xi[x]=a; xn[x]=(a+1)%nx; mix[x]=f*f*(3-2*f);
      }
      for(let y=0,i=0;y<h;y++) {
        const v=y*ny/h,b=v|0,f=v-b,ty=f*f*(3-2*f), z=b*nx,z1=(b+1)%ny*nx;
        for(let x=0;x<w;x++,i++) {
          const a=xi[x],c=xn[x],t=mix[x];
          const p=knots[z+a]+(knots[z+c]-knots[z+a])*t;
          const q=knots[z1+a]+(knots[z1+c]-knots[z1+a])*t;
          out[i]+=p+(q-p)*ty;
        }
      }
    }
    return out;
  }
  // Paint a surface detail across all texture boundaries it touches.
  function repeat(x,y,r,fn) {
    for(let dy=(y+r>=h?-h:0);dy<=(y-r<=0?h:0);dy+=h)
      for(let dx=(x+r>=w?-w:0);dx<=(x-r<=0?w:0);dx+=w) {
        ctx.save(); ctx.translate(x+dx,y+dy); fn(); ctx.restore();
      }
  }
  function cracks(count,length,contrast) {
    for(let n=0;n<count;n++) {
      const x=random()*w,y=random()*h,len=size*length*(.3+random()*.7);
      const paths=[];
      function split(x,y,dir,len,weight,depth) {
        const points=[[x,y]];
        let a=dir;
        for(let d=0;d<len;) {
          const step=1+random()*5;
          d+=step;
          a+=(dir-a)*.18+(random()-.5)*1.22;
          x+=Math.cos(a)*step; y+=Math.sin(a)*step;
          points.push([x,y]);
          if(depth>0 && random()<.067) {
            split(x,y,a+(random()<.5?-1:1)*(.65+random()*.42),len*(.08+random()*.33),weight*.56,depth-1);
          }
        }
        paths.push({points,weight});
      }
      split(0,0,random()*6.28,len,.6+random()*1.2,2);
      repeat(x,y,len*1.65,()=>{
        ctx.lineJoin='round';
        for(const {points,weight} of paths) {
          ctx.beginPath();
          for(const p of points)ctx.lineTo(p[0],p[1]);
          ctx.strokeStyle='rgba(35,21,12,'+(.09*contrast)+')'; ctx.lineWidth=weight*3.4; ctx.stroke();
          ctx.translate(.65,.8);
          ctx.strokeStyle='rgba(255,239,208,'+(.32*contrast)+')'; ctx.lineWidth=weight; ctx.stroke();
          ctx.translate(-.65,-.8);
          ctx.strokeStyle='rgba(22,21,20,'+(.62*contrast)+')'; ctx.stroke();
        }
      });
    }
  }
  function scuffs(count,len,opacity,vertical=false) {
    if(small){count=Math.ceil(count*.6);len*=.7}
    for(let i=0;i<count;i++) {
      const x=random()*w,y=random()*h,l=len*(.03+random()**3),
        angle=vertical?1.57+(random()-.5)*.08:random()*Math.PI,
        width=.28+random()*.85,alpha=opacity*random(),light=random()<.43;
      repeat(x,y,l+1,()=>{
        ctx.strokeStyle=(light?'rgba(238,231,198,':'rgba(35,24,17,')+alpha+')';
        ctx.lineWidth=width; ctx.beginPath();
        ctx.moveTo(0,0); ctx.lineTo(Math.cos(angle)*l,Math.sin(angle)*l); ctx.stroke();
      });
    }
  }
  function makeWall() {
    begin(1024,768);
    const patch=field(6,5,5),grain=field(72,54,4,.71),rot=field(17,13,5,.73);
    const leak=field(46,3,4,.72),runs=field(171,4,2,.68);
    const mark=h*(1-1.45/3.6);
    for(let y=0,i=0;y<h;y++) {
      const upper=y/h,lower=1-upper;
      const ao=1-.38/(1+upper*21)-.59/(1+lower*28);
      for(let x=0;x<w;x++,i++) {
        const a=patch[i],b=grain[i],c=rot[i],d=leak[i],e=runs[i];
        const sand=(random()-.5),fine=b*.85+sand*.55;
        const v=(y-mark)/size+b*.55+c*.5+fine*.3;
        const bottom=v>0, rule=v<=0&&v>=-9;
        const gravity=clamp(.9-1.85*upper+a*.4+d*.34+e*.125+c*.15+fine*.11);
        const damp=clamp((a*.54+c*.23+d*.28+b*.07+gravity*.46+e*.1-.68)*1.9);
        const stain=clamp((d*.41+e*.27+a*.14+c*.1+fine*.14+gravity*.44-.65)*2)*(.38+gravity*.5);
        const flake=c*.59+b*.5+a*.42+e*.05+sand*.35+.76/(1+lower*17)+.45/(1+upper*23)
          +.23/(1+Math.abs(v)*.21)+(bottom ? .06 : -.14);
        const chip=clamp((flake-1.02)*10), rim=clamp((flake-.86)*9)-chip;
        const rubble=clamp((flake-1.33)*7);
        const mod=a*9+b*6+c*4+d*3+sand*21+e*3+fine*6-(sand>.44?random()*15:0);
        let red=bottom?74:rule?50:214,green=bottom?124:rule?67:205,blue=bottom?114:rule?59:179;
        red+=(186-red)*chip-58*rubble;
        green+=(177-green)*chip-68*rubble;
        blue+=(151-blue)*chip-61*rubble;
        const grime=1-damp*.28-stain*.32-gravity*.12;
        const edge=rim*(b>0?-35:14);
        const exposure=ao*grime;
        const k=i*4;
        bytes[k]=(red+mod+edge+9*stain)*exposure;
        bytes[k+1]=(green+mod+edge-10*damp-11*stain)*exposure;
        bytes[k+2]=(blue+mod+edge-18*damp-19*stain)*exposure;
        bytes[k+3]=255;
      }
    }
    bake();
    cracks(12,210,.84); scuffs(410,48,.29);
    // Fasteners left in the painted plaster.
    for(let n=0;n<11;n++) {
      const x=10+random()*(w-20),y=90+random()*(h-180),r=.9+random()*1.5;
      const line=ctx.createLinearGradient(x,y,x,y+39);
      line.addColorStop(0,'#5c2b13a6'); line.addColorStop(1,'#65290300');
      ctx.fillStyle=line; ctx.fillRect(x-r*.66,y,r*1.12,39);
      ctx.fillStyle='#fff3c970';ctx.beginPath();ctx.arc(x,y+1.1,r+.8,0,7);ctx.fill();
      ctx.fillStyle='#282119de';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
    }
    return texture();
  }
  function makeFloor() {
    begin(1024);
    const broad=field(6,7,5), rough=field(53,61,4,.67),splatter=field(21,23,4,.62);
    const tileValues=Array.from({length:100},()=>random()*23-11);
    for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++) {
      const a=broad[i], b=rough[i], c=splatter[i],sand=random()-.5;
      const xx=x*10/w,yy=y*10/h, ix=xx|0, iy=yy|0;
      const u=(xx-ix-.5)*102.4,v=(yy-iy-.5)*102.4;
      const du=51.2-Math.abs(u),dv=51.2-Math.abs(v), diamond=du+dv<18;
      const dist=diamond?18-du-dv:Math.min(du,dv,(du+dv-18)*.707);
      const tone=tileValues[iy*10+ix];
      const k=i*4, speck=b*.57+c*.39+sand*.52;
      const edge=dist+speck*.72-Math.max(0,speck-1)*5;
      const mortar=clamp((2-edge)*1.9);
      const bevel=(u+v<0?1:-1)*clamp((3.2-edge)*1.8)*(1-mortar);
      const dark=clamp((a*.66-c*.31+b*.14-.48)*1.9);
      const holes=clamp((speck-1.02)*9);
      const noise=b*8+c*6+a*12+sand*24+tone+bevel*19
          -(sand<-.45?random()*21:0)-holes*57-22/(1+dist*.32);
      const m=1-.38*dark;
      const r=diamond?69:181, g=diamond?71:174,bl=diamond?65:155;
      bytes[k]=(r+noise+(77-r)*mortar)*m;
      bytes[k+1]=(g+noise+(75-g)*mortar-dark*5)*m;
      bytes[k+2]=(bl+noise+(65-bl)*mortar-dark*11)*m;
      bytes[k+3]=255;
    }
    bake(); cracks(11,184,.85); scuffs(980,85,.3);
    return texture();
  }
  function makeCeiling() {
    begin(512);
    const wet=field(4,5,6,.58),flakes=field(41,40,4,.68),mold=field(10,13,4,.73);
    for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++) {
      const a=wet[i],b=flakes[i],c=mold[i],s=random()-.5;
      const ux=x/size%128,uy=y/size%256;
      const d=Math.min(ux,128-ux,uy,256-uy)+b*.86+s*.75;
      const joint=d<1.3?66:d<2.2?22:d<3?-8:0;
      const water=a*.8+c*.31+b*.13+s*.07;
      const stain=clamp((water-.39)*7);
      const ring=clamp(1-Math.abs(water-.48)*12);
      const moldy=clamp((water+b*.28+s*.54-.86)*5);
      const v=188+a*8+b*8+c*5+s*28-joint-24*stain-26*ring-62*moldy;
      const k=i*4;
      bytes[k]=v; bytes[k+1]=v-5-14*stain; bytes[k+2]=v-17-24*stain; bytes[k+3]=255;
    }
    bake(); cracks(8,130,.79);
    return texture();
  }
  function makeWood() {
    begin(512);
    const grain=field(120,3,3,.55),curve=field(5,4,5,.46),iron=field(15,5,4,.66);
    for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++) {
      const a=curve[i],s=random()-.5;
      const t=(x+13*a+2*iron[i]+w)%w, j=y*w+(t|0);
      const b=grain[j],c=iron[j];
      const ring=Math.sin(t*2*Math.PI*49/w+c*2);
      const v=a*13+b*20+c*12+s*22+ring*6-Math.pow(Math.max(0,ring),6)*13;
      const k=i*4;
      bytes[k]=113+v; bytes[k+1]=76+v*.82; bytes[k+2]=53+v*.65; bytes[k+3]=255;
    }
    bake(); scuffs(280,77,.23,true); scuffs(62,39,.27);
    return texture();
  }
  function makeMetal() {
    begin(512);
    const broad=field(6,5,5),pits=field(37,42,4,.72),streaks=field(68,5,3,.56);
    for(let i=0;i<w*h;i++) {
      const a=broad[i],b=pits[i],c=streaks[i],s=random()-.5;
      const stain=a*.82+b*.51+c*.23+s*.52;
      const rust=clamp((stain-.74)*3);
      const pit=clamp((stain-.98)*9);
      const rim=clamp((stain-.96)*11)-pit;
      const v=a*8+b*8+c*9+s*(22+rust*47)+rim*88;
      const k=i*4;
      bytes[k]=111+v+25*rust-29*pit;
      bytes[k+1]=128+v-41*rust-32*pit;
      bytes[k+2]=120+v-66*rust-21*pit;
      bytes[k+3]=255;
    }
    bake(); scuffs(450,51,.42); scuffs(58,128,.21,true);
    return texture();
  }
  function makeBrick() {
    begin(512);
    const broad=field(7,8,5),chips=field(39,38,4,.69);
    const colors=Array.from({length:12*36},()=>random()*49-23);
    for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++) {
      const a=broad[i],b=chips[i],s=random()-.5;
      const yy=y/h*36,iy=yy|0,xx=(x/w*12+(iy%2)*.5)%12,ix=xx|0;
      const dx=xx-ix-.5,dy=yy-iy-.5;
      const d=Math.min((.5-Math.abs(dx))*w/12,(.5-Math.abs(dy))*h/36)+b*.82+s*.8;
      const mortar=clamp(1.55-d),edge=d<2.6?(dy+dx>0?-24:16):0;
      const v=colors[iy*12+ix]*(1-mortar)+a*14+b*10+s*38+edge*(1-mortar);
      const k=i*4;
      bytes[k]=158+v-25*mortar;
      bytes[k+1]=91+v+31*mortar;
      bytes[k+2]=64+v+42*mortar;
      bytes[k+3]=255;
    }
    bake(); cracks(6,98,.66);
    return texture();
  }
  return {wall:makeWall(),floor:makeFloor(),ceiling:makeCeiling(),wood:makeWood(),metal:makeMetal(),brick:makeBrick()};
}
