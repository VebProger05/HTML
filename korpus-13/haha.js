'use strict';
// The entire intranet lives in the tab. All accounts, reactions and calls are fictional.
function createHaha({sound,badges=[],muted,flash,close,reward}){
 const host=document.createElement('section');host.id='haha404';host.hidden=true;
 host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');host.setAttribute('aria-labelledby','hhTitle');
 host.innerHTML='<div class="hhWindow"><div class="hhTop"><span id="hhTitle"></span><button data-a="exit" aria-label="Вернуться в комнату">×</button></div><div class="hhTask" role="status"></div><div class="hhMain"></div></div>';
 document.body.append(host);
 const $=s=>host.querySelector(s),main=$('.hhMain'),status=$('.hhTask');
 const titles={feed:'Сеть общежития • 2008',exam:'Экзамен по абсурдоведению',cat:'Погладь декана',phone:'Телефонная будка',photo:'Открытки тёти Зины'};
 const tasks={feed:'Поставь «Класс» 3 постам.',exam:'Выбери 3 нелепых ответа из 5. Логика мешает.',cat:'Погладь кота 6 раз за 15 секунд.',phone:'Доведи один телефонный розыгрыш до конца.',photo:'Подбери картинку, пожелание и создай открытку.'};
 let scene='',timer=0,stamped=new Set(badges);
 const snd=id=>{if(!muted())sound.effect(id)};
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const mix=a=>{const b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
 const button=(act,txt,cls='')=>'<button type="button" class="'+cls+'" data-a="'+act+'">'+txt+'</button>';
 function render(s){main.innerHTML=s;main.scrollTop=0}
 function task(note){
   const done=stamped.has(scene);
   status.classList.toggle('hhDone',done);
   status.textContent=(done?'✓ Зачтено':'404 / '+tasks[scene])+(note?'  ·  '+note:'')
 }
 function complete(msg){
   const first=!stamped.has(scene);stamped.add(scene);task(msg);
   snd('supply');if(first)reward(scene)
 }
 function hide(){clearInterval(timer);timer=0;host.hidden=true;scene='';main.replaceChildren()}
 function open(k){
   hide();scene=k;host.dataset.scene=k;host.hidden=false;
   $('#hhTitle').textContent=titles[k];task();project[k]();
   $('.hhTop button').focus({preventScroll:true})
 }
 function key(e){
   if(host.hidden||e.repeat)return;
   if(e.code==='Escape'){e.preventDefault();close();return}
   if(e.code==='Tab'){
     const list=[...host.querySelectorAll('button:not(:disabled)')].filter(a=>a.offsetParent);
     let i=list.indexOf(document.activeElement);e.preventDefault();
     list[(i+(e.shiftKey?-1:1)+list.length)%list.length]?.focus();return
   }
   let m=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
   if(m){
     const n=+m[1]-1;
     const b=main.querySelectorAll('.hhKey')[n];
     if(b){e.preventDefault();b.click()}return
   }
   if(e.code==='KeyE'){e.preventDefault();close()}
 }
 // All postcards are painted locally from curves and type at 1200 x 900.
 const wishes=[
 ['Доброе утро!','Пусть сегодня отменят вчерашний долг!'],
 ['С понедельником!','Желаю пережить его без свидетелей!'],
 ['С зачётом!','Неважно, чьим. Главное, что есть!'],
 ['Держи удачу!','Осторожно, она на пересдаче!'],
 ['С пятницей!','Сегодня можно лечь пораньше. Часов в пять утра.'],
 ['Крепкого кофе!','И чтобы декан не взял трубку!'],
 ['С Днём студента!','Пусть холодильник ответит взаимностью!'],
 ['С добрым вечером!','Пусть долги останутся только у оператора!'],
 ['Всех благ!','У кого хорошая память, верните мой контейнер.']
 ];
 const palettes=[['#581d9f','#e6419f','#ffbe65','#ffe672'],['#053478','#159dae','#73e2c6','#eff4ff'],['#900d39','#ff686f','#ffe0ac','#fff994'],['#2d1959','#6946ab','#dd96e9','#ccff7c']];
 const subjects=['Кот-декан','Кофе с глазами','Умный пельмень'];
 let pal=0,wish=0,who=0;
 function paint(canvas,w,skin,actor,scale=1200){
   canvas.width=scale;canvas.height=scale*.75;
   const c=canvas.getContext('2d');c.scale(scale/1200,scale/1200);
   const p=palettes[skin],grad=c.createLinearGradient(0,0,0,900);
   grad.addColorStop(0,p[0]);grad.addColorStop(.52,p[1]);grad.addColorStop(1,p[2]);
   c.fillStyle=grad;c.fillRect(0,0,1200,900);c.lineJoin='round';c.lineCap='round';
   const circle=(x,y,r,s,col,a=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,s,a,0,2*Math.PI);c.fill()};
   const path=(d,col,line=0)=>{const a=new Path2D(d);if(line){c.lineWidth=line;c.strokeStyle=col;c.stroke(a)}else{c.fillStyle=col;c.fill(a)}};
   let seed=1057+29*skin;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(let j=0;j<20;j++){
     c.save();c.translate(600,474);c.rotate(j*Math.PI/10);path('M0 0 L-116 -800 L116 -800 Z','#ffffff19');c.restore()
   }
   for(let j=0;j<130;j++){let x=rand()*1200,y=rand()*900,r=2+rand()*39;circle(x,y,r,r,'#ffffff14')}
   for(let j=0;j<46;j++){
     c.save();c.translate(rand()*1180,rand()*800);const r=.18+rand()*.84;c.scale(r,r);
     path('M0 -42 L5 -6 L28 0 L5 5 L0 42 L-5 5 L-28 0 L-5 -6Z','#fffce4db');c.restore()
   }
   circle(600,468,257,257,'#fff5b0');circle(600,468,242,242,p[2]);circle(600,468,227,227,'#fff9d8');
   const ink='#492440';
   if(actor===0){
     const shape='M397 468 Q351 139 503 342 Q600 305 696 342 Q854 133 804 468 Q862 652 600 657 Q339 652 397 468Z';
     path(shape,'#ffa54e');path(shape,ink,13);
     path('M413 401 L411 313 L472 356Z M787 401 L789 313 L728 356Z','#ff7089');
     for(let i=-1;i<=1;i++)circle(600+i*48,365+4*Math.abs(i),12,33,'#c95728',i*.31);
     for(const i of [-1,1]){
       for(let j=-1;j<2;j++)path('M'+(600+175*i)+' '+(534+j*12)+' l'+(114*i)+' '+(j*31),ink,7);
     }
   }else if(actor===1){
     circle(819,487,90,103,ink);circle(819,487,79,91,'#58d4c8');circle(819,487,49,60,ink);circle(819,487,38,47,p[2]);
     const shape='M383 352 Q372 664 540 663 L661 663 Q822 668 817 352Z';
     path(shape,'#6be4dc');path(shape,ink,13);circle(600,355,223,56,ink);circle(600,355,211,45,'#fffdee');circle(600,362,202,36,'#73342c');
     for(let x of [515,585,655])path('M'+x+' 323 q-21 -23 0 -41 q24 -23 0 -41','#fff',10)
   }else{
     const shape='M330 530 Q381 288 600 299 Q817 289 870 530 Q800 673 600 634 Q423 676 330 530Z';
     path(shape,'#ffdea2');path(shape,ink,13);
     for(let i=0;i<11;i++){const a=i*.225-1.125;circle(600+230*Math.sin(a),526-202*Math.cos(a),20,41,'#e6ae76',a)}
     circle(600,518,181,106,'#ffefd4')
   }
   for(let s of [-1,1]){
     const x=600+87*s;circle(x,490,43,50,'#fff');circle(x-s*5,494,28,37,ink);circle(x-s*5-8,483,10,12,'white');
     circle(x+s*38,549,30,13,'#fe8585')
   }
   path('M555 556 Q600 609 645 556',ink,12);
   if(actor===0)path('M573 531 Q600 509 627 531 L600 552Z',ink);
   for(let side of [-1,1])for(let i=0;i<7;i++){
     c.save();c.translate(600+side*(412+103*Math.sin(i*.94)),250+65*i);const r=.6+.49*rand();c.scale(r,r);
     for(let j=0;j<9;j++){c.rotate(Math.PI*2/9);circle(0,-49,21,41,j%2?'#fff9da':p[3])}
     circle(0,0,35,35,'#f47e2e');circle(-6,-6,25,25,'#ffc540');circle(-12,-14,9,7,'#fff');c.restore()
   }
   c.textAlign='center';c.textBaseline='middle';
   const say=(txt,y,font,col,max)=>{
     c.font=font;c.lineWidth=21;c.strokeStyle=ink;c.strokeText(txt,600,y,max);c.fillStyle=col;c.fillText(txt,600,y,max)
   };
   say(w[0],120,'italic 900 115px Georgia, serif',p[3],1088);
   say(w[1],738,'bold 55px Arial, sans-serif','#fff7db',1070);
   say('✦  С ТЕПЛОМ ИЗ КОРПУСА 13  ✦',829,'bold 29px sans-serif','#fff',1020);
   for(let j=0;j<3;j++){c.strokeStyle=j===1?p[3]:'#ffffffbd';c.lineWidth=j===1?8:3;const v=9+j*10;c.strokeRect(v,v,1200-2*v,900-2*v)}
 }
 function photo(done=false){
   render('<div class="hhPrint"><canvas aria-label="Поздравительная открытка"></canvas><div class="hhConfig"><small>Мастерская открыток</small><h3>'+(done?'Готово!':'Шедевр за минуту')+'</h3>'+
   button('who',subjects[who]+' ↻','hhKey')+button('wish','Пожелание '+(wish+1)+' / '+wishes.length+' ↻','hhKey')+
   '<div class="hhSwatch">'+palettes.map((p,i)=>'<button data-a="pal'+i+'" aria-label="Палитра '+(i+1)+'" style="background:linear-gradient(120deg,'+p.join(',')+')" aria-pressed="'+(pal===i)+'">'+(pal===i?'✓':'')+'</button>').join('')+'</div>'+
   (done?button('save','Скачать PNG ↓','hhBright hhKey')+button('again','Ещё одну!'):button('print','Создать открытку','hhBright hhKey'))+'</div></div>');
   paint($('canvas'),wishes[wish],pal,who)
 }
 // No network access, no address book, no actual phone calls.
 const calls=[
  ['01','Столовая','Говорит котлетный отдел. Слушаю.','У меня в супе флешка!','Не трогайте. Там меню на завтра.','Передайте повару, что я всё понял.','Он понял раньше вас. Сегодня у него выходной.'],
  ['02','Деканат','Приёмная декана. Что случилось?','Готов сдать все долги.','Поняла, переключаю на отдел фантастики.','Сколько стоит выспаться?','Две первые пары. Наличными не принимаем.'],
  ['03','Смотритель','Я тебя слышу. Зачем ты звонишь?','Выйди из шкафа. Мне спрятаться надо.','Тут занято. Если что, я тебя тоже ищу.','Это доставка. У вас тут три пиццы.','Без лука? Тогда я на втором. Ты только Латифову не говори.'],
  ['04','Бабушка','Алло! Внучек, ты покушал?','Бабуль, меня тут преследуют!','Пусть догонит. Я ему тоже котлет положила.','Я вообще-то смотритель.','Очень приятно. А внучек мой покушал?'],
  ['05','Автоответчик','Чтобы продолжить по-русски, скажите «по-русски».','По-русски.','Вы выбрали латынь. К сожалению, оператор умер в 476 году.','Я хочу поговорить с человеком.','Я тоже, брат. Я тоже.'],
  ['06','Латифов','Салам, брат! Опять выручать?','Нужна вертушка.','На какой скорости? У меня пластинки на 33 и 45 оборотов.','Тут смотритель просит реванш.','Я сейчас. Только потолки пусть поднимут.']
 ];
 let line=-1;
 function phone(choice=-1){
   const q=calls[line],tag=choice<0?'Разговор':'Вызов завершён';
   render('<div class="hhPhone"><div class="hhReceiver">'+(line<0?'<span>☎</span> ТАКСОФОН / 404':tag+' · '+q[0])+'</div>'+
    (line<0?'<h3>Кому позвоним?</h3><div class="hhNumbers">'+calls.map(([n,s],i)=>button('tel'+i,'<b>'+n+'</b> '+s,'hhKey')).join('')+'</div><p>Все звонки вымышлены. Первый гудок за счёт деканата.</p>':
     '<h3>'+q[1]+'</h3><p class="hhBubble">'+q[2]+'</p>'+
     (choice<0?[3,5].map((n,i)=>button('reply'+n,'<b>'+(i+1)+'</b> '+q[n],'hhKey')).join(''):'<p class="hhBubble hhMine">'+q[choice]+'</p><p class="hhBubble">'+q[choice+1]+'</p>')+
     button('redial',choice<0?'Положить трубку':'Позвонить ещё','hhBright'))+'</div>');
 }
 // Four-sided intranet humour. Every message and every response is written for this game.
 const posts=[
 ['Тётя Зина','Зашла на минуточку','Дорогие мои! Передайте всем, что я больше ничего не пересылаю. Всем перешлите, пожалуйста!!!','Мама','Зиночка, получила уже через бухгалтерию.',0],
 ['Валерий Петрович','Доцент','Напоминаю, что ответы из интернета я узнаю сразу. Я их туда и выложил. В 2007 году. С ошибками.','Староста','Поставьте хотя бы за верность источнику.'],
 ['Латифов','В сети с крыши','Вызвали меня на ковёр к декану. Зря они так сформулировали.','Завхоз','Ковёр верни, там под ним линолеума нет.'],
 ['Смотритель','Ищу друзей','Не могу вас найти. Поставьте класс, если вы в шкафу.','Шкаф № 4','Уважаемый, у меня вообще-то личная жизнь.'],
 ['Отец','Заходил вчера в 06:12','Сын, я видел твои оценки. Ничего страшного. Домой иди спокойно, я уже успокоился.','Мама','Он в третий раз выкопал и посадил одну и ту же яблоню.'],
 ['Студсовет','Объявление','Нашли студенческий. На фото молодой человек, в глазах надежда. Судя по всему, первый курс.','Деканат','Был первый. Уже второй. Третий год.'],
 ['Мама','Мои цветочки','Купила сыну умную колонку. Попросила её разбудить его к первой паре. Теперь она заикается.','Бабушка','Утром я сама приеду. Пусть заикается про запас.',4],
 ['Геннадий','Отдых 2008 • 146 фото','Всем, кто смеялся, что я закончил физкультурный заочно. Я вам сейчас мысленно как дам!','Латифов','Мысленно увернулся.'],
 ['Тамара Ивановна','Библиотекарь','Кто вернул книгу «Как достичь успеха» с вложенным в неё дошираком?','Первый курс','Извините, это закладка на чёрный день.'],
 ['Дядя Миша','Рыбалка и жизнь','Профессор спросил, откуда у меня рыба в дипломе. Я сказал, что тема глубоко раскрыта.','Профессор','Так глубоко я ещё не опускался.',7],
 ['Сосед из 313-й','Живу один с четырьмя людьми','Поставил на дверцу холодильника замок. Соседи сняли дверцу. Замок никто не тронул. Уважаю.','Завхоз','Верните дверцу, в спортзале сквозняк.'],
 ['Тётя Зина','Администратор группы','Бесплатно подарю вам хорошее настроение! Самовывоз с шестого этажа. Лифт не работает.','Смотритель','Зина, у нас всего четыре этажа. Вы где?',2]
 ];
 let order=[],likes=new Set(),shown=new Set();
 function feed(){
   if(!order.length)order=mix(posts.map((_,i)=>i));
   // One illustrated post always lands in the first two slots.
   if(!order.slice(0,2).some(i=>posts[i][5]!=null)){
     let i=order.findIndex(n=>posts[n][5]!=null);[order[1],order[i]]=[order[i],order[1]]
   }
   render('<div class="hhFeed"><div class="hhNet"><b>Однопарники</b>'+button('mix','Перемешать ↻')+'</div><div id="hhDrop" hidden></div>'+
    order.map((i,n)=>{
     const [a,b,text,name,comment,art]=posts[i];return '<div class="hhPost"><div class="hhBy"><span style="background:hsl('+((61*i+13)%360)+' 42% 42%)">'+a[0]+'</span><div><b>'+a+'</b><small>'+b+'</small></div></div><p>'+text+'</p>'+
      (art==null?'':'<canvas data-art="'+art+'" aria-label="Открытка"></canvas>')+
      '<div class="hhReact">'+button('like'+i,'','hhKey')+button('comment'+i,'Комментарии (1)')+'</div><div class="hhReply" id="hhC'+i+'" '+(shown.has(i)?'':'hidden')+'><b>'+name+'</b> '+comment+'</div></div>'
    }).join('')+'</div>');
   for(const c of main.querySelectorAll('[data-art]'))paint(c,wishes[+c.dataset.art],+c.dataset.art%4,+c.dataset.art%3,480);
   for(let n of order)like(n,false);
   if(likes.size>=3)surprise(false)
 }
 function like(n,clicked){
   const b=$('[data-a="like'+n+'"]');
   if(clicked){if(likes.has(n))likes.delete(n);else likes.add(n);snd('torch')}
   b.innerHTML=(likes.has(n)?'♥ ':'♡ ')+'Класс! <b>'+(13+n*23+Number(likes.has(n)))+'</b>';b.setAttribute('aria-pressed',String(likes.has(n)));
   if(clicked&&likes.size===3&&!stamped.has(scene)){surprise(true);return}
   task(likes.size+' ♥')
 }
 function surprise(first){
   const el=$('#hhDrop');el.hidden=false;el.innerHTML='<b>Вас заметил Смотритель!</b><p>«Третий класс за ночь. А говорили, что высшее образование…»</p>'+button('scold','Принять в друзья')+button('ban','В чёрный список');
   if(first){main.scrollTop=0;complete('Запрос в друзья!')}
 }
 const quiz=[
  ['В зачётке пустая страница. Это…','Место для автографа Латифова','Страница без оценок','Свободная страница'],
  ['Зачем студенту красный диплом?','Помахать им перед быком на собеседовании','Для резюме','Для поступления в магистратуру'],
  ['Чем лучше закрывать хвосты?','Длинным пальто','Пересдачами','Дополнительными занятиями'],
  ['Что измеряют в парах?','Скорость остывания чебурека в рюкзаке','Время занятий','Учебную нагрузку'],
  ['Что такое высшая математика?','Таблица умножения на девятом этаже','Курс математических дисциплин','Учебный предмет'],
  ['Для чего в столовой компот?','Чтобы котлета думала, что она на море','Утолить жажду','Восполнить запас жидкости'],
  ['Как взять академический отпуск?','Тихо. Пока никто не видит.','Подать заявление','Собрать документы'],
  ['Зачем в библиотеке тишина?','Чтобы учебники не подслушали, как их гуглят','Чтобы сосредоточиться','Для спокойного чтения'],
  ['Как узнать, что у вас свободное окно?','Из него уже вылетел голубь','Проверить расписание','Спросить старосту'],
  ['Что делать, если смотритель идёт по потолку?','Снять тапки. Он же только помыл.','Бежать','Спрятаться'],
  ['Где лучше хранить шпаргалки?','В музее мелкого шрифта','Дома','В тетради'],
  ['Как сдать физику досрочно?','Разогнать зачётку до скорости света','Подготовиться заранее','Получить допуск']
 ];
 let questions=[],step=0,right=0,passed=false;
 function exam(){questions=mix(quiz).slice(0,5);step=right=0;ask()}
 function ask(){
   passed=false;const q=questions[step];
   render('<small>Билет '+(step+1)+' / 5 &nbsp; · &nbsp; Баллы '+right+'</small><h3>'+q[0]+'</h3><div class="hhOpts">'+mix([1,2,3]).map((v,i)=>button('ans'+v,'<b>'+(i+1)+'</b>'+q[v],'hhKey')).join('')+'</div><div class="hhFeedback"></div>')
 }
 function answer(v){
   if(passed)return;passed=true;
   const good=v===1;if(good)right++;snd(good?'torch':'empty');
   for(const b of main.querySelectorAll('button')){
     b.disabled=true;b.classList.remove('hhKey');
     if(b.dataset.a==='ans1')b.classList.add('hhGood');
     else if(b.dataset.a==='ans'+v)b.classList.add('hhBad')
   }
   $('.hhFeedback').innerHTML='<p>'+(good?pick(['Профессор чуть не улыбнулся.','Вас цитируют в столовой!','Да! Стало глупее.','Шедевр. Срочно в родительский чат!']):'Слишком разумно. Правильный бред отмечен зелёным.')+'</p>'+button('next',step<4?'Дальше →':'Узнать результат','hhBright hhKey');
   if(main.scrollHeight>main.clientHeight)main.scrollTop=main.scrollHeight
 }
 function result(){
   const ok=right>=3;
   render('<small>Экзаменационная ведомость № 404</small><h3>'+right+' / 5 · '+(ok?'Зачёт!':'Пересдача')+'</h3><p>'+(ok?'Вам присвоено звание кандидата смешных наук. Диплом уже висит на холодильнике.':'В ваших ответах обнаружен здравый смысл. Вытряхните его из головы и попробуйте ещё раз.')+'</p>'+button('exam','Другой билет','hhBright hhKey'));
   if(ok)complete('Кандидат смешных наук')
 }
 const kitty='<svg viewBox="0 0 124 102" aria-hidden="true"><path d="M12 48 9 10 43 27Q62 20 81 27L115 10 112 48C137 115 -13 115 12 48Z" fill="#ffb751" stroke="#512641" stroke-width="5"/><path d="M48 30l4 15m10-16v15m14-14-4 15M4 61l25 5M3 78l27-4m90-13-25 5m26 12-27-4" stroke="#ad5234" stroke-width="5"/><path d="M40 51v9m44-9v9M59 66h6m-15 7q6 8 12-4 6 12 12 4" stroke="#532341" stroke-width="6"/><path d="M30 19 62 4l33 15-33 12Z" fill="#22364a" stroke="#22364a" stroke-width="4"/><path d="M94 19v19" stroke="#fadb48" stroke-width="6"/></svg>';
 let target=4,count=0,until=0;
 function cat(){
   clearInterval(timer);timer=0;count=0;
   render('<div class="hhIntro">'+kitty+'<h3>Мурза Петрович</h3><p>Кот засыпает на партах. Нажимай на него пальцем, мышью или цифрами 1–9. После поглаживания он пересядет.</p>'+button('start','Начать • 15 секунд','hhBright hhKey')+'</div>')
 }
 function start(){
   render('<div class="hhScore"></div><div class="hhGrid">'+Array.from({length:9},(_,i)=>button('tap'+i,i+1,'hhKey')).join('')+'</div>');
   until=performance.now()+15000;hop();tick();timer=setInterval(tick,67)
 }
 function hop(){
   target=(target+1+Math.floor(Math.random()*8))%9;
   main.querySelectorAll('.hhGrid button').forEach((el,i)=>{
     el.classList.toggle('hhAt',i===target);el.innerHTML=(i===target?kitty:String(i+1));
     el.setAttribute('aria-label',i===target?'Погладить кота':('Парта '+(i+1)))
   })
 }
 function tick(){
   if(scene!=='cat')return;
   const left=until-performance.now();if(left<=0||count>=6){finishCat();return}
   $('.hhScore').textContent='Лапки '+count+' / 6     •     '+Math.ceil(left/1000)+' с'
 }
 function finishCat(){
   clearInterval(timer);timer=0;
   render('<div class="hhIntro">'+kitty+'<h3>'+(count===6?'Мур-р-р!':'Кот ушёл на обед')+'</h3><p>'+(count===6?'Вы гладили декана 6 раз. Теперь он гладит вашу зачётку. Утюгом.':count+' из 6. Он просил не забыть сметану.')+'</p>'+button('cat','Ещё раз','hhBright hhKey')+'</div>');
   if(count===6)complete('Любимчик декана')
 }
 const project={cat,exam,feed,phone:()=>{line=-1;phone()},photo:()=>photo()};
 host.onclick=e=>{
   const el=e.target.closest('button');if(!el||el.disabled||host.hidden)return;
   const a=el.dataset.a,n=Number(a.match(/\d+$/)?.[0]);
   if(a==='exit')return close();
   if(scene==='feed'){
     if(a==='mix'){order=[];return feed()}
     if(a.startsWith('like'))return like(n,true);
     if(a.startsWith('comment')){
       if(shown.has(n))shown.delete(n);else shown.add(n);
       const b=$('#hhC'+n);b.hidden=!shown.has(n);
       if(!b.hidden)b.scrollIntoView({block:'nearest'});return
     }
     if(a==='scold'||a==='ban')$('#hhDrop').textContent=a==='ban'?'Смотритель удалён. Теперь за вами следит его мама.':'Смотритель принят в друзья. Теперь он бежит за вами по дружбе.'
   }else if(scene==='phone'){
     if(a==='redial'){line=-1;phone()}
     else if(a.startsWith('tel')){line=n;snd('ring');phone()}
     else if(a.startsWith('reply')){phone(n);complete('Абонент в шоке')}
   }else if(scene==='photo'){
     if(a==='save'){
       const link=document.createElement('a');link.download='Korpus13-404.png';link.href=$('canvas').toDataURL();link.hidden=true;host.append(link);link.click();link.remove();return
     }
     if(a==='print'){photo(true);complete('Открытка готова');return}
     if(a==='who')who=(who+1)%subjects.length;
     if(a==='wish'||a==='again')wish=(wish+1)%wishes.length;
     if(a.startsWith('pal'))pal=n;
     photo()
   }else if(scene==='exam'){
     if(a==='exam')exam();
     if(a==='next'){if(++step>=questions.length)result();else ask()}
     if(a.startsWith('ans'))answer(n)
   }else if(scene==='cat'){
     if(a==='cat')cat();
     if(a==='start')start();
     if(a.startsWith('tap')&&timer){
       if(n===target&&performance.now()<until){count++;window.XIII?.award('pet');snd('torch');hop()}
       else{until-=450;snd('empty')}
       tick()
     }
   }
 };
 return {open,hide,key}
}
