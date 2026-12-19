(() => {
'use strict'
const one=(selector,parent=document)=>parent.querySelector(selector)
const all=(selector,parent=document)=>[...parent.querySelectorAll(selector)]
const home=one('#home'), detail=one('#detail'), rail=one('#picks'), list=one('#collection')
const search=one('#search'), viewer=one('#viewer'), pic=one('#picture'), canvas=one('.canvas')
const P=window.PROFILE, works=window.PROJECTS, find=id=>works.find(w=>w.id===id)
const decks=works.filter(w=>w.layout==='deck')
const deckTitle='Презентации',deckHash='#presentations'
const topics={
 'Отели и гастрономия':['55','56','58'],
 'Технологии':['57','67','69'],
 'Дизайн и стиль':['60','61','62','68'],
 'События и курсы':['59','63','64','65','66']
}
const groups=['Все',...Object.keys(topics)]
const deckGroup=w=>groups.findIndex(name=>topics[name]?.includes(w.id))
const plural=(n,one,few,many)=>n+' '+(n%100>=11&&n%100<=14?many:n%10===1?one:n%10>=2&&n%10<=4?few:many)
const slideCount=n=>plural(n,'слайд','слайда','слайдов')
const fav=works.filter(w=>w.featured).sort((a,b)=>(a.order||999)-(b.order||999))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ё/g,'е').trim()
const icon=(id,flip=false)=>'<svg class="icon'+(flip?' flip':'')+'" aria-hidden="true"><use href="#'+id+'"/></svg>'
const url=id=>'#project/'+id
const theme=one('.theme')
function themeName(){
 let dark=document.documentElement.dataset.theme==='dark'
 theme.setAttribute('aria-pressed',String(dark))
 theme.title=dark?'Включить светлую тему':'Включить тёмную тему'
}
themeName()
theme.onclick=()=>{
 let value=document.documentElement.dataset.theme==='dark'?'light':'dark'
 document.documentElement.dataset.theme=value
 try{localStorage.setItem('wulf-theme',value)}catch{}
 themeName()
}
all('[data-name]').forEach(el=>el.textContent=P.name)
if(P.name.length>6)one('h1').classList.add('long')
all('[data-role]').forEach(el=>el.textContent=P.role)
all('[data-count]').forEach(el=>el.textContent=works.length)
one('[data-decks]').textContent=decks.length
one('.bio').textContent=P.intro
const email=(P.email||'').trim()
const user=(P.telegram||'').trim().replace(/^https?:\/\/t\.me\//i,'').replace(/^@/,'').replace(/\/$/,'')
if(email||user){
  all('[data-contact]').forEach(el=>el.hidden=false)
  if(email)one('#links').innerHTML+='<a href="mailto:'+esc(email)+'">'+esc(email)+'</a>'
  if(user)one('#links').innerHTML+='<a href="https://t.me/'+encodeURIComponent(user)+'" target="_blank" rel="noopener">@'+esc(user)+'</a>'
}
function card(w){
 const count=w.layout==='deck'?'<span class="nslides">'+slideCount(w.gallery.length)+'</span>':''
 return '<a class="tile" href="'+url(w.id)+'"><span class="thumb"><img loading="lazy" decoding="async" width="960" height="720" alt="" src="'+esc(w.cover)+'"></span><span class="title">'+esc(w.name)+'</span><span class="domain">'+esc(w.sphere)+count+'</span></a>'
}
function showStage(){
 const stage=one('.stage')
 for(let i=0;i<3;i++){
  const [id,n]=P.showcase[i]||[]
  const w=find(id)||fav[i]||works[i]
  if(!w)continue
  const image=w.gallery[n-1]||w.gallery[0]
  stage.insertAdjacentHTML('beforeend','<a class="print" style="--ar:'+image.width+'/'+image.height+'" href="'+url(w.id)+'"><img fetchpriority="high" alt="'+esc(w.name+' — '+image.caption)+'" src="'+esc(image.preview||image.src)+'"></a>')
 }
}
showStage()
rail.innerHTML=fav.map(card).join('')
one('#selected').hidden=!fav.length
const perPage=()=>parseInt(getComputedStyle(document.documentElement).getPropertyValue('--card'))
const position=()=>Math.round(rail.scrollLeft/(rail.firstElementChild?.offsetWidth+parseFloat(getComputedStyle(rail).columnGap)||1))
function railState(){
 if(home.hidden||!fav.length)return
 const per=perPage(), last=Math.ceil(fav.length/per), current=Math.min(last,1+Math.floor((position()+.4)/per))
 one('.pagenum').innerHTML='<b>'+String(current).padStart(2,'0')+'</b> / '+String(last).padStart(2,'0')
 one('.switch').hidden=fav.length<=per
}
function moveRail(d){
 const i=position(), per=perPage()
 let n=d>0?(i+per>=fav.length?0:i+per):(i<=0?Math.max(0,fav.length-per):Math.max(i-per,0))
 const tile=rail.children[n]
 const x=tile.getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft
 rail.scrollTo({left:x,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
}
one('.prev').onclick=()=>moveRail(-1)
one('.next').onclick=()=>moveRail(1)
rail.onscroll=railState
window.addEventListener('resize',()=>{railState();if(viewer.open)zoom(false)})
railState()
let filter='',visible=[],active=null,index=0,backTarget=null,origin=null,topic=0
const cache=works.map(w=>normalize([w.id,w.name,w.sphere,w.category,w.summary,...w.materials,...w.tags,...(w.layout==='deck'?['презентация',groups[deckGroup(w)],...w.gallery.map(im=>im.caption)]:[])].join(' ')))
const choices=['',...new Set([deckTitle,...works.map(w=>w.category)])]
for(const item of choices){
 let b=document.createElement('button')
 b.textContent=item||'Все'
 b.onclick=()=>{
   if(item===deckTitle){remember();history.pushState(null,'',deckHash);showHome(deckHash);return}
   if(filter===deckTitle){history.replaceState(null,'','#catalog');showHome('#catalog')}
   filter=item;update()
 }
 one('.filters').append(b)
}
groups.forEach((name,i)=>{
 const b=document.createElement('button')
 b.textContent=name
 b.onclick=()=>{topic=i;update()}
 one('.topics').append(b)
})
function update(){
 const mode=filter===deckTitle
 const tokens=normalize(search.value).split(/\s+/).filter(Boolean)
 visible=works.filter((w,i)=>(!filter||filter===w.category)&&(!mode||!topic||deckGroup(w)===topic)&&tokens.every(t=>cache[i].includes(t)))
 home.classList.toggle('decks-mode',mode)
 one('#cat-heading').innerHTML=mode?deckTitle+'<sup>'+decks.length+'</sup>':'Все работы<sup data-count>'+works.length+'</sup>'
 one('nav a[href="#presentations"]').setAttribute('aria-current',mode?'page':'false')
 search.placeholder=mode?'Поиск по презентациям':'Поиск по работам'
 all('.filters button').forEach((b,i)=>b.setAttribute('aria-pressed',String(choices[i]===filter)))
 all('.topics button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===topic)))
 one('.result span').textContent=mode?plural(visible.length,'авторская презентация','авторские презентации','авторских презентаций')+' · '+slideCount(visible.reduce((n,w)=>n+w.gallery.length,0)):'Показано '+visible.length+' из '+works.length
 one('.result .reset').hidden=!tokens.length&&!(mode?topic:filter)
 one('.nothing').hidden=!!visible.length
 one('.nothing .reset').textContent=mode?'Показать все презентации':'Показать все работы'
 list.innerHTML=visible.map(card).join('')
}
search.oninput=update
all('.reset').forEach(b=>b.onclick=()=>{if(filter!==deckTitle)filter='';topic=0;search.value='';update();search.focus({preventScroll:true})})
update()
const base=P.name+' — '+P.role.toLowerCase()
function variantControls(w){
 if(!w.series)return ''
 const {shades,weights}=w.series
 return '<div class="variants">'+
  '<div class="color-title">Оттенок <span id="shade-name" aria-live="polite"></span></div>'+
  '<div class="swatches" role="group" aria-label="Оттенок">'+
   shades.map((name,i)=>'<button type="button" title="'+esc(name)+'" aria-label="'+esc(name)+'" style="--paint:'+w.palette[i]+'"></button>').join('')+
  '</div><div class="weights" role="group" aria-label="Фасовка">'+
   weights.map(weight=>'<button type="button">'+esc(weight)+'</button>').join('')+
  '</div></div>'
}
function samples(w){
 if(w.gallery.length===1)return ''
 if(!w.series)return w.gallery.map((im,i)=>'<button aria-label="'+esc((i+1)+'. '+im.caption)+'"><img src="'+esc(im.src)+'" loading="lazy" alt=""></button>').join('')
 return '<button class="palette" aria-label="Все шесть оттенков">'+icon('grid')+'</button>'+
   w.series.captions.map((c,i)=>'<button class="frame" aria-label="'+esc((i+1)+'. '+c)+'" title="'+esc(c)+'" style="--x:'+(i*100/11)+'%"></button>').join('')
}
function setSeries(shade,weight,slide){
 const w=active,{shades,weights,frames,captions}=w.series
 const row=shade*weights.length+weight
 w.shade=shade;w.weight=weight
 w.gallery=[{src:'images/51/palette-'+weight+'.webp',caption:'Все оттенки · '+weights[weight],width:1908,height:1692},
    ...frames[row].map((file,i)=>({src:'images/51/'+file+'.jpg',caption:captions[i]+' · '+shades[shade].toLowerCase()+' · '+weights[weight],width:900,height:1200}))]
 one('.samples').style.setProperty('--y',row*100/(frames.length-1)+'%')
 all('.weights button').forEach((b,j)=>b.setAttribute('aria-pressed',String(weight===j)))
 display(slide)
}
function caseContent(w){
 const deck=w.layout==='deck'
 const sequence=deck?(filter===deckTitle&&visible.length>1&&visible.includes(w)?visible:decks):works.filter(item=>item.layout!=='deck')
 const at=sequence.indexOf(w), prev=sequence[(at-1+sequence.length)%sequence.length], next=sequence[(at+1)%sequence.length]
 const layout=w.series?' series':w.layout?' artwork '+esc(w.layout):''
 const pair=(x,y)=>'<h3>'+x+'</h3><p>'+esc(y)+'</p>'
 const returns=origin?.section==='selected'?'К избранному':origin?.section==='home'?'На главную':deck&&(!origin||origin.filter===deckTitle)?'К презентациям':'В каталог'
 const slides=deck?'<button class="round slide-prev" aria-label="Предыдущий слайд">'+icon('next',true)+'</button><button class="round slide-next" aria-label="Следующий слайд">'+icon('next')+'</button>':''
 return '<div class="casebar"><a class="backlink" href="#return">'+icon('next',true)+returns+'</a><div class="case-nav"><a class="dnav" href="'+url(prev.id)+'" aria-label="Предыдущий проект">'+icon('next',true)+'Предыдущий</a><a class="dnav" href="'+url(next.id)+'" aria-label="Следующий проект">Следующий'+icon('next')+'</a></div></div>'+
 '<div class="case-content'+layout+'"><div class="info"><h1 tabindex="-1" class="case-title">'+esc(w.name)+'</h1><p class="summary">'+esc(w.summary)+'</p>'+variantControls(w)+'<div class="specs">'+
 pair('Задача проекта',w.task)+pair('Аудитория',w.audience)+pair('Идея',w.idea)+pair('Решение',w.solution)+
 '<h3>Состав работы</h3><ul>'+w.materials.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></div></div>'+
 '<figure class="media"><button class="big" aria-label="Открыть изображение на весь экран"><img id="featured-image" alt=""><span class="round">'+icon('expand')+'</span></button>'+
 '<figcaption class="figfoot" aria-live="polite"><span class="caption"></span><span class="counter"></span>'+slides+
 (layout?'<button class="round enlarge" aria-label="'+(w.series?'Увеличить карточку':'Увеличить изображение')+'" title="На весь экран">'+icon('expand')+'</button>':'')+
 '</figcaption><div class="samples" role="group" aria-label="Материалы проекта">'+
 samples(w)+'</div></figure></div>'+
 '<div class="case-end"><a href="'+url(prev.id)+'"><small>Предыдущий проект</small><b>'+esc(prev.name)+'</b></a><a href="'+url(next.id)+'"><small>Следующий проект</small><b>'+esc(next.name)+'</b></a></div>'
}
function display(i){
 let g=active.gallery;index=(i+g.length)%g.length
 let image=g[index],main=one('#featured-image')
 main.src=image.src;main.alt=image.caption
 main.width=image.width;main.height=image.height
 if(active.layout==='deck'){
  const media=one('.media')
  media.style.setProperty('--slide-ratio',image.width+' / '+image.height)
  media.style.setProperty('--samples',g.length)
  media.classList.toggle('vertical',image.width<image.height)
 }
 one(".big").classList.toggle("tall",!!active.series||g[0].height>=g[0].width)
 one('.caption').textContent=image.caption
 const counter=g.length===1?'':active.series?(index?index+' / '+(g.length-1):'Палитра'):(index+1)+' / '+g.length
 one('.counter').textContent=counter
 if(active.series){
   one('#shade-name').textContent=index?active.series.shades[active.shade]:'Все оттенки'
   all('.swatches button').forEach((b,j)=>b.setAttribute('aria-pressed',String(index>0&&j===active.shade)))
 }
 all('.samples button').forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)))
 if(viewer.open){
  zoom(false)
  pic.src=image.src;pic.alt=image.caption
  one('#legend').textContent=(counter?counter+' · ':'')+image.caption
 }
}
function zoom(on){
 canvas.classList.toggle('zoomed',on)
 one('#zoom').setAttribute('aria-pressed',String(on))
 one('#zoom').textContent=on?'1×':'2×'
 one('#zoom').setAttribute('aria-label',on?'Вернуть масштаб':'Увеличить вдвое')
 if(!on){pic.removeAttribute('style');canvas.scrollTo(0,0);return}
 const {width:w,height:h}=active.gallery[index]
 const scale=2*Math.min(canvas.clientWidth/w,canvas.clientHeight/h)
 pic.style.width=Math.max(canvas.clientWidth,w*scale)+'px'
 pic.style.height=Math.max(canvas.clientHeight,h*scale)+'px'
 canvas.scrollLeft=(canvas.scrollWidth-canvas.clientWidth)/2
 canvas.scrollTop=(canvas.scrollHeight-canvas.clientHeight)/2
}
one('#zoom').onclick=pic.onclick=()=>zoom(!canvas.classList.contains('zoomed'))
one('#quit').onclick=()=>viewer.close()
one('#back').onclick=()=>display(index-1)
one('#forward').onclick=()=>display(index+1)
viewer.onclose=()=>{zoom(false);pic.removeAttribute('src')}
document.addEventListener('keydown',e=>{
 if(!active||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.key==='Escape'&&!viewer.open){e.preventDefault();goBack();return}
 if(canvas.classList.contains('zoomed'))return
 if(active.gallery.length>1&&['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault()
   display(index+(e.key==='ArrowRight'?1:-1))
   if(e.target.closest('.samples'))all('.samples button')[index].focus({preventScroll:true})
 }
})
function swipe(area){
 let start=null
 area.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
 area.addEventListener('touchend',e=>{
 if(!start||e.touches.length||canvas.classList.contains('zoomed')||!active||active.gallery.length===1)return
 const end=e.changedTouches[0],dx=start.clientX-end.clientX
 if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(start.clientY-end.clientY)*1.38)display(index+(dx>0?1:-1))
 start=null
 },{passive:true})
}
swipe(canvas)
function renderCase(w){
 if(viewer.open)viewer.close()
 active=w
 home.hidden=true;detail.hidden=false
 document.title=w.name+' — '+P.name
 detail.innerHTML=caseContent(w)
 const single=w.gallery.length===1
 one('.samples').hidden=single
 one('#back').hidden=one('#forward').hidden=single
 viewer.classList.toggle('single',single)
 one('.big').onclick=()=>{
   one('#albumname').textContent=w.name;viewer.showModal();display(index)
 }
 if(one('.enlarge'))one('.enlarge').onclick=one('.big').onclick
 if(w.layout==='deck'){
   one('.slide-prev').onclick=()=>display(index-1)
   one('.slide-next').onclick=()=>display(index+1)
 }
 swipe(one('.big'))
 all('.samples button').forEach((b,i)=>b.onclick=()=>display(i))
 if(w.series){
   active={...w}
   all('.swatches button').forEach((b,i)=>b.onclick=()=>setSeries(i,active.weight,index||1))
   all('.weights button').forEach((b,i)=>b.onclick=()=>setSeries(active.shade,i,index))
   setSeries(0,1,0)
 }else display(0)
 window.scrollTo(0,0)
 one('.case-title').focus({preventScroll:true})
}
if('scrollRestoration' in history)history.scrollRestoration='manual'
function remember(el=null){
 if(active)return
 const section=el?.closest('section')?.id||'home'
 origin={section,top:scrollY,x:rail.scrollLeft,filter,topic,query:search.value}
 backTarget=el
 try{history.replaceState({...history.state,bookmark:origin},'')}catch{}
}
function showHome(hash,restore=false){
 if(viewer.open)viewer.close()
 active=null;detail.hidden=true;home.hidden=false
 detail.replaceChildren()
 const saved=restore&&origin
 const oldFilter=filter,oldTopic=topic,oldQuery=search.value
 filter=saved?saved.filter||'':hash===deckHash?deckTitle:''
 topic=saved?saved.topic||0:0
 search.value=saved?saved.query||'':''
 if(filter!==oldFilter||topic!==oldTopic||oldQuery!==search.value)update()
 document.title=filter===deckTitle?deckTitle+' — '+P.name:base
 if(restore&&origin){
  window.scrollTo(0,origin.top)
  rail.scrollLeft=origin.x
  if(backTarget?.isConnected)backTarget.focus({preventScroll:true})
 }else{
  const target=document.getElementById(hash.replace(/^#/,''))
  if(target&&target!==home&&home.contains(target))target.scrollIntoView({block:'start'})
  else window.scrollTo(0,0)
 }
 railState()
}
function goBack(){
 if(history.state?.fromSite&&origin){history.back();return}
 const target=active?.layout==='deck'?deckHash:'#catalog'
 history.replaceState(null,'',target);showHome(target)
}
document.addEventListener('click',e=>{
 let el=e.target.closest('a[href^="#"]')
 if(!el||e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return
 const hash=el.getAttribute('href'),w=hash.startsWith('#project/')&&find(hash.slice(9))
 e.preventDefault()
 if(hash==='#return'){goBack();return}
 if(hash==='#top'){window.scrollTo(0,0);return}
 if(w){
  if(active)history.replaceState(history.state,'',hash)
  else{remember(el);history.pushState({fromSite:true},'',hash)}
  renderCase(w)
 }else{
  if(!active)remember()
  if(location.hash!==hash||active)history.pushState(null,'',hash)
  showHome(hash)
  if(el.classList.contains('skip'))search.focus({preventScroll:true})
 }
})
function route(pop=false){
 const hash=location.hash,w=hash.startsWith('#project/')&&find(hash.slice(9))
 if(w)renderCase(w)
 else{
  const restore=pop&&!!history.state?.bookmark
  if(restore)origin=history.state.bookmark
  showHome(hash,restore)
 }
}
window.addEventListener('popstate',()=>route(true))
route()
})()
