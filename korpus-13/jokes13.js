/* Campus intranet. All conversations, news and profiles are fictional and local. */
(() => {
 'use strict';
 let cleanup;
 const apps=['Мой компьютер','Пара на пару','Родкомитет','Чья лысина?','Поздравлятор','Караоке','Телевизор','Пельменомат','Стена позора','НЕ НАЖИМАТЬ'];
 const icons=[
  '<rect x="4" y="2" width="24" height="19" rx="2" fill="#dddace"/><rect x="7" y="5" width="18" height="12" fill="#417f95"/><path d="M9 15l4-5 3 2 5-4 3 7" fill="#91d676"/><path d="M10 21h12v3h6v4H4v-4h6Z" fill="#ccc9bd"/>',
  '<path fill="#ed5d81" d="M16 28L4 16Q-2 2 10 4Q13 4 16 8Q20 1 26 5Q33 10 26 18Z"/><path d="M5 12q0-5 5-5" stroke="white" fill="none"/>',
  '<path d="M12 12h17v11h-3v6l-7-6h-7Z" fill="#fbcc64"/><path d="M2 3h20v13h-7L6 23v-7H2Z" fill="#d5efec"/><path d="M6 8h12M6 11h7"/>',
  '<ellipse cx="16" cy="17" rx="14" ry="5" fill="#df9971"/><ellipse cx="16" cy="16" rx="11" ry="13" fill="#ffcc99"/><path d="M10 9q2-3 5-3" stroke="white"/><path d="M8 23q8 6 16 0q-8 12-16 0" fill="#946449"/>',
  '<path d="M2 5h28v22H2Z" fill="#fff5c3"/><path d="M2 27l14-12 14 12" fill="#efcf89"/><path d="M2 5l14 13L30 5" fill="#fff1d0"/><circle cx="16" cy="18" r="4" fill="#e25154"/>',
  '<path fill="#84c9ff" d="M17 8l7 6L9 29l-5-5Z"/><circle cx="21" cy="10" r="8" fill="#e6eced"/><path d="M15 5l11 11M14 9l8 9M6 26l-3 4"/>',
  '<path d="M8 1l8 8 8-8"/><rect x="2" y="8" width="28" height="20" rx="4" fill="#ffba6c"/><rect x="5" y="11" width="18" height="14" rx="3" fill="#243f75"/><path stroke="white" d="M26 14v2M26 20v2M9 18h10"/>',
  '<ellipse fill="#74b4d2" cx="16" cy="21" rx="14" ry="7"/><path d="M6 18Q3 10 10 9L17 5Q25 5 27 18C21 26 12 26 6 18Z" fill="#fff2c4"/><path fill="none" d="M6 18q10-8 21 0M11 12l1-2m4 0 1-2m4 4 1-2"/>',
  '<path fill="#f3e8cc" d="M5 2h22v28H5Z"/><path d="M9 9h14M9 13h8M9 17h12"/><path d="M16 19l10 9M16 28l10-9" stroke="#af2534" stroke-width="3"/>',
  '<ellipse cx="16" cy="22" rx="14" ry="7" fill="#bab8b5"/><path d="M5 14a11 6 0 0 1 22 0v6a11 6 0 0 1-22 0Z" fill="#ae3332"/><ellipse cx="16" cy="14" rx="11" ry="6" fill="#f45b52"/><path d="M10 13l4-2" stroke="white"/>'
 ];
 const icon=i=>'<svg class="j13ico" viewBox="0 0 32 32" aria-hidden="true" stroke="#283342" stroke-width="1.25">'+icons[i]+'</svg>';
 const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const mix=a=>{const b=[...a];for(let i=b.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
 const btn=(k,v,c='',attrs='')=>'<button data-j="'+k+'" class="'+c+'" '+attrs+'>'+v+'</button>';
 const row=(s,c='')=>'<div class="j13row '+c+'">'+s+'</div>';
 function open({exit,sound,muted,award,deaths=[]}={}){
  close();
  const el=document.createElement('section');el.className='a13 j13';el.tabIndex=-1;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Кафедра хахашек');
  el.innerHTML='<div class="a13frame"><div class="a13bar">'+btn('home','‹','j13back','aria-label="К рабочему столу"')+'<strong></strong>'+btn('exit','×','','aria-label="Выключить компьютер"')+'</div><div class="a13scroll"></div><div class="j13foot"><div role="status"></div><b></b></div></div>';
  document.body.append(el);
  const $=q=>el.querySelector(q),stage=$('.a13scroll'),title=$('.a13bar strong');
  const msg=s=>$('.j13foot div').textContent=s;
  let active=-1,action=()=>{},leaving=()=>{},done=new Set(),track,raf=0,chant,hit;
  const stamp='k13.club13';
  try{for(let i of JSON.parse(localStorage.getItem(stamp)||'[]'))if(Number.isInteger(i)&&i>=0&&i<10)done.add(i)}catch{}
  const snd=k=>{if(!muted?.())sound?.effect?.(k)};
  function complete(s){
    msg('✓ '+s);snd('supply');
    if(!done.has(active)){
     done.add(active);
     try{localStorage.setItem(stamp,JSON.stringify([...done]))}catch{}
     award?.('joke'+(61+active),1);award?.('jokes',1);score()
    }
  }
  function score(){$('.j13foot b').textContent=done.size+' / 10'}
  function show(s){stage.innerHTML=s;stage.scrollTop=0}
  function begin(i=-1){
    leaving();leaving=()=>{};action=()=>{};active=i;
    stage.className='a13scroll '+(i<0?'j13desk':'j13app j13a'+i);
    title.innerHTML=i<0?'Кафедра хахашек · 2007':icon(i)+apps[i];
    $('.j13back').hidden=i<0;score();
    if(i<0){
     msg(done.size===10?'Декан удалил пасьянс. Ты прошёл вообще всё.':'Выбери программу и получи зачёт.');
     show('<div class="j13wallpaper"><small>СТУДСЕТЬ  •  56 КБИТ/С</small><b>Большая перемена</b></div><div class="j13apps">'+apps.map((app,j)=>btn(j,icon(j)+'<span>'+app+'</span>'+(done.has(j)?'<b>✓</b>':''))).join('')+'</div>');
     action=k=>begin(+k)
    }else{
     msg(done.has(i)?'Программа пройдена. Можно ещё раз.':'Рабочее место № 404');
     programs[i]()
    }
    el.focus({preventScroll:true})
  }
  function key(e){
    e.stopImmediatePropagation();
    if(e.code==='Escape'){e.preventDefault();if(!e.repeat){if(active<0)quit();else begin()}return}
    if(e.code==='Space'&&hit){e.preventDefault();if(!e.repeat)hit();return}
    if(e.key==='Tab'){const a=[...el.querySelectorAll('button:not([hidden]):not(:disabled)')];e.preventDefault();
     const idx=a.indexOf(document.activeElement);a[idx<0?(e.shiftKey?a.length-1:0):(idx+(e.shiftKey?-1:1)+a.length)%a.length]?.focus()}
  }
  function quit(){close();exit?.()}
  el.onclick=e=>{
    const b=e.target.closest('button[data-j]');if(!b||b.disabled)return;
    const k=b.dataset.j;
    if(k==='exit')return quit();
    if(k!=='beat')snd('pick');
    if(k==='home')return begin();
    action(k,b)
  };
  window.addEventListener('keydown',key,true);
  cleanup=()=>{leaving();el.remove();window.removeEventListener('keydown',key,true)};

  function computer(){
   const nav=(label,s)=>show('<div class="j13url">Адрес &nbsp;▸&nbsp; '+label+'</div><div class="j13folder">'+s+'</div>'+btn('files','На диск C'));
   const files=()=>nav('C:/Студент/',[
    ['final','Диплом_точно_финал.doc'],['net','Домашняя страница.htm'],['pics','Новая папка (38)'],['bin','Корзина'],['game','Игры']
   ].map(([k,s])=>btn(k,'<b>▣</b> '+s)).join(''));
   function showFile(k){
    if(k==='files')return files();
    if(k==='bin')nav('Корзина',btn('recover','▤ &nbsp; ДИПЛОМ_ГОТОВ.doc')+btn('trash','♻ &nbsp; Совесть.txt'));
    if(k==='final')nav('Файл повреждён','<h3>Открытка от офисного кота</h3><p>ффффффффффффффффффффффффффффффффффффф</p><p>Поищи резервную копию в корзине.</p>');
    if(k==='trash')nav('Совесть.txt','<h3>Размер 0 байт</h3><p>Кажется, файл никогда не существовал.</p>'+btn('bin','Назад'));
    if(k==='pics')nav('Новая папка (38)','<p>Альбом «Учёба» пока пуст. Это ваш пятый курс.</p>');
    if(k==='game')nav('Игры','<p>Приложение «Корпус 13» уже запущено. Запустить внутри него ещё один «Корпус 13»?</p>'+btn('loop','Да'));
    if(k==='loop')nav('Бесконечность','<p>Вы достигли шестого курса рекурсии. Пожалуйста, выйдите из себя.</p>');
    if(k==='net')nav('http://obshaga.local','<div class="j13site"><b>★ Личная страничка ★</b><p>Вы 000001 посетитель! Вы выиграли возможность не приходить на первую пару в воскресенье.</p>'+btn('guest','Гостевая книга')+'</div>');
    if(k==='guest')nav('Гостевая книга','<p><b>Мама, 05:41</b> Сынок, как ты тут оказался? Ты же на учёбе.</p><p><b>Сын, 05:42</b> Я по информатике.</p>');
    if(k==='recover')nav('ДИПЛОМ_ГОТОВ.doc','<p>Дата удаления · за две минуты до защиты</p>'+btn('save','Восстановить документ'));
    if(k==='save'){nav('Диплом восстановлен','<h3>Влияние дедлайна на скорость интернета</h3><p>Глава 1. Сейчас допишу.</p>');complete('Диплом спасён. Осталось написать.')}
   }
   files();action=showFile;msg('Восстанови удалённый диплом.')
  }
  function dating(){
   const people=[
    ['Ирина, 42','Преподаю геометрию. Нужен мужчина без углов и с площадью.','А квартира у вас какой формы?'],
    ['Борис, 57','Завкафедрой. Долгие прогулки от кулера до кулера.','Я жду вас у второго. Со своим стаканчиком.'],
    ['Светлана, 39','Физика. Между нами должна возникнуть искра.','Розетку вы починили. А отношения?'],
    ['Аркадий, 48','Проверяю работы красной ручкой. Для вас купил розовую.','Поставил нам отлично. Распишитесь.'],
    ['Зинаида, 51','Моё хобби — отправлять доброе утро. Бывает, до обеда.','Я уже добавила вас во все группы!']
   ];
   let deck=mix(people),i=0;
   function profile(){
    const p=deck[i];
    show('<div class="j13profile">'+professor(people.indexOf(p),true)+'<h3>'+p[0]+'</h3><p>'+p[1]+'</p>'+row(btn('no','Мимо')+btn('yes','♥ На свидание','j13pink'))+'</div>');
    msg('Пародия · знакомства в учительской')
   }
   action=k=>{
    if(k==='yes'){show('<div class="j13profile"><h3>Взаимная симпатия!</h3><p>'+deck[i][2]+'</p>'+btn('no','Посмотреть ещё')+'</div>');complete('Пара найдена. К 8 утра в аудиторию 3.')}
    else{i=(i+1)%deck.length;profile()}
   };profile()
  }
  function parents(){
    const chats=mix([
     ['Мама старосты','Скидываемся на новые шторы. Старые давно устали.','Насколько устали?','Вчера сами закрылись и не вышли на вторую пару.','А стену уже нашли?','Хороший вопрос. Сейчас создам ещё один сбор.'],
     ['Папа Миши','Миша говорит, что завтра свободное посещение.','Уточню у декана.','Папа Миши удалил сообщение. Миша вышел из группы.','Да, выход свободный.','А вот за вход, говорит, уже платили в сентябре.'],
     ['Тётя Зина','Кто мне прислал 28 одинаковых открыток?','У вас открыты отправленные.','Спасибо, внучек. Переслала себе для проверки.','Это сбой сети!','Так я и знала! На всякий случай отправлю ещё раз.'],
     ['Завуч','Коллеги, в пятницу собрание в четверг.','А во сколько вчера?','Кто не пришёл завтра, пусть объяснит это сейчас.','Запишите меня на среду.','Вы опоздали. Мы вас ещё в понедельник обсудили.']
    ]);
    let turn=0,items=[];
    const bubble=(who,s,mine=false)=>'<div class="j13bubble '+(mine?'mine':'')+'"><b>'+who+'</b>'+s+'</div>';
    function draw(){
     const q=chats[turn];items.push(bubble(q[0],q[1]));
     show('<div class="j13chat">'+items.join('')+'</div>'+row(btn(2,q[2])+btn(4,q[4])));
     stage.scrollTop=stage.scrollHeight;msg('Группа «Наши малыши, 5 курс» · 127 участников')
    }
    action=k=>{if(k==='again'){items=[];turn=0;return draw()}
      const q=chats[turn];items.push(bubble('Вы',q[+k],true),bubble(q[0],q[+k+1]));turn++;
      if(turn<chats.length)draw();else{show('<div class="j13chat">'+items.join('')+'</div>'+btn('again','Начать спор заново'));stage.scrollTop=stage.scrollHeight;complete('Вы назначены администратором. Сочувствуем.')}
    };draw()
  }
  function professor(i,portrait=false){
    const skin=['#ffcf92','#d39b70','#f0b48d','#deb186','#fac196'][i],hair=['#79473c','#cbc9c3','#2a272b','#6d503f','#b16c46'][i];
    const patterns=['<path d="M85 41v40M67 61h36" stroke="#633021" stroke-width="5"/>','<path d="M57 64h58M62 59l-5 5 5 5M110 59l5 5-5 5" stroke="#69453d" stroke-width="3" fill="none"/>','<path d="M74 47l22 33M96 47L74 80" stroke="#522" stroke-width="6"/>','<circle cx="85" cy="52" r="4"/><circle cx="85" cy="74" r="4"/><path d="M65 63h40" stroke="#42342d" stroke-width="4"/>',''];
    const style=[
     '<path fill="#683635" d="M37 89Q4 76 29 30Q87-15 134 26Q162 61 134 100L124 74Q83 64 64 34Q45 57 37 89Z"/><circle cx="124" cy="21" r="13" fill="#683635"/>',
     '<path d="M53 88Q77 77 86 90Q97 77 120 90Q117 104 86 95Q58 103 53 88" fill="#f3e5d1"/>',
     '<path fill="#302832" d="M37 127Q3 45 38 25Q85-4 129 20Q169 39 134 127L127 66Q85 63 48 36Z"/>',
     '<path fill="#6f4a36" d="M32 63Q18-3 116 11L109 20L138 18L134 60Q96 17 51 46L41 58Z"/><path fill="#604234" d="M42 92Q85 132 127 92Q119 138 86 134Q55 132 42 92Z"/>',
     '<g fill="#c77441"><circle cx="39" cy="49" r="21"/><circle cx="52" cy="30" r="23"/><circle cx="85" cy="25" r="25"/><circle cx="116" cy="28" r="20"/><circle cx="130" cy="46" r="19"/></g>'
    ];
    const glasses=[0,1,4].includes(i)?'<g fill="#bbc2d333" stroke="#362330" stroke-width="3"><circle cx="65" cy="74" r="15"/><circle cx="105" cy="74" r="15"/><path d="M80 74h10"/></g>':'';
    return '<svg class="j13prof" viewBox="0 0 170 140" aria-hidden="true"><rect width="170" height="140" rx="20" fill="#d8eff1"/><ellipse cx="85" cy="148" rx="80" ry="52" fill="#45537b"/><g fill="'+skin+'"><circle cx="34" cy="82" r="10"/><circle cx="136" cy="82" r="10"/><ellipse cx="85" cy="71" rx="51" ry="59"/></g><path d="M35 72Q24 29 56 19L44 43L47 63M135 72Q146 29 114 19L126 43L123 63" fill="'+hair+'"/><path d="M59 44Q64 31 77 30" stroke-width="7" stroke="#fffa" fill="none"/>'+(portrait?style[i]+glasses+'<g fill="#282329"><circle cx="65" cy="74" r="4"/><circle cx="105" cy="74" r="4"/></g><path class="j13mouth" d="M69 98q16 14 32 0" stroke="#6b3537" stroke-width="5" fill="none"/>':patterns[i]+'<path d="M42 92Q46 134 85 131Q126 134 128 92Q86 111 42 92" fill="'+hair+'"/>')+'</svg>'
  }
  function bald(){
    const answer=['Плюсов','Стрелкин','Крестов','Делишкин'],order=mix([0,1,2,3]);let i=0;
    function draw(){show('<div class="j13center">'+professor(order[i])+'</div>'+row(mix([0,1,2,3]).map(k=>btn(k,answer[k])).join(''),'j13pairs'));msg('Вид сверху · угадай фамилию по причёске. '+(i+1)+' / 4')}
    action=(k,b)=>{if(k==='again'){i=0;return draw()}if(+k!==order[i]){b.disabled=true;return msg('Он уволился. Присмотрись к форме волос.')}
      if(++i===4){show('<h3>Курс «Макушки высшей школы» сдан!</h3><p>Теперь ты узнаешь преподавателя даже с балкона.</p>'+btn('again','Ещё раз'));complete('Кандидат блестящих наук.')}else draw()
    };draw()
  }
  function greetings(){
    const a=['Уважаемые любители выходных','Бессмертные должники','Дорогие родственники торта','Милые ценители обеда','Отцы и дети кафедры','Соседи по электричке'],
    b=['с Днём последнего чистого носка','с первым четвергом после среды','с годовщиной вчерашнего дня','с международным днём зарядки на 1 %','с праздником неявки по уважительной причине','с открытием сезона салатов'],
    c=['Пусть ваш чай будет крепче пароля от деканата!','Желаю денег столько, чтобы не считать пельмени перед варкой!','Пусть все проблемы решатся сами, желательно за вас!','Пусть счастье найдёт вас даже без номера квартиры!','Пусть зачётка толстеет, а очередь худеет!','Счастья вам и вашему роутеру!'];
    let text='';
    function draw(){text=pick(a)+', поздравляю вас '+pick(b)+'! '+pick(c);
      show('<div class="j13card"><b>❀ &nbsp; От всей души &nbsp; ❀</b><p>'+text+'</p><small>ПЕРЕШЛИ 13 ДЕКАНАМ</small></div>'+row(btn('next','Сочинить ещё')+btn('copy','Копировать')))}
    action=async k=>{if(k==='next'){draw();complete('Тётя Зина хочет узнать название программы.');return}
     complete('Открытка готова.');
     const previous=$('.j13card');try{await navigator.clipboard.writeText(text);if(previous.isConnected)msg('Скопировано. У родных есть минута на побег.')}catch{if(previous.isConnected){const s=window.getSelection();s.selectAllChildren(previous.querySelector('p'));msg('Текст выделен. Выбери «Копировать».')}}
    };draw();msg('Сочини ещё одну или скопируй пожелание.')
  }
  function karaoke(){
    const songs=[
     ['Диско в деканате','Я на пару шёл с утра,','Только пара шла вчера.','Я пошёл на пару снова,','Дверь закрыта. Всё, готово!','Если спросят, где я был,','Я науки торопил!','Обогнал их на два дня,','Подождите же меня!'],
     ['Элегия пельменя','На тарелке под луной','Жил пельмень, совсем родной.','Я принёс ему сметану,','Положил в карман каштаны,','Обернулся на минуту,','Нет пельменя. Очень круто.','За стеной сосед не спит,','Он моим добром хрустит!'],
     ['Песня о герое','Среди парт и проводов','Появился Латифов.','Он взглянул на мой билет,','Молча выключил весь свет.','Мы ушли через балкон,','Вслед летел один талон.','Там печать и пять слонов,','Вот такой наш Латифов!']
    ];
    let saved=0,start=0,last=-1,score=0,ended=false,now=0,prevTime=0,lastPlay=0;
    const stop=()=>{hit=null;cancelAnimationFrame(raf);if(track){track.pause();track.removeAttribute('src');track.load();track=null}};
    leaving=stop;
    function menu(){
      stop();show('<div class="j13center"><h3>Хит-парад общежития</h3><p>Пой вслух и нажимай «В такт» или пробел, когда кружок попадает в центр. Нужно 8 попаданий за 16 секунд.</p></div>'+songs.map((v,i)=>btn(i,'▶ &nbsp; '+v[0],'j13song')).join(''));
      msg('Микрофон не нужен. Считаем попадания в ритм.')
    }
    function finish(){
      ended=true;stop();show('<div class="j13center"><h3>'+score+' из 32 попаданий</h3><p>'+(score>=8?'Комендант просит вас на бис. Соседи просят коменданта домой.':'Соседи подумали, что это опять стиральная машина.')+'</p>'+btn('list','К выбору песни')+'</div>');
      if(score>=8)complete('Звезда межэтажного масштаба!');else msg('Попробуй ещё раз. Бей в ритм каждые полсекунды.')
    }
    function startSong(n){
      ended=false;score=0;last=-1;saved=0;start=performance.now();chant=songs[n];
      show('<div class="j13stage"><small></small><b></b><span></span><div class="j13beat"><i></i></div></div>'+btn('beat','В такт &nbsp; · &nbsp; 0','j13song j13hit'));
      const label=$('.j13stage small'),lyrics=$('.j13stage b'),next=$('.j13stage span'),dot=$('.j13beat i'),beat=$('.j13hit');
      msg('Нажимай в ритм. Каждый удар даёт одно очко.');
      hit=()=>{let idx=Math.round((now-.06)*2);
       if(idx<0||idx>=32||idx===last||Math.abs(idx*.5+.06-now)>.155)return;
       last=idx;beat.textContent='В такт · '+(++score);beat.classList.add('on');saved=now
      };
      prevTime=0;lastPlay=start;track=new Audio('voice/kara13.mp3?v=13');track.volume=.75;track.muted=!!muted?.();
      let fallback=false;
      track.play().catch(()=>{if(!beat.isConnected)return;fallback=true;start=performance.now();msg('Звук недоступен. Держи ритм по кружку.')});
      function frame(){
        if(ended||!beat.isConnected)return;
        if(!fallback)track.muted=!!muted?.();
        if(track.currentTime!==prevTime){prevTime=track.currentTime;lastPlay=performance.now()}
        if(!fallback&&performance.now()-lastPlay>4500){fallback=true;start=performance.now()-prevTime*1000;track.pause();msg('Звук недоступен. Держи ритм по кружку.')}
        now=fallback?(performance.now()-start)/1000:track.currentTime;
        if(now>=16.28||track.ended)return finish();
        let f=Math.max(0,(now-.06)/2),i=Math.min(8,Math.floor(f)+1);
        label.textContent=chant[0]+' · '+i+'/8';lyrics.textContent=chant[i];next.textContent=chant[i+1]||'♪';
        lyrics.style.setProperty('--pos',Math.min(100,(f-i+1)*100)+'%');
        dot.style.left=(50+44*Math.sin((now-.06)*Math.PI*2))+'%';
        if(now-saved>.12)beat.classList.remove('on');
        raf=requestAnimationFrame(frame)
      }
      frame()
    }
    action=k=>{if(k==='list')menu();else if(k==='beat'){if(hit)hit()}else startSong(+k)};menu()
  }
  function tv(){
    const shows=[
     ['СТУДЕНТ 1','Срочно. Студент успел к первой паре. Очевидцы просят не будить его до конца лекции.','С места событий передаёт будильник.'],
     ['НАУКА 2','Сотрудники лаборатории вывели формулу счастья. Теперь просят помочь загнать её обратно.','На кафедре ждут приметы формулы.'],
     ['КУХНЯ 3','Сегодня готовим суп из того, что осталось в общежитии. Поставьте воду. Готово.','Соль по согласованию с соседями.'],
     ['СПОРТ 4','Сборная деканата завоевала золото по перекладыванию ответственности. Медаль передали бухгалтерии.','Тренер считает, что всё сделал его заместитель.'],
     ['ПОГОДА 5','Утром ожидаются осадки из объяснительных. К обеду местами прояснится, куда делся журнал.','В районе столовой туман из котлет.'],
     ['ТАЙНЫ 13','Камера в библиотеке засняла, как неизвестный вернул книгу в срок. Специалисты считают кадры монтажом.','Любое совпадение с учёбой случайно.']
    ];
    let ch=0;
    function tune(){
      const [tag,news,extra]=shows[ch];
      show('<div class="j13tv"><small>● ЭФИР &nbsp; • &nbsp; '+tag+'</small><div>'+professor(ch%5,true)+'<p>'+news+'</p></div><b>'+extra+'</b></div>'+row(btn('minus','◀ Канал')+btn('plus','Канал ▶')));
    }
    action=k=>{ch=(ch+(k==='plus'?1:shows.length-1))%shows.length;tune();snd('torch');complete('Новый канал пойман.')};
    tune();msg('Переключи канал. Антенну держит физрук.')
  }
  function dumplings(){
    const dishes=['Один пельмень. Остальные на практике.','Два пельменя и справка об отсутствии третьего.','Тарелка сметаны. Пельмени на дистанционке.','Пельмень с предсказанием «Горячо!»','Пельмень без начинки. Бюджетное место.','Зачётная книжка, сваренная до готовности.'];
    let counter=0;
    function draw(text,win=false){
      show('<div class="j13machine"><b>ПЕЛЬМАТ • МК 13</b>'+row(['Классика','Сюрприз','С собой'].map((s,i)=>btn(i,icon(7)+s)).join(''))+'<div class="'+(win?'j13win':'')+'">'+text+'</div></div>')
    }
    action=k=>{counter++;const win=counter>=5||Math.random()<.2;
      if(win){award?.('pelmeni',1);counter=0}
      draw(win?'★ ДИПЛОМ ★<br>Магистр пельменных наук<br>Квалификация «С отличной сметаной»':(k==='2'?'В пакете · ':'')+pick(dishes),win);
      complete(win?'Выдан диплом. Срок годности 48 часов.':'За счёт деканата. Попробуй выбить диплом!')
    };draw('Выбери вкус. Диплом не реже, чем раз в пять порций.');msg('Монеты не нужны. Приём студенческих долгов.')
  }
  function wall(){
    const data=Array.isArray(deaths)?deaths.filter(v=>typeof v==='string'&&v.trim()).slice(0,12):[];
    const stories=['Побежал навстречу будущему. Будущее оказалось быстрее.','В последний момент вспомнил, что дверь открывается на себя.','Долго прикидывался шкафом. Решил заглянуть внутрь.','Остановился, чтобы написать старосте «я почти».','Решил, что погоня — это и есть физкультура.','Не дождался, пока загрузится инстинкт самосохранения.','Спрятался за табличкой «Здесь никого нет».'];
    const records=data.length?data:['Показательная попытка декана','Забег старосты','Стажировка охранника'];
    function draw(i){
      show('<small>'+(data.length?'Твои последние поражения':'Твоих поражений пока нет. Вот примеры с кафедры.')+'</small><div class="j13engrave"><small>ДОСКА ПОЧЁТНОГО ПОЧТИ</small><h3>'+esc(records[i])+'</h3><p>'+stories[i%stories.length]+'</p></div>'+row(records.map((_,j)=>btn(j,'№ '+(j+1),j===i?'on':'')).join(''))+btn('seal','Поставить печать','j13song'))
    }
    action=k=>{if(k==='seal'){$('.j13engrave').classList.add('signed');complete('Официально признано уважительной причиной.')}else draw(+k)};
    draw(0);msg('Выбери эпизод и заверь его печатью.')
  }
  function forbidden(){
    let last=-1,uses=0;
    const reset=()=>{show('<div class="j13danger"><small>КОМЕНДАНТ СТРОГО ЗАПРЕТИЛ</small>'+btn('bang','НЕ НАЖИМАТЬ')+'<p>Предыдущий нарушитель назначен старостой.</p></div>');msg('Пломба цела. Кажется.')};
    action=k=>{if(k==='again')return reset();
      const effect=pick([0,1,2,3,4,5].filter(n=>n!==last));last=effect;uses++;
      const content=[
       '<div class="j13bsod"><b>:(</b><p>Обнаружено несовместимое расписание. Установка воскресной пары… 99 %</p><small>STOP · 0xПЕРЕСДАЧА</small></div>',
       '<div class="j13cats">'+Array.from({length:20},(_,i)=>'<span style="animation-delay:-'+i*.16+'s">=^•ﻌ•^=</span>').join('')+'</div><p>Кошачий совет захватил управление.</p>',
       '<div class="j13flip"><h3>Гравитация отменена</h3><p>Физрук лично держит потолок. Поторопись.</p></div>',
       '<div class="j13center">'+professor(2,true)+'<h3>Вас выбрали ректором!</h3><p>До зарплаты 142 года. Начать собрание?</p></div>',
       '<div class="j13center"><h3>Приказ № '+(12+uses)+'</h3><p>Считать сегодняшнее число вчерашним. Всем, кто пришёл, прийти ещё раз.</p></div>',
       '<div class="j13site"><h3>Ты нашёл секретный канал.</h3><p>Горячая линия помощи тем, кто всё-таки нажал красную кнопку, временно занята такими же людьми.</p></div>'
      ];
      show(content[effect]+btn('again','Вернуть всё как было','j13song'));snd(effect%2?'ring':'blackout');complete('Нарушений инструкции · '+uses)
    };reset()
  }
  const programs=[computer,dating,parents,bald,greetings,karaoke,tv,dumplings,wall,forbidden];
  begin()
 }
 function close(){if(cleanup)cleanup();cleanup=null}
 window.Jokes13={open,close};
})();
