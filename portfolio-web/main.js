'use strict'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const set=(el,on)=>el.setAttribute('aria-pressed',String(on))
const mk=(tag,name)=>{const el=document.createElement(tag);if(name)el.className=name;return el}
const theme=$('.mode')
function syncTheme(){
 let night=document.documentElement.dataset.theme==='dark'
 set(theme,night)
 $('meta[name="theme-color"]').content=night?'#151618':'#f8f9f6'
}
theme.onclick=()=>{
 const next=document.documentElement.dataset.theme==='dark'?'light':'dark'
 document.documentElement.dataset.theme=next;syncTheme()
 try{localStorage.setItem('mk_web_theme',next)}catch{}
}
syncTheme()
const collection=$('#items'),viewer=$('#viewer'),slot=$('#slot'),viewport=$('.viewer-bg')
const originalTitle=document.title,base=location.href.split('#')[0]
const lookup=id=>sites.find(w=>w.id===id)
const demoURL=w=>new URL(w.id+'/'+(location.protocol==='file:'?'index.html':''),base).href
let category='Все',active=null,selection=null,renderQueue=[],pending=0
function sizePreview(surface){
 const frame=surface.querySelector('iframe')
 if(!frame)return
 const w=surface.classList.contains('handset')?390:1320

 if(!surface.offsetWidth)return
 const scale=surface.offsetWidth/w
 frame.style.width=w+'px'
 frame.style.height=Math.ceil(surface.offsetHeight/scale+1)+'px'
 frame.style.transform='scale('+scale+')'
}
const previewSizer=new ResizeObserver(entries=>entries.forEach(e=>sizePreview(e.target)))
function iframe(url,title,preview){
 const el=mk('iframe')
 el.title=title;el.src=url
 if(preview){
  el.setAttribute('aria-hidden','true');el.tabIndex=-1;el.inert=true;el.setAttribute('scrolling','no')
 }
 return el
}
function loadPreview(target){
 if(target.querySelector('iframe'))return
 const site=lookup(target.dataset.item);if(!site)return
 const f=iframe(demoURL(site),site.name,true)
 let complete=false,tries=0
 function done(){
  if(complete)return
  complete=true
  if(target.contains(f))target.classList.add('loaded')
  pending--;pump()
 }
 f.addEventListener('load',()=>{
  let doc
  try{doc=f.contentDocument}catch{}
  if(doc&&doc.title==='404'&&tries++<1){f.src=demoURL(site)+'?again';return}
  if(doc?.head){
   const style=doc.createElement('style')
   style.textContent='html{scroll-behavior:auto!important;scrollbar-width:none!important}::-webkit-scrollbar{display:none}*{cursor:default!important}'
   doc.head.append(style)
   doc.querySelectorAll('video,audio').forEach(m=>m.pause())
   doc.querySelectorAll('input[autofocus]').forEach(inp=>inp.blur())
  }
  if(doc?.fonts)doc.fonts.ready.then(done,done)
  else done()
 })
 target.querySelector('.sheet')?.append(f)
 if(!f.parentNode)target.append(f)
 sizePreview(target);previewSizer.observe(target)
 setTimeout(done,4800)
}
function pump(){
 while(pending<5&&renderQueue.length){
   const el=renderQueue.shift()
   if(el.isConnected&&!el.querySelector('iframe')&&!el.closest('[hidden]')){pending++;loadPreview(el)}
 }
}
const queuePreview=el=>{if(!el.querySelector('iframe')&&!renderQueue.includes(el))renderQueue.push(el);pump()}
const obs=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){queuePreview(e.target);obs.unobserve(e.target)}
},{rootMargin:'530px 0px'})
// Unmount only distant previews. Keep the active demo and nearby thumbnails in memory.
const cleanup=new WeakMap()
const outside=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    clearTimeout(cleanup.get(target))
    if(!isIntersecting)cleanup.set(target,setTimeout(()=>{
      const frame=target.querySelector('iframe')
      if(!frame)return
      frame.remove();target.classList.remove('loaded')
      previewSizer.unobserve(target);obs.observe(target)
    },1700))
  }
},{rootMargin:'1450px 0px'})
function build(){
 const lead=sites.find(s=>s.id===leadId&&!s.external)||sites.find(s=>!s.external)
 $('#feature').href='#view/'+lead.id
 $('#feature').setAttribute('aria-label','Открыть '+lead.name)
 $('#feature-title').textContent=lead.name
 all('.feature .surface').forEach(t=>{t.dataset.item=lead.id;t.style.setProperty('--tone',lead.tone);queuePreview(t)})
 for(const s of sites){
  const el=mk('a','project');el.href=s.external||'#view/'+s.id
  el.dataset.kind=s.kind;el.dataset.id=s.id
  const pic=mk('div','surface tile');pic.setAttribute('aria-hidden','true')
  pic.dataset.item=s.id;pic.style.setProperty('--tone',s.tone)
  const sheet=mk('div','sheet');pic.append(sheet)
  if(s.external){
   el.target='_blank';el.rel='noopener noreferrer'
   el.title='Открыть '+new URL(s.external).hostname+' в новой вкладке'
   const img=mk('img');img.alt='';img.loading='lazy';img.decoding='async';img.src=s.preview
   sheet.append(img)
  }
  const text=mk('div','info')
  for(const [tag,part] of [['h3',s.name],['small',s.title],['p',s.detail]]){
   const line=mk(tag);line.textContent=part;text.append(line)
  }
  if(s.external){
   text.querySelector('small').insertAdjacentHTML('beforeend','<svg aria-hidden="true"><use href="#external"/></svg>')
   el.setAttribute('aria-label',s.name+'. '+s.detail+' '+el.title)
  }
  el.append(pic,text);collection.append(el)
  if(!s.external)outside.observe(pic)
 }
 for(const g of ['Все',...new Set(sites.map(s=>s.kind))]){
   const b=mk('button');b.textContent=g;b.onclick=()=>filter(g);$('.filters').append(b)
 }
 filter('Все')
}
function filter(g){
 category=g
 all('.filters button').forEach(b=>set(b,b.textContent===g))
 const visible=all('.project').filter(a=>{
   a.hidden=g!=='Все'&&a.dataset.kind!==g
   if(!a.hidden&&!a.target)obs.observe(a.querySelector('.tile'))
   return !a.hidden
 })
 $('#number').textContent=visible.length
}
all('.layout button').forEach(b=>{b.onclick=()=>{
 const list=b.dataset.layout==='list'
 collection.classList.toggle('list',list)
 all('.layout button').forEach(t=>set(t,t===b))
}})
function fit(){
 const frame=slot.firstElementChild
 if(!frame)return
 let w=viewport.clientWidth,h=viewport.clientHeight
 if(!w||!h)return
 const mode=selection||'auto'
 const bound=mode==='auto'?w:mode==='mobile'?390:mode==='tablet'?768:Math.max(w,1280)
 let device=mode==='auto'?(w<600?'mobile':w<1000?'tablet':'monitor'):mode
 all('.devices button').forEach(b=>set(b,b.dataset.size===device))
 const decorated=mode!=='auto'&&bound<w-38
 slot.classList.toggle('device-frame',decorated)
 const fw=decorated?bound:(mode==='monitor'||mode==='tablet')?Math.max(w,bound):w
 const scale=Math.min(w/fw,1)
 const fh=decorated?Math.min(h-38,device==='mobile'?844:1024):Math.floor(h/scale)
 Object.assign(frame.style,{width:fw+'px',height:fh+'px',transform:'scale('+scale+')'})
 Object.assign(slot.style,{width:Math.floor(fw*scale)+'px',height:Math.floor(fh*scale)+'px'})
}
new ResizeObserver(fit).observe(viewport)
all('.devices button').forEach(b=>b.onclick=()=>{selection=b.dataset.size;fit()})
function go(id){
 if(lookup(id)?.external){
   collection.querySelector('[data-id="'+id+'"]').click()
   return
 }
 history.pushState({fromGallery:true,prior:location.href},'','#view/'+id);renderHash()
}
function renderHash(){
 let site=lookup(location.hash.match(/^#view\/([a-z]+)$/)?.[1])
 if(!site||site.external){
  if(viewer.open)viewer.close()
  slot.replaceChildren();document.title=originalTitle;active=null
  if(site?.external){
   filter('Все')
   collection.querySelector('[data-id="'+site.id+'"]').scrollIntoView({block:'center'})
  }
  return
 }
 active=site;selection=null;$('#current').textContent=site.name
 $('#direct').href=demoURL(site)
 document.title=site.name+' — Mk_Im'
 if(!viewer.open)viewer.showModal()
 const f=iframe(demoURL(site),site.name,false)
 f.addEventListener('load',()=>{
   try{
    f.contentDocument?.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&!e.defaultPrevented&&!f.contentDocument.querySelector('dialog[open],[aria-modal=true]:not([hidden])')){e.preventDefault();leave()}
    })
   }catch{}
 })
 slot.replaceChildren(f);fit()
}
function leave(){
 const site=active
 if(!site)return
 if(history.state?.fromGallery){let back=history.state.prior;history.replaceState(null,'',back);renderHash();return}
 history.replaceState(null,'',base+'#projects');renderHash()
 document.querySelector('[data-id="'+site.id+'"]')?.scrollIntoView({block:'center',behavior:'instant'})
}
viewer.addEventListener('cancel',e=>{e.preventDefault();leave()})
$('.exit').onclick=leave
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#view/"]')
 if(!link||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)return
 e.preventDefault();go(link.hash.split('/')[1])
})
let last=''
$('#shuffle').onclick=()=>{
 const pool=sites.filter(s=>s.id!==last)
 last=pool[Math.floor(Math.random()*pool.length)].id;go(last)
}
window.addEventListener('hashchange',renderHash)
for(const b of all('.share')){
 if(location.protocol==='file:'){b.hidden=true;continue}
 const before=b.innerHTML,label=b.getAttribute('aria-label')
 let timer
 b.onclick=async()=>{
  const url=b.dataset.share==='site'&&active?demoURL(active):base
  try{await navigator.clipboard.writeText(url)}
  catch(e){
    const t=mk('textarea');t.style.cssText='position:fixed;opacity:.01;left:0;top:0';t.value=url
    ;(viewer.open?viewer:document.body).append(t);t.select()
    let copied=document.execCommand('copy');t.remove();b.focus()
    if(!copied){prompt('Ссылка',url);return}
  }
  clearTimeout(timer);b.classList.add('success');b.setAttribute('aria-label','Ссылка скопирована')
  b.querySelector('use').setAttribute('href','#ok')
  if(b.querySelector('span'))b.querySelector('span').textContent='Скопировано'
  timer=setTimeout(()=>{b.innerHTML=before;b.classList.remove('success');b.setAttribute('aria-label',label)},1900)
 }
}
build();renderHash()
