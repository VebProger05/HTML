/* Each puzzle lives for a single visit. Timers and listeners die with the panel. */
(() => {
 'use strict';
 let session;
 const names=['Электрощит','Расписание','Связка ключей','Генератор','Ультрафиолет','Экзамен','Ведомость','Фотография','Радиоприёмник','Два коридора'];
 function open({id,exit,sound,muted,remaining,hard=false,seed=Date.now()}){
   close();
   id=+id;
   if(!Number.isInteger(id)||!names[id-131]){exit?.(false);return}
   const el=document.createElement('section');
   el.className='a13 a13lock';el.dataset.puzzle=id;el.tabIndex=-1;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
   el.setAttribute('aria-label',names[id-131]);
   el.innerHTML='<div class="a13frame"><div class="a13bar"><div><small>КОРПУС 13 &nbsp; / &nbsp; '+String(id-130).padStart(2,0)+(hard?' &nbsp; / &nbsp; ЭКСТРИМ':'')+'</small><strong>'+names[id-131]+'</strong></div><button data-r="leave" aria-label="Прервать задание">×</button></div><div class="a13scroll"><p class="a13help"></p><div class="a13board"></div></div><div class="a13msg" role="status"></div></div>';
   const $=q=>el.querySelector(q), body=$('.a13board'),msg=$('.a13msg');
   document.body.append(el);
   let action=()=>{},timer;
   session=()=>{clearInterval(timer);el.remove();window.removeEventListener('keydown',key,true)};
   const snd=k=>{if(!muted?.())sound?.effect?.(k)};
   function end(done){if(!el.isConnected)return;close();if(done)snd('unlock');exit?.(done)}
   function key(e){
    e.stopImmediatePropagation();
    if(e.repeat)return;
    if(e.key==='Escape'){e.preventDefault();end(false)}
    if(e.key==='Tab'){
     const a=[...el.querySelectorAll('button:not(:disabled)')];e.preventDefault();
     const idx=a.indexOf(document.activeElement);a[idx<0?(e.shiftKey?a.length-1:0):(idx+(e.shiftKey?-1:1)+a.length)%a.length]?.focus()
    }
    if(id===136&&/^[1-4]$/.test(e.key))body.querySelectorAll('button')[+e.key-1]?.click();
   }
   window.addEventListener('keydown',key,true);
   el.onclick=e=>{
    const b=e.target.closest('button[data-r]');if(!b||b.disabled)return;
    if(b.dataset.r==='leave')return end(false);
    let v=b.dataset.r;const focus=b===document.activeElement;snd('pick');action(v,b);if(focus&&el.isConnected&&(!b.isConnected||b.disabled)){let same=$('[data-r="'+v+'"]:not(:disabled)');(same||body.querySelector('button:not(:disabled)')||el).focus({preventScroll:true})}
   };
   el.focus({preventScroll:true});
   const help=s=>$('.a13help').textContent=s;
   const say=(s,bad=false)=>{msg.textContent=s;msg.classList.toggle('a13bad',bad);if(bad)snd('locked')};
   const btn=(id,s,c='',attrs='')=>'<button class="'+c+'" data-r="'+id+'" '+attrs+'>'+s+'</button>';
   const grid=(n,s,c='')=>'<div class="a13grid '+c+'" style="--n:'+n+'">'+s+'</div>';
   const list=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
   let r=((Number(seed)|0)^Math.imul(id,72593))>>>0;
   const rand=n=>{r=(Math.imul(1664525,r)+1013904223)>>>0;return Math.floor(r/4294967296*n)};
   const mix=v=>{const a=[...v];for(let i=a.length-1;i;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
   const seq=n=>Array.from({length:n},(_,i)=>i);
   const shuffled=n=>{let a=mix(seq(n));if(a.every((v,i)=>i===v))a.push(a.shift());return a};
   if(id===131){
    help('Соедини выводы с одинаковым напряжением. Выбери провод слева, затем подходящий разъём справа.');
    const n=hard?5:4,left=mix([3,5,9,12,24,36]).slice(0,n),right=shuffled(n),colors=['#fa745b','#76dcff','#ffdb70','#bd9cff','#7ee9bc'];
    let pick=-1,ok=[];
    function draw(){
     const plug=(i,l)=>'<button data-r="'+(l?'l':'r')+i+'" style="--wire:'+(l||ok.includes(i)?colors[i]:'#e1e3d3')+'" class="a13plug '+(pick===i&&l?'on':'')+'" '+(ok.includes(i)?'disabled':'')+'>'+(l?left[i]+' В':left[i]*1000+' мВ')+'</button>';
     const svg='<svg aria-hidden="true" viewBox="0 0 100 '+(n*50)+'" preserveAspectRatio="none">'+ok.map(i=>{let y=25+50*i,z=25+50*right.indexOf(i);return '<path d="M0 '+y+' C70 '+y+',30 '+z+',100 '+z+'" stroke="'+colors[i]+'" stroke-width="4"/>'}).join('')+'</svg>';
     body.innerHTML='<div class="a13wires"><div>'+list(n,i=>plug(i,true))+'</div>'+svg+'<div>'+right.map(i=>plug(i,false)).join('')+'</div></div>'
    }
    action=v=>{const i=+v[1];if(v[0]==='l'){pick=i;say('Теперь выбери разъём справа.')}else if(i===pick){ok.push(i);pick=-1;if(ok.length===n)return end(true);say('Цепей под напряжением · '+ok.length+' / '+n)}else say(pick<0?'Сначала выбери провод.':'Напряжение не совпадает. Попробуй ещё.',true);draw()};
    say('1 В = 1000 мВ');draw()
   }
   if(id===132){
    const labels=['Утро','Вечер','Ночь'], data=mix(['Физика','Спорт','Химия','Право','Русский','Алгебра']),n=hard?5:4;
    const table=labels.map(()=>mix(seq(9)).slice(0,n).map(x=>x+1)),col=rand(3),order=shuffled(n);
    let code=[];
    help('В записке дежурного зашифрован порядок пар. Нажми номера из нужного столбца по порядку.');
    body.innerHTML='<div class="a13note"><b>'+labels[col]+'</b> · '+order.map(i=>data[i]).join(' → ')+'</div>'+grid(4,'<span></span>'+labels.map(x=>'<small>'+x+'</small>').join('')+list(n,i=>'<b>'+data[i]+'</b>'+list(3,j=>btn(i+'-'+j,table[j][i]))),'a13sheet');
    say('Записано 0 / '+n);
    action=(v,b)=>{if(v===order[code.length]+'-'+col){code.push(b.textContent);b.disabled=true;b.classList.add('on');if(code.length===n)return end(true);say('Код · '+code.join(' '))}else say('Проверь время и название следующей пары.',true)}
   }
   if(id===133){
    const count=hard?12:8,keys=mix(seq(32)).slice(0,count),answer=rand(count);
    function drawKey(k,shadow){
     let p='M24 13H102V31H95';
     for(let i=0;i<5;i++)p+='v-'+(k>>i&1?10:4)+'h-6v'+(k>>i&1?10:4)+'h-3';
     return '<svg viewBox="0 0 110 44" aria-hidden="true"><g fill="'+(shadow?'#9ee3d6':'#eec578')+'" stroke="none"><path d="'+p+'V22H24Z"/><circle cx="18" cy="18" r="15"/><circle cx="16" cy="18" r="6" fill="#121919"/><path d="M32 16H100" stroke="#151c2080"/></g></svg>'
    }
    help('Найди ключ, повторяющий отпечаток на крышке замка. Сравни пять прорезей.');
    body.innerHTML='<div class="a13shadow">'+drawKey(keys[answer],true)+'</div>'+grid(count===8?2:3,keys.map((k,i)=>btn(i,drawKey(k,false),'a13key','aria-label="Ключ '+(i+1)+'"')).join(''));
    say('Ключей в связке · '+count);
    action=(v,b)=>{if(+v===answer)return end(true);b.disabled=true;say('Ключ застрял. Попробуй другой.',true)}
   }
   if(id===134){
    const fields=['Топливо','Воздух','Масло'],limit=hard?7:5,goal=seq(3).map(()=>rand(limit)),v=goal.map((g,i)=>(g+1+rand(limit-1))%limit);
    help('Выставь заданные уровни. Ручки связаны по цепочке сверху вниз. Настраивай их по очереди.');
    function draw(){
     body.innerHTML=fields.map((f,i)=>'<div class="a13meter"><span>'+f+'</span>'+btn('d'+i,'−','', 'aria-label="Уменьшить '+f+'"')+'<b class="'+(v[i]===goal[i]?'on':'')+'">'+v[i]+' / '+goal[i]+'</b>'+btn('u'+i,'+','', 'aria-label="Увеличить '+f+'"')+'</div>').join('')+btn('go','Запустить двигатель','a13go')
    }
    action=k=>{if(k==='go'){if(v.every((x,i)=>x===goal[i]))return end(true);return say('Двигатель заглох. Проверь уровни.',true)}
     let i=+k[1],d=k[0]==='u'?1:-1;v[i]=(v[i]+d+limit)%limit;if(i<2)v[i+1]=(v[i+1]-d+limit)%limit;draw();say('После '+(limit-1)+' шкала возвращается к нулю.')};
    say('На шкалах указаны уровень и цель.');draw()
   }
   if(id===135){
    const n=hard?5:4,marks=mix(['✚','▲','◆','◉','★','■']).slice(0,n),where=mix(seq(16)).slice(0,n),seen=new Set(),row=shuffled(n);
    let pos=0;
    help('Освети плитки ультрафиолетом. Найди пронумерованные метки и введи знаки снизу по порядку.');
    body.innerHTML=grid(4,list(16,i=>btn('s'+i,'·','a13tile','aria-label="Плитка '+(i+1)+'"')),'a13wall')+grid(n,row.map(i=>btn('k'+i,marks[i],'a13symbol')).join(''));
    say('Меток найдено · 0 / '+n);
    action=(k,b)=>{let i=+k.slice(1);if(k[0]==='s'){
     const ix=where.indexOf(i);b.classList.add('lit');b.disabled=true;b.textContent=ix>=0?(ix+1)+' '+marks[ix]:'×';if(ix>=0){seen.add(ix);b.classList.add('violet')}say(seen.size===n?'Вводи знаки по номерам.':'Меток найдено · '+seen.size+' / '+n)
    }else if(seen.size<n)say('Нужно найти все метки.',true);
    else if(i!==pos)say('Найди знак под номером '+(pos+1)+'.',true);
    else{b.classList.add('on');pos++;if(pos===n)return end(true);say('Верно · '+pos+' / '+n)}}
   }
   if(id===136){
    let step=0;
    if(typeof remaining==='function'){
      const label=$('.a13bar small');
      function clock(){const left=Math.max(0,Math.ceil(remaining()));label.textContent='ДО КОНЦА · '+left+' с'+(left<=8?' · ОН РЯДОМ':'');label.style.color=left<=8?'#ff8c76':'#ffce99'}
      clock();timer=setInterval(clock,180)
    }
    function ask(){
      const a=2+rand(hard?10:6),b=2+rand(hard?8:5),c=3+rand(8);
      const q=hard?a*b+c:step===0?a+b:step===1?a*b:a*b-c+10;
      let answers=mix([q,q+1+rand(3),q-1-rand(3),q+4+rand(6)]);
      const sample=hard?a+' × '+b+' + '+c:step===0?a+' + '+b:step===1?a+' × '+b:a+' × '+b+' − '+c+' + 10';
      body.innerHTML='<div class="a13equation">'+sample+' = ?</div>'+grid(2,answers.map((v,i)=>btn(i,'<small>'+(i+1)+'</small> '+v,'a13answer')).join(''));
      action=(v,b)=>{if(answers[+v]!==q){b.disabled=true;return say('Ошибка! Скорее выбери другой ответ.',true)}
       if(++step===3)return end(true);say('Вопрос '+(step+1)+' из 3 · время идёт!');ask()}
    }
    help('Пока ты решаешь, он приближается. Жми на ответ или используй клавиши 1–4.');
    say('Вопрос 1 из 3 · время идёт!');ask()
   }
   if(id===137){
    const rows=mix(['Петров','Белов','Котов','Латифов','Громов']).slice(0,hard?5:3).map(name=>({name,grades:seq(3).map(()=>2+rand(4)),miss:rand(3)}));
    let i=0;
    function draw(){
     body.innerHTML=grid(5,'<span></span><small>I</small><small>II</small><small>III</small><small>Σ</small>'+rows.map(({name,grades,miss},j)=>'<b>'+name+'</b>'+grades.map((g,k)=>'<span class="'+(j===i&&k===miss?'on':'')+'">'+(k===miss&&j>=i?'?':g)+'</span>').join('')+'<b>'+grades.reduce((a,b)=>a+b)+'</b>').join(''),'a13sheet')+grid(4,[2,3,4,5].map(v=>btn(v,v)).join(''));
     say('Студент · '+rows[i].name)
    }
    action=v=>{if(+v!==rows[i].grades[rows[i].miss])return say('Не сходится сумма в этой строке.',true);if(++i===rows.length)return end(true);draw()};
    help('Восстанови оценки сверху вниз. В последней колонке указана сумма оценок в каждой строке.');draw()
   }
   if(id===138){
    const n=hard?3:2,cells=3*n,place=rand(3),a=shuffled(cells),locs=['БУФЕТ','ПОДВАЛ','СЦЕНА'];
    const art='<rect width="300" height="180" fill="#d0bc93"/><circle cx="238" cy="40" r="26" fill="#ffefb5"/><path d="M0 124L64 80L121 124L175 53L300 136V180H0" fill="#958568"/><path d="M34 136V68H74V40H220V68H267V136" fill="#534d41"/><path d="M62 43L150 12L236 43Z" fill="#393c3b"/><g fill="#e1cf9b">'+list(10,i=>'<rect x="'+(51+i*21)+'" width="9" height="'+(15+i%3*3)+'" y="'+(80+i%4*3)+'"/>')+'</g><path d="M145 110H169V139H145Z" fill="#222"/><path d="M0 155L300 129V180H0" fill="#282b2b"/><g fill="#1a2122">'+[17,283].map((x,i)=>'<path d="M'+(x-22)+' 132l22-'+(i?93:70)+'L'+(x+20)+' 132Z"/>').join('')+'</g><text x="153" y="170" font-family="monospace" font-size="21" font-weight="bold" text-anchor="middle" fill="#fcdeb0">× '+locs[place]+' ×</text><text x="150" y="61" fill="#eadcb7" font-size="14" font-family="monospace" text-anchor="middle">КОРПУС 13</text>';
    let chosen=-1,solved=false;
    function draw(){
     solved=a.every((v,i)=>v===i);
     body.innerHTML=grid(3,a.map((piece,i)=>btn(i,'<svg aria-hidden="true" viewBox="'+(piece%3*100)+' '+(Math.floor(piece/3)*180/n)+' 100 '+180/n+'">'+art+'</svg>','a13piece '+(chosen===i?'on':''),'aria-label="Фрагмент '+(i+1)+'"')).join(''),'a13photo')+(solved?grid(3,locs.map((s,i)=>btn('f'+i,s)).join('')):'');
     if(solved){help('Кадр восстановлен. Где искать тайник?');say('Выбери место из подписи.')}else say('На месте · '+a.filter((v,i)=>v===i).length+' / '+cells)
    }
    action=v=>{if(solved){if(v[0]!=='f')return;if(+v[1]===place)return end(true);say('Посмотри на нижний край фото.',true);return}
     if(chosen<0)chosen=+v;else{[a[chosen],a[+v]]=[a[+v],a[chosen]];chosen=-1}draw()};
    help('Собери фотографию университета. Нажми на два фрагмента, чтобы поменять их местами.');draw()
   }
   if(id===139){
    const target=20+rand(61),code=mix(['БЕРЕГ','МАЯК','ФАКЕЛ','ВОЗДУХ']),word=rand(4);
    let dial=rand(2)?0:100,signal=false;
    function draw(){
     const d=Math.abs(dial-target),pwr=Math.max(0,100-d*2);
     if(!d&&!signal){signal=true;snd('safe')}else if(d&&d<5)snd('torch')
     body.innerHTML='<div class="a13radio"><small>КАНАЛ СПАСАТЕЛЕЙ</small><strong>'+((970+dial)/10).toFixed(1)+' МГц</strong><div><i style="width:'+pwr+'%"></i></div><b>'+(d?'Сигнал '+pwr+' %':'Приём! Наш позывной — '+code[word])+'</b></div>'+grid(4,[-10,-1,1,10].map(v=>btn(v,v>0?'+'+v:v)).join(''))+(d?'':grid(2,code.map((s,i)=>btn('k'+i,s)).join('')));
     say(d?'Сильнее сигнал — ближе частота.':'Подтверди позывной спасателей.')
    }
    action=k=>{if(k[0]==='k'){if(+k[1]===word)return end(true);return say('Нет, этот позывной чужой.',true)}
     dial=Math.max(0,Math.min(100,dial+Number(k)));draw()};
    help('Кнопки меняют частоту на 1 или 10 делений. Найди частоту со 100 % сигнала и выйди на связь.');draw()
   }
   if(id===140){
    let phase=0,unsafe=rand(2),changed=false,kind=rand(3);
    const hall=diff=>'<svg aria-hidden="true" viewBox="0 0 250 210"><rect width="250" height="210" fill="#233034"/><path d="M0 0H250L140 85H110Z" fill="#1b2425"/><path d="M0 210L110 124H140L250 210" fill="#36413e"/><path d="M23 210L116 124M223 210L134 124M25 190H225M75 151H175" stroke="#293435"/><path d="M0 45L110 96V124L0 210M250 45L140 96V124L250 210" fill="#465554"/><path d="M15 30L67 69V151L15 192Z M235 30L183 69V151L235 192Z" fill="#161c1d" stroke="#a1a48e"/><rect x="108" y="85" width="34" height="40" fill="#101819"/><path d="M112 92H138V102H112Z" fill="'+(diff&&kind===2?'#fb5134':'#7ace9c')+'"/><path d="M92 13H158L151 25H99Z M110 55H140L136 60H114Z" fill="'+(diff&&kind===0?'#384347':'#fff3c9')+'"/><circle cx="55" cy="112" r="3" fill="#f3c282"/><circle cx="194" cy="112" r="3" fill="#f3c282"/><text x="40" y="90" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="23" fill="#e9d8b7">'+(diff&&kind===1?'31':'13')+'</text></svg>';
    function draw(){
     body.innerHTML=grid(2,[0,1].map(i=>btn(i,hall(changed&&unsafe===i)+(i?'Правый':'Левый'),'a13hall',changed?'':'disabled')).join(''));
     say('Проход '+(phase+1)+' / '+(hard?3:2)+' · '+(changed?'Выбери неизменный.':'Запомни детали…'))
    }
    function next(){changed=false;draw();timer=setTimeout(()=>{const old=body.querySelectorAll('svg')[unsafe];changed=true;draw();const now=body.querySelectorAll('button')[unsafe];old.classList.add('a13prior');now.append(old)},hard?1350:1850)}
    action=v=>{if(!changed)return;const safe=+v!==unsafe;if(safe){if(++phase===(hard?3:2))return end(true)}else phase=0;unsafe=rand(2);kind=rand(3);next();if(!safe)say('Это ловушка. Запоминай заново.',true)};
    help('Сравни две записи. Когда изображение изменится, выбери коридор, который остался прежним.');next()
   }
 }
 function close(){if(session)session();session=null}
 window.Riddles13={open,close};
})();
