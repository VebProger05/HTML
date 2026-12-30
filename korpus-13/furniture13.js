/* Fixtures of the second wing. The host owns the room, lighting, shared
   surface maps and GPU disposal. One animated transform can drive many
   instances, e.g. a moving shelf and every book on it. */
(function(){
'use strict';
window.furnish13=function(T,scene,level,spots,tex={}){
 const {sin,cos,PI}=Math,q=PI*.5;
 if(!spots?.length)return ()=>{};
 const mobile=window.K13Perf?.mobile??matchMedia('(pointer:coarse)').matches;
 const group=new T.Group();group.name='Корпус 13 · обстановка';scene.add(group);
 const batches=new Map(),moving=[],maps=new Map(),materials=new Map(),geometry=new Map();
 const base=new T.Object3D(),origin=new T.Object3D(),local=new T.Object3D(),world=new T.Matrix4(),ink=new T.Color();
 let pivot=null,seed=217+level,spot=0;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function pivotAt(x,y,z,fn){
    const j=new T.Object3D();j.position.set(x,y,z);j.updateMatrix();
    pivot={joint:j,parent:origin.matrix.clone(),fn,x,y,z,mat:new T.Matrix4()};moving.push(pivot)
 }
 function done(){pivot=null}
 function mat(name){
    if(materials.has(name))return materials.get(name);
    let m;
    if(name==='lamp')m=new T.MeshBasicMaterial();
    else if(name==='glass')m=new T.MeshPhongMaterial({transparent:true,opacity:.32,depthWrite:false,shininess:85,specular:0x9bd2cd});
    else if(name==='water')m=new T.ShaderMaterial({
      uniforms:{age:{value:0}},vertexShader:`
       uniform float age;varying vec2 v;varying vec3 w;
       void main(){
         v=uv;vec3 p=position;
         vec4 a=instanceMatrix*vec4(p,1.);
         a.y+=.018*sin(a.z*13.+age)*cos(a.x*9.-age*.6);
         w=a.xyz;
         gl_Position=projectionMatrix*modelViewMatrix*a;
       }`,
       fragmentShader:`
       varying vec2 v;varying vec3 w;uniform float age;
       void main(){
         vec2 p=w.xz;
         float r=.55*sin(p.x*7.+sin(p.y*6.+age*.72)+age*.35)
                 +.45*cos(p.y*12.+sin(p.x*5.-age*.45)+age*.88);
         float c=smoothstep(.67,.995,r);
         float lan=1.-smoothstep(.02,.047,abs(v.x-.5+r*.021));
         vec3 col=mix(vec3(.006,.035,.045),vec3(.014,.089,.092),r*.5+.5);
         col*=1.-.55*lan;
         col+=vec3(.078,.186,.181)*c*c;
         float e=clamp(min(min(v.x,v.y),min(1.-v.x,1.-v.y))*4.,0.,1.);
         gl_FragColor=vec4(col*(.5+.5*e),1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }`
    });
    else if(maps.has(name))m=new T.MeshBasicMaterial({map:maps.get(name)});
    else m=new T.MeshPhongMaterial({map:tex[name]||null,shininess:name==='metal'?28:9,specular:name==='metal'?0x485355:0x141619});
    materials.set(name,m);return m
 }
 function geo(kind){
   if(!geometry.has(kind)){
     geometry.set(kind,kind==='box'?new T.BoxGeometry():kind==='orb'?new T.SphereGeometry(.5,mobile?8:12,mobile?6:8):
       kind==='stud'?new T.SphereGeometry(.5,6,4):
       kind==='ring'?new T.TorusGeometry(.44,.06,mobile?4:6,mobile?14:24):
       kind==='sheet'?new T.PlaneGeometry(1,1,mobile?7:16,mobile?7:16):kind==='sign'?new T.PlaneGeometry():
       kind==='cone'?new T.CylinderGeometry(.13,.5,1,mobile?8:12):new T.CylinderGeometry(.5,.5,1,mobile?9:14))
   }
   return geometry.get(kind)
 }
 function put(kind,color,x,y,z,w,h,d,m='plain',rx=0,ry=0,rz=0){
   if(mobile&&kind==='orb'&&Math.max(w,h,d)<.18)kind='stud';
   const key=kind+'_'+m;
   if(!batches.has(key))batches.set(key,{kind,m,list:[]});
   local.position.set(x,y,z);local.scale.set(w,h,d);local.rotation.set(rx,ry,rz,'YXZ');local.updateMatrix();
   const matrix=pivot?local.matrix.clone():new T.Matrix4().multiplyMatrices(origin.matrix,local.matrix);
   batches.get(key).list.push({matrix,color,pivot,spot})
 }
 function b(...a){put('box',...a)}
 function c(color,x,y,z,r,h,m='plain',rx=0,rz=0){put('pipe',color,x,y,z,r,h,r,m,rx,0,rz)}
 function ball(...a){put('orb',...a)}
 function ring(color,x,y,z,d,rx=0,ry=0){put('ring',color,x,y,z,d,d,d,'plain',rx,ry)}
 function sign(text,x,y,z,w,h,ry=0,bg='#193c40',fg='#deefe3'){
    const name='s.'+text;
    if(!maps.has(name)){
      const a=document.createElement('canvas'),g=a.getContext('2d');a.width=448;a.height=112;
      g.fillStyle=bg;g.fillRect(0,0,448,112);g.strokeStyle=fg;g.lineWidth=3;g.strokeRect(6,6,436,100);
      g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='600 64px Oswald,Arial,sans-serif';g.fillText(text,224,53,418);
      for(let i=0;i<960;i++){g.fillStyle=i%3?'#13181544':'#e4d59e22';g.fillRect(rng()*448,rng()*112,2,2)}
      const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;maps.set(name,map)
    }
    put('sign',0xffffff,x,y,z,w,h,1,name,0,ry)
 }
 const charcoal=0x1e292b,wire=0x101618,rail=0x849292,ash=0xaea489,wood=0xb3855b,teak=0x825c40,copper=0xba7842,alarm=0xbe3e31,linen=0xd6d2be,green=0x436d5b,ice=0x93d4e4,amber=0xfeb647;
 function basePlate(w,d){b(0x242c2c,0,.033,0,w,.066,d)}
 function books(x,y,z,w,n,side=1){
    const step=w/n;
    for(let i=0;i<n;i++){
      const ink=[0x30443d,0x793b2d,0x766536,0x676044,0x365364,0x25292e,0x824733][Math.floor(rng()*7)];
      const size=.225+.15*rng(),bx=x+(i-(n-1)*.5)*step;
      b(ink,bx,y+size*.5,z,step*.94,size,.275);
      b(ash,bx,y+size*.72,z+side*.139,step*.75,.013,.008);
      if(i%4===0)b(0xaba18a,bx,y+.055,z+side*.139,step*.75,.009,.008)
    }
 }
 function objects(i){
   if(level===0){
     if(!i||i%4===0){
       // The compressor pilot and cooling fan cycle at different rates.
       basePlate(1.69,1.18);b(0x98a39d,0,1.17,0,1.65,2.25,1.12,'metal');
       b(0x11292c,0,1.26,.572,1.53,1.69,.048);
       for(let j=0;j<4;j++){
          let y=.425+j*.413;
          b(0x7d958e,0,y,.74,1.58,.045,.36,'metal');
          for(let k=0;k<6;k++){
            const x=(k-2.5)*.242;
            if((k+j)%5===2)continue;
            if(j===0||j===2){
              c(j?0x566a42:0x795b35,x,y+.151,.747,.147,.258);c(ash,x,y+.302,.747,.065,.044);
              c(j?0x966847:0xb1a684,x,y+.172,.747,.15,.09)
            }else{
              b(k%3?0xb7bca9:0x728a76,x,y+.14,.757,.156,.23,.17);b(0x446876,x,y+.152,.849,.159,.074,.016)
            }
          }
       }
       for(const s of [-1,1]){
          b(0x687a79,s*.789,1.19,.779,.071,1.81,.393,'metal');b(0x426e76,s*.381,1.21,.988,.731,1.64,.025,'glass');
          b(0x212f31,s*.034,1.21,1,.053,1.72,.05);b(rail,s*.105,1.21,1.05,.033,.46,.069)
       }
       b(0xabcccb,0,2.056,.803,1.56,.027,.29,'lamp');
       b(charcoal,0,2.19,.778,1.61,.27,.39);sign('СТОЛОВАЯ',-.12,2.193,.979,1.12,.205);
       b(charcoal,0,.225,.77,1.58,.33,.417);
       for(let j=0;j<6;j++)b(wire,-.19,.122+j*.042,.985,1.083,.022,.021);
       b(0x1e3937,.55,.24,.99,.245,.26,.068);sign('−6°',.54,.244,1.033,.217,.132,0,'#172a21','#83ffc4');
       pivotAt(.622,2.187,.99,(a,t)=>a.scale.setScalar(.68+.24*sin(t*2.7)));
       ball(0x64ffbb,0,0,0,.095,.095,.06,'lamp');done();
       for(let j=0;j<10;j++)b(charcoal,-.53+j*.118,1.15,-.591,.045,1.66,.08);
       
       c(wire,0,.774,-.677,.607,.11,'plain',q);
       pivotAt(0,.774,-.75,(a,t)=>a.rotation.z=t*4.31);
       for(let angle of [0,q])b(rail,0,0,0,.495,.061,.031,'plain',0,0,angle);
       done();ring(charcoal,0,.774,-.754,.61);
       sign('ХОЛОД',0,2.124,-.569,1.16,.22,PI);
     }else{
       b(wood,0,.86,0,2.13,.098,1.02,'wood');
       for(let s of [-1,1]){
          b(teak,0,.46,s*.876,2.06,.08,.36,'wood');
          for(let x of [-.85,.85]){
            b(charcoal,x,.417,s*.37,.067,.83,.067);
            b(charcoal,x,.245,s*.876,.071,.45,.078);
            b(charcoal,x,.18,s*.656,.068,.066,.739)
          }
       }
       for(let j=-1;j<2;j++){
         const x=.627*j,z=.14*(j%2);
         b(0x768078,x,.932,z,.51,.035,.68);
         c(linen,x,.974,z,.313,.047);c(0x776749,x,1.002,z,.216,.018);
         c(0xb1c4bc,x+.159,1.038,z-.195,.094,.156);
         b(rail,x-.19,.963,z,.018,.02,.28)
       }
       if(i%2)c(0x658583,.82,1.123,.281,.206,.413,'metal')
     }
   }else if(level===1){
     basePlate(2.396,2.396);
     b(0x395458,0,.171,0,2.34,.27,2.34);
     for(const s of [-1,1]){
       b(0xc8ccb4,s*1.126,.336,0,.156,.198,2.4);b(0xc8ccb4,0,.339,s*1.126,2.22,.19,.156);
       for(let k=0;k<12;k++){
         const col=k%2?0x234663:0xcccfbb;
         b(col,s*1.125,.451,(k-5.5)*.197,.166,.043,.19);
         b(col,(k-5.5)*.178,.451,s*1.125,.174,.043,.16)
       }
     }
     put('sheet',0xffffff,0,.333,0,2.14,2.14,1,'water',-q);
     for(let k=0;k<14;k++)ball(k%4<2?0xf5c762:0x8c3627,-.352,.374,(k-6.5)*.147,.086,.095,.142);
     for(let x of [.29,.865]){
       c(rail,x,.625,.87,.054,1.17);c(rail,x,.78,1.132,.054,.83);
       ring(rail,x,1.163,1.005,.308,0,q)
     }
     for(let j=0;j<4;j++)c(rail,.583,.346+j*.174,.87,.048,.59,'plain',0,q);
     if(!i){
       b(0x647470,-.787,1.061,-.89,.104,1.32,.132);
       b(linen,-.787,1.58,-.85,.75,.32,.11);
       sign('1,8 М',-.787,1.58,-.788,.714,.29,0,'#e1e4d5','#123049')
     }
   }else if(level===2){
     const rust=i%2?0xa35f38:0x427473;
     basePlate(2.08,1.85);
     c(charcoal,0,.257,0,1.5,.4,'metal');c(rust,0,1.438,0,1.456,2.32,'metal');
     ball(rust,0,2.56,0,1.45,.64,1.45);
     for(let y of [.398,1.067,2.412]){c(rail,0,y,0,1.505,.093,'metal');for(let k=0;k<12;k++)ball(charcoal,.753*sin(k*q/3),y,.753*cos(k*q/3),.065,.077,.065)}
     for(let s of [-1,1]){
       c(copper,s*.906,1.33,-.176,.192,2.63,'metal');
       c(rail,s*.906,1.5,-.177,.266,.137);c(copper,s*.475,2.62,-.174,.194,.894,'metal',0,q);
       ball(copper,s*.902,2.62,-.172,.219,.219,.219);
       c(copper,s*.9,1.28,.116,.097,.527,'metal',q);ring(alarm,s*.9,1.28,.407,.379);
       for(let j=0;j<3;j++)b(alarm,s*.9,1.28,.405,.33,.034,.034,'plain',0,0,j*PI/3)
     }
     c(charcoal,0,1.676,.734,.487,.148,'plain',q);
     c(linen,0,1.676,.817,.411,.022,'plain',q);
     for(let j=-4;j<=4;j++){const a=j*.49;b(charcoal,.172*sin(a),1.676+.172*cos(a),.833,.013,.042,.013,'plain',0,0,-a)}
     pivotAt(0,1.676,.847,(a,t)=>a.rotation.z=-.42+.4*sin(t*1.87+i)+.09*sin(t*8));
     b(alarm,0,.064,0,.024,.219,.015);done();
     b(wire,0,.787,.738,.613,.322,.09);
     for(let j=0;j<4;j++)b(0xe89544,0,.682+j*.07,.793,.518,.018,.009,'lamp');
     c(charcoal,0,2.989,0,.284,.39);c(rail,0,3.124,0,.348,.12);
     if(!i)sign('ПАР 03',0,2.175,.747,.77,.24,0,'#743926')
   }else if(level===3){
     if(!i||i%3===0){
       b(teak,0,.222,0,2.383,.438,2.18,'wood');
       b(wood,0,.46,0,2.402,.074,2.214,'wood');
       b(0x30212a,0,1.754,-.959,2.302,2.492,.162);
       b(0x3f2024,0,2.893,.08,2.4,.336,2.11);
       for(let s of [-1,1]){
         for(let j=0;j<5;j++){
            const col=j%2?0x651e26:0x8a2e32;
            c(col,s*(.694+j*.103),1.639,.635,.174,2.295);
            c(col,s*1.079,1.67,.192-j*.192,.184,2.335)
         }
         b(copper,s*.885,1.495,.737,.491,.096,.04);
         c(0x302c28,s*.568,.572,1.024,.118,.24,'plain',q);c(amber,s*.568,.572,1.144,.085,.019,'lamp',q)
       }
       for(let j=0;j<15;j++)ball(j%2?0x853040:0x69232b,(j-7)*.15,2.791,.758,.267,.536,.42);
       c(rail,0,1.184,.441,.037,1.36);c(charcoal,0,.534,.441,.353,.054);
       c(charcoal,0,1.89,.461,.075,.295,'plain',1.125);ball(rail,0,1.943,.599,.107,.116,.128);
       sign('КВН • 2013',0,2.068,-.86,1.712,.473,0,'#281d25','#e9c794')
     }else{
       for(let r=0;r<3;r++)for(let j of [-1,0,1]){
         const x=j*.676,z=(r-1)*.773;
         b(0x69292b,x,.538,z,.547,.175,.491);b(0x541e23,x,.933,z-.288,.553,.684,.147,'plain',-.122);
         for(let s of [-1,1]){
           b(teak,x+s*.292,.729,z-.066,.059,.067,.553);
           b(charcoal,x+s*.287,.371,z,.046,.712,.086)
         }
         b(teak,x,.118,z,.61,.091,.119)
       }
     }
   }else if(level===4){
     if(i%3===0){
       basePlate(2.15,1.94);b(0x566567,0,1.231,0,2.07,2.312,1.867,'metal');
       for(let s of [-1,1])for(let row=0;row<3;row++){
         const x=.509*s,y=.467+.749*row;
         b(charcoal,x,y,.941,.995,.713,.067);b(0x829293,x,y,.983,.95,.665,.088,'metal');
         for(let t of [-1,1]){b(charcoal,x+.243*t,y-.145,1.061,.046,.044,.154);b(rail,x-.426,y+t*.173,1.033,.062,.16,.072)}
         b(rail,x,y-.144,1.131,.516,.06,.053);b(linen,x,y+.124,1.037,.259,.126,.024);
         for(let k=0;k<3;k++)b(charcoal,x-.04,y+.081+k*.033,1.055,.128,.009,.013)
       }
       if(!i)b(rail,0,2.545,.615,1.81,.323,.044);
       if(!i)sign('МЕДФАК  •  13',0,2.558,.641,1.77,.273,0,'#192629','#b3dcdf')
     }else{
       for(let s of [-1,1])for(let t of [-1,1]){
         c(charcoal,s*.403,.123,t*.794,.192,.086,'plain',0,q);
         c(0x889390,s*.405,.522,t*.794,.061,.752)
       }
       b(rail,0,.911,0,1.036,.112,2.211,'metal');b(0x497374,0,1.027,0,.93,.153,2.15);
       b(0xbed0c6,0,1.159,-.705,.766,.167,.452,'plain',-.11);
       if(i%2){
         ball(linen,0,1.141,-.69,.449,.443,.554);
         ball(0xc2bfb2,0,1.142,-.082,.785,.474,.98);
         ball(linen,0,1.102,.596,.643,.34,.946)
       }
       for(let s of [-1,1]){
         c(rail,.478*s,1.306,0,.051,2.178,'plain',q);
         for(let t of [-1,1])c(rail,.478*s,1.119,t*.987,.042,.432)
       }
       c(rail,.388,.396,0,.052,1.691,'plain',q);c(rail,-.388,.396,0,.052,1.691,'plain',q)
     }
   }else if(level===5){
     const horizontal=i%2===0;
     for(let z of [-.415,.415])b(rail,0,.033,z,2.413,.052,.095,'metal');
     const stride=.292;
     pivotAt(0,0,0,(a,t)=>{a.position.x=stride*sin(t*.51+i*2.1)});
     b(0x3e2e23,0,1.37,0,1.72,2.582,.126,'wood');
     for(let s of [-1,1]){
        b(teak,s*.833,1.361,0,.104,2.64,.97,'wood');b(copper,s*.847,1.34,.504,.06,.324,.061)
     }
     for(let k=0;k<7;k++){
       const y=.126+k*.424;
       b(wood,0,y,0,1.81,.054,.953,'wood');
       if(k<6){
         books(0,y+.031,.291,1.523,spots.length>10?8:11);
         books(0,y+.031,-.287,1.514,spots.length>10?7:10,-1)
       }
     }
     b(teak,0,2.782,0,1.747,.215,.93,'wood');
     sign(horizontal?'АРХИВ  •  1986':'ФОНД  •  13',0,2.787,.469,1.208,.19);
     done()
   }else if(level===6){
     if(!i||i%3===0){
        b(teak,0,.787,.376,2.155,.135,1.115,'wood');
        b(0x254338,.064,.866,.386,1.12,.022,.658);
        b(0x4f3125,0,.419,.868,2.02,.654,.119,'wood');
        for(let s of [-1,1]){
          b(teak,s*.77,.39,.383,.489,.749,.848,'wood');
          for(let row=0;row<3;row++){
             b(wood,s*.77,.156+row*.226,-.053,.445,.203,.074,'wood');
             b(copper,s*.77,.166+row*.226,-.103,.167,.034,.052)
          }
          b(copper,s*.885,.431,.944,.057,.56,.035)
        }
        // A false front slides to one side to reveal the missing register.
        b(charcoal,0,.458,.929,.714,.399,.025);
        b(0x8c4d29,0,.441,.956,.482,.23,.041);b(ash,0,.464,.982,.291,.147,.014);
        pivotAt(0,.451,1.003,(a,t)=>a.position.x=.708*Math.max(0,sin(t*.84))**.61);
        b(teak,0,0,0,.769,.437,.035,'wood');b(copper,0,0,.036,.218,.048,.045);done();
        for(let j=0;j<4;j++)b(linen,-.12,.886+j*.014,.383,.295,.011,.426,'plain',0,-.17+j*.077);
        b(0x1f2828,.12,.941,.382,.018,.022,.343,'plain',0,.22);
        c(copper,-.746,.889,.453,.33,.06);c(copper,-.746,1.123,.452,.042,.437);
        c(0x305541,-.746,1.325,.461,.217,.485,'plain',0,q);
        b(0xfde5a4,-.746,1.241,.45,.371,.038,.129,'lamp');
        b(charcoal,.724,.958,.326,.387,.154,.353,'plain',-.19);
        c(rail,.723,1.043,.319,.189,.044);
        c(wire,.726,1.132,.453,.079,.48,'plain',0,q);
        for(let s of [-1,1])c(wire,.722+s*.193,1.101,.451,.122,.128);
        b(0x663425,0,1.071,.79,.783,.171,.093);sign('РЕКТОР',0,1.08,.842,.733,.158,0,'#38291f','#e3c88a');
        for(let x of [-.35,.35])for(let z of [-.813,-.312])b(teak,x,.304,z,.078,.602,.075,'wood');
        b(0x412b20,0,.569,-.564,.84,.154,.694);b(teak,0,1.16,-.925,.792,1.195,.132,'wood',-.094);
        b(0x39211b,0,1.197,-.831,.701,1.044,.194,'plain',-.072);
        for(let s of [-1,1])b(teak,s*.383,.823,-.592,.079,.061,.705,'wood')
     }else{
        basePlate(2.31,.936);
        b(teak,0,1.169,0,2.212,2.244,.812,'wood');
        for(let s of [-1,1])for(let ix=0;ix<4;ix++){
          let x=(ix-1.5)*.527;
          b(wood,x,1.158,s*.431,.496,2.123,.071,'wood');
          b(0x293d39,x,1.559,s*.473,.423,1.161,.031);
          for(let j=0;j<4;j++){
            b(ash,x,1.076+j*.282,s*.531,.34,.057,.132);
            if(j===0||j===3){c(copper,x,1.2+j*.282,s*.536,.137,.2);ball(0xcca961,x,1.304+j*.282,s*.535,.185,.109,.185)}
            else b(linen,x,1.211+j*.282,s*.544,.182,.208,.035)
          }
          b(0x477f83,x,1.559,s*.642,.42,1.13,.027,'glass');
          b(copper,x+.125,1.005,s*.68,.046,.16,.047)
        }
     }
   }else if(level===7){
     if(i%3!==2){
       const color=[0x67493e,0x354d55,0x71664a,0x60696c][i%4];
       b(charcoal,0,.336,0,1.996,.364,1.148);b(color,0,.565,0,2.207,.411,1.254,'metal');
       b(color,0,.762,.043,2.074,.12,1.176,'metal');
       b(0x233d43,-.11,1.022,0,1.115,.514,1.142);
       b(0x375058,.554,1.021,0,.064,.568,1.096,'plain',0,0,.514);
       b(0x375058,-.724,1.021,0,.064,.526,1.103,'plain',0,0,-.297);
       b(color,-.131,1.282,0,1.218,.08,1.17,'metal');
       for(let s of [-1,1]){
         b(0x263539,-.16,1.027,s*.584,.043,.534,.043);
         b(color,.45,1.029,s*.58,.046,.562,.043,'plain',0,0,.52);
         b(color,-.684,1.029,s*.58,.042,.521,.048,'plain',0,0,-.28);
         b(rail,-.472,.713,s*.646,.122,.042,.046);
         b(rail,.127,.715,s*.644,.134,.042,.042);
         b(color,.509,.957,s*.694,.091,.114,.221,'metal');
         b(rail,s*1.117,.415,0,.071,.11,1.29);
         for(let end of [-1,1]){
            c(wire,end*.719,.297,s*.575,.582,.201,'plain',q);
            c(rail,end*.719,.297,s*.689,.348,.032,'metal',q);
            ring(charcoal,end*.719,.297,s*.717,.271);
            b(end>0?0xcde6cb:alarm,end*1.108,.637,s*.408,.029,.121,.246,'lamp')
         }
       }
       b(charcoal,1.115,.603,0,.038,.203,.52);
       for(let j=0;j<4;j++)b(rail,1.136,.518+j*.052,0,.017,.017,.486);
       sign('У013ВУ',1.148,.377,0,.547,.162,q,'#aeab93','#262626')
     }else{
       for(let k=0;k<3;k++){
          let x=(k-1)*.774,z=k%2?.466:-.287;
          b(wire,x,.05,z,.533,.094,.515);
          put('cone',0xd45525,x,.412,z,.439,.694,.439);
          c(linen,x,.438,z,.309,.121)
       }
       b(alarm,0,.882,-.791,2.148,.236,.13);
       for(let j=0;j<8;j++)b(linen,(j-3.5)*.256,.884,-.716,.121,.256,.025,'plain',0,0,-.45);
       for(let x of [-.93,.93])b(charcoal,x,.427,-.788,.076,.843,.089)
     }
   }else if(level===8){
     // Glass panes sit inside their steel frame; the diagonal cross braces
     // leave sight lines to the tower even from the far side of the bridge.
     b(0x25363b,0,.122,0,2.336,.229,2.326,'metal');
     for(let s of [-1,1]){
       b(0x658583,s*1.113,1.648,0,.112,2.957,2.316,'glass');
       for(let y of [.242,1.121,3.126])b(0x567475,s*1.119,y,0,.127,.161,2.383,'metal');
       for(let t of [-1,1]){
          b(0x667071,s*1.112,1.677,t*1.112,.144,3.089,.144,'metal');
          b(0xb2b7ae,t*.515,1.645,s*1.12,.078,3.083,.076,'metal',0,0,-t*.353);
          b(ice,s*1.074,1.925,t*1.019,.044,1.417,.075,'lamp')
       }
       b(0x61999a,0,1.587,s*1.097,2.141,2.61,.045,'glass');
       b(0x384343,0,.844,s*1.135,2.21,.096,.134);
       b(0x576868,0,3.112,s*1.109,2.309,.149,.143)
     }
     b(0x598087,0,3.161,0,2.231,.058,2.222,'glass');
     for(let j=0;j<5;j++)b(0x303f40,0,.242,(j-2)*.389,2.128,.041,.201);
     b(charcoal,0,.791,0,.672,1.096,.692,'metal');b(rail,0,1.374,0,.83,.11,.874);
     b(0x172b32,0,1.866,0,.512,.94,.653);
     c(ice,0,2.319,0,.477,.076,'lamp');c(copper,0,2.47,0,.129,.277);
     if(!i)sign('КОРПУС 2  →',0,2.853,1.153,1.708,.307,0,'#153e43','#d2ffff')
   }else{
     // The duplicate ceremonial chair in every corner faces the player
     // from a different angle. Only the first has a lit nameplate.
     basePlate(2.271,2.022);
     b(teak,0,.179,0,2.099,.213,1.877,'wood');b(0x601d22,0,.294,.13,1.38,.049,1.516);
     for(const side of [-1,1]){
        for(const z of [-.546,.418])c(teak,side*.552,.567,z,.129,.569,'wood');
        c(copper,side*.567,.906,.413,.114,.646);
        b(teak,side*.564,1.23,0,.167,.135,1.065,'wood');b(0x6a2f28,side*.564,1.314,0,.139,.044,.904);
        c(teak,side*.578,1.731,-.512,.136,1.957,'wood');ball(copper,side*.578,2.753,-.499,.199,.261,.202);
        if(!i){
           c(teak,side*.932,1.159,-.84,.041,1.766);
           b(0x5d1b25,side*.932,1.459,-.84,.482,1.102,.042);
           b(copper,side*.932,.912,-.84,.473,.047,.049)
        }
     }
     b(teak,0,1.742,-.483,1.188,1.87,.202,'wood',-.109);
     b(0x58262a,0,1.731,-.363,1.031,1.765,.196,'plain',-.109);
     b(0x632429,0,.827,-.036,1.205,.204,.968);
     for(let row=0;row<5;row++)for(let col=0;col<4;col++)ball(copper,(col-1.5)*.232,1.119+row*.266,-.19-.029*row,.049,.048,.046);
     ring(copper,0,2.551,-.375,.523);
     for(let k=0;k<7;k++){
        const angle=(k-3)*.361;
        b(copper,.348*sin(angle),2.551+.348*cos(angle),-.429,.047,.158,.061,'plain',0,0,-angle)
     }
     c(0x4f1b1b,0,2.543,-.334,.376,.064,'plain',q);
     sign('13',0,2.545,-.296,.288,.149,0,'#511b1c','#ffdcc3');
     if(!i){sign('ПРЕДСЕДАТЕЛЬ',0,.185,.945,1.173,.183,0,'#391114','#f2ca89')}
   }
 }
 for(const [idx,{x,z}] of spots.entries()){
   spot=idx;
   origin.position.set(x,0,z);
   // Show the labelled side to the central aisle. Respect square collision
   // footprints even on custom maps by rotating in quarter turns.
   origin.rotation.y=(Math.abs(x)>Math.abs(z)?(x>0?-q:q):z>0?PI:0);
   origin.updateMatrix();objects(idx)
 }
 const animated=[],compact=[];
 // Each fixture's instances are contiguous in a material batch. Filter those
 // ranges only on visibility changes, not on every camera or shelf animation.
 const shown=new Uint8Array(spots.length).fill(1);
 for(const {kind,m,list} of batches.values()){
    const mesh=new T.InstancedMesh(geo(kind),mat(m),list.length);
    mesh.name='Обстановка · '+kind+' / '+m;mesh.receiveShadow=true;mesh.castShadow=m!=='glass'&&m!=='lamp'&&kind!=='sheet'&&kind!=='sign';
    const dyn=[],ranges=[];
    list.forEach((v,i)=>{
       mesh.setColorAt(i,ink.set(v.color));
       if(mobile){
         if(i===0||v.spot!==list[i-1].spot)ranges.push({id:v.spot,first:i,end:i+1});
         else ranges[ranges.length-1].end++;
       }
       if(v.pivot){v.slot=i;dyn.push(v)}else mesh.setMatrixAt(i,v.matrix)
    });
    if(mobile){
       mesh.frustumCulled=false;
       mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
       mesh.instanceColor.setUsage(T.DynamicDrawUsage);
       const target=mesh.instanceColor.array,colors=target.slice();
       compact.push(()=>{
         let count=0,numDyn=0;
         for(const range of ranges){
           if(!shown[range.id])continue;
           for(let j=range.first;j<range.end;j++){
             const v=list[j];
             if(v.pivot){v.slot=count;dyn[numDyn++]=v}
             else mesh.setMatrixAt(count,v.matrix);
             target[count*3]=colors[j*3];target[count*3+1]=colors[j*3+1];target[count*3+2]=colors[j*3+2];
             count++
           }
         }
         dyn.length=numDyn;mesh.count=count;mesh.visible=!!count;
         mesh.instanceColor.needsUpdate=mesh.instanceMatrix.needsUpdate=true
       })
    }
    if(dyn.length){
       mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
       animated.push({mesh,dyn})
    }
    group.add(mesh)
 }
 const water=materials.get('water');
 function update(t,visible){
    if(mobile&&visible){
      let dirty=false;
      for(let j=0;j<spots.length;j++){
        const pos=spots[j],draw=+visible(pos.x,pos.z,1.9);
        if(shown[j]!==draw){shown[j]=draw;dirty=true}
      }
      if(dirty)for(const pack of compact)pack()
    }
    if(water)water.uniforms.age.value=t;
    for(const a of moving){a.fn(a.joint,t);a.joint.updateMatrix();a.mat.multiplyMatrices(a.parent,a.joint.matrix)}
    for(const {mesh,dyn} of animated){
       for(const v of dyn)mesh.setMatrixAt(v.slot,world.multiplyMatrices(v.pivot.mat,v.matrix));
       if(dyn.length)mesh.instanceMatrix.needsUpdate=true
    }
 }
 update(0);return update
};
})();
