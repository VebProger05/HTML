'use strict'
const $=s=>document.querySelector(s)
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const node=(tag,cls)=>{let x=document.createElement(tag);if(cls)x.className=cls;return x}
const grid=$('#grid'),filters=$('#filters'),viewer=$('#viewer'),wheel=$('#wheel'),stage=$('#stage'),thumbs=$('#thumbs')
const artSheets={
 '047':[2300,1530,55,237,1440,1212],
 '047a':[2300,1530,1548,237,696,546],
 '047b':[2300,1530,1548,873,696,546],
 '048':[2400,1760,85,191,1400,1232]
}
const srcOf=k=>'media/'+k.replace(/^047[ab]$/,'047')+'.webp'
const title=document.title
let selected=0,visible=works,project=null,index=0,factor=1,dx=0,dy=0
function frame(key,alt,lazy=false){
 const el=node('span','frame'),im=new Image()
 el.dataset.img=key
 const stats=artSheets[key]
 im.alt=alt; im.draggable=false
 if(lazy)im.loading='lazy'
 if(stats){
  const [w,h,x,y,vw,vh]=stats
  el.classList.add('crop')
  el.style.setProperty('--src-ratio',w+'/'+h)
  el.style.setProperty('--x',(-100*x/vw)+'%')
  el.style.setProperty('--y',(-100*y/vh)+'%')
  el.style.setProperty('--atlas',(100*w/vw)+'%')
  el.style.setProperty('--ratio',vw+'/'+vh)
 }
 if(['069','081'].includes(key)){
  el.classList.add('portrait')
  el.style.setProperty('--src','url('+srcOf(key)+')')
 }
 im.onload=()=>{
   if(!stats)el.style.setProperty('--ratio',im.naturalWidth+'/'+im.naturalHeight)
   if(el.parentNode===stage)fit()
 }
 let retries=0
 im.onerror=()=>{
  if(retries++<2)setTimeout(()=>{if(el.isConnected) im.src=srcOf(key)+'?load='+retries},600*retries)
  else if(el.parentNode===stage){
   const b=node('button','retry');b.textContent='Загрузить ещё раз';b.onclick=e=>{e.stopPropagation();renderSlide(index)};stage.append(b)
  }
 }
 im.src=srcOf(key);el.append(im)
 return el
}
function draw(group){
 selected=group
 visible=works.filter(w=>group===0||w.category===group)
 ;[...filters.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===group)))
 $('#total').textContent=visible.length
 grid.replaceChildren()
 visible.forEach((w,i)=>{
  const a=node('a','card'),shot=node('span','shot'),label=node('span','label'),small=node('small')
  a.href='#model/'+w.id
  shot.append(frame(w.slides[0][0],'',i>2))
  label.innerHTML='<b>'+w.title+'</b>'+svg('arr')
  small.textContent=groups[w.category]+' · '+w.slides.length+' '+(['','ракурс','ракурса','ракурса','ракурса'][w.slides.length]||'ракурсов')
  a.append(shot,label,small)
  grid.append(a)
 })
}
groups.forEach((g,i)=>{const b=node('button');b.textContent=g;b.onclick=()=>draw(i);filters.append(b)})
draw(0)
function fit(){
 let el=stage.querySelector('.frame'),im=el?.querySelector('img')
 if(!im||!im.naturalWidth)return
 const spec=artSheets[el.dataset.img],ratio=spec?spec[4]/spec[5]:im.naturalWidth/im.naturalHeight
 const w=Math.min(stage.clientWidth,stage.clientHeight*ratio)
 el.style.width=w+'px';el.style.height=(w/ratio)+'px';pan()
}
function pan(){
 const el=stage.querySelector('.frame')
 if(!el)return
 const bound=(x,max)=>Math.sign(x)*Math.min(Math.abs(x),Math.max(max/2,0))
 dx=bound(dx,el.offsetWidth*factor-stage.clientWidth);dy=bound(dy,el.offsetHeight*factor-stage.clientHeight)
 el.style.transform='translate('+dx+'px,'+dy+'px) scale('+factor+')'
}
new ResizeObserver(fit).observe(stage)
function zoom(value,x=0,y=0){
 factor=value?2.15:1;dx=x*(1-factor);dy=y*(1-factor)
 stage.classList.toggle('big',value)
 $('#zoom').setAttribute('aria-pressed',String(value))
 $('#zoom').setAttribute('aria-label',value?'Уменьшить изображение':'Увеличить изображение')
 pan()
}
function renderSlide(n){
 const slides=project.slides
 index=(n+slides.length)%slides.length
 const [k,label]=slides[index]
 stage.replaceChildren(frame(k,project.title+' — '+label))
 zoom(false);fit()
 $('#caption').textContent=label
 $('#count').textContent=(index+1)+' / '+slides.length
 ;[...thumbs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
}
function renderProject(w){
 stopSpin()
 project=w
 if(!viewer.open)viewer.showModal()
 document.title=w.title+' — Mk_Im'
 $('#name').textContent=w.title;$('#crumb').textContent=groups[w.category]
 $('#format').textContent=w.format;$('#desc').textContent=w.description
 thumbs.replaceChildren()
 w.slides.forEach(([key,label],i)=>{
  let b=node('button','shot');b.setAttribute('aria-label',label);b.title=label
  b.append(frame(key,''));b.onclick=()=>renderSlide(i);thumbs.append(b)
 })
 renderSlide(0);viewer.scrollTop=0
}
function sync(){
 const w=works.find(x=>location.hash==='#model/'+x.id)
 if(w)renderProject(w)
 else if(viewer.open){viewer.close();document.title=title;project=null;stage.replaceChildren();thumbs.replaceChildren()}
}
function closeProject(){
 if(history.state?.model)history.back()
 else {history.replaceState(null,'',location.pathname+location.search+'#works');sync();$('#works').scrollIntoView({behavior:'instant'})}
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#model/"]')
 if(a&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&e.button===0){
   e.preventDefault();history.pushState({model:true},'',a.href);sync()
 }
})
window.addEventListener('hashchange',sync)
viewer.addEventListener('cancel',e=>{e.preventDefault();factor>1?zoom(false):closeProject()})
viewer.addEventListener('click',e=>{if(e.target===viewer)closeProject()})
$('#close').onclick=closeProject
$('#next').onclick=()=>renderSlide(index+1)
$('#prev').onclick=()=>renderSlide(index-1)
$('#zoom').onclick=()=>zoom(factor===1)
$('#another').onclick=()=>{
 const list=visible.includes(project)&&visible.length>1?visible:works
 const w=list[(list.indexOf(project)+1)%list.length]
 history.replaceState(history.state,'','#model/'+w.id);sync()
}
viewer.addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();renderSlide(index+(e.key==='ArrowLeft'?-1:1))}
})
let touch
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||e.target.closest('button'))return
 stage.setPointerCapture(e.pointerId)
 touch={start:e.clientX,top:e.clientY,dx,dy}
}
stage.onpointermove=e=>{
 if(!touch||!e.isPrimary||factor===1)return
 dx=touch.dx+e.clientX-touch.start;dy=touch.dy+e.clientY-touch.top;pan()
}
stage.onpointercancel=()=>touch=null
stage.onpointerup=e=>{
 if(!touch||!e.isPrimary)return
 let x=e.clientX-touch.start,y=e.clientY-touch.top;touch=null
 if(Math.hypot(x,y)<7){
  let r=stage.getBoundingClientRect();zoom(factor===1,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
 }else if(factor===1&&Math.abs(x)>35&&Math.abs(x)>Math.abs(y))renderSlide(index+(x<0?1:-1))
}
for(const btn of document.querySelectorAll('.share')){
 if(location.protocol==='file:'){btn.hidden=true;continue}
 const old=btn.innerHTML,label=btn.getAttribute('aria-label');let timer
 btn.onclick=async()=>{
  let url=location.href.split('#')[0]+(btn.id==='copy'?location.hash:'')
  try{await navigator.clipboard.writeText(url)}
  catch(e){
   const field=node('textarea');field.value=url;field.style.cssText='position:fixed;inset:0 auto auto 0;opacity:.01'
   ;(viewer.open?viewer:document.body).append(field);field.select()
   const ok=document.execCommand('copy');field.remove();btn.focus()
   if(!ok){prompt('Ссылка',url);return}
  }
  clearTimeout(timer);btn.classList.add('copied');btn.setAttribute('aria-label','Ссылка скопирована');btn.innerHTML='✓ <span>Скопировано</span>'
  timer=setTimeout(()=>{btn.innerHTML=old;btn.setAttribute('aria-label',label);btn.classList.remove('copied')},1900)
 }
}
const ctx=$('#spin').getContext('2d'),spins=[],requests=[]
let position=0,playing=false,drag,timer=0
function loadGroup(g){
 if(requests[g])return requests[g]
 const im=new Image()
 requests[g]=new Promise((resolve,reject)=>{
  im.onload=()=>{spins[g]=im;resolve(im)}
  let attempt=0
  im.onerror=()=>{
   if(!attempt++){im.src='media/view'+g+'.webp?retry=1';return}
   requests[g]=null;reject(new Error('Ракурс не загружен'))
  }
  im.src='media/view'+g+'.webp'
 })
 return requests[g]
}
function normal(n){return (n%36+36)%36}
function showAngle(n){
 position=normal(n)
 const i=position,g=Math.floor(i/6)
 function paint(){
  if(i!==position)return
  if(i!==0){ctx.clearRect(0,0,896,734);ctx.drawImage(spins[g],(i%2)*896,Math.floor(i%6/2)*734,896,734,0,0,896,734)}
  $('#cover').hidden=i!==0;$('#spin').hidden=i===0
  wheel.setAttribute('aria-valuenow',i*10);wheel.setAttribute('aria-valuetext',i*10+'°')
 }
 if(i===0||spins[g]){paint();return Promise.resolve()}
 return loadGroup(g).then(paint).catch(()=>{if(i===position){stopSpin();$('#turnText').textContent='Повторить';position=0;showAngle(0)}})
}
function stopSpin(){
 playing=false;clearTimeout(timer);$('#play').setAttribute('aria-pressed','false');$('#turnText').textContent='Вращать на 360°'
}
function warm(){[0,5,1,2,3,4].forEach(g=>loadGroup(g).catch(()=>{}))}
function step(by){stopSpin();showAngle(position+by);warm()}
$('#turnleft').onclick=()=>step(-1)
$('#turnright').onclick=()=>step(1)
$('#play').onclick=()=>{
 if(playing)return stopSpin()
 playing=true;$('#play').setAttribute('aria-pressed','true');$('#turnText').textContent='Остановить'
 let frames=36
 const tick=async()=>{
   if(!playing)return
   if(frames--<=0)return stopSpin()
   await showAngle(position+1)
   if(playing)timer=setTimeout(tick,108)
 }
 tick();warm()
}
wheel.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 stopSpin();drag=[e.clientX,position];wheel.setPointerCapture(e.pointerId);warm()
}
wheel.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 const j=normal(drag[1]+Math.round((e.clientX-drag[0])*36/wheel.offsetWidth))
 if(j!==position)showAngle(j)
}
wheel.onpointerup=wheel.onpointercancel=()=>drag=null
wheel.onkeydown=e=>{
 if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
  e.preventDefault();step(e.key==='Home'?-position:e.key==='End'?35-position:['ArrowLeft','ArrowDown'].includes(e.key)?-1:1)
 }
}
if(!navigator.connection?.saveData)wheel.addEventListener('pointerenter',()=>loadGroup(0).catch(()=>{}),{once:true})
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpin()})
sync()
